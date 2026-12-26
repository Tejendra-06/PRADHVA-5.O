import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { eventLabels, events } from "../../data/events";
import { formatDate } from "../../lib/date";
import { getForm } from "../../lib/forms";
import ResponderForm from "./ResponderForm";

type Props = PageProps<"/forms/[id]">;

/** Leads back to the event the visitor came from, which its Register button puts in the address. */
async function BackRow({ searchParams }: Pick<Props, "searchParams">) {
  const { event } = await searchParams;
  const label = typeof event === "string" ? eventLabels.get(event) : undefined;
  const category = label && events.find(({ slug }) => slug === String(event).split("/")[0]);
  return (
    <div className="form-back">
      {category
        ? <Link className="category-back" href={`/events/${category.slug}`}>← BACK TO {category.name.toUpperCase()}</Link>
        // eslint-disable-next-line @next/next/no-html-link-for-pages -- A document navigation resets the landing page's scroll-snap state.
        : <a className="category-back" href="/#events">← BACK TO EVENTS</a>}
      {label && <p className="tool-muted">{label}</p>}
    </div>
  );
}

async function PublicForm({ params }: Pick<Props, "params">) {
  const form = await getForm((await params).id);
  if (!form) notFound();

  if (!form.accepting) {
    return (
      <section className="tool-card is-accent">
        <h1>{form.title}</h1>
        <p className="tool-muted">This form is no longer accepting responses. Contact the organisers if you think this is a mistake.</p>
      </section>
    );
  }
  return (
    <>
      {form.closesAt && <p className="tool-muted">Open until {formatDate(form.closesAt)}</p>}
      <ResponderForm form={form} />
    </>
  );
}

export default function FormPage({ params, searchParams }: Props) {
  return (
    <>
      <Suspense><BackRow searchParams={searchParams} /></Suspense>
      <Suspense fallback={<p className="tool-muted" role="status">Loading form…</p>}><PublicForm params={params} /></Suspense>
    </>
  );
}
