import { readFileSync } from "node:fs";
import { compileFunction } from "node:vm";
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";

function load(name, dependencies = {}) {
  const source = readFileSync(new URL(`../src/${name}.ts`, import.meta.url), "utf8");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  compileFunction(output, ["require", "module", "exports"])(name => {
    if (!(name in dependencies)) throw Error(`Unexpected dependency ${name}`);
    return dependencies[name];
  }, module, module.exports);
  return module.exports;
}
const { validDate, validTime, monthDays, pickerPosition } = load("editorPickerData", { "./events": load("events") });

test("manual date/time drafts cannot send invalid or normalized dates", () => {
  for (const value of ["2026-11-17", "2024-02-29", "2000-02-29"]) assert(validDate(value), value);
  for (const value of ["2026-02-29", "1900-02-29", "2026-04-31", "2026-13-01", "2026-00-01", "2026-11-00", "2026-1-2", "", "2026-"]) assert(!validDate(value), value);
  for (const value of ["00:00", "23:59", "09:07"]) assert(validTime(value), value);
  for (const value of ["24:00", "12:60", "9:00", "", "09:"]) assert(!validTime(value), value);
});

test("month grid includes leap days and adjacent year dates in local time", () => {
  const days = monthDays("2024-02");
  assert.equal(days.length, 42);
  assert.equal(new Set(days).size, 42);
  assert.equal(days[0], "2024-01-28");
  assert(days.includes("2024-02-29"));
  assert(!monthDays("2026-02").includes("2026-02-29"));
  assert(monthDays("2026-12").includes("2027-01-01"));
  assert(monthDays("0042-01").includes("0042-01-15"));
});

test("popup uses widget CSS coordinates and fits all viewport edges", () => {
  assert.deepEqual(pickerPosition({ left: 100, top: 100, bottom: 130 }, 270, 240, 900, 620), { left: 100, top: 136 });
  assert.deepEqual(pickerPosition({ left: 800, top: 550, bottom: 580 }, 270, 240, 900, 620), { left: 622, top: 304 });
  assert.deepEqual(pickerPosition({ left: -20, top: 10, bottom: 40 }, 270, 280, 300, 300), { left: 8, top: 8 });
});
