"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

/** Searches all forms, not only the page on screen, by putting the words in the address. */
export default function FormSearch({ search }: { search: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function change(next: string) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const query = new URLSearchParams({ tab: "forms", ...(next.trim() && { q: next.trim() }) });
      startTransition(() => router.replace(`/admin?${query}`, { scroll: false }));
    }, 250);
  }

  return (
    <input type="search" aria-label="Search forms by name or event" placeholder="Search by name or event" maxLength={100}
      defaultValue={search} aria-busy={pending} onChange={(event) => change(event.target.value)} />
  );
}
