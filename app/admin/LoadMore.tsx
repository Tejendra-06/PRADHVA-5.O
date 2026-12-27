"use client";

import { useEffect, useRef } from "react";

/** The end of a list: loads more when it is nearly in view. Also a button, for keyboards. */
export default function LoadMore({ onLoad, pending, loaded }: {
  onLoad: () => void;
  pending: boolean;
  /** How many are shown. A change checks again whether the end is still in view. */
  loaded: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const load = useRef(onLoad);
  useEffect(() => { load.current = onLoad; });

  useEffect(() => {
    if (pending || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) load.current(); },
      { rootMargin: "300px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [pending, loaded]);

  return (
    <div className="load-more" ref={ref}>
      <button className="tool-button" type="button" onClick={onLoad} disabled={pending}>{pending ? "Loading…" : "Load more"}</button>
    </div>
  );
}
