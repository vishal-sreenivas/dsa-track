import React, { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { EditorState } from "@codemirror/state";
import { keymap } from "@codemirror/view";
import { indentWithTab } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { sql, SQLite } from "@codemirror/lang-sql";
import { oneDark } from "@codemirror/theme-one-dark";

const LANG = { python: () => python(), java: () => java(), c: () => cpp(), sql: () => sql({ dialect: SQLite }) };

const theme = EditorView.theme({
  "&": { height: "100%", backgroundColor: "#161618", fontSize: "13.5px" },
  ".cm-scroller": { fontFamily: '"Space Mono", ui-monospace, monospace', lineHeight: "1.6" },
  ".cm-gutters": { backgroundColor: "#161618", border: "none", color: "#5d5d63" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "rgba(255,255,255,.04)" },
  "&.cm-focused": { outline: "none" },
});

/** Remount (via `key`) when the language or problem changes. */
export default function Editor({ initial, language, onChange, onRun }) {
  const host = useRef(null);
  const cb = useRef({ onChange, onRun });
  cb.current = { onChange, onRun };

  useEffect(() => {
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initial,
        extensions: [
          basicSetup, LANG[language](), oneDark, theme,
          keymap.of([{ key: "Mod-Enter", run: () => { cb.current.onRun(); return true; } }, indentWithTab]),
          EditorView.updateListener.of((u) => { if (u.docChanged) cb.current.onChange(u.state.doc.toString()); }),
        ],
      }),
    });
    return () => view.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div className="cm-host" ref={host} />;
}
