"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import Icon, { type IconName } from "./Icon";
import Modal from "./Modal";
import { closeMenu } from "./MoreMenu";

/** Runs a server action, asking first when `confirm` is set. */
export default function ActionButton({ action, label, confirm, danger, icon }: {
  action: () => Promise<void>;
  label: string;
  confirm?: { title: string; text: string };
  danger?: boolean;
  /** Shows an icon in place of the label. */
  icon?: IconName;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(false);

  function run() {
    startTransition(async () => {
      try {
        await action();
        setFailed(false);
        closeMenu(button.current); // After a failure it stays open, to show what happened.
      } catch (error) {
        unstable_rethrow(error); // A redirect arrives as an error, but is not a failure.
        setFailed(true);
        // The menu holding this button may have closed, so say it where it will be seen.
        if (confirm) setAsking(true);
      }
    });
  }

  return (
    <>
      <button ref={button} className={`tool-button${danger ? " is-danger" : ""}${icon ? " is-icon" : ""}`} type="button" title={icon && label}
        aria-label={icon && !pending && !failed ? label : undefined} onClick={confirm ? () => { setFailed(false); setAsking(true); } : run} disabled={pending}>
        {pending ? "Working…" : failed ? "Failed. Try again" : icon ? <Icon name={icon} /> : label}
      </button>
      {confirm && asking && (
        <Modal title={confirm.title} onClose={(value) => { setAsking(false); if (value === "confirm") run(); }}>
          <p>{confirm.text}</p>
          {failed && <p className="tool-error" role="alert">That didn&rsquo;t work. Try again.</p>}
          <div className="tool-modal-actions">
            <button className="tool-button">Cancel</button>
            <button className={`tool-button ${danger ? "is-danger-solid" : "is-primary"}`} value="confirm">{label}</button>
          </div>
        </Modal>
      )}
    </>
  );
}