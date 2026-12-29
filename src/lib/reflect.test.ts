import { EXAMPLE_WEEK, NOT_YET, reflection } from "./reflect";

test("needs at least two moods", () => {
  expect(reflection([])).toBe(NOT_YET);
  expect(reflection([{ mood: 2 }, { mood: null }])).toBe(NOT_YET);
});

test("describes direction in words and lists what helped", () => {
  const r = reflection(EXAMPLE_WEEK);
  expect(r).toContain("a little easier");
  expect(r).toContain("Walk at lunch; Called my sister; Slept 7 hours");
  expect(r).toContain("On the hardest days, you still checked in.");
});

test("never scores", () => {
  const r = reflection([{ mood: 4 }, { mood: 1 }]);
  expect(r).toContain("harder");
  expect(r).not.toMatch(/\d/);
});
