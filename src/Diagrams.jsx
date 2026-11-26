import React, { useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/* Animation driver: returns [ref, step]. Step advances every `ms`     */
/* while the diagram is on screen. With "reduce motion" it stays on    */
/* `staticAt`, a finished-looking frame.                               */
/* ------------------------------------------------------------------ */
export function useStep(n, ms, staticAt) {
  const ref = useRef(null);
  const [s, setS] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setS(staticAt); return; }
    let id = null;
    const stop = () => { clearInterval(id); id = null; };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!id) id = setInterval(() => setS((x) => (x + 1) % n), ms); }
      else stop();
    }, { threshold: 0.25 });
    io.observe(el);
    return () => { io.disconnect(); stop(); };
  }, [n, ms, staticAt]);
  return [ref, s];
}

/* ---------- SVG helpers (colours come from .dg CSS classes) ---------- */
export const Svg = ({ children, h = 200, innerRef }) => (
  <svg ref={innerRef} className="dg" viewBox={`0 0 440 ${h}`} role="img" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" fill="#9a9a9f" />
      </marker>
      <marker id="ahp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" fill="#f0457a" />
      </marker>
    </defs>
    {children}
  </svg>
);
const cls = (base, hot, ring) => base + (hot ? " hot" : "") + (ring ? " ring" : "");
export const Box = ({ x, y, w, h, t, hot, ring, op = 1, r = 6 }) => (
  <g style={{ opacity: op, transition: "opacity .4s" }}>
    <rect className={cls("bx", hot, ring)} x={x} y={y} width={w} height={h} rx={r} />
    {t !== undefined && <text x={x + w / 2} y={y + h / 2}>{t}</text>}
  </g>
);
export const Dot = ({ x, y, t, hot, ring, op = 1, r = 17 }) => (
  <g style={{ opacity: op, transition: "opacity .4s" }}>
    <circle className={cls("bx", hot, ring)} cx={x} cy={y} r={r} />
    <text x={x} y={y}>{t}</text>
  </g>
);
export const Ln = ({ x1, y1, x2, y2, hot, arrow, op = 1 }) => (
  <line className={cls("ln", hot)} x1={x1} y1={y1} x2={x2} y2={y2} style={{ opacity: op }}
        markerEnd={arrow ? `url(#${hot ? "ahp" : "ah"})` : undefined} />
);
export const T = ({ x = 0, y = 0, children, c = "mute", anchor }) => (
  <text className={c} x={x} y={y} style={anchor ? { textAnchor: anchor } : undefined}>{children}</text>
);
// a group that glides to (x, y)
export const Mv = ({ x = 0, y = 0, op = 1, children }) => (
  <g className="mv" style={{ transform: `translate(${x}px, ${y}px)`, opacity: op }}>{children}</g>
);

/* 1 · Arrays & Hashing: each key goes through hash() into a slot */
export function HashDiagram() {
  const [ref, s] = useStep(4, 1500, 3);
  const keys = [["alice", 30, 2], ["bob", 90, 0], ["carol", 150, 4]];
  const slotY = (i) => 8 + i * 37;
  const slotKey = Object.fromEntries(keys.map(([k, , sl], i) => [sl, [k, i]]));
  const cap = s === 0 ? "hash(key) → slot number" : `hash("${keys[s - 1][0]}") → slot ${keys[s - 1][2]}`;
  return (
    <Svg innerRef={ref}>
      {keys.map(([k, y], i) => (
        <g key={k}>
          <Box x={14} y={y} w={80} h={32} t={k} hot={s > i} ring={s === i + 1} />
          <Ln x1={94} y1={y + 16} x2={168} y2={100} arrow hot={s > i} op={s > i ? 1 : 0.4} />
        </g>
      ))}
      <Box x={170} y={66} w={86} h={68} t="hash()" ring={s > 0} />
      {[0, 1, 2, 3, 4].map((i) => {
        const lit = slotKey[i] && s > slotKey[i][1];
        return (
          <g key={i}>
            <T x={430} y={slotY(i) + 16}>{i}</T>
            <Box x={330} y={slotY(i)} w={88} h={32} t={lit ? slotKey[i][0] : ""} hot={lit} />
          </g>
        );
      })}
      {keys.map(([k, , sl], i) => (
        <Ln key={k} x1={256} y1={100} x2={328} y2={slotY(sl) + 16} arrow hot={s > i} op={s > i ? 1 : 0.25} />
      ))}
      <T x={14} y={194} anchor="start" c={s ? "pk" : "mute"}>{cap}</T>
    </Svg>
  );
}

/* 2 · Pointers, Windows & Binary Search: two pointers close in, a window slides, binary search halves */
export function WindowDiagram() {
  const [ref, s] = useStep(12, 1100, 11);
  const k = s % 6; // 6-step loop shared by the window and the binary search

  // two pointers on a sorted array, target 13
  const arr = [1, 2, 4, 7, 9, 11, 14];
  const tps = [
    { l: 0, r: 6, msg: "1 + 14 = 15 is too big → move R left" },
    { l: 0, r: 5, msg: "1 + 11 = 12 is too small → move L right" },
    { l: 1, r: 5, msg: "2 + 11 = 13 → found the pair!" },
    { l: 1, r: 5, msg: "2 + 11 = 13 → found the pair!" },
  ];
  const tp = tps[Math.floor(s / 3)];
  const px = (i) => 66 + i * 44 + 21;
  const tpFound = Math.floor(s / 3) >= 2;

  // sliding window
  const a = [2, 1, 5, 1, 3, 2, 7, 4];
  // binary search for 9
  const v = [1, 3, 5, 7, 9, 11, 13];
  const states = [{ lo: 0, hi: 6, mid: 3 }, { lo: 0, hi: 6, mid: 3 }, { lo: 4, hi: 6, mid: 5 },
                  { lo: 4, hi: 6, mid: 5 }, { lo: 4, hi: 4, mid: 4 }, { lo: 4, hi: 4, mid: 4 }];
  const { lo, hi, mid } = states[k];
  const found = lo === hi;

  return (
    <Svg innerRef={ref} h={324}>
      {/* A · two pointers */}
      <T x={14} y={14} anchor="start">two pointers · find a pair = 13</T>
      <T x={430} y={14} anchor="end" c="pk">{arr[tp.l]} + {arr[tp.r]} = {arr[tp.l] + arr[tp.r]}</T>
      {arr.map((x, i) => (
        <Box key={i} x={66 + i * 44} y={28} w={42} h={36} t={x}
             hot={i === tp.l || i === tp.r} op={i >= tp.l && i <= tp.r ? 1 : 0.25} />
      ))}
      <Mv x={px(tp.l)} y={0}><T y={76} c="pk">▲</T><T y={91} c="pk">L</T></Mv>
      <Mv x={px(tp.r)} y={0}><T y={76} c="pk">▲</T><T y={91} c="pk">R</T></Mv>
      <T x={14} y={108} anchor="start" c={tpFound ? "pk" : "mute"}>{tp.msg}</T>

      {/* B · sliding window */}
      <g transform="translate(0 124)">
        <T x={14} y={14} anchor="start">sliding window (size 3)</T>
        <T x={430} y={14} anchor="end" c="pk">sum = {a[k] + a[k + 1] + a[k + 2]}</T>
        {a.map((x, i) => <Box key={i} x={44 + i * 44} y={28} w={42} h={36} t={x} hot={i >= k && i <= k + 2} />)}
        <Mv x={k * 44}><rect className="bx ring" x={41} y={25} width={137} height={42} rx={8} /></Mv>
        <Mv x={44 + k * 44 + 21} y={82}><T c="pk">L</T></Mv>
        <Mv x={44 + (k + 2) * 44 + 21} y={82}><T c="pk">R</T></Mv>
      </g>

      {/* C · binary search */}
      <g transform="translate(0 124)">
        <T x={14} y={112} anchor="start">binary search for 9</T>
        {v.map((x, i) => (
          <Box key={i} x={66 + i * 44} y={136} w={42} h={36} t={x} hot={i === mid} op={i >= lo && i <= hi ? 1 : 0.25} />
        ))}
        <Mv x={px(mid)} y={126}><T c="pk">{found ? "found 9!" : "mid"}</T></Mv>
        <Mv x={px(lo)} y={188}><T>{found ? "lo = hi" : "lo"}</T></Mv>
        <Mv x={px(hi)} y={188} op={found ? 0 : 1}><T>hi</T></Mv>
      </g>
    </Svg>
  );
}

/* 3 · Linked list (walk the chain) & Stack (push / pop) */
export function ListStackDiagram() {
  const [ref, s] = useStep(12, 900, 2);
  const nodes = ["A", "B", "C"];
  const ops = [[1, "push 1"], [2, "push 2"], [3, "push 3"], [2, "pop → 3"], [1, "pop → 2"], [0, "pop → 1"]];
  const [count, label] = ops[s % 6];
  const cur = s % 4; // 0..2 = node, 3 = null
  return (
    <Svg innerRef={ref}>
      <T x={14} y={20} anchor="start">linked list</T>
      <T x={14} y={52} anchor="start">head</T>
      {nodes.map((n, i) => (
        <g key={n}>
          <Box x={14 + i * 92} y={64} w={52} h={36} t={n} hot={cur === i} />
          <Box x={66 + i * 92} y={64} w={24} h={36} t="•" />
          {i < 2 && <Ln x1={78 + i * 92} y1={82} x2={106 + i * 92} y2={82} arrow hot={cur === i + 1} />}
        </g>
      ))}
      <Ln x1={254} y1={82} x2={282} y2={82} arrow hot={cur === 3} />
      <T x={300} y={82} c={cur === 3 ? "pk" : "mute"}>null</T>
      <T x={14} y={130} anchor="start">{cur === 3 ? "reached the end (null)" : `visiting ${nodes[cur]}, follow its pointer`}</T>

      <T x={372} y={12}>stack (LIFO)</T>
      <Ln x1={372} y1={26} x2={372} y2={48} arrow />
      {[["1", 128], ["2", 90], ["3", 52]].map(([val, y], j) => {
        const on = j < count;
        return (
          <g key={val} className="mv" style={{ opacity: on ? 1 : 0, transform: `translateY(${on ? 0 : -16}px)` }}>
            <Box x={332} y={y} w={80} h={32} t={val} hot={j === count - 1} />
          </g>
        );
      })}
      <T x={436} y={184} anchor="end" c="pk">{label}</T>
    </Svg>
  );
}

/* 4 · Trees & BST: search for 6 */
export function TreeDiagram() {
  const [ref, s] = useStep(5, 1200, 3);
  const caps = ["find 6 in the tree", "6 < 8 → go left", "6 > 3 → go right", "6 = 6 → found!", "6 = 6 → found!"];
  return (
    <Svg innerRef={ref}>
      <Ln x1={220} y1={34} x2={120} y2={94} hot={s >= 2} />
      <Ln x1={220} y1={34} x2={320} y2={94} />
      <Ln x1={120} y1={94} x2={70} y2={154} />
      <Ln x1={120} y1={94} x2={170} y2={154} hot={s >= 3} />
      <Ln x1={320} y1={94} x2={370} y2={154} />
      <Dot x={220} y={34} t="8" hot={s >= 1} /><Dot x={120} y={94} t="3" hot={s >= 2} /><Dot x={320} y={94} t="10" />
      <Dot x={70} y={154} t="1" /><Dot x={170} y={154} t="6" hot={s >= 3} /><Dot x={370} y={154} t="14" />
      <T x={14} y={20} anchor="start">root</T>
      <T x={430} y={190} anchor="end">left &lt; node &lt; right</T>
      <T x={14} y={190} anchor="start" c={s ? "pk" : "mute"}>{caps[s]}</T>
    </Svg>
  );
}

/* 5 · Heaps (insert + bubble up) & Intervals (merge) */
export function HeapDiagram() {
  const [ref, s] = useStep(6, 1500, 3);
  const k = Math.min(s, 3);
  const pos = [[100, 44], [52, 100], [148, 100], [26, 156], [78, 156], [122, 156]];
  const layouts = [[1, 3, 2, 7, 5, null], [1, 3, 2, 7, 5, 0], [1, 3, 0, 7, 5, 2], [0, 3, 1, 7, 5, 2]];
  const hotIdx = [-1, 5, 2, 0][k];
  const caps = ["smallest is always on top", "insert 0 at the bottom", "0 < 2 → swap up", "0 < 1 → swap up. 0 is on top"];
  const tokens = [1, 3, 2, 7, 5, 0];
  const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]];
  return (
    <Svg innerRef={ref}>
      <T x={100} y={12}>min-heap</T>
      {edges.map(([a, b]) => (
        <Ln key={a + "-" + b} x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]} op={b === 5 && k === 0 ? 0 : 1} />
      ))}
      {tokens.map((val) => {
        const idx = layouts[k].indexOf(val);
        const [x, y] = idx >= 0 ? pos[idx] : pos[5];
        return (
          <Mv key={val} x={x} y={y} op={idx >= 0 ? 1 : 0}>
            <Dot x={0} y={0} t={val} hot={idx === hotIdx} r={16} />
          </Mv>
        );
      })}
      <T x={100} y={190} c={k ? "pk" : "mute"}>{caps[k]}</T>

      <T x={330} y={12}>intervals</T>
      <Box x={220} y={30} w={90} h={22} t="1–4" r={4} ring={s === 1} />
      <Box x={270} y={60} w={90} h={22} t="3–6" r={4} ring={s === 1} />
      <Box x={390} y={90} w={44} h={22} t="8–9" r={4} />
      <Ln x1={220} y1={124} x2={434} y2={124} />
      <g style={{ opacity: s >= 2 ? 1 : 0, transition: "opacity .4s" }}><T x={330} y={142}>merged</T></g>
      <Box x={220} y={156} w={140} h={22} t="1–6" hot r={4} op={s >= 2 ? 1 : 0} />
      <Box x={390} y={156} w={44} h={22} t="8–9" hot r={4} op={s >= 3 ? 1 : 0} />
    </Svg>
  );
}

/* 6 · Graphs: path lights up A → B → D → F */
export function GraphDiagram() {
  const [ref, s] = useStep(6, 1200, 5);
  const n = { A: [50, 100], B: [140, 38], C: [140, 162], D: [250, 100], E: [350, 38], F: [390, 130] };
  const edges = [["A", "B", 2], ["A", "C", 99], ["B", "D", 3], ["C", "D", 99], ["D", "E", 99], ["D", "F", 4], ["E", "F", 99]];
  const lit = { A: 1, B: 2, D: 3, F: 4 };
  const caps = ["start at A", "A is visited", "next: visit B", "next: visit D", "reach F", "shortest path: A → B → D → F"];
  return (
    <Svg innerRef={ref}>
      {edges.map(([a, b, at]) => (
        <Ln key={a + b} x1={n[a][0]} y1={n[a][1]} x2={n[b][0]} y2={n[b][1]} hot={s >= at} />
      ))}
      {Object.entries(n).map(([k, [x, y]]) => <Dot key={k} x={x} y={y} t={k} hot={lit[k] && s >= lit[k]} />)}
      <T x={14} y={190} anchor="start" c={s ? "pk" : "mute"}>{caps[s]}</T>
    </Svg>
  );
}

/* 7 · Backtracking & DP: the call tree builds up, then memo removes repeats */
export function DpDiagram() {
  const [ref, s] = useStep(12, 750, 10);
  const p = { f4: [220, 24], f3: [140, 72], f2a: [300, 72], f2b: [100, 120], f1a: [180, 120], f1b: [260, 120], f0a: [340, 120], f1c: [70, 168], f0b: [130, 168] };
  const e = [["f4", "f3"], ["f4", "f2a"], ["f3", "f2b"], ["f3", "f1a"], ["f2a", "f1b"], ["f2a", "f0a"], ["f2b", "f1c"], ["f2b", "f0b"]];
  const lab = { f4: "f(4)", f3: "f(3)", f2a: "f(2)", f2b: "f(2)", f1a: "f(1)", f1b: "f(1)", f0a: "f(0)", f1c: "f(1)", f0b: "f(0)" };
  const order = ["f4", "f3", "f2b", "f1c", "f0b", "f1a", "f2a", "f1b", "f0a"]; // call order
  const shown = (k) => order.indexOf(k) < s;
  const cached = (k) => s === 11 && (k === "f1b" || k === "f0a");
  const op = (k) => (!shown(k) ? 0 : cached(k) ? 0.15 : 1);
  return (
    <Svg innerRef={ref}>
      {e.map(([a, b]) => (
        <Ln key={a + b} x1={p[a][0]} y1={p[a][1] + 11} x2={p[b][0]} y2={p[b][1] - 11} op={op(b)} />
      ))}
      {Object.entries(p).map(([k, [x, y]]) => (
        <Box key={k} x={x - 27} y={y - 12} w={54} h={24} t={lab[k]} r={12} op={op(k)}
             hot={s >= 10 && k.startsWith("f2")} />
      ))}
      <T x={14} y={192} anchor="start" c={s >= 10 ? "pk" : "mute"}>
        {s < 10 ? "brute force: the same calls repeat" : s === 10 ? "f(2) is solved twice" : "memo: reuse the cached f(2)"}
      </T>
    </Svg>
  );
}

/* 8 · Trie: insert tea, ten, to, dog, then search a prefix */
export function TrieDiagram() {
  const [ref, s] = useStep(6, 1300, 4);
  const n = { r: [220, 24], t: [130, 74], d: [330, 74], e: [80, 124], o1: [180, 124], o2: [330, 124], a: [50, 172], n: [110, 172], g: [330, 172] };
  const lab = { r: "•", t: "t", d: "d", e: "e", o1: "o", o2: "o", a: "a", n: "n", g: "g" };
  const edges = [["r", "t"], ["r", "d"], ["t", "e"], ["t", "o1"], ["d", "o2"], ["e", "a"], ["e", "n"], ["o2", "g"]];
  const words = [["tea", ["t", "e", "a"]], ["ten", ["t", "e", "n"]], ["to", ["t", "o1"]], ["dog", ["d", "o2", "g"]]];
  const ends = { a: 0, n: 1, o1: 2, g: 3 };               // which word finishes at each node
  const done = Math.min(s, 4);
  const vis = new Set(["r"]);
  words.slice(0, done).forEach(([, path]) => path.forEach((x) => vis.add(x)));
  const cur = s >= 1 && s <= 4 ? words[s - 1][1] : [];
  const prefix = s === 5;
  const inPrefix = (k) => ["t", "e", "a", "n"].includes(k);
  const op = (k) => (!vis.has(k) ? 0.12 : prefix && !inPrefix(k) && k !== "r" ? 0.3 : 1);
  const cap = s === 0 ? "insert words one by one" : s <= 4 ? `insert "${words[s - 1][0]}"` : 'search prefix "te" → tea, ten';
  return (
    <Svg innerRef={ref}>
      {edges.map(([a, b]) => (
        <Ln key={a + b} x1={n[a][0]} y1={n[a][1]} x2={n[b][0]} y2={n[b][1]} op={op(b)} hot={cur.includes(b) || (prefix && inPrefix(b))} />
      ))}
      {Object.entries(n).map(([k, [x, y]]) => (
        <Dot key={k} x={x} y={y} t={lab[k]} r={15} op={op(k)}
             hot={k in ends && ends[k] < done && (!prefix || k === "a" || k === "n")}
             ring={cur.includes(k) || (prefix && (k === "t" || k === "e"))} />
      ))}
      <T x={140} y={190} anchor="start" c={s ? "pk" : "mute"}>{cap}</T>
      <T x={300} y={20} anchor="start">root</T>
    </Svg>
  );
}

export const DIAGRAMS = [HashDiagram, WindowDiagram, ListStackDiagram, TreeDiagram, HeapDiagram, GraphDiagram, DpDiagram, TrieDiagram];
