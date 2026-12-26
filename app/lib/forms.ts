import "server-only";
import { connection } from "next/server";
import { query } from "./db";
import type { Answers, FormContent, ResponseLimit } from "./questions";

export type Form = FormContent & { id: string; accepting: boolean; responseLimit: ResponseLimit; closesAt: Date | null };
export type FormResponse = { id: string; email: string | null; answers: Answers; created_at: Date; edited_at: Date | null };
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

/** Public: which events have a registration form, keyed by event key. */
export async function getRegistrations() {
  await connection();
  const rows = await query<{ event_key: string; form_id: string; accepting: boolean }>(
    `select event_key, form_id, ${ACCEPTING} from event_forms join forms on forms.id = form_id`,
  );
  return new Map<string, Registration>(rows.map((row) => [row.event_key, { formId: row.form_id, open: row.accepting }]));
}
