import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Editor from "../judge/Editor.jsx";
import { loadSql } from "./engine.js";
import { describeDataset, judge } from "./judge.js";

const Rich = ({ text }) => text.split(/`([^`]+)`/).map((s, i) => (i % 2 ? <code key={i}>{s}</code> : <React.Fragment key={i}>{s}</React.Fragment>));
const keyFor = (p) => `dsa60-sql-${p.id}`;
const starter = (p) => (p.check ? "-- Write your statements here, ending each with a semicolon.\n" : "-- Write your query here\nSELECT ");
const loadCode = (p) => { try { return localStorage.getItem(keyFor(p)) || starter(p); } catch { return starter(p); } };

const Cell = ({ v }) => (v === null ? <i className="sq-null">NULL</i> : String(v));
export function ResultTable({ data, max = 25 }) {
  if (!data || !data.cols.length) return <div className="sq-none mono">no result set</div>;
  return (
    <div className="sq-tw">
      <table className="sq-t">
        <thead><tr>{data.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>
          {data.rows.slice(0, max).map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}><Cell v={v} /></td>)}</tr>)}
        </tbody>
      </table>
      {data.rows.length > max && <div className="sq-more mono">+ {data.rows.length - max} more rows</div>}
      {data.rows.length === 0 && <div className="sq-none mono">0 rows</div>}
    </div>
  );
}

const WHY = {
  error: "SQL error",
  probe: "a rule was not enforced",
  noresult: "no result",
  cols: "wrong number of columns",
  rows: "wrong number of rows",
  values: "wrong values",
};

// p: a problem or warm-up object from problems.js.  isWarm: tell the warm-up bar when it is solved.
export default function SqlWorkspace({ p, isWarm, solved, onSolved, onClose }) {
  const [SQL, setSQL] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [code, setCode] = useState(() => loadCode(p));
  const [rev, setRev] = useState(0);
  const [res, setRes] = useState(null);
  const [open, setOpen] = useState({});
  const [showHint, setShowHint] = useState(false);
  const [tabs, setTabs] = useState({});
  const saveTimer = useRef(null);

  useEffect(() => { loadSql().then(setSQL).catch((e) => setLoadErr(String(e.message || e))); }, []);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const tables = useMemo(() => (SQL ? describeDataset(SQL, p.ds) : null), [SQL, p.ds]);

  const changeCode = (v) => {
    setCode(v);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { try { localStorage.setItem(keyFor(p), v); } catch {} }, 400);
  };
  const reset = () => {
    if (!confirm("Reset your SQL to the starter template?")) return;
    try { localStorage.removeItem(keyFor(p)); } catch {}
    setCode(starter(p)); setRev((r) => r + 1); setRes(null);
  };

  function run() {
    if (!SQL) return;
    let out;
    try { out = judge(SQL, p, code); }
    catch (e) { setRes({ crash: String(e.message || e) }); return; }
    setRes(out);
    const firstBad = out.tests.findIndex((t) => !t.ok);
    setOpen(firstBad >= 0 ? { [firstBad]: true } : {});
    if (out.status === "Accepted") {
      if (isWarm) window.dispatchEvent(new CustomEvent("dsa-warmup-solved", { detail: p.id }));
      else if (!solved) onSolved?.();
    }
  }

  const sample = res?.tests?.[0];
  const msgFor = (t) => {
    if (t.why === "error") return t.got.error;
    if (t.why === "probe") return "A statement that must be rejected was accepted: " + t.got.probeFailed.join("  |  ");
    if (t.why === "noresult") return "Your script produced no result set. For a query, end with a SELECT.";
    if (t.why === "cols") return `Expected ${t.exp.cols.length} column(s), got ${t.got.cols.length}.`;
    if (t.why === "rows") return `Expected ${t.exp.rows.length} row(s), got ${t.got.rows.length}.`;
    if (t.why === "values") return "Same shape, but some values differ" + (p.ordered ? " (row order counts here)." : ".");
    return "";
  };

  return createPortal(
    <div className="ws-back">
      <div className="ws" role="dialog" aria-modal="true" aria-label="SQL workspace">
        <header className="ws-head">
          <div className="ws-title">
            <span className="mono ws-lc">{isWarm ? "WARM-UP" : `SQL ${p.id}`}</span>
            <h3>{p.title}</h3>
            {p.diff && <span className={"tag " + p.diff}>{p.diff}</span>}
            {solved && !isWarm && <span className="mono ws-solved">✓ solved</span>}
          </div>
          <div className="ws-head-r"><button className="ws-x" onClick={onClose} aria-label="Close">×</button></div>
        </header>

        <div className="ws-body">
          <section className="ws-left">
            <p className="ws-desc"><Rich text={p.prompt || p.desc} /></p>
            {isWarm && p.hint && (showHint
              ? <p className="ws-hintbox"><b>Hint.</b> <Rich text={p.hint} /></p>
              : <button className="ws-link mono ws-showhint" onClick={() => setShowHint(true)}>Show hint</button>)}
            {(p.notes.length > 0 || p.ordered === false || p.ordered === undefined) && (
              <ul className="ws-notes">
                {p.notes.map((n, i) => <li key={i}><Rich text={n} /></li>)}
                {!p.ordered && !p.check && <li>The order of your rows does not matter.</li>}
                <li>Column names do not matter, but the number and order of the columns do.</li>
              </ul>
            )}
            <div className="mono ws-h">Tables</div>
            {!tables && !loadErr && <div className="ws-empty mono">Loading SQLite…</div>}
            {tables && tables.length === 0 && <div className="ws-empty mono">No tables yet: you create them.</div>}
            {tables && tables.map((t) => (
              <div className="sq-tbl" key={t.name}>
                <button className="sq-tbl-h" onClick={() => setTabs((o) => ({ ...o, [t.name]: !o[t.name] }))}>
                  <b className="mono">{t.name}</b>
                  <span className="mono">{t.total} rows {tabs[t.name] ? "▾" : "▸"}</span>
                </button>
                <div className="sq-cols mono">{t.cols.map((c) => <span key={c.name}>{c.pk ? "🔑 " : ""}{c.name} <i>{c.type.toLowerCase()}</i></span>)}</div>
                {tabs[t.name] && <ResultTable data={{ cols: t.cols.map((c) => c.name), rows: t.rows }} max={6} />}
              </div>
            ))}
            <p className="ws-foot mono">Your SQL runs in your browser on SQLite. It is judged on this sample data AND on a different hidden data set. Both must match.</p>
          </section>

          <section className="ws-right">
            <div className="ws-bar">
              <div className="ws-tabs"><span className="ws-tab mono on">SQL · SQLite</span></div>
              <div className="ws-actions">
                <button className="ws-link mono" onClick={reset}>Reset</button>
                <button className="btn sm" onClick={run} disabled={!SQL}>{SQL ? "▶ Run" : "Loading…"}</button>
              </div>
            </div>

            <div className="ws-editor"><Editor key={`${p.id}-${rev}`} initial={code} language="sql" onChange={changeCode} onRun={run} /></div>
            <div className="ws-hint mono">Ctrl + Enter to run · runs on your computer, nothing is sent anywhere</div>

            <div className="ws-res">
              {loadErr && <div className="ws-banner bad">Could not load the SQL engine: {loadErr}</div>}
              {!res && !loadErr && <div className="ws-empty mono">Run your query to see the results.</div>}
              {res?.crash && <div className="ws-banner bad">{res.crash}</div>}
              {res && !res.crash && res.tests.length === 0 && <div className="ws-banner bad"><b>{res.status}</b><span>{res.message}</span></div>}
              {res?.tests?.length > 0 && (
                <>
                  <div className={"ws-banner " + (res.status === "Accepted" ? "ok" : "bad")}>
                    <b>{res.status}</b><span className="mono">{res.pass} / {res.tests.length} data sets matched</span>
                  </div>
                  {res.status === "Accepted" && <div className="ws-ok mono">{isWarm ? "Warm-up done ✓" : solved ? "Already marked as solved." : "Marked as solved ✓"}</div>}

                  {sample && (
                    <>
                      <div className="mono ws-exk">Your output on the sample data</div>
                      {sample.got.error ? <pre className="ws-err">{sample.got.error}</pre> : <ResultTable data={sample.got} />}
                    </>
                  )}

                  <div className="ws-tests">
                    {res.tests.map((t, i) => (
                      <div key={i} className={"ws-t " + (t.ok ? "ok" : "bad")}>
                        <button className="ws-t-head" onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))}>
                          <span className="ws-t-ic">{t.ok ? "✓" : "✗"}</span>
                          <span className="mono">{t.name}</span>
                          <span className="ws-t-st mono">{t.ok ? "matched" : WHY[t.why]}</span>
                        </button>
                        {open[i] && (
                          <div className="ws-t-body">
                            {!t.ok && <p className="sq-why">{msgFor(t)}</p>}
                            {!t.ok && t.why !== "error" && (
                              <>
                                <div className="mono ws-exk">Expected</div><ResultTable data={t.exp} />
                                {i > 0 && <><div className="mono ws-exk">Your output</div><ResultTable data={t.got} /></>}
                              </>
                            )}
                            {t.ok && <div className="mono ws-exk">Output matched the expected result.</div>}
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
      </div>
    </div>,
    document.body
  );
}
