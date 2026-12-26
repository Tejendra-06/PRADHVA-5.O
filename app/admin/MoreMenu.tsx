"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Icon, { type IconName } from "./Icon";

/** Holds the less-used actions. Closes on Escape, a click elsewhere, or once a dialog it opened is closed. */
export default function MoreMenu({ label, icon = "more", text, children }: {
  label: string;
  icon?: IconName;
  /** Shown on the button in place of the icon. */
  text?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const inDialog = () => document.querySelector("dialog[open]") !== null;
    function closeOutside(event: PointerEvent) {
      if (!inDialog() && ref.current?.open && !ref.current.contains(event.target as Node)) ref.current.open = false;
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !ref.current?.open || inDialog()) return;
      ref.current.open = false;
      ref.current.querySelector("summary")?.focus();
    }
    function closeAfterDialog() {
      if (!ref.current?.open) return;
      ref.current.open = false;
      ref.current.querySelector("summary")?.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    // "close" doesn't bubble, so it is caught on the way down.
    document.addEventListener("close", closeAfterDialog, true);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("close", closeAfterDialog, true);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <details className="tool-menu" ref={ref}>
      <summary className={`tool-button${text ? "" : " is-icon"}`} aria-label={text ? undefined : label} title={label}>{text ? <>{text}<Icon name="chevron" /></> : <Icon name={icon} />}</summary>
      <div>{children}</div>
    </details>
  );
}