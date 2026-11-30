import React, { lazy, Suspense, useMemo, useState } from "react";
import { DAYS, SQL_ALL, SQL_INFO, SQL_ROUTINE, SQL_STATIONS, SQL_STEPS, SQL_TOTAL } from "./sql/data.js";
import { PROBLEM_BY_ID, SQL_PROBLEMS, SQL_WARMUPS, SQL_WARMUP_START } from "./sql/problems.js";
import { SQL_DIAGRAMS } from "./sql/SqlDiagrams.jsx";
import { SubjectSwitch } from "./Subject.jsx";
import Heatmap from "./Heatmap.jsx";
import InfoCard from "./InfoCard.jsx";
import WarmupBar from "./WarmupBar.jsx";
const SqlWorkspace = lazy(() => import("./sql/SqlWorkspace.jsx"));
const SqlVisualizer = lazy(() => import("./visualizer/sql/SqlVisualizer.jsx"));

const pad = (n) => String(n).padStart(2, "0");
const STATUS = { local: "Saved in this browser", connecting: "Connecting…", synced: "Synced to Supabase", error: "Sync error — see console" };

function Top({ n, label }) {
  return (
    <div className="top mono">
      <span><b>@dsa-track</b></span><span>60-Day SQL Route</span><span>{label ?? `${pad(n)} / 08`}</span>
    </div>
  );
}

function Foot({ active, next }) {
  return (
    <div className="foot mono">
      <div className="pager">{SQL_STATIONS.map((_, i) => <i key={i} className={i <= active ? "on" : ""} />)}</div>
      <span className="stat">Next station <b>{next}</b> <span className="pink">→</span></span>
    </div>
  );
}

function Problem({ p, done, toggle, onCode, onViz }) {
  const id = "sq" + p.id;
  return (
    <div className={"prob" + (done[id] ? " done" : "")} onClick={() => toggle(id)}>
      <span className="cb" />
      <span className="lc">SQL {p.id}</span>
      <span className="pn">{p.title}</span>
      <span className={"tag " + p.diff}>{p.diff}</span>
      <button className="code-btn mono" title="Solve it here with SQL" onClick={(e) => { e.stopPropagation(); onCode(p.id); }}>&lt;/&gt;<span> Code</span></button>
      <button className="code-btn viz-btn mono" title="Watch the query run stage by stage" onClick={(e) => { e.stopPropagation(); onViz(p.id); }}>▶<span> Visualizer</span></button>
    </div>
  );
}

export default function SqlTrack({ auth, subject, setSubject }) {
  const { toggle, status, user, signOut } = auth;
  const [work, setWork] = useState(null); // { p, warm }
  const [vizId, setVizId] = useState(null); // which problem is open in the SQL visualizer
  // only the SQL part of the shared progress ("sq…" keys)
  const done = useMemo(() => Object.fromEntries(Object.entries(auth.done).filter(([k]) => k.startsWith("sq"))), [auth.done]);
  const reset = () => { if (confirm("Reset all SQL progress? (DSA progress is kept.)")) auth.reset("sql"); };

  const solvedId = (id) => !!done["sq" + id];
  const stDone = (s) => s.probIds.filter(solvedId).length;
  const stComplete = (s) => stDone(s) === s.probIds.length;
  const solved = SQL_ALL.filter(solvedId).length;
  const daysDone = DAYS.filter((d) => done["sqd" + d.d]).length;
  const firstOpen = SQL_STATIONS.findIndex((s) => !stComplete(s));
  const cur = firstOpen < 0 ? 7 : firstOpen;
  const allDone = firstOpen < 0;
  const curSt = SQL_STATIONS[cur];
  const pct = Math.round((solved / SQL_TOTAL) * 100);
  const cnt = (d) => {
    const list = SQL_PROBLEMS.filter((p) => p.diff === d);
    return `${list.filter((p) => done["sq" + p.id]).length}/${list.length}`;
  };
  const stationsDone = SQL_STATIONS.filter(stComplete).length;

  const openProblem = (id) => setWork({ p: PROBLEM_BY_ID[id], warm: false });

  // ---- details card ----
  const times = Object.entries(done).filter(([k]) => /^sq\d/.test(k)).map(([, v]) => v).sort();
  const lastSolved = times[times.length - 1];
  const lastSeen = user?.last_sign_in_at || new Date().toISOString();
  const rawName = user?.user_metadata?.name || user?.user_metadata?.full_name
    || (user?.email ? (user.email.split("@")[0].split(/[._\-+\d]/)[0] || user.email.split("@")[0]) : "");
  const uname = rawName ? rawName.charAt(0).toUpperCase() + rawName.slice(1) : "Guest";
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  const ago = (iso) => {
    const a = new Date(iso); a.setHours(0, 0, 0, 0);
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const n = Math.round((t - a) / 864e5);
    return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`;
  };

  // ---- warm-up: tasks related to the problems you solved last ----
  const idx = allDone ? -1 : SQL_ALL.findIndex((id) => !solvedId(id)); // position of "today's problem"
  const toQ = (w, primary) => ({ id: w.id, title: w.title, prompt: w.prompt, hint: w.hint, primary });
  let wuPool, wuLabel;
  if (allDone) {
    wuPool = SQL_PROBLEMS.filter((p) => p.diff === "HARD").map((p) => ({
      id: `hard-${p.id}`, title: `Re-solve: ${p.title}`, primary: true,
      prompt: `Solve SQL ${p.id} (${p.title}) again from scratch. 20-minute timer, talk out loud, no peeking.`,
      hint: "Name the pattern first. Say which table has one row per what, then build the query clause by clause.",
    }));
    wuLabel = "Final lap · re-solve a Hard";
  } else if (idx === 0) {
    wuPool = SQL_WARMUP_START.map((w) => toQ(w, true));
    wuLabel = "Getting started · before SQL 1";
  } else {
    // nearest earlier problems (walking back from the last solved one) that have warm-ups
    const found = [];
    for (let i = idx - 1; i >= 0 && found.length < 2; i--) {
      const ws = SQL_WARMUPS.filter((w) => w.after === SQL_ALL[i]);
      if (ws.length) found.push([SQL_ALL[i], ws]);
    }
    wuPool = found.flatMap(([, ws], n) => ws.map((w) => toQ(w, n === 0)));
    const rel = found[0] ? PROBLEM_BY_ID[found[0][0]] : null;
    wuLabel = rel ? `Related to SQL ${rel.id} · ${rel.title}` : "Warm-up";
  }
  const warmTry = (id) => {
    if (id.startsWith("hard-")) return openProblem(Number(id.slice(5)));
    const w = [...SQL_WARMUPS, ...SQL_WARMUP_START].find((x) => x.id === id);
    if (w) setWork({ p: w, warm: true });
  };

  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const dayCard = (d) => {
    const id = "sqd" + d.d;
    const probs = d.probs.map((n) => PROBLEM_BY_ID[n]);
    return (
      <div key={d.d} className={"day sqday" + (done[id] ? " done" : "") + (d.d === 60 ? " final" : "")}>
        <div className="dbox"><small>DAY</small><span>{d.d}</span></div>
        <div>
          <h4>{d.t}</h4>
          <p><b className="sq-k mono">Study</b> {d.study}</p>
          <p><b className="sq-k mono">Example</b> {d.ex}</p>
          <p><b className="sq-k mono">Deliverable</b> {d.del}</p>
          {probs.length > 0 && (
            <div className="sp">{probs.map((p) => <Problem key={p.id} p={p} done={done} toggle={toggle} onCode={openProblem} onViz={setVizId} />)}</div>
          )}
        </div>
        <button className="cb" onClick={() => toggle(id)} aria-pressed={!!done[id]} title={done[id] ? "Day done" : "Mark this day done"} aria-label={`Mark day ${d.d} done`} />
      </div>
    );
  };

  const stationPage = (i) => {
    const s = SQL_STATIONS[i], info = SQL_INFO[i], Dg = SQL_DIAGRAMS[i];
    const cards = [["What is it?", info.what], ["What is it used for?", info.use], ["Real-life example", info.real], ["Industry example", info.industry]];
    const dd = s.days_.filter((d) => done["sqd" + d.d]).length;
    return (
      <section key={s.name} id={"st" + i} className={"slide wide stpage" + (stComplete(s) ? " complete" : "")}>
        <Top n={i + 1} />
        <div className="shead mono">
          <span><span className="pink">Station {pad(i + 1)}</span>&nbsp; <span className="d">Days {s.days[0]}–{s.days[1]}</span></span>
          <span className="stat"><b>{stDone(s)}</b> / {s.probIds.length} problems · <b>{dd}</b> / {s.days_.length} days</span>
        </div>
        <h2 className="st-title">{s.name}</h2>
        <p className="key"><b>Key idea.</b> {s.key}</p>
        <div className="st-learn">
          <div className="st-cards">
            {cards.map(([k, v], c) => <InfoCard key={k} title={k} text={v} station={s.name} accent={c === 3} />)}
          </div>
          <figure className="st-diagram">
            <Dg />
            <figcaption className="mono">{info.cap}</figcaption>
          </figure>
        </div>
        <div className="mono st-ph">Day by day</div>
        <div className="sq-days">{s.days_.map(dayCard)}</div>
        <Foot active={i} next={i < 7 ? SQL_STATIONS[i + 1].name : "Daily routine"} />
      </section>
    );
  };

  return (
    <>
      <header className="landing">
        <nav className="lnav mono">
          <span className="brandrow"><b>@dsa-track</b><SubjectSwitch subject={subject} onChange={setSubject} /></span>
          <span className="sync">
            <i className={"sdot " + status} />
            <span className="hide-sm">{user ? user.email : STATUS[status]}</span>
          </span>
          <span className="navbtns">
            {user && <button className="reset" onClick={signOut}>Sign out</button>}
            <button className="reset" onClick={reset}>Reset</button>
          </span>
        </nav>

        <div className="lgrid">
          <div className="lleft">
            <div className="greet">
              <div className="greet-hi">{hello}, <b>{uname}</b></div>
              <div className="greet-sub mono">
                {allDone ? "All 8 stations complete. Time to apply."
                  : solved === 0 ? "Ready for Day 1?"
                  : `${solved} solved · next up: ${curSt.name}`}
              </div>
            </div>
            <div className="kicker mono">Data analyst · Backend · Data engineer interviews</div>
            <div className="hero">
              <div className="big60">60</div>
              <div>
                <div className="days">DAYS</div>
                <div className="facts mono">8 Stations<br />SQL you can run here<br />2.5 hrs a day</div>
              </div>
            </div>
          </div>
          <div className="lright">
            <h1 className="title">The SQL roadmap, from fundamentals to interview-ready</h1>
            <p className="sub">What to study each day, which queries to write,<br /><b>and a judge that checks them. Day 1 to Day 60.</b></p>
            <div className="cta">
              <button className="btn" onClick={() => go("st" + cur)}>{solved ? "Continue" : "Start Day 1"} →</button>
              <button className="btn ghost" onClick={() => go("route")}>View the route</button>
            </div>
            <div className="lprog mono">
              <span><b>{solved}</b> / {SQL_TOTAL} solved</span>
              <div className="bar"><i style={{ width: pct + "%" }} /></div>
              <span className="pink">{pct}%</span>
            </div>
          </div>
        </div>

        <div className="htl">
          <div className="htl-labels mono">{SQL_STATIONS.map((s) => <span key={s.name}>D{s.days[0]}</span>)}</div>
          <div className="htl-track">
            <div className="htl-fill" style={{ width: `${(cur / 7) * 87.5}%` }} />
            {SQL_STATIONS.map((s, i) => (
              <button key={s.name} title={s.name} onClick={() => go("st" + i)}
                className={"node " + (stComplete(s) ? "done" : i === cur ? "on" : "")} />
            ))}
          </div>
          <div className="htl-names mono">{SQL_STATIONS.map((s, i) => <span key={s.name} onClick={() => go("st" + i)}>{s.short}</span>)}</div>
        </div>
        <button className="scroll mono" onClick={() => go("route")}>Swipe ↓</button>
      </header>

      <div className="wrap">
        <section className="slide wide" id="route">
          <Top label="Route" />
          <div className="kicker mono">The route</div>
          <h2>8 stations. One pattern at a time.</h2>
          <p className="sub">Type each query, predict its output, run it, and explain why it works. Keep one mistake log for all 60 days.</p>
          <div className="route">
            {SQL_STATIONS.map((s, i) => {
              const d = stDone(s), n = s.probIds.length;
              return (
                <div className="rrow" key={s.name} role="button" tabIndex={0} title={`Go to ${s.name}`}
                     onClick={() => go("st" + i)}
                     onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go("st" + i))}>
                  <span className={"dot" + (stComplete(s) ? " done" : "")} />
                  <span className="dr mono">Day {pad(s.days[0])}-{pad(s.days[1])}</span>
                  <div className="nmw">
                    <div className="nm">{s.name}</div>
                    <div className="bar"><i style={{ width: `${(d / n) * 100}%` }} /></div>
                  </div>
                  <span className="ct">{d}/{n}<i className="go">→</i></span>
                </div>
              );
            })}
          </div>
          <div className="summary mono">
            <span><span className="pink">{daysDone}</span> / 60 days ticked</span>
            <span className="stat">{cnt("EASY")} Easy · {cnt("MED")} Med · {cnt("HARD")} Hard</span>
          </div>
          <Foot active={cur} next={curSt.name} />
        </section>

        <section className="slide wide" id="heatmap">
          <div className="kicker mono">Your activity</div>
          <h2>Consistency heat map</h2>
          <p className="sub" style={{ marginBottom: 22 }}>Every problem you solve or day you tick adds to that day. Keep the streak alive.</p>
          <div className="act-grid">
            <div className="act-card">
              <div className="mono act-h">Heat map · from 1 Nov</div>
              <Heatmap done={done} />
            </div>
            <div className="act-card prof">
              <div className="mono act-h">Your details · SQL</div>
              <div className="prof-top">
                <div className="avatar">{uname[0].toUpperCase()}</div>
                <div>
                  <div className="prof-name">{uname}</div>
                  <div className="prof-mail">{user?.email || "Saved in this browser"}</div>
                </div>
              </div>
              <div className="prof-solved"><b>{solved}</b><span>/ {SQL_TOTAL} solved · {pct}%</span></div>
              <div className="bar"><i style={{ width: pct + "%" }} /></div>
              <dl className="prof-list">
                <div>
                  <dt className="mono">Current station</dt>
                  <dd>{allDone ? "All stations complete ✓" : `${pad(cur + 1)} · ${curSt.name}`}
                    {!allDone && <small>{stDone(curSt)} / {curSt.probIds.length} solved · Days {curSt.days[0]}–{curSt.days[1]}</small>}</dd>
                </div>
                <div><dt className="mono">Stations completed</dt><dd>{stationsDone} / 8</dd></div>
                <div><dt className="mono">Days ticked</dt><dd>{daysDone} / 60</dd></div>
                <div><dt className="mono">Easy · Med · Hard</dt><dd>{cnt("EASY")} · {cnt("MED")} · {cnt("HARD")}</dd></div>
                <div>
                  <dt className="mono">Last solved</dt>
                  <dd>{lastSolved ? fmtDate(lastSolved) : "—"}<small>{lastSolved ? ago(lastSolved) : "nothing solved yet"}</small></dd>
                </div>
                <div><dt className="mono">Last seen</dt><dd>{fmtDate(lastSeen)}<small>{ago(lastSeen)}</small></dd></div>
              </dl>
            </div>
          </div>
        </section>

        {SQL_STATIONS.map((_, i) => stationPage(i))}

        <section className="slide wide">
          <Top label="Routine" />
          <div className="kicker mono">Every day, day 1 to 60</div>
          <h2>The 2.5-hour routine</h2>
          {SQL_ROUTINE.map((r) => (
            <div className="rt" key={r[0]}>
              <div className="t">{r[0]}<small className="mono">{r[1]}</small></div>
              <div><h4>{r[2]}</h4><p>{r[3]}</p></div>
            </div>
          ))}
          <p className="by mono">By day 60: design a schema, write correct multi-table queries, explain the performance trade-offs</p>
          <div className="steps">
            <div className="mono">Solve every SQL question in this order</div>
            <div className="s5">
              {SQL_STEPS.map((s) => (
                <div key={s[0]}><span className="node on" style={{ display: "block" }} /><h5>{s[0]}</h5><p>{s[1]}</p></div>
              ))}
            </div>
          </div>
          <div className="sq-note mono">
            Database choice: the in-browser judge runs SQLite. PostgreSQL is a good default for the first 45 days on your own machine; dialect differences are covered on Day 49.
          </div>
          <Foot active={7} next="Start applying" />
        </section>
      </div>

      {wuPool.length > 0 && (
        <WarmupBar storeKey="dsa60-sql-warmup" posKey={allDone ? "final" : String(idx)} pool={wuPool} label={wuLabel} onTry={warmTry} />
      )}

      {vizId != null && (
        <Suspense fallback={null}>
          <SqlVisualizer key={vizId} p={PROBLEM_BY_ID[vizId]} solved={solvedId(vizId)} onSolved={() => { if (!solvedId(vizId)) toggle("sq" + vizId); }} onClose={() => setVizId(null)} />
        </Suspense>
      )}

      {work && (
        <Suspense fallback={null}>
          <SqlWorkspace key={work.p.id} p={work.p} isWarm={work.warm}
            solved={!work.warm && solvedId(work.p.id)}
            onSolved={() => { if (!solvedId(work.p.id)) toggle("sq" + work.p.id); }}
            onClose={() => setWork(null)} />
        </Suspense>
      )}
    </>
  );
}
