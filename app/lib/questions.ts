// Shared by the editor, the public form and the server, so all three agree on what is valid.

export const questionTypes = {
  short: "Short answer",
  paragraph: "Paragraph",
  choice: "Multiple choice",
  checkboxes: "Checkboxes",
  dropdown: "Dropdown",
  scale: "Linear scale",
  date: "Date",
  time: "Time",
  section: "Section heading",
} as const;

export const textFormats = { any: "Any text", email: "Email", phone: "Phone number", number: "Number" } as const;

/** How often one person may respond to a form. */
export const responseLimits = {
  multiple: { label: "Any number of responses", hint: "Each person can submit as often as they like." },
  single: { label: "One response, no changes", hint: "Each person can submit once, and it is final." },
  editable: { label: "One response, can be changed", hint: "Each person can submit once, and change it while the form is open." },
} as const;

export type ResponseLimit = keyof typeof responseLimits;
export type QuestionType = keyof typeof questionTypes;
export type TextFormat = keyof typeof textFormats;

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
  /** short */
  format: TextFormat;
  /** scale */
  min: number;
  max: number;
  minLabel: string;
  maxLabel: string;
};

export type FormContent = {
  title: string;
  description: string;
  /** Markdown, shown after submitting. */
  confirmation: string;
  questions: Question[];
};

export type Answers = Record<string, string | string[]>;

export const DEFAULT_CONFIRMATION = "Your response has been recorded.";
export const OTHER_PREFIX = "Other: ";
export const hasOptions = (type: QuestionType) => type === "choice" || type === "checkboxes" || type === "dropdown";
export const questionTitle = (question: Question) => question.title.trim() || "Untitled question";

const LIMITS = { questions: 200, options: 200, title: 500, text: 5000 };

export function newId() {
  return `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function newQuestion(type: QuestionType = "choice"): Question {
  return {
    id: newId(), type, title: "", description: "", required: false, options: ["Option 1"], allowOther: false,
    format: "any", min: 1, max: 5, minLabel: "", maxLabel: "",
  };
}

const text = (value: unknown, limit: number) => (typeof value === "string" ? value.slice(0, limit) : "");
const integer = (value: unknown, low: number, high: number, fallback: number) =>
  Number.isInteger(value) && Number(value) >= low && Number(value) <= high ? Number(value) : fallback;

/** Turns whatever the editor sent into content the rest of the app can trust. */
export function parseFormContent(input: unknown): FormContent {
  const raw = (input ?? {}) as Record<string, unknown>;
  const seen = new Set<string>();
  const questions = (Array.isArray(raw.questions) ? raw.questions : []).slice(0, LIMITS.questions).map((item): Question => {
    const q = (item ?? {}) as Record<string, unknown>;
    let id = text(q.id, 40);
    if (!/^q[a-z0-9]{6,39}$/.test(id) || seen.has(id)) id = newId();
    seen.add(id);
    const type = Object.hasOwn(questionTypes, String(q.type)) ? (q.type as QuestionType) : "short";
    const options = [...new Set(
      (Array.isArray(q.options) ? q.options : []).slice(0, LIMITS.options).map((option) => text(option, LIMITS.title).trim()).filter(Boolean),
    )];
    return {
      id,
      type,
      title: text(q.title, LIMITS.title),
      description: text(q.description, LIMITS.text),
      required: q.required === true && type !== "section",
      options: options.length ? options : ["Option 1"],
      allowOther: q.allowOther === true,
      format: Object.hasOwn(textFormats, String(q.format)) ? (q.format as TextFormat) : "any",
      min: integer(q.min, 0, 1, 1),
      max: integer(q.max, 2, 10, 5),
      minLabel: text(q.minLabel, LIMITS.title),
      maxLabel: text(q.maxLabel, LIMITS.title),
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

function valueError(question: Question, value: string) {
  switch (question.type) {
    case "short":
      if (question.format === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
      if (question.format === "phone" && !/^\+?\d[\d\s-]{6,16}$/.test(value)) return "Enter a valid phone number.";
      if (question.format === "number" && !Number.isFinite(Number(value))) return "Enter a number.";
      return null;
    case "scale": {
      const number = Number(value);
      return Number.isInteger(number) && number >= question.min && number <= question.max ? null : "Choose a value on the scale.";
    }
    case "date":
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? null : "Enter a valid date.";
    case "time":
      return /^\d{2}:\d{2}$/.test(value) ? null : "Enter a valid time.";
    case "choice":
    case "checkboxes":
    case "dropdown":
      return optionError(question, value);
    default:
      return null;
  }
}

/** Keeps only answers to questions on the form, and reports what is wrong with them. */
export function checkAnswers(questions: Question[], input: unknown) {
  const raw = (input ?? {}) as Record<string, unknown>;
  const answers: Answers = {};
  const errors: Record<string, string> = {};

  for (const question of questions) {
    if (question.type === "section") continue;
    const given = raw[question.id];
    const values = (question.type === "checkboxes" ? (Array.isArray(given) ? given : []) : [given])
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim())
      .filter(Boolean);

    if (values.length === 0) {
      if (question.required) errors[question.id] = "This is a required question.";
      continue;
    }
    const error = values.some((value) => value.length > LIMITS.text)
      ? `Keep this under ${LIMITS.text} characters.`
      : values.map((value) => valueError(question, value)).find(Boolean);
    if (error) errors[question.id] = error;
    else answers[question.id] = question.type === "checkboxes" ? [...new Set(values)] : values[0];
  }
  return { answers, errors };
}

export const formatAnswer = (answer: string | string[] | undefined) =>
  Array.isArray(answer) ? answer.join(", ") : answer ?? "";
