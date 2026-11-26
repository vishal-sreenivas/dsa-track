import React from "react";
import { Svg, Box, Dot, Ln, T, Mv, useStep } from "../Diagrams.jsx";

/* 1 · Foundations: rows flow through FROM → WHERE → GROUP BY → SELECT */
export function QueryFlowDiagram() {
  const [ref, s] = useStep(5, 1500, 3);
  const rows = [["Eng", "Asha", 90], ["Eng", "Ben", 30], ["Sales", "Cara", 50], ["Sales", "Dev", 35], ["HR", "Eli", 60], ["Eng", "Fay", 70]];
  const keep = (r) => r[2] > 40;
  const chips = ["FROM", "WHERE", "GROUP BY", "SELECT"];
  const groups = [["Eng", 2], ["Sales", 1], ["HR", 1]];
  const caps = ["FROM employees: 6 rows", "WHERE salary > 40: 2 rows dropped", "GROUP BY dept: 4 rows → 3 groups", "SELECT dept, COUNT(*) → the result", "SELECT dept, COUNT(*) → the result"];
  return (
    <Svg innerRef={ref}>
      {chips.map((c, i) => <Box key={c} x={14 + i * 106} y={6} w={98} h={22} t={c} r={4} hot={Math.min(s, 3) === i} />)}
      {rows.map((r, i) => {
        const dropped = s >= 1 && !keep(r);
        return (
          <g key={i} style={{ opacity: dropped ? 0.15 : 1, transition: "opacity .45s" }}>
            <Box x={14} y={40 + i * 24} w={196} h={20} r={4} hot={s === 1 && keep(r)} />
            <T x={22} y={50 + i * 24} anchor="start">{r[0]}</T>
            <T x={80} y={50 + i * 24} anchor="start">{r[1]}</T>
            <T x={196} y={50 + i * 24} anchor="end">{r[2]}k</T>
          </g>
        );
      })}
      {groups.map(([g, n], i) => (
        <g key={g} style={{ opacity: s >= 2 ? 1 : 0, transition: "opacity .5s" }}>
          <Box x={290} y={64 + i * 36} w={130} h={28} r={5} hot={s >= 3} ring={s === 2} />
          <T x={300} y={78 + i * 36} anchor="start" c="mute">{g}</T>
          <T x={410} y={78 + i * 36} anchor="end">{s >= 3 ? n : "…"}</T>
        </g>
      ))}
      <Ln x1={212} y1={110} x2={286} y2={110} arrow hot={s >= 2} op={s >= 2 ? 1 : 0.25} />
      <T x={14} y={192} anchor="start" c={s ? "pk" : "mute"}>{caps[s]}</T>
    </Svg>
  );
}

/* 2 · Joins: INNER keeps matches, LEFT also keeps the lonely customer */
export function JoinDiagram() {
  const [ref, s] = useStep(4, 1600, 2);
  const cust = ["Asha", "Ben", "Cara", "Dev"];
  const ords = [["o1", 0], ["o2", 0], ["o3", 1], ["o4", 2], ["o5", 2]];
  const cy = (i) => 36 + i * 38, oy = (j) => 28 + j * 30;
  const inner = s >= 1, left = s >= 2;
  const caps = ["customers and orders, linked by customer id", "INNER JOIN: only matching rows", "LEFT JOIN: Dev has no order, kept with NULL", "LEFT JOIN: Dev has no order, kept with NULL"];
  return (
    <Svg innerRef={ref}>
      <T x={14} y={12} anchor="start">customers</T>
      <T x={426} y={12} anchor="end">orders</T>
      {ords.map(([o, c], j) => <Ln key={o} x1={104} y1={cy(c) + 15} x2={336} y2={oy(j) + 12} hot={inner} op={inner ? 1 : 0.5} />)}
      {cust.map((c, i) => <Box key={c} x={14} y={cy(i)} w={90} h={30} t={c} hot={inner && i < 3} ring={left && i === 3} />)}
      {ords.map(([o], j) => <Box key={o} x={336} y={oy(j)} w={90} h={24} t={o} hot={inner} />)}
      <g style={{ opacity: left ? 1 : 0, transition: "opacity .5s" }}>
        <T x={220} y={cy(3) + 15} c="pk">Dev → NULL</T>
      </g>
      <T x={14} y={192} anchor="start" c={s ? "pk" : "mute"}>{caps[s]}</T>
    </Svg>
  );
}

/* 3 · Windows: a growing frame produces a running total, every row is kept */
export function WindowSumDiagram() {
  const [ref, s] = useStep(6, 1100, 4);
  const v = [10, 20, 30, 40, 50];
  const k = Math.min(s, 4);
  const run = v.map((_, i) => v.slice(0, i + 1).reduce((a, b) => a + b, 0));
  const x = (i) => 20 + i * 82;
  return (
    <Svg innerRef={ref}>
      <T x={14} y={20} anchor="start">value</T>
      {v.map((n, i) => <Box key={i} x={x(i)} y={34} w={66} h={34} t={n} hot={i === k} op={i <= k ? 1 : 0.35} />)}
      <Mv x={0}><rect className="bx ring" x={x(0) - 5} y={29} width={x(k) + 76 - x(0)} height={44} rx={9} style={{ transition: "width .6s ease" }} /></Mv>
      <T x={14} y={108} anchor="start">SUM(value) OVER (ORDER BY …)</T>
      {run.map((n, i) => <Box key={i} x={x(i)} y={122} w={66} h={34} t={i <= k ? n : ""} hot={i === k} op={i <= k ? 1 : 0.25} />)}
      {v.map((_, i) => <Ln key={i} x1={x(i) + 33} y1={68} x2={x(i) + 33} y2={122} arrow hot={i === k} op={i <= k ? 0.8 : 0.15} />)}
      <T x={14} y={186} anchor="start" c="pk">{`row ${k + 1}: window = first ${k + 1} row${k ? "s" : ""} → ${run[k]}`}</T>
      <T x={426} y={186} anchor="end">GROUP BY would give 1 row</T>
    </Svg>
  );
}

/* 4 · Indexes: a full scan reads row after row, the index walks a tree */
export function IndexDiagram() {
  const [ref, s] = useStep(8, 900, 6);
  const target = 5; // row index being looked up (id 6)
  const reads = Math.min(s, target);
  const found = s >= target;
  return (
    <Svg innerRef={ref}>
      <T x={14} y={12} anchor="start">full scan</T>
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <Box x={14} y={24 + i * 20} w={120} h={17} r={3} t={`id ${i + 1}`} hot={i === reads && s <= target + 1 && s > 0} ring={found && i === target} op={i <= reads ? 1 : 0.4} />
        </g>
      ))}
      <T x={150} y={100} anchor="start" c={found ? "pk" : "mute"}>{`${reads + 1} reads`}</T>

      <T x={316} y={12}>index (B-tree)</T>
      <Ln x1={316} y1={42} x2={262} y2={88} hot={false} /><Ln x1={316} y1={42} x2={370} y2={88} hot={s >= 2} />
      <Ln x1={262} y1={88} x2={236} y2={146} /><Ln x1={370} y1={88} x2={338} y2={146} hot={s >= 4} /><Ln x1={370} y1={88} x2={404} y2={146} />
      <Box x={284} y={30} w={64} h={24} t="id ≤ 4 ?" hot={s >= 1} r={5} />
      <Box x={238} y={76} w={48} h={24} t="1–4" r={5} /><Box x={346} y={76} w={48} h={24} t="5–8" hot={s >= 3} r={5} />
      <Box x={212} y={134} w={48} h={24} t="1–2" r={5} op={0.5} /><Box x={314} y={134} w={48} h={24} t="5–6" hot={s >= 5} ring={s >= 6} r={5} />
      <Box x={380} y={134} w={48} h={24} t="7–8" r={5} op={0.5} />
      <T x={316} y={176} c={s >= 5 ? "pk" : "mute"}>{s >= 5 ? "3 steps" : "walking down…"}</T>
      <T x={14} y={192} anchor="start" c="mute">find id = 6</T>
    </Svg>
  );
}

/* 5 · Interview patterns: gaps and islands (date − row number) */
export function IslandsDiagram() {
  const [ref, s] = useStep(5, 1500, 4);
  const days = [1, 2, 3, 5, 6, 9];
  const grp = days.map((d, i) => d - (i + 1)); // 0 0 0 1 1 3
  const x = (i) => 58 + i * 58;
  const caps = ["active days for one user", "number the rows: ROW_NUMBER()", "day − row number", "same value = same streak (island)", "3 islands: 1–3, 5–6, 9"];
  const hotOf = (g) => (s >= 3 ? (g === 0 ? "hot" : g === 1 ? "ring" : "") : "");
  return (
    <Svg innerRef={ref}>
      <T x={14} y={34} anchor="start">day</T><T x={14} y={84} anchor="start">rn</T><T x={14} y={134} anchor="start">d−rn</T>
      {days.map((d, i) => (
        <g key={i}>
          <Box x={x(i)} y={20} w={48} h={30} t={d} hot={s >= 3 && grp[i] === 0} ring={s >= 3 && grp[i] === 1} />
          <g style={{ opacity: s >= 1 ? 1 : 0, transition: "opacity .5s" }}><Box x={x(i)} y={70} w={48} h={30} t={i + 1} /></g>
          <g style={{ opacity: s >= 2 ? 1 : 0, transition: "opacity .5s" }}><Box x={x(i)} y={120} w={48} h={30} t={grp[i]} hot={s >= 3 && grp[i] === 0} ring={s >= 3 && grp[i] === 1} /></g>
        </g>
      ))}
      <T x={14} y={186} anchor="start" c={s ? "pk" : "mute"}>{caps[s]}</T>
    </Svg>
  );
}

/* 6 · Practical SQL: tables link through foreign keys, then the load is validated */
export function SchemaDiagram() {
  const [ref, s] = useStep(5, 1500, 4);
  const tbl = (x, name, f1, f2, on, hot) => (
    <g style={{ opacity: on ? 1 : 0, transition: "opacity .5s" }}>
      <Box x={x} y={36} w={112} h={22} t={name} hot={hot} r={4} />
      <Box x={x} y={58} w={112} h={50} r={4} />
      <T x={x + 10} y={74} anchor="start">{f1}</T><T x={x + 10} y={94} anchor="start">{f2}</T>
    </g>
  );
  return (
    <Svg innerRef={ref}>
      {tbl(10, "customers", "🔑 id", "name", true, s === 0)}
      {tbl(164, "orders", "🔑 id", "customer_id →", s >= 1, s === 1)}
      {tbl(318, "order_items", "order_id →", "product, qty", s >= 2, s === 2)}
      <g style={{ opacity: s >= 1 ? 1 : 0, transition: "opacity .5s" }}><Ln x1={122} y1={84} x2={162} y2={84} arrow hot /></g>
      <g style={{ opacity: s >= 2 ? 1 : 0, transition: "opacity .5s" }}><Ln x1={276} y1={84} x2={316} y2={84} arrow hot /></g>
      <g style={{ opacity: s >= 3 ? 1 : 0, transition: "opacity .5s" }}>
        <Box x={10} y={134} w={420} h={32} r={6} ring />
        <T x={22} y={150} anchor="start" c="pk">{s >= 4 ? "rows in = rows out ✓   orphans = 0 ✓   NULL keys = 0 ✓" : "validate the load: count rows"}</T>
      </g>
      <T x={14} y={192} anchor="start" c={s ? "pk" : "mute"}>{["model the entities", "orders point at a customer", "items point at an order", "after loading, check the numbers", "validation passed"][s]}</T>
    </Svg>
  );
}

/* 7 · Advanced application: where does the time go in a query plan? */
export function PlanDiagram() {
  const [ref, s] = useStep(7, 1200, 6);
  const nodes = ["Scan", "Filter", "Join", "Group", "Sort"];
  const cost = [20, 8, 74, 22, 14];
  const x = (i) => 12 + i * 84;
  const done = Math.min(s, 5);
  return (
    <Svg innerRef={ref}>
      {nodes.map((n, i) => (
        <g key={n}>
          <Box x={x(i)} y={22} w={72} h={34} t={n} hot={s === i} ring={s >= 5 && i === 2} />
          {i < 4 && <Ln x1={x(i) + 72} y1={39} x2={x(i + 1)} y2={39} arrow hot={s > i} op={s > i ? 1 : 0.35} />}
          <g style={{ opacity: s > i ? 1 : 0, transition: "opacity .5s" }}>
            <rect className={"bx" + (s >= 5 && i === 2 ? " hot" : "")} x={x(i) + 20} y={150 - cost[i]} width={32} height={cost[i]} rx={3} />
            <text x={x(i) + 36} y={140 - cost[i]} className={s >= 5 && i === 2 ? "pk" : "mute"}>{cost[i]}%</text>
          </g>
        </g>
      ))}
      <Mv x={x(Math.min(s, 4)) + 36} y={0} op={s < 5 ? 1 : 0}><circle cx={0} cy={70} r={5} fill="#f0457a" /></Mv>
      <Ln x1={12} y1={152} x2={428} y2={152} />
      <T x={14} y={186} anchor="start" c={s >= 5 ? "pk" : "mute"}>{s >= 5 ? "Join takes 74% of the time → fix that first" : `rows flow through: ${nodes[Math.min(s, 4)]}`}</T>
    </Svg>
  );
}

/* 8 · Mock week: the five-step routine against a timer */
export function MockDiagram() {
  const [ref, s] = useStep(6, 1300, 5);
  const steps = ["Understand", "Tables", "Build", "Validate", "Explain"];
  const k = Math.min(s, 5);
  return (
    <Svg innerRef={ref}>
      {steps.map((n, i) => (
        <g key={n}>
          <Box x={10 + i * 84} y={34} w={76} h={44} t={n} hot={k === i} ring={k > i} />
          <T x={48 + i * 84} y={96} c={k >= i ? "pk" : "mute"}>{i + 1}</T>
          {i < 4 && <Ln x1={86 + i * 84} y1={56} x2={94 + i * 84} y2={56} arrow hot={k > i} />}
        </g>
      ))}
      <T x={14} y={128} anchor="start">45:00 timer</T>
      <rect className="bx" x={10} y={140} width={420} height={14} rx={7} />
      <rect className="bx hot" x={10} y={140} width={Math.max(14, (420 * Math.min(k + 1, 5)) / 5)} height={14} rx={7} style={{ transition: "width .7s ease" }} />
      <T x={14} y={186} anchor="start" c="pk">{k >= 5 ? "explained out loud ✓" : `step ${k + 1}: ${steps[k].toLowerCase()}`}</T>
    </Svg>
  );
}

export const SQL_DIAGRAMS = [QueryFlowDiagram, JoinDiagram, WindowSumDiagram, IndexDiagram, IslandsDiagram, SchemaDiagram, PlanDiagram, MockDiagram];
