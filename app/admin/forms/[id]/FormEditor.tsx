"use client";

import { MotionConfig, Reorder, useDragControls } from "motion/react";
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  canBeUnique, DEFAULT_CONFIRMATION, hasOptions, MAX_COLUMNS, MAX_ROWS, newColumn, newId, newQuestion, parseFormContent, questionTitle, questionTypes, textFormats,
  type Column, type FormContent, type Question, type QuestionType, type TextFormat,
} from "../../../lib/questions";
import type { Form } from "../../../lib/forms";
import { Field } from "../../../forms/[id]/ResponderForm";
import FormPanel from "../../../forms/FormPanel";
import FormattedText from "../../../forms/Markdown";
import AcceptingSwitch from "../../AcceptingSwitch";
import Icon from "../../Icon";
import { saveForm } from "../../actions";
import FormTabs from "./FormTabs";
import MarkdownEditor from "./MarkdownEditor";
import type { SuggestionGroup } from "./suggestions";

const SAVE_DELAY_MS = 700;

/** The empty question a new form starts with, as long as nobody has touched it. */
const isUntouched = ({ type, title, description, options }: Question) =>
  type === "choice" && !title && !description && options.join() === "Option 1";

/** Typing replaces the name a new form starts with, but not one somebody chose. */
function selectDefaultTitle(input: HTMLInputElement) {
  if (input.value === "Untitled form") input.select();
}

export default function FormEditor({ id, editKey, accepting, settings, suggestions, initial }: { id: string; editKey: string; accepting: boolean; settings: Pick<Form, "responseLimit" | "closesAt">; suggestions: SuggestionGroup[]; initial: FormContent }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<"saved" | "saving" | "failed">("saved");
  const [focusOption, setFocusOption] = useState("");
  /** The box being edited: "details", "confirmation" or a question's id. Empty when none is. */
  const [editing, setEditing] = useState("details");
  const [dragging, setDragging] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const latest = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function save() {
    clearTimeout(timer.current);
    timer.current = undefined;
    const sent = latest.current;
    setStatus("saving");
    let saved = false;
    try {
      saved = await saveForm(id, sent);
    } catch { /* reported below */ }
    // A newer edit has its own save on the way, which will set the status.
    if (latest.current === sent) setStatus(saved ? "saved" : "failed");
  }

  function change(patch: Partial<FormContent>) {
    latest.current = { ...latest.current, ...patch };
    setForm(latest.current);
    setStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, SAVE_DELAY_MS);
  }

  // Leaving the editor saves straight away instead of dropping the last edit.
  useEffect(() => () => {
    if (timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    const unsaved = latest.current;
    saveForm(id, unsaved).then(
      (saved) => { if (latest.current === unsaved) setStatus(saved ? "saved" : "failed"); },
      () => setStatus("failed"),
    );
  }, [id]);

  useEffect(() => {
    if (status === "saved") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  // The form opens on its title. autoFocus alone misses this, as the page arrives as ready-made HTML.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    if (titleRef.current) selectDefaultTitle(titleRef.current); // It may have had focus already, which sends no event.
    // Next keeps a page that was left, hidden, so set it back for the next visit.
    return () => setEditing("details");
  }, []);

  // A click outside every box ends editing. The path is used because a clicked button may already be gone.
  useEffect(() => {
    const onClick = (event: Event) => {
      const inside = event.composedPath().some((node) => node instanceof Element && node.matches(".form-block, dialog"));
      if (!inside) setEditing("");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  /** Opens a box, and keeps it where it is on screen when a taller one above it closes. */
  function edit(target: string, button: HTMLElement) {
    const box = button.closest(".form-block");
    const top = box?.getBoundingClientRect().top ?? 0;
    flushSync(() => setEditing(target));
    if (box) window.scrollBy({ top: box.getBoundingClientRect().top - top, behavior: "instant" });
  }

  function closeOnEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape" || !event.currentTarget.matches(".is-editing")) return;
    const box = event.currentTarget;
    flushSync(() => setEditing(""));
    box.querySelector<HTMLElement>(".edit-button")?.focus();
  }

  const { questions } = form;
  const setQuestions = (next: Question[]) => change({ questions: next });
  const patchQuestion = (index: number, patch: Partial<Question>) =>
    setQuestions(questions.map((question, i) => (i === index ? { ...question, ...patch } : question)));
  const reorder = (ids: string[]) => setQuestions(ids.flatMap((key) => questions.find((question) => question.id === key) ?? []));
  function insert(index: number, question: Question) {
    setQuestions(questions.toSpliced(index, 0, question));
    setEditing(question.id);
  }
  /** Adds a suggested question, keeping the buttons where they are on screen so several can be clicked in a row. */
  function addSuggestion(suggestion: Partial<Question>, button: HTMLElement) {
    const { top } = button.getBoundingClientRect();
    const kept = questions.length === 1 && isUntouched(questions[0]) ? [] : questions;
    flushSync(() => {
      setQuestions([...kept, { ...newQuestion(), required: true, ...suggestion }]);
      setEditing("");
    });
    window.scrollBy({ top: button.getBoundingClientRect().top - top, behavior: "instant" });
  }
  const isAdded = (title: string) => questions.some((question) => question.title.trim().toLowerCase() === title.toLowerCase());
  const move = (from: number, to: number) => setQuestions(questions.toSpliced(from, 1).toSpliced(to, 0, questions[from]));

  return (
    <>
      <FormTabs id={id} editKey={editKey} current="questions" preview={
        // Shows the editor's own copy, so edits that are still saving are included.
        <FormPanel label="Preview" icon={<Icon name="eye" />} className="tool-button is-icon" title={form.title || "Untitled form"}
          load={async () => ({ id, accepting, ...settings, ...parseFormContent(latest.current) })} />
      } />
      <div className="tool-savebar">
        <AcceptingSwitch id={id} accepting={accepting} />
        <span role="status" className={status === "failed" ? "tool-error" : "tool-muted"}>
          {status === "saved" ? "All changes saved" : status === "saving" ? "Saving…" : "Couldn't save your changes. "}
          {status === "failed" && <button className="tool-button" type="button" onClick={save}>Retry</button>}
        </span>
      </div>

      <section className={`tool-card is-accent form-block${editing === "details" ? " is-editing" : ""}`} aria-label="Form details" onKeyDown={closeOnEscape}>
        {editing === "details" ? (
          <>
            <input className="is-line is-title" aria-label="Form title" placeholder="Untitled form" maxLength={500} autoFocus ref={titleRef} onFocus={(event) => selectDefaultTitle(event.target)}
              value={form.title} onChange={(event) => change({ title: event.target.value })} />
            <textarea className="is-line is-description" aria-label="Form description" placeholder="Description (optional)" rows={1} maxLength={5000}
              value={form.description} onChange={(event) => change({ description: event.target.value })} />
          </>
        ) : (
          <>
            <EditButton label="Edit form title and description" onClick={(event) => edit("details", event.currentTarget)} />
            <h1>{form.title.trim() || "Untitled form"}</h1>
            <p className="tool-prose">{form.description || "No description"}</p>
          </>
        )}
      </section>

      <MotionConfig reducedMotion="user">
        <Reorder.Group as="ol" axis="y" className="tool-list" values={questions.map((question) => question.id)} onReorder={reorder}>
          {questions.map((question, index) => (
            <QuestionCard key={question.id} question={question} number={index + 1} editing={editing === question.id} animate={dragging} onDragging={setDragging}
              onEdit={(button) => edit(question.id, button)} onKeyDown={closeOnEscape}
              onMove={(step) => { if (questions[index + step]) move(index, index + step); }}>
              <QuestionEditor question={question} number={index + 1} focusOption={focusOption}
                onFocusOption={setFocusOption} onChange={(patch) => patchQuestion(index, patch)} />
              <div className="tool-actions question-footer">
                <button className="tool-button is-icon" type="button" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Move question ${index + 1} up`} title="Move up"><Icon name="up" /></button>
                <button className="tool-button is-icon" type="button" disabled={index === questions.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move question ${index + 1} down`} title="Move down"><Icon name="down" /></button>
                <button className="tool-button is-icon" type="button" onClick={() => insert(index + 1, { ...question, id: newId() })} aria-label={`Duplicate question ${index + 1}`} title="Duplicate"><Icon name="copy" /></button>
                <button className="tool-button is-icon is-danger" type="button" onClick={() => setQuestions(questions.toSpliced(index, 1))} aria-label={`Delete question ${index + 1}`} title="Delete"><Icon name="trash" /></button>
                {question.type !== "section" && question.type !== "table" && (
                  <label className="tool-check">
                    <input type="checkbox" checked={question.required} onChange={(event) => patchQuestion(index, { required: event.target.checked })} />
                    Required
                  </label>
                )}
                {canBeUnique(question.type) && (
                  <label className="tool-check">
                    <input type="checkbox" checked={question.unique} onChange={(event) => patchQuestion(index, { unique: event.target.checked })} />
                    Unique
                  </label>
                )}
              </div>
            </QuestionCard>
          ))}
        </Reorder.Group>
      </MotionConfig>

      <div className="tool-actions form-block">
        <button className="tool-button is-primary" type="button" onClick={() => insert(questions.length, newQuestion())}>Add question</button>
        <button className="tool-button" type="button" onClick={() => insert(questions.length, newQuestion("section"))}>Add section heading</button>
      </div>

      <section className="form-suggestions form-block" aria-label="Suggested questions">
        {suggestions.map(({ group, questions: suggested }) => (
          <div className="tool-actions" key={group}>
            <span className="tool-muted">Suggestions: ({group})</span>
            {suggested.map((suggestion) => (
              <button className="tool-button" type="button" key={suggestion.title} disabled={isAdded(suggestion.title)} aria-label={`Add ${suggestion.title}`}
                onClick={(event) => addSuggestion(suggestion, event.currentTarget)}>+ {suggestion.title}</button>
            ))}
          </div>
        ))}
      </section>

      <section className={`tool-card form-block${editing === "confirmation" ? " is-editing" : ""}`} aria-label="Message shown after submitting" onKeyDown={closeOnEscape}>
        <p className="tool-muted">Message shown after submitting</p>
        {editing === "confirmation" ? (
          <MarkdownEditor label="Message shown after submitting" placeholder={DEFAULT_CONFIRMATION}
            value={form.confirmation} onChange={(confirmation) => change({ confirmation })} />
        ) : (
          <>
            <EditButton label="Edit the message shown after submitting" onClick={(event) => edit("confirmation", event.currentTarget)} />
            <div inert><FormattedText text={form.confirmation.trim() || DEFAULT_CONFIRMATION} /></div>
          </>
        )}
      </section>
    </>
  );
}

/** Covers a whole box, so a click anywhere on it starts editing and the keyboard can reach it too. */
function EditButton({ label, onClick }: { label: string; onClick: (event: MouseEvent<HTMLButtonElement>) => void }) {
  return <button className="edit-button" type="button" aria-label={label} title="Click to edit" onClick={onClick} />;
}

/** One question: as visitors see it, or its editor (the children) once clicked. The handle on top drags it. */
function QuestionCard({ question, number, editing, animate, onDragging, onEdit, onMove, onKeyDown, children }: {
  question: Question;
  number: number;
  editing: boolean;
  /** Slide when the order changes. Off outside a drag, so opening a box doesn't set the others moving. */
  animate: boolean;
  onDragging: (dragging: boolean) => void;
  onEdit: (button: HTMLElement) => void;
  onMove: (step: 1 | -1) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  children: ReactNode;
}) {
  const controls = useDragControls();

  function moveWithKeys(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const handle = event.currentTarget;
    flushSync(() => onMove(event.key === "ArrowUp" ? -1 : 1));
    handle.focus(); // Moving the box in the page can drop focus.
  }

  return (
    // "position" keeps a box from being squashed while it changes height. Only the handle takes focus, not the box.
    <Reorder.Item value={question.id} layout="position" dragListener={false} dragControls={controls} tabIndex={undefined}
      transition={{ layout: { duration: animate ? .25 : 0 } }} onDragStart={() => onDragging(true)} onDragEnd={() => onDragging(false)}
      className={`tool-card form-block${editing ? " is-editing" : ""}`} whileDrag={{ boxShadow: "0 16px 40px rgba(0, 0, 0, .5)" }} onKeyDown={onKeyDown}>
      {editing ? children : (
        <>
          <EditButton label={`Edit question ${number}: ${questionTitle(question)}`} onClick={(event) => onEdit(event.currentTarget)} />
          <QuestionView question={question} />
        </>
      )}
      <button className="drag-handle" type="button" title="Drag to reorder" aria-label={`Reorder question ${number}: drag, or press the up and down arrow keys`}
        onPointerDown={(event) => controls.start(event)} onKeyDown={moveWithKeys}><Icon name="grip" /></button>
    </Reorder.Item>
  );
}

/** A question as visitors see it, for looking at only. */
function QuestionView({ question: raw }: { question: Question }) {
  // Tidied as it will be when saved, which drops blank and repeated options.
  const [question] = parseFormContent({ questions: [raw] }).questions;
  return (
    <div className="question-view" inert>
      {question.type === "section" ? <h2>{questionTitle(question)}</h2> : (
        <strong>{questionTitle(question)}{question.required && <span className="tool-error"> *</span>}</strong>
      )}
      {question.description && <p className="tool-prose">{question.description}</p>}
      {question.type !== "section" && <Field question={question} value={undefined} invalid={false} onChange={() => {}} />}
    </div>
  );
}

function QuestionEditor({ question, number, focusOption, onFocusOption, onChange }: {
  question: Question;
  number: number;
  focusOption: string;
  onFocusOption: (key: string) => void;
  onChange: (patch: Partial<Question>) => void;
}) {
  const { options, columns } = question;
  const isSection = question.type === "section";

  function addOption() {
    onFocusOption(`${question.id}:${options.length}`);
    onChange({ options: [...options, `Option ${options.length + 1}`] });
  }

  function addColumn() {
    onFocusOption(`${question.id}:${columns.length}`);
    onChange({ columns: [...columns, newColumn(`Column ${columns.length + 1}`)] });
  }

  const patchColumn = (index: number, patch: Partial<Column>) => onChange({ columns: columns.with(index, { ...columns[index], ...patch }) });

  /** Only a just-added option or column starts selected, so typing replaces its placeholder name. */
  const startSelected = (index: number) => ({
    autoFocus: focusOption === `${question.id}:${index}`,
    onFocus: (event: FocusEvent<HTMLInputElement>) => {
      if (focusOption !== `${question.id}:${index}`) return;
      event.target.select();
      onFocusOption("");
    },
  });

  return (
    <>
      <div className="question-top">
        <input className="is-line is-question" autoFocus aria-label={`Question ${number}`} placeholder={isSection ? "Section heading" : "Question"} maxLength={500}
          value={question.title} onChange={(event) => onChange({ title: event.target.value })} />
        <select aria-label={`Question ${number} type`} value={question.type}
          onChange={(event) => onChange({ type: event.target.value as QuestionType })}>
          {Object.entries(questionTypes).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
        </select>
      </div>
      <input className="is-line is-description" aria-label={`Question ${number} description`} placeholder="Description (optional)" maxLength={5000}
        value={question.description} onChange={(event) => onChange({ description: event.target.value })} />

      {hasOptions(question.type) && (
        <div className="question-options">
          {options.map((option, index) => (
            <div className="question-option" key={index}>
              <span aria-hidden="true" className={`option-mark is-${question.type}`}>{question.type === "dropdown" ? `${index + 1}.` : ""}</span>
              <input className="is-line" aria-label={`Option ${index + 1}`} placeholder={`Option ${index + 1}`} value={option} maxLength={500} {...startSelected(index)}
                onChange={(event) => onChange({ options: options.with(index, event.target.value) })}
                onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); addOption(); } }} />
              <button className="option-remove" type="button" disabled={options.length === 1} aria-label={`Remove option ${index + 1}`}
                onClick={() => onChange({ options: options.toSpliced(index, 1) })}>×</button>
            </div>
          ))}
          <div className="tool-actions">
            <button className="tool-button" type="button" onClick={addOption}>Add option</button>
            {question.type !== "dropdown" && (
              <label className="tool-check">
                <input type="checkbox" checked={question.allowOther} onChange={(event) => onChange({ allowOther: event.target.checked })} />
                Allow &ldquo;Other&rdquo;
              </label>
            )}
            {question.type === "checkboxes" && (
              <label className="tool-check">At most
                <select value={question.maxChoices} onChange={(event) => onChange({ maxChoices: Number(event.target.value) })}>
                  <option value={0}>No limit</option>
                  {options.map((_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
                </select>
              </label>
            )}
          </div>
        </div>
      )}

      {question.type === "short" && (
        <label className="question-setting">Accept
          <select value={question.format} onChange={(event) => onChange({ format: event.target.value as TextFormat })}>
            {Object.entries(textFormats).map(([format, label]) => <option key={format} value={format}>{label}</option>)}
          </select>
        </label>
      )}

      {question.type === "table" && (
        <div className="question-options">
          {columns.map((column, index) => (
            <div className="question-column" key={column.id}>
              <input className="is-line" aria-label={`Column ${index + 1}`} placeholder={`Column ${index + 1}`} value={column.title} maxLength={500} {...startSelected(index)}
                onChange={(event) => patchColumn(index, { title: event.target.value })} />
              <select aria-label={`Column ${index + 1} accepts`} value={column.format} onChange={(event) => patchColumn(index, { format: event.target.value as TextFormat })}>
                {Object.entries(textFormats).map(([format, label]) => <option key={format} value={format}>{label}</option>)}
              </select>
              <label className="tool-check">
                <input type="checkbox" checked={column.required} onChange={(event) => patchColumn(index, { required: event.target.checked })} />
                Required
              </label>
              <label className="tool-check">
                <input type="checkbox" checked={column.unique} onChange={(event) => patchColumn(index, { unique: event.target.checked })} />
                Unique
              </label>
              <button className="option-remove" type="button" disabled={columns.length === 1} aria-label={`Remove column ${index + 1}`}
                onClick={() => onChange({ columns: columns.toSpliced(index, 1) })}>×</button>
            </div>
          ))}
          <div className="tool-actions">
            <button className="tool-button" type="button" disabled={columns.length >= MAX_COLUMNS} onClick={addColumn}>Add column</button>
            <label className="question-setting">Min rows
              <select value={question.minRows} onChange={(event) => onChange({ minRows: Number(event.target.value), maxRows: Math.max(question.maxRows, Number(event.target.value)) })}>
                {Array.from({ length: MAX_ROWS + 1 }, (_, count) => <option key={count} value={count}>{count === 0 ? "0 (optional)" : count}</option>)}
              </select>
            </label>
            <label className="question-setting">Max rows
              <select value={question.maxRows} onChange={(event) => onChange({ maxRows: Number(event.target.value), minRows: Math.min(question.minRows, Number(event.target.value)) })}>
                {Array.from({ length: MAX_ROWS }, (_, index) => <option key={index}>{index + 1}</option>)}
              </select>
            </label>
          </div>
        </div>
      )}
    </>
  );
}
