"use client";

import { useState, useTransition } from "react";
import { assignForm } from "./actions";
import ActionButton from "./ActionButton";
import { matches } from "./matches";
import MoreMenu, { closeMenu } from "./MoreMenu";

type Event = {
  key: string;
  label: string;
  /** The title of the form the event already has, if any. */
  taken?: string;
};

/** The events a form is for. One form can serve several; an event has one form. */
export default function EventLinks({ formId, linked, others }: { formId: string; linked: Event[]; others: Event[] }) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const found = others.filter(({ label }) => matches(label, search));

  function link(key: string) {
    startTransition(async () => {
      try {
        await assignForm(key, formId);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <section className="tool-card event-links">
      <h2>Events</h2>
      {linked.length === 0
        ? <p className="tool-muted">Not linked to an event yet. Link one to show a Register button on its card.</p>
        : (
          <ul>
            {linked.map(({ key, label }) => (
              <li key={key}>{label}<ActionButton icon="unlink" label={`Unlink ${label}`} action={assignForm.bind(null, key, "")} /></li>
            ))}
          </ul>
        )}
      <MoreMenu label="Link this form to an event" text={pending ? "Linking…" : "Link to event"}>
        <input type="search" aria-label="Search events by name" placeholder="Search"
          value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="event-admin-options">
          {found.map(({ key, label, taken }) => (
            <button className="tool-button" type="button" key={key} disabled={pending || taken !== undefined} onClick={(event) => { closeMenu(event.currentTarget); link(key); }}>
              <span>{label}{taken !== undefined && <small>Already has “{taken}”</small>}</span>
            </button>
          ))}
          {found.length === 0 && <p className="tool-muted" role="status">No events match.</p>}
        </div>
      </MoreMenu>
      {failed && <p className="tool-error" role="alert">Couldn&rsquo;t link the event. Try again.</p>}
    </section>
  );
}
