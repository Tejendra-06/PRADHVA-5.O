"use client";

import { useId, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Open for as long as it is rendered: a sheet at the bottom on phones, centred on larger screens.
 * Any button inside closes it, and `onClose` gets that button's value.
 */
export default function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: (value: string) => void }) {
  const titleId = useId();

  return createPortal(
    <dialog className="tool-modal" aria-labelledby={titleId} onClose={(event) => onClose(event.currentTarget.returnValue)}
      ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      {/* Closing through the form lets the browser put focus back where it was. */}
      <form method="dialog">
        <h2 id={titleId}>{title}</h2>
        {children}
      </form>
    </dialog>,
    document.body,
  );
}
