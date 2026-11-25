// Self-test of the judge against the running dev server (http://localhost:5173).
//   node scripts/selftest.mjs ref                 python harness + each problem's reference solution  (must all pass)
//   node scripts/selftest.mjs stub java|c|python  compile + run the EMPTY starter code (must compile, wrong answers expected)
//   optional: --lc 146,1   only these problems
import fs from "node:fs";
import { buildSource, checkLine, encodeTests, starterCode } from "../src/judge/codegen.js";

const [mode, lang0] = process.argv.slice(2);
const only = (process.argv.find((a) => a.startsWith("--lc=")) || "").slice(5).split(",").filter(Boolean);   // lc numbers, or warm-up ids with --warm
const BASE = process.env.BASE || "http://localhost:5173";
const WARM = process.argv.includes("--warm");   // test the warm-up set instead of the must-do problems
const problems = JSON.parse(fs.readFileSync(new URL(WARM ? "../src/warmupProblems.json" : "../src/problems.json", import.meta.url), "utf8"));
const REFS = JSON.parse(fs.readFileSync(new URL(WARM ? "./refs_warmups.json" : "./refs_problems.json", import.meta.url), "utf8"));
const nameOf = (p) => (WARM ? "WARM-UP " + p.id : "LC " + p.lc);

async function run(language, source, stdin) {
  const r = await fetch(BASE + "/api/run", { method: "POST", headers: { "Content-Type": "application/json", "x-dsa-run": "1" }, body: JSON.stringify({ language, source, stdin, remote: !!process.env.REMOTE }) });
  return r.json();
}

const { SOL } = await import("./selftest_solutions.mjs");
let bad = 0;
for (const p of problems) {
  if (only.length && !only.includes(String(p.lc ?? p.id))) continue;
  if (mode === "sol" && WARM) continue;
  if (mode === "sol" && !SOL[lang0]?.[p.lc]) continue;
  const lang = mode === "ref" ? "python" : lang0;
  const code = mode === "ref" ? REFS[String(p.lc ?? p.id)] : mode === "sol" ? SOL[lang0][p.lc] : starterCode(p, lang);
  const { source } = buildSource(p, lang, code);
  let out;
  try { out = await run(lang, source, encodeTests(p)); } catch (e) { console.log(`${nameOf(p)} ${p.title}: runner error ${e.message}`); bad++; continue; }
  if (out.stage === "setup") { console.log(`${nameOf(p)}: SETUP ${out.error}`); bad++; continue; }
  if (out.stage === "compile") { console.log(`${nameOf(p)} ${p.title}: COMPILE ERROR\n${out.compileError.slice(0, 600)}`); bad++; continue; }
  const lines = (out.stdout || "").split(/\r?\n/).filter((l, i, a) => !(i === a.length - 1 && l === ""));
  const res = p.tests.map((t, i) => checkLine(p, t.out, lines[i]));
  const pass = res.filter((r) => r.ok).length;
  if (mode === "ref" || mode === "sol") {
    if (pass !== p.tests.length) {
      bad++;
      const i = res.findIndex((r) => !r.ok);
      console.log(`${nameOf(p)} ${p.title}: ${pass}/${p.tests.length}  first failure test ${i}: got ${JSON.stringify(lines[i])?.slice(0, 160)} expected ${JSON.stringify(p.tests[i].out).slice(0, 160)}${out.stderr ? "\n   stderr: " + out.stderr.slice(0, 300) : ""}`);
    } else console.log(`ok   ${nameOf(p)} ${p.title} (${p.tests.length}/${p.tests.length}, ${out.ms}ms)`);
  } else {
    const errs = res.filter((r) => r.error).length;
    const noOut = res.filter((r) => r.missing).length;
    if (errs || noOut || out.stderr) { bad++; console.log(`${nameOf(p)} ${p.title}: stub ran with errors=${errs} missing=${noOut} ${out.stderr ? "stderr: " + out.stderr.slice(0, 300) : ""} first=${lines[0]}`); }
    else console.log(`ok   ${nameOf(p)} ${p.title} (compiled + ran, ${pass}/${p.tests.length} accidentally right)`);
  }
}
console.log(bad ? `\n${bad} problem(s) with issues` : "\nall good");
process.exit(bad ? 1 : 0);
