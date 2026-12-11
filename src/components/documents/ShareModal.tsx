"use client";

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Avatar } from "@/components/ui/Avatar";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/client";
import { addShare, listShares, removeShare, updateShare } from "@/lib/api/documents";
import type { DocumentSummary, ShareRecord, ShareType } from "@/lib/documents/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ShareModal({
  document,
  onClose,
  onChanged,
}: {
  document: DocumentSummary;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { show } = useToast();
  const [shares, setShares] = useState<ShareRecord[] | null>(null);
  const [email, setEmail] = useState("");
  const [type, setType] = useState<ShareType>("VIEW");
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    listShares(document.slug)
      .then(setShares)
      .catch((e) => show(e instanceof ApiError ? e.message : "Couldn't load who has access.", "error"));
  }, [document.slug, show]);

  async function addShareSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setAdding(true);
    try {
      const share = await addShare(document.slug, trimmed, type);
      setShares((prev) => [share, ...(prev ?? []).filter((s) => s.user.email !== share.user.email)]);
      setEmail("");
      setType("VIEW");
      onChanged();
      show(`Shared with ${trimmed}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't share the document.");
    } finally {
      setAdding(false);
    }
  }

  async function changeRole(share: ShareRecord, nextType: ShareType) {
    try {
      const updated = await updateShare(document.slug, share.slug, nextType);
      setShares((prev) => prev?.map((s) => (s.slug === share.slug ? updated : s)) ?? null);
      onChanged();
    } catch (e) {
      show(e instanceof ApiError ? e.message : "Couldn't update access.", "error");
    }
  }

  async function remove(share: ShareRecord) {
    try {
      await removeShare(document.slug, share.slug);
      setShares((prev) => prev?.filter((s) => s.slug !== share.slug) ?? null);
      onChanged();
      show("Access removed");
    } catch (e) {
      show(e instanceof ApiError ? e.message : "Couldn't remove access.", "error");
    }
  }

  return (
    <Modal title="Share document" onClose={onClose} width={480}>
      <form onSubmit={addShareSubmit} className="flex items-end gap-2">
        <div className="flex-1">
          <Field
            label="Invite by email"
            type="email"
            autoFocus
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="teammate@company.com"
            error={error ?? undefined}
          />
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as ShareType)}
          className="h-[42px] rounded-lg border border-border bg-surface px-2.5 text-sm text-ink outline-none focus:border-primary"
          aria-label="Permission"
        >
          <option value="VIEW">Can view</option>
          <option value="EDIT">Can edit</option>
        </select>
        <Button type="submit" loading={adding}>
          Add
        </Button>
      </form>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-light">People with access</p>
      </div>
      <ul className="mt-2 flex flex-col gap-1">
        <li className="flex items-center justify-between rounded-lg px-1 py-2">
          <div className="flex items-center gap-2.5">
            <Avatar name={document.owner.email} email={document.owner.email} size={28} />
            <span className="text-sm text-ink">{document.owner.email}</span>
          </div>
          <span className="text-xs text-muted">Owner</span>
        </li>
        {shares === null ? (
          <li className="flex justify-center py-4">
            <Spinner size={16} className="text-muted" />
          </li>
        ) : shares.length === 0 ? (
          <li className="px-1 py-2 text-sm text-muted">Not shared with anyone yet.</li>
        ) : (
          shares.map((s) => (
            <li key={s.slug} className="flex items-center justify-between rounded-lg px-1 py-2 hover:bg-surface-sunken">
              <div className="flex items-center gap-2.5">
                <Avatar name={s.user.email} email={s.user.email} size={28} />
                <span className="text-sm text-ink">{s.user.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={s.type}
                  onChange={(e) => changeRole(s, e.target.value as ShareType)}
                  className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-ink-soft outline-none focus:border-primary"
                  aria-label={`Permission for ${s.user.email}`}
                >
                  <option value="VIEW">Can view</option>
                  <option value="EDIT">Can edit</option>
                </select>
                <button
                  onClick={() => remove(s)}
                  aria-label={`Remove ${s.user.email}`}
                  className="cursor-pointer rounded-md p-1 text-muted hover:bg-danger-soft hover:text-danger"
                >
                  <X size={15} strokeWidth={2} />
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </Modal>
  );
}
