import { notFound } from "next/navigation";
import { connection } from "next/server";
import Image from "next/image";
import { events, eventVariants } from "../../data/events";
import { getRegistrations, type Registration } from "../../lib/forms";
import EventCard from "../EventCard";
import { Suspense } from "react";

export function generateStaticParams() {
  return events.map((event) => ({ eventCategory: event.slug }));
}

type Category = (typeof events)[number];

function EventGroups({ category, registrations }: { category: Category; registrations?: Map<string, Registration> }) {
  return category.groups.map((group) => (
    <section className="category-group" key={group.title ?? category.slug}>
      {group.title && <h2>{group.title}</h2>}
      <div className="category-grid">
        {group.items.map((item) => (
          <EventCard key={item} name={item} variants={eventVariants(category.slug, item).map((variant) => ({
            ...variant,
            registration: registrations?.get(variant.key) ?? null,
          }))} />
        ))}
      </div>
    </section>
  ));
}

async function LiveEventGroups({ category }: { category: Category }) {
  await connection(); // Outside the catch below, which would swallow the signal that ends prerendering.
  const registrations = await getRegistrations().catch((error: unknown) => {
    // The event list itself doesn't need the database, so keep showing it.
    console.error("Could not load event registrations:", error);
    return null;
  });
  if (!registrations) {
    return (
      <>
        <p className="category-notice" role="alert">Registration links are unavailable right now. Please try again shortly.</p>
        <EventGroups category={category} />
      </>
    );
  }
  return <EventGroups category={category} registrations={registrations} />;
}

async function CategoryDetails({ params }: { params: Promise<{ eventCategory: string }> }) {
  const { eventCategory } = await params;
  const category = events.find((event) => event.slug === eventCategory);
  if (!category) notFound();

  const eventCount = category.groups.reduce((total, group) => total + group.items.length, 0);

  return (
    <>
      <div className="category-background-emblem" aria-hidden="true">
        <Image src={category.emblem} alt="" fill sizes="(max-width: 700px) 80vw, 560px" />
      </div>
      <header className="category-heading">
        <Image className="category-heading-emblem" src={category.emblem} alt="" sizes="120px" loading="eager" />
        <div>
          <h1>{category.name}</h1>
        </div>
        {eventCount > 0 && <p className="category-count"><strong>{String(eventCount).padStart(2, "0")}</strong> EVENTS</p>}
      </header>
      <div className="category-list" tabIndex={0} aria-label={`${category.name} events`}>
      {category.groups.length === 0 ? (
        <p className="category-empty">Event details coming soon.</p>
      ) : (
        <Suspense fallback={<EventGroups category={category} />}>
          <LiveEventGroups category={category} />
        </Suspense>
      )}
      </div>
    </>
  );
}

export default function EventCategoryPage({ params }: { params: Promise<{ eventCategory: string }> }) {
  return (
    <Suspense fallback={<header className="category-heading"><div><h1>Events</h1><p role="status">Loading event details…</p></div></header>}>
      <CategoryDetails params={params} />
    </Suspense>
  );
}
