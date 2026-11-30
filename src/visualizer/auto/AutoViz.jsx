// Automatic visualization: draws whatever the traced variables hold, in the same style as the
// hand-made views. It is a pure function of the step (variables + object heap + the code text).
import React, { useMemo } from "react";
import { CharTrack, Headline } from "../parts.jsx";
import { fmt, isRef, isSet, isMapObj, mapEntries, isScalar, isInt, nodeLabel, same } from "./values.js";
import { TreeView, GraphView } from "./Graphs.jsx";

const COLORS = ["blue", "orange", "lav", "yellow", "good"];
const NAME_COLOR = { l: "blue", left: "blue", lo: "blue", i: "blue", slow: "blue", start: "blue", r0: "blue", prev: "blue", p: "blue",
  r: "orange", right: "orange", hi: "orange", j: "orange", fast: "orange", end: "orange", c0: "orange", cur: "orange", node: "orange", q: "orange",
  mid: "yellow", k: "yellow", nxt: "lav", top: "lav", tail: "lav", head: "good", root: "good", dummy: "lav" };
const colorOf = (name, n) => NAME_COLOR[name.replace(/^self\./, "")] || COLORS[n % COLORS.length];
const WINDOWS = [["l", "r"], ["left", "right"], ["lo", "hi"], ["start", "end"]];
const POINTER_NAMES = ["i", "j", "k", "l", "r", "lo", "hi", "mid", "left", "right", "start", "end", "p", "q", "a", "b"];
const ANSWER = /^(res|result|ans|answer|best|count|total|water|area|longest|removed|minutes|taken|steps|reach|found|tank|max\w*|min\w*)$/i;

/** From the source: which variables index which arrays (nums[i], dp[i - 1][j], s.charAt(r), …). */
function indexUses(code) {
  const one = new Map(), two = [];
  const add = (a, x) => { if (!one.has(a)) one.set(a, new Set()); one.get(a).add(x); };
  for (const m of code.matchAll(/([A-Za-z_][\w.]*)\s*\[\s*([A-Za-z_]\w*)\b[^\]\n]*\]\s*\[\s*([A-Za-z_]\w*)\b/g)) two.push([m[1], m[2], m[3]]);
  for (const m of code.matchAll(/([A-Za-z_][\w.]*)\s*\[\s*([A-Za-z_]\w*)\b(?!\s*[(.])/g)) add(m[1], m[2]);
  for (const m of code.matchAll(/([A-Za-z_]\w*)\.charAt\(\s*([A-Za-z_]\w*)/g)) add(m[1], m[2]);
  return { one, two };
}

const is2D = (v) => Array.isArray(v) && v.length > 0 && v.length <= 30 && v.every((row) => (Array.isArray(row) || typeof row === "string") && row.length <= 30 && [...row].every(isScalar));
const isRect = (v) => is2D(v) && v.every((row) => row.length === v[0].length) && v[0].length > 1;
const is1D = (v) => typeof v === "string" || (Array.isArray(v) && v.every((x) => isScalar(x)));
const pairList = (v) => { const xs = isSet(v) ? v.$set : Array.isArray(v) ? v : null; return xs && xs.length && xs.every((p) => Array.isArray(p) && p.length === 2 && isInt(p[0]) && isInt(p[1])) ? xs : null; };
// loop bounds / sizes: never "the current cell"
const CONSTANT_NAMES = /^(m|n|rows|cols|R|C|h|w|len|size|amount|target|k)$/;

export default function AutoViz({ vars, heap, step, code, done, ret, params = [] }) {
  const uses = useMemo(() => indexUses(code || ""), [code]);
  const prev = step.prev || {};
  const names = Object.keys(vars).filter((k) => vars[k] !== undefined && k !== "_");
  const paramNames = params.map((p) => p[0]);
  const order = [...paramNames.filter((n) => names.includes(n)), ...names.filter((n) => !paramNames.includes(n))];

  // ---- classify --------------------------------------------------------
  const rows = [], grids = [], maps = [], lists = [], nodeVars = [], scalars = [];
  for (const k of order) {
    const v = vars[k];
    if (isRef(v)) nodeVars.push(k);
    else if (isScalar(v)) scalars.push(k);
    else if (isRect(v) && !(Array.isArray(v[0]) && v[0].length > 4 && v.length <= 4 && /^(res|result|ans|out|groups|intervals)$/.test(k))) grids.push(k);
    else if (is1D(v)) rows.push(k);
    else if (isSet(v) || isMapObj(v)) maps.push(k);
    else if (Array.isArray(v)) lists.push(k);
  }
  const nodeArrays = lists.filter((k) => vars[k].some(isRef));

  // ---- headline ---------------------------------------------------------
  let head = null;
  if (done) head = <Headline label="return" value={fmt(ret, heap)} tone="good" />;
  else {
    const ans = scalars.find((k) => ANSWER.test(k.replace(/^self\./, "")));
    if (ans) head = <Headline label={ans} value={fmt(vars[ans], heap)} />;
  }

  // ---- pointer helpers ---------------------------------------------------
  const pointersFor = (arrName, len) => {
    const cands = new Set(uses.one.get(arrName) || []);
    if (!cands.size && paramNames.includes(arrName)) POINTER_NAMES.forEach((n) => cands.add(n));
    const ps = [];
    [...cands].forEach((n) => { const v = vars[n]; if (isInt(v) && v >= 0 && v <= len && scalars.includes(n)) ps.push(n); });
    return ps.map((n, idx) => ({ i: Math.min(vars[n], Math.max(0, len - 1)), label: n, color: colorOf(n, idx), real: vars[n] }));
  };

  const sections = [];

  // ---- linked structures -------------------------------------------------
  const rootRefs = step.roots || [
    ...nodeVars.map((k) => [k, vars[k].$ref]),
    ...nodeArrays.flatMap((k) => vars[k].map((x, i) => [`${k}[${i}]`, x]).filter(([, x]) => isRef(x)).map(([n, x]) => [n, x.$ref])),
  ];
  const structs = structures(rootRefs, vars, heap);
  for (const s of structs) {
    if (s.type === "list") sections.push(<ListChain key={"l" + s.key} chain={s} vars={vars} heap={heap} />);
    else if (s.type === "tree") sections.push(<TreeView key={"t" + s.key} tree={s} vars={vars} heap={heap} colorOf={colorOf} />);
    else if (s.type === "graph") sections.push(<GraphView key={"g" + s.key} graph={s} vars={vars} heap={heap} colorOf={colorOf} />);
  }

  // ---- 1D arrays & strings ----------------------------------------------
  rows.slice(0, 4).forEach((k) => {
    const v = vars[k];
    const items = typeof v === "string" ? [...v] : v;
    if (!items.length) {
      sections.push(<Section key={"r" + k} name={k} note="empty"><div className="av-emptyrow mono">{typeof v === "string" ? '""' : "[ ]"}</div></Section>);
      return;
    }
    const shown = items.slice(0, 40);
    const ps = pointersFor(k, items.length);
    const was = prev[k];
    const wasItems = typeof was === "string" ? [...was] : Array.isArray(was) ? was : null;
    const win = WINDOWS.find(([a, b]) => ps.some((p) => p.label === a) && ps.some((p) => p.label === b));
    const frame = win && vars[win[0]] <= vars[win[1]] && vars[win[1]] < items.length ? { from: vars[win[0]], to: vars[win[1]], tone: done ? "good" : "" } : null;
    const cells = shown.map((x, i) => {
      const at = ps.find((p) => p.i === i && p.real < items.length);
      let cls = frame && i >= frame.from && i <= frame.to ? "in" + (done ? " good" : "") : at ? "in-range" : "";
      if (at) cls += " hl-" + at.color;
      if (wasItems && wasItems.length === items.length && !same(wasItems[i], x)) cls += " chg";
      return { text: typeof x === "string" ? x : fmt(x, heap, 1), cls };
    });
    sections.push(
      <Section key={"r" + k} name={k} note={items.length > 40 ? `first 40 of ${items.length}` : `${items.length}`}>
        <CharTrack cells={cells} frame={frame} pointers={ps.filter((p) => p.i < shown.length || items.length === 0).map((p) => ({ ...p, arrow: false }))} />
      </Section>,
    );
  });

  // ---- grids --------------------------------------------------------------
  grids.slice(0, 2).forEach((k) => sections.push(<Grid key={"g" + k} name={k} v={vars[k]} was={prev[k]} vars={vars} uses={uses} />));

  // ---- other lists (results, queues of pairs, lists of lists) -------------
  const otherLists = lists.filter((k) => !nodeArrays.includes(k));
  // ---- maps & sets --------------------------------------------------------
  const chips = [...maps, ...otherLists];
  if (chips.length) {
    sections.push(
      <div key="maps" className="av-maps">
        {chips.slice(0, 6).map((k) => <MapBox key={k} name={k} v={vars[k]} was={prev[k]} heap={heap} />)}
      </div>,
    );
  }

  // ---- scalars ------------------------------------------------------------
  const plainScalars = scalars.filter((k) => !(head && !done && head.props.label === k));
  return (
    <div className="av">
      {head}
      {step.op && <div className="av-op mono">{step.op}</div>}
      {sections.length ? sections : !plainScalars.length && <p className="av-none">no data structures yet</p>}
      {(plainScalars.length > 0 || step.depth > 1) && (
        <div className="av-scalars mono">
          {step.depth > 1 && <span className="av-call">in {step.fn}() · depth {step.depth}</span>}
          {plainScalars.slice(0, 12).map((k) => (
            <span key={k} className={"av-chip" + (!same(prev[k], vars[k]) ? " chg" : "")}><b>{k}</b> {fmt(vars[k], heap)}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function Section({ name, note, children }) {
  return (
    <div className="av-sec">
      <div className="av-name mono">{name}{note ? <i> · {note}</i> : null}</div>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- grid
function Grid({ name, v, was, vars, uses }) {
  const rowsN = v.length, colsN = Math.max(...v.map((r) => r.length));
  const cells = v.map((r) => [...r]);
  const marks = new Map();   // "r,c" → color class
  // dp[i][j] / grid[r][c]: the cell being read or written
  const pairs = [...new Map(uses.two.filter(([a, r, c]) => a === name && !CONSTANT_NAMES.test(r) && !CONSTANT_NAMES.test(c)).map(([, r, c]) => [r + "," + c, [r, c]])).values()];
  pairs.forEach(([a, b], n) => {
    const r = vars[a], c = vars[b];
    if (isInt(r) && isInt(c) && r >= 0 && c >= 0 && r < rowsN && c < colsN && !marks.has(`${r},${c}`)) marks.set(`${r},${c}`, n === 0 ? "hl-orange" : "hl-blue");
  });
  // sets / queues of (r, c) pairs inside the grid: seen, pac, atl, queue …
  const overlays = [];
  Object.entries(vars).forEach(([k, x]) => {
    if (k === name) return;
    const ps = pairList(x);
    if (ps && ps.every((p) => p[0] < rowsN && p[1] < colsN && p[0] >= 0 && p[1] >= 0)) overlays.push([k, ps]);
  });
  const ov = overlays.slice(0, 3);
  // small set of distinct symbols (e.g. "1"/"0", 0/1/2) → colour by value
  const distinct = [...new Set(cells.flat().map(String))];
  const palette = distinct.length <= 4 && cells.flat().length > 4 ? Object.fromEntries(distinct.sort().map((x, i) => [x, `sym${i}`])) : null;
  const wasCells = is2D(was) ? was.map((r) => [...r]) : null;
  const size = Math.max(18, Math.min(44, Math.floor(420 / Math.max(colsN, rowsN))));
  return (
    <Section name={name} note={`${rowsN}×${colsN}`}>
      <div className="av-grid mono" style={{ gridTemplateColumns: `repeat(${colsN}, ${size}px)`, fontSize: Math.max(10, size * 0.38) }}>
        {cells.flatMap((r, ri) => Array.from({ length: colsN }, (_, ci) => {
          const x = r[ci];
          const key = `${ri},${ci}`;
          let cls = "av-cell";
          if (palette && x !== undefined) cls += " " + palette[String(x)];
          if (marks.has(key)) cls += " " + marks.get(key);
          if (wasCells && wasCells[ri] && !same(wasCells[ri][ci], x)) cls += " chg";
          const dots = ov.filter(([, ps]) => ps.some((p) => p[0] === ri && p[1] === ci)).map(([, ], n) => n);
          return (
            <div key={key} className={cls} style={{ width: size, height: size }}>
              {x === undefined ? "" : typeof x === "boolean" ? (x ? "T" : "F") : String(x)}
              {dots.length > 0 && <span className="av-dots">{dots.map((n) => <i key={n} className={"d" + n} />)}</span>}
            </div>
          );
        }))}
      </div>
      {ov.length > 0 && (
        <div className="av-legend mono">{ov.map(([k], n) => <span key={k}><i className={"d" + n} />{k}</span>)}</div>
      )}
    </Section>
  );
}

// ---------------------------------------------------------------- maps, sets, lists
function MapBox({ name, v, was, heap }) {
  let items, kind;
  if (isSet(v)) { kind = "set"; items = v.$set.map((x) => ({ k: fmt(x, heap, 1), new: isSet(was) && !was.$set.some((y) => same(x, y)) })); }
  else if (isMapObj(v)) {
    kind = "map";
    const before = isMapObj(was) ? new Map(mapEntries(was).map(([a, b]) => [JSON.stringify(a), b])) : null;
    items = mapEntries(v).map(([a, b]) => ({ k: fmt(a, heap, 1), v: fmt(b, heap, 1), new: before && (!before.has(JSON.stringify(a)) || !same(before.get(JSON.stringify(a)), b)) }));
  } else {
    kind = "list";
    items = v.map((x, i) => ({ k: fmt(x, heap, 1), new: Array.isArray(was) && (i >= was.length || !same(was[i], x)) }));
  }
  const shown = items.slice(0, 24);
  return (
    <div className="av-map">
      <div className="av-name mono">{name}<i> · {kind} · {items.length}</i></div>
      <div className="av-map-items mono">
        {shown.length === 0 && <span className="av-empty">empty</span>}
        {shown.map((it, i) => (
          <span key={i} className={"av-kv" + (it.new ? " chg" : "")}>{it.k}{it.v !== undefined && <><em>→</em>{it.v}</>}</span>
        ))}
        {items.length > shown.length && <span className="av-empty">+{items.length - shown.length}</span>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- linked lists
function ListChain({ chain, vars, heap }) {
  const ids = chain.ids;
  const ptrs = [];
  Object.entries(vars).forEach(([k, v]) => {
    if (isRef(v)) { const i = ids.indexOf(v.$ref); if (i >= 0) ptrs.push({ i, label: k.replace(/^self\./, ""), color: colorOf(k, ptrs.length) }); }
  });
  const cells = ids.map((id) => ({ text: nodeLabel({ $ref: id }, heap).replace(/^\(|\)$/g, ""), cls: ptrs.some((p) => ids[p.i] === id) ? "in-range" : "" }));
  const tail = chain.joins != null ? `↪${nodeLabel({ $ref: chain.joins }, heap).replace(/^\(|\)$/g, "")}` : chain.cycleTo != null ? "↺" : "∅";
  const note = chain.joins != null ? `joins the list above at ${nodeLabel({ $ref: chain.joins }, heap)}`
    : chain.cycleTo != null ? `cycle → node ${chain.cycleTo + 1}` : `${ids.length} node${ids.length === 1 ? "" : "s"}`;
  return (
    <Section name={chain.name} note={note}>
      <CharTrack cells={[...cells, { text: tail, cls: "skip" }]} links pointers={ptrs.map((p) => ({ ...p, arrow: true }))} gap={20} />
    </Section>
  );
}

// ---------------------------------------------------------------- find structures in the heap
function structures(rootRefs, vars, heap) {
  const out = [];
  const taken = new Set();
  const obj = (id) => heap[id];
  const fieldsOf = (o) => Object.keys(o || {}).filter((f) => f !== "$cls");
  const varAt = (id) => Object.entries(vars).find(([, v]) => isRef(v) && v.$ref === id)?.[0];

  // linked lists: walk every chain, draw the longest first, cut later ones where they join a drawn chain
  const chains = [];
  for (const [name, id] of rootRefs) {
    const o = obj(id);
    if (!o || !("next" in o)) continue;
    const ids = [];
    let cur = id, cycleTo = null;
    while (cur != null && ids.length < 30) {
      if (ids.includes(cur)) { cycleTo = ids.indexOf(cur); break; }
      ids.push(cur);
      const n = obj(cur)?.next;
      cur = isRef(n) ? n.$ref : null;
    }
    chains.push({ name, ids, cycleTo });
  }
  chains.sort((a, b) => b.ids.length - a.ids.length);
  for (const c of chains) {
    if (taken.has(c.ids[0]) || out.length >= 3) continue;
    const cut = c.ids.findIndex((x) => taken.has(x));
    const ids = cut >= 0 ? c.ids.slice(0, cut) : c.ids;
    ids.forEach((x) => taken.add(x));
    out.push({ type: "list", key: c.ids[0], name: varAt(c.ids[0]) || c.name, ids, cycleTo: cut >= 0 ? null : c.cycleTo,
      joins: cut >= 0 ? c.ids[cut] : null });
  }

  // which nodes are a tree child of another node (only real tree links: left / right / children)
  const TREE_LINKS = ["left", "right", "children"];
  const linksTo = (p, id) => TREE_LINKS.some((f) => {
    const v = p?.[f];
    return (isRef(v) && v.$ref === id) || (isMapObj(v) && mapEntries(v).some(([, x]) => isRef(x) && x.$ref === id))
      || (Array.isArray(v) && v.some((x) => isRef(x) && x.$ref === id));
  });
  const childOf = new Set();
  Object.values(heap).forEach((o) => TREE_LINKS.forEach((f) => {
    const v = o?.[f];
    if (isRef(v)) childOf.add(v.$ref);
    if (isMapObj(v)) mapEntries(v).forEach(([, x]) => { if (isRef(x)) childOf.add(x.$ref); });
    if (Array.isArray(v)) v.forEach((x) => { if (isRef(x)) childOf.add(x.$ref); });
  }));

  for (const [name, id] of rootRefs) {
    const o = obj(id);
    if (!o || taken.has(id) || "next" in o) continue;
    if ("left" in o || "right" in o || isMapObj(o.children) || Array.isArray(o.children)) {
      // climb to the top of the tree this node belongs to
      let top = id;
      for (let guard = 0; guard < 200 && childOf.has(top); guard++) {
        const parent = Object.entries(heap).find(([, p]) => linksTo(p, top));
        if (!parent) break;
        top = +parent[0];
      }
      if (taken.has(top)) continue;
      const tree = treeFrom(top, heap);
      tree.nodes.forEach((n) => taken.add(n.id));
      const isTrie = !("left" in (obj(top) || {})) && !("right" in (obj(top) || {}));
      out.push({ type: "tree", key: top, name: varAt(top) || (top === id ? name : isTrie ? "trie" : "tree"), ...tree });
    } else if (Array.isArray(o.neighbors)) {
      const g = graphFrom(id, heap);
      g.nodes.forEach((n) => taken.add(n));
      out.push({ type: "graph", key: id, name, ...g });
    }
    if (out.length >= 3) break;
  }
  return out;
}

function treeFrom(rootId, heap) {
  const nodes = [], edges = [];
  let x = 0;
  const walk = (id, depth, label) => {
    const o = heap[id];
    if (!o || nodes.length > 63 || depth > 12) return null;
    const me = { id, depth, label, x: 0, o };
    const kids = [];
    if ("left" in o || "right" in o) {
      kids.push(["L", o.left], ["R", o.right]);
    } else if (isMapObj(o.children)) {
      mapEntries(o.children).sort((a, b) => String(a[0]).localeCompare(String(b[0]))).forEach(([k, v]) => kids.push([String(k), v]));
    } else if (Array.isArray(o.children)) {
      o.children.forEach((v, i) => { if (isRef(v)) kids.push([String.fromCharCode(97 + i), v]); });
    }
    const binary = "left" in o || "right" in o;
    const [lk, rk] = binary ? [kids[0], kids[1]] : [null, null];
    if (binary) {
      if (isRef(lk[1])) { const c = walk(lk[1].$ref, depth + 1, null); if (c) edges.push([id, c.id, null]); }
      me.x = x++;
      nodes.push(me);
      if (isRef(rk[1])) { const c = walk(rk[1].$ref, depth + 1, null); if (c) edges.push([id, c.id, null]); }
    } else {
      const childNodes = [];
      kids.forEach(([k, v]) => { if (isRef(v)) { const c = walk(v.$ref, depth + 1, k); if (c) { edges.push([id, c.id, k]); childNodes.push(c); } } });
      me.x = childNodes.length ? (childNodes[0].x + childNodes[childNodes.length - 1].x) / 2 : x++;
      nodes.push(me);
    }
    return me;
  };
  walk(rootId, 0, null);
  return { nodes, edges, binary: !!heap[rootId] && ("left" in heap[rootId] || "right" in heap[rootId]) };
}

function graphFrom(startId, heap) {
  const nodes = [], edges = [];
  const seen = new Set([startId]);
  const q = [startId];
  while (q.length && nodes.length < 30) {
    const id = q.shift();
    nodes.push(id);
    (heap[id]?.neighbors || []).forEach((v) => {
      if (!isRef(v)) return;
      edges.push([id, v.$ref]);
      if (!seen.has(v.$ref)) { seen.add(v.$ref); q.push(v.$ref); }
    });
  }
  return { nodes, edges };
}
