import { nextStep, type CheckIn } from "./suggest";

const c = (over: Partial<CheckIn> = {}): CheckIn => ({ mood: null, energy: null, themes: [], note: "", ...over });

test("nothing picked: invite, don't suggest", () => {
  expect(nextStep(c()).mode).toBe("empty");
});

test("choosing the safety options goes straight to support, whatever else is picked", () => {
  const a = nextStep(c({ mood: 4, themes: ["proud", "harm_thoughts"] }));
  expect(a).toMatchObject({ mode: "support", context: "crisis", reason: "chosen" });
  expect(nextStep(c({ themes: ["unsafe_person"] }))).toMatchObject({ mode: "support", context: "unsafe" });
});

test("risk words in the note stop suggestions", () => {
  expect(nextStep(c({ mood: 2, themes: ["sleep"], note: "I can't go on like this" }))).toMatchObject({ mode: "support", reason: "written" });
  expect(nextStep(c({ note: "he hits me" }))).toMatchObject({ mode: "support", context: "unsafe" });
});

test("tools match what was picked, at most two, each from the list", () => {
  const r = nextStep(c({ mood: 2, themes: ["memories", "cravings", "sleep"] }));
  expect(r.mode).toBe("tools");
  if (r.mode === "tools") expect(r.tools).toEqual(["grounding", "urge"]);
});

test("mood alone picks gentle defaults", () => {
  const low = nextStep(c({ mood: 1 }));
  const good = nextStep(c({ mood: 4 }));
  if (low.mode === "tools") expect(low.tools).toEqual(["small", "breathe"]);
  if (good.mode === "tools") expect(good.tools).toEqual(["notice"]);
});

test("support stays visible on the hardest days and after a softened mention", () => {
  const hard = nextStep(c({ mood: 0 }));
  expect(hard.mode === "tools" && hard.support).toBe("crisis");
  const mention = nextStep(c({ mood: 2, note: "I'm not suicidal, just tired" }));
  expect(mention.mode === "tools" && mention.support).toBe("crisis");
  const fine = nextStep(c({ mood: 3 }));
  expect(fine.mode === "tools" && fine.support).toBe(null);
});
