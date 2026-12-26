import { Suspense } from "react";
import { isAdmin } from "../lib/auth";
import Events from "./events/Events";
import Forms from "./Forms";
import LoginForm from "./LoginForm";

async function Tab({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  if (!(await isAdmin())) return <LoginForm />;
  const { tab, q, show } = await searchParams;
  return tab === "forms" ? <Forms search={typeof q === "string" ? q : ""} show={Number(show ?? 0)} /> : <Events />;
}

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return <Suspense fallback={<p className="tool-muted" role="status">Loading…</p>}><Tab searchParams={searchParams} /></Suspense>;
}