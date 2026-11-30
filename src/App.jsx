import React, { lazy, Suspense, useMemo, useState } from "react";
import { STATIONS, MOCK, ROUTINE, STEPS, ALL, INFO } from "./data.js";
import { DIAGRAMS } from "./Diagrams.jsx";
import { useProgress } from "./useProgress.js";
import Heatmap from "./Heatmap.jsx";
import AuthPage from "./AuthPage.jsx";
import InfoCard from "./InfoCard.jsx";
import WarmupBar from "./WarmupBar.jsx";
import MockPanel from "./MockPanel.jsx";
import { WARMUPS, WARMUP_START } from "./warmups.js";
import { SubjectSwitch, useSubject } from "./Subject.jsx";
import SqlTrack from "./SqlTrack.jsx";
const Workspace = lazy(() => import("./judge/Workspace.jsx"));
const Visualizer = lazy(() => import("./visualizer/Visualizer.jsx"));

const pad = (n) => String(n).padStart(2, "0");
const MOCK_BTN = { 56: "Start the mock", 57: "Open the 9 Hard problems", 58: "Open the STAR panel", 59: "Open the interviewer sheet" };

const STATUS = {
  local: "Saved in this browser",
  connecting: "Connecting…",
  synced: "Synced to Supabase",
  error: "Sync error — see console",
};

function Top({ n, label }) {
  return (
    <div className="top mono">
      <span><b>@dsa-track</b></span><span>60-Day DSA Route</span><span>{label ?? `${pad(n)} / 08`}</span>
    </div>
  );
}

function Foot({ active, next }) {
  return (
    <div className="foot mono">
      <div className="pager">{STATIONS.map((_, i) => <i key={i} className={i <= active ? "on" : ""} />)}</div>
      <span className="stat">Next station <b>{next}</b> <span className="pink">→</span></span>
    </div>
  );
}

function Problem({ p, done, toggle, hint, onCode, onViz }) {
  const id = "lc" + p[0];
  return (
    <div className={"prob" + (done[id] ? " done" : "")} onClick={() => toggle(id)}>
      <span className="cb" />
      <span className="lc">LC {p[0]}</span>
      <a className="pn" href={`https://leetcode.com/problems/${p[2]}/`} target="_blank" rel="noopener"
         onClick={(e) => e.stopPropagation()}>{p[1]}{hint && <span className="lc-hint">open on LeetCode ↗</span>}</a>
      <span className={"tag " + p[3]}>{p[3]}</span>
      <button className="code-btn mono" title="Solve it here in Python, Java or C" onClick={(e) => { e.stopPropagation(); onCode(p[0]); }}>&lt;/&gt;<span> Code</span></button>
      <button className="code-btn viz-btn mono" title="Watch the solution run line by line" onClick={(e) => { e.stopPropagation(); onViz(p[0]); }}>▶<span> Visualizer</span></button>
    </div>
  );
}

export default function App() {
  const auth = useProgress();
  const [codeLc, setCodeLc] = useState(null);   // which problem is open in the code workspace
  const [vizLc, setVizLc] = useState(null);     // which problem is open in the visualizer
  const [warmId, setWarmId] = useState(null);   // which warm-up is open in the code workspace
  const [mockDay, setMockDay] = useState(null);  // which mock-week panel (56-59) is open
  const [subject, setSubject] = useSubject();
  const { toggle, reset: resetAll, status, user, signOut } = auth;
  // DSA only sees its own progress; SQL items are stored under "sq…" keys in the same table
  const done = useMemo(() => Object.fromEntries(Object.entries(auth.done).filter(([k]) => !k.startsWith("sq"))), [auth.done]);
  const reset = () => { if (confirm("Reset all DSA progress? (SQL progress is kept.)")) resetAll("dsa"); };

  // Supabase is configured → people must log in first
  if (auth.configured && auth.loading) return <div className="splash mono">Loading…</div>;
  if (auth.configured && (!user || auth.recovery)) return <AuthPage {...auth} />;
  if (subject === "sql") return <div key="sql" className="subj-fade"><SqlTrack auth={auth} subject={subject} setSubject={setSubject} /></div>;

  const stDone = (s) => s.probs.filter((p) => done["lc" + p[0]]).length;
  const stComplete = (s, i) =>
    i === 7 ? stDone(s) === 3 && MOCK.slice(2).every((m) => done["d" + m.d]) : stDone(s) === s.probs.length;

  const solved = ALL.filter((p) => done["lc" + p[0]]).length;
  const firstOpen = STATIONS.findIndex((s, i) => !stComplete(s, i));
  const cur = firstOpen < 0 ? 7 : firstOpen;
  const cnt = (d) => {
    const list = ALL.filter((p) => p[3] === d);
    return `${list.filter((p) => done["lc" + p[0]]).length}/${list.length}`;
  };

  const problemList = (i) => (
    <>
      <div className="mono st-ph">Must-do problems</div>
      <div className="st-probs">
        <div className="prob-head mono"><span>✓</span><span className="h-lc">LC</span><span>Problem</span><span className="h-lv">Level</span><span className="h-code" /><span className="h-viz" /></div>
        {STATIONS[i].probs.map((p, n) => <Problem key={p[0]} p={p} done={done} toggle={toggle} hint={n === 0} onCode={setCodeLc} onViz={setVizLc} />)}
      </div>
      {i === 6 && (
        <div className="recipe">
          <div className="mono">The DP recipe · works on all 9</div>
          <div className="r3">
            <div><div className="n">1</div><p><b>Recurse.</b> Write the brute-force recursion. Name the state.</p></div>
            <div><div className="n">2</div><p><b>Memo.</b> Cache each state. That's top-down DP.</p></div>
            <div><div className="n">3</div><p><b>Table.</b> Fill it bottom-up, then cut space if you can.</p></div>
          </div>
        </div>
      )}

    </>
  );

  // overlays: rendered once for the whole app (not once per station page)
  const overlays = (
    <>
    {mockDay && (
      <MockPanel day={mockDay} uid={user?.id ?? "local"} done={done} toggle={toggle}
                 onCode={(lc) => setCodeLc(lc)} onViz={(lc) => setVizLc(lc)} onClose={() => setMockDay(null)} />
    )}

    {warmId && (
      <Suspense fallback={null}>
        <Workspace key={warmId} src="warmups" id={warmId} onClose={() => setWarmId(null)} />
      </Suspense>
    )}

    {vizLc && (
      <Suspense fallback={null}>
        <Visualizer lc={vizLc} solved={!!done["lc" + vizLc]} onSolved={() => { if (!done["lc" + vizLc]) toggle("lc" + vizLc); }} onClose={() => setVizLc(null)} />
      </Suspense>
    )}

    {codeLc && (() => {
      const pr = ALL.find((q) => q[0] === codeLc);
      return (
        <Suspense fallback={null}>
          <Workspace lc={codeLc} diff={pr?.[3]} slug={pr?.[2]} solved={!!done["lc" + codeLc]}
                     onSolved={() => { if (!done["lc" + codeLc]) toggle("lc" + codeLc); }}
                     onClose={() => setCodeLc(null)} />
        </Suspense>
      );
    })()}
    </>
  );

  const mockWeek = (
    <>
      <div className="mono st-ph">Days 54–60</div>
      <p className="sub" style={{ marginBottom: 12 }}>
        The last 3 problems, then you practise the interview itself. Knowing the answer is half of it. Saying it clearly is the other half.
      </p>
      {MOCK.map((m) => {
        if (m.p) {
          const ps = m.p.map((n) => ALL.find((p) => p[0] === n));
          const all = ps.every((p) => done["lc" + p[0]]);
          return (
            <div key={m.d} className={"day" + (all ? " done" : "")} style={{ cursor: "default" }}>
              <div className="dbox"><small>DAY</small><span>{m.d}</span></div>
              <div>
                <h4>{m.h}</h4>
                {m.t && <p>{m.t}</p>}
                <div className="sp">{ps.map((p) => <Problem key={p[0]} p={p} done={done} toggle={toggle} onCode={setCodeLc} onViz={setVizLc} />)}</div>
              </div>
              <span />
            </div>
          );
        }
        const id = "d" + m.d;
        return (
          <div key={m.d} className={"day" + (done[id] ? " done" : "") + (m.d === 60 ? " final" : "")} onClick={() => toggle(id)}>
            <div className="dbox"><small>DAY</small><span>{m.d}</span></div>
            <div>
              <h4>{m.h}</h4><p>{m.t}</p>
              {MOCK_BTN[m.d] && (
                <button className="panel-btn mono" onClick={(e) => { e.stopPropagation(); setMockDay(m.d); }}>{MOCK_BTN[m.d]} →</button>
              )}
            </div>
            <span className="cb" />
          </div>
        );
      })}
    </>
  );

  // one full section per station: explanation + diagram + problems
  const stationPage = (i, body) => {
    const s = STATIONS[i], info = INFO[i], Dg = DIAGRAMS[i];
    const cards = [["What is it?", info.what], ["What is it used for?", info.use],
                   ["Real-life example", info.real], ["Industry example", info.industry]];
    return (
      <section key={s.name} id={"st" + i} className={"slide wide stpage" + (stComplete(s, i) ? " complete" : "")}>
        <Top n={i + 1} />
        <div className="shead mono">
          <span><span className="pink">Station {pad(i + 1)}</span>&nbsp; <span className="d">Days {s.days[0]}–{s.days[1]}</span></span>
          <span className="stat"><b>{stDone(s)}</b> / {s.probs.length} must-do</span>
        </div>
        <h2 className="st-title">{s.name}</h2>
        {s.key && <p className="key"><b>Key idea.</b> {s.key}</p>}

        <div className="st-learn">
          <div className="st-cards">
            {cards.map(([k, v], c) => (
              <InfoCard key={k} title={k} text={v} station={s.name} accent={c === 3} />
            ))}
          </div>
          <figure className="st-diagram">
            <Dg />
            <figcaption className="mono">{info.cap}</figcaption>
          </figure>
        </div>

        {body}
        <Foot active={i} next={i < 7 ? STATIONS[i + 1].name : "Daily routine"} />
      </section>
    );
  };

  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const pct = Math.round((solved / 60) * 100);

  // ---- details card ----
  const lcTimes = Object.entries(done).filter(([k]) => k.startsWith("lc")).map(([, v]) => v).sort();
  const lastSolved = lcTimes[lcTimes.length - 1];
  const lastSeen = user?.last_sign_in_at || new Date().toISOString();
  const allDone = firstOpen < 0;
  const curSt = STATIONS[cur];
  const stationsDone = STATIONS.filter(stComplete).length;
  // first name: from profile name, else the first part of the email ("vishal.s@…" → "Vishal")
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

  // ---- warm-up: where am I, and what is related to the problem before it? ----
  const stationStart = STATIONS.slice(0, cur).reduce((t, st) => t + st.probs.length, 0);
  const firstUnsolved = allDone ? -1 : curSt.probs.findIndex((p) => !done["lc" + p[0]]);
  const idx = stationStart + (firstUnsolved < 0 ? curSt.probs.length : firstUnsolved); // index into ALL of "today's problem"
  const toQ = (lc, primary) => (WARMUPS[lc] || []).map((w, i) => ({ id: `${lc}-${i}`, title: w[0], prompt: w[1], hint: w[2], primary }));
  let wuPool, wuLabel, wuRelName, wuRelLink;
  if (allDone) {
    wuPool = ALL.filter((p) => p[3] === "HARD").map((p) => ({
      id: `hard-${p[0]}`, title: `Re-solve: ${p[1]}`, primary: true,
      prompt: `Solve LC ${p[0]} (${p[1]}) again from scratch. 25-minute timer, talk out loud, no peeking.`,
      hint: "Name the pattern first. Then say the brute force and its Big-O before you optimise.",
    }));
    wuLabel = "Final lap · re-solve a Hard";
  } else if (idx === 0) {
    wuPool = WARMUP_START.map((w, i) => ({ id: `start-${i}`, title: w[0], prompt: w[1], hint: w[2], primary: true }));
    wuLabel = "Getting started · before Two Sum";
  } else {
    const prev = ALL[idx - 1], before = ALL[idx - 2];
    wuPool = [...toQ(prev[0], true), ...(before ? toQ(before[0], false) : [])];
    wuLabel = `Related to LC ${prev[0]} · ${prev[1]}`;
    wuRelName = `LC ${prev[0]}`;
    wuRelLink = `https://leetcode.com/problems/${prev[2]}/`;
  }

  return (
    <div key="dsa" className="subj-fade">
    {/* ---------- landing ---------- */}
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
          <div className="kicker mono">SDE-1 · Product companies · Amazon, Microsoft, Google</div>
          <div className="hero">
            <div className="big60">60</div>
            <div>
              <div className="days">DAYS</div>
              <div className="facts mono">8 Stations<br />1 Pattern at a time<br />2.5 hrs a day</div>
            </div>
          </div>
        </div>
        <div className="lright">
          <h1 className="title">The DSA roadmap for product companies</h1>
          <p className="sub">What to study each day, which problems to solve,<br /><b>and how to practise them. Day 1 to Day 60.</b></p>
          <div className="cta">
            <button className="btn" onClick={() => go("st" + cur)}>
              {solved ? "Continue" : "Start Day 1"} →
            </button>
            <button className="btn ghost" onClick={() => go("route")}>View the route</button>
          </div>
          <div className="lprog mono">
            <span><b>{solved}</b> / 60 solved</span>
            <div className="bar"><i style={{ width: pct + "%" }} /></div>
            <span className="pink">{pct}%</span>
          </div>
        </div>
      </div>

      <div className="htl">
        <div className="htl-labels mono">{STATIONS.map((s) => <span key={s.name}>D{s.days[0]}</span>)}</div>
        <div className="htl-track">
          <div className="htl-fill" style={{ width: `${(cur / 7) * 87.5}%` }} />
          {STATIONS.map((s, i) => (
            <button key={s.name} title={s.name} onClick={() => go("st" + i)}
              className={"node " + (stComplete(s, i) ? "done" : i === cur ? "on" : "")} />
          ))}
        </div>
        <div className="htl-names mono">{STATIONS.map((s, i) => <span key={s.name} onClick={() => go("st" + i)}>{s.short}</span>)}</div>
      </div>

      <button className="scroll mono" onClick={() => go("route")}>Swipe ↓</button>
    </header>

    <div className="wrap">
      {/* 2 · route */}
      <section className="slide wide" id="route">
        <Top label="Route" />
        <div className="kicker mono">The route</div>
        <h2>8 stations. One pattern at a time.</h2>
        <p className="sub">Don't skip ahead. Each station uses the one before it.</p>
        <div className="route">
          {STATIONS.map((s, i) => {
            const d = stDone(s), n = s.probs.length;
            return (
              <div className="rrow" key={s.name} role="button" tabIndex={0} title={`Go to ${s.name}`}
                   onClick={() => go("st" + i)}
                   onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go("st" + i))}>
                <span className={"dot" + (stComplete(s, i) ? " done" : "")} />
                <span className="dr mono">Day {pad(s.days[0])}-{pad(s.days[1])}</span>
                <div className="nmw">
                  <div className="nm">{s.name}</div>
                  <div className="bar"><i style={{ width: `${(d / n) * 100}%` }} /></div>
                </div>
                <span className="ct">{d}/{i === 7 ? "3 + mocks" : n}<i className="go">→</i></span>
              </div>
            );
          })}
        </div>
        <div className="summary mono">
          <span><span className="pink">Must-do</span> + 2 practice a day</span>
          <span className="stat">{cnt("EASY")} Easy · {cnt("MED")} Med · {cnt("HARD")} Hard</span>
        </div>
        <Foot active={cur} next={STATIONS[cur].name} />
      </section>

      {/* activity heat map */}
      <section className="slide wide" id="heatmap">
        <div className="kicker mono">Your activity</div>
        <h2>Consistency heat map</h2>
        <p className="sub" style={{ marginBottom: 22 }}>Every problem or mock-week day you tick adds to that day. Keep the streak alive.</p>
        <div className="act-grid">
          <div className="act-card">
            <div className="mono act-h">Heat map · from 1 Nov</div>
            <Heatmap done={done} />
          </div>

          <div className="act-card prof">
            <div className="mono act-h">Your details</div>
            <div className="prof-top">
              <div className="avatar">{uname[0].toUpperCase()}</div>
              <div>
                <div className="prof-name">{uname}</div>
                <div className="prof-mail">{user?.email || "Saved in this browser"}</div>
              </div>
            </div>
            <div className="prof-solved"><b>{solved}</b><span>/ 60 solved · {pct}%</span></div>
            <div className="bar"><i style={{ width: pct + "%" }} /></div>
            <dl className="prof-list">
              <div>
                <dt className="mono">Current station</dt>
                <dd>{allDone ? "All stations complete ✓" : `${pad(cur + 1)} · ${curSt.name}`}
                  {!allDone && <small>{stDone(curSt)} / {curSt.probs.length} solved · Days {curSt.days[0]}–{curSt.days[1]}</small>}</dd>
              </div>
              <div>
                <dt className="mono">Stations completed</dt>
                <dd>{stationsDone} / 8</dd>
              </div>
              <div>
                <dt className="mono">Easy · Med · Hard</dt>
                <dd>{cnt("EASY")} · {cnt("MED")} · {cnt("HARD")}</dd>
              </div>
              <div>
                <dt className="mono">Last solved</dt>
                <dd>{lastSolved ? fmtDate(lastSolved) : "—"}<small>{lastSolved ? ago(lastSolved) : "nothing solved yet"}</small></dd>
              </div>
              <div>
                <dt className="mono">Last seen</dt>
                <dd>{fmtDate(lastSeen)}<small>{ago(lastSeen)}</small></dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 8 individual station pages */}
      {STATIONS.map((s, i) => stationPage(i, i === 7 ? mockWeek : problemList(i)))}
      {overlays}

      {/* 8 · routine */}
      <section className="slide wide">
        <Top label="Routine" />
        <div className="kicker mono">Every day, day 1 to 53</div>
        <h2>The 2.5-hour routine</h2>
        {ROUTINE.map((r) => (
          <div className="rt" key={r[0]}>
            <div className="t">{r[0]}<small className="mono">{r[1]}</small></div>
            <div><h4>{r[2]}</h4><p>{r[3]}</p></div>
          </div>
        ))}
        <p className="by mono">By day 60: 160+ problems solved, every one in your log</p>
        <div className="steps">
          <div className="mono">Solve every problem out loud, in this order</div>
          <div className="s5">
            {STEPS.map((s) => (
              <div key={s[0]}><span className="node on" style={{ display: "block" }} /><h5>{s[0]}</h5><p>{s[1]}</p></div>
            ))}
          </div>
        </div>
        <Foot active={7} next="Start applying" />
      </section>
    </div>

    {wuPool.length > 0 && (
      <WarmupBar posKey={allDone ? "final" : String(idx)} pool={wuPool} label={wuLabel}
                 relatedName={wuRelName} relatedLink={wuRelLink}
                 onTry={(id) => (id.startsWith("hard-") ? setCodeLc(Number(id.slice(5))) : setWarmId(id))} />
    )}
    </div>
  );
}
