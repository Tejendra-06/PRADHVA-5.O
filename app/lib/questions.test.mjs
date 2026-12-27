import assert from "node:assert/strict";
import { test } from "node:test";
import { answerColumns, checkAnswers, parseFormContent, takenErrors, uniqueKeys, uniqueRules } from "./questions.ts";

const { questions } = parseFormContent({
  questions: [
    { id: "qplayers", type: "table", title: "Players", minRows: 2, maxRows: 3, columns: [
      { id: "qcolname", title: "Name", required: true },
      { id: "qcolroll", title: "Roll no", required: true, unique: true },
      { id: "qcolcall", title: "Phone", format: "phone", unique: true },
    ] },
    { id: "qteamname", type: "short", title: "Team", unique: true },
  ],
});
const player = (qcolname, qcolroll, qcolcall) => ({ qcolname, qcolroll, ...(qcolcall && { qcolcall }) });
const check = (...rows) => checkAnswers(questions, { qplayers: rows });

test("a table drops empty rows and unknown cells", () => {
  const { answers, errors } = check(player(" Asha ", "21CS1"), { qcolname: " " }, null, { ...player("Ben", "21CS2"), extra: "x" });
  assert.deepEqual(errors, {});
  assert.deepEqual(answers.qplayers, [player("Asha", "21CS1"), player("Ben", "21CS2")]);
});

test("a table reports row limits, cells and repeats", () => {
  assert.match(checkAnswers(questions, {}).errors.qplayers, /at least 2 rows/);
  assert.match(check(player("A", "1")).errors.qplayers, /at least 2 rows/);
  assert.match(check(...["1", "2", "3", "4"].map((roll) => player("A", roll))).errors.qplayers, /at most 3 rows/);
  assert.match(check(player("A", "1"), {}, player("B", "")).errors.qplayers, /Row 3, Roll no: This is required/);
  assert.match(check(player("A", "1"), player("B", "2", "abc")).errors.qplayers, /Row 2, Phone: Enter a valid phone/);
  assert.match(check(player("A", "21cs1"), player("B", "21 CS1")).errors.qplayers, /more than once/);
});

test("minimum 0 makes a table optional, and the maximum is never below the minimum", () => {
  const optional = parseFormContent({ questions: [{ type: "table", minRows: 0 }] }).questions;
  assert.deepEqual(checkAnswers(optional, {}).errors, {});
  assert.equal(parseFormContent({ questions: [{ type: "table", minRows: 9, maxRows: 4 }] }).questions[0].maxRows, 9);
});

test("unique answers can't match another response", () => {
  const others = [{ qteamname: "Red Hawks", qplayers: [player("Asha", "21CS1", "+91 98765 43210")] }, { qplayers: "from when this was a text question" }];
  const taken = (answers) => takenErrors(questions, answers, others);
  assert.match(taken({ qteamname: "red hawks" }).qteamname, /already in another response/);
  assert.match(taken({ qplayers: [player("Zed", "21cs1")] }).qplayers, /Roll no “21cs1”/);
  assert.match(taken({ qplayers: [player("Zed", "9", "098765-43210")] }).qplayers, /Phone/);
  // Names aren't unique here, so two people may share one.
  assert.deepEqual(taken({ qteamname: "Blue", qplayers: [player("Asha", "21CS2")] }), {});
});

test("every table cell gets its own column, up to the most rows allowed", () => {
  const answers = { qteamname: "Red", qplayers: [player("Asha", "1"), player("Ben", "2")] };
  const columns = answerColumns(questions, [{ answers }]);
  assert.equal(columns.length, 3 * 3 + 1);
  assert.equal(columns[4].title, "Players 2: Roll no");
  assert.deepEqual(columns.map((column) => column.value(answers)), ["Asha", "1", "", "Ben", "2", "", "", "", "", "Red"]);
});

test("matching answers share a key, and only changed unique settings change the rules", () => {
  const keys = (roll) => uniqueKeys(questions, { qplayers: [player("Asha", roll)] });
  assert.deepEqual(keys("21 cs1"), keys("21CS1"));
  assert.notDeepEqual(keys("21CS1"), keys("21CS2"));
  const [table, team] = questions;
  assert.equal(uniqueRules([team, { ...table, title: "Squad" }]), uniqueRules(questions));
  assert.notEqual(uniqueRules([table, { ...team, unique: false }]), uniqueRules(questions));
  assert.notEqual(uniqueRules([table, { ...team, format: "number" }]), uniqueRules(questions));
});

test("roll numbers are checked and saved in capitals", () => {
  const form = parseFormContent({ questions: [
    { id: "qrollshort", type: "short", format: "roll" },
    { id: "qrolltable", type: "table", minRows: 0, columns: [{ id: "qcolroll", title: "Roll no", format: "roll" }] },
  ] }).questions;
  const checkRoll = (roll) => checkAnswers(form, { qrollshort: roll, qrolltable: [{ qcolroll: roll }] });
  for (const roll of ["2023bcd0001", "2024BcS0123", "2025BCY0999", "2026bec0100", "2023BMC0010"]) {
    const { answers, errors } = checkRoll(` ${roll} `);
    assert.deepEqual(errors, {});
    assert.deepEqual(answers, { qrollshort: roll.toUpperCase(), qrolltable: [{ qcolroll: roll.toUpperCase() }] });
  }
  for (const roll of ["2022BCS0001", "2027BCS0001", "2024BCE0001", "2024BCS0000", "2024BCS1000", "2024BCS001", "2024BCS00011", "2024CS0001"]) {
    assert.deepEqual(Object.keys(checkRoll(roll).errors), ["qrollshort", "qrolltable"], roll);
  }
});

test("unique roll numbers are compared across fields, but only between responses", () => {
  const form = parseFormContent({ questions: [
    { id: "qcaptain", type: "short", format: "roll", unique: true },
    { id: "qcontact", type: "short", format: "roll" },
    { id: "qplayers", type: "table", columns: [{ id: "qcolroll", title: "Roll no", format: "roll", unique: true }] },
  ] }).questions;
  const team = (captain, ...players) => ({ qcaptain: captain, qplayers: players.map((qcolroll) => ({ qcolroll })) });
  const first = team("2024BCS0001", "2024BCS0001", "2024BCS0002");
  assert.deepEqual(checkAnswers(form, first).errors, {});
  const taken = (answers) => Object.keys(takenErrors(form, answers, [first]));
  assert.deepEqual(taken(team("2024BCS0009", "2024BCS0001")), ["qplayers"]);
  assert.deepEqual(taken(team("2024BCS0002", "2024BCS0008")), ["qcaptain"]);
  assert.deepEqual(taken({ ...team("2024BCS0009", "2024BCS0008"), qcontact: "2024BCS0001" }), []);
});
