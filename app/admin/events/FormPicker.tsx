"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import type { FormOption } from "../../lib/forms";
import { assignForm, createFormForEvent, searchForms } from "../actions";
import CreateButton from "../CreateButton";
import Icon from "../Icon";
import MoreMenu, { closeMenu } from "../MoreMenu";

/** Gives an event its form: a new one, or one that already exists. */
export default function FormPicker({ eventKey, eventName, linked, latest }: {
  eventKey: string;
  eventName: string;
  linked?: { editKey: string; title: string };
  /** Offered until something is searched for. */
  latest: FormOption[];
}) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  /** What a search found. Null shows the latest forms. */
  const [found, setFound] = useState<FormOption[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const newest = useRef(0);

  function find(next: string) {
    setSearch(next);
    clearTimeout(timer.current);
    const request = ++newest.current;
    if (!next.trim()) return setFound(null);
    timer.current = setTimeout(async () => {
      const forms = await searchForms(next).catch(() => null);
      if (request !== newest.current) return; // They typed on, so a newer search is under way.
      setFailed(forms === null);
      if (forms) setFound(forms);
    }, 250);
  }

  function assign(next: string) {
    startTransition(async () => {
      try {
        await assignForm(eventKey, next);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <div role="group" aria-label={`Form for ${eventName}`}>
      {linked ? (
        <Link className="event-admin-linked" title={linked.title} href={`/admin/forms/${linked.editKey}`}>{linked.title}</Link>
      ) : (
        <div className="event-admin-choose">
          <form action={createFormForEvent.bind(null, eventKey)}><CreateButton /></form>
          {latest.length > 0
            ? (
              <MoreMenu label={`Select an existing form for ${eventName}`} text={pending ? "Linking…" : "Select existing"}>
                <input type="search" aria-label="Search forms by name" placeholder="Search"
                  value={search} onChange={(event) => find(event.target.value)} />
                <div className="event-admin-options">
                  {(found ?? latest).map(({ id, title }) => (
                    <button className="tool-button" type="button" key={id} disabled={pending} onClick={(event) => { closeMenu(event.currentTarget); assign(id); }}><span>{title}</span></button>
                  ))}
                  {found?.length === 0 && <p className="tool-muted" role="status">No forms match.</p>}
                </div>
              </MoreMenu>
            )
            : <button className="tool-button" type="button" disabled title="There are no forms yet">Select existing<Icon name="chevron" /></button>}
        </div>
      )}
      {failed && <p className="tool-error" role="alert">That didn&rsquo;t work. Try again.</p>}
    </div>
  );
}
