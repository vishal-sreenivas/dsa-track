import React, { useCallback, useState } from "react";

export const SUBJECTS = [["dsa", "DSA"], ["sql", "SQL"]];
const KEY = "dsa60-subject";

export function useSubject() {
  const [subject, setS] = useState(() => { try { return localStorage.getItem(KEY) === "sql" ? "sql" : "dsa"; } catch { return "dsa"; } });
  const setSubject = useCallback((v) => {
    setS(v);
    try { localStorage.setItem(KEY, v); } catch {}
    window.scrollTo({ top: 0 });
  }, []);
  return [subject, setSubject];
}

/** The subject dropdown shown in the top bar. */
export function SubjectSwitch({ subject, onChange }) {
  return (
    <label className="subj mono" title="Switch subject">
      <span className="subj-l hide-sm">Subject</span>
      <select value={subject} onChange={(e) => onChange(e.target.value)} aria-label="Subject">
        {SUBJECTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
