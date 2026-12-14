"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export default function RacketCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [imageReady, setImageReady] = useState(false);

  useEffect(() => {
    if (!imageReady || !cursorRef.current) return;

    const cursor = cursorRef.current;
    const media = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );

    const hideCursor = () => {
      cursor.classList.remove("is-visible", "is-swinging");
      document.documentElement.classList.remove("racket-cursor-active");
    };

    const showCursor = (event: PointerEvent) => {
      if (!media.matches || event.pointerType === "touch") return false;

      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-17.4%, -33.3%)`;
      cursor.classList.add("is-visible");
      document.documentElement.classList.add("racket-cursor-active");
      return true;
    };

    const swing = (event: PointerEvent) => {
      if (event.button !== 0 || !showCursor(event)) return;

      cursor.classList.remove("is-swinging");
      void cursor.offsetWidth;
      cursor.classList.add("is-swinging");
    };

    const finishSwing = () => cursor.classList.remove("is-swinging");
    const syncMedia = () => {
      if (!media.matches) hideCursor();
    };

    media.addEventListener("change", syncMedia);
    window.addEventListener("pointermove", showCursor, { passive: true });
    window.addEventListener("pointerdown", swing);
    window.addEventListener("blur", hideCursor);
    document.addEventListener("mouseleave", hideCursor);
    cursor.addEventListener("animationend", finishSwing);

    return () => {
      media.removeEventListener("change", syncMedia);
      window.removeEventListener("pointermove", showCursor);
      window.removeEventListener("pointerdown", swing);
      window.removeEventListener("blur", hideCursor);
      document.removeEventListener("mouseleave", hideCursor);
      cursor.removeEventListener("animationend", finishSwing);
      hideCursor();
    };
  }, [imageReady]);

  return (
    <div ref={cursorRef} className="racket-cursor" aria-hidden="true">
      <Image
        src="/sport-images/badminton-racket-cursor.png"
        alt=""
        width={48}
        height={48}
        loading="eager"
        onLoad={() => setImageReady(true)}
      />
    </div>
  );
}
