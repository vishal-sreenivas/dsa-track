// The 60 must-do problems from the tracker, as visualizer problems.
//   Python: the reference solution, or your own code from the tracker's Code workspace.
//   Java / C: your code from the Code workspace (or the starter) — for problems with plain inputs.
import specs from "./specs.json";
import { SOLUTIONS } from "./solutions.js";
import { starterCode } from "../../judge/codegen.js";
import AutoViz from "../auto/AutoViz.jsx";
import slidingWindow from "../problems/slidingWindow.jsx";

const DIFF = { EASY: "Easy", MED: "Medium", HARD: "Hard" };
const NODE_TYPES = /ListNode|TreeNode|GraphNode/;
const snake = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 28);

export const savedCode = (lc, lang) => { try { return localStorage.getItem(`dsa60-code-${lc}-${lang}`); } catch { return null; } };

export function inputText(sp, test) {
  if (sp.kind === "design") return `${JSON.stringify(test.in.ops)}, ${JSON.stringify(test.in.args)}`;
  if (sp.kind === "codec") return JSON.stringify(test.in);
  return test.in.map((v) => JSON.stringify(v)).join(", ");
}

export const MUSTDO = specs.map((sp) => {
  const plain = sp.kind === "function" && ![...sp.params.map((p) => p[1]), sp.ret].some((t) => NODE_TYPES.test(t || ""));
  const langs = plain ? ["python", "java", "c"] : ["python"];
  const bespoke = sp.lc === 3 ? slidingWindow : null;   // the hand-made sliding window view
  return {
    id: `lc-${sp.lc}`,
    lc: sp.lc,
    group: sp.station,
    title: `${sp.lc}. ${sp.title}`,
    label: `${sp.lc}. ${sp.title}`,
    name: sp.title,
    slug: sp.slug,
    diffRaw: sp.diff,
    difficulty: DIFF[sp.diff] || "Medium",
    file: snake(sp.title),
    entry: { default: sp.fn || "" },
    spec: { kind: sp.kind, fn: sp.fn, params: sp.params, ret: sp.ret },
    params: sp.params,
    langs,
    code: {
      python: SOLUTIONS[sp.lc],
      java: starterCode(sp, "java"),
      c: starterCode(sp, "c"),
    },
    starter: (lang) => starterCode(sp, lang),
    saved: (lang) => savedCode(sp.lc, lang),
    saveKey: (lang) => `dsa60-code-${sp.lc}-${lang}`,
    mine: (lang) => {
      const v = savedCode(sp.lc, lang);
      return v && v.trim() && v !== starterCode(sp, lang) ? v : null;
    },
    examples: sp.tests.map((t) => inputText(sp, t)),
    defaultInput: inputText(sp, sp.tests[0]),
    inputLabel: sp.kind === "design" ? "ops, args =" : sp.kind === "codec" ? "root =" : `${sp.params.map((p) => p[0]).join(", ")} =`,
    parseInput: sp.kind === "codec" ? (text) => [JSON.parse(text)] : (text) => JSON.parse(`[${text}]`),
    rules: bespoke ? bespoke.rules : null,
    done: bespoke ? bespoke.done : null,
    Render: bespoke ? bespoke.Render : AutoViz,
    auto: !bespoke,
  };
});
