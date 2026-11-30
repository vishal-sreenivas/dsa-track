import React from "react";
import { CharTrack, CodeLine, Headline, isInt } from "../parts.jsx";
import { incL } from "./rules.js";

const code = {
  python: `def longest(s):
    seen = set()
    l = best = 0
    for r in range(len(s)):
        while s[r] in seen:
            seen.remove(s[l])
            l += 1
        seen.add(s[r])
        best = max(best, r-l+1)
    return best`,
  javascript: `function longest(s) {
  const seen = new Set();
  let l = 0, best = 0;
  for (let r = 0; r < s.length; r++) {
    while (seen.has(s[r])) {
      seen.delete(s[l]);
      l++;
    }
    seen.add(s[r]);
    best = Math.max(best, r - l + 1);
  }
  return best;
}`,
  java: `import java.util.*;

class Solution {
    int longest(String s) {
        Set<Character> seen = new HashSet<>();
        int l = 0, best = 0;
        for (int r = 0; r < s.length(); r++) {
            while (seen.contains(s.charAt(r))) {
                seen.remove(s.charAt(l));
                l++;
            }
            seen.add(s.charAt(r));
            best = Math.max(best, r - l + 1);
        }
        return best;
    }
}`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int longest(string s) {
    unordered_set<char> seen;
    int l = 0, best = 0;
    for (int r = 0; r < (int)s.size(); r++) {
        while (seen.count(s[r])) {
            seen.erase(s[l]);
            l++;
        }
        seen.insert(s[r]);
        best = max(best, r - l + 1);
    }
    return best;
}`,
  c: `#include <stdbool.h>

int longest(char* s) {
    bool seen[256] = {false};
    int l = 0, best = 0;
    for (int r = 0; s[r]; r++) {
        while (seen[(unsigned char)s[r]]) {
            seen[(unsigned char)s[l]] = false;
            l++;
        }
        seen[(unsigned char)s[r]] = true;
        if (r - l + 1 > best) best = r - l + 1;
    }
    return best;
}`,
};

function Render({ vars, done, input }) {
  const s = typeof vars.s === "string" ? vars.s : input;
  const l = vars.l;
  // C-style loops end with r == len(s); show the window up to the last character
  const r = isInt(vars.r) ? Math.min(vars.r, s.length - 1) : null;
  const has = isInt(l) && isInt(r) && l <= r && r >= 0;
  const tone = done ? "good" : "";
  return (
    <>
      <Headline label="longest" value={isInt(vars.best) ? vars.best : 0} />
      <CharTrack
        cells={[...s].map((c, i) => ({ text: c, cls: has && i >= l && i <= r ? "in " + tone : "" }))}
        frame={has ? { from: l, to: r, tone } : null}
        pointers={[{ i: isInt(l) && l < s.length ? l : null, label: "l", color: done ? "good" : "lav" },
                   { i: r, label: "r", color: done ? "good" : "lav" }]}
      />
      <CodeLine name="window" tone={done ? "good" : "lav"}>"{has ? s.slice(l, r + 1) : ""}"</CodeLine>
    </>
  );
}

// language-independent: is s[r] already inside the window s[l..r-1]?
const repeat = (v) => typeof v.s === "string" && isInt(v.l) && isInt(v.r) && v.s.slice(v.l, v.r).includes(v.s[v.r]);

export default {
  id: "longest-substring",
  file: "sliding_window",
  title: "3. Longest Substring Without Repeating Characters",
  label: "Sliding Window – Longest Substring",
  difficulty: "Medium",
  entry: { python: "longest", default: "longest" },
  code,
  defaultInput: "abcabdef",
  inputLabel: "s =",
  parseInput: (text) => [text],
  rules: [
    { match: (t) => /\.(remove|delete|erase)\s*\(|seen\s*\[.*\]\s*=\s*(false|0)\s*;/.test(t) || incL.test(t), group: "shrink", text: "repeat found, shrink left" },
    { match: /seen\.(add|insert)\s*\(|seen\s*\[.*\]\s*=\s*(true|1)\s*;/, text: "expand right" },
    { match: /\bbest\s*=(?!\s*0\b)/, text: "update best" },
    { match: /^\s*while\b/, text: (v) => (repeat(v) ? `'${v.s[v.r]}' is already in the window` : `'${v.s?.[v.r] ?? ""}' is new, no repeat`) },
    { match: /^\s*for\b/, text: (v) => (isInt(v.r) && v.r < v.s.length ? `r moves to '${v.s[v.r]}'` : "reached the end") },
    { match: /\bseen\b|best\s*=\s*0/, text: "start with an empty window" },
  ],
  done: (v, ret) => ({ text: `done · longest window is ${ret} letter${ret === 1 ? "" : "s"}`, tone: "good" }),
  Render,
};
