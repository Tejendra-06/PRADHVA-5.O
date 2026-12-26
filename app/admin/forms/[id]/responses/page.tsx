import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isAdmin } from "../../../../lib/auth";
import { getFormByEditKey, countAnswers, countResponses, getSheetStatus, listResponses } from "../../../../lib/forms";
import { hasOptions, questionTitle, type Question } from "../../../../lib/questions";
import { sheetUrl } from "../../../../lib/sheets";
import FormPanel from "../../../../forms/FormPanel";
import { previewForm, updateSheet } from "../../../actions";
import ActionButton from "../../../ActionButton";
import Icon from "../../../Icon";
import LoginForm from "../../../LoginForm";
import FormTabs from "../FormTabs";
import ResponseTable from "./ResponseTable";

/** How many people picked each option. Answers to since-renamed options still count under their old name. */
function tally(question: Question, answers: Awaited<ReturnType<typeof countAnswers>>) {
  const start = question.type === "scale"
    ? Array.from({ length: question.max - question.min + 1 }, (_, index) => String(question.min + index))
    : question.options;
  const counts = new Map(start.map((option) => [option, 0]));
  for (const { answer, count } of answers) counts.set(answer, count);
  return [...counts];
}

async function Responses({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return <LoginForm />;
  const editKey = (await params).id;
  const form = await getFormByEditKey(editKey);
  if (!form) notFound();
  const questions = form.questions.filter((question) => question.type !== "section");
  const countable = questions.filter((question) => hasOptions(question.type) || question.type === "scale");
  const [first, total, sheet, counts] = await Promise.all([
    listResponses(form.id),
    countResponses(form.id),
    getSheetStatus(form.id),
    countAnswers(form.id, countable.map((question) => question.id)),
  ]);

  return (
    <>
      <FormTabs id={form.id} editKey={editKey} current="responses"
        preview={<FormPanel label="Preview" icon={<Icon name="eye" />} className="tool-button is-icon" title={form.title} load={previewForm.bind(null, form.id)} />} />
      <div className="tool-title-row">
        <div>
          <h1>{form.title}</h1>
          <p className="tool-muted">{total} {total === 1 ? "response" : "responses"}</p>
        </div>
        <div className="tool-actions">
          {(!sheet.spreadsheetId || !sheet.current) && <ActionButton label={sheet.spreadsheetId ? "Update Google Sheet" : "Create Google Sheet"} action={updateSheet.bind(null, form.id)} />}
          {sheet.spreadsheetId && <a className="tool-button is-primary" href={sheetUrl(sheet.spreadsheetId)} target="_blank" rel="noopener noreferrer">Open Google Sheet</a>}
          {total > 0 && <a className="tool-button" href={`/admin/forms/${editKey}/responses/csv`} download><Icon name="download" />Download CSV</a>}
        </div>
      </div>

      {total === 0 ? (
        <p className="tool-card tool-empty">No responses yet.</p>
      ) : (
        <>
          <ResponseTable key={form.id} formId={form.id} questions={questions} first={first} />

          {countable.length > 0 && <h2>Summary</h2>}
          <div className="tool-list">
            {countable.map((question) => (
              <section className="tool-card" key={question.id}>
                <h3>{questionTitle(question)}</h3>
                <dl className="tool-tally">
                  {tally(question, counts.filter((item) => item.question === question.id)).map(([option, count]) => (
                    <div key={option}>
                      <dt>{option}</dt>
                      <dd>{count} ({Math.round((count / total) * 100)}%)</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export default function ResponsesPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="tool-muted" role="status">Loading responses…</p>}><Responses params={params} /></Suspense>;
}
