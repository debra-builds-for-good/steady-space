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

