import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isAdmin } from "../../../lib/auth";
import { getFormByEditKey, listFormEvents } from "../../../lib/forms";
import { parseFormContent } from "../../../lib/questions";
import LoginForm from "../../LoginForm";
import FormEditor from "./FormEditor";
import { suggestionsFor } from "./suggestions";

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return <LoginForm />;
  const editKey = (await params).id;
  const form = await getFormByEditKey(editKey);
  if (!form) notFound();
  const { id, accepting, responseLimit, closesAt, ...content } = form;
  // Parsed again because forms saved by an earlier version lack newer settings.
  return <FormEditor key={id} id={id} editKey={editKey} accepting={accepting} settings={{ responseLimit, closesAt }} suggestions={suggestionsFor(await listFormEvents(id))} initial={parseFormContent(content)} />;
}

export default function EditFormPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="tool-muted" role="status">Loading form…</p>}><Editor params={params} /></Suspense>;
}
