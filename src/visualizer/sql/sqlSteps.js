// Turns a SQL query (or script) into visualization steps by running each logical stage on SQLite.
//
// A SELECT is evaluated in this order, and each stage becomes a step with the rows it produces:
//   WITH (each CTE) → FROM → JOIN … → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → UNION/… → ORDER BY → LIMIT
// A script (CREATE / INSERT / UPDATE / DELETE / BEGIN …) is run one statement at a time; each step shows the
// table the statement touched, with new / changed / deleted rows marked, and finally the problem's check query.
//
// step = { title, caption, range: [from, to] (chars in the code), table: { cols, rows, marks, cellMarks, groups }, side?, count }

const MAX_ROWS = 400;

// ---------------------------------------------------------------- scanning
/** Top-level tokens: words at paren depth 0, skipping strings / comments. */
function scan(sql, from = 0, to = sql.length) {
  const out = [];
  let depth = 0;
  for (let i = from; i < to; i++) {
    const c = sql[i];
    if (c === "'" || c === '"' || c === "`" || c === "[") {
      const close = c === "[" ? "]" : c;
      for (i++; i < to && sql[i] !== close; i++) if (sql[i] === close && sql[i + 1] === close) i++;
      continue;
    }
    if (c === "-" && sql[i + 1] === "-") { while (i < to && sql[i] !== "\n") i++; continue; }
    if (c === "/" && sql[i + 1] === "*") { const e = sql.indexOf("*/", i + 2); i = e < 0 ? to : e + 1; continue; }
    if (c === "(") { depth++; continue; }
    if (c === ")") { depth--; continue; }
    if (depth !== 0) continue;
    if (c === ";" || c === ",") { out.push({ w: c, s: i, e: i + 1 }); continue; }
    if (/[A-Za-z_]/.test(c) && !/[A-Za-z0-9_$.]/.test(sql[i - 1] || "")) {
      let j = i;
      while (j < to && /[A-Za-z0-9_$]/.test(sql[j])) j++;
      out.push({ w: sql.slice(i, j).toUpperCase(), s: i, e: j });
      i = j - 1;
    }
  }
  return out;
}

const matchParen = (sql, open) => {
  let depth = 0;
  for (let i = open; i < sql.length; i++) {
    const c = sql[i];
    if (c === "'") { for (i++; i < sql.length && sql[i] !== "'"; i++); continue; }
    if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return i;
  }
  return -1;
};

const trimRange = (sql, s, e) => { while (s < e && /\s/.test(sql[s])) s++; while (e > s && /[\s;]/.test(sql[e - 1])) e--; return [s, e]; };
const text = (sql, [s, e]) => sql.slice(s, e);

/** Split a script into statements: [[start, end]] (top-level semicolons). */
export function statements(sql) {
  const cuts = scan(sql).filter((t) => t.w === ";").map((t) => t.s);
  const out = [];
  let s = 0;
  for (const c of [...cuts, sql.length]) {
    const r = trimRange(sql, s, c);
    if (r[1] > r[0] && stripComments(text(sql, r)).trim()) out.push(r);
    s = c + 1;
  }
  return out;
}
const stripComments = (s) => s.replace(/--[^\n]*/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ");

/** Comma-separated list at depth 0 → ranges. */
function splitList(sql, s, e) {
  const commas = scan(sql, s, e).filter((t) => t.w === ",").map((t) => t.s);
  const out = [];
  let a = s;
  for (const c of [...commas, e]) { out.push(trimRange(sql, a, c)); a = c + 1; }
  return out.filter(([x, y]) => y > x);
}

// ---------------------------------------------------------------- parsing a SELECT
const CLAUSES = ["SELECT", "FROM", "WHERE", "GROUP", "HAVING", "WINDOW", "ORDER", "LIMIT"];
const SETOPS = ["UNION", "INTERSECT", "EXCEPT"];

export function parseSelect(sql, s, e) {
  const toks = scan(sql, s, e);
  const q = { ctes: [], cores: [], ops: [], order: null, limit: null, range: [s, e] };
  let i = 0;
  let pos = s;
  // WITH
  if (toks[0]?.w === "WITH") {
    i = 1;
    if (toks[1]?.w === "RECURSIVE") { q.recursive = true; i = 2; }
    let at = toks[i]?.s ?? e;
    for (;;) {
      const nameM = /^\s*([A-Za-z_][\w$]*)/.exec(sql.slice(at, e));
      if (!nameM) break;
      const name = nameM[1];
      const asM = /\bAS\s*\(/i.exec(sql.slice(at + nameM[0].length, e));
      const asIdx = asM ? at + nameM[0].length + asM.index : -1;
      const open = asIdx < 0 ? -1 : sql.indexOf("(", asIdx);
      const close = matchParen(sql, open);
      if (asIdx < 0 || open < 0 || close < 0) break;
      q.ctes.push({ name, range: trimRange(sql, at, close + 1), body: [open + 1, close] });
      const rest = /^\s*,/.exec(sql.slice(close + 1, e));
      if (!rest) { pos = close + 1; break; }
      at = close + 1 + rest[0].length;
    }
    q.withEnd = pos;
  }
  const main = scan(sql, pos, e);
  // ORDER BY / LIMIT that follow the last set operator apply to the whole query
  const lastSet = main.reduce((a, t, k) => (SETOPS.includes(t.w) ? k : a), -1);
  const after = main.slice(lastSet + 1);
  const ord = after.find((t) => t.w === "ORDER" && main[main.indexOf(t) + 1]?.w === "BY");
  const lim = after.find((t) => t.w === "LIMIT");
  const coreEnd = ord ? ord.s : lim ? lim.s : e;
  if (ord) q.order = { range: trimRange(sql, ord.s, lim ? lim.s : e), list: [main[main.indexOf(ord) + 1].e, lim ? lim.s : e] };
  if (lim) q.limit = { range: trimRange(sql, lim.s, e) };
  // split cores by set operators
  let cs = pos;
  main.filter((t) => t.s < coreEnd).forEach((t, k, arr) => {
    if (!SETOPS.includes(t.w)) return;
    q.cores.push(parseCore(sql, cs, t.s));
    const all = arr[k + 1]?.w === "ALL";
    q.ops.push({ op: t.w + (all ? " ALL" : ""), range: [t.s, all ? arr[k + 1].e : t.e] });
    cs = all ? arr[k + 1].e : t.e;
  });
  q.cores.push(parseCore(sql, cs, coreEnd));
  q.mainRange = trimRange(sql, pos, e);
  return q;
}

function parseCore(sql, s, e) {
  const [a, b] = trimRange(sql, s, e);
  const toks = scan(sql, a, b);
  const at = {};
  toks.forEach((t, k) => {
    if (!CLAUSES.includes(t.w) || at[t.w]) return;
    if ((t.w === "GROUP" || t.w === "ORDER") && toks[k + 1]?.w !== "BY") return;
    at[t.w] = { s: t.s, body: t.w === "GROUP" || t.w === "ORDER" ? toks[k + 1].e : t.e };
  });
  const keys = Object.keys(at).sort((x, y) => at[x].s - at[y].s);
  const part = (k) => {
    if (!at[k]) return null;
    const idx = keys.indexOf(k);
    const end = idx + 1 < keys.length ? at[keys[idx + 1]].s : b;
    return { range: trimRange(sql, at[k].s, end), body: trimRange(sql, at[k].body, end) };
  };
  const core = { range: [a, b], select: part("SELECT"), from: part("FROM"), where: part("WHERE"), group: part("GROUP"), having: part("HAVING") };
  if (core.select) {
    let [bs, be] = core.select.body;
    const dm = /^\s*(DISTINCT|ALL)\b/i.exec(sql.slice(bs, be));
    if (dm) { core.distinct = /distinct/i.test(dm[1]); bs += dm[0].length; }
    core.items = splitList(sql, bs, be).map((r) => {
      const t = text(sql, r);
      const m = /^([\s\S]*?)\s+(?:AS\s+)?("?)([A-Za-z_][\w$]*)\2$/i.exec(t);
      const toksIn = scan(t);
      const hasAlias = m && toksIn.length > 1 && !/[.(]$/.test(m[1].trim()) && !/^(END|DESC|ASC)$/i.test(m[3]) && /\bAS\b|\)$|\w$|'$/i.test(m[1].trim());
      return { range: r, expr: hasAlias ? m[1].trim() : t, alias: hasAlias ? m[3] : null };
    });
    core.listRange = [bs, be];
  }
  if (core.from) core.joins = parseFrom(sql, core.from.body);
  return core;
}

/** FROM body → [{ kind: "FROM" | "LEFT JOIN" | …, range (whole), source (text), alias }] */
function parseFrom(sql, [s, e]) {
  const toks = scan(sql, s, e);
  const cuts = [{ s, kind: "FROM", e: s }];
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.w === ",") { cuts.push({ s: t.s, e: t.e, kind: "CROSS JOIN" }); continue; }
    if (t.w !== "JOIN") continue;
    let start = k, kind = ["JOIN"];
    while (start > 0 && ["LEFT", "RIGHT", "FULL", "INNER", "OUTER", "CROSS", "NATURAL"].includes(toks[start - 1].w)) { start--; kind.unshift(toks[start].w); }
    cuts.push({ s: toks[start].s, e: t.e, kind: kind.filter((w) => w !== "OUTER").join(" ") });
  }
  return cuts.map((c, k) => {
    const end = k + 1 < cuts.length ? cuts[k + 1].s : e;
    const body = trimRange(sql, c.e, end);
    const onTok = scan(sql, body[0], body[1]).find((t) => t.w === "ON" || t.w === "USING");
    const srcRange = trimRange(sql, body[0], onTok ? onTok.s : body[1]);
    const src = text(sql, srcRange);
    const am = /(?:\)|^[\w$.]+)\s+(?:AS\s+)?([A-Za-z_][\w$]*)\s*$/i.exec(src);
    const alias = am ? am[1] : /^[\w$]+$/.test(src) ? src : null;
    return { kind: c.kind, range: trimRange(sql, c.s, end), source: src, alias, on: onTok ? text(sql, trimRange(sql, onTok.e, body[1])) : null };
  });
}

// ---------------------------------------------------------------- running
function run(db, sql) {
  const st = db.prepare(sql);
  try {
    const cols = st.getColumnNames();
    const rows = [];
    while (st.step()) { rows.push(st.get()); if (rows.length >= MAX_ROWS) break; }
    return { cols, rows };
  } finally { st.free(); }
}
const tryRun = (db, sql) => { try { return run(db, sql); } catch { return null; } };
const q = (name) => `"${String(name).replace(/"/g, '""')}"`;

function stripCol(res, name) {
  const k = res.cols.indexOf(name);
  if (k < 0) return { res, col: null };
  return { res: { cols: res.cols.filter((_, i) => i !== k), rows: res.rows.map((r) => r.filter((_, i) => i !== k)) }, col: res.rows.map((r) => r[k]) };
}

const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

// ---------------------------------------------------------------- SELECT → steps
function selectSteps(db, sql, s, e, prefixWith = "") {
  const qy = parseSelect(sql, s, e);
  const steps = [];
  const withSql = qy.ctes.length ? `WITH ${qy.recursive ? "RECURSIVE " : ""}${qy.ctes.map((c) => text(sql, c.range)).join(", ")} ` : "";
  const W = prefixWith + withSql;

  qy.ctes.forEach((c, k) => {
    const pre = `WITH ${qy.recursive ? "RECURSIVE " : ""}${qy.ctes.slice(0, k + 1).map((x) => text(sql, x.range)).join(", ")} `;
    const res = tryRun(db, prefixWith + pre + `SELECT * FROM ${c.name}`);
    if (res) steps.push({ title: "WITH", caption: `CTE ${c.name} → ${plural(res.rows.length, "row")}`, range: c.range, table: { ...res }, count: res.rows.length, label: c.name });
  });

  qy.cores.forEach((core, ci) => {
    const tag = qy.cores.length > 1 ? `part ${ci + 1} · ` : "";
    steps.push(...coreSteps(db, sql, core, W, tag));
    if (ci > 0) {
      const op = qy.ops[ci - 1];
      const upto = qy.cores.slice(0, ci + 1).map((c, k) => (k ? qy.ops[k - 1].op + " " : "") + text(sql, c.range)).join(" ");
      const res = tryRun(db, W + upto);
      if (res) steps.push({ title: op.op, caption: `${op.op} → ${plural(res.rows.length, "row")}`, range: [op.range[0], core.range[1]], table: res, count: res.rows.length });
    }
  });

  const mainNoLimit = W + text(sql, [qy.mainRange[0], qy.limit ? qy.limit.range[0] : qy.mainRange[1]]);
  if (qy.order) {
    const res = tryRun(db, mainNoLimit);
    if (res) steps.push({ title: "ORDER BY", caption: `sort by ${text(sql, trimRange(sql, ...qy.order.list)).replace(/\s+/g, " ")}`, range: qy.order.range, table: res, count: res.rows.length });
  }
  if (qy.limit) {
    const all = tryRun(db, mainNoLimit);
    const res = tryRun(db, W + text(sql, qy.mainRange));
    if (all && res) {
      const lt = text(sql, qy.limit.range);
      const m = /LIMIT\s+(\d+)(?:\s*(?:OFFSET\s+(\d+)|,\s*(\d+)))?/i.exec(lt);
      let off = 0, n = res.rows.length;
      if (m) { if (m[3]) { off = +m[1]; n = +m[3]; } else { n = +m[1]; off = +(m[2] || 0); } }
      const marks = all.rows.map((_, r) => (r >= off && r < off + n ? "keep" : "out"));
      steps.push({ title: "LIMIT", caption: `${lt.replace(/\s+/g, " ")} keeps ${plural(Math.min(n, Math.max(0, all.rows.length - off)), "row")}`, range: qy.limit.range, table: { ...all, marks }, count: res.rows.length, next: res });
    }
  }
  return steps;
}

function coreSteps(db, sql, core, W, tag) {
  const steps = [];
  if (!core.select) return steps;
  const joins = core.joins || [];
  const multi = joins.length > 1;

  // columns of each source, so joined rows can be labelled "alias.col"
  const colsOf = (src) => tryRun(db, `${W}SELECT * FROM ${src} LIMIT 0`)?.cols || [];
  const srcCols = joins.map((j) => ({ alias: j.alias || j.source, cols: colsOf(j.source) }));
  const labelled = (k) => srcCols.slice(0, k + 1).flatMap(({ alias, cols }) => cols.map((c) => `${q(alias)}.${q(c)} AS ${q(`${alias}.${c}`)}`)).join(", ");
  const fromUpTo = (k) => `FROM ${joins.slice(0, k + 1).map((j, i) => (i === 0 ? "" : (j.kind === "CROSS JOIN" && /^,/.test(text(sql, j.range)) ? ", " : "")) + text(sql, j.range).replace(/^,\s*/, "")).join(" ")}`;
  const allCols = multi ? labelled(joins.length - 1) : "*";
  const FROM = core.from ? text(sql, core.from.range) : "";

  // FROM / JOIN
  if (core.from) {
    joins.forEach((j, k) => {
      const res = tryRun(db, `${W}SELECT ${multi ? labelled(k) : "*"} ${fromUpTo(k)}`);
      if (!res) return;
      if (k === 0) {
        steps.push({ title: "FROM", caption: `${tag}read ${j.source} → ${plural(res.rows.length, "row")}`, range: j.range, table: res, count: res.rows.length });
      } else {
        const right = tryRun(db, `${W}SELECT * FROM ${j.source}`);
        // rows whose right-hand columns are all NULL came from an outer join with no match
        const rc = srcCols[k].cols.length;
        const marks = res.rows.map((r) => (/LEFT|FULL/.test(j.kind) && rc && r.slice(-rc).every((v) => v === null) ? "nomatch" : ""));
        const nm = marks.filter(Boolean).length;
        steps.push({ title: j.kind, caption: `${tag}${j.kind} ${j.source}${j.on ? " ON " + j.on.replace(/\s+/g, " ") : ""} → ${plural(res.rows.length, "row")}${nm ? ` (${nm} without a match)` : ""}`,
          range: j.range, table: { ...res, marks }, count: res.rows.length, side: right ? { name: j.source, ...right } : null });
      }
    });
  }

  // standalone sub-queries inside WHERE / HAVING / SELECT (e.g. "> (SELECT AVG(salary) …)")
  for (const part of [core.where, core.having, core.select].filter(Boolean)) {
    const body = text(sql, part.range);
    let k = body.search(/\(\s*SELECT\b/i);
    while (k >= 0) {
      const open = part.range[0] + k;
      const close = matchParen(sql, open);
      if (close < 0) break;
      const sub = text(sql, [open + 1, close]);
      const res = tryRun(db, W + sub);
      if (res) {
        const one = res.rows.length === 1 && res.cols.length === 1;
        steps.push({ title: "SUBQUERY", caption: one ? `sub-query = ${fmtv(res.rows[0][0])}` : `sub-query → ${plural(res.rows.length, "row")}`, range: [open, close + 1], table: res, count: res.rows.length });
      }
      const nk = body.slice(close + 1 - part.range[0]).search(/\(\s*SELECT\b/i);
      k = nk < 0 ? -1 : close + 1 - part.range[0] + nk;
    }
  }

  const WHERE = core.where ? text(sql, core.where.range) : "";
  if (core.where) {
    const res = tryRun(db, `${W}SELECT ${allCols}, CASE WHEN (${text(sql, core.where.body)}) THEN 1 ELSE 0 END AS __keep ${FROM}`);
    if (res) {
      const { res: t, col } = stripCol(res, "__keep");
      const kept = col.filter((v) => v === 1).length;
      steps.push({ title: "WHERE", caption: `${tag}WHERE ${text(sql, core.where.body).replace(/\s+/g, " ")} keeps ${kept} of ${plural(t.rows.length, "row")}`,
        range: core.where.range, table: { ...t, marks: col.map((v) => (v === 1 ? "keep" : "drop")) }, count: kept });
    }
  }

  // GROUP BY: aliases / positions in GROUP BY refer to the SELECT list
  const items = core.items || [];
  const resolve = (expr) => {
    const t = expr.trim();
    if (/^\d+$/.test(t) && items[+t - 1]) return items[+t - 1].expr;
    const it = items.find((x) => x.alias && x.alias.toLowerCase() === t.toLowerCase());
    return it ? it.expr : t;
  };
  if (core.group) {
    const keys = splitList(sql, ...core.group.body).map((r) => resolve(text(sql, r)));
    const keyCols = keys.map((k, n) => `(${k}) AS ${q("⟨" + (keys.length > 1 ? `${n + 1}·` : "") + k.replace(/\s+/g, " ").slice(0, 24) + "⟩")}`).join(", ");
    const res = tryRun(db, `${W}SELECT ${keyCols}, ${allCols} ${FROM} ${WHERE} ORDER BY ${keys.map((_, n) => n + 1).join(", ")}`);
    if (res) {
      const kc = keys.length;
      const ids = [];
      let last = null, g = -1;
      res.rows.forEach((r) => { const kk = JSON.stringify(r.slice(0, kc)); if (kk !== last) { g++; last = kk; } ids.push(g); });
      steps.push({ title: "GROUP BY", caption: `${tag}GROUP BY ${text(sql, core.group.body).replace(/\s+/g, " ")} → ${plural(g + 1, "group")}`,
        range: core.group.range, table: { ...res, groups: ids, keyCols: kc }, count: g + 1, unit: "groups" });
    }
  }
  const GROUP = core.group ? text(sql, core.group.range) : "";

  const list = text(sql, core.listRange);
  if (core.having) {
    const res = tryRun(db, `${W}SELECT ${list}, CASE WHEN (${text(sql, core.having.body)}) THEN 1 ELSE 0 END AS __keep ${FROM} ${WHERE} ${GROUP}`);
    if (res) {
      const { res: t, col } = stripCol(res, "__keep");
      const kept = col.filter((v) => v === 1).length;
      steps.push({ title: "HAVING", caption: `${tag}HAVING ${text(sql, core.having.body).replace(/\s+/g, " ")} keeps ${kept} of ${plural(t.rows.length, "group")}`,
        range: core.having.range, table: { ...t, marks: col.map((v) => (v === 1 ? "keep" : "drop")) }, count: kept, unit: "groups" });
    }
  }
  const HAVING = core.having ? text(sql, core.having.range) : "";

  const proj = tryRun(db, `${W}SELECT ${list} ${FROM} ${WHERE} ${GROUP} ${HAVING}`);
  if (proj) {
    const agg = core.group || /\b(COUNT|SUM|AVG|MIN|MAX|GROUP_CONCAT|TOTAL)\s*\(/i.test(list) && !/\bOVER\b/i.test(list);
    const win = /\bOVER\s*\(/i.test(list);
    steps.push({ title: "SELECT", caption: `${tag}${win ? "compute window functions, " : agg && !core.group ? "aggregate all rows, " : ""}keep ${plural(proj.cols.length, "column")}: ${proj.cols.join(", ")}`.slice(0, 140),
      range: core.select.range, table: proj, count: proj.rows.length });
  }
  if (core.distinct) {
    const res = tryRun(db, `${W}SELECT DISTINCT ${list} ${FROM} ${WHERE} ${GROUP} ${HAVING}`);
    if (res && proj) steps.push({ title: "DISTINCT", caption: `DISTINCT removes ${plural(proj.rows.length - res.rows.length, "duplicate")}`, range: core.select.range, table: res, count: res.rows.length });
  }
  return steps;
}

const fmtv = (v) => (v === null ? "NULL" : typeof v === "number" ? String(Math.round(v * 1e4) / 1e4) : `'${v}'`);

// ---------------------------------------------------------------- scripts
const TARGET = [
  [/^\s*UPDATE\s+([\w$]+)/i, "UPDATE"], [/^\s*DELETE\s+FROM\s+([\w$]+)/i, "DELETE"], [/^\s*INSERT\s+(?:OR\s+\w+\s+)?INTO\s+([\w$]+)/i, "INSERT"],
  [/^\s*REPLACE\s+INTO\s+([\w$]+)/i, "INSERT"], [/^\s*ALTER\s+TABLE\s+([\w$]+)/i, "ALTER"], [/^\s*CREATE\s+(?:TEMP\w*\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([\w$]+)/i, "CREATE TABLE"],
  [/^\s*CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?([\w$]+)\s+ON\s+([\w$]+)/i, "CREATE INDEX"], [/^\s*CREATE\s+(?:TEMP\w*\s+)?VIEW\s+(?:IF\s+NOT\s+EXISTS\s+)?([\w$]+)/i, "CREATE VIEW"],
  [/^\s*DROP\s+(?:TABLE|VIEW)\s+(?:IF\s+EXISTS\s+)?([\w$]+)/i, "DROP"],
];

function snapshot(db, table) {
  if (!table) return null;
  const isView = tryRun(db, `SELECT type FROM sqlite_master WHERE name = '${table.replace(/'/g, "''")}'`)?.rows[0]?.[0] === "view";
  const res = tryRun(db, isView ? `SELECT * FROM ${q(table)}` : `SELECT rowid AS __rid, * FROM ${q(table)}`);
  if (!res) return null;
  if (isView || res.cols[0] !== "__rid") return { cols: res.cols, rows: res.rows, rids: null };
  return { cols: res.cols.slice(1), rows: res.rows.map((r) => r.slice(1)), rids: res.rows.map((r) => r[0]) };
}

/** before/after snapshots → one table with marks: new rows, deleted rows (kept in place, struck out), changed cells. */
function diff(before, after) {
  if (!after) return null;
  if (!before || !before.rids || !after.rids || before.cols.join() !== after.cols.join()) {
    const isNewCols = before && before.cols.join() !== after.cols.join();
    return { cols: after.cols, rows: after.rows, marks: after.rows.map(() => (before ? "" : "new")), newCols: isNewCols ? after.cols.filter((c) => !before.cols.includes(c)) : [] };
  }
  const bi = new Map(before.rids.map((r, i) => [r, i]));
  const ai = new Map(after.rids.map((r, i) => [r, i]));
  const rows = [], marks = [], cellMarks = [];
  let changed = 0, added = 0, removed = 0;
  const order = [...new Set([...before.rids, ...after.rids])].sort((a, b) => a - b);
  for (const rid of order) {
    if (ai.has(rid) && bi.has(rid)) {
      const a = after.rows[ai.get(rid)], b = before.rows[bi.get(rid)];
      const cm = a.map((v, k) => v !== b[k]);
      if (cm.some(Boolean)) changed++;
      rows.push(a); marks.push(cm.some(Boolean) ? "changed" : ""); cellMarks.push(cm);
    } else if (ai.has(rid)) { rows.push(after.rows[ai.get(rid)]); marks.push("new"); cellMarks.push(null); added++; }
    else { rows.push(before.rows[bi.get(rid)]); marks.push("deleted"); cellMarks.push(null); removed++; }
  }
  return { cols: after.cols, rows, marks, cellMarks, changed, added, removed };
}

function scriptSteps(db, sql, ranges, check) {
  const steps = [];
  let lastTable = null;
  const savepoints = [];
  for (const r of ranges) {
    const stmt = text(sql, r);
    const head = stripComments(stmt).trim();
    const kw = head.split(/\s+/)[0].toUpperCase();
    if (kw === "SELECT" || kw === "WITH") {
      steps.push(...selectSteps(db, sql, r[0], r[1]));
      const res = run(db, stmt);
      steps.push({ title: "RESULT", caption: `query result → ${plural(res.rows.length, "row")}`, range: r, table: res, count: res.rows.length, final: true });
      continue;
    }
    let target = null, kind = kw, onTable = null;
    for (const [re, k] of TARGET) { const m = re.exec(head); if (m) { target = m[1]; kind = k; onTable = m[2] || null; break; } }
    const watch = kind === "CREATE INDEX" ? onTable : target || lastTable;
    const before = snapshot(db, watch);
    try { db.run(stmt); } catch (e) { throw Object.assign(new Error(String(e.message || e)), { range: r }); }
    if (/^SAVEPOINT/i.test(head)) savepoints.push(head.split(/\s+/)[1]);
    const after = snapshot(db, kind === "DROP" ? null : watch);
    const table = diff(before, after);
    let caption = head.replace(/\s+/g, " ").slice(0, 90);
    if (kind === "UPDATE" && table) caption = `UPDATE ${target} → ${plural(table.changed ?? 0, "row")} changed`;
    else if (kind === "DELETE" && table) caption = `DELETE FROM ${target} → ${plural(table.removed ?? 0, "row")} removed`;
    else if (kind === "INSERT" && table) caption = `INSERT INTO ${target} → ${plural(table.added ?? 0, "new row")}`;
    else if (kind === "CREATE TABLE" && table) caption = `CREATE TABLE ${target} (${plural(table.cols.length, "column")}${table.rows.length ? `, ${plural(table.rows.length, "row")}` : ""})`;
    else if (kind === "CREATE VIEW" && table) caption = `CREATE VIEW ${target} → ${plural(table.rows.length, "row")} when queried`;
    else if (kind === "ALTER" && table) caption = `ALTER TABLE ${target}${table.newCols?.length ? ` adds ${table.newCols.join(", ")}` : ""}`;
    else if (kw === "BEGIN") caption = "BEGIN: start a transaction (nothing is saved until COMMIT)";
    else if (kw === "COMMIT" || kw === "END") caption = "COMMIT: every change in the transaction is saved";
    else if (kw === "SAVEPOINT") caption = `SAVEPOINT ${savepoints[savepoints.length - 1]}: a point you can roll back to`;
    else if (kw === "ROLLBACK") caption = /\bTO\b/i.test(head) ? `ROLLBACK TO ${head.split(/\s+/).pop()}: undo the changes after that savepoint` : "ROLLBACK: undo the whole transaction";
    else if (kw === "RELEASE") caption = `RELEASE ${head.split(/\s+/).pop()}: forget the savepoint, keep the changes`;
    let side = null;
    if (kind === "CREATE INDEX") {
      const info = tryRun(db, `PRAGMA index_info(${q(target)})`);
      if (info) side = { name: `index ${target}`, cols: ["position", "column"], rows: info.rows.map((x) => [x[0], x[2]]) };
      caption = `CREATE INDEX ${target} ON ${onTable}(${info ? info.rows.map((x) => x[2]).join(", ") : ""})`;
    }
    if (target && kind !== "DROP") lastTable = target;
    steps.push({ title: kind, caption, range: r, table: table ? { ...table } : null, side, count: table ? table.rows.filter((_, i) => table.marks?.[i] !== "deleted").length : null, label: watch });
  }
  if (check) {
    const res = tryRun(db, check);
    if (res) steps.push({ title: "CHECK", caption: `the judge then runs: ${check.replace(/\s+/g, " ").slice(0, 110)}`, range: null, table: res, count: res.rows.length, final: true });
  }
  return steps;
}

// ---------------------------------------------------------------- entry
/**
 * Build the steps for `sql` on a fresh database (made by `makeDb()`).
 * Returns { steps } or { error, line }.
 */
export function buildSqlSteps(makeDb, sql, check) {
  const db = makeDb();
  try {
    const ranges = statements(sql);
    if (!ranges.length) return { error: "Write a query first." };
    const first = stripComments(text(sql, ranges[0])).trim().split(/\s+/)[0].toUpperCase();
    const isQuery = ranges.length === 1 && (first === "SELECT" || first === "WITH");
    if (isQuery) {
      let res;
      try { res = run(db, text(sql, ranges[0])); } catch (e) { return { error: String(e.message || e), line: null }; }
      const steps = selectSteps(db, sql, ...ranges[0]);
      steps.push({ title: "RESULT", caption: `final result → ${plural(res.rows.length, "row")}`, range: ranges[0], table: res, count: res.rows.length, final: true });
      return { steps };
    }
    try {
      return { steps: scriptSteps(db, sql, ranges, check) };
    } catch (e) {
      const line = e.range ? sql.slice(0, e.range[0]).split("\n").length : null;
      return { error: e.message, line };
    }
  } finally { db.close(); }
}

// ---------------------------------------------------------------- layout
const BREAK_BEFORE = new Set(["FROM", "WHERE", "GROUP", "HAVING", "ORDER", "LIMIT", "UNION", "INTERSECT", "EXCEPT", "JOIN", "SET", "VALUES"]);
const JOIN_WORDS = new Set(["LEFT", "RIGHT", "FULL", "INNER", "CROSS", "NATURAL", "OUTER"]);

/** One clause per line (FROM / JOIN / WHERE / GROUP BY …), CTE bodies indented, one statement per line,
 *  so the highlighted line shows which clause is running. Only used for the reference solutions. */
export function formatSql(sql) {
  const flat = sql.replace(/\s*\n\s*/g, " ").trim();
  return statements(flat).map((r) => layout(flat.slice(r[0], r[1]), "")).join(";\n") + ";";
}

function layout(stmt, indent) {
  const toks = scan(stmt);
  const cuts = new Set();
  toks.forEach((t, k) => {
    if (k === 0) return;
    let w = t.w;
    if (!BREAK_BEFORE.has(w)) return;
    if (w === "JOIN") {      // break before "LEFT [OUTER] JOIN", not between its words
      let j = k;
      while (j > 0 && JOIN_WORDS.has(toks[j - 1].w)) j--;
      cuts.add(toks[j].s);
      return;
    }
    if (w === "ORDER" && toks[k + 1]?.w !== "BY") return;
    if (w === "GROUP" && toks[k + 1]?.w !== "BY") return;
    cuts.add(t.s);
  });
  // WITH name AS ( body ), …  → each CTE on its own block, body indented
  let out = "";
  let pos = 0;
  const withTok = toks[0]?.w === "WITH";
  const pieces = [];
  if (withTok) {
    // find each "AS (" … ")" at depth 0 and lay out its body recursively
    let at = 0;
    for (;;) {
      const m = /\bAS\s*\(/ig;
      m.lastIndex = at;
      const hit = m.exec(stmt);
      if (!hit) break;
      const open = hit.index + hit[0].length - 1;
      const close = matchParen(stmt, open);
      if (close < 0) break;
      // only CTE bodies: the text before must be "WITH …" or "), name"
      const before = stmt.slice(at, hit.index);
      if (!/^\s*(WITH\s+(RECURSIVE\s+)?|,\s*)?[\w$]+\s*(\([^)]*\))?\s*$/i.test(before)) break;
      pieces.push([open + 1, close]);
      at = close + 1;
      if (!/^\s*,/.test(stmt.slice(at))) break;
    }
  }
  const inside = (p) => pieces.some(([a, b]) => p > a && p < b);
  const sorted = [...cuts].filter((c) => !inside(c)).sort((a, b) => a - b);
  // breaks after each CTE: before ", next AS (" and before the main SELECT
  const cteBreaks = pieces.map(([, close]) => close + 1);
  for (const [a, b] of pieces) {
    out += stmt.slice(pos, a) + "\n" + layout(stmt.slice(a, b).trim(), "").replace(/^/gm, indent + "  ") + "\n" + indent;
    pos = b;
  }
  let rest = stmt.slice(pos);
  const base = pos;
  const all = [...new Set([...sorted.filter((c) => c >= base), ...cteBreaks.filter((c) => c >= base)])].sort((a, b) => a - b);
  let lastCut = base;
  let body = "";
  for (const c of all) {
    let piece = stmt.slice(lastCut, c);
    body += piece.replace(/\s+$/, "") + "\n" + indent;
    lastCut = c;
    while (stmt[lastCut] === " ") lastCut++;
    if (stmt[lastCut] === ",") { body += ", "; lastCut++; while (stmt[lastCut] === " ") lastCut++; }
  }
  body += stmt.slice(lastCut);
  rest = body;
  return (out + rest).replace(/\n\s*\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}

/** chars → 1-based line range */
export function lineBand(sql, range) {
  if (!range) return null;
  const from = sql.slice(0, range[0]).split("\n").length;
  const to = sql.slice(0, Math.max(range[0], range[1] - 1)).split("\n").length;
  return { from, to };
}
