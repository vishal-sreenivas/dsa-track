// Building blocks shared by problem renderers. Every position is computed
// from the cell index, so pointers and outlines can slide with CSS transitions.
import React, { useLayoutEffect, useRef, useState } from "react";

export const isInt = (v) => Number.isInteger(v);
export const inRange = (i, arr) => isInt(i) && i >= 0 && i < (arr?.length ?? 0);
export const shown = (c) => (c === " " ? "␣" : String(c));

/** Cell geometry that fits `n` cells into the container width. */
export function useCells(n, { max = 52, min = 16, gap = 8 } = {}) {
  const ref = useRef(null);
  const [w, setW] = useState(560);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const count = Math.max(n, 1);
  const g = count > 14 ? Math.max(3, gap - 4) : gap;
  const size = Math.max(min, Math.min(max, Math.floor((w - 16 - (count - 1) * g) / count)));
  return { ref, size, gap: g, x: (i) => i * (size + g), width: count * size + (count - 1) * g };
}

/** "label = value", value in yellow with a pop whenever it changes. */
export function Headline({ label, value, tone }) {
  return (
    <div className="viz-head">
      {label} = <span key={String(value)} className={"viz-num pop " + (tone || "")}>{String(value)}</span>
    </div>
  );
}

/**
 * Row of character boxes.
 * cells:    [{ text, cls }]
 * frame:    { from, to, tone } outline around a window, or null
 * pointers: [{ i, label, color, arrow }]
 */
export function CharTrack({ cells, frame, pointers = [], links = false, gap = 8 }) {
  const g = useCells(cells.length, { gap });
  const font = Math.max(11, Math.round(g.size * 0.42));
  const pad = Math.max(4, Math.round(g.size * 0.12));
  const hasArrow = pointers.some((p) => p.arrow);
  // two pointers on the same cell: nudge them apart
  const at = {};
  pointers.forEach((p) => { if (isInt(p.i)) at[p.i] = (at[p.i] || 0) + 1; });
  const seen = {};
  const stack = Math.max(1, ...Object.values(at));
  const extra = stack > 2 || (stack === 2 && pointers.some((p) => p.label.length > 1)) ? (stack - 1) * (hasArrow ? 30 : 16) : 0;
  return (
    <div className="track-wrap" ref={g.ref}>
      <div className="track" style={{ width: g.width, height: g.size + (hasArrow ? 58 : 40) + extra }}>
        <div
          className={"win " + (frame?.tone || "")}
          style={frame
            ? { left: g.x(frame.from) - pad, width: g.x(frame.to) - g.x(frame.from) + g.size + pad * 2, top: -pad, height: g.size + pad * 2, opacity: 1 }
            : { left: g.width / 2, width: 0, top: -pad, height: g.size + pad * 2, opacity: 0 }}
        />
        {cells.map((c, i) => (
          <div key={i} className={"cell " + (c.cls || "")} style={{ left: g.x(i), width: g.size, height: g.size, fontSize: String(c.text).length > 2 ? font * 0.72 : font }}>
            {shown(c.text)}
          </div>
        ))}
        {links && cells.slice(1).map((_, i) => (
          <div key={"a" + i} className="link" style={{ left: g.x(i) + g.size, width: g.gap, top: 0, height: g.size }}>→</div>
        ))}
        {pointers.map((p) => {
          if (!isInt(p.i)) return null;
          const k = (seen[p.i] = (seen[p.i] || 0) + 1);
          // two 1-letter pointers on one cell sit side by side ("l r"); longer names stack
          const shared = at[p.i] > 1;
          const sideBySide = shared && at[p.i] === 2 && pointers.filter((q) => q.i === p.i).every((q) => q.label.length === 1);
          const dx = sideBySide ? (k === 1 ? -9 : 9) : 0;
          const dy = shared && !sideBySide ? (k - 1) * (p.arrow ? 30 : 16) : 0;
          return (
            <div key={p.label} className={"ptr " + p.color} style={{ left: g.x(p.i) + g.size / 2 + dx, top: g.size + 12 + dy }}>
              {p.arrow && <span className="tri">▲</span>}
              <span>{p.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Bar chart of numbers (binary search).
 * bars: [{ value, cls }], pointers like CharTrack (shown under the numbers).
 */
export function BarTrack({ bars, pointers = [], height = 190 }) {
  const g = useCells(bars.length, { max: 40, min: 14, gap: 10 });
  const nums = bars.map((b) => Number(b.value)).filter(Number.isFinite);
  const lo = Math.min(0, ...nums), hi = Math.max(1, ...nums);
  const h = (v) => (Number.isFinite(Number(v)) ? 14 + ((Number(v) - lo) / (hi - lo || 1)) * (height - 14) : 14);
  const at = {};
  pointers.forEach((p) => { if (isInt(p.i)) at[p.i] = (at[p.i] || 0) + 1; });
  const seen = {};
  return (
    <div className="track-wrap" ref={g.ref}>
      <div className="track" style={{ width: g.width, height: height + 64 }}>
        {bars.map((b, i) => (
          <React.Fragment key={i}>
            <div className={"bar " + (b.cls || "")} style={{ left: g.x(i), width: g.size, height: h(b.value), top: height - h(b.value) }} />
            <div className={"bar-n " + (b.cls || "")} style={{ left: g.x(i), width: g.size, top: height + 10 }}>{String(b.value)}</div>
          </React.Fragment>
        ))}
        {pointers.map((p) => {
          if (!isInt(p.i)) return null;
          const k = (seen[p.i] = (seen[p.i] || 0) + 1);
          const dx = at[p.i] > 1 ? (k - (at[p.i] + 1) / 2) * 22 : 0;
          return (
            <div key={p.label} className={"ptr " + p.color} style={{ left: g.x(p.i) + g.size / 2 + dx, top: height + 34 }}>
              <span>{p.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Monospace `name = "value"` line. */
export function CodeLine({ name, children, tone }) {
  return (
    <div className="viz-codeline mono">
      {name != null && <>{name} = </>}<span className={tone || "lav"}>{children}</span>
    </div>
  );
}
