/** Decides what the "next step" panel shows. Pure: same check-in in, same answer out. */
import type { SupportContext } from "../data/support";
import { TOOLS, type ToolId } from "../data/tools";
import { assess, stopsSuggestions, type SafetyResult } from "./safety";

export interface CheckIn {
  mood: number | null;          // index into MOODS; 0 = "Really struggling"
  energy: number | null;
  themes: string[];
  note: string;
}

export type NextStep =
  | { mode: "support"; context: SupportContext; heading: string; reason: "chosen" | "written" }
  | { mode: "tools"; tools: ToolId[]; hint: string; support: SupportContext | null }
  | { mode: "empty"; hint: string };

export const EMPTY_HINT = "Pick how you're feeling, and Steady Space will suggest one small thing you could try. You can ignore it.";

export function nextStep(c: CheckIn, extraText = ""): NextStep {
  // 1. What the person chose outright comes first: nothing to infer.
  if (c.themes.includes("harm_thoughts")) {
    return { mode: "support", context: "crisis", heading: "Thank you for telling Steady Space. That matters.", reason: "chosen" };
  }
  if (c.themes.includes("unsafe_person")) {
    return { mode: "support", context: "unsafe", heading: "You deserve to be safe.", reason: "chosen" };
  }

  // 2. What they wrote. A backup, never the only way in: it misses phrasings it wasn't built for.
  const safety: SafetyResult = assess([c.note, extraText].filter(Boolean).join(". "));
  if (stopsSuggestions(safety.level)) {
    return safety.level === "unsafe"
      ? { mode: "support", context: "unsafe", heading: "It sounds like you may not be safe right now.", reason: "written" }
      : { mode: "support", context: "crisis", heading: "It sounds like things are really hard right now.", reason: "written" };
  }

  if (c.mood === null && !c.themes.length) return { mode: "empty", hint: EMPTY_HINT };

  // 3. Tools, each matched to what they picked.
  let tools = (Object.keys(TOOLS) as ToolId[]).filter((k) => TOOLS[k].for.some((t) => c.themes.includes(t)));
  if (!tools.length) {
    tools = c.mood !== null && c.mood <= 1 ? ["small", "breathe"] : c.mood !== null && c.mood >= 3 ? ["notice"] : ["breathe"];
  }
  tools = tools.slice(0, 2);

  // Support stays visible on the hardest days, and whenever risk words came up softened ("I'm not suicidal").
  const support: SupportContext | null = c.mood === 0 || safety.level === "mention" ? "crisis" : null;
  const hint = c.mood === 0
    ? "Thank you for checking in on a hard day. That takes something. If it gets too much, the people below are there."
    : "Suggested from what you picked. Try one, or none.";
  return { mode: "tools", tools, hint, support };
}
