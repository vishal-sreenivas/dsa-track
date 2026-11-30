// Dev-server plugin: POST /api/run  { language, source, stdin }  ->  compiles/runs the program and returns its output.
// Each language runs on this computer when its tools are installed (fast, private) and otherwise on Judge0's public
// server (https://ce.judge0.com), so it works on any machine. A request can also force the online runner (`remote: true`).
//   python : local `python` (or `py`)
//   java   : local `javac` + `java`
//   c      : local gcc/cc/clang/tcc
//   cpp    : local g++/clang++
// Only reachable from this computer's own pages: it needs a custom header (so other websites can't call it) and a
// localhost Host header.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runOnJudge0 } from "../src/judge/judge0.js";

const RUN_TIMEOUT = 10_000;
const COMPILE_TIMEOUT = 40_000;
const MAX_OUT = 2_000_000;

const found = {};
function which(cmds, probeArgs = ["--version"]) {
  const key = cmds.join("|");
  if (key in found) return found[key];
  for (const c of cmds) {
    try {
      const r = spawnSync(c, probeArgs, { windowsHide: true, timeout: 8000 });
      if (!r.error && (r.status === 0 || r.stdout?.length || r.stderr?.length)) return (found[key] = c);
    } catch { /* try next */ }
  }
  return (found[key] = null);
}
const pythonCmd = () => which(["python", "py"]);
const javacCmd = () => which(["javac"], ["-version"]);
const javaCmd = () => which(["java"], ["-version"]);
const ccCmd = () => which(["gcc", "cc", "clang", "tcc"]);
const cxxCmd = () => which(["g++", "clang++", "c++"]);

function exec(cmd, args, { cwd, stdin = "", timeout = RUN_TIMEOUT }) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    let out = "", err = "", timedOut = false, truncated = false, done = false;
    const child = spawn(cmd, args, { cwd, windowsHide: true });
    const finish = (code) => {
      if (done) return;
      done = true; clearTimeout(timer);
      resolve({ code, stdout: out, stderr: err, timedOut, truncated, ms: Date.now() - t0 });
    };
    const timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, timeout);
    child.stdout.on("data", (d) => { if (out.length < MAX_OUT) out += d; else { truncated = true; } });
    child.stderr.on("data", (d) => { if (err.length < 200_000) err += d; });
    child.on("error", (e) => { err += String(e.message || e); finish(-1); });
    child.on("close", (code) => finish(code));
    child.stdin.on("error", () => {});
    child.stdin.end(stdin);
  });
}

async function runPython(src, stdin, dir) {
  const py = pythonCmd();
  if (!py) return runOnJudge0("python", src, stdin);
  fs.writeFileSync(path.join(dir, "main.py"), src);
  const args = py === "py" ? ["-3", "-I", "-X", "utf8", "main.py"] : ["-I", "-X", "utf8", "main.py"];
  const r = await exec(py, args, { cwd: dir, stdin });
  return { stage: "run", ...r, via: "local" };
}

async function runJava(src, stdin, dir) {
  const javac = javacCmd(), java = javaCmd();
  if (!javac || !java) return runOnJudge0("java", src, stdin);
  fs.writeFileSync(path.join(dir, "Main.java"), src);
  const c = await exec(javac, ["-encoding", "UTF-8", "-Xlint:none", "Main.java"], { cwd: dir, timeout: COMPILE_TIMEOUT });
  if (c.code !== 0) return { stage: "compile", compileError: (c.stderr || c.stdout || "compilation failed").trim(), ms: c.ms, via: "local" };
  const r = await exec(java, ["-Xmx512m", "-XX:+UseSerialGC", "-Xshare:auto", "Main"], { cwd: dir, stdin });
  return { stage: "run", ...r, via: "local" };
}

async function runCLocal(cc, src, stdin, dir) {
  fs.writeFileSync(path.join(dir, "main.c"), src);
  const exe = process.platform === "win32" ? "prog.exe" : "prog";
  const c = await exec(cc, ["-O2", "-std=gnu11", "-o", exe, "main.c"], { cwd: dir, timeout: COMPILE_TIMEOUT });
  if (c.code !== 0) return { stage: "compile", compileError: (c.stderr || c.stdout || "compilation failed").trim(), ms: c.ms, via: "local" };
  const r = await exec(path.join(dir, exe), [], { cwd: dir, stdin });
  return { stage: "run", ...r, via: "local" };
}

async function runC(src, stdin, dir) {
  const cc = ccCmd();
  return cc ? runCLocal(cc, src, stdin, dir) : runOnJudge0("c", src, stdin);
}

async function runCpp(src, stdin, dir) {
  const cxx = cxxCmd();
  if (!cxx) return runOnJudge0("cpp", src, stdin);
  fs.writeFileSync(path.join(dir, "main.cpp"), src);
  const exe = process.platform === "win32" ? "prog.exe" : "prog";
  const c = await exec(cxx, ["-O2", "-std=gnu++17", "-o", exe, "main.cpp"], { cwd: dir, timeout: COMPILE_TIMEOUT });
  if (c.code !== 0) return { stage: "compile", compileError: (c.stderr || c.stdout || "compilation failed").trim(), ms: c.ms, via: "local" };
  const r = await exec(path.join(dir, exe), [], { cwd: dir, stdin });
  return { stage: "run", ...r, via: "local" };
}

function info() {
  return {
    python: pythonCmd() ? "local" : "remote",
    java: javacCmd() && javaCmd() ? "local" : "remote",
    c: ccCmd() ? "local" : "remote",
    cpp: cxxCmd() ? "local" : "remote",
  };
}

function allowed(req) {
  if (req.headers["x-dsa-run"] !== "1") return false;
  const host = String(req.headers.host || "");
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return false;
  const origin = req.headers.origin;
  if (origin) { try { if (new URL(origin).host !== host) return false; } catch { return false; } }
  return true;
}

function readBody(req, limit = 8_000_000) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on("data", (c) => { n += c.length; if (n > limit) { reject(new Error("body too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const send = (res, status, obj) => { res.statusCode = status; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };

async function handler(req, res, next) {
  if (!req.url || !req.url.startsWith("/api/run")) return next();
  if (!allowed(req)) return send(res, 403, { error: "forbidden" });
  if (req.method === "GET") return send(res, 200, info());
  if (req.method !== "POST") return send(res, 405, { error: "method not allowed" });
  let body;
  try { body = JSON.parse(await readBody(req)); } catch { return send(res, 400, { error: "bad request" }); }
  const { language, source, stdin, remote } = body || {};
  if (!["python", "java", "c", "cpp"].includes(language) || typeof source !== "string" || typeof stdin !== "string")
    return send(res, 400, { error: "bad request" });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dsa-run-"));
  try {
    const out = remote ? await runOnJudge0(language, source, stdin)
      : await ({ python: runPython, java: runJava, c: runC, cpp: runCpp }[language])(source, stdin, dir);
    send(res, 200, out);
  } catch (e) {
    send(res, 200, { stage: "setup", error: String(e && e.message ? e.message : e) });
  } finally {
    fs.rm(dir, { recursive: true, force: true }, () => {});
  }
}

export default function dsaRunner() {
  return {
    name: "dsa-runner",
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}
