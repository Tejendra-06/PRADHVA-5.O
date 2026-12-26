"use client";

import { useState, useTransition } from "react";
import { formatDate } from "../../../../lib/date";
import type { FormResponse, ResponseCursor, ResponsePage } from "../../../../lib/forms";
import { formatAnswer, questionTitle, type Question } from "../../../../lib/questions";
import { deleteResponse, loadResponses } from "../../../actions";
import ActionButton from "../../../ActionButton";
import LoadMore from "../../../LoadMore";

/** Adds rows that aren't there yet and updates those that are, latest first. */
function merge(current: FormResponse[], incoming: FormResponse[]) {
  const byId = new Map([...current, ...incoming].map((row) => [row.id, row]));
  return [...byId.values()].sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
}

/** The responses, loading more as the table is scrolled. */
export default function ResponseTable({ formId, questions, first }: { formId: string; questions: Question[]; first: ResponsePage }) {
  const [rows, setRows] = useState(first.responses);
  const [next, setNext] = useState<ResponseCursor | null>(first.next);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  // The server sends the first rows again after a change. Keep the ones loaded since.
  const [seen, setSeen] = useState(first);
  if (first !== seen) {
    setSeen(first);
    setRows(merge(rows, first.responses));
  }

  function load() {
    if (!next) return;
    startTransition(async () => {
      try {
        const page = await loadResponses(formId, next);
        setRows((current) => merge(current, page.responses));
        setNext(page.next);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
  }

  async function remove(id: string) {
    await deleteResponse(id);
    setRows((current) => current.filter((row) => row.id !== id));
  }

  return (
    <div className="tool-table-wrap" data-scroll-box tabIndex={0} role="region" aria-label="All responses">
      <table className="tool-table">
        <thead>
          <tr>
            <th scope="col">Submitted</th>
            <th scope="col">Email</th>
            {questions.map((question) => <th scope="col" key={question.id}>{questionTitle(question)}</th>)}
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((response) => (
            <tr key={response.id}>
              <td data-label="Submitted">{formatDate(response.created_at)}{response.edited_at && <span className="tool-muted"><br />Changed {formatDate(response.edited_at)}</span>}</td>
              <td data-label="Email">{response.email}</td>
              {questions.map((question) => <td data-label={questionTitle(question)} key={question.id}>{formatAnswer(response.answers[question.id])}</td>)}
              <td><ActionButton danger icon="trash" label="Delete response" confirm={{ title: "Delete this response?", text: "This can’t be undone." }} action={() => remove(response.id)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {next && <LoadMore loaded={rows.length} pending={pending} failed={failed} onLoad={load} />}
    </div>
  );
}
