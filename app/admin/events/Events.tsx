import Image from "next/image";
import Link from "next/link";
import { eventLabels, events, eventVariants } from "../../data/events";
import FormPanel from "../../forms/FormPanel";
import { findForms, listLinkedForms } from "../../lib/forms";
import AcceptingSwitch from "../AcceptingSwitch";
import { assignForm, previewForm } from "../actions";
import ActionButton from "../ActionButton";
import Icon from "../Icon";
import EventJump from "./EventJump";
import FormPicker from "./FormPicker";

/** The Events tab. The page checks for admin first. */
export default async function Events() {
  const [forms, latest] = await Promise.all([listLinkedForms(), findForms("")]);
  const formByEvent = new Map(forms.flatMap((form) => form.events.map((key) => [key, form] as const)));

  const categories = events.map((category) => {
    const groups = category.groups.map((group) => ({
      title: group.title,
      items: group.items.map((name) => ({ name, variants: eventVariants(category.slug, name) })),
    }));
    const keys = groups.flatMap((group) => group.items.flatMap((item) => item.variants.map((variant) => variant.key)));
    return { ...category, groups, total: keys.length, linked: keys.filter((key) => formByEvent.has(key)).length };
  });

  return (
    <>
      <div>
        <h1>Events</h1>
      </div>

      <EventJump categories={categories} />

      {categories.map((category) => (
        <section className="event-admin-category" id={category.slug} key={category.slug}>
          <div className="event-admin-heading">
            <Image src={category.emblem} alt="" sizes="64px" />
            <h2>{category.name}</h2>
          </div>
          {category.groups.length === 0 && <p className="tool-muted">Coming soon.</p>}
          {category.groups.map((group) => (
            <div className="event-admin-group" key={group.title ?? category.slug}>
              {group.title && <h3>{group.title}</h3>}
              <ul className="event-admin-grid">
                {group.items.map(({ name, variants }) => (
                  <li className="tool-card" key={name}>
                    <strong>{name}</strong>
                    {variants.map(({ division, key }) => {
                      const form = formByEvent.get(key);
                      return (
                        <div className="event-admin-entry" key={key}>
                          <div className="event-admin-pick">
                            {division && <span className="tool-muted">{division}</span>}
                            <FormPicker eventKey={key} eventName={eventLabels.get(key) ?? name} linked={form && { editKey: form.editKey, title: form.title }} latest={latest} />
                          </div>
                          {form && (
                            <div className="event-admin-links">
                              <AcceptingSwitch id={form.id} accepting={form.accepting} label={form.accepting ? "Open" : "Closed"} name={`Accept responses for ${form.title}`} />
                              <Link className="tool-link" href={`/admin/forms/${form.editKey}/responses`}>Responses <b>{form.responses}</b></Link>
                              <FormPanel label="Preview"icon={<Icon name="eye" />} className="tool-button is-icon" title={form.title} load={previewForm.bind(null, form.id)} />
                              <Link className="tool-button is-icon" href={`/admin/forms/${form.editKey}`} aria-label="Edit" title="Edit"><Icon name="edit" /></Link>
                              <ActionButton icon="unlink" label="Unlink" action={assignForm.bind(null, key, "")} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
