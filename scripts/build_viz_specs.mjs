// Builds src/visualizer/mustdo/specs.json from src/problems.json + src/data.js:
// every must-do problem's signature plus a few small tests (the visualizer's example inputs).
// Run: node scripts/build_viz_specs.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { STATIONS } from "../src/data.js";

const problems = JSON.parse(readFileSync(new URL("../src/problems.json", import.meta.url), "utf8"));
const byLc = Object.fromEntries(Object.values(problems).map((p) => [p.lc, p]));
const size = (t) => JSON.stringify(t.in).length;

const out = [];
STATIONS.forEach((st, si) => {
  for (const [lc, title, slug, diff] of st.probs) {
    const p = byLc[lc];
    if (!p) continue;
    // keep LeetCode's own example first when it is small, then the next smallest ones
    const small = p.tests.filter((t) => size(t) <= 160);
    const pick = [...new Set([small[0], ...[...small].sort((a, b) => size(b) - size(a)).filter((t) => size(t) >= 8).slice(0, 3)].filter(Boolean))].slice(0, 4);
    out.push({
      lc, title, slug, diff, station: st.name, stationIndex: si,
      kind: p.kind, fn: p.fn, params: p.params || [], ret: p.ret || null, ctor: p.ctor || null, methods: p.methods || null,
      tests: (pick.length ? pick : [p.tests[0]]).map((t) => ({ in: t.in, out: t.out })),
    });
  }
});
writeFileSync(new URL("../src/visualizer/mustdo/specs.json", import.meta.url), JSON.stringify(out));
console.log(`wrote ${out.length} problems`);
