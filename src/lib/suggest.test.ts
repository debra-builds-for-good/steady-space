import { nextStep, type CheckIn } from "./suggest";

const c = (over: Partial<CheckIn> = {}): CheckIn => ({ mood: null, energy: null, themes: [], note: "", ...over });

test("nothing picked: invite, don't suggest", () => {
  expect(nextStep(c()).mode).toBe("empty");
});

