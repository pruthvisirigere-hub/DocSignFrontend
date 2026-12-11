"use client";

import { useRef, useState, type DragEvent } from "react";
import { UploadCloud } from "lucide-react";

import { Modal } from "@/components/ui/Modal";
import { ApiError } from "@/lib/api/client";
import { uploadDocument } from "@/lib/api/documents";
import type { DocumentDetail } from "@/lib/documents/types";

const ACCEPT_ATTR = ".txt,.md,.docx";
const ACCEPTED_EXTENSIONS = ["txt", "md", "docx"];
const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // matches backend's DOCUMENT_UPLOAD_MAX_BYTES default

function extensionOf(filename: string) {
  return filename.includes(".") ? filename.split(".").pop()!.toLowerCase() : "";
}

export function ImportFileModal({
  onImported,
  onClose,
}: {
  onImported: (doc: DocumentDetail) => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);

    if (!ACCEPTED_EXTENSIONS.includes(extensionOf(file.name))) {
      setError(`Unsupported file type ".${extensionOf(file.name) || "?"}" -- only .txt, .md, and .docx are supported.`);
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setError("File is too large -- the 5MB limit keeps imports fast.");
      return;
    }

    setBusy(true);
    try {
      const doc = await uploadDocument(file);
      onImported(doc);
      onClose();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't import that file. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <Modal title="Import a file" onClose={onClose} width={460}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragging ? "border-primary bg-primary-soft" : "border-border-strong hover:border-primary/50"
        }`}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">
          <UploadCloud size={20} strokeWidth={1.8} />
        </span>
        <p className="text-sm font-medium text-ink">{busy ? "Importing…" : "Drag a file here, or click to browse"}</p>
        <p className="text-xs text-muted">Supported formats: .txt, .md, .docx &middot; up to 5MB</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTR}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
    </Modal>
  );
}
