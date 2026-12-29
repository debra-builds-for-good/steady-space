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

