"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FileText, FilePlus2, LayoutGrid, List as ListIcon, Share2, Pencil, Trash2, UploadCloud, Users } from "lucide-react";

import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { KebabMenu } from "@/components/ui/Menu";
import { ApiError } from "@/lib/api/client";
import { createDocument, deleteDocument, listDocuments, renameDocument } from "@/lib/api/documents";
import type { DocumentSummary } from "@/lib/documents/types";
import { ImportFileModal } from "@/components/documents/ImportFileModal";
import { ShareModal } from "@/components/documents/ShareModal";
import { RenameDialog } from "@/components/documents/RenameDialog";
import { ConfirmDialog } from "@/components/documents/ConfirmDialog";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

const FILE_TYPE_LABEL: Record<string, string> = {
  NATIVE: "Doc",
  TXT: "Text import",
  MD: "Markdown import",
  DOCX: "Word import",
};

type ViewMode = "list" | "grid";
const VIEW_STORAGE_KEY = "docspace.documents.view";

export default function DocumentsPage() {
  const router = useRouter();
  const { show } = useToast();

  const [tab, setTab] = useState<"mine" | "shared">("mine");
  const [mine, setMine] = useState<DocumentSummary[] | null>(null);
  const [sharedWithMe, setSharedWithMe] = useState<DocumentSummary[] | null>(null);
  const [creating, setCreating] = useState(false);

  const [view, setView] = useState<ViewMode>("list");
  useEffect(() => {
    // Restores the viewer's last-picked layout -- a per-browser convenience,
    // not data, so localStorage (not the API) is the right place for it.
    try {
      const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored === "list" || stored === "grid") setView(stored);
    } catch {
      // private browsing / storage disabled -- just keep the default
    }
  }, []);
  function changeView(next: ViewMode) {
    setView(next);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore -- the toggle still works for this session
    }
  }

  const load = useCallback(async () => {
    try {
      const [owned, shared] = await Promise.all([listDocuments("owned"), listDocuments("shared_with_me")]);
      setMine(owned.results);
      setSharedWithMe(shared.results);
    } catch (e) {
      show(e instanceof Error ? e.message : "Couldn't load documents.", "error");
    }
  }, [show]);

  useEffect(() => {
    // Bootstraps both document lists from the real API on first load.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const [importOpen, setImportOpen] = useState(false);
  const [shareFor, setShareFor] = useState<DocumentSummary | null>(null);
  const [renameFor, setRenameFor] = useState<DocumentSummary | null>(null);
  const [deleteFor, setDeleteFor] = useState<DocumentSummary | null>(null);

  async function handleCreate() {
    setCreating(true);
    try {
      const doc = await createDocument();
      router.push(`/documents/${doc.slug}`);
    } catch (e) {
      show(e instanceof ApiError ? e.message : "Couldn't create the document.", "error");
      setCreating(false);
    }
  }

  const loading = mine === null || sharedWithMe === null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Documents</h1>
          <p className="mt-1 text-sm text-muted">Create, edit, and share documents with your team.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <UploadCloud size={16} strokeWidth={2} />
            Import file
          </Button>
          <Button onClick={handleCreate} loading={creating}>
            <FilePlus2 size={16} strokeWidth={2} />
            New document
          </Button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-border">
        <div className="flex gap-5">
          {(
            [
              ["mine", `My documents${mine ? ` (${mine.length})` : ""}`],
              ["shared", `Shared with me${sharedWithMe ? ` (${sharedWithMe.length})` : ""}`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`cursor-pointer border-b-2 px-1 pb-3 text-sm font-medium transition-colors ${
                tab === key ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink-soft"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mb-2 flex gap-0.5 rounded-lg border border-border bg-surface p-0.5">
          <button
            onClick={() => changeView("list")}
            aria-label="List view"
            aria-pressed={view === "list"}
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors ${
              view === "list" ? "bg-primary-soft text-primary" : "text-muted hover:text-ink-soft"
            }`}
          >
            <ListIcon size={15} strokeWidth={2} />
          </button>
          <button
            onClick={() => changeView("grid")}
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors ${
              view === "grid" ? "bg-primary-soft text-primary" : "text-muted hover:text-ink-soft"
            }`}
          >
            <LayoutGrid size={15} strokeWidth={2} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center rounded-xl border border-border bg-surface py-16">
          <Spinner size={20} className="text-muted" />
        </div>
      ) : (
        <>
          {tab === "mine" && (mine!.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface">
              <EmptyState onCreate={handleCreate} onImport={() => setImportOpen(true)} />
            </div>
          ) : (
            <div className={view === "grid" ? "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" : "rounded-xl border border-border bg-surface"}>
              {mine!.map((doc) => (
                <Tile
                  key={doc.slug}
                  view={view}
                  doc={doc}
                  onOpen={() => router.push(`/documents/${doc.slug}`)}
                  footer={<AccessTag accessType={doc.access_type} />}
                  date={formatDate(doc.date_updated)}
                  menu={
                    <KebabMenu
                      items={[
                        { label: "Rename", icon: <Pencil size={14} />, onSelect: () => setRenameFor(doc) },
                        { label: "Share", icon: <Share2 size={14} />, onSelect: () => setShareFor(doc) },
                        { label: "Delete", icon: <Trash2 size={14} />, danger: true, onSelect: () => setDeleteFor(doc) },
                      ]}
                    />
                  }
                />
              ))}
            </div>
          ))}

          {tab === "shared" && (
            sharedWithMe!.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface">
                <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
                  <Users size={28} strokeWidth={1.5} className="text-muted-light" />
                  <p className="text-sm text-muted">Nothing has been shared with you yet.</p>
                </div>
              </div>
            ) : (
              <div className={view === "grid" ? "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" : "rounded-xl border border-border bg-surface"}>
                {sharedWithMe!.map((doc) => (
                  <Tile
                    key={doc.slug}
                    view={view}
                    doc={doc}
                    subtitle={`Shared by ${doc.owner.email}`}
                    onOpen={() => router.push(`/documents/${doc.slug}`)}
                    footer={
                      <Badge tone={doc.my_access === "edit" ? "primary" : "neutral"}>
                        {doc.my_access === "edit" ? "Can edit" : "Can view"}
                      </Badge>
                    }
                    date={formatDate(doc.date_updated)}
                  />
                ))}
              </div>
            )
          )}
        </>
      )}

      {importOpen && (
        <ImportFileModal
          onClose={() => setImportOpen(false)}
          onImported={(doc) => {
            show(`Imported "${doc.file_name}"`);
            router.push(`/documents/${doc.slug}`);
          }}
        />
      )}

      {shareFor && <ShareModal document={shareFor} onClose={() => setShareFor(null)} onChanged={load} />}

      {renameFor && (
        <RenameDialog
          initialName={renameFor.file_name}
          onClose={() => setRenameFor(null)}
          onRename={async (name) => {
            try {
              await renameDocument(renameFor.slug, name);
              await load();
              show("Document renamed");
            } catch (e) {
              show(e instanceof ApiError ? e.message : "Couldn't rename the document.", "error");
            }
          }}
        />
      )}

      {deleteFor && (
        <ConfirmDialog
          title="Delete document"
          message={`"${deleteFor.file_name}" will be permanently deleted for everyone it was shared with.`}
          confirmLabel="Delete"
          danger
          onClose={() => setDeleteFor(null)}
          onConfirm={async () => {
            try {
              await deleteDocument(deleteFor.slug);
              setDeleteFor(null);
              await load();
              show("Document deleted");
            } catch (e) {
              show(e instanceof ApiError ? e.message : "Couldn't delete the document.", "error");
            }
          }}
        />
      )}
    </div>
  );
}

function Tile({
  doc,
  subtitle,
  footer,
  date,
  menu,
  view,
  onOpen,
}: {
  doc: DocumentSummary;
  subtitle?: string;
  footer: ReactNode;
  date: string;
  menu?: ReactNode;
  view: ViewMode;
  onOpen: () => void;
}) {
  if (view === "grid") {
    return (
      <div
        onClick={onOpen}
        className="group relative flex cursor-pointer flex-col gap-3 rounded-xl border border-border bg-surface p-4 hover:border-border-strong hover:shadow-sm"
      >
        {menu && (
          <div
            className="absolute right-2 top-2 opacity-0 transition-opacity group-hover:opacity-100"
            onClick={(e) => e.stopPropagation()}
          >
            {menu}
          </div>
        )}
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-primary-soft text-primary">
          <FileText size={18} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{doc.file_name}</p>
          <p className="truncate text-xs text-muted">{subtitle ?? FILE_TYPE_LABEL[doc.file_type]}</p>
        </div>
        <div className="flex items-center justify-between text-xs text-muted">
          {footer}
          <span>{date}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onOpen}
      className="flex cursor-pointer items-center gap-4 border-b border-border px-5 py-3.5 last:border-b-0 hover:bg-surface-sunken"
    >
      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-primary-soft text-primary">
        <FileText size={16} strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{doc.file_name}</p>
        <p className="truncate text-xs text-muted">{subtitle ?? FILE_TYPE_LABEL[doc.file_type]}</p>
      </div>
      <div className="flex flex-none items-center gap-3" onClick={(e) => e.stopPropagation()}>
        {footer}
        <span className="w-24 text-right text-xs text-muted">{date}</span>
        {menu}
      </div>
    </div>
  );
}

function AccessTag({ accessType }: { accessType: DocumentSummary["access_type"] }) {
  return <span className="w-16 text-xs text-muted-light">{accessType === "PUBLIC" ? "Public" : "Private"}</span>;
}

function EmptyState({ onCreate, onImport }: { onCreate: () => void; onImport: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <FileText size={22} strokeWidth={1.75} />
      </span>
      <p className="text-sm font-medium text-ink">No documents yet</p>
      <p className="max-w-sm text-sm text-muted">
        Start writing from scratch, or import an existing .txt, .md, or .docx file.
      </p>
      <div className="mt-2 flex gap-2">
        <Button variant="outline" onClick={onImport}>
          Import file
        </Button>
        <Button onClick={onCreate}>New document</Button>
      </div>
    </div>
  );
}
