// The algorithm visualizer, shown inside the tracker as an overlay (like the Code workspace).
// Code on the left, a live animation on the right, in sync line by line.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CodeEditor from "./CodeEditor.jsx";
import { MUSTDO, inputText } from "./mustdo/index.js";
import TestResults from "./TestResults.jsx";
import { LANGS, langById, traceProgram, pythonReady, runnerWhere } from "./lang/index.js";
import { buildSteps } from "./steps.js";
import "./viz.css";

const BASE_MS = 850;
const SPEEDS = [0.5, 1, 2];
const byLc = Object.fromEntries(MUSTDO.map((p) => [p.lc, p]));

const Icon = {
  reset: <svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z" /></svg>,
  back: <svg viewBox="0 0 24 24"><path d="M17 5v14L6 12z" /></svg>,
  play: <svg viewBox="0 0 24 24"><path d="M7 4.5v15L19.5 12z" /></svg>,
  pause: <svg viewBox="0 0 24 24"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" /></svg>,
  fwd: <svg viewBox="0 0 24 24"><path d="M7 5v14l11-7z" /></svg>,
  end: <svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg>,
};

const stored = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } };
const store = (key, v) => { try { localStorage.setItem(key, v); } catch {} };
const fileName = (p, lang) => lang === "java"
  ? p.file.replace(/(^|_)(\w)/g, (_, __, c) => c.toUpperCase()) + ".java"
  : `${p.file}.${langById[lang].ext}`;

export default function Visualizer({ lc, solved, onSolved, onClose }) {
  const problem = byLc[lc];
  if (!problem) {
    return createPortal(
      <div className="ws-back" onClick={onClose}><div className="ws vz"><div className="ws-msg">This problem has no visualizer yet.</div></div></div>,
      document.body,
    );
  }
  return <VisualizerFor key={lc} problem={problem} solved={solved} onSolved={onSolved} onClose={onClose} />;
}

function VisualizerFor({ problem, solved, onSolved, onClose }) {
  const [langPick, setLang] = useState(() => stored("viz-lang", "python"));
  const lang = problem.langs.includes(langPick) ? langPick : problem.langs[0];
  // "mine" = your own code (starts blank, shared with the Code workspace), "ref" = the reference solution (Python)
  const hasSolution = lang === "python";
  const [srcPick, setSrcPick] = useState("mine");
  const src = hasSolution && srcPick === "ref" ? "ref" : "mine";
  const key = `${lang}:${src}`;
  const [codes, setCodes] = useState({});
  const [input, setInput] = useState(problem.defaultInput);
  const [editorKey, setEditorKey] = useState(0);
  const starter = problem.starter(lang);
  const [opened] = useState(() => ({}));            // code as it was when this tab was first shown
  if (opened[key] === undefined) opened[key] = src === "mine" ? (problem.saved(lang) || starter) : problem.code[lang];
  const baseCode = opened[key];
  const code = codes[key] ?? baseCode;
  const blank = src === "mine" && code.trim() === starter.trim();

  // what you write here is saved where the Code workspace keeps it, so both stay in sync
  const saveTimer = useRef(null);
  const onEdit = (v) => {
    setCodes((m) => ({ ...m, [key]: v }));
    if (src !== "mine") return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { try { localStorage.setItem(problem.saveKey(lang), v); } catch {} }, 400);
  };

  const [traces, setTraces] = useState({});
  const [errors, setErrors] = useState({});
  const [py, setPy] = useState("idle");
  const [where, setWhere] = useState(null);
  const [busy, setBusy] = useState(false);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const runId = useRef(0);
  const [force, setForce] = useState(0);         // Shift+Enter: re-run now…
  const autoPlay = useRef(false);                // …and play when the trace is ready
  const [tests, setTests] = useState(null);      // "Run tests" result

  // overlay behaviour, same as the Code workspace: Escape closes, the page behind doesn't scroll
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, []);

  useEffect(() => {
    if (lang === "python" && py === "idle") {
      setPy("loading");
      pythonReady().then(() => setPy("ready"), (e) => setPy("Python failed to load: " + e.message));
    }
    if (langById[lang].where === "runner" && !where) runnerWhere().then(setWhere, () => setWhere({}));
  }, [lang, py, where]);

  // Re-trace (debounced) whenever the code, the input or the language changes.
  const trace = traces[key];
  useEffect(() => {
    const id = ++runId.current;
    if (blank) { setBusy(false); return; }   // nothing written yet
    const delay = !trace || autoPlay.current ? 0 : langById[lang].where === "runner" ? 1100 : 600;
    const t = setTimeout(async () => {
      let args;
      try { args = problem.parseInput(input); }
      catch (e) { setErrors((m) => ({ ...m, [key]: { input: true, error: `Couldn't read the input: ${e.message}` } })); return; }
      setBusy(true);
      const res = await traceProgram(lang, code, problem.entry.default, args, problem.spec).catch((e) => ({ ok: false, error: e.message }));
      if (id !== runId.current) return;
      setBusy(false);
      if (res.ok && !res.events.some((e) => e.e === "line")) Object.assign(res, { ok: false, error: "The function never ran a line." });
      if (!res.ok) {
        if (res.error !== "Cancelled") setErrors((m) => ({ ...m, [key]: res }));
        return;
      }
      setErrors((m) => ({ ...m, [key]: null }));
      setTraces((m) => ({ ...m, [key]: { steps: buildSteps(res.events, code, problem, res.truncated ? undefined : res.result), input, code, truncated: res.truncated } }));
      setIdx(0);
      setPlaying(autoPlay.current);
      autoPlay.current = false;
    }, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, code, input, force]);

  // Shift+Enter: run the visualization now and play it from the start
  const playNow = () => {
    if (blank) return;
    const t = traces[key];
    if (t && t.code === code && t.input === input && !errors[key]) { setIdx(0); setPlaying(true); return; }
    autoPlay.current = true;
    setForce((f) => f + 1);
  };

  // Ctrl+Enter / "Run tests": judge the code on every test of the problem (same judge as the Code workspace)
  const runAll = async () => {
    if (blank || tests?.running) return;
    setTests({ running: true });
    try {
      const all = (await import("../problems.json")).default;
      const spec = all.find((x) => x.lc === problem.lc);
      const { runTests } = await import("../judge/runTests.js");
      const r = await runTests(spec, lang, code);
      setTests({ ...r, spec });
      if (r.status === "Accepted" && !solved) onSolved?.();
    } catch (e) {
      setTests({ error: String(e.message || e) });
    }
  };
  const showTest = (t) => { setInput(inputText(problem.spec, t.test)); setTests((x) => x && { ...x, collapsed: true }); };

  const steps = blank ? [] : trace?.steps ?? [];
  const last = Math.max(0, steps.length - 1);
  const i = Math.min(idx, last);
  const step = steps[i];
  const error = errors[key];

  useEffect(() => {
    if (!playing) return;
    if (i >= last) { setPlaying(false); return; }
    const t = setTimeout(() => setIdx(i + 1), BASE_MS / speed);
    return () => clearTimeout(t);
  }, [playing, i, last, speed]);

  const go = useCallback((n) => { setPlaying(false); setIdx(Math.max(0, Math.min(last, n))); }, [last]);
  const toggle = useCallback(() => {
    if (!steps.length) return;
    if (playing) return setPlaying(false);
    if (i >= last) setIdx(0);
    setPlaying(true);
  }, [playing, i, last, steps.length]);

  // keyboard: Space = play/pause, ←/→ = step (not while typing)
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.(".cm-editor, input, select, textarea, button, a") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " ") { e.preventDefault(); toggle(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, go, i]);

  const reload = () => { setIdx(0); setPlaying(false); setEditorKey((k) => k + 1); };
  const pickLang = (l) => { store("viz-lang", l); setLang(l); reload(); };
  const pickSrc = (v) => { setSrcPick(v); reload(); };
  const restoreCode = () => {
    if (src === "mine") {
      if (!confirm("Clear your code and start again from the blank starter?")) return;
      onEdit(starter);
      setCodes((m) => ({ ...m, [key]: starter }));
    } else {
      setCodes((m) => { const n = { ...m }; delete n[key]; return n; });
    }
    setIdx(0); setPlaying(false); setEditorKey((k) => k + 1);
  };
  const edited = src === "mine" ? !blank : code !== baseCode;
  const example = problem.examples.indexOf(input);

  const { Render } = problem;
  const L = langById[lang];
  let status, tone;
  if (lang === "python") {
    tone = py === "ready" ? (busy ? "busy" : "ok") : py === "loading" || py === "idle" ? "busy" : "err";
    status = py === "ready" ? (busy ? "Running…" : "Python in your browser") : py === "loading" || py === "idle" ? "Loading Python…" : "Python unavailable";
  } else {
    const local = where?.[lang] === "local";
    tone = busy ? "busy" : "ok";
    status = busy ? "Compiling & running…" : !where ? "Checking runner…" : local ? `${L.label} on this computer` : `${L.label} via Judge0 (online)`;
  }
  const loading = lang === "python" ? py !== "ready" && !error : !error;

  return createPortal(
    <div className="ws-back">
      <div className="ws vz" role="dialog" aria-modal="true" aria-label="Algorithm visualizer">
        <header className="ws-head">
          <div className="ws-title">
            <span className="mono ws-lc">LC {problem.lc} · VISUALIZER</span>
            <h3>{problem.name}</h3>
            <span className={"tag " + problem.diffRaw}>{problem.diffRaw}</span>
            {solved && <span className="mono ws-solved">✓ solved</span>}
          </div>
          <div className="ws-head-r">
            <span className={"viz-status " + tone}><i />{status}</span>
            <a className="mono ws-ext" href={`https://leetcode.com/problems/${problem.slug}/`} target="_blank" rel="noopener">LeetCode ↗</a>
            <button className="ws-x" onClick={onClose} aria-label="Close">×</button>
          </div>
        </header>

        <div className="ws-bar">
          <div className="ws-tabs">
            {LANGS.filter((l) => problem.langs.includes(l.id)).map((l) => (
              <button key={l.id} className={"ws-tab mono" + (lang === l.id ? " on" : "")} onClick={() => pickLang(l.id)}>{l.label}</button>
            ))}
          </div>
          <div className="ws-tabs">
            <button className="ws-tab mono vz-run" onClick={runAll} disabled={blank || tests?.running} title="Check this code against every test (Ctrl + Enter)">
              {tests?.running ? "Running…" : "▶ Run tests"}
            </button>
            <span className="mono vz-srcnote">{src === "mine" ? "saved with your Code workspace" : "reference solution"}</span>
            <button className={"ws-tab mono" + (src === "mine" ? " on" : "")} onClick={() => pickSrc("mine")} title="Write your own solution">My code</button>
            {hasSolution && (
              <button className={"ws-tab mono" + (src === "ref" ? " on" : "")} onClick={() => pickSrc("ref")} title="Peek at a reference solution">Solution</button>
            )}
          </div>
        </div>

        <div className="viz-split">
          <section className="viz-left">
            <div className="viz-file mono"><span className="viz-dot" />{fileName(problem, lang)}</div>
            <div className="viz-editor">
              <CodeEditor key={key + ":" + editorKey} language={lang} initial={code} band={step?.band} onRun={runAll} onPlay={playNow}
                          onChange={onEdit} />
              {edited && <button className="viz-restore" onClick={restoreCode} title={src === "mine" ? "Start again from the blank starter" : "Undo your edits here"}>{src === "mine" ? "↺ clear" : "↺ reset code"}</button>}
            </div>
            {tests && <TestResults res={tests} onShow={showTest} onClose={() => setTests(null)} kind="dsa" />}
            {error && !blank && (
              <div className="viz-error" role="alert">
                <b>{error.input ? "Input error" : error.line ? `Line ${error.line}` : "Error"}</b>
                <span className="mono">{error.error}</span>
                {trace && <em>Showing the last run that worked.</em>}
              </div>
            )}
            {!error && trace?.truncated && (
              <div className="viz-trunc">Showing the first {trace.truncated} steps. Try a smaller example to see the whole run.</div>
            )}
          </section>

          <section className="viz-right">
            {blank ? (
              <div className="vz-blank">
                <div className="vz-blank-h">Write your solution</div>
                <p>Write <b className="mono">{problem.entry.default}</b> in the editor on the left. It runs on the example below and animates here as you type.</p>
                <p className="vz-blank-s">Your code is saved with the Code workspace.{hasSolution && <> Stuck? Peek at the <button className="vz-linkbtn" onClick={() => pickSrc("ref")}>Solution</button>.</>}</p>
              </div>
            ) : step ? (
              <div className="viz-stage">
                <Render vars={step.vars} heap={step.heap} done={step.done} ret={step.ret} input={trace.input} step={step} code={trace.code} params={problem.params} />
                <p key={i + step.caption.text} className={"viz-caption " + (step.caption.tone || "")}>{step.caption.text}</p>
              </div>
            ) : (
              <div className="viz-empty">
                {loading ? (
                  <><span className="viz-spinner" />{lang === "python" && py !== "ready" ? "Loading the Python runtime…" : L.where === "runner" ? `Compiling and tracing your ${L.label}…` : "Tracing your code…"}</>
                ) : (
                  <span>{lang === "python" && py !== "ready" && py !== "loading" ? py : "Fix the error to see the animation."}</span>
                )}
              </div>
            )}
          </section>
        </div>

        <footer className="viz-controls">
          <div className="viz-btns">
            <button onClick={() => go(0)} title="Reset" aria-label="Reset" disabled={!steps.length}>{Icon.reset}</button>
            <button onClick={() => go(i - 1)} title="Step back (←)" aria-label="Step back" disabled={!steps.length || i === 0}>{Icon.back}</button>
            <button className="primary" onClick={toggle} title="Play / pause (Space)" aria-label={playing ? "Pause" : "Play"} disabled={!steps.length}>
              {playing ? Icon.pause : Icon.play}
            </button>
            <button onClick={() => go(i + 1)} title="Step forward (→)" aria-label="Step forward" disabled={!steps.length || i >= last}>{Icon.fwd}</button>
            <button onClick={() => go(last)} title="End" aria-label="End" disabled={!steps.length}>{Icon.end}</button>
          </div>
          <div className="viz-scrub">
            <input type="range" min={0} max={last} value={i} disabled={!steps.length}
                   onChange={(e) => go(Number(e.target.value))} style={{ "--p": `${last ? (i / last) * 100 : 0}%` }} aria-label="Step" />
            <span className="mono viz-count">{steps.length ? `${i + 1} / ${steps.length}` : "– / –"}</span>
          </div>
          <div className="viz-speed" role="group" aria-label="Speed">
            {SPEEDS.map((s) => <button key={s} className={s === speed ? "on" : ""} onClick={() => setSpeed(s)}>{s}x</button>)}
          </div>
          {problem.examples.length > 1 && (
            <label className="viz-examples">
              <select value={example} onChange={(e) => { const v = +e.target.value; if (v >= 0) setInput(problem.examples[v]); }} aria-label="Example input">
                {example < 0 && <option value={-1}>Custom</option>}
                {problem.examples.map((_, n) => <option key={n} value={n}>Example {n + 1}</option>)}
              </select>
            </label>
          )}
          <label className="viz-input mono">
            <span>{problem.inputLabel}</span>
            <input value={input} spellCheck={false} onChange={(e) => setInput(e.target.value)} aria-label="Test input" />
          </label>
        </footer>
        <p className="viz-hint mono">Shift + Enter run &amp; play · Ctrl + Enter run tests · Space play/pause · ← → step · Esc close</p>
      </div>
    </div>,
    document.body,
  );
}
