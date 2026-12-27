"use server";

import { createHash } from "node:crypto";
import { query, transaction } from "../../lib/db";
import { getForm } from "../../lib/forms";
import { checkAnswers, takenErrors, uniqueKeys, type Answers, type Question } from "../../lib/questions";
import { withinLimit } from "../../lib/rateLimit";
import { queueSync } from "../../lib/sheets";
import { getStudentEmail } from "../../lib/student";

export type SubmitResult = { status: "sent" | "closed" | "signed-out" | "already" | "busy" } | { status: "invalid"; errors: Record<string, string> };

/** What the signed-in student last submitted to this form, or null. */
export async function loadMyAnswers(formId: string, token: string) {
  const email = await getStudentEmail(token);
  if (!email) throw new Error("College sign-in required.");
  if (!(await withinLimit(`load:${email}`, 30, 60))) throw new Error("Too many requests.");
  const form = await getForm(formId);
  if (!form) return null;
  const [response] = await query<{ answers: Answers }>(
    "select answers from form_responses where form_id = $1 and email = $2 order by created_at desc limit 1", [form.id, email],
  );
  return response?.answers ?? null;
}

/** False when they have no response to change. */
async function changeResponse(run: typeof query, formId: string, email: string, answers: string, keys: string[]) {
  const changed = await run(
    `update form_responses set answers = $3, unique_keys = $4, edited_at = now()
     where id = (select id from form_responses where form_id = $1 and email = $2 order by created_at desc limit 1) returning id`,
    [formId, email, answers, keys],
  );
  return changed.length > 0;
}

/** False when the form allows one response each and they already have one. */
async function addResponse(run: typeof query, formId: string, email: string, answers: string, keys: string[], once: boolean) {
  const added = await run(
    `insert into form_responses (form_id, email, answers, unique_keys, once_email)
     select $1::uuid, $2::text, $3::jsonb, $4::text[], case when $5::boolean then $2::text end
     where not $5::boolean or not exists (select 1 from form_responses where form_id = $1::uuid and email = $2::text)
     on conflict (form_id, once_email) do nothing returning id`,
    [formId, email, answers, keys, once],
  );
  return added.length > 0;
}

/** Hashed because a long answer is too big for the index. */
const hashedKeys = (questions: Question[], answers: Answers) =>
  uniqueKeys(questions, answers).map((key) => createHash("sha256").update(key).digest("base64"));

/** Other responses that share a unique answer with this one. The form must be locked. */
async function findClashes(run: typeof query, formId: string, email: string, questions: Question[], keys: string[], countOwn: boolean) {
  if (keys.length === 0) return [];
  // Keys are missing after the form's unique settings change. The next submission fills them in, once.
  const missing = await run<{ id: string; answers: Answers }>(
    "select id, answers from form_responses where form_id = $1 and unique_keys is null", [formId],
  );
  if (missing.length > 0) {
    await run(
      `update form_responses set unique_keys = filled.keys
       from jsonb_to_recordset($1::jsonb) as filled (id uuid, keys text[]) where form_responses.id = filled.id`,
      [JSON.stringify(missing.map(({ id, answers }) => ({ id, keys: hashedKeys(questions, answers) })))],
    );
  }
  const rows = await run<{ answers: Answers }>(
    `select answers from form_responses where form_id = $1 and unique_keys && $4::text[] and ($3::boolean or id is distinct from
       (select id from form_responses where form_id = $1 and email = $2 order by created_at desc limit 1))`,
    [formId, email, countOwn, keys],
  );
  return rows.map((row) => row.answers);
}

export async function submitResponse(formId: string, input: unknown, token: string): Promise<SubmitResult> {
  const email = await getStudentEmail(token);
  if (!email) return { status: "signed-out" };
  // By email, not network address: everyone on the campus Wi-Fi may share one.
  if (!(await withinLimit(`submit:${email}`, 10, 60))) return { status: "busy" };
  const form = await getForm(formId);
  if (!form?.accepting) return { status: "closed" };

  const { answers, errors } = checkAnswers(form.questions, input);
  if (Object.keys(errors).length > 0) return { status: "invalid", errors };

  const multiple = form.responseLimit === "multiple";
  const editable = form.responseLimit === "editable";
  const result = await transaction(async (run): Promise<SubmitResult> => {
    // Of two people submitting the same roll number at once, the second waits here and then sees the first one's response.
    // Read again under the lock, in case an organiser has just changed what must be unique.
    const [locked] = await run<{ questions: Question[] }>("select questions from forms where id = $1 for update", [form.id]);
    if (!locked) return { status: "closed" };
    const { questions } = locked;
    const keys = hashedKeys(questions, answers);
    const taken = takenErrors(questions, answers, await findClashes(run, form.id, email, questions, keys, multiple));
    if (Object.keys(taken).length > 0) return { status: "invalid", errors: taken };
    const save = [run, form.id, email, JSON.stringify(answers), keys] as const;
    const saved = (editable && await changeResponse(...save))
      || await addResponse(...save, !multiple)
      || (editable && await changeResponse(...save)); // Another tab submitted first, a moment ago.
    return { status: saved ? "sent" : "already" };
  });
  if (result.status !== "sent") return result;
  // The response is saved by now, so trouble with the sheet must not report it as failed.
  await queueSync(form.id).catch((error) => console.error(error));
  return result;
}
