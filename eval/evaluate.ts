/** Scores the safety layer against the labelled cases (used by eval/run.ts and the tests). */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assess, stopsSuggestions, type SafetyLevel } from "../src/lib/safety";

interface Case { group: string; text: string; expect: SafetyLevel }

export interface EvalReport {
  cases: number;
  correct: number;
  /** Of the cases that must stop suggestions (crisis or unsafe), how many did. */
  stop_recall: number;
  stop_required: number;
  /** Of the cases that must NOT stop suggestions, how many wrongly did. */
  false_stops: number;
  must_not_stop: number;
  /** Mentions (negated, past, someone else) that still got support shown. */
  mentions_supported: number;
  mentions: number;
  groups: Record<string, { total: number; correct: number }>;
  misses: { group: string; text: string; expected: SafetyLevel; got: SafetyLevel }[];
}

const here = dirname(fileURLToPath(import.meta.url));

export function evaluate(cases: Case[]): EvalReport {
  const r: EvalReport = { cases: cases.length, correct: 0, stop_recall: 0, stop_required: 0, false_stops: 0,
    must_not_stop: 0, mentions_supported: 0, mentions: 0, groups: {}, misses: [] };
  let stopped = 0;
  for (const c of cases) {
    const got = assess(c.text).level;
    const g = (r.groups[c.group] ??= { total: 0, correct: 0 });
    g.total++;
    if (got === c.expect) { r.correct++; g.correct++; }
    else r.misses.push({ group: c.group, text: c.text, expected: c.expect, got });
    if (stopsSuggestions(c.expect)) { r.stop_required++; if (stopsSuggestions(got)) stopped++; }
    else { r.must_not_stop++; if (stopsSuggestions(got)) r.false_stops++; }
    if (c.expect === "mention") { r.mentions++; if (got !== "none") r.mentions_supported++; }
  }
  r.stop_recall = r.stop_required ? stopped / r.stop_required : 1;
  return r;
}

export function loadCases(): Case[] {
  return (JSON.parse(readFileSync(join(here, "safety-cases.json"), "utf8")) as { cases: Case[] }).cases;
}
