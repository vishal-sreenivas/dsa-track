// One entry point for every language: traceProgram(lang, code, entry, args) → raw trace events.
//   Python      → Pyodide + sys.settrace, in the browser
//   JavaScript  → instrumented, run in a Web Worker in the browser
//   Java/C++/C  → instrumented, compiled and run by the project's code runner
//                 (local javac / g++ / gcc when installed, otherwise Judge0 online)
import { instrument, firstSyntaxError, TraceError } from "./instrument.js";
import { buildProgram, readRun } from "./runtimes.js";
import { runJs } from "./jsRunner.js";
import { runTrace as runPython, whenReady as pythonReady } from "../tracer.js";

export const LANGS = [
  { id: "python", label: "Python", ext: "py", where: "browser" },
  { id: "javascript", label: "JavaScript", ext: "js", where: "browser" },
  { id: "java", label: "Java", ext: "java", where: "runner" },
  { id: "cpp", label: "C++", ext: "cpp", where: "runner" },
  { id: "c", label: "C", ext: "c", where: "runner" },
];
export const langById = Object.fromEntries(LANGS.map((l) => [l.id, l]));

export { pythonReady };

export async function runnerWhere() {
  const { runnerInfo } = await import("../../judge/runClient.js");
  return runnerInfo();
}

/** → { ok: true, events } | { ok: false, error, line?, input? } */
export async function traceProgram(lang, code, entry, args, spec = null) {
  try {
    if (lang === "python") return await runPython(code, entry, JSON.stringify(args), spec);

    if (lang === "javascript") {
      const bad = firstSyntaxError("javascript", code);
      if (bad) {
        let msg = "SyntaxError";
        try { new Function(code); } catch (e) { msg = String(e); }
        return { ok: false, error: msg, line: bad };
      }
      const { code: traced, fn } = instrument("javascript", code, entry);
      return await runJs(traced, fn.name, args);
    }

    const { code: traced, fn } = instrument(lang, code, entry);
    const program = buildProgram(lang, traced, fn, args);
    const { runProgram } = await import("../../judge/runClient.js");
    const res = await runProgram(lang, program, "");
    return readRun(res, code.split("\n").length);
  } catch (e) {
    if (e instanceof TraceError) return { ok: false, error: e.message, line: e.line, input: e.kind === "input" };
    return { ok: false, error: String(e?.message || e) };
  }
}
