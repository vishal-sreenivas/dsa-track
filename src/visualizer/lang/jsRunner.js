// Runs instrumented JavaScript in a throwaway Web Worker (so infinite loops can be killed).
import { MAX_EVENTS } from "./runtimes.js";

const WORKER_SRC = `
const MAX = ${MAX_EVENTS};
let events = [];
class Stop extends Error {}
function ser(v, d) {
  if (v === undefined) return null;
  if (v === null || typeof v === "boolean" || typeof v === "string") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : String(v);
  if (typeof v === "bigint") return v.toString();
  if (typeof v === "function") return "function";
  if (d > 3) return String(v);
  if (Array.isArray(v) || ArrayBuffer.isView(v)) return Array.from(v).slice(0, 300).map((x) => ser(x, d + 1));
  if (v instanceof Set) { const a = [...v].slice(0, 300); try { a.sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)); } catch {} return a.map((x) => ser(x, d + 1)); }
  if (v instanceof Map) { const o = {}; for (const [k, x] of [...v].slice(0, 300)) o[String(k)] = ser(x, d + 1); return o; }
  const o = {}; for (const k of Object.keys(v).slice(0, 300)) o[k] = ser(v[k], d + 1); return o;
}
const snap = (vars) => { const o = {}; for (const k in vars) o[k] = ser(vars[k], 0); return o; };
self.__t = (line, vars) => { if (events.length >= MAX) throw new Stop(); events.push({ e: "line", line, vars: snap(vars) }); return true; };
self.__r = (line, ret, vars) => { events.push({ e: "return", line, vars: snap(vars), ret: ser(ret, 0) }); };
onmessage = (e) => {
  const { code, entry, args } = e.data;
  events = [];
  let fn;
  try { fn = new Function(code + "\\n;return " + entry + ";")(); }
  catch (err) { postMessage({ ok: false, error: String(err) }); return; }
  try { fn(...args); postMessage({ ok: true, events }); }
  catch (err) {
    const line = events.length ? events[events.length - 1].line : null;
    if (err instanceof Stop) postMessage({ ok: false, error: "Stopped after " + MAX + " steps. Is there an infinite loop?", line });
    else postMessage({ ok: false, error: err && err.name ? err.name + ": " + err.message : String(err), line });
  }
};`;

const URL_ = URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" }));

export function runJs(code, entry, args, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const w = new Worker(URL_);
    const done = (r) => { clearTimeout(timer); w.terminate(); resolve(r); };
    const timer = setTimeout(() => done({ ok: false, error: `Timed out after ${timeoutMs / 1000}s. Is there an infinite loop?` }), timeoutMs);
    w.onmessage = (e) => done(e.data);
    w.onerror = (e) => { e.preventDefault(); done({ ok: false, error: e.message || "JavaScript error" }); };
    w.postMessage({ code, entry, args });
  });
}
