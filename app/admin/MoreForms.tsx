"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import LoadMore from "./LoadMore";

/** Asks for a longer list through the address, so switches and menus on every card stay up to date. */
export default function MoreForms({ href, loaded }: { href: string; loaded: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <LoadMore loaded={loaded} pending={pending} onLoad={() => startTransition(() => router.replace(href, { scroll: false }))} />;
}
