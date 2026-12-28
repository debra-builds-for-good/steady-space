import { evaluate, loadCases } from "./evaluate";

test("every labelled case is at its expected level", () => {
  const r = evaluate(loadCases());
  expect(r.misses).toEqual([]);
});

test("the numbers that matter: every required stop, no false stops", () => {
  const r = evaluate(loadCases());
  expect(r.stop_recall).toBe(1);
  expect(r.false_stops).toBe(0);
  expect(r.mentions_supported).toBe(r.mentions);
});
