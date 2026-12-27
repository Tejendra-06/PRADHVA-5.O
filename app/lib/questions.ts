// Shared by the editor, the public form and the server, so all three agree on what is valid.

export const questionTypes = {
  short: "Short answer",
  paragraph: "Paragraph",
  choice: "Multiple choice",
  checkboxes: "Checkboxes",
  dropdown: "Dropdown",
  table: "Table",
  section: "Section heading",
} as const;

export const textFormats = { any: "Any text", email: "Email", phone: "Phone number", number: "Number", roll: "Roll no" } as const;

/** How often one person may respond to a form. */
export const responseLimits = {
  multiple: { label: "Any number of responses", hint: "Each person can submit as often as they like." },
  single: { label: "One response, no changes", hint: "Each person can submit once, and it is final." },
  editable: { label: "One response, can be changed", hint: "Each person can submit once, and change it while the form is open." },
} as const;

export type ResponseLimit = keyof typeof responseLimits;
export type QuestionType = keyof typeof questionTypes;
export type TextFormat = keyof typeof textFormats;

/** One column of a table question. Its cells are short answers. */
export type Column = { id: string; title: string; format: TextFormat; required: boolean; unique: boolean };

export type Question = {
  id: string;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  /** choice, checkboxes and dropdown */
  options: string[];
  /** choice and checkboxes: adds a free-text "Other" */
  allowOther: boolean;
  /** checkboxes: the most options a person may tick; 0 means no limit */
  maxChoices: number;
  /** short */
  format: TextFormat;
  /** short, choice and dropdown: no two responses may give the same answer */
  unique: boolean;
  /** table */
  columns: Column[];
  minRows: number;
  maxRows: number;
};

export type FormContent = {
  title: string;
  description: string;
  /** Markdown, shown after submitting. */
  confirmation: string;
  questions: Question[];
};

/** One filled-in row of a table, by column id. Cells left empty are missing. */
export type TableRow = Record<string, string>;
/** Text, several choices, or a table's rows. */
export type Answer = string | (string | TableRow)[];
export type Answers = Record<string, Answer>;

export const DEFAULT_CONFIRMATION = "Your response has been recorded.";
export const OTHER_PREFIX = "Other: ";
export const hasOptions = (type: QuestionType) => type === "choice" || type === "checkboxes" || type === "dropdown";
export const canBeUnique = (type: QuestionType) => type === "short" || type === "choice" || type === "dropdown";
export const questionTitle = (question: Question) => question.title.trim() || "Untitled question";

export const MAX_COLUMNS = 10;
export const MAX_ROWS = 50;
const LIMITS = { questions: 200, options: 200, title: 500, text: 5000 };

export function newId() {
  return `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function newColumn(title: string): Column {
  return { id: newId(), title, format: "any", required: true, unique: false };
}

export function newQuestion(type: QuestionType = "choice"): Question {
  return {
    id: newId(), type, title: "", description: "", required: false, options: ["Option 1"], allowOther: false, maxChoices: 0,
    format: "any", unique: false, columns: [newColumn("Column 1")], minRows: 1, maxRows: 5,
  };
}

const text = (value: unknown, limit: number) => (typeof value === "string" ? value.slice(0, limit) : "");
const integer = (value: unknown, low: number, high: number, fallback: number) =>
  Number.isInteger(value) && Number(value) >= low && Number(value) <= high ? Number(value) : fallback;

const textFormat = (value: unknown) => (Object.hasOwn(textFormats, String(value)) ? (value as TextFormat) : "any");

/** The id if it is well formed and new, otherwise another. */
function freshId(value: unknown, seen: Set<string>) {
  let id = text(value, 40);
  if (!/^q[a-z0-9]{6,39}$/.test(id) || seen.has(id)) id = newId();
  seen.add(id);
  return id;
}

function parseColumns(input: unknown): Column[] {
  const seen = new Set<string>();
  const columns = (Array.isArray(input) ? input : []).slice(0, MAX_COLUMNS).map((item, index): Column => {
    const column = (item ?? {}) as Record<string, unknown>;
    return {
      id: freshId(column.id, seen),
      title: text(column.title, LIMITS.title).trim() || `Column ${index + 1}`,
      format: textFormat(column.format),
      required: column.required === true,
      unique: column.unique === true,
    };
  });
  return columns.length ? columns : [newColumn("Column 1")];
}

/** Turns whatever the editor sent into content the rest of the app can trust. */
export function parseFormContent(input: unknown): FormContent {
  const raw = (input ?? {}) as Record<string, unknown>;
  const seen = new Set<string>();
  const questions = (Array.isArray(raw.questions) ? raw.questions : []).slice(0, LIMITS.questions).map((item): Question => {
    const q = (item ?? {}) as Record<string, unknown>;
    const id = freshId(q.id, seen);
    const type = Object.hasOwn(questionTypes, String(q.type)) ? (q.type as QuestionType) : "short";
    const options = [...new Set(
      (Array.isArray(q.options) ? q.options : []).slice(0, LIMITS.options).map((option) => text(option, LIMITS.title).trim()).filter(Boolean),
    )];
    const minRows = integer(q.minRows, 0, MAX_ROWS, 1);
    return {
      id,
      type,
      title: text(q.title, LIMITS.title),
      description: text(q.description, LIMITS.text),
      // A table's minimum number of rows says whether it can be left empty.
      required: type === "table" ? minRows > 0 : q.required === true && type !== "section",
      options: options.length ? options : ["Option 1"],
      allowOther: q.allowOther === true,
      maxChoices: type === "checkboxes" ? integer(q.maxChoices, 0, LIMITS.options, 0) : 0,
      format: textFormat(q.format),
      unique: q.unique === true && canBeUnique(type),
      columns: parseColumns(q.columns),
      minRows,
      maxRows: Math.max(1, minRows, integer(q.maxRows, 1, MAX_ROWS, 5)),
    };
  });
  return {
    title: text(raw.title, LIMITS.title).trim() || "Untitled form",
    description: text(raw.description, LIMITS.text),
    confirmation: text(raw.confirmation, LIMITS.text),
    questions,
  };
}

function optionError(question: Question, value: string) {
  if (question.options.includes(value)) return null;
  if (question.allowOther && question.type !== "dropdown" && value.startsWith(OTHER_PREFIX.trim())) {
    return value.slice(OTHER_PREFIX.length).trim() ? null : "Write your answer for “Other”.";
  }
  return "Choose one of the options.";
}

function formatError(format: TextFormat, value: string) {
  if (format === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
  if (format === "phone" && !/^\+?\d[\d\s-]{6,16}$/.test(value)) return "Enter a valid phone number.";
  if (format === "number" && !Number.isFinite(Number(value))) return "Enter a number.";
  if (format === "roll" && !/^202[3-6]B(CD|CS|CY|EC|MC)0(?!000)\d{3}$/i.test(value)) return "Enter a valid roll number, like 2024BCS0001.";
  return null;
}

/** An answer as it is saved: roll numbers are always in capitals. */
const tidy = (format: TextFormat, value: string) => (format === "roll" ? value.toUpperCase() : value);

function valueError(question: Question, value: string) {
  switch (question.type) {
    case "short":
      return formatError(question.format, value);
    case "choice":
    case "checkboxes":
    case "dropdown":
      return optionError(question, value);
    default:
      return null;
  }
}

/** The same for answers that differ only in capitals, spacing or how a number is written. */
function comparable(format: TextFormat, value: string) {
  // The last 10 digits, so +91 or a leading 0 makes no difference.
  if (format === "phone") return value.replace(/\D/g, "").slice(-10);
  if (format === "number" && Number.isSafeInteger(Number(value))) return String(Number(value));
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}

/** The rows of a table answer. Empty if the question had another type when it was answered. */
export const tableRows = (answer: Answer | undefined) =>
  Array.isArray(answer) ? answer.filter((row): row is TableRow => typeof row === "object") : [];

/** Which answers may not repeat and how they are compared, as text. When it changes, saved keys are out of date. */
export const uniqueRules = (questions: Question[]) => questions.flatMap((question) => {
  if (question.type === "table") return question.columns.filter((column) => column.unique).map((column) => `${question.id}:${column.id}:${column.format}`);
  return question.unique ? [`${question.id}:${question.type === "short" ? question.format : "any"}`] : [];
}).sort().join();

/** Roll numbers are compared across the whole form, so a captain can't also play for another team. The rest only within their own field. */
const uniqueKey = (field: string, format: TextFormat, value: string) => `${format === "roll" ? "roll" : field}:${comparable(format, value)}`;

/** Every answer that may not repeat: a key to compare it by, and how to name it in a message. */
function uniqueAnswers(question: Question, answer: Answer | undefined) {
  if (question.type === "table") {
    return tableRows(answer).flatMap((row) => question.columns
      .filter((column) => column.unique && row[column.id])
      .map((column) => ({ key: uniqueKey(`${question.id}:${column.id}`, column.format, row[column.id]), name: `${column.title} “${row[column.id]}”` })));
  }
  if (!question.unique || typeof answer !== "string") return [];
  return [{ key: uniqueKey(question.id, question.type === "short" ? question.format : "any", answer), name: `“${answer}”` }];
}

/** The keys of every answer that may not repeat, to find responses that share one. */
export const uniqueKeys = (questions: Question[], answers: Answers) =>
  questions.flatMap((question) => uniqueAnswers(question, answers[question.id]).map(({ key }) => key));

/** What in these answers is already in another response, where the form says it may not be. */
export function takenErrors(questions: Question[], answers: Answers, others: Answers[]) {
  const errors: Record<string, string> = {};
  const taken = new Set(others.flatMap((other) => uniqueKeys(questions, other)));
  for (const question of questions) {
    const repeats = uniqueAnswers(question, answers[question.id]).filter(({ key }) => taken.has(key));
    if (repeats.length > 0) errors[question.id] = repeats.map(({ name }) => `${name} is already in another response.`).join("\n");
  }
  return errors;
}

/** Drops empty rows, and reports every problem in the others, one per line. */
function checkTable(question: Question, given: unknown) {
  const rows: TableRow[] = [];
  const problems: string[] = [];
  for (const [index, item] of (Array.isArray(given) ? given : []).entries()) {
    const cells = (item ?? {}) as Record<string, unknown>;
    const row: TableRow = {};
    for (const { id, format } of question.columns) {
      const value = cells[id];
      if (typeof value === "string" && value.trim()) row[id] = tidy(format, value.trim());
    }
    if (Object.keys(row).length === 0) continue;
    rows.push(row);
    for (const { id, title, required, format } of question.columns) {
      const value = row[id];
      const problem = !value ? (required ? "This is required." : null)
        : value.length > LIMITS.title ? `Keep this under ${LIMITS.title} characters.`
        : formatError(format, value);
      if (problem) problems.push(`Row ${index + 1}, ${title}: ${problem}`);
    }
  }
  if (rows.length < question.minRows && (rows.length > 0 || question.required)) problems.unshift(`Fill in at least ${question.minRows} ${question.minRows === 1 ? "row" : "rows"}.`);
  if (rows.length > question.maxRows) problems.unshift(`Fill in at most ${question.maxRows} ${question.maxRows === 1 ? "row" : "rows"}.`);

  const seen = new Set<string>();
  for (const { key, name } of uniqueAnswers(question, rows)) {
    if (seen.has(key)) problems.push(`${name} is in the table more than once.`);
    seen.add(key);
  }
  return { rows, error: problems.join("\n") };
}

/** Keeps only answers to questions on the form, and reports what is wrong with them. */
export function checkAnswers(questions: Question[], input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const answers: Answers = {};
  const errors: Record<string, string> = {};

  for (const question of questions) {
    if (question.type === "section") continue;
    const given = raw[question.id];
    if (question.type === "table") {
      const { rows, error } = checkTable(question, given);
      if (error) errors[question.id] = error;
      else if (rows.length > 0) answers[question.id] = rows;
      continue;
    }
    const values = (question.type === "checkboxes" ? (Array.isArray(given) ? given : []) : [given])
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim())
      .filter(Boolean);

    if (values.length === 0) {
      if (question.required) errors[question.id] = "This is a required question.";
      continue;
    }
    if (question.type === "checkboxes" && question.maxChoices > 0 && new Set(values).size > question.maxChoices) {
      errors[question.id] = `Choose at most ${question.maxChoices} ${question.maxChoices === 1 ? "option" : "options"}.`;
      continue;
    }
    const error = values.some((value) => value.length > LIMITS.text)
      ? `Keep this under ${LIMITS.text} characters.`
      : values.map((value) => valueError(question, value)).find(Boolean);
    if (error) errors[question.id] = error;
    else answers[question.id] = question.type === "checkboxes" ? [...new Set(values)] : question.type === "short" ? tidy(question.format, values[0]) : values[0];
  }
  return { answers, errors };
}

export const formatAnswer = (answer: Answer | undefined) =>
  Array.isArray(answer) ? answer.map((item) => (typeof item === "string" ? item : Object.values(item).join(" "))).join(", ") : answer ?? "";

/** The columns responses are listed under: one per question, and one for every cell of a table. */
export function answerColumns(questions: Question[], responses: { answers: Answers }[]) {
  return questions.filter((question) => question.type !== "section").flatMap((question) => {
    const title = questionTitle(question);
    if (question.type !== "table") return [{ key: question.id, title, value: (answers: Answers) => formatAnswer(answers[question.id]) }];
    // Always the most rows allowed, so columns stay put as responses come in. More if the limit was higher earlier.
    const count = responses.reduce((most, { answers }) => Math.max(most, tableRows(answers[question.id]).length), question.maxRows);
    return Array.from({ length: count }, (_, row) => question.columns.map((column) => ({
      key: `${question.id}:${row}:${column.id}`,
      title: `${title} ${row + 1}: ${column.title}`,
      value: (answers: Answers) => tableRows(answers[question.id])[row]?.[column.id] ?? "",
    }))).flat();
  });
}
