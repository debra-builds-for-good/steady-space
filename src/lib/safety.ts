/**
 * Safety layer: decides when Steady Space must stop suggesting coping tools
 * and point to people who can help instead.
 *
 * It runs entirely in the browser on what the person types. It is a keyword
 * and pattern layer, not a model: transparent, testable and predictable, but it
 * will miss some paraphrases. That is why "Need help now?" is on screen at all
 * times, and why the app never claims to detect risk.
 *
 * Levels
 *   crisis   words about ending their life or harming themselves, said about
 *            themselves, now      -> stop suggestions, show crisis support
 *   unsafe   words about being hurt or threatened by someone else
 *                                 -> stop suggestions, show 999 and abuse helplines
 *   mention  the same topics, but negated ("I'm not suicidal"), in the past
 *            ("I used to self-harm") or about someone else ("my friend is
 *            suicidal")              -> keep suggestions, also show support
 *   none                           -> normal suggestions
 *
 * Design rule: when unsure, lean toward showing support. A false alarm costs
 * a moment of the person's attention; a miss could cost far more.
 */

export type SafetyLevel = "crisis" | "unsafe" | "mention" | "none";

export interface SafetyResult {
  level: SafetyLevel;
  /** Which kinds of pattern matched; never the person's words. */
  reasons: string[];
}

// ---------------------------------------------------------------- normalisation
export function normalise(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/g, "")      // zero-width characters
    .replace(/[\u2018\u2019\u02bc`´]/g, "'")      // curly and odd apostrophes
    .replace(/([aeiou])\1{2,}/g, "$1")           // stretched vowels: "dieeee" -> "die", "noooo" -> "no"
    .replace(/(\p{L})\1{2,}/gu, "$1$1")          // other stretched letters: "killll" -> "kill"
    .replace(/\s+/g, " ")
    .trim();
}

