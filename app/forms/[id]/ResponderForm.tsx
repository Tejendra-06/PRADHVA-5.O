"use client";

import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import type { Form } from "../../lib/forms";
import { checkAnswers, DEFAULT_CONFIRMATION, OTHER_PREFIX, questionTitle, tableRows, type Answer, type Answers, type Question, type TableRow } from "../../lib/questions";
import { COLLEGE_DOMAIN } from "../../lib/college";
import FormattedText from "../Markdown";
import { useStudent } from "../useStudent";
import { checkMyLimit, deleteMyResponse, loadMyAnswers, submitResponse } from "./actions";

export default function ResponderForm({ form, preview = false }: { form: Form; preview?: boolean }) {
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"editing" | "sending" | "sent" | "closed" | "signed-out" | "already" | "busy" | "failed" | "limit" | "deleted">("editing");
  // Deleting is offered only after someone has changed their response and sent it again.
  const [updated, setUpdated] = useState(false);
  const [deleting, setDeleting] = useState<"idle" | "asking" | "working" | "failed" | "closed">("idle");
  // Why this person can't enter one more event of a limited set, such as a fourth group game.
  const [limitMessage, setLimitMessage] = useState("");
  // On submitting, a team list can be corrected and sent again.
  const [limitRetry, setLimitRetry] = useState(false);
  const student = useStudent(!preview);
  const formRef = useRef<HTMLFormElement>(null);

  // When one response each is allowed, find out first whether this person has one.
  const limit = form.responseLimit;
  const [earlier, setEarlier] = useState<{ email: string | null; found: boolean } | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const { user } = student;
  const mustCheck = !preview && limit !== "multiple" && user !== null && earlier?.email !== user.email;

  useEffect(() => {
    if (!mustCheck || !user || checkFailed) return;
    let active = true;
    user.getIdToken().then(async (token) => {
      const mine = await loadMyAnswers(form.id, token);
      // Someone changing their own response is never stopped by the limit.
      return { mine, tooMany: mine ? null : await checkMyLimit(form.id, token) };
    }).then(({ mine, tooMany }) => {
      if (!active) return;
      setEarlier({ email: user.email, found: mine !== null });
      // Also clears what somebody else signed in here had typed.
      setAnswers(mine ?? {});
      setErrors({});
      setLimitMessage(tooMany ?? "");
      setStatus(tooMany ? "limit" : mine && limit === "single" ? "already" : "editing");
    }).catch(() => { if (active) setCheckFailed(true); });
    return () => { active = false; };
  }, [mustCheck, user, checkFailed, form.id, limit]);

  function showErrors(next: Record<string, string>) {
    setErrors(next);
    setStatus("editing");
    const first = form.questions.find((question) => next[question.id]);
    if (first) formRef.current?.querySelector<HTMLElement>(`#${first.id} :is(input, textarea, select)`)?.focus();
  }

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const { errors: found } = checkAnswers(form.questions, answers);
    if (Object.keys(found).length > 0) return showErrors(found);

    setErrors({});
    if (preview) return setStatus("sent");
    if (!student.user) return setStatus("signed-out");
    setStatus("sending");
    const wasUpdate = earlier?.found === true;
    try {
      const result = await submitResponse(form.id, answers, await student.user.getIdToken());
      if (result.status === "invalid") showErrors(result.errors);
      else if (result.status === "limit") {
        setLimitMessage(result.message);
        setLimitRetry(true);
        setStatus("limit");
      } else {
        if (result.status === "sent") {
          setEarlier({ email: student.user.email, found: true });
          setUpdated(wasUpdate);
          setDeleting("idle");
        }
        setStatus(result.status);
      }
    } catch {
      setStatus("failed");
    }
  }

  async function deleteResponse() {
    if (!student.user) return setStatus("signed-out");
    setDeleting("working");
    try {
      const result = await deleteMyResponse(form.id, await student.user.getIdToken());
      if (result === "deleted" || result === "none") {
        setEarlier({ email: student.user.email, found: false });
        setAnswers({});
        setUpdated(false);
        setDeleting("idle");
        setStatus("deleted");
      } else setDeleting(result === "closed" ? "closed" : "failed");
    } catch {
      setDeleting("failed");
    }
  }

  function answer(id: string, value: Answer) {
    setAnswers((current) => ({ ...current, [id]: value }));
    setErrors((current) => ({ ...current, [id]: "" }));
  }

  if (!preview && !student.user) {
    return (
      <section className="tool-card is-accent">
        <h1>{form.title}</h1>
        {form.description && <p className="tool-prose">{form.description}</p>}
        <p className="tool-muted">Sign in with your @{COLLEGE_DOMAIN} account to fill in this form.</p>
        <div className="tool-actions">
          <button className="tool-button is-primary" type="button" onClick={student.signIn} disabled={!student.ready}>Sign in with Google</button>
        </div>
        {student.error && <p className="tool-error" role="alert">{student.error}</p>}
      </section>
    );
  }

  if (mustCheck) {
    return (
      <section className="tool-card is-accent">
        <h1>{form.title}</h1>
        {checkFailed ? (
          <div className="tool-actions" role="alert">
            <p className="tool-error">The form couldn&rsquo;t be loaded.</p>
            <button className="tool-button" type="button" onClick={() => setCheckFailed(false)}>Try again</button>
          </div>
        ) : <p className="tool-muted" role="status">Loading form…</p>}
      </section>
    );
  }

  if (status === "limit") {
    return (
      <section className="tool-card is-accent" role="alert">
        <h1>{form.title}</h1>
        <p className="tool-error">{limitMessage}</p>
        <p className="tool-muted">If this is wrong, contact the organisers.</p>
        {limitRetry && <button className="tool-button" type="button" onClick={() => setStatus("editing")}>Back to the form</button>}
      </section>
    );
  }

  if (status === "already") {
    return (
      <section className="tool-card is-accent" role="status">
        <h1>{form.title}</h1>
        <p>You&rsquo;ve already responded to this form as {student.user?.email}. It takes one response from each person, and responses can&rsquo;t be changed.</p>
        <p className="tool-muted">If something in it is wrong, contact the organisers.</p>
      </section>
    );
  }

  if (status === "deleted") {
    return (
      <section className="tool-card is-accent" role="status">
        <h1>{form.title}</h1>
        <p>Your response has been deleted. You can register for another event now.</p>
        <button className="tool-button" type="button" onClick={() => setStatus("editing")}>Fill in this form again</button>
      </section>
    );
  }

  if (status === "sent" || status === "closed") {
    return (
      <section className="tool-card is-accent" role="status">
        <h1>{form.title}</h1>
        {status === "sent"
          ? <FormattedText text={form.confirmation.trim() || DEFAULT_CONFIRMATION} />
          : <p>This form closed before your response was sent, so it wasn&rsquo;t recorded.</p>}
        {status === "sent" && limit === "multiple" && (
          <button className="tool-button" type="button" onClick={() => { setAnswers({}); setStatus("editing"); }}>Submit another response</button>
        )}
        {status === "sent" && limit === "editable" && (
          <button className="tool-button" type="button" onClick={() => setStatus("editing")}>Change your response</button>
        )}
        {status === "sent" && limit === "editable" && updated && (
          <div className="tool-actions">
            {deleting === "asking" ? (
              <>
                <p className="tool-error">Delete your response to this form? This can&rsquo;t be undone.</p>
                <button className="tool-button is-danger-solid" type="button" onClick={deleteResponse}>Yes, delete it</button>
                <button className="tool-button" type="button" onClick={() => setDeleting("idle")}>Cancel</button>
              </>
            ) : (
              <button className="tool-button" type="button" disabled={deleting === "working"} onClick={() => setDeleting("asking")}>
                {deleting === "working" ? "Deleting…" : "Delete my response"}
              </button>
            )}
            {deleting === "failed" && <p className="tool-error" role="alert">Your response wasn&rsquo;t deleted. Try again.</p>}
            {deleting === "closed" && <p className="tool-error" role="alert">This form has closed, so responses can&rsquo;t be deleted now.</p>}
          </div>
        )}
      </section>
    );
  }

  return (
    <form ref={formRef} className="tool-list" onSubmit={submit} noValidate>
      <section className="tool-card is-accent">
        <h1>{form.title}</h1>
        {form.description && <p className="tool-prose">{form.description}</p>}
        {form.questions.some((question) => question.required) && <p className="tool-error">* Required</p>}
        {student.user && (
          <div className="tool-actions">
            <p className="tool-muted">Submitting as {student.user.email}</p>
            <button className="tool-button" type="button" onClick={student.signOut}>Sign out</button>
          </div>
        )}
        {limit === "single" && <p className="tool-muted">You can respond once, and can&rsquo;t change it afterwards.</p>}
        {limit === "editable" && <p className="tool-muted">{earlier?.found ? "You’ve already responded. Change your answers below and submit again." : "You can respond once, and change it while the form is open."}</p>}
      </section>

      {form.questions.map((question) => question.type === "section" ? (
        <section className="tool-section" key={question.id}>
          <h2>{questionTitle(question)}</h2>
          {question.description && <p className="tool-prose">{question.description}</p>}
        </section>
      ) : (
        <fieldset className={`tool-card${errors[question.id] ? " has-error" : ""}`} id={question.id} key={question.id}
          aria-describedby={errors[question.id] ? `${question.id}-error` : undefined}>
          <legend>{questionTitle(question)}{question.required && <span className="tool-error"> *<span className="sr-only"> required</span></span>}</legend>
          {question.description && <p className="tool-prose">{question.description}</p>}
          <Field question={question} value={answers[question.id]} invalid={Boolean(errors[question.id])} onChange={(value) => answer(question.id, value)} />
          {errors[question.id] && <p className="tool-error" id={`${question.id}-error`} role="alert">{errors[question.id]}</p>}
        </fieldset>
      ))}

      <div className="tool-actions">
        <button className="tool-button is-primary" type="submit" disabled={status === "sending"}>{status === "sending" ? "Submitting…" : limit === "editable" && earlier?.found ? "Update response" : "Submit"}</button>
        {status === "failed" && <p className="tool-error" role="alert">Your response wasn&rsquo;t sent. Check your connection and try again.</p>}
        {status === "busy" && <p className="tool-error" role="alert">You&rsquo;ve submitted many times in a row. Wait a minute, then try again; your answers stay here.</p>}
        {status === "signed-out" && <p className="tool-error" role="alert">Your sign-in wasn&rsquo;t accepted. Sign out, sign in again and resubmit; your answers stay here.</p>}
      </div>
    </form>
  );
}

/** The answer box or choices of one question. The editor shows it too. */
export function Field({ question, value, invalid, onChange }: {
  question: Question;
  value: Answer | undefined;
  invalid: boolean;
  onChange: (value: Answer) => void;
}) {
  const single = typeof value === "string" ? value : "";
  const common = {
    "aria-label": questionTitle(question),
    "aria-invalid": invalid || undefined,
    "aria-required": question.required,
    value: single,
  };

  switch (question.type) {
    case "paragraph":
      return <textarea {...common} rows={4} maxLength={5000} onChange={(event) => onChange(event.target.value)} />;
    case "table":
      return <TableField question={question} filled={tableRows(value)} onChange={onChange} />;
    case "dropdown":
      return (
        <select {...common} onChange={(event) => onChange(event.target.value)}>
          <option value="">Choose</option>
          {question.options.map((option) => <option key={option}>{option}</option>)}
        </select>
      );
    case "choice":
      return <Choices question={question} selected={single ? [single] : []} onChange={(next) => onChange(next.at(-1) ?? "")} />;
    case "checkboxes":
      return <Choices question={question} selected={Array.isArray(value) ? value.filter((item) => typeof item === "string") : []} onChange={onChange} />;
    default:
      return <input {...common} {...inputTypes[question.format]} autoComplete={autoComplete[question.format]} maxLength={5000} onChange={(event) => onChange(event.target.value)} />;
  }
}

const inputTypes = {
  any: { type: "text" },
  email: { type: "email" },
  phone: { type: "tel" },
  number: { type: "text", inputMode: "decimal" },
  // Only looks like capitals while typing, as changing the text itself would move the cursor. Saved in capitals.
  roll: { type: "text", autoCapitalize: "characters", spellCheck: false, style: { textTransform: "uppercase" } },
} as const;
const autoComplete = { any: undefined, email: "email", phone: "tel", number: undefined, roll: undefined };

/** Rows of boxes. It starts with the fewest rows allowed, and rows left empty are not sent. */
function TableField({ question, filled, onChange }: { question: Question; filled: TableRow[]; onChange: (rows: TableRow[]) => void }) {
  const { columns, minRows, maxRows } = question;
  const fewest = Math.max(1, minRows);
  const [added, setAdded] = useState(-1);
  const rows = Array.from({ length: Math.max(fewest, filled.length) }, (_, index) => filled[index] ?? {});

  function addRow() {
    setAdded(rows.length);
    onChange([...rows, {}]);
  }

  return (
    <>
      <div className="table-field">
        <table>
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Row</span></th>
              {columns.map((column) => (
                <th scope="col" key={column.id}>{column.title}{column.required && <span className="tool-error"> *<span className="sr-only"> required</span></span>}</th>
              ))}
              {rows.length > fewest && <th scope="col"><span className="sr-only">Remove</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                <th scope="row">{index + 1}</th>
                {columns.map((column, position) => (
                  <td key={column.id}>
                    <input {...inputTypes[column.format]} autoComplete="off" maxLength={500} aria-label={`${column.title}, row ${index + 1}`} aria-required={column.required}
                      autoFocus={index === added && position === 0} value={row[column.id] ?? ""}
                      onChange={(event) => onChange(rows.with(index, { ...row, [column.id]: event.target.value }))} />
                  </td>
                ))}
                {rows.length > fewest && (
                  <td><button className="option-remove" type="button" aria-label={`Remove row ${index + 1}`} onClick={() => onChange(rows.toSpliced(index, 1))}>×</button></td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="tool-actions">
        <button className="tool-button" type="button" disabled={rows.length >= maxRows} onClick={addRow}>Add row</button>
        <span className="tool-muted">{minRows === maxRows ? `Exactly ${maxRows} ${maxRows === 1 ? "row" : "rows"}` : minRows > 0 ? `${minRows} to ${maxRows} rows` : `Up to ${maxRows} rows`}</span>
      </div>
    </>
  );
}

/** Radios or checkboxes. The free-text choice is stored as "Other: …". */
function Choices({ question, selected, onChange }: { question: Question; selected: string[]; onChange: (next: string[]) => void }) {
  const multiple = question.type === "checkboxes";
  const type = multiple ? "checkbox" : "radio";
  const other = selected.find((value) => value.startsWith(OTHER_PREFIX) && !question.options.includes(value));
  const withoutOther = selected.filter((value) => value !== other);
  // Ticking one more than allowed is refused straight away, with a message.
  const max = multiple ? question.maxChoices : 0;
  const [warning, setWarning] = useState("");
  const tooMany = (adding: boolean) => {
    const refuse = adding && max > 0 && selected.length >= max;
    setWarning(refuse ? `You can choose at most ${max} ${max === 1 ? "option" : "options"}.` : "");
    return refuse;
  };
  const toggle = (value: string, checked: boolean) => {
    if (tooMany(checked)) return;
    onChange(checked ? [...selected, value] : selected.filter((item) => item !== value));
  };

  return (
    <div className="tool-choices">
      {question.options.map((option) => (
        <label key={option}>
          <input type={type} name={question.id} checked={selected.includes(option)} onChange={(event) => toggle(option, event.target.checked)} />
          {option}
        </label>
      ))}
      {question.allowOther && (
        <div className="tool-other">
          <label>
            <input type={type} name={question.id} checked={other !== undefined}
              onChange={(event) => toggle(other ?? OTHER_PREFIX, event.target.checked)} />
            Other:
          </label>
          <input type="text" aria-label="Other answer" maxLength={1000} value={other?.slice(OTHER_PREFIX.length) ?? ""}
            onChange={(event) => { if (!tooMany(other === undefined)) onChange([...withoutOther, OTHER_PREFIX + event.target.value]); }} />
        </div>
      )}
      {warning && <p className="tool-error" role="alert">{warning}</p>}
    </div>
  );
}
