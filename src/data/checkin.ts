/** Words, not scores: the order exists only so the week view can say "easier" or "harder". */
export const MOODS = ["Really struggling", "Low", "Getting by", "Okay", "Good"] as const;
export const ENERGY = ["Drained", "Low", "Steady", "Restless"] as const;

export const THEMES = {
  low: "Low mood",
  memories: "Memories or flashbacks",
  cravings: "Cravings or urges",
  sleep: "Poor sleep",
  lonely: "Lonely",
  overwhelmed: "Overwhelmed",
  proud: "Proud of something",
} as const;

/**
 * Asked directly, so nobody has to rely on the app reading between the lines.
 * Choosing one switches the next step to support straight away.
 */
export const SAFETY_THEMES = {
  harm_thoughts: "Thoughts of ending my life or hurting myself",
  unsafe_person: "Not feeling safe with someone",
} as const;

export type ThemeId = keyof typeof THEMES | keyof typeof SAFETY_THEMES;
export const themeLabel = (id: string): string =>
  (THEMES as Record<string, string>)[id] ?? (SAFETY_THEMES as Record<string, string>)[id] ?? id;
