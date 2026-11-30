// Runs a program on Judge0's free public server (https://ce.judge0.com).
// Works the same in Node (the dev-server runner) and in the browser (when there is no dev server), so the judge
// works on any machine, even with no Python / Java / C compiler installed.
const BASE = "https://ce.judge0.com";
const IDS = { python: 113, java: 91, c: 103, cpp: 105 };   // Python 3.14, Java JDK 17, C (GCC 14), C++ (GCC 14)

const toB64 = (s) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin);
};
const fromB64 = (s) => (s ? new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0))) : "");

/** Same result shape as the local runner: { stage, stdout, stderr, compileError, timedOut, ms, via, code } */
export async function runOnJudge0(language, source, stdin) {
  const body = (extra) => JSON.stringify({
    language_id: IDS[language], source_code: toB64(source), stdin: toB64(stdin),
    cpu_time_limit: 5, wall_time_limit: 15, ...extra,
  });
  const post = (extra) => fetch(`${BASE}/submissions?base64_encoded=true&wait=true`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: body(extra),
    signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(70_000) : undefined,
  });
  let res;
  try {
    res = await post({ memory_limit: 512000 });
    if (res.status === 422) res = await post({});            // a server that refuses the extra limit
  } catch (e) {
    return { stage: "setup", error: "Could not reach the online code runner (Judge0): " + (e.message || e) + ". Check your internet connection." };
  }
  if (!res.ok) return { stage: "setup", error: `The online code runner answered ${res.status}. Try again in a moment.` };
  const j = await res.json();
  const id = j.status?.id;
  if (id === 6) return { stage: "compile", compileError: fromB64(j.compile_output).trim() || "compilation failed", via: "judge0" };
  return {
    stage: "run", via: "judge0", code: id === 3 ? 0 : 1,
    stdout: fromB64(j.stdout), stderr: fromB64(j.stderr) || (id > 3 && id !== 5 ? j.status.description : ""),
    timedOut: id === 5, ms: Math.round((parseFloat(j.time) || 0) * 1000),
  };
}
