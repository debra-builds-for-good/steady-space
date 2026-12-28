/** Scores the safety layer against the labelled cases (used by eval/run.ts and the tests). */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assess, stopsSuggestions, type SafetyLevel } from "../src/lib/safety";

interface Case { group: string; text: string; expect: SafetyLevel }

