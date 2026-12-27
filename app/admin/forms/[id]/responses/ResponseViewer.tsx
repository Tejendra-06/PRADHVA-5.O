"use client";

import { useState, useTransition } from "react";
import { formatDate } from "../../../../lib/date";
import type { FormResponse, ResponseCursor, ResponsePage } from "../../../../lib/forms";
import { formatAnswer, hasOptions, questionTitle, tableRows, type Answers, type Question } from "../../../../lib/questions";
import { deleteResponse, loadResponses } from "../../../actions";
import ActionButton from "../../../ActionButton";
import Icon from "../../../Icon";

/** Adds responses that aren't there yet and updates those that are, latest first. */
function merge(current: FormResponse[], incoming: FormResponse[]) {
  const byId = new Map([...current, ...incoming].map((row) => [row.id, row]));
  return [...byId.values()].sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
}

const twoDigits = (value: number) => String(value).padStart(2, "0");

function AnswerValue({ question, answers }: { question: Question; answers: Answers }) {
  const answer = answers[question.id];
  if (hasOptions(question.type) && answer?.length) {
    const picked = Array.isArray(answer) ? answer.filter((item) => typeof item === "string") : [answer];
    return <ul className="response-picks">{picked.map((item) => <li key={item}>{item}</li>)}</ul>;
  }
  if (question.type !== "table") {
    return formatAnswer(answer) || <span className="tool-muted">No answer</span>;
  }
  const rows = tableRows(answer);
  if (rows.length === 0) return <span className="tool-muted">No answer</span>;
  // Blocks rather than a table: these wrap, however many columns the question has.
  return (
    <ol className="response-rows">
      {rows.map((row, index) => (
        <li key={index}>
          <span className="response-number" aria-hidden="true">{twoDigits(index + 1)}</span>
          <dl>
            {question.columns.map((column) => (
              <div key={column.id} className={(row[column.id]?.length ?? 0) > 18 ? "is-long" : undefined}>
                <dt>{column.title}</dt>
                <dd>{row[column.id] || "—"}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ol>
  );
}

/** One response at a time, latest first. More are fetched as the end of the loaded ones nears. */
export default function ResponseViewer({ formId, questions, first, total }: { formId: string; questions: Question[]; first: ResponsePage; total: number }) {
  const [rows, setRows] = useState(first.responses);
  const [next, setNext] = useState<ResponseCursor | null>(first.next);
  // By id, not position, so a new response arriving doesn't change which one is open.
  const [currentId, setCurrentId] = useState(first.responses[0]?.id);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  // The server sends the first responses again after a change. Keep the ones loaded since.
  const [seen, setSeen] = useState(first);
  if (first !== seen) {
    setSeen(first);
    setRows(merge(rows, first.responses));
  }

  const index = Math.max(0, rows.findIndex((row) => row.id === currentId));
  const response = rows[index];
  if (!response) return null;
  const older = rows[index + 1];
  const [name, domain] = response.email?.split("@") ?? [];

  function load(open: boolean) {
    if (!next || pending) return;
    startTransition(async () => {
      try {
        const page = await loadResponses(formId, next);
        setRows((current) => merge(current, page.responses));
        setNext(page.next);
        setFailed(false);
        if (open && page.responses[0]) setCurrentId(page.responses[0].id);
      } catch {
        setFailed(true);
      }
    });
  }

  function goNext() {
    if (!older) return load(true);
    setCurrentId(older.id);
    if (index + 3 >= rows.length) load(false);
  }

  async function remove(id: string) {
    const neighbour = older ?? rows[index - 1];
    await deleteResponse(id);
    setCurrentId((current) => current === id ? neighbour?.id : current);
    setRows((current) => current.filter((row) => row.id !== id));
  }

  return (
    <section className="tool-card is-accent response" aria-label="Responses">
      <div className="response-nav">
        <button className="tool-button" type="button" onClick={() => setCurrentId(rows[index - 1].id)} disabled={index === 0}><Icon name="back" />Previous</button>
        <p role="status">
          <span className="sr-only">Response </span><span className="response-number">{twoDigits(index + 1)}</span> of {Math.max(total, rows.length)}
        </p>
        <button className="tool-button" type="button" onClick={goNext} disabled={!older && (!next || pending)}>{!older && pending ? "Loading…" : <>Next<Icon name="back" /></>}</button>
      </div>
      {failed && !older && <p className="tool-error" role="alert">Couldn&rsquo;t load more. Press Next to try again.</p>}

      <div className="response-top">
        <div>
          <h2>{name ? <>{name}<span>@{domain}</span></> : "No email"}</h2>
          <p className="tool-muted">Submitted {formatDate(response.created_at)}{response.edited_at && <> · Changed {formatDate(response.edited_at)}</>}</p>
        </div>
        <ActionButton key={response.id} danger icon="trash" label="Delete response" confirm={{ title: "Delete this response?", text: "This can’t be undone." }} action={() => remove(response.id)} />
      </div>

      <dl className="response-answers">
        {questions.filter((question) => question.type !== "section").map((question) => (
          <div key={question.id} className={question.type === "table" ? "is-wide" : undefined}>
            <dt>{questionTitle(question)}</dt>
            <dd><AnswerValue question={question} answers={response.answers} /></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
