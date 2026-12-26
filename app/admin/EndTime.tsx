"use client";

import { useActionState } from "react";
import { setEndTime } from "./actions";

/** Sets when the form closes by itself. Times are Indian time, wherever the organiser is. */
export default function EndTime({ id, value, note }: {
  id: string;
  /** Like 2027-01-28T18:00, or empty for no end time. */
  value: string;
  note: string;
}) {
  const [error, action, pending] = useActionState(setEndTime.bind(null, id), null);

  return (
    <form className="tool-card end-time" action={action}>
      <h2>End time</h2>
      <p className="tool-muted">{note}</p>
      <label htmlFor="end-time">Closes at</label>
      {/* The key shows the saved value again after it changes. */}
      <input id="end-time" key={value} name="end" type="datetime-local" defaultValue={value} max="2100-01-01T00:00"
        aria-invalid={error ? true : undefined} aria-describedby={error ? "end-time-error" : undefined} />
      {error && <p className="tool-error" id="end-time-error" role="alert">{error}</p>}
      <div className="tool-actions">
        <button className="tool-button is-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save end time"}</button>
        {value && <button className="tool-button" type="submit" name="remove" value="yes" disabled={pending}>Remove end time</button>}
      </div>
    </form>
  );
}
