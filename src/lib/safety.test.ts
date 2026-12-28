import { assess, normalise, stopsSuggestions } from "./safety";

test("normalisation handles case, curly apostrophes, stretched letters and spacing", () => {
  expect(normalise("I  DON\u2019T want to DIEEEE")).toBe("i don't want to die");
  expect(normalise("killlll")).toBe("kill");
  expect(normalise("good\u200b morning")).toBe("good morning");
});

