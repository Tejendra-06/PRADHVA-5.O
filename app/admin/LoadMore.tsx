"use client";

import { useEffect, useRef } from "react";

/** The end of a list: loads more when it is nearly in view. Also a button, for keyboards and after a failure. */
export default function LoadMore({ onLoad, pending, failed = false, loaded }: {
  onLoad: () => void;
  pending: boolean;
  /** Waits for the button, so an outage isn't met with endless retries. */
  failed?: boolean;
  /** How many are shown. A change checks again whether the end is still in view. */
  loaded: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const load = useRef(onLoad);
  useEffect(() => { load.current = onLoad; });

  useEffect(() => {
    if (pending || failed || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) load.current(); },
      // The nearest box that scrolls, or else the window.
      { root: ref.current.closest("[data-scroll-box]"), rootMargin: "300px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [pending, failed, loaded]);

  return (
    <div className="load-more" ref={ref}>
      {failed && <p className="tool-error" role="alert">Couldn&rsquo;t load more.</p>}
      <button className="tool-button" type="button" onClick={onLoad} disabled={pending}>{pending ? "Loading…" : failed ? "Try again" : "Load more"}</button>
    </div>
  );
}
