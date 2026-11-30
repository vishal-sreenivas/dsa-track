// Source-to-source tracer for C-family languages (Java, C++, C, JavaScript).
//
// Walks the entry function's statements with a Lezer syntax tree and inserts:
//   • a "line" trace before every statement and in every loop condition (each iteration)
//   • a "return" trace wrapping every `return`, plus one at the end of the function
// Each trace carries a snapshot of the local variables in scope at that point.
// Insertions never add newlines, so line numbers stay identical to the user's code.
import { parser as javaParser } from "@lezer/java";
import { parser as cppParser } from "@lezer/cpp";
import { parser as jsParser } from "@lezer/javascript";

export class TraceError extends Error {
  constructor(message, line = null, kind = "code") { super(message); this.line = line; this.kind = kind; }
}

const PARSERS = { java: javaParser, cpp: cppParser, c: cppParser, javascript: jsParser };
const BLOCK = { java: "Block", cpp: "CompoundStatement", c: "CompoundStatement", javascript: "Block" };
const DECL = { java: "LocalVariableDeclaration", cpp: "Declaration", c: "Declaration", javascript: "VariableDeclaration" };
const NO_TRACE = new Set(["FunctionDeclaration", "ClassDeclaration", "LocalClassDeclaration", "FunctionDefinition"]);
const CPP_DECLARATORS = new Set(["InitDeclarator", "Identifier", "PointerDeclarator", "ArrayDeclarator", "ReferenceDeclarator"]);

const kids = (n) => { const out = []; for (let c = n.firstChild; c; c = c.nextSibling) out.push(c); return out; };
const kid = (n, ...names) => { for (let c = n.firstChild; c; c = c.nextSibling) if (names.includes(c.name)) return c; return null; };

export function parse(lang, src) {
  return PARSERS[lang].parse(src);
}

/** First syntax-error line in the tree, or null. */
export function firstSyntaxError(lang, src) {
  let at = null;
  parse(lang, src).iterate({ enter(n) { if (at == null && n.type.isError) at = n.from; } });
  return at == null ? null : src.slice(0, at).split("\n").length;
}

// ---------------------------------------------------------------------------
export function instrument(lang, src, entryName) {
  const tree = parse(lang, src);
  const lineStarts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === "\n") lineStarts.push(i + 1);
  const lineOf = (pos) => { let lo = 0, hi = lineStarts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (lineStarts[m] <= pos) lo = m; else hi = m - 1; } return lo + 1; };
  const text = (n) => src.slice(n.from, n.to);

  // ---- edits --------------------------------------------------------------
  const edits = [];
  let seq = 0;
  const ins = (pos, t) => edits.push({ from: pos, to: pos, t, seq: seq++ });
  const rep = (from, to, t) => edits.push({ from, to, t, seq: seq++ });

  // ---- find the entry function -------------------------------------------
  const fns = findFunctions(lang, tree, src);
  if (!fns.length) throw new TraceError(`Define a function to visualize, e.g. ${entryName}(...)`);
  const fn = fns.find((f) => f.name === entryName) || fns.find((f) => f.name !== "main") || fns[0];

  if (lang === "java") {
    // the runner compiles Main.java, so no other top-level class may be public
    for (let c = tree.topNode.firstChild; c; c = c.nextSibling) {
      if (c.name !== "ClassDeclaration") continue;
      if (text(kid(c, "Definition") || c) === "Main") throw new TraceError("Please rename class Main (the visualizer adds its own Main).");
      const mods = kid(c, "Modifiers");
      if (mods && /\bpublic\b/.test(text(mods))) rep(mods.from, mods.to, text(mods).replace(/\bpublic\b/, "      "));
    }
  }

  // ---- variable snapshots -------------------------------------------------
  const visible = (scope) => {
    const seen = new Map();
    for (const v of scope) seen.set(v.name, v);          // inner declarations shadow outer ones
    return [...seen.values()].filter((v) => v.ok !== false);
  };

  const C = cHelpers(fn);
  const traceExpr = (line, scope) => {
    const vs = visible(scope);
    switch (lang) {
      case "java": return `__VT.t(${line}${vs.map((v) => `, "${v.name}", ${v.name}`).join("")})`;
      case "cpp": return `__vt::t(${line}${vs.map((v) => `, "${v.name}", ${v.name}`).join("")})`;
      case "javascript": return `__t(${line}, {${vs.map((v) => v.name).join(", ")}})`;
      case "c": return `(__vtc_b(${line})${C.vars(vs)}, __vtc_e(), 1)`;
    }
  };
  const retText = (line, scope, value) => {     // value: variable name holding the result, or null
    const vs = visible(scope);
    switch (lang) {
      case "java": return `__VT.r(${line}, ${value ?? "null"}${vs.map((v) => `, "${v.name}", ${v.name}`).join("")})`;
      case "cpp": return value
        ? `__vt::r(${line}, ${value}${vs.map((v) => `, "${v.name}", ${v.name}`).join("")})`
        : `__vt::rv(${line}${vs.map((v) => `, "${v.name}", ${v.name}`).join("")})`;
      case "javascript": return `__r(${line}, ${value ?? "undefined"}, {${vs.map((v) => v.name).join(", ")}})`;
      case "c": return `(__vtc_rb(${line})${C.vars(vs)}, __vtc_ret(), ${value ? C.ret(value, fn.retType) : "__vtc_null()"}, __vtc_re(), 1)`;
    }
  };

  // ---- declarations ---------------------------------------------------------
  const declared = (node) => {
    if (lang === "javascript") return jsNames(node, src).map((name) => ({ name }));
    if (lang === "java") {
      const ds = kids(node).filter((c) => c.name === "VariableDeclarator");
      if (!ds.length) return [];
      const start = kids(node).find((c) => c.name !== "Modifiers")?.from ?? node.from;
      const type = src.slice(start, ds[0].from).trim();
      // a Java local without an initializer can't be read before assignment → leave it out
      return ds.map((d) => ({ name: text(kid(d, "Definition") || d), type, ok: !!kid(d, "AssignOp") }));
    }
    const ds = kids(node).filter((c) => CPP_DECLARATORS.has(c.name));
    if (!ds.length) return [];
    const base = src.slice(node.from, ds[0].from).trim();
    return ds.map((d) => cDeclarator(d, base, src)).filter(Boolean);
  };

  // ---- the walk -------------------------------------------------------------
  const isStmt = (n) => n.name.endsWith("Statement") || n.name === BLOCK[lang] || n.name === DECL[lang] ||
    n.name === "ForRangeLoop" || NO_TRACE.has(n.name);
  // loops trace their own header once per iteration (like Python's line events), so no extra trace before them
  const LOOPS = new Set(["WhileStatement", "ForStatement", "EnhancedForStatement", "ForRangeLoop", "DoStatement"]);
  const pre = (c, scope) => (LOOPS.has(c.name) ? "" : traceExpr(lineOf(c.from), scope) + "; ");

  function block(node, scope) {
    const local = [...scope];
    for (const c of kids(node)) {
      if (!isStmt(c) || NO_TRACE.has(c.name)) continue;
      const p = pre(c, local);
      if (p) ins(c.from, p);
      stmt(c, local);
      if (c.name === DECL[lang]) local.push(...declared(c));
    }
    return local;
  }

  function body(node, scope, header) {   // header: extra trace for loop iterations
    if (!node) return;
    if (node.name === BLOCK[lang]) {
      if (header) ins(node.from + 1, ` ${header};`);
      block(node, scope);
    } else if (isStmt(node) && !NO_TRACE.has(node.name)) {
      ins(node.from, "{ " + (header ? header + "; " : "") + pre(node, scope));
      stmt(node, scope);
      ins(node.to, " }");
    }
  }

  const lastStmt = (n) => { const ks = kids(n).filter(isStmt); return ks[ks.length - 1]; };
  const isConstTrue = (t) => /^\s*(true|1)?\s*$/.test(t);

  function stmt(node, scope) {
    const line = lineOf(node.from);
    switch (node.name) {
      case BLOCK[lang]: block(node, scope); return;
      case "IfStatement":
        for (const c of kids(node)) if (isStmt(c)) body(c, scope);
        return;
      case "WhileStatement": {
        const cond = kid(node, "ParenthesizedExpression", "ConditionClause");
        const b = lastStmt(node);
        if (!cond || isConstTrue(src.slice(cond.from + 1, cond.to - 1))) { body(b, scope, traceExpr(line, scope)); return; }
        ins(cond.from + 1, traceExpr(line, scope) + " && (");
        ins(cond.to - 1, ")");
        body(b, scope);
        return;
      }
      case "DoStatement":
        body(kids(node).find(isStmt), scope, traceExpr(line, scope));
        return;
      case "ForStatement":
      case "EnhancedForStatement":
      case "ForRangeLoop": {
        const b = lastStmt(node);
        const spec = kid(node, "ForSpec", "ForOfSpec", "ForInSpec");
        const open = spec ? spec.from : kid(node, "(")?.from;
        const close = spec ? spec.to - 1 : kids(node).filter((c) => c.name === ")").pop()?.from;
        if (open == null || close == null) { body(b, scope); return; }
        const semis = topLevel(src, open + 1, close, ";");
        const inner = [...scope];
        if (semis.length >= 2) {                             // for (init; cond; update)
          const init = (spec ? kids(spec) : kids(node)).find((c) => c.name === DECL[lang] && c.from < semis[0] + 1);
          if (init) inner.push(...declared(init));
          if (isConstTrue(src.slice(semis[0] + 1, semis[1]))) { body(b, inner, traceExpr(line, inner)); return; }
          ins(semis[0] + 1, " " + traceExpr(line, inner) + " && (");
          ins(semis[1], ")");
          body(b, inner);
        } else {                                             // for-each / for-of / range-for
          inner.push(...loopVars(node, spec, open, close));
          body(b, inner, traceExpr(line, inner));
        }
        return;
      }
      case "ReturnStatement": {
        const ks = kids(node);
        const end = ks[ks.length - 1]?.name === ";" ? ks[ks.length - 1].from : node.to;
        const expr = src.slice(ks[0].to, end).trim().replace(/;$/, "").trim();   // the C/C++ tree keeps ";" in the node
        if (!expr) { rep(node.from, node.to, `{ ${retText(line, scope, null)}; return; }`); return; }
        let decl;
        if (lang === "javascript") decl = `const __vr = (${expr});`;
        else if (lang === "cpp" || lang === "c") decl = `${fn.retType} __vr = ${expr.startsWith("{") ? expr : `(${expr})`};`;
        else decl = `${fn.retType} __vr = ${expr};`;
        rep(node.from, node.to, `{ ${decl} ${retText(line, scope, "__vr")}; return __vr; }`);
        return;
      }
      case "LabeledStatement": {
        const s = kids(node).find(isStmt);
        if (s) stmt(s, scope);
        return;
      }
      case "TryStatement":
        for (const c of kids(node)) {
          if (c.name === BLOCK[lang]) block(c, scope);
          else for (const g of kids(c)) if (g.name === BLOCK[lang]) block(g, scope);
        }
        return;
      default: return;   // expressions, declarations, break/continue, switch (not traced inside)
    }
  }

  function loopVars(node, spec, open, close) {
    if (lang === "javascript") return jsNames(spec, src).map((name) => ({ name }));
    if (lang === "java") {
      const d = spec && kid(spec, "Definition");
      return d ? [{ name: text(d), type: src.slice(open + 1, d.from).trim() }] : [];
    }
    const colon = topLevel(src, open + 1, close, ":")[0];
    const m = colon != null && src.slice(open + 1, colon).match(/([A-Za-z_]\w*)\s*$/);
    return m ? [{ name: m[1], base: "auto", ptr: 0, arr: false }] : [];
  }

  // ---- go -------------------------------------------------------------------
  const params = fn.params;
  const end = block(fn.body, params);
  const last = lastStmt(fn.body);
  if (last?.name !== "ReturnStatement" && (lang !== "java" || fn.retType === "void")) {
    ins(fn.body.to - 1, retText(lineOf(fn.body.to - 1), end, null) + "; ");
  }

  edits.sort((a, b) => a.from - b.from || a.seq - b.seq);
  let out = "", pos = 0;
  for (const e of edits) {
    if (e.from < pos) continue;            // overlapping edit (shouldn't happen) → skip
    out += src.slice(pos, e.from) + e.t;
    pos = e.to;
  }
  out += src.slice(pos);
  return { code: out, fn };
}

// ---------------------------------------------------------------------------
// positions of `ch` at bracket depth 0 between from..to, skipping strings
function topLevel(src, from, to, ch) {
  const out = [];
  let depth = 0;
  for (let i = from; i < to; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") {
      for (i++; i < to && src[i] !== c; i++) if (src[i] === "\\") i++;
    } else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) depth--;
    else if (c === ch && depth === 0) {
      if (ch === ":" && (src[i + 1] === ":" || src[i - 1] === ":")) continue;   // C++ "::"
      out.push(i);
    }
  }
  return out;
}

/** Names a JS declaration / parameter list / for-of head binds (incl. destructuring). */
function jsNames(node, src) {
  const out = [];
  const walk = (n) => {
    for (const c of kids(n)) {
      if (c.name === "VariableDefinition") out.push(src.slice(c.from, c.to));
      else if (/Pattern/.test(c.name)) walk(c);
    }
  };
  if (node) walk(node);
  return out;
}

/** C/C++ declarator → { name, base, ptr, arr, sized } */
function cDeclarator(d, base, src) {
  let ptr = 0, arr = false, sized = false, init = false, n = d;
  for (let guard = 0; n && guard < 20; guard++) {
    if (n.name === "Identifier" || n.name === "FieldIdentifier") break;
    if (n.name === "InitDeclarator") init = true;
    else if (n.name === "PointerDeclarator") ptr++;
    else if (n.name === "ArrayDeclarator") {
      if (arr) return null;                           // 2-D arrays: not shown
      arr = true;
      const open = src.indexOf("[", n.from);
      sized = open >= 0 && src.slice(open + 1, n.to).replace("]", "").trim() !== "";
    } else if (n.name === "ReferenceDeclarator") { /* reference: same as the value */ }
    else return null;                                // function prototypes etc.
    n = kids(n).find((c) => c.name === "Identifier" || c.name === "FieldIdentifier" || /Declarator$/.test(c.name));
  }
  if (!n) return null;
  return { name: src.slice(n.from, n.to), base, ptr, arr, sized: sized || (arr && init) };
}

// ---------------------------------------------------------------------------
function findFunctions(lang, tree, src) {
  const text = (n) => src.slice(n.from, n.to);
  const out = [];
  tree.iterate({
    enter(ref) {
      const n = ref.node;
      if (lang === "java" && n.name === "MethodDeclaration") {
        const def = kid(n, "Definition"), body = kid(n, "Block"), ps = kid(n, "FormalParameters");
        if (!def || !body) return false;
        const mods = kid(n, "Modifiers");
        const start = kids(n).find((c) => c.name !== "Modifiers" && c.name !== "TypeParameters");
        let cls = null;
        for (let p = n.parent; p; p = p.parent) if (p.name === "ClassDeclaration") { cls = text(kid(p, "Definition")); break; }
        const params = ps ? kids(ps).filter((c) => c.name === "FormalParameter" || c.name === "SpreadParameter").map((p) => {
          const d = kid(p, "Definition");
          const t0 = kids(p).find((c) => c.name !== "Modifiers");
          let type = src.slice(t0.from, d.from).trim();
          if (p.name === "SpreadParameter") type = type.replace(/\.\.\.$/, "").trim() + "[]";
          return { name: text(d), type };
        }) : [];
        out.push({ name: text(def), params, body, retType: src.slice(start.from, def.from).trim(), cls, isStatic: !!mods && /\bstatic\b/.test(text(mods)) });
        return false;
      }
      if ((lang === "cpp" || lang === "c") && n.name === "FunctionDefinition") {
        const body = kid(n, "CompoundStatement");
        let decl = kids(n).find((c) => /Declarator$/.test(c.name));
        if (!body || !decl) return false;
        const declStart = decl.from;
        let ptr = 0, ref = false;
        while (decl && decl.name !== "FunctionDeclarator") {
          if (decl.name === "PointerDeclarator") ptr++;
          if (decl.name === "ReferenceDeclarator") ref = true;
          decl = kids(decl).find((c) => /Declarator$/.test(c.name));
        }
        if (!decl) return false;
        const nameNode = decl.firstChild;
        let name = text(nameNode), cls = null;
        if (name.includes("::")) { const i = name.lastIndexOf("::"); cls = name.slice(0, i); name = name.slice(i + 2); }
        for (let p = n.parent; p && !cls; p = p.parent) {
          if (p.name === "ClassSpecifier" || p.name === "StructSpecifier") cls = text(kid(p, "TypeIdentifier") || p);
        }
        const head = src.slice(n.from, declStart);
        const retType = (head.replace(/\b(static|inline|virtual|constexpr|explicit|extern|friend)\b/g, "").trim() + "*".repeat(ptr) + (ref ? "&" : "")).trim();
        const pl = kid(decl, "ParameterList");
        const params = pl ? kids(pl).filter((c) => c.name === "ParameterDeclaration" || c.name === "OptionalParameterDeclaration").map((p) => {
          const d = kids(p).find((c) => CPP_DECLARATORS.has(c.name));
          if (!d) return null;
          const base = src.slice(p.from, d.from).trim();
          const info = cDeclarator(d, base, src);
          if (!info) return null;
          // type as written minus the name, e.g. "vector<int>&", "int*", "char[]"
          const suffix = src.slice(d.from, d.to).split("=")[0].replace(info.name, "").replace(/\s+/g, "");
          return { ...info, type: (base + " " + suffix).trim() };
        }).filter(Boolean) : [];
        out.push({ name, params, body, retType, cls, isStatic: /\bstatic\b/.test(head) });
        return false;
      }
      if (lang === "javascript") {
        if (n.name === "FunctionDeclaration") {
          const def = kid(n, "VariableDefinition"), body = kid(n, "Block"), ps = kid(n, "ParamList");
          if (def && body) out.push({ name: text(def), params: jsNames(ps, src).map((name) => ({ name })), body });
          return false;
        }
        if (n.name === "VariableDeclaration") {
          const def = kid(n, "VariableDefinition"), f = kid(n, "FunctionExpression", "ArrowFunction");
          const body = f && kid(f, "Block"), ps = f && kid(f, "ParamList");
          if (def && body) { out.push({ name: text(def), params: jsNames(ps, src).map((name) => ({ name })), body }); return false; }
        }
      }
      return undefined;
    },
  });
  return out;
}

// ---------------------------------------------------------------------------
// C has no generic printing, so each variable's printer is chosen from its declared type.
const C_SCALAR = /^(unsigned |signed )?(char|short|short int|int|long|long int|long long|long long int|float|double|long double|bool|_Bool|unsigned|size_t|ssize_t|ptrdiff_t|u?int(8|16|32|64)_t)$/;
const cleanBase = (b) => b.replace(/\b(static|const|volatile|register|extern|inline|struct)\b/g, " ").replace(/\s+/g, " ").trim();

function cHelpers(fn) {
  const sizeVar = (name, vs) => {
    const cands = [`${name}Size`, `${name}Len`, `${name}Length`, `${name}_size`, `${name}_len`, `${name}Count`, "n", "len", "size", "length"];
    for (const c of cands) { const v = vs.find((x) => x.name === c && x.ptr === 0 && !x.arr && C_SCALAR.test(cleanBase(x.base || ""))); if (v) return c; }
    return null;
  };
  const ser = (v, vs) => {
    if (v.base === "auto") return null;
    const base = cleanBase(v.base || "");
    if (!C_SCALAR.test(base)) return null;
    const isChar = /\bchar$/.test(base) && !/(un)?signed/.test(base);
    if (v.ptr === 0 && !v.arr) return `__VTC_V(${v.name})`;
    if (v.ptr + (v.arr ? 1 : 0) !== 1) return null;
    if (v.arr && v.sized) return isChar ? `__vtc_sn(${v.name}, sizeof(${v.name}))` : `__VTC_A(${v.name}, sizeof(${v.name}) / sizeof(${v.name}[0]))`;
    if (isChar) return `__vtc_s(${v.name})`;
    const len = sizeVar(v.name, vs);
    return len ? `__VTC_A(${v.name}, ${len})` : null;
  };
  return {
    vars: (vs) => vs.map((v) => { const s = ser(v, vs); return s ? `, __vtc_k("${v.name}"), ${s}` : ""; }).join(""),
    ret(value, retType) {
      const ptr = (retType.match(/\*/g) || []).length;
      const base = retType.replace(/\*/g, "").trim();
      const rs = fn.params.find((p) => p.ptr === 1 && /^(returnSize|retSize|resultSize)$/.test(p.name));
      const v = { name: value, base, ptr, arr: false };
      if (ptr === 1 && !/\bchar$/.test(cleanBase(base))) {
        return rs && C_SCALAR.test(cleanBase(base)) ? `__VTC_A(${value}, ${value} ? *${rs.name} : 0)` : "__vtc_null()";
      }
      return ser(v, []) || "__vtc_null()";
    },
  };
}
