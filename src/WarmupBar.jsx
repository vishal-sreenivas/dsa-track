import React, { useEffect, useState } from "react";

const DEFAULT_KEY = "dsa60-warmup";
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const makeStore = (KEY) => ({
  read: () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  write: (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} },
});
const rnd = (list) => list[Math.floor(Math.random() * list.length)];

/**
 * Floating warm-up bar.
 * pool    : [{ id, title, prompt, hint, primary }]  questions for where you are right now
 * posKey  : changes when your position changes → a new question is picked
 * Today's question is remembered, so refreshing doesn't change it; "Another" picks a different one.
 */
export default function WarmupBar({ posKey, pool, label, relatedName, relatedLink, onTry, storeKey = DEFAULT_KEY }) {
  const { read, write } = makeStore(storeKey);
  const [open, setOpen] = useState(false);
  const [id, setId] = useState(null);
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const saved = read();
    const keep = saved.date === todayKey() && saved.pos === posKey ? pool.find((q) => q.id === saved.id) : null;
    const preferred = pool.filter((q) => q.primary);
    const pick = keep || rnd(preferred.length ? preferred : pool);
    const isDone = !!(keep && saved.done);
    setId(pick.id); setDone(isDone); setHint(false);
    write({ date: todayKey(), pos: posKey, id: pick.id, done: isDone });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posKey]);

  // the editor tells us when this warm-up was solved (all tests passed)
  useEffect(() => {
    const h = (e) => { if (id && e.detail === id) { setDone(true); write({ date: todayKey(), pos: posKey, id, done: true }); } };
    window.addEventListener("dsa-warmup-solved", h);
    return () => window.removeEventListener("dsa-warmup-solved", h);
  }, [id, posKey]);

  const q = pool.find((x) => x.id === id);
  if (!q) return null;

  const another = () => {
    const others = pool.filter((x) => x.id !== id);
    const next = rnd(others.length ? others : pool);
    setId(next.id); setHint(false); setDone(false);
    write({ date: todayKey(), pos: posKey, id: next.id, done: false });
  };
  const toggleDone = () => {
    setDone((d) => { write({ date: todayKey(), pos: posKey, id, done: !d }); return !d; });
  };

  return (
    <div className={"wu" + (open ? " open" : "")}>
      {open && (
        <div className="wu-panel" role="dialog" aria-label="Warm-up question">
          <div className="wu-top">
            <span className="mono wu-tag">{label}</span>
            <button className="wu-x" onClick={() => setOpen(false)} aria-label="Close">×</button>
          </div>
          <h4 className="wu-title">{q.title}</h4>
          <p className="wu-q">{q.prompt}</p>
          {hint
            ? <p className="wu-hint"><b>Hint.</b> {q.hint}</p>
            : <button className="wu-link mono" onClick={() => setHint(true)}>Show hint</button>}
          <div className="wu-actions">
            <button className="btn sm" onClick={() => onTry(q.id)}>&lt;/&gt; Try now</button>
            <button className={"btn ghost sm" + (done ? " is-done" : "")} onClick={toggleDone}>{done ? "✓ Done" : "Mark done"}</button>
            <button className="btn ghost sm" onClick={another}>↻ Another</button>
            {relatedLink && (
              <a className="wu-rel mono" href={relatedLink} target="_blank" rel="noopener">Open {relatedName} ↗</a>
            )}
          </div>
        </div>
      )}
      <div className="wu-row">
        <button className="wu-bar" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className={"wu-dot" + (done ? " ok" : "")} />
          <span className="mono wu-name">Warm-up</span>
          <span className="wu-sub">{done ? "done for now ✓" : q.title}</span>
          <span className="wu-chev">{open ? "▾" : "▴"}</span>
        </button>
        <button className="wu-try mono" onClick={() => onTry(q.id)} title="Open the editor for this warm-up">&lt;/&gt; Try now</button>
      </div>
    </div>
  );
}
