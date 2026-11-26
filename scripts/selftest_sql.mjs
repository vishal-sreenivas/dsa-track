// node scripts/selftest_sql.mjs [-v]
// Runs every SQL problem's reference solution on both seeds and checks it works, returns rows, and passes its own judge.
import { createRequire } from "module";
import { SQL_PROBLEMS, SQL_WARMUPS, SQL_WARMUP_START } from "../src/sql/problems.js";
import { DAYS } from "../src/sql/data.js";
import { judge, runScript, describeDataset } from "../src/sql/judge.js";
import { DATASETS } from "../src/sql/datasets.js";

const require = createRequire(import.meta.url);
const initSqlJs = require("sql.js");
const SQL = await initSqlJs();
const verbose = process.argv.includes("-v");
let bad = 0;
const fail = (m) => { bad++; console.log("  FAIL", m); };

for (const p of [...SQL_PROBLEMS, ...SQL_WARMUPS, ...SQL_WARMUP_START]) {
  const name = `${p.id} ${p.title}`;
  for (let s = 0; s < DATASETS[p.ds].seeds.length; s++) {
    const r = runScript(SQL, p, s, p.sol, p.check);
    if (r.error) { fail(`${name} seed ${s}: ${r.error}`); continue; }
    if (r.none) fail(`${name} seed ${s}: no result set`);
    else if (r.rows.length === 0) fail(`${name} seed ${s}: EMPTY result`);
    else if (r.rows.length === 1 && r.rows[0].every((v) => v === null)) fail(`${name} seed ${s}: all NULL`);
    if (verbose) console.log(name, "seed", s, JSON.stringify(r.cols), JSON.stringify(r.rows).slice(0, 260));
  }
  const j = judge(SQL, p, p.sol);
  if (j.status !== "Accepted") fail(`${name}: own solution judged ${j.status} ${j.message || ""}`);
  if (p.probes) {
    const r = runScript(SQL, p, 0, p.sol, p.check, p.probes);
    if (r.probeFailed?.length) fail(`${name}: probes not rejected: ${r.probeFailed}`);
  }
  if (p.forbid && new RegExp(p.forbid[0], "i").test(p.sol)) fail(`${name}: own solution trips forbid`);
  // a wrong answer must be rejected
  const bogus = judge(SQL, p, p.check ? "SELECT 1;" : "SELECT 1 AS x;");
  if (bogus.status === "Accepted") fail(`${name}: bogus answer accepted`);
}

// every day's problem ids exist
const ids = new Set(SQL_PROBLEMS.map((p) => p.id));
for (const d of DAYS) for (const id of d.probs || []) if (!ids.has(id)) fail(`day ${d.d} references missing problem ${id}`);
const used = new Set(DAYS.flatMap((d) => d.probs || []));
for (const p of SQL_PROBLEMS) if (!used.has(p.id)) fail(`problem ${p.id} is on no day`);
for (const w of SQL_WARMUPS) if (!ids.has(w.after)) fail(`warm-up ${w.id} attaches to missing problem ${w.after}`);
for (const n of Object.keys(DATASETS)) describeDataset(SQL, n);

console.log(bad ? `\n${bad} problem(s)` : `\nAll ${SQL_PROBLEMS.length} problems + ${SQL_WARMUPS.length + SQL_WARMUP_START.length} warm-ups OK`);
process.exit(bad ? 1 : 0);
