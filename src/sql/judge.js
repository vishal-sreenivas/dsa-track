// The SQL judge. Pure functions: pass in an initialised sql.js module (`SQL`), so it runs in the browser and in Node tests.
import { DATASETS } from "./datasets.js";

export function buildDb(SQL, dsName, seed, fk = false) {
  const ds = DATASETS[dsName];
  const db = new SQL.Database();
  db.run(`PRAGMA foreign_keys = ${fk ? "ON" : "OFF"};`);
  if (ds.schema) db.run(ds.schema);
  if (ds.seeds[seed]) db.run(ds.seeds[seed]);
  return db;
}

const stripComments = (s) => s.replace(/--[^\n]*/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ");

/** Run a script on a fresh db. Returns { cols, rows } or { error }. If `check` is given, its result is returned instead. */
export function runScript(SQL, p, seed, script, check, probes) {
  const db = buildDb(SQL, p.ds, seed, !!p.fk);
  try {
    let res;
    try { res = db.exec(script); } catch (e) { return { error: String(e.message || e) }; }
    if (check) {
      try { res = db.exec(check); } catch (e) { return { error: "The check query failed: " + (e.message || e) }; }
    }
    const last = res[res.length - 1];
    const out = last ? { cols: last.columns, rows: last.values } : { cols: [], rows: [], none: true };
    if (probes && probes.length) {
      out.probeFailed = [];
      for (const pr of probes) {
        let rejected = false;
        try { db.exec(pr); } catch { rejected = true; }
        if (!rejected) out.probeFailed.push(pr);
      }
    }
    return out;
  } finally { db.close(); }
}

const norm = (v) => (v === null || v === undefined ? null : typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const key = (row) => JSON.stringify(row.map(norm));

export function sameResult(a, b, ordered) {
  if (a.cols.length !== b.cols.length) return false;
  if (a.rows.length !== b.rows.length) return false;
  const ra = a.rows.map(key), rb = b.rows.map(key);
  if (!ordered) { ra.sort(); rb.sort(); }
  return ra.every((r, i) => r === rb[i]);
}

/** Judge the learner's SQL against the reference on every seed of the dataset. */
export function judge(SQL, p, userSql) {
  const code = stripComments(userSql);
  if (!code.trim()) return { status: "Empty", tests: [], message: "Write a query first." };
  if (p.forbid) {
    const [re, msg] = p.forbid;
    if (new RegExp(re, "i").test(code)) return { status: "Rule broken", tests: [], message: msg };
  }
  const seeds = DATASETS[p.ds].seeds.length;
  const tests = [];
  for (let s = 0; s < seeds; s++) {
    const exp = runScript(SQL, p, s, p.sol, p.check);
    const got = runScript(SQL, p, s, userSql, p.check, s === 0 ? p.probes : null);
    let ok = false, why = "";
    if (got.error) why = "error";
    else if (got.probeFailed && got.probeFailed.length) why = "probe";
    else if (got.none && !exp.none) why = "noresult";
    else { ok = sameResult(got, exp, !!p.ordered); if (!ok) why = got.cols.length !== exp.cols.length ? "cols" : got.rows.length !== exp.rows.length ? "rows" : "values"; }
    tests.push({ name: s === 0 ? "Sample data" : "Hidden data", seed: s, ok, why, got, exp });
  }
  const pass = tests.filter((t) => t.ok).length;
  const status = pass === tests.length ? "Accepted" : tests.some((t) => t.why === "error") ? "SQL Error" : "Wrong Answer";
  return { status, tests, pass };
}

/** Tables of a dataset (for the schema panel): [{ name, cols:[{name,type,pk}], rows:[[…]] }] */
export function describeDataset(SQL, dsName) {
  const db = buildDb(SQL, dsName, 0);
  try {
    const names = (db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid")[0]?.values || []).map((r) => r[0]);
    return names.map((name) => {
      const cols = db.exec(`PRAGMA table_info(${name})`)[0].values.map((r) => ({ name: r[1], type: r[2], pk: !!r[5] }));
      const rows = db.exec(`SELECT * FROM ${name} LIMIT 6`)[0]?.values || [];
      const total = db.exec(`SELECT COUNT(*) FROM ${name}`)[0].values[0][0];
      return { name, cols, rows, total };
    });
  } finally { db.close(); }
}
