"use client";

import { useState, type MouseEvent } from "react";
import Modal from "./Modal";
import { closeMenu } from "./MoreMenu";

export default function CopyLink({ path, label, forVisitors = false }: { path: string; label: string; forVisitors?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    // admin-NAME.vercel.app is the admin deployment; visitors use NAME.vercel.app.
    const origin = forVisitors ? window.location.origin.replace("://admin-", "://") : window.location.origin;
    const url = new URL(path, origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      // Long enough to read "Copied" before the menu closes.
      setTimeout(() => { closeMenu(button); setCopied(false); }, 900);
    } catch {
      // The clipboard is unavailable without HTTPS, for example over a local network.
      setManual(url);
    }
  }

  return (
    <>
      <button className="tool-button" type="button" onClick={copy} aria-live="polite">{copied ? "Copied" : label}</button>
      {manual && (
        <Modal title="Copy this link" onClose={() => setManual("")}>
          <p>Your browser didn&rsquo;t allow automatic copying, so copy it from here.</p>
          <input readOnly aria-label="Link" value={manual} onFocus={(event) => event.target.select()} />
          <div className="tool-modal-actions"><button className="tool-button">Close</button></div>
        </Modal>
      )}
    </>
  );
}