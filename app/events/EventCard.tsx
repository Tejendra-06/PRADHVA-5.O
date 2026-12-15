"use client";

import { useState } from "react";

export default function EventCard({ name, showDivision }: { name: string; showDivision: boolean }) {
  const [division, setDivision] = useState<"Boys" | "Girls">("Boys");

  return (
    <article className="category-card">
      <div className="category-card-heading">
        <h3>{name}</h3>
        {showDivision && (
          <div className="event-division" role="group" aria-label={`${name} division`}>
            {(["Boys", "Girls"] as const).map((option) => (
              <button key={option} type="button" aria-pressed={division === option} onClick={() => setDivision(option)}>{option}</button>
            ))}
          </div>
        )}
      </div>
      <span>COMING SOON</span>
    </article>
  );
}
