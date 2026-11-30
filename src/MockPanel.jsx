import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ALL } from "./data.js";
import { INTERVIEW_QS, STAR_FIELDS, STAR_QUESTIONS, STEPS5 } from "./mock.js";

const rnd = (n) => Math.floor(Math.random() * n);
const pickFrom = (list, count, exclude = []) => {
  const pool = list.filter((p) => !exclude.includes(p[0]));
  const out = [];
  while (out.length < count && pool.length) out.push(pool.splice(rnd(pool.length), 1)[0][0]);
  return out;
};
const byLc = (lc) => ALL.find((p) => p[0] === lc);

/** state kept in localStorage (per signed-in user) */
function useStored(key, init) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; } catch { return init; }
  });
  const set = (f) => setV((prev) => {
    const next = typeof f === "function" ? f(prev) : f;
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    return next;
  });
  return [v, set];
}

function Timer({ minutes = 45 }) {
  const total = minutes * 60;
  const [left, setLeft] = useState(total);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, [run]);
  useEffect(() => { if (left === 0) setRun(false); }, [left]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  return (
    <div className={"mp-timer" + (left === 0 ? " over" : run ? " live" : "")}>
      <div className="mp-time">{mm}:{ss}</div>
      <div className="mp-timer-btns">
        <button className="btn sm" onClick={() => setRun((r) => !r)} disabled={left === 0}>{run ? "Pause" : left === total ? "▶ Start timer" : "Resume"}</button>
        <button className="btn ghost sm" onClick={() => { setRun(false); setLeft(total); }}>Reset</button>
      </div>
      {left === 0 && <div className="mono mp-over">Time's up. Stop and review what you have.</div>}
    </div>
  );
}

function ProblemCard({ lc, done, onCode, onViz, extra }) {
  const p = byLc(lc);
  if (!p) return null;
  return (
    <div className="mp-prob">
      <span className="lc mono">LC {p[0]}</span>
      <a className="mp-prob-name" href={`https://leetcode.com/problems/${p[2]}/`} target="_blank" rel="noopener">{p[1]}</a>
      <span className={"tag " + p[3]}>{p[3]}</span>
      {extra}
      <button className="btn sm" onClick={() => onCode(p[0])}>&lt;/&gt; Open editor</button>
      <button className="btn sm" onClick={() => onViz(p[0])}>▶ Visualizer</button>
    </div>
  );
}

function DayDone({ day, done, toggle }) {
  const id = "d" + day;
  return (
    <button className={"btn sm" + (done[id] ? " is-done" : "")} onClick={() => toggle(id)}>
      {done[id] ? `✓ Day ${day} done` : `Mark Day ${day} done`}
    </button>
  );
}

/* ------------------------------------------------------------------ Day 56 */
function Mock1({ uid, done, toggle, onCode, onViz }) {
  const med = ALL.filter((p) => p[3] === "MED");
  const [pair, setPair] = useStored(`dsa60-${uid}-mock1`, null);
  const picked = pair && pair.length === 2 ? pair : null;
  useEffect(() => { if (!picked) setPair(pickFrom(med, 2)); /* eslint-disable-next-line */ }, []);
  const solvedBefore = (lc) => done["lc" + lc];
  return (
    <>
      <p className="mp-lead">Two Medium problems, 45 minutes, timer on. Talk out loud the whole time, like a real interview.</p>
      <Timer minutes={45} />
      <div className="mono mp-h">Your two problems</div>
      {(picked || []).map((lc) => (
        <ProblemCard key={lc} lc={lc} done={done} onCode={onCode} onViz={onViz}
          extra={<span className="mono mp-note">{solvedBefore(lc) ? "solved before" : "new"}</span>} />
      ))}
      <button className="wu-link mono" onClick={() => setPair(pickFrom(med, 2, picked || []))}>↻ Give me different problems</button>
      <div className="mono mp-h">Say it out loud, in this order</div>
      <div className="mp-steps">{STEPS5.map(([a, b], i) => <div key={a}><b>{i + 1}. {a}</b><span>{b}</span></div>)}</div>
      <div className="mp-foot"><DayDone day={56} done={done} toggle={toggle} /></div>
    </>
  );
}

/* ------------------------------------------------------------------ Day 57 */
function HardResolve({ uid, done, toggle, onCode, onViz }) {
  const hards = ALL.filter((p) => p[3] === "HARD");
  const [again, setAgain] = useStored(`dsa60-${uid}-resolved`, {});
  const n = hards.filter((p) => again[p[0]]).length;
  useEffect(() => {          // finishing all of them ticks the day
    if (n === hards.length && !done.d57) toggle("d57");
    // eslint-disable-next-line
  }, [n]);
  return (
    <>
      <p className="mp-lead">Re-solve all {hards.length} Hard problems from scratch. No peeking. Tick each one when you solved it again.</p>
      <div className="mp-prog mono"><span>{n} / {hards.length} re-solved</span><div className="bar"><i style={{ width: (n / hards.length) * 100 + "%" }} /></div></div>
      {hards.map((p) => (
        <div key={p[0]} className={"mp-hard" + (again[p[0]] ? " on" : "")}>
          <button className="mp-chk" onClick={() => setAgain((a) => ({ ...a, [p[0]]: !a[p[0]] }))} aria-label="re-solved">{again[p[0]] ? "✓" : ""}</button>
          <ProblemCard lc={p[0]} done={done} onCode={onCode} onViz={onViz}
            extra={<span className="mono mp-note">{done["lc" + p[0]] ? "solved once" : "not solved yet"}</span>} />
        </div>
      ))}
      <div className="mp-foot"><DayDone day={57} done={done} toggle={toggle} /></div>
    </>
  );
}

/* ------------------------------------------------------------------ Day 58 */
function Star({ uid, done, toggle }) {
  const [ans, setAns] = useStored(`dsa60-${uid}-star`, {});
  const [open, setOpen] = useState(0);
  const filled = (i) => STAR_FIELDS.every(([k]) => (ans[i]?.[k] || "").trim().length > 3);
  const n = STAR_QUESTIONS.filter((_, i) => filled(i)).length;
  const set = (i, k, v) => setAns((a) => ({ ...a, [i]: { ...(a[i] || {}), [k]: v } }));
  return (
    <>
      <p className="mp-lead">Amazon asks Leadership Principle questions. Write {STAR_QUESTIONS.length} STAR stories you can tell in about two minutes each. Your answers are saved as you type.</p>
      <div className="mp-prog mono"><span>{n} / {STAR_QUESTIONS.length} stories ready</span><div className="bar"><i style={{ width: (n / STAR_QUESTIONS.length) * 100 + "%" }} /></div></div>
      {STAR_QUESTIONS.map((x, i) => (
        <div key={i} className={"mp-q" + (open === i ? " open" : "") + (filled(i) ? " ready" : "")}>
          <button className="mp-q-head" onClick={() => setOpen(open === i ? -1 : i)}>
            <span className="mp-q-n mono">{filled(i) ? "✓" : i + 1}</span>
            <span><span className="mono mp-lp">{x.lp}</span><span className="mp-q-text">{x.q}</span></span>
          </button>
          {open === i && (
            <div className="mp-q-body">
              <p className="mp-tip"><b>Tip.</b> {x.tip}</p>
              {STAR_FIELDS.map(([k, label, ph]) => (
                <label key={k}>
                  <span className="mono">{label}</span>
                  <textarea rows={3} value={ans[i]?.[k] || ""} placeholder={ph} onChange={(e) => set(i, k, e.target.value)} />
                </label>
              ))}
            </div>
          )}
        </div>
      ))}
      <div className="mp-foot"><DayDone day={58} done={done} toggle={toggle} /></div>
    </>
  );
}

/* ------------------------------------------------------------------ Day 59 */
function Mock3({ uid, done, toggle, onCode, onViz }) {
  const pool = ALL.filter((p) => p[3] !== "EASY");
  const [pick, setPick] = useStored(`dsa60-${uid}-mock3`, null);
  const [qa, setQa] = useStored(`dsa60-${uid}-interview`, {});
  useEffect(() => { if (!pick) setPick(pickFrom(pool, 1)); /* eslint-disable-next-line */ }, []);
  const set = (i, patch) => setQa((a) => ({ ...a, [i]: { ...(a[i] || {}), ...patch } }));
  const rated = INTERVIEW_QS.map((_, i) => qa[i]?.score).filter(Boolean);
  const avg = rated.length ? (rated.reduce((s, x) => s + x, 0) / rated.length).toFixed(1) : "–";
  return (
    <>
      <p className="mp-lead">A friend plays the interviewer. You explain every line as you code. Give them this sheet: they pick the questions to ask, you answer out loud, and they score you 1 to 5. Type your own notes below if you like.</p>
      <Timer minutes={45} />
      <div className="mono mp-h">Today's problem</div>
      {pick && pick[0] && <ProblemCard lc={pick[0]} done={done} onCode={onCode} onViz={onViz} />}
      <button className="wu-link mono" onClick={() => setPick(pickFrom(pool, 1, pick || []))}>↻ Different problem</button>
      <div className="mono mp-h">Interviewer's questions <span className="mp-avg">average score: {avg}</span></div>
      {INTERVIEW_QS.map(([cat, q], i) => (
        <div key={i} className="mp-iq">
          <div className="mp-iq-top">
            <span className="mono mp-lp">{i + 1}. {cat}</span>
            <span className="mp-score" role="group" aria-label="score">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} className={qa[i]?.score === s ? "on" : ""} onClick={() => set(i, { score: qa[i]?.score === s ? 0 : s })}>{s}</button>
              ))}
            </span>
          </div>
          <p className="mp-q-text">{q}</p>
          <textarea rows={2} placeholder="Your answer / notes (optional)" value={qa[i]?.note || ""} onChange={(e) => set(i, { note: e.target.value })} />
        </div>
      ))}
      <div className="mp-foot"><DayDone day={59} done={done} toggle={toggle} /></div>
    </>
  );
}

const TITLES = { 56: "Mock 1 · two Medium problems", 57: "Hard re-solve", 58: "Mock 2 · behavioural (STAR)", 59: "Mock 3 · friend interviewer" };

export default function MockPanel({ day, uid = "local", done, toggle, onCode, onViz, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  const props = { uid, done, toggle, onCode, onViz };
  return createPortal(
    <div className="mp-back" onClick={onClose}>
      <div className="mp" role="dialog" aria-modal="true" aria-label={TITLES[day]} onClick={(e) => e.stopPropagation()}>
        <header className="mp-head">
          <div><span className="mono mp-day">DAY {day}</span><h3>{TITLES[day]}</h3></div>
          <button className="ws-x" onClick={onClose} aria-label="Close">×</button>
        </header>
        <div className="mp-body">
          {day === 56 && <Mock1 {...props} />}
          {day === 57 && <HardResolve {...props} />}
          {day === 58 && <Star {...props} />}
          {day === 59 && <Mock3 {...props} />}
        </div>
      </div>
    </div>,
    document.body
  );
}
