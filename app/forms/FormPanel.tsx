"use client";

import { useRef, useState, type ReactNode } from "react";
import type { Form } from "../lib/forms";
import ResponderForm from "./[id]/ResponderForm";

/** Admin only: a button that opens a form in a side panel to try it out without saving a response. */
export default function FormPanel({ label, icon, className, title, load }: {
  label: string;
  /** Shown in place of the label. */
  icon?: ReactNode;
  className: string;
  title: string;
  /** Gets the form, or null when it no longer exists. */
  load: () => Promise<Form | null>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<Form | "loading" | "unavailable" | "failed">("loading");

  async function fetchForm() {
    setForm("loading");
    try {
      setForm((await load()) ?? "unavailable");
    } catch {
      setForm("failed");
    }
  }

  function open() {
    dialogRef.current?.showModal();
    void fetchForm();
  }

  return (
    <>
      <button className={className} type="button" onClick={open} aria-label={icon ? label : undefined} title={icon ? label : undefined}>{icon ?? label}</button>
      {/* A preview starts afresh each time, to pick up edits. */}
      <dialog ref={dialogRef} className="house-dialog form-dialog" aria-label={title} onClose={() => setForm("loading")}>
        <div className="house-dialog-top">
          <span>{title}</span>
          <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close form">×</button>
        </div>
        <div className="tool-main">
          <p className="tool-muted">Preview only. Submitting here checks the answers but saves nothing.</p>
          {typeof form === "object" ? <ResponderForm form={form} preview />
            : form === "loading" ? <p className="tool-muted" role="status">Loading form…</p>
            : form === "unavailable" ? <p className="tool-muted" role="status">This form no longer exists.</p>
            : (
              <div className="tool-actions" role="alert">
                <p className="tool-error">The form couldn&rsquo;t be loaded.</p>
                <button className="tool-button" type="button" onClick={fetchForm}>Try again</button>
              </div>
            )}
        </div>
      </dialog>
    </>
  );
}
