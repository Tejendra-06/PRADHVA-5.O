import Link from "next/link";
import { eventLabels } from "../data/events";
import { listForms } from "../lib/forms";
import FormPanel from "../forms/FormPanel";
import { createForm, deleteForm, duplicateForm, previewForm } from "./actions";
import AcceptingSwitch from "./AcceptingSwitch";
import ActionButton from "./ActionButton";
import CopyLink from "./CopyLink";
import CreateButton from "./CreateButton";
import FormSearch from "./FormSearch";
import Icon from "./Icon";
import MoreMenu from "./MoreMenu";
import MoreForms from "./MoreForms";

/** The Forms tab. The page checks for admin first. */
export default async function Forms({ search, show }: { search: string; show: number }) {
  const { forms, total, next } = await listForms(search, show);
  const searching = search.trim() !== "";
  const create = <form action={createForm}><CreateButton /></form>;
  const more = new URLSearchParams({ tab: "forms", ...(searching && { q: search }), show: String(next) });

  return (
    <>
      <div className="tool-title-row form-search">
        <h1>Forms</h1>
        {(total > 0 || searching) && <div className="tool-actions"><FormSearch search={search} />{create}</div>}
      </div>
      <p className="sr-only" role="status">{searching && `${total} ${total === 1 ? "form" : "forms"} found`}</p>
      {total === 0 && (searching
        ? <p className="tool-card tool-empty">No forms match &ldquo;{search.trim()}&rdquo;.</p>
        : (
          <div className="tool-card tool-empty">
            <p>No forms yet. Create one to start collecting registrations.</p>
            {create}
          </div>
        ))}
      <ul className="tool-list form-grid">
        {forms.map((form) => (
          <li className="form-card" key={form.id}>
            <div className="tool-title-row">
              <div>
                <h2><Link href={`/admin/forms/${form.editKey}`}>{form.title}</Link></h2>
              </div>
              <AcceptingSwitch id={form.id} accepting={form.accepting} label={form.accepting ? "Open" : "Closed"} name={`Accept responses for ${form.title}`} />
            </div>
            <p className="tool-muted form-card-events">
              {form.events.length > 0
                ? form.events.map((key) => eventLabels.get(key) ?? key).join(", ")
                : "Not linked to an event"}
            </p>
            <div className="form-card-actions">
              <Link className="form-card-responses" href={`/admin/forms/${form.editKey}/responses`}>Responses <b>{form.responses}</b></Link>
              <FormPanel label={`Preview ${form.title}`} icon={<Icon name="eye" />} className="tool-button is-icon" title={form.title} load={previewForm.bind(null, form.id)} />
              <Link className="tool-button is-icon" href={`/admin/forms/${form.editKey}`} aria-label={`Edit ${form.title}`} title="Edit"><Icon name="edit" /></Link>
              <MoreMenu label={`More actions for ${form.title}`}>
                <CopyLink forVisitors path={`/forms/${form.id}`} label="Copy responder link" />
                <CopyLink path={`/admin/forms/${form.editKey}`} label="Copy editor link" />
                <ActionButton action={duplicateForm.bind(null, form.id)} label="Duplicate" />
                <ActionButton danger action={deleteForm.bind(null, form.id)} label="Delete"
                  confirm={{ title: "Delete this form?", text: `“${form.title}” and its ${form.responses} ${form.responses === 1 ? "response" : "responses"} will be deleted. This can’t be undone.` }} />
              </MoreMenu>
            </div>
          </li>
        ))}
      </ul>
      {next && <MoreForms href={`/admin?${more}`} loaded={forms.length} />}
    </>
  );
}
