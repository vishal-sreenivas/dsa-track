// Turns raw trace events into UI steps.
//
// A raw "line" event is recorded *before* the line runs, so a step shows the line together with
// the state *after* it ran (the next event's snapshot). With several functions (helpers, recursion)
// the state is the composition of every live call frame, outermost first; a frame's locals
// disappear when it returns. `self.x` fields are flattened into the variables.
import { fmt, isRef, isSet, isMapObj, mapEntries, isScalar, same } from "./auto/values.js";

const ruleMatches = (rule, text, i, lines) =>
  rule.match instanceof RegExp ? rule.match.test(text) : rule.match(text, i, lines);
const ruleFor = (rules, i, lines) => rules.find((r) => ruleMatches(r, lines[i] ?? "", i, lines));
const asCaption = (c) => (c == null ? { text: "" } : typeof c === "string" ? { text: c } : c);

function flattenSelf(vars, heap) {
  const self = vars.self;
  if (!isRef(self)) return vars;
  const o = heap[self.$ref];
  if (!o) return vars;
  const out = {};
  for (const [k, v] of Object.entries(o)) if (k !== "$cls") out[`self.${k}`] = v;
  for (const [k, v] of Object.entries(vars)) if (k !== "self") out[k] = v;
  return out;
}

export function buildSteps(events, code, problem, result) {
  const lines = code.split("\n");
  const rules = problem.rules || [];
  const frames = new Map();       // frame id → latest locals (merged, so out-of-scope loop vars stay)
  let heap = {};
  let pendingPop = null;

  // state after applying events[k]
  const states = events.map((ev) => {
    if (pendingPop != null) { frames.delete(pendingPop); pendingPop = null; }
    const f = ev.f ?? 0;
    frames.set(f, { ...(frames.get(f) || {}), ...ev.vars });
    if (ev.heap) heap = { ...heap, ...ev.heap };
    if (ev.e === "return") pendingPop = f;
    let vars = {};
    for (const v of frames.values()) vars = { ...vars, ...v };
    // every object reference held by any live call (outermost first), so a recursion that
    // reaches a leaf (root = None) still shows the whole tree held by its callers
    const roots = [], seen = new Set();
    for (const fv of frames.values()) {
      for (const [k, v] of Object.entries(flattenSelf(fv, heap))) {
        const refs = isRef(v) ? [[k, v]] : Array.isArray(v) ? v.map((x, i) => [`${k}[${i}]`, x]).filter(([, x]) => isRef(x)) : [];
        for (const [name, r] of refs) if (!seen.has(r.$ref)) { seen.add(r.$ref); roots.push([name, r.$ref]); }
      }
    }
    return { vars: flattenSelf(vars, heap), heap, roots };
  });

  const steps = [];
  events.forEach((ev, i) => {
    if (ev.e !== "line") return;
    const next = events[i + 1];
    const after = states[i + 1] || states[i];
    const before = steps.length ? steps[steps.length - 1] : { vars: states[i].vars, heap: states[i].heap };
    const done = next?.e === "return" && i + 1 === events.length - 1;
    const idx = ev.line - 1;
    const rule = ruleFor(rules, idx, lines);

    // lines matched by rules sharing a `group` light up together (e.g. lines 6–7)
    let from = idx, to = idx;
    if (rule?.group) {
      while (from > 0 && ruleFor(rules, from - 1, lines)?.group === rule.group) from--;
      while (to < lines.length - 1 && ruleFor(rules, to + 1, lines)?.group === rule.group) to++;
    }

    const ret = done ? (result !== undefined ? result : next.ret) : undefined;
    let caption;
    try {
      if (done) caption = problem.done ? problem.done(after.vars, ret) : { text: `done · returns ${fmt(ret, after.heap)}`, tone: "good" };
      else if (rule) caption = typeof rule.text === "function" ? rule.text(after.vars) : rule.text;
      else caption = autoCaption(before, after, lines[idx] ?? "", ev, next);
    } catch {
      caption = `line ${ev.line}`;
    }
    steps.push({
      line: ev.line, text: lines[idx] ?? "", band: { from: from + 1, to: to + 1 },
      vars: after.vars, heap: after.heap, roots: after.roots, prev: before.vars, fn: ev.fn, depth: ev.d, op: ev.op,
      done, ret, caption: asCaption(caption),
    });
  });
  return steps;
}

// ---------------------------------------------------------------- automatic captions
const short = (s, n = 56) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

function describeChange(k, a, b, heap) {
  if (a === undefined) return isScalar(b) || isRef(b) ? `${k} = ${fmt(b, heap, 1)}` : null;
  if (same(a, b)) return null;
  if ((isScalar(a) || isRef(a)) && (isScalar(b) || isRef(b))) return `${k}: ${fmt(a, heap, 1)} → ${fmt(b, heap, 1)}`;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (b.length === a.length + 1 && same(a, b.slice(0, a.length))) return `${k}.push(${fmt(b[b.length - 1], heap, 1)})`;
    if (b.length === a.length - 1 && same(b, a.slice(0, b.length))) return `${k}.pop() → ${fmt(a[a.length - 1], heap, 1)}`;
    if (b.length === a.length - 1 && same(b, a.slice(1))) return `${k}.popleft() → ${fmt(a[0], heap, 1)}`;
    if (b.length === a.length) {
      const d = b.findIndex((x, i) => !same(x, a[i]));
      if (d >= 0 && b.every((x, i) => i === d || same(x, a[i]))) return `${k}[${d}] = ${fmt(b[d], heap, 1)}`;
    }
    return `${k} = ${fmt(b, heap)}`;
  }
  if (isSet(a) && isSet(b)) {
    const A = new Set(a.$set.map((x) => JSON.stringify(x))), B = new Set(b.$set.map((x) => JSON.stringify(x)));
    const add = b.$set.filter((x) => !A.has(JSON.stringify(x))), rem = a.$set.filter((x) => !B.has(JSON.stringify(x)));
    return [add.length && `${k}.add(${add.map((x) => fmt(x, heap, 1)).join(", ")})`, rem.length && `${k}.remove(${rem.map((x) => fmt(x, heap, 1)).join(", ")})`].filter(Boolean).join(", ");
  }
  if (isMapObj(a) && isMapObj(b)) {
    const A = new Map(mapEntries(a).map(([x, y]) => [JSON.stringify(x), y]));
    const B = new Map(mapEntries(b).map(([x, y]) => [JSON.stringify(x), y]));
    const out = [];
    for (const [kk, y] of mapEntries(b)) if (!A.has(JSON.stringify(kk)) || !same(A.get(JSON.stringify(kk)), y)) out.push(`${k}[${fmt(kk, heap, 1)}] = ${fmt(y, heap, 1)}`);
    for (const [kk] of mapEntries(a)) if (!B.has(JSON.stringify(kk))) out.push(`del ${k}[${fmt(kk, heap, 1)}]`);
    return out.slice(0, 2).join(", ") || null;
  }
  return `${k} = ${fmt(b, heap)}`;
}

function autoCaption(before, after, text, ev, next) {
  const t = text.trim().replace(/[{;]\s*$/, "").trim();
  if (next && next.e === "line" && next.f != null && next.f !== ev.f && (next.d ?? 0) > (ev.d ?? 0)) {
    return `call ${next.fn}()`;
  }
  const changes = [];
  for (const k of Object.keys(after.vars)) {
    const c = describeChange(k, before.vars[k], after.vars[k], after.heap);
    if (c) changes.push(c);
  }
  if (changes.length) return short(changes.slice(0, 2).join(" · "), 70);
  if (next?.e === "return" && next.f === ev.f) return short(`${ev.fn}() returns ${fmt(next.ret, after.heap)}`);
  if (/^(if|elif|else if|while)\b/.test(t)) return short(`check ${t.replace(/^(if|elif|else if|while)\s*/, "").replace(/:$/, "")}`);
  if (/^for\b/.test(t)) return "next loop iteration";
  return short(t);
}
