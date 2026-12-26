import "server-only";
import { after } from "next/server";
import { query } from "./db";
import { formatDate } from "./date";
import type { Form, FormResponse } from "./forms";
import { formatAnswer, questionTitle } from "./questions";

const API = "https://sheets.googleapis.com/v4/spreadsheets";
const RESPONSES_TAB = 0; // The tab's id, which stays the same when somebody renames it.

export const sheetUrl = (spreadsheetId: string) => `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

/** The heading row, then one row per response. The CSV download uses it too. */
export function responseTable(form: Pick<Form, "questions">, responses: FormResponse[]) {
  const questions = form.questions.filter((question) => question.type !== "section");
  const edited = responses.some((response) => response.edited_at);
  return [
    ["Submitted", ...(edited ? ["Last changed"] : []), "Email", ...questions.map(questionTitle)],
    ...responses.map((response) => [
      formatDate(response.created_at),
      ...(edited ? [response.edited_at ? formatDate(response.edited_at) : ""] : []),
      response.email ?? "",
      ...questions.map((question) => formatAnswer(response.answers[question.id])),
    ]),
  ];
}

class GoogleError extends Error {
  constructor(readonly status: number, message: string) {
    super(`Google Sheets sync failed (${status}): ${message}`);
  }
}

async function post(url: string, body: URLSearchParams | string, token?: string) {
  const response = await fetch(url, {
    method: "POST",
    body,
    headers: token ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new GoogleError(response.status, data.error_description ?? data.error?.message ?? "unknown error");
  return data;
}

async function getAccessToken() {
  const { GOOGLE_OAUTH_CLIENT_ID: id, GOOGLE_OAUTH_CLIENT_SECRET: secret, GOOGLE_OAUTH_REFRESH_TOKEN: refreshToken } = process.env;
  if (!id || !secret || !refreshToken) throw new Error("The GOOGLE_OAUTH_ settings are not set. See .env.example.");
  const data = await post("https://oauth2.googleapis.com/token", new URLSearchParams({
    client_id: id, client_secret: secret, refresh_token: refreshToken, grant_type: "refresh_token",
  }));
  return data.access_token as string;
}

async function createSpreadsheet(formId: string, title: string, token: string) {
  const { spreadsheetId } = await post(API, JSON.stringify({
    properties: { title, timeZone: "Asia/Kolkata" },
    sheets: [{ properties: { sheetId: RESPONSES_TAB, title: "Responses" } }],
  }), token);
  await query("update forms set spreadsheet_id = $2 where id = $1", [formId, spreadsheetId]);
  return spreadsheetId as string;
}

/** Replaces the whole Responses tab in one request, so it is never seen half written. */
async function writeSheet(spreadsheetId: string, title: string, table: string[][], token: string) {
  const grid = { rowCount: Math.max(1000, table.length), columnCount: Math.max(26, table[0].length), frozenRowCount: 1 };
  await post(`${API}/${spreadsheetId}:batchUpdate`, JSON.stringify({
    requests: [
      { updateSpreadsheetProperties: { properties: { title }, fields: "title" } },
      {
        updateSheetProperties: {
          properties: { sheetId: RESPONSES_TAB, gridProperties: grid },
          fields: "gridProperties(rowCount,columnCount,frozenRowCount)",
        },
      },
      {
        updateCells: {
          range: { sheetId: RESPONSES_TAB },
          // stringValue is always plain text: answers can't run as formulas, and phone numbers keep leading zeros.
          rows: table.map((row, index) => ({
            values: row.map((value) => ({
              userEnteredValue: { stringValue: value },
              userEnteredFormat: { textFormat: { bold: index === 0 } },
            })),
          })),
          fields: "userEnteredValue,userEnteredFormat.textFormat.bold",
        },
      },
    ],
  }), token);
}

type SyncRow = Pick<Form, "title" | "questions"> & { spreadsheet_id: string | null; sheet_version: number };

/**
 * Brings the form's spreadsheet up to date, creating it if needed.
 * Only one sync per form runs at a time. A change made meanwhile raises sheet_version, and the running sync goes again.
 */
export async function syncSheet(formId: string) {
  // The claim runs out by itself, in case the server stops halfway.
  const claim = (extend: boolean) => query<SyncRow>(
    `update forms set sheet_locked_until = now() + interval '60 seconds'
     where id = $1 and ($2 or sheet_locked_until is null or sheet_locked_until < now())
     returning title, questions, spreadsheet_id, sheet_version`, [formId, extend],
  );
  let [form] = await claim(false);
  if (!form) return; // Another sync is running and will include this change.

  try {
    const token = await getAccessToken();
    while (form) {
      const responses = await query<FormResponse>(
        "select id, email, answers, created_at, edited_at from form_responses where form_id = $1 order by created_at", [formId],
      );
      const table = responseTable(form, responses);
      const title = `${form.title} (Responses)`;
      const write = (spreadsheetId: string) => writeSheet(spreadsheetId, title, table, token);
      try {
        await write(form.spreadsheet_id ?? await createSpreadsheet(formId, title, token));
      } catch (error) {
        // Somebody deleted the spreadsheet for good, so start another.
        if (!(error instanceof GoogleError && error.status === 404)) throw error;
        await write(await createSpreadsheet(formId, title, token));
      }
      const done = await query(
        `update forms set sheet_synced = sheet_version, sheet_locked_until = null
         where id = $1 and sheet_version = $2 returning id`, [formId, form.sheet_version],
      );
      if (done.length > 0) return;
      // Groups a rush of responses, and stays under Google's limit of 60 writes a minute.
      await new Promise((resolve) => setTimeout(resolve, 1500));
      [form] = await claim(true);
    }
  } catch (error) {
    await query("update forms set sheet_locked_until = null where id = $1", [formId]);
    throw error;
  }
}

/** Call after changing a form or its responses. The visitor never waits for Google, or sees it fail. */
export async function queueSync(formId: string) {
  await query("update forms set sheet_version = sheet_version + 1 where id = $1", [formId]);
  after(() => syncSheet(formId).catch((error) => console.error(error)));
}
