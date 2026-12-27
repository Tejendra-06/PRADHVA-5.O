import "server-only";
import { connection } from "next/server";
import { requireAdmin } from "./auth";
import { query } from "./db";
import { eventLabels } from "../data/events";
import { OTHER_PREFIX, type Answers, type FormContent, type ResponseLimit } from "./questions";

export type Form = FormContent & { id: string; accepting: boolean; responseLimit: ResponseLimit; closesAt: Date | null };
export type FormSummary = { id: string; editKey: string; title: string; accepting: boolean; updated_at: Date; responses: number; events: string[] };
export type FormResponse = { id: string; email: string | null; answers: Answers; created_at: Date; edited_at: Date | null };
/** Where a page of responses ended. The time is text because a Date would drop its microseconds and skip rows. */
export type ResponseCursor = { at: string; id: string };
export type ResponsePage = { responses: FormResponse[]; next: ResponseCursor | null };
export type FormOption = { id: string; title: string };
export type Registration = { formId: string; open: boolean };

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

/** Open means switched on and not past the end time. Everything that asks uses this. */
const ACCEPTING = "(accepting and (closes_at is null or closes_at > now())) as accepting";
const FORM_COLUMNS = `id, title, description, confirmation, ${ACCEPTING}, response_limit as "responseLimit", closes_at as "closesAt", questions`;

/** Public: anyone with the responder link can read the form itself. Never add edit_key to it. */
export async function getForm(id: string): Promise<Form | null> {
  await connection();
  if (!isUuid(id)) return null;
  const rows = await query<Form>(`select ${FORM_COLUMNS} from forms where id = $1`, [id]);
  return rows[0] ?? null;
}

/** The form an editor link leads to. */
export async function getFormByEditKey(editKey: string): Promise<Form | null> {
  await requireAdmin();
  if (!isUuid(editKey)) return null;
  const rows = await query<Form>(`select ${FORM_COLUMNS} from forms where edit_key = $1`, [editKey]);
  return rows[0] ?? null;
}

/** Public: which events have a registration form, keyed by event key. */
export async function getRegistrations() {
  await connection();
  const rows = await query<{ event_key: string; form_id: string; accepting: boolean }>(
    `select event_key, form_id, ${ACCEPTING} from event_forms join forms on forms.id = form_id`,
  );
  return new Map<string, Registration>(rows.map((row) => [row.event_key, { formId: row.form_id, open: row.accepting }]));
}

const FORMS_STEP = 24;
const RESPONSES_STEP = 50;
const OPTIONS_SHOWN = 20;

const SUMMARY_COLUMNS = `id, edit_key as "editKey", title, ${ACCEPTING}, updated_at,
  (select count(*)::int from form_responses where form_id = forms.id) as responses,
  array(select event_key from event_forms where form_id = forms.id order by event_key) as events`;

const searchWords = (search: string) => search.slice(0, 100).toLowerCase().split(/\s+/).filter(Boolean);
const likePattern = (word: string) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;

/** The first `show` forms, newest change first, in steps of 24. Each word searched for must be in the title or a linked event's name. */
export async function listForms(search: string, show: number) {
  await requireAdmin();
  const values: unknown[] = [];
  const conditions = searchWords(search).map((word) => {
    // Event names are in the code, not the database, so look those up here.
    const keys = [...eventLabels].filter(([, label]) => label.toLowerCase().includes(word)).map(([key]) => key);
    values.push(likePattern(word), keys);
    return `(title ilike $${values.length - 1} or exists (select 1 from event_forms where form_id = forms.id and event_key = any($${values.length})))`;
  });
  const where = conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";
  const [{ total }] = await query<{ total: number }>(`select count(*)::int as total from forms ${where}`, values);
  const limit = Math.min(Math.max(1, Math.ceil(show / FORMS_STEP) || 1) * FORMS_STEP, 1200);
  const forms = await query<FormSummary>(
    `select ${SUMMARY_COLUMNS} from forms ${where} order by updated_at desc, id limit ${limit}`, values,
  );
  return { forms, total, next: total > limit && limit < 1200 ? limit + FORMS_STEP : null };
}

/** The forms linked to events. There are never more than there are events. */
export async function listLinkedForms() {
  await requireAdmin();
  return query<FormSummary>(`select ${SUMMARY_COLUMNS} from forms where id in (select form_id from event_forms)`);
}

/** The keys of the events a form is linked to. */
export async function listFormEvents(formId: string) {
  await requireAdmin();
  const rows = await query<{ event_key: string }>("select event_key from event_forms where form_id = $1", [formId]);
  return rows.map((row) => row.event_key);
}

/** A few forms to choose from: the latest, or the latest that match. */
export async function findForms(search: string) {
  await requireAdmin();
  return query<FormOption>(
    `select id, title from forms where title ilike all($1::text[]) order by updated_at desc, id limit ${OPTIONS_SHOWN}`,
    [searchWords(search).map(likePattern)],
  );
}

const RESPONSES = "select id, email, answers, created_at, edited_at from form_responses where form_id = $1 order by created_at desc, id desc";

/** The latest responses, or the ones after a cursor. */
export async function listResponses(formId: string, after?: ResponseCursor): Promise<ResponsePage> {
  await requireAdmin();
  const rows = await query<FormResponse & { at: string }>(
    `select id, email, answers, created_at, edited_at, created_at::text as at from form_responses
     where form_id = $1 and ($2::timestamptz is null or (created_at, id) < ($2::timestamptz, $3::uuid))
     order by created_at desc, id desc limit ${RESPONSES_STEP + 1}`, // One extra shows whether there are more.
    [formId, after?.at ?? null, after?.id ?? null],
  );
  const shown = rows.slice(0, RESPONSES_STEP);
  const last = shown.at(-1);
  return {
    responses: shown.map(({ id, email, answers, created_at, edited_at }) => ({ id, email, answers, created_at, edited_at })),
    next: last && rows.length > shown.length ? { at: last.at, id: last.id } : null,
  };
}

export async function countResponses(formId: string) {
  await requireAdmin();
  const [{ total }] = await query<{ total: number }>("select count(*)::int as total from form_responses where form_id = $1", [formId]);
  return total;
}

/** Every response, for the download. Deliberately has no limit: a cut-off export would lose people unnoticed. */
export async function listAllResponses(formId: string) {
  await requireAdmin();
  return query<FormResponse>(RESPONSES, [formId]);
}

/** How often each answer was given, over all responses. Free-text "Other" answers count together. */
export async function countAnswers(formId: string, questionIds: string[]) {
  await requireAdmin();
  return query<{ question: string; answer: string; count: number }>(
    `select question, case when starts_with(answer, $3) then 'Other' else answer end as answer, count(*)::int as count
     from form_responses
     cross join jsonb_each(answers) as given (question, value)
     cross join jsonb_array_elements_text(case jsonb_typeof(value) when 'array' then value else jsonb_build_array(value) end) as answer
     where form_id = $1 and question = any($2)
     group by 1, 2 order by 1, 3 desc, 2`,
    [formId, questionIds, OTHER_PREFIX],
  );
}

/** The form's spreadsheet, and whether it has every change. */
export async function getSheetStatus(formId: string) {
  await requireAdmin();
  const [row] = await query<{ spreadsheet_id: string | null; current: boolean }>(
    "select spreadsheet_id, sheet_synced = sheet_version as current from forms where id = $1", [formId],
  );
  return { spreadsheetId: row?.spreadsheet_id ?? null, current: row?.current ?? true };
}
