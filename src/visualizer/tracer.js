// Runs user Python in a Pyodide Web Worker and returns the execution trace.
// The worker is built from a Blob so it needs no bundler config, and it can be
// killed and restarted if user code hangs.
import tracerPy from "./tracer.py?raw";

const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
const TIMEOUT_MS = 15000;

const WORKER_SRC = `
importScripts(${JSON.stringify(PYODIDE + "pyodide.js")});
let py;
const ready = loadPyodide({ indexURL: ${JSON.stringify(PYODIDE)} })
  .then((p) => { py = p; py.runPython(${JSON.stringify(tracerPy)}); postMessage({ type: "ready" }); })
  .catch((e) => postMessage({ type: "fatal", error: String(e && e.message || e) }));
onmessage = async (e) => {
  await ready;
  const { id, code, entry, args, spec } = e.data;
  let result;
  try { result = JSON.parse(py.globals.get("viz_trace")(code, entry, args, spec || "null")); }
  catch (err) { result = { ok: false, error: String(err && err.message || err) }; }
  postMessage({ type: "result", id, result });
};
`;

let worker = null;
let readyP = null;
let seq = 0;
const pending = new Map();

function boot() {
  const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" }));
  worker = new Worker(url);
  readyP = new Promise((resolve, reject) => {
    worker.onmessage = ({ data: m }) => {
      if (m.type === "ready") resolve();
      else if (m.type === "fatal") reject(new Error(m.error));
      else if (m.type === "result") {
        const p = pending.get(m.id);
        if (p) { pending.delete(m.id); p(m.result); }
      }
    };
    worker.onerror = (e) => reject(new Error(e.message || "Python worker failed to start"));
  });
  readyP.catch(() => { worker?.terminate(); worker = null; });
}

/** Resolves once Pyodide is loaded (starts loading on first call). */
export function whenReady() {
  if (!worker) boot();
  return readyP;
}

/** → { ok: true, events } | { ok: false, error, line?, input? } */
export async function runTrace(code, entry, args, spec = null) {
  await whenReady();
  return new Promise((resolve) => {
    const id = ++seq;
    const timer = setTimeout(() => {
      // Hung (e.g. a long builtin call): kill the worker, it reboots on the next run.
      worker?.terminate();
      worker = null;
      for (const p of pending.values()) p({ ok: false, error: "Cancelled" });
      pending.clear();
      resolve({ ok: false, error: `Timed out after ${TIMEOUT_MS / 1000}s. Is there an infinite loop?` });
    }, TIMEOUT_MS);
    pending.set(id, (r) => { clearTimeout(timer); resolve(r); });
    worker.postMessage({ id, code, entry, args, spec: JSON.stringify(spec) });
  });
}

/** Python string literal for a JS string (JSON escapes are valid Python). */
export const pyStr = (s) => JSON.stringify(s);
