import React, { useEffect, useRef } from "react";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import {
  EditorView, keymap, lineNumbers, drawSelection, highlightSpecialChars, layer, RectangleMarker,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { syntaxHighlighting, indentOnInput, bracketMatching, indentUnit } from "@codemirror/language";
import { oneDarkHighlightStyle } from "@codemirror/theme-one-dark";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { sql as sqlLang, SQLite } from "@codemirror/lang-sql";

const LANG = { python, javascript: () => javascript(), java, cpp, c: cpp, sql: () => sqlLang({ dialect: SQLite }) };

// ---- the olive "currently executing" band -------------------------------
// Drawn as a layer under the text. RectangleMarker reuses its DOM element when
// the band moves, so a CSS transition on top/height animates it smoothly.
const setBand = StateEffect.define();
const bandField = StateField.define({
  create: () => null,
  update(v, tr) {
    for (const e of tr.effects) if (e.is(setBand)) v = e.value;
    return v;
  },
});

const bandLayer = layer({
  above: false,
  class: "cm-execLayer",
  update: (u) => u.docChanged || u.viewportChanged || u.geometryChanged ||
    u.startState.field(bandField) !== u.state.field(bandField),
  markers(view) {
    const band = view.state.field(bandField);
    if (!band) return [];
    const doc = view.state.doc;
    const clamp = (n) => Math.max(1, Math.min(doc.lines, n));
    const first = view.lineBlockAt(doc.line(clamp(band.from)).from);
    const last = view.lineBlockAt(doc.line(clamp(band.to)).from);
    const sd = view.scrollDOM;
    const baseTop = sd.getBoundingClientRect().top - sd.scrollTop;
    const top = view.documentTop + first.top - baseTop;
    return [new RectangleMarker("cm-execBand", 0, top, sd.scrollWidth, last.bottom - first.top)];
  },
});

// ---- look ----------------------------------------------------------------
// same colours as the tracker's Code workspace (One Dark)
const highlight = oneDarkHighlightStyle;

const theme = EditorView.theme({
  "&": { height: "100%", backgroundColor: "transparent", color: "#abb2bf", fontSize: "13.5px" },
  ".cm-scroller": { fontFamily: '"Space Mono", ui-monospace, monospace', lineHeight: "1.75", padding: "12px 0", fontVariantLigatures: "none" },
  ".cm-content": { caretColor: "#f0457a", padding: "0" },
  ".cm-line": { padding: "0 18px 0 8px" },
  ".cm-gutters": { backgroundColor: "transparent", border: "none", color: "#5d5d63", paddingLeft: "14px" },
  ".cm-lineNumbers .cm-gutterElement": { minWidth: "28px", padding: "0 10px 0 0" },
  "&.cm-focused": { outline: "none" },
  "&.cm-focused .cm-cursor": { borderLeftColor: "#f0457a", borderLeftWidth: "2px" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "rgba(240,69,122,.22) !important" },
  ".cm-matchingBracket": { backgroundColor: "rgba(240,69,122,.18)", outline: "none" },
}, { dark: true });

/**
 * Editable Python editor. `band` = { from, to } (1-based line numbers) to
 * highlight. Remount (via `key`) to load a different document.
 */
export default function CodeEditor({ initial, band, onChange, onRun, onPlay, language = "python" }) {
  const host = useRef(null);
  const viewRef = useRef(null);
  const cb = useRef(onChange);
  cb.current = onChange;
  const keys = useRef({ onRun, onPlay });
  keys.current = { onRun, onPlay };

  useEffect(() => {
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initial,
        extensions: [
          lineNumbers(), highlightSpecialChars(), history(), drawSelection(), indentOnInput(), bracketMatching(),
          indentUnit.of("    "), EditorState.tabSize.of(4),
          (LANG[language] || python)(), syntaxHighlighting(highlight), theme, bandField, bandLayer,
          // Ctrl/Cmd + Enter = run the tests, Shift + Enter = run the visualization and play it
          keymap.of([
            { key: "Mod-Enter", run: () => { keys.current.onRun?.(); return !!keys.current.onRun; } },
            { key: "Shift-Enter", run: () => { keys.current.onPlay?.(); return !!keys.current.onPlay; } },
            ...defaultKeymap, ...historyKeymap, indentWithTab,
          ]),
          EditorView.updateListener.of((u) => { if (u.docChanged) cb.current(u.state.doc.toString()); }),
        ],
      }),
    });
    viewRef.current = view;
    return () => { view.destroy(); viewRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const from = band?.from, to = band?.to;
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const value = from ? { from, to } : null;
    view.dispatch({ effects: [setBand.of(value)] });
    if (!value || from > view.state.doc.lines) return;
    // Keep the band visible by scrolling ONLY the editor's own scroller.
    // (EditorView.scrollIntoView would also scroll the page, which fights the user's scrolling.)
    view.requestMeasure({
      read(v) {
        const doc = v.state.doc;
        const a = v.lineBlockAt(doc.line(from).from);
        const b = v.lineBlockAt(doc.line(Math.min(to, doc.lines)).from);
        const sd = v.scrollDOM;
        const top = v.documentTop + a.top - (sd.getBoundingClientRect().top - sd.scrollTop);
        return { top, bottom: top + (b.bottom - a.top), view: sd.clientHeight, cur: sd.scrollTop };
      },
      write(m, v) {
        const margin = 40;
        let next = m.cur;
        if (m.top - margin < m.cur) next = m.top - margin;
        else if (m.bottom + margin > m.cur + m.view) next = m.bottom + margin - m.view;
        if (Math.abs(next - m.cur) > 1) v.scrollDOM.scrollTo({ top: Math.max(0, next), behavior: "smooth" });
      },
    });
  }, [from, to]);

  return <div className="viz-cm" ref={host} />;
}
