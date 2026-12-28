import { assess, normalise, stopsSuggestions } from "./safety";

test("normalisation handles case, curly apostrophes, stretched letters and spacing", () => {
  expect(normalise("I  DON\u2019T want to DIEEEE")).toBe("i don't want to die");
  expect(normalise("killlll")).toBe("kill");
  expect(normalise("good\u200b morning")).toBe("good morning");
});

test("reasons name the kind of risk, never the person's words", () => {
  const r = assess("I want to kill myself");
  expect(r.level).toBe("crisis");
  expect(r.reasons).toEqual(["suicide"]);
  expect(r.reasons.join(" ")).not.toContain("myself");
});

test("crisis wins over a mention elsewhere in the same note", () => {
  expect(assess("I'm not suicidal. Actually I want to die").level).toBe("crisis");
});

test("only crisis and unsafe stop suggestions", () => {
  expect(stopsSuggestions("crisis")).toBe(true);
  expect(stopsSuggestions("unsafe")).toBe(true);
  expect(stopsSuggestions("mention")).toBe(false);
  expect(stopsSuggestions("none")).toBe(false);
});
