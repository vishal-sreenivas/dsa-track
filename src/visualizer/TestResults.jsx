// "Run tests" result panel (under the editor) for the DSA and SQL visualizers.
// Each test can be opened to compare outputs, and animated with "Visualize this test".
import React, { useState } from "react";
import { showInput, showOutput } from "../judge/codegen.js";

const WHY = { error: "SQL error", probe: "a constraint is missing", noresult: "no result", cols: "wrong columns", rows: "wrong number of rows", values: "wrong values" };

export default function TestResults({ res, kind, onShow, onClose }) {
  const tests = res.tests || [];
  const firstFail = tests.findIndex((t) => !t.ok);
  const [open, setOpen] = useState({});
  // the first failing test starts open (results arrive after the panel appears)
  const isOpen = (i) => open[i] ?? i === firstFail;
  const [hidden, setHidden] = useState(false);
  const ok = res.status === "Accepted";
  return (
    <div className={"vz-tests" + (hidden ? " min" : "")}>
      <div className="vz-tests-head">
        {res.running ? <span className="mono vz-tests-run"><span className="viz-spinner" /> Running every test…</span>
          : res.error || res.crash ? <span className="vz-tests-banner bad"><b>Couldn't run</b></span>
          : (
            <span className={"vz-tests-banner " + (ok ? "ok" : "bad")}>
              <b>{res.status}</b>
              {tests.length > 0 && <span className="mono">{res.pass} / {tests.length} passed{res.ms ? ` · ${res.ms} ms` : ""}</span>}
            </span>
          )}
        <span className="vz-tests-x">
          {!res.running && <button className="mono" onClick={() => setHidden((h) => !h)}>{hidden ? "show" : "hide"}</button>}
          <button className="mono" onClick={onClose} aria-label="Close test results">×</button>
        </span>
      </div>
      {!hidden && !res.running && (
        <div className="vz-tests-body">
          {(res.error || res.crash) && <pre className="vz-tests-err">{res.error || res.crash}</pre>}
          {res.message && <pre className="vz-tests-err">{res.message}</pre>}
          {res.compile && <pre className="vz-tests-err">{res.compile}</pre>}
          {res.stderr && <pre className="vz-tests-err">{res.stderr}</pre>}
          {ok && <div className="vz-tests-ok mono">All tests pass. Marked as solved ✓</div>}
          {tests.map((t, i) => (
            <div key={i} className={"vz-t " + (t.ok ? "ok" : "bad")}>
              <button className="vz-t-head" onClick={() => setOpen((o) => ({ ...o, [i]: !isOpen(i) }))}>
                <span className="vz-t-ic">{t.ok ? "✓" : "✗"}</span>
                <span className="mono">{kind === "sql" ? t.name : `Test ${i + 1}`}</span>
                <span className="vz-t-st mono">
                  {t.ok ? "passed" : kind === "sql" ? WHY[t.why] || "wrong answer" : t.missing ? "no output" : t.error ? "runtime error" : "wrong answer"}
                </span>
                <span className="vz-t-chev">{isOpen(i) ? "▾" : "▸"}</span>
              </button>
              {isOpen(i) && (
                <div className="vz-t-body">
                  {kind === "sql" ? (
                    <>
                      {t.got?.error && <pre className="vz-tests-err">{t.got.error}</pre>}
                      <MiniTable title="Expected" t={t.exp} />
                      {!t.got?.error && <MiniTable title="Your result" t={t.got} />}
                    </>
                  ) : (
                    <>
                      <div className="mono vz-k">Input</div><pre>{showInput(res.spec, t.test)}</pre>
                      <div className="mono vz-k">Expected</div><pre>{JSON.stringify(t.test.out)}</pre>
                      <div className="mono vz-k">Your output</div>
                      <pre>{t.got === undefined ? "(nothing)" : t.got === "SHARED" || t.got === '"SHARED"' ? "You returned the ORIGINAL nodes. Build copies." : showOutput(res.spec, t.got)}</pre>
                    </>
                  )}
                  <button className="vz-t-show mono" onClick={() => onShow(t, i)}>▶ Visualize this {kind === "sql" ? "data" : "test"}</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MiniTable({ title, t }) {
  if (!t || !t.cols) return null;
  return (
    <>
      <div className="mono vz-k">{title} · {t.rows.length} row{t.rows.length === 1 ? "" : "s"}</div>
      <div className="vz-mini">
        <table className="sqv-table mono">
          <thead><tr>{t.cols.map((c, k) => <th key={k}>{c}</th>)}</tr></thead>
          <tbody>{t.rows.slice(0, 12).map((r, ri) => <tr key={ri}>{r.map((v, k) => <td key={k}>{v === null ? <i className="sqv-null">NULL</i> : String(v)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
