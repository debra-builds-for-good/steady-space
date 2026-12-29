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

