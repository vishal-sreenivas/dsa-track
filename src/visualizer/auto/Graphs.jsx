// SVG drawings for trees (binary trees, tries) and graphs.
import React from "react";
import { isRef, nodeLabel } from "./values.js";

function varLabels(vars, id) {
  return Object.entries(vars).filter(([, v]) => isRef(v) && v.$ref === id).map(([k]) => k.replace(/^self\./, ""));
}

export function TreeView({ tree, vars, heap, colorOf }) {
  const { nodes, edges, binary } = tree;
  if (!nodes.length) return null;
  const maxX = Math.max(...nodes.map((n) => n.x)), maxD = Math.max(...nodes.map((n) => n.depth));
  const gx = Math.max(30, Math.min(64, 560 / (maxX + 1))), gy = 62, R = Math.min(17, gx * 0.42);
  const W = (maxX + 1) * gx + 20, H = (maxD + 1) * gy + 30;
  const pos = Object.fromEntries(nodes.map((n) => [n.id, { x: 10 + n.x * gx + gx / 2, y: 22 + n.depth * gy }]));
  return (
    <div className="av-sec">
      <div className="av-name mono">{tree.name}<i> · {nodes.length} node{nodes.length === 1 ? "" : "s"}</i></div>
      <div className="av-svg-wrap">
        <svg className="av-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`${tree.name} diagram`}>
          {edges.map(([a, b, label]) => (
            <g key={a + "-" + b}>
              <line x1={pos[a].x} y1={pos[a].y} x2={pos[b].x} y2={pos[b].y} className="av-edge" />
              {label && <text x={(pos[a].x + pos[b].x) / 2 + 6} y={(pos[a].y + pos[b].y) / 2} className="av-elabel">{label}</text>}
            </g>
          ))}
          {nodes.map((n) => {
            const names = varLabels(vars, n.id);
            const o = n.o;
            const marked = !binary && (o.end === true || (o.word != null && o.word !== false));
            const text = binary || "val" in o ? nodeLabel({ $ref: n.id }, heap).replace(/^\(|\)$/g, "") : marked ? "✓" : "";
            const color = names.length ? colorOf(names[0], 0) : null;
            return (
              <g key={n.id} transform={`translate(${pos[n.id].x},${pos[n.id].y})`}>
                <circle r={R} className={"av-node" + (color ? " on-" + color : "") + (marked ? " end" : "")} />
                <text className="av-ntext" dy="0.35em" style={{ fontSize: Math.max(9, R * 0.75) }}>{text}</text>
                {names.length > 0 && (binary
                  ? <text className={"av-nvar " + color} y={R + 13}>{names.slice(0, 2).join(",")}</text>
                  : <text className={"av-nvar side " + color} x={R + 5} dy="0.35em">{names.slice(0, 2).join(",")}</text>)}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function GraphView({ graph, vars, heap, colorOf }) {
  const { nodes, edges } = graph;
  const N = nodes.length, Rr = Math.max(60, Math.min(130, N * 22)), C = Rr + 30;
  const pos = Object.fromEntries(nodes.map((id, i) => [id, { x: C + Rr * Math.cos((2 * Math.PI * i) / N - Math.PI / 2), y: C + Rr * Math.sin((2 * Math.PI * i) / N - Math.PI / 2) }]));
  const drawn = new Set();
  return (
    <div className="av-sec">
      <div className="av-name mono">{graph.name}<i> · {N} node{N === 1 ? "" : "s"}</i></div>
      <div className="av-svg-wrap">
        <svg className="av-svg" viewBox={`0 0 ${2 * C} ${2 * C}`} width={2 * C} height={2 * C} role="img" aria-label="graph diagram">
          {edges.map(([a, b]) => {
            const k = a < b ? a + "-" + b : b + "-" + a;
            if (drawn.has(k) || !pos[a] || !pos[b]) return null;
            drawn.add(k);
            return <line key={k} x1={pos[a].x} y1={pos[a].y} x2={pos[b].x} y2={pos[b].y} className="av-edge" />;
          })}
          {nodes.map((id) => {
            const names = varLabels(vars, id);
            const color = names.length ? colorOf(names[0], 0) : null;
            return (
              <g key={id} transform={`translate(${pos[id].x},${pos[id].y})`}>
                <circle r={17} className={"av-node" + (color ? " on-" + color : "")} />
                <text className="av-ntext" dy="0.35em">{nodeLabel({ $ref: id }, heap).replace(/^\(|\)$/g, "")}</text>
                {names.length > 0 && <text className={"av-nvar " + color} y={30}>{names.slice(0, 2).join(",")}</text>}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
