"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

export function RenameDialog({
  initialName,
  onRename,
  onClose,
}: {
  initialName: string;
  onRename: (name: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onRename(name.trim());
    onClose();
  }

  return (
    <Modal title="Rename document" onClose={onClose} width={400}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Document name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  );
}
