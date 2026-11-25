import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Editor from "./Editor.jsx";
import { LANGS, buildSource, checkLine, encodeTests, fixErrorLines, showInput, showOutput, starterCode } from "./codegen.js";
import { runProgram, runnerInfo } from "./runClient.js";

const Rich = ({ text }) => text.split(/`([^`]+)`/).map((s, i) => (i % 2 ? <code key={i}>{s}</code> : <React.Fragment key={i}>{s}</React.Fragment>));
const keyFor = (p, lang) => `dsa60-code-${p.id ?? p.lc}-${lang}`;
const loadCode = (p, lang) => { try { return localStorage.getItem(keyFor(p, lang)) || starterCode(p, lang); } catch { return starterCode(p, lang); } };

// src="problems": a must-do problem (lc).  src="warmups": a warm-up task (id like "1-0").
export default function Workspace({ src = "problems", lc, id, diff, slug, solved, onSolved, onClose }) {
  const isWarm = src === "warmups";
  const [showHint, setShowHint] = useState(false);
  const [problems, setProblems] = useState(null);
  const [lang, setLang] = useState(() => { try { return localStorage.getItem("dsa60-lang") || "python"; } catch { return "python"; } });
  const [code, setCode] = useState("");
  const [rev, setRev] = useState(0);            // bump to remount the editor (language switch / reset)
  const [res, setRes] = useState(null);
  const [info, setInfo] = useState(null);
  const [open, setOpen] = useState({});
  const saveTimer = useRef(null);

  useEffect(() => {
    (isWarm ? import("../warmupProblems.json") : import("../problems.json")).then((m) => setProblems(m.default)).catch(() => setProblems([]));
    // eslint-disable-next-line
  }, []);
  useEffect(() => { runnerInfo().then(setInfo); }, []);
  const p = useMemo(() => (problems || []).find((x) => (isWarm ? x.id === id : x.lc === lc)), [problems, lc, id, isWarm]);

  useEffect(() => { if (p) { setCode(loadCode(p, lang)); setRev((r) => r + 1); setRes(null); } /* eslint-disable-next-line */ }, [p, lang]);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const changeCode = (v) => {
    setCode(v);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { try { localStorage.setItem(keyFor(p, lang), v); } catch {} }, 400);
  };
  const pickLang = (l) => { try { localStorage.setItem("dsa60-lang", l); } catch {} setLang(l); };
  const reset = () => {
    if (!confirm("Reset your " + LANGS[lang].label + " code to the starter template?")) return;
    try { localStorage.removeItem(keyFor(p, lang)); } catch {}
    setCode(starterCode(p, lang)); setRev((r) => r + 1); setRes(null);
  };

  async function run() {
    if (!p || res?.running) return;
    setRes({ running: true });
    const { source, offset } = buildSource(p, lang, code);
    let out;
    try { out = await runProgram(lang, source, encodeTests(p)); }
    catch (e) { setRes({ error: e.message }); return; }
    if (out.stage === "setup") return setRes({ error: out.error });
    if (out.stage === "compile") return setRes({ status: "Compile Error", compile: fixErrorLines(out.compileError, lang, offset), via: out.via });

    const lines = (out.stdout || "").split(/\r?\n/);
    if (lines.length && lines[lines.length - 1] === "") lines.pop();
    const tests = p.tests.map((t, i) => ({ ...checkLine(p, t.out, lines[i]), test: t }));
    const pass = tests.filter((t) => t.ok).length;
    const stderr = fixErrorLines((out.stderr || "").trim(), lang, offset);
    let status = "Wrong Answer";
    if (pass === tests.length) status = "Accepted";
    else if (out.timedOut) status = "Time Limit Exceeded";
    else if (tests.some((t) => t.error || t.missing) || out.code) status = "Runtime Error";
    const firstFail = tests.findIndex((t) => !t.ok);
    setOpen(firstFail >= 0 ? { [firstFail]: true } : {});
    setRes({ status, tests, pass, stderr, ms: out.ms, via: out.via, truncated: out.truncated });
    if (status === "Accepted") {
      if (isWarm) window.dispatchEvent(new CustomEvent("dsa-warmup-solved", { detail: id }));
      else if (!solved) onSolved();
    }
  }

  const examples = p ? p.tests.slice(0, 2) : [];
  const where = info ? info[lang] : null;   // "local" | "remote"
  const runNote = where === "local" ? "runs on your computer" : where === "remote" ? "runs on Judge0's public server (your code is sent there)" : "";

  return createPortal(
    <div className="ws-back">
      <div className="ws" role="dialog" aria-modal="true" aria-label="Code workspace">
        <header className="ws-head">
          <div className="ws-title">
            <span className="mono ws-lc">{isWarm ? "WARM-UP" : `LC ${lc}`}</span>
            <h3>{p ? p.title : "…"}</h3>
            {diff && <span className={"tag " + diff}>{diff}</span>}
            {solved && !isWarm && <span className="mono ws-solved">✓ solved</span>}
          </div>
          <div className="ws-head-r">
            {slug && !isWarm && <a className="mono ws-ext" href={`https://leetcode.com/problems/${slug}/`} target="_blank" rel="noopener">LeetCode ↗</a>}
            <button className="ws-x" onClick={onClose} aria-label="Close">×</button>
          </div>
        </header>

        {!problems && <div className="ws-msg mono">Loading…</div>}
        {problems && !p && <div className="ws-msg">This problem doesn't have a judge yet.</div>}

        {p && (
          <div className="ws-body">
            <section className="ws-left">
              <p className="ws-desc"><Rich text={p.desc} /></p>
              {isWarm && p.hint && (showHint
                ? <p className="ws-hintbox"><b>Hint.</b> <Rich text={p.hint} /></p>
                : <button className="ws-link mono ws-showhint" onClick={() => setShowHint(true)}>Show hint</button>)}
              {(p.notes.length > 0 || p.cmp !== "exact") && (
                <ul className="ws-notes">
                  {p.notes.map((n, i) => <li key={i}><Rich text={n} /></li>)}
                  {p.cmp !== "exact" && <li>The order of your answer does not matter.</li>}
                </ul>
              )}
              <div className="mono ws-h">Examples</div>
              {examples.map((t, i) => (
                <div className="ws-ex" key={i}>
                  <div className="mono ws-exk">Input</div><pre>{showInput(p, t)}</pre>
                  <div className="mono ws-exk">Output</div><pre>{showOutput(p, t.out)}</pre>
                </div>
              ))}
              <p className="ws-foot mono">{p.tests.length} tests run on every submit. All must pass to be accepted.</p>
            </section>

            <section className="ws-right">
              <div className="ws-bar">
                <div className="ws-tabs">
                  {Object.entries(LANGS).map(([k, v]) => (
                    <button key={k} className={"ws-tab mono" + (lang === k ? " on" : "")} onClick={() => pickLang(k)}>{v.label}</button>
                  ))}
                </div>
                <div className="ws-actions">
                  <button className="ws-link mono" onClick={reset}>Reset</button>
                  <button className="btn sm" onClick={run} disabled={res?.running}>{res?.running ? "Running…" : "▶ Run"}</button>
                </div>
              </div>

              <div className="ws-editor"><Editor key={`${p.id ?? p.lc}-${lang}-${rev}`} initial={code} language={lang} onChange={changeCode} onRun={run} /></div>
              <div className="ws-hint mono">
                Ctrl + Enter to run{runNote ? " · " + runNote : ""}
              </div>

              <div className="ws-res">
                {!res && <div className="ws-empty mono">Run your code to see the results.</div>}
                {res?.running && <div className="ws-empty mono">Compiling and running…</div>}
                {res?.error && <div className="ws-banner bad">{res.error}</div>}
                {res?.compile && (
                  <>
                    <div className="ws-banner bad">Compile Error</div>
                    <pre className="ws-err">{res.compile}</pre>
                  </>
                )}
                {res?.tests && (
                  <>
                    <div className={"ws-banner " + (res.status === "Accepted" ? "ok" : "bad")}>
                      <b>{res.status}</b><span className="mono">{res.pass} / {res.tests.length} tests passed{res.ms ? ` · ${res.ms} ms` : ""}</span>
                    </div>
                    {res.status === "Accepted" && <div className="ws-ok mono">{isWarm ? "Warm-up done ✓" : solved ? "Already marked as solved." : "Marked as solved ✓"}</div>}
                    {res.stderr && <pre className="ws-err">{res.stderr}</pre>}
                    {res.truncated && <div className="ws-ok mono">Output was cut off: do you print inside your code?</div>}
                    <div className="ws-tests">
                      {res.tests.map((t, i) => (
                        <div key={i} className={"ws-t " + (t.ok ? "ok" : "bad")}>
                          <button className="ws-t-head" onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))}>
                            <span className="ws-t-ic">{t.ok ? "✓" : "✗"}</span>
                            <span className="mono">Test {i + 1}</span>
                            <span className="ws-t-st mono">{t.ok ? "passed" : t.missing ? "no output" : t.error ? "runtime error" : "wrong answer"}</span>
                          </button>
                          {open[i] && (
                            <div className="ws-t-body">
                              <div className="mono ws-exk">Input</div><pre>{showInput(p, t.test)}</pre>
                              <div className="mono ws-exk">Expected</div><pre>{JSON.stringify(t.test.out)}</pre>
                              <div className="mono ws-exk">Your output</div><pre>{t.got === "SHARED" || t.got === '"SHARED"' ? "You returned the ORIGINAL nodes. Build copies." : showOutput(p, t.got)}</pre>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
