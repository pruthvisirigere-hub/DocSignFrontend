"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import UnderlineExtension from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import { ArrowLeft, Eye, FileDown, FileText, Share2 } from "lucide-react";

import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { KebabMenu } from "@/components/ui/Menu";
import { Toolbar } from "@/components/documents/Toolbar";
import { ShareModal } from "@/components/documents/ShareModal";
import { ApiError } from "@/lib/api/client";
import { getDocument, renameDocument, saveDocumentContent } from "@/lib/api/documents";
import { downloadMarkdown } from "@/lib/documents/export";
import type { DocumentDetail } from "@/lib/documents/types";

type SaveStatus = "saved" | "saving" | "error";

export default function DocumentEditorPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { show } = useToast();

  const [doc, setDoc] = useState<DocumentDetail | null | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [shareOpen, setShareOpen] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    getDocument(slug)
      .then((found) => {
        if (cancelled) return;
        setDoc(found);
        setTitle(found.file_name);
      })
      .catch(() => {
        if (!cancelled) setDoc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const editable = doc?.my_access === "owner" || doc?.my_access === "edit";

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({ strike: false, code: false, codeBlock: false, horizontalRule: false, blockquote: false }),
        UnderlineExtension,
        Placeholder.configure({ placeholder: "Start typing…" }),
      ],
      content: "",
      editable: false,
      immediatelyRender: false,
      editorProps: { attributes: { class: "doc-prose" } },
      onUpdate: ({ editor }) => {
        setSaveStatus("saving");
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(async () => {
          try {
            await saveDocumentContent(slug, editor.getHTML());
            setSaveStatus("saved");
          } catch {
            setSaveStatus("error");
          }
        }, 500);
      },
    },
    []
  );

  // Seeds the editor's content from the fetched document (and its access
  // level) once it's loaded, and keeps editability in sync with it.
  useEffect(() => {
    if (!editor || !doc) return;
    editor.commands.setContent(doc.content || "");
    editor.setEditable(editable);
  }, [editor, doc, editable]);

  const commitTitle = useCallback(async () => {
    if (!doc) return;
    const next = title.trim() || "Untitled document";
    setTitle(next);
    if (next === doc.file_name) return;
    try {
      const updated = await renameDocument(doc.slug, next);
      setDoc(updated);
    } catch (e) {
      setTitle(doc.file_name);
      show(e instanceof ApiError ? e.message : "Couldn't rename the document.", "error");
    }
  }, [doc, title, show]);

  if (doc === undefined) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner size={22} className="text-muted" />
      </div>
    );
  }

  if (doc === null) {
    return (
      <EmptyScreen
        title="Document not found"
        message="It may have been deleted, or you don't have access to it."
        onBack={() => router.push("/documents")}
      />
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center gap-2 border-b border-border bg-surface px-3 py-3 sm:gap-3 sm:px-5">
        <button
          onClick={() => router.push("/documents")}
          aria-label="Back to documents"
          className="cursor-pointer rounded-md p-1.5 text-muted hover:bg-surface-sunken hover:text-ink"
        >
          <ArrowLeft size={17} strokeWidth={2} />
        </button>

        {editable ? (
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-1 text-[15px] font-medium text-ink outline-none hover:bg-surface-sunken focus:bg-surface-sunken"
          />
        ) : (
          <span className="flex-1 truncate px-1.5 text-[15px] font-medium text-ink">{doc.file_name}</span>
        )}

        {!editable && (
          <Badge tone="neutral">
            <Eye size={12} strokeWidth={2} className="mr-1 inline" /> View only
          </Badge>
        )}

        {editable && (
          <span className="hidden text-xs text-muted sm:inline">
            {saveStatus === "saving" ? "Saving…" : saveStatus === "error" ? "Couldn't save changes" : "All changes saved"}
          </span>
        )}

        {doc.my_access === "owner" && (
          <Button variant="outline" size="sm" onClick={() => setShareOpen(true)}>
            <Share2 size={14} strokeWidth={2} />
            Share
          </Button>
        )}

        <KebabMenu
          items={[
            { label: "Export as PDF", icon: <FileDown size={14} />, onSelect: () => window.print() },
            {
              label: "Export as Markdown",
              icon: <FileText size={14} />,
              onSelect: () => downloadMarkdown(doc.file_name, editor?.getHTML() ?? doc.content ?? ""),
            },
          ]}
        />
      </header>

      {editable && editor && <Toolbar editor={editor} />}

      <div className="flex-1 overflow-y-auto bg-bg">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-10 lg:px-14">
          <div id="doc-print-area" className="min-h-[70vh] rounded-xl border border-border bg-surface px-5 py-8 shadow-sm sm:px-10 sm:py-12 lg:px-14">
            <h1 className="doc-prose hidden text-2xl font-bold print:block">{doc.file_name}</h1>
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>

      {shareOpen && <ShareModal document={doc} onClose={() => setShareOpen(false)} onChanged={() => show("Sharing updated")} />}
    </div>
  );
}

function EmptyScreen({ title, message, onBack }: { title: string; message: string; onBack: () => void }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 text-center">
      <p className="text-base font-medium text-ink">{title}</p>
      <p className="text-sm text-muted">{message}</p>
      <Button variant="outline" onClick={onBack} className="mt-2">
        Back to documents
      </Button>
    </div>
  );
}
