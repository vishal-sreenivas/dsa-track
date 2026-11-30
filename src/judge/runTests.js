// Runs a solution against every test of a must-do problem and checks the answers.
// Shared by the Code workspace and the visualizer so both judge the same way.
import { buildSource, checkLine, encodeTests, fixErrorLines } from "./codegen.js";
import { runProgram } from "./runClient.js";

/**
 * → { error } | { status: "Compile Error", compile, via }
 *   | { status, tests: [{ ok, got, error?, missing?, test }], pass, stderr, ms, via, truncated }
 */
export async function runTests(p, lang, code) {
  const { source, offset } = buildSource(p, lang, code);
  let out;
  try { out = await runProgram(lang, source, encodeTests(p)); }
  catch (e) { return { error: e.message }; }
  if (out.stage === "setup") return { error: out.error };
  if (out.stage === "compile") return { status: "Compile Error", compile: fixErrorLines(out.compileError, lang, offset), via: out.via };

  const lines = (out.stdout || "").split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  const tests = p.tests.map((t, i) => ({ ...checkLine(p, t.out, lines[i]), test: t }));
  const pass = tests.filter((t) => t.ok).length;
  const stderr = fixErrorLines((out.stderr || "").trim(), lang, offset);
  let status = "Wrong Answer";
  if (pass === tests.length) status = "Accepted";
  else if (out.timedOut) status = "Time Limit Exceeded";
  else if (tests.some((t) => t.error || t.missing) || out.code) status = "Runtime Error";
  return { status, tests, pass, stderr, ms: out.ms, via: out.via, truncated: out.truncated };
}
