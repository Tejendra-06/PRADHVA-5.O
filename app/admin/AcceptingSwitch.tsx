"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setAccepting } from "./actions";

/** Opens or closes a form for responses. Saves straight away. */
export default function AcceptingSwitch({ id, accepting, label = "Accepting responses", name }: {
  id: string;
  accepting: boolean;
  label?: string;
  /** Says what the switch does when the visible label is only a state. */
  name?: string;
}) {
  const [on, setOn] = useOptimistic(accepting);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function toggle() {
    startTransition(async () => {
      setOn(!on);
      try {
        await setAccepting(id, !on);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <div className="tool-switch-field">
      <button className="tool-switch" type="button" role="switch" aria-checked={on} aria-label={name} disabled={pending} onClick={toggle}>{label}</button>
      {failed && <span className="tool-error" role="alert">Couldn&rsquo;t update. Try again.</span>}
    </div>
  );
}