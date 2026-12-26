"use client";

import { useOptimistic, useState, useTransition } from "react";
import { responseLimits, type ResponseLimit } from "../lib/questions";
import { setResponseLimit } from "./actions";

/** Chooses how often one person may respond. Saves straight away. */
export default function ResponseLimitPicker({ id, limit }: { id: string; limit: ResponseLimit }) {
  const [selected, setSelected] = useOptimistic(limit);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"" | "saved" | "failed">("");

  function choose(next: ResponseLimit) {
    startTransition(async () => {
      setSelected(next);
      try {
        await setResponseLimit(id, next);
        setStatus("saved");
      } catch {
        setStatus("failed");
      }
    });
  }

  return (
    <fieldset className="tool-card response-limits">
      <legend>Responses per person</legend>
      {(Object.keys(responseLimits) as ResponseLimit[]).map((option) => (
        <label key={option}>
          <input type="radio" name="response-limit" checked={selected === option} disabled={pending} onChange={() => choose(option)} />
          <span>{responseLimits[option].label}<small>{responseLimits[option].hint}</small></span>
        </label>
      ))}
      <p role="status" className={status === "failed" ? "tool-error" : "tool-muted"}>
        {pending ? "Saving…" : status === "failed" ? "Couldn’t save that. Try again." : status === "saved" ? "Saved" : "Changes save automatically."}
      </p>
    </fieldset>
  );
}
