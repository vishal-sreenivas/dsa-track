// Runs a program for the judge.
//  1. If this page is served by `npm run dev` / `npm run preview`, ask the local runner (/api/run). It uses Python,
//     Java or a C compiler installed on this computer, and falls back to Judge0 for whatever is missing.
//  2. If there is no local runner (e.g. the app is hosted as a plain website), call Judge0 straight from the browser.
// Either way it works on any machine, with nothing to install.
import { runOnJudge0 } from "./judge0.js";

const HEAD = { "Content-Type": "application/json", "x-dsa-run": "1" };
const ALL_REMOTE = { python: "remote", java: "remote", c: "remote", cpp: "remote" };
let hasServer = null;          // null = not tried yet, true/false afterwards

const isJson = (r) => (r.headers.get("content-type") || "").includes("json");

export async function runProgram(language, source, stdin, { remote = false } = {}) {
  if (hasServer !== false) {
    let r = null;
    try {
      r = await fetch("/api/run", { method: "POST", headers: HEAD, body: JSON.stringify({ language, source, stdin, remote }) });
    } catch { hasServer = false; }
    if (r) {
      if (isJson(r) && r.status !== 404) {
        hasServer = true;
        if (r.status === 403) throw new Error("The runner refused the request.");
        if (!r.ok) throw new Error("Runner error " + r.status);
        return r.json();
      }
      hasServer = false;
    }
  }
  return runOnJudge0(language, source, stdin);
}

/** { python, java, c }: each "local" or "remote" (where that language will run). */
export async function runnerInfo() {
  try {
    const r = await fetch("/api/run", { headers: { "x-dsa-run": "1" } });
    if (r.ok && isJson(r)) { hasServer = true; return await r.json(); }
  } catch { /* no local runner */ }
  hasServer = false;
  return ALL_REMOTE;
}
