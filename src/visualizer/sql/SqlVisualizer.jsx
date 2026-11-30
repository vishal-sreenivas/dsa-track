// SQL visualizer: the query on the left, each logical stage's rows on the right, in sync.
// Same overlay, controls and styles as the DSA visualizer (Visualizer.jsx).
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CodeEditor from "../CodeEditor.jsx";
import { loadSql } from "../../sql/engine.js";
import { buildDb, judge } from "../../sql/judge.js";
import TestResults from "../TestResults.jsx";
import { DATASETS } from "../../sql/datasets.js";
import { buildSqlSteps, lineBand, formatSql } from "./sqlSteps.js";
import "../viz.css";

const BASE_MS = 1300;
const SPEEDS = [0.5, 1, 2];
const MAX_SHOWN = 40;

const Icon = {
  reset: <svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z" /></svg>,
  back: <svg viewBox="0 0 24 24"><path d="M17 5v14L6 12z" /></svg>,
  play: <svg viewBox="0 0 24 24"><path d="M7 4.5v15L19.5 12z" /></svg>,
  pause: <svg viewBox="0 0 24 24"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" /></svg>,
  fwd: <svg viewBox="0 0 24 24"><path d="M7 5v14l11-7z" /></svg>,
  end: <svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg>,
};

const starter = (p) => (p.check ? "-- Write your statements here, ending each with a semicolon.\n" : "-- Write your query here\nSELECT ");
const sqlKey = (p) => `dsa60-sql-${p.id}`;
const savedSql = (p) => { try { return localStorage.getItem(sqlKey(p)); } catch { return null; } };
const pretty = (sql) => { try { return formatSql(sql); } catch { return sql.trim(); } };

export default function SqlVisualizer({ p, solved, onSolved, onClose }) {
  // "mine" = your own SQL (starts blank, shared with the Code workspace), "ref" = the reference solution
  const [src, setSrc] = useState("mine");
  const [seed, setSeed] = useState(0);
  const [codes, setCodes] = useState({});
  const [editorKey, setEditorKey] = useState(0);
  const [opened] = useState(() => ({ mine: savedSql(p) || starter(p), ref: pretty(p.sol) }));
  const baseCode = opened[src];
  const code = codes[src] ?? baseCode;
  // nothing written yet: only comments, or the starter's bare "SELECT"
  const blank = src === "mine" && code.replace(/--[^\n]*/g, "").trim().replace(/;$/, "").trim().replace(/^SELECT$/i, "") === "";

  const saveTimer = useRef(null);
  const onEdit = (v) => {
    setCodes((m) => ({ ...m, [src]: v }));
    if (src !== "mine") return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { try { localStorage.setItem(sqlKey(p), v); } catch {} }, 400);
  };

  const [SQL, setSQL] = useState(null);
  const [loadErr, setLoadErr] = useState(null);
  const [result, setResult] = useState(null);     // { steps, code }
  const [error, setError] = useState(null);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, []);

  useEffect(() => { loadSql().then(setSQL, (e) => setLoadErr(String(e.message || e))); }, []);

  // re-run the stages whenever the SQL or the data changes (debounced while typing)
  const first = useRef(true);
  const [force, setForce] = useState(0);      // Shift+Enter: re-run now and play
  const autoPlay = useRef(false);
  const [tests, setTests] = useState(null);   // "Run tests" result
  useEffect(() => {
    if (!SQL || blank) return;
    const t = setTimeout(() => {
      const r = buildSqlSteps(() => buildDb(SQL, p.ds, seed, !!p.fk), code, p.check);
      if (r.error) { setError(r); autoPlay.current = false; return; }
      setError(null);
      setResult({ steps: r.steps, code });
      setIdx(0);
      setPlaying(autoPlay.current);
      autoPlay.current = false;
    }, first.current || autoPlay.current ? 0 : 500);
    first.current = false;
    return () => clearTimeout(t);
  }, [SQL, code, seed, p, blank, force]);

  const playNow = () => { if (blank) return; autoPlay.current = true; setForce((f) => f + 1); };
  // Ctrl+Enter / "Run tests": the same judge as the SQL Code workspace (sample + hidden data)
  const runAll = () => {
    if (!SQL || blank) return;
    let r;
    try { r = judge(SQL, p, code); } catch (e) { r = { crash: String(e.message || e) }; }
    setTests(r);
    if (r.status === "Accepted" && !solved) onSolved?.();
  };
  const showTest = (t) => { setSeed(t.seed); setIdx(0); };

  const steps = blank ? [] : result?.steps ?? [];
  const last = Math.max(0, steps.length - 1);
  const i = Math.min(idx, last);
  const step = steps[i];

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

  const pickSrc = (v) => { setSrc(v); setIdx(0); setPlaying(false); setEditorKey((k) => k + 1); };
  const restore = () => {
    if (src === "mine") {
      if (!confirm("Clear your SQL and start again from the blank starter?")) return;
      onEdit(starter(p));
    } else setCodes((m) => { const n = { ...m }; delete n[src]; return n; });
    setIdx(0); setPlaying(false); setEditorKey((k) => k + 1);
  };
  const band = step && result ? lineBand(result.code, step.range) : null;
  const seeds = DATASETS[p.ds]?.seeds.length ?? 1;
  // the pipeline: each distinct stage once, in order
  const pipeline = [];
  steps.forEach((s, k) => { if (!pipeline.length || pipeline[pipeline.length - 1].title !== s.title) pipeline.push({ title: s.title, at: k }); });
  const curStage = pipeline.reduce((a, s, k) => (s.at <= i ? k : a), 0);

  return createPortal(
    <div className="ws-back">
      <div className="ws vz" role="dialog" aria-modal="true" aria-label="SQL visualizer">
        <header className="ws-head">
          <div className="ws-title">
            <span className="mono ws-lc">SQL {p.id} · VISUALIZER</span>
            <h3>{p.title}</h3>
            <span className={"tag " + p.diff}>{p.diff}</span>
            {solved && <span className="mono ws-solved">✓ solved</span>}
          </div>
          <div className="ws-head-r">
            <span className={"viz-status " + (SQL ? "ok" : loadErr ? "err" : "busy")}><i />{SQL ? "SQLite in your browser" : loadErr ? "SQLite failed to load" : "Loading SQLite…"}</span>
            <button className="ws-x" onClick={onClose} aria-label="Close">×</button>
          </div>
        </header>

        <div className="ws-bar">
          <div className="ws-tabs">
            <button className="ws-tab mono vz-run" onClick={runAll} disabled={blank || !SQL} title="Check this SQL against the sample and hidden data (Ctrl + Enter)">▶ Run tests</button>
            <button className={"ws-tab mono" + (src === "mine" ? " on" : "")} onClick={() => pickSrc("mine")} title="Write your own SQL">My code</button>
            <button className={"ws-tab mono" + (src === "ref" ? " on" : "")} onClick={() => pickSrc("ref")} title="Peek at a reference solution">Solution</button>
          </div>
          {seeds > 1 && (
            <div className="ws-tabs">
              {Array.from({ length: seeds }, (_, s) => (
                <button key={s} className={"ws-tab mono" + (seed === s ? " on" : "")} onClick={() => setSeed(s)}>{s === 0 ? "Sample data" : "Hidden data"}</button>
              ))}
            </div>
          )}
        </div>

        <div className="viz-split">
          <section className="viz-left">
            <div className="viz-file mono"><span className="viz-dot" />{p.check ? "script.sql" : "query.sql"} · dataset “{p.ds}”</div>
            <div className="viz-editor">
              <CodeEditor key={src + ":" + editorKey} language="sql" initial={code} band={band} onRun={runAll} onPlay={playNow}
                          onChange={onEdit} />
              {(src === "mine" ? !blank : code !== baseCode) && (
                <button className="viz-restore" onClick={restore} title={src === "mine" ? "Start again from the blank starter" : "Undo your edits here"}>{src === "mine" ? "↺ clear" : "↺ reset code"}</button>
              )}
            </div>
            {tests && <TestResults res={tests} onShow={showTest} onClose={() => setTests(null)} kind="sql" />}
            {error && !blank && (
              <div className="viz-error" role="alert">
                <b>{error.line ? `Line ${error.line}` : "SQL error"}</b>
                <span className="mono">{error.error}</span>
                {result && <em>Showing the last run that worked.</em>}
              </div>
            )}
          </section>

          <section className="viz-right sqv-right">
            {blank ? (
              <div className="vz-blank" style={{ margin: "auto" }}>
                <div className="vz-blank-h">Write your SQL</div>
                <p>Write your {p.check ? "statements" : "query"} on the left. Each stage (FROM, WHERE, GROUP BY …) shows its rows here as you type.</p>
                <p className="vz-blank-s">Your SQL is saved with the Code workspace. Stuck? Peek at the <button className="vz-linkbtn" onClick={() => pickSrc("ref")}>Solution</button>.</p>
              </div>
            ) : step ? (
              <div className="viz-stage sqv-stage">
                <div className="sqv-pipe mono">
                  {pipeline.map((s, k) => (
                    <button key={k} className={"sqv-chip" + (k === curStage ? " on" : k < curStage ? " past" : "")} onClick={() => go(s.at)}>{s.title}</button>
                  ))}
                </div>
                <div className="viz-head">
                  {step.count != null
                    ? <>{step.unit || "rows"} = <span key={i + ":" + step.count} className="viz-num pop">{step.count}</span></>
                    : <span key={i} className="viz-num pop">{step.title}</span>}
                </div>
                {step.side && <SqlTable t={step.side} title={step.side.name} small />}
                {step.table && <SqlTable t={step.table} title={step.label || (step.final ? "result" : step.title.toLowerCase())} />}
                <p key={i + step.caption} className={"viz-caption" + (step.final ? " good" : "")}>{step.caption}</p>
              </div>
            ) : (
              <div className="viz-empty">
                {!error ? <><span className="viz-spinner" />{SQL ? "Running the query stage by stage…" : loadErr || "Loading SQLite…"}</> : <span>Fix the error to see the stages.</span>}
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
        </footer>
        <p className="viz-hint mono">Shift + Enter run &amp; play · Ctrl + Enter run tests · Space play/pause · ← → step · click a stage to jump · Esc close</p>
      </div>
    </div>,
    document.body,
  );
}

const GROUP_COLORS = 6;
const Cell = ({ v }) => (v === null ? <i className="sqv-null">NULL</i> : typeof v === "number" && !Number.isInteger(v) ? String(Math.round(v * 1e4) / 1e4) : String(v));

function SqlTable({ t, title, small }) {
  const rows = t.rows.slice(0, MAX_SHOWN);
  const marks = t.marks || [];
  const legend = new Set(marks.filter(Boolean));
  return (
    <div className={"sqv-tablewrap" + (small ? " small" : "")}>
      <div className="av-name mono">{title}<i> · {t.rows.length} row{t.rows.length === 1 ? "" : "s"}{t.rows.length > MAX_SHOWN ? `, first ${MAX_SHOWN} shown` : ""}</i></div>
      <div className="sqv-scroll">
        <table className="sqv-table mono">
          <thead>
            <tr>{t.cols.map((c, k) => <th key={k} className={k < (t.keyCols || 0) ? "key" : t.newCols?.includes(c) ? "newcol" : ""}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => {
              const m = marks[ri] || "";
              const g = t.groups ? t.groups[ri] : null;
              const cls = [m && "m-" + m, g != null && `g${g % GROUP_COLORS}`, g != null && ri > 0 && t.groups[ri - 1] !== g && "gstart"].filter(Boolean).join(" ");
              return (
                <tr key={ri} className={cls}>
                  {r.map((v, k) => (
                    <td key={k} className={[typeof v === "number" ? "num" : "", t.cellMarks?.[ri]?.[k] ? "chg" : "", k < (t.keyCols || 0) ? "key" : ""].filter(Boolean).join(" ")}><Cell v={v} /></td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {legend.size > 0 && (
        <div className="sqv-legend mono">
          {legend.has("keep") && <span><i className="k-keep" />kept</span>}
          {legend.has("drop") && <span><i className="k-drop" />filtered out</span>}
          {legend.has("out") && <span><i className="k-drop" />cut by LIMIT</span>}
          {legend.has("nomatch") && <span><i className="k-nomatch" />no match (NULLs)</span>}
          {legend.has("new") && <span><i className="k-keep" />new</span>}
          {legend.has("changed") && <span><i className="k-chg" />changed</span>}
          {legend.has("deleted") && <span><i className="k-drop" />deleted</span>}
        </div>
      )}
    </div>
  );
}
