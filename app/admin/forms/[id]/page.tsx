import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isAdmin } from "../../../lib/auth";
import { getFormByEditKey } from "../../../lib/forms";
import LoginForm from "../../LoginForm";
import FormEditor from "./FormEditor";

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return <LoginForm />;
  const editKey = (await params).id;
  const form = await getFormByEditKey(editKey);
  if (!form) notFound();
  const { id, accepting, responseLimit, closesAt, ...content } = form;
  return <FormEditor key={id} id={id} editKey={editKey} accepting={accepting} settings={{ responseLimit, closesAt }} initial={content} />;
}

export default function EditFormPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="tool-muted" role="status">Loading form…</p>}><Editor params={params} /></Suspense>;
}
