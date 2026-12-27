"use client";

import Link from "next/link";
import { useState } from "react";
import type { Registration } from "../lib/forms";

export type EventVariant = { division: string | null; key: string; registration: Registration | null };

export default function EventCard({ name, variants }: { name: string; variants: EventVariant[] }) {
  // Starts on a division that can be registered for, so an open one isn't hidden behind the toggle.
  const [selected, setSelected] = useState(() => Math.max(0, variants.findIndex((variant) => variant.registration?.open)));
  const { key, division, registration } = variants[selected];
  // A single division is still shown, so a girls-only event says so.
  const split = variants.length > 1 || variants[0]?.division != null;

  return (
    <article className={`category-card${registration?.open ? " is-open" : ""}`}>
      <div className="category-card-title">
        <h3>{name}</h3>
        <p aria-live="polite">{registration ? (registration.open ? "Registration open" : "Registration closed") : "Coming soon"}</p>
      </div>
      {(split || registration?.open) && (
        <div className="category-card-actions">
          {split && (
            <div className="event-division" role="group" aria-label={`${name} division`}>
              {variants.map((variant, index) => (
                <button key={variant.key} type="button" aria-pressed={index === selected} onClick={() => setSelected(index)}>{variant.division}</button>
              ))}
            </div>
          )}
          {registration?.open && (
            <Link className="category-register" href={`/forms/${registration.formId}?event=${encodeURIComponent(key)}`}
              aria-label={`Register for ${name}${division ? ` (${division})` : ""}`}>REGISTER</Link>
          )}
        </div>
      )}
    </article>
  );
}
