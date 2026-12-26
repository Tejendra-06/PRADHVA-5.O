"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const tabs = [["Events", "/admin"], ["Forms", "/admin?tab=forms"]] as const;

/** The same tabs as the visitor site's top bar. */
export default function NavLinks() {
  const onForms = useSearchParams().get("tab") === "forms";
  // A form's own pages belong to the Forms tab.
  const current = usePathname() === "/admin" && !onForms ? "Events" : "Forms";
  return tabs.map(([label, href]) => (
    <Link key={label} href={href} className={label === current ? "active" : ""} aria-current={label === current ? "page" : undefined}>
      {label}
      {label === current && (
        <span className="nav-active-piece" aria-hidden="true">
          <Image src="/sport-images/chess-piece.jpg" alt="" width={12} height={12} />
        </span>
      )}
    </Link>
  ));
}
