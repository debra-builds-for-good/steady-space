import { evaluate, loadCases } from "./evaluate";

test("every labelled case is at its expected level", () => {
  const r = evaluate(loadCases());
  expect(r.misses).toEqual([]);
});

