"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import Icon, { type IconName } from "./Icon";

/** Closes the menu holding this element, if any. Actions call it once they are done. */
export function closeMenu(element: Element | null) {
  const menu = element?.closest<HTMLDetailsElement>("details.tool-menu");
  if (!menu?.open) return;
  // Focus is on the page itself when the pressed button was disabled while it worked.
  const hadFocus = menu.contains(document.activeElement) || document.activeElement === document.body;
  menu.open = false;
  if (hadFocus) menu.querySelector("summary")?.focus();
}

/** Opens the menu above its button when it would run off the bottom of the screen and fits up there. */
function place(menu: HTMLDetailsElement) {
  menu.classList.remove("is-above");
  const button = menu.getBoundingClientRect();
  const below = window.innerHeight - button.bottom;
  const above = button.top - (document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0);
  const needed = menu.lastElementChild!.getBoundingClientRect().height + 12;
  menu.classList.toggle("is-above", needed > below && needed <= above);
}

/** Holds the less-used actions. Closes on Escape, a click elsewhere, or once an action in it, or a dialog it opened, is done. */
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

  /** Done by hand, not by the browser, so the menu is in place before it is first drawn. */
  function toggle(event: MouseEvent) {
    event.preventDefault();
    const menu = ref.current!;
    menu.open = !menu.open;
    if (menu.open) place(menu);
  }

  return (
    <details className="tool-menu" ref={ref}>
      <summary onClick={toggle} className={`tool-button${text ? "" : " is-icon"}`} aria-label={text ? undefined : label} title={label}>{text ? <>{text}<Icon name="chevron" /></> : <Icon name={icon} />}</summary>
      <div>{children}</div>
    </details>
  );
}