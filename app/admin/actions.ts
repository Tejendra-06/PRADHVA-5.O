"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { eventLabels } from "../data/events";
import { getConfigProblem, requireAdmin, startSession } from "../lib/auth";
import { fromDateInput } from "../lib/date";
import { query, transaction } from "../lib/db";
import { findForms, getForm, isUuid, listResponses, type ResponseCursor } from "../lib/forms";
import { newQuestion, parseFormContent, responseLimits, uniqueRules, type Question, type ResponseLimit } from "../lib/questions";
import { clearLimit, visitorAddress, withinLimit } from "../lib/rateLimit";
import { queueSync, syncSheet } from "../lib/sheets";

export async function signIn(_previous: string | null, data: FormData) {
  const problem = getConfigProblem();
  if (problem) return problem;
  const key = `admin:${await visitorAddress()}`;
  try {
    // Counted before checking, so many guesses at once can't slip through.
    if (!(await withinLimit(key, 10, 15 * 60))) return "Too many tries. Wait 15 minutes, then try again.";
  } catch (error) {
    console.error(error);
    return "The database can't be reached. Try again shortly.";
  }
  if (!(await startSession(String(data.get("password") ?? "")))) return "That password is incorrect.";
  await clearLimit(key).catch((error) => console.error(error));
  refresh();
  return null;
}

export async function createForm() {
  await requireAdmin();
  const [form] = await query<{ edit_key: string }>(
    "insert into forms (title, questions) values ('Untitled form', $1) returning edit_key", [JSON.stringify([newQuestion()])],
  );
  redirect(`/admin/forms/${form.edit_key}`);
}

/** Makes a form named after the event and links it. It starts closed, so visitors don't see it half finished. */
export async function createFormForEvent(eventKey: string) {
  await requireAdmin();
  const title = eventLabels.get(eventKey);
  if (!title) throw new Error("Unknown event.");
  const [link] = await query<{ form_id: string }>(
    `with form as (insert into forms (title, questions, accepting) values ($2, $3, false) returning id)
     insert into event_forms (event_key, form_id) select $1, id from form
     on conflict (event_key) do update set form_id = excluded.form_id returning form_id`,
    [eventKey, title, JSON.stringify([newQuestion()])],
  );
  const [form] = await query<{ edit_key: string }>("select edit_key from forms where id = $1", [link.form_id]);
  redirect(`/admin/forms/${form.edit_key}`);
}

/** Unlike the public loader, this also returns closed forms. */
export async function previewForm(id: string) {
  await requireAdmin();
  return getForm(id);
}

export async function saveForm(id: string, input: unknown) {
  await requireAdmin();
  if (!isUuid(id)) return false;
  const form = parseFormContent(input);
  const saved = await transaction(async (run) => {
    const [before] = await run<{ questions: Question[] }>("select questions from forms where id = $1 for update", [id]);
    if (before && uniqueRules(before.questions) !== uniqueRules(form.questions)) {
      // The next submission works these out again.
      await run("update form_responses set unique_keys = null where form_id = $1 and unique_keys is not null", [id]);
    }
    return run<{ spreadsheet_id: string | null }>(
      `update forms set title = $2, description = $3, confirmation = $4, questions = $5, updated_at = now()
       where id = $1 returning spreadsheet_id`,
      [id, form.title, form.description, form.confirmation, JSON.stringify(form.questions)],
    );
  });
  if (saved[0]?.spreadsheet_id) await queueSync(id);
  return saved.length > 0;
}

/** Kept apart from saveForm so an editor left open elsewhere can't reopen or close the form. */
export async function setAccepting(id: string, accepting: boolean) {
  await requireAdmin();
  if (!isUuid(id)) return;
  // Reopening a form that has ended drops its old end time, which would close it again at once.
  await query(
    `update forms set accepting = $2, closes_at = case when $2 and closes_at <= now() then null else closes_at end where id = $1`,
    [id, accepting === true],
  );
  refresh();
}

export async function setResponseLimit(id: string, limit: ResponseLimit) {
  await requireAdmin();
  if (!isUuid(id) || !Object.hasOwn(responseLimits, limit)) throw new Error("Unknown form or limit.");
  await query("update forms set response_limit = $2 where id = $1", [id, limit]);
  refresh();
}

/** Returns what is wrong with the time, or null once saved. */
export async function setEndTime(id: string, _previous: string | null, data: FormData) {
  await requireAdmin();
  if (!isUuid(id)) return "This form no longer exists.";
  const end = data.has("remove") ? null : fromDateInput(String(data.get("end") ?? ""));
  if (!end && !data.has("remove")) return "Choose a date and time.";
  if (end && end.getTime() <= Date.now()) return "Choose a time in the future. To close the form now, turn off Accepting responses.";
  await query("update forms set closes_at = $2 where id = $1", [id, end]);
  refresh();
  return null;
}

export async function duplicateForm(id: string) {
  await requireAdmin();
  if (!isUuid(id)) return;
  await query(
    `insert into forms (title, description, confirmation, questions, response_limit)
     select left(title, 480) || ' (copy)', description, confirmation, questions, response_limit from forms where id = $1`, [id],
  );
  refresh();
}

export async function deleteForm(id: string) {
  await requireAdmin();
  if (!isUuid(id)) return;
  await query("delete from forms where id = $1", [id]);
  refresh();
}

/** For the form's own pages, which are gone once it is deleted. */
export async function deleteFormAndLeave(id: string) {
  await requireAdmin();
  if (isUuid(id)) await query("delete from forms where id = $1", [id]);
  redirect("/admin?tab=forms");
}

/** The next responses, as the table is scrolled. */
export async function loadResponses(formId: string, after: ResponseCursor) {
  await requireAdmin();
  if (!isUuid(formId) || !isUuid(after?.id)) throw new Error("Unknown form.");
  return listResponses(formId, { at: String(after.at), id: after.id });
}

export async function deleteResponse(id: string) {
  await requireAdmin();
  if (!isUuid(id)) return;
  const [deleted] = await query<{ form_id: string }>("delete from form_responses where id = $1 returning form_id", [id]);
  if (deleted) await queueSync(deleted.form_id);
  refresh();
}

/** Creates the form's Google spreadsheet, or catches it up if Google couldn't be reached earlier. */
export async function updateSheet(id: string) {
  await requireAdmin();
  if (!isUuid(id)) return;
  await syncSheet(id);
  refresh();
}

/** For the menu that gives an event an existing form. */
export async function searchForms(search: string) {
  return findForms(String(search)); // Checks for admin.
}

/** Links an event to a form, or unlinks it when formId is empty. */
export async function assignForm(eventKey: string, formId: string) {
  await requireAdmin();
  if (!eventLabels.has(eventKey) || (formId && !isUuid(formId))) throw new Error("Unknown event or form.");
  if (formId) {
    await query(
      `insert into event_forms (event_key, form_id) values ($1, $2)
       on conflict (event_key) do update set form_id = excluded.form_id`, [eventKey, formId],
    );
  } else {
    await query("delete from event_forms where event_key = $1", [eventKey]);
  }
  refresh();
}
