"use server";

import { query } from "../../lib/db";
import { getForm } from "../../lib/forms";
import { checkAnswers, type Answers } from "../../lib/questions";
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
async function changeResponse(formId: string, email: string, answers: string) {
  const changed = await query(
    `update form_responses set answers = $3, edited_at = now()
     where id = (select id from form_responses where form_id = $1 and email = $2 order by created_at desc limit 1) returning id`,
    [formId, email, answers],
  );
  return changed.length > 0;
}

/** False when the form allows one response each and they already have one. */
async function addResponse(formId: string, email: string, answers: string, once: boolean) {
  const added = await query(
    `insert into form_responses (form_id, email, answers, once_email)
     select $1::uuid, $2::text, $3::jsonb, case when $4::boolean then $2::text end
     where not $4::boolean or not exists (select 1 from form_responses where form_id = $1::uuid and email = $2::text)
     on conflict (form_id, once_email) do nothing returning id`,
    [formId, email, answers, once],
  );
  return added.length > 0;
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

  const save = [form.id, email, JSON.stringify(answers)] as const;
  const editable = form.responseLimit === "editable";
  const saved = (editable && await changeResponse(...save))
    || await addResponse(...save, form.responseLimit !== "multiple")
    || (editable && await changeResponse(...save)); // Another tab submitted first, a moment ago.
  if (!saved) return { status: "already" };
  // The response is saved by now, so trouble with the sheet must not report it as failed.
  await queueSync(form.id).catch((error) => console.error(error));
  return { status: "sent" };
}
