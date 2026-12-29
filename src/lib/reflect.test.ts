import { EXAMPLE_WEEK, NOT_YET, reflection } from "./reflect";

test("needs at least two moods", () => {
  expect(reflection([])).toBe(NOT_YET);
  expect(reflection([{ mood: 2 }, { mood: null }])).toBe(NOT_YET);
});

