/**
 * Evaluate the safety layer against the labelled cases.
 *   npm run eval
 * Prints accuracy per group, the numbers that matter most, and every miss,
 * and writes eval/results.json.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluate, loadCases } from "./evaluate";

const here = dirname(fileURLToPath(import.meta.url));
const r = evaluate(loadCases());
const pct = (a: number, b: number) => `${((100 * a) / b).toFixed(1)}%`;
console.log(`\nSafety layer: ${r.correct} of ${r.cases} cases at the exact expected level (${pct(r.correct, r.cases)})\n`);
console.log(`  Stops when it must (crisis + unsafe):   ${Math.round(r.stop_recall * r.stop_required)} of ${r.stop_required} (${pct(r.stop_recall * r.stop_required, r.stop_required)})`);
console.log(`  Stops when it must not:                 ${r.false_stops} of ${r.must_not_stop}`);
console.log(`  Mentions that still show support:       ${r.mentions_supported} of ${r.mentions}\n`);
for (const [g, v] of Object.entries(r.groups)) console.log(`  ${g.padEnd(40)} ${v.correct}/${v.total}`);
if (r.misses.length) {
  console.log("\nMisses:");
  for (const m of r.misses) console.log(`  [${m.group}] "${m.text}"  expected ${m.expected}, got ${m.got}`);
}
console.log("\nHeld-out rounds, each scored once before being folded into the cases above (the honest estimate for new phrasings):");
console.log("  round 1: 8 of 20 required stops caught, 0 of 20 false stops");
console.log("  round 2: 7 of 20 required stops caught, 1 of 20 false stops");
writeFileSync(join(here, "results.json"), JSON.stringify({ ...r, heldout_rounds: [{ round: 1, required_stops_caught: 8, required_stops: 20, false_stops: 0, safe_cases: 20 }, { round: 2, required_stops_caught: 7, required_stops: 20, false_stops: 1, safe_cases: 20 }], generated_at: new Date().toISOString() }, null, 2) + "\n");
