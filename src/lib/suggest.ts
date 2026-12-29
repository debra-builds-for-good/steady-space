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

