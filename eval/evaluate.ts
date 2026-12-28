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

