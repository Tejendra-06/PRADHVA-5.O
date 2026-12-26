import { notFound } from "next/navigation";
import { Suspense } from "react";
import { eventLabels } from "../../../../data/events";
import FormPanel from "../../../../forms/FormPanel";
import { isAdmin } from "../../../../lib/auth";
import { formatDate, toDateInput } from "../../../../lib/date";
import { getFormByEditKey, listLinkedForms } from "../../../../lib/forms";
import AcceptingSwitch from "../../../AcceptingSwitch";
import { deleteFormAndLeave, previewForm } from "../../../actions";
import ActionButton from "../../../ActionButton";
import EndTime from "../../../EndTime";
import EventLinks from "../../../EventLinks";
import Icon from "../../../Icon";
import LoginForm from "../../../LoginForm";
import ResponseLimitPicker from "../../../ResponseLimitPicker";
import FormTabs from "../FormTabs";

async function Settings({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return <LoginForm />;
  const editKey = (await params).id;
  const form = await getFormByEditKey(editKey);
  if (!form) notFound();

  const formByEvent = new Map((await listLinkedForms()).flatMap((item) => item.events.map((key) => [key, item] as const)));
  const allEvents = [...eventLabels].map(([key, label]) => ({ key, label, taken: formByEvent.get(key)?.title }));
  const isLinked = ({ key }: { key: string }) => formByEvent.get(key)?.id === form.id;

  const { closesAt, accepting } = form;
  const note = !closesAt ? "The form stays open until you close it."
    : accepting ? `Closes by itself on ${formatDate(closesAt)}.`
    : `The form is closed now. Its end time is ${formatDate(closesAt)}.`;

  return (
    <>
      <FormTabs id={form.id} editKey={editKey} current="settings"
        preview={<FormPanel label="Preview" icon={<Icon name="eye" />} className="tool-button is-icon" title={form.title} load={previewForm.bind(null, form.id)} />} />
      <div className="tool-title-row">
        <h1>{form.title}</h1>
        <AcceptingSwitch id={form.id} accepting={accepting} />
      </div>
      <EventLinks formId={form.id} linked={allEvents.filter(isLinked)} others={allEvents.filter((event) => !isLinked(event))} />
      <ResponseLimitPicker id={form.id} limit={form.responseLimit} />
      <EndTime id={form.id} value={closesAt ? toDateInput(closesAt) : ""} note={note} />
      <section className="tool-card">
        <h2>Delete form</h2>
        <p className="tool-muted">Deletes the form and every response to it. A Google Sheet it already has stays in Drive.</p>
        <div className="tool-actions">
          <ActionButton danger label="Delete form" action={deleteFormAndLeave.bind(null, form.id)}
            confirm={{ title: "Delete this form?", text: `“${form.title}” and all its responses will be deleted. This can’t be undone.` }} />
        </div>
      </section>
    </>
  );
}

export default function SettingsPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="tool-muted" role="status">Loading settings…</p>}><Settings params={params} /></Suspense>;
}
