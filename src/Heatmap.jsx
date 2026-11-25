import React, { useMemo } from "react";

// The heat map starts on this date and covers the 60-day plan (it grows if you go past day 60).
const START = new Date(2026, 10, 1);   // 1 November 2026
const PLAN_DAYS = 60;
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const p2 = (n) => String(n).padStart(2, "0");
const keyOf = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const level = (n) => (n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : 4);
const fmt = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

export default function Heatmap({ done }) {
  const { cols, total, activeDays, streak, best, recent } = useMemo(() => {
    const counts = {};
    Object.values(done).forEach((iso) => {
      const k = keyOf(new Date(iso));
      counts[k] = (counts[k] || 0) + 1;
    });

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const planEnd = new Date(START); planEnd.setDate(START.getDate() + PLAN_DAYS - 1);
    const end = planEnd > today ? planEnd : today;
    const start = new Date(START); start.setDate(START.getDate() - START.getDay()); // Sunday on/before START
    const days = Math.round((end - start) / 864e5) + 1;
    const weeks = Math.ceil(days / 7);

    const cols = [];
    for (let w = 0; w < weeks; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const day = new Date(start); day.setDate(start.getDate() + w * 7 + d);
        col.push({ date: day, n: counts[keyOf(day)] || 0, future: day > today, out: day < START || day > end });
      }
      cols.push(col);
    }

    const flat = cols.flat().filter((c) => !c.future && !c.out);
    let best = 0, run = 0;
    flat.forEach((c) => { run = c.n ? run + 1 : 0; best = Math.max(best, run); });
    let streak = 0, i = flat.length - 1;
    if (flat[i] && flat[i].n === 0) i--;           // today may still be empty
    while (i >= 0 && flat[i].n > 0) { streak++; i--; }

    // every day with activity, newest first (not limited to the visible weeks)
    const recent = Object.keys(counts).sort().reverse().slice(0, 5).map((k) => {
      const [y, m, d] = k.split("-").map(Number);
      return { date: new Date(y, m - 1, d), n: counts[k] };
    });

    return { cols, total: Object.keys(done).length, activeDays: Object.keys(counts).length, streak, best, recent };
  }, [done]);

  // label the column that contains the 1st of a month (and the first column)
  const monthLabels = cols.map((col, i) => {
    const first = col.find((c) => c.date.getDate() === 1 && !c.out);
    if (first) return MONTHS[first.date.getMonth()];
    return i === 0 ? MONTHS[col.find((c) => !c.out).date.getMonth()] : "";
  });

  return (
    <div className="heat">
      <div className="heat-stats">
        <div><b>{total}</b><span className="mono">Completed</span></div>
        <div><b>{activeDays}</b><span className="mono">Active days</span></div>
        <div><b>{streak}</b><span className="mono">Streak</span></div>
        <div><b>{best}</b><span className="mono">Best streak</span></div>
      </div>

      <div className="heat-scroll">
        <div className="heat-inner">
          <div className="heat-months mono" style={{ gridTemplateColumns: `repeat(${cols.length}, var(--c))` }}>
            {monthLabels.map((m, i) => <span key={i}>{m}</span>)}
          </div>
          <div className="heat-body">
            <div className="heat-days mono"><span /><span>Mon</span><span /><span>Wed</span><span /><span>Fri</span><span /></div>
            <div className="heat-grid">
              {cols.map((col, w) => (
                <div className="heat-col" key={w}>
                  {col.map((c) => (
                    <i key={c.date.getTime()}
                       className={c.out ? "cell lh" : "cell l" + (c.future ? "x" : level(c.n))}
                       title={c.out || c.future ? "" : `${fmt(c.date)} · ${c.n} completed`}>
                      {!c.out && !c.future && c.n > 0 && <em>{c.date.getDate()}</em>}
                    </i>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="heat-legend mono">
        Less {[0, 1, 2, 3, 4].map((l) => <i key={l} className={"cell l" + l} />)} More
      </div>

      <div className="heat-recent">
        <div className="mono heat-rh">Recent activity</div>
        {recent.length === 0
          ? <p className="sub">No activity yet. Tick your first problem to light up a square.</p>
          : recent.map((r) => (
              <div className="heat-row" key={r.date.getTime()}>
                <span className="hr-date">{fmt(r.date)}</span>
                <span className="hr-n">{r.n} completed</span>
              </div>
            ))}
      </div>
    </div>
  );
}
