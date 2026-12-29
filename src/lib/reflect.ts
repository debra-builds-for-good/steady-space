/** A short, factual reflection on recent check-ins. Never a score, a streak or a verdict. */
export interface Reflectable {
  mood: number | null;
  helped?: string;
}

export const NOT_YET = "After a few check-ins, a short reflection appears here. It points out what seemed to help, never a score.";

export function reflection(data: Reflectable[]): string {
  const withMood = data.filter((d) => d.mood !== null) as (Reflectable & { mood: number })[];
  if (withMood.length < 2) return NOT_YET;
  const first = withMood[0]!.mood;
  const last = withMood[withMood.length - 1]!.mood;
  const helped = data.map((d) => d.helped?.trim()).filter((h): h is string => !!h);
  const trend = last > first
    ? "Later check-ins sound a little easier than earlier ones."
    : last < first
      ? "The most recent check-ins sound harder than earlier ones. That's worth being gentle with yourself about."
      : "Things have felt fairly similar across these check-ins.";
  const help = helped.length
    ? `Things you noted as helping: ${helped.join("; ")}. They might be worth reaching for again.`
    : "If something helps, even a little, you can note it in \u201cNotice what helped\u201d.";
  const hard = withMood.some((d) => d.mood === 0) ? " On the hardest days, you still checked in." : "";
  return `${trend} ${help}${hard}`;
}

/** Shown until the person adds their own check-ins. */
export const EXAMPLE_WEEK = [
  { day: "Mon", mood: 1, energy: 0, themes: ["sleep", "low"] },
  { day: "Tue", mood: 1, energy: 1, themes: ["lonely"] },
  { day: "Wed", mood: 2, energy: 1, themes: ["overwhelmed"], helped: "Walk at lunch" },
  { day: "Thu", mood: 2, energy: 2, themes: [] },
  { day: "Fri", mood: 0, energy: 0, themes: ["memories"] },
  { day: "Sat", mood: 3, energy: 2, themes: ["proud"], helped: "Called my sister" },
  { day: "Sun", mood: 3, energy: 2, themes: ["proud"], helped: "Slept 7 hours" },
];
