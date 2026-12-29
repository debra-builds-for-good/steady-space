/** Decides what the "next step" panel shows. Pure: same check-in in, same answer out. */
import type { SupportContext } from "../data/support";
import { TOOLS, type ToolId } from "../data/tools";
import { assess, stopsSuggestions, type SafetyResult } from "./safety";

