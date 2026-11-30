// Trace runtimes + generated `main` for the compiled languages.
// The traced program prints one event per line:  @@VT {"e":"line"|"return","line":N,"vars":{...},"ret":...}
// plus @@VE {"error":...,"line":N} for an uncaught exception and @@VL when the step limit is hit.
import { TraceError } from "./instrument.js";

export const MAX_EVENTS = 3000;

// ---- literals for the test input ----------------------------------------------------
const inputErr = (msg) => new TraceError(msg, null, "input");
const cStr = (s) => '"' + [...new TextEncoder().encode(s)].map((b) =>
  b === 34 ? '\\"' : b === 92 ? "\\\\" : b === 10 ? "\\n" : b === 9 ? "\\t" : b < 32 || b >= 127 ? "\\" + b.toString(8).padStart(3, "0") : String.fromCharCode(b)).join("") + '"';
const charLit = (c, type) => {
  if (typeof c !== "string" || [...c].length !== 1) throw inputErr(`expected a single character for ${type}`);
  return "'" + (c === "'" ? "\\'" : c === "\\" ? "\\\\" : c === "\n" ? "\\n" : c) + "'";
};
const num = (v, type) => { if (typeof v !== "number") throw inputErr(`expected a number for ${type}`); return String(v); };
const int = (v, type) => { if (!Number.isInteger(v)) throw inputErr(`expected an integer for ${type}`); return String(v); };

function splitGeneric(t) {           // "map<int, vector<int>>" → ["int", "vector<int>"]
  const out = []; let depth = 0, cur = "";
  for (const ch of t) {
    if (ch === "<") depth++;
    if (ch === ">") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function javaLit(type, v) {
  type = type.replace(/\bfinal\b/g, "").replace(/\s+/g, " ").trim();
  if (type.endsWith("[]")) {
    const inner = type.slice(0, -2).trim();
    if (inner === "char" && typeof v === "string") return `${JSON.stringify(v)}.toCharArray()`;
    if (!Array.isArray(v)) throw inputErr(`expected a list for ${type}`);
    return `new ${type}{${v.map((x) => javaLit(inner, x)).join(", ")}}`;
  }
  const g = type.match(/^(?:java\.util\.)?(List|ArrayList|LinkedList|Collection|Set|HashSet|TreeSet|Deque|ArrayDeque)<(.+)>$/);
  if (g) {
    if (!Array.isArray(v)) throw inputErr(`expected a list for ${type}`);
    const impl = /Set/.test(g[1]) ? (g[1] === "TreeSet" ? "TreeSet" : "HashSet") : /Deque/.test(g[1]) ? "ArrayDeque" : g[1] === "LinkedList" ? "LinkedList" : "ArrayList";
    return `new java.util.${impl}<${g[2]}>(java.util.Arrays.<${g[2]}>asList(${v.map((x) => javaLit(g[2], x)).join(", ")}))`;
  }
  switch (type) {
    case "String": case "CharSequence": if (typeof v !== "string") throw inputErr("expected a string"); return JSON.stringify(v);
    case "char": case "Character": return charLit(v, type);
    case "int": case "Integer": case "short": case "Short": case "byte": case "Byte": return int(v, type);
    case "long": case "Long": return int(v, type) + "L";
    case "double": case "Double": return num(v, type) + "d";
    case "float": case "Float": return num(v, type) + "f";
    case "boolean": case "Boolean": return String(!!v);
    case "Object": return typeof v === "string" ? JSON.stringify(v) : String(v);
  }
  throw inputErr(`can't pass the input to a parameter of type ${type}`);
}

function cppLit(type, v) {
  const t = type.replace(/\b(const|volatile)\b/g, "").replace(/&+/g, "").replace(/\s+/g, " ").trim().replace(/^std::/, "");
  if (/^(string|std::string)$/.test(t)) { if (typeof v !== "string") throw inputErr("expected a string"); return `std::string(${cStr(v)})`; }
  const g = t.match(/^(?:std::)?(vector|deque|list|set|unordered_set|multiset)\s*<(.+)>$/);
  if (g) {
    const inner = splitGeneric(g[2])[0];
    if (/^(string|std::string)$/.test(t) || (typeof v === "string" && /^(std::)?char$/.test(inner))) v = [...v];
    if (!Array.isArray(v)) throw inputErr(`expected a list for ${type}`);
    return `std::${g[1]}<${g[2]}>{${v.map((x) => cppLit(inner, x)).join(", ")}}`;
  }
  return cScalar(t, v);
}

function cScalar(t, v) {
  if (/^char$/.test(t)) return charLit(v, t);
  if (/^(bool|_Bool)$/.test(t)) return v ? "true" : "false";
  if (/^(float|double|long double)$/.test(t)) return num(v, t);
  if (/long long|int64_t/.test(t)) return int(v, t) + "LL";
  if (/^(unsigned |signed )?(short|int|long|unsigned|size_t|u?int(8|16|32)_t)( int)?$/.test(t)) return int(v, t);
  throw inputErr(`can't pass the input to a parameter of type ${t}`);
}

const SIZE_NAME = /(size|len|length|count)$|^n$/i;

/** C / C++ call arguments: arrays become local arrays, an int "xSize" after a pointer gets its length. */
function cArgs(lang, params, values) {
  const decls = [], args = [];
  let k = 0;
  const next = (p) => { if (k >= values.length) throw inputErr(`not enough inputs: ${p.name} has no value`); return values[k++]; };
  params.forEach((p, i) => {
    const a = `__a${i}`;
    const base = p.base.replace(/\b(const|volatile)\b/g, "").replace(/\s+/g, " ").trim();
    const isPtr = p.ptr + (p.arr ? 1 : 0) === 1;
    if (isPtr && /^(returnSize|retSize|resultSize)$/.test(p.name)) { decls.push(`int ${a} = 0;`); args.push(`&${a}`); return; }
    if (isPtr && /\bchar$/.test(base)) {
      const v = next(p); if (typeof v !== "string") throw inputErr(`expected a string for ${p.name}`);
      decls.push(`char ${a}[] = ${cStr(v)};`); args.push(a); return;
    }
    if (isPtr) {
      const v = next(p); if (!Array.isArray(v)) throw inputErr(`expected a list for ${p.name}`);
      decls.push(`${base} ${a}[${Math.max(1, v.length)}] = {${v.length ? v.map((x) => cScalar(base, x)).join(", ") : "0"}};`);
      args.push(a);
      const sz = params[i + 1];
      if (sz && sz.ptr === 0 && !sz.arr && SIZE_NAME.test(sz.name) && values.length - k < params.length - i - 1) {
        sz.__auto = v.length;
      }
      return;
    }
    if (p.__auto != null) { args.push(String(p.__auto)); return; }
    const v = next(p);
    if (lang === "cpp") { decls.push(`auto ${a} = ${cppLit(p.type || base, v)};`); args.push(a); }
    else args.push(cScalar(base, v));
  });
  if (k < values.length) throw inputErr(`too many inputs: the function takes ${k}`);
  return { decls: decls.join(" "), args: args.join(", ") };
}

// ---- Java ---------------------------------------------------------------------------
const JAVA_RT = String.raw`
class __VTStop extends RuntimeException { __VTStop() { super(null, null, false, false); } }
class __VT {
  static final StringBuilder out = new StringBuilder();
  static int n = 0;
  static boolean t(int line, Object... kv) { ev("line", line, kv, null, false); return true; }
  static void r(int line, Object ret, Object... kv) { ev("return", line, kv, ret, true); }
  static void ev(String e, int line, Object[] kv, Object ret, boolean hasRet) {
    if (++n > ${MAX_EVENTS}) throw new __VTStop();
    out.append("@@VT {\"e\":\"").append(e).append("\",\"line\":").append(line).append(",\"vars\":{");
    for (int i = 0; i + 1 < kv.length; i += 2) { if (i > 0) out.append(','); str(String.valueOf(kv[i])); out.append(':'); val(kv[i + 1], 0); }
    out.append('}');
    if (hasRet) { out.append(",\"ret\":"); val(ret, 0); }
    out.append("}\n");
  }
  static void val(Object o, int d) {
    if (o == null) { out.append("null"); return; }
    if (o instanceof String) { str((String) o); return; }
    if (o instanceof Character) { str(String.valueOf(o)); return; }
    if (o instanceof Boolean || o instanceof Integer || o instanceof Long || o instanceof Short || o instanceof Byte) { out.append(o); return; }
    if (o instanceof Double || o instanceof Float) { double x = ((Number) o).doubleValue(); if (Double.isNaN(x) || Double.isInfinite(x)) str(String.valueOf(x)); else out.append(x); return; }
    if (d > 3) { str(String.valueOf(o)); return; }
    if (o.getClass().isArray()) {
      int len = java.lang.reflect.Array.getLength(o);
      out.append('[');
      for (int i = 0; i < len && i < 300; i++) { if (i > 0) out.append(','); val(java.lang.reflect.Array.get(o, i), d + 1); }
      out.append(']'); return;
    }
    if (o instanceof java.util.Map) {
      out.append('{'); boolean f = true;
      for (java.util.Map.Entry<?, ?> e : ((java.util.Map<?, ?>) o).entrySet()) { if (!f) out.append(','); f = false; str(String.valueOf(e.getKey())); out.append(':'); val(e.getValue(), d + 1); }
      out.append('}'); return;
    }
    if (o instanceof java.util.Collection) {
      java.util.List<Object> items = new java.util.ArrayList<Object>((java.util.Collection<?>) o);
      if (o instanceof java.util.HashSet && !(o instanceof java.util.LinkedHashSet)) { try { items.sort(null); } catch (RuntimeException ex) { } }
      out.append('[');
      for (int i = 0; i < items.size() && i < 300; i++) { if (i > 0) out.append(','); val(items.get(i), d + 1); }
      out.append(']'); return;
    }
    str(String.valueOf(o));
  }
  static void str(String s) {
    out.append('"');
    for (int i = 0; i < s.length() && i < 2000; i++) {
      char c = s.charAt(i);
      if (c == '"' || c == '\\') out.append('\\').append(c);
      else if (c < 32 || c > 126) out.append(String.format("\\u%04x", (int) c));
      else out.append(c);
    }
    out.append('"');
  }
  static void err(Throwable e) {
    int line = -1;
    for (StackTraceElement st : e.getStackTrace()) {
      if ("Main.java".equals(st.getFileName()) && !st.getClassName().startsWith("__VT") && !st.getClassName().equals("Main")) { line = st.getLineNumber(); break; }
    }
    out.append("@@VE {\"error\":"); str(e.toString()); out.append(",\"line\":").append(line).append("}\n");
  }
  static void flush() { System.out.print(out); System.out.flush(); }
}`;

function javaProgram(code, fn, values) {
  if (values.length !== fn.params.length) throw inputErr(`${fn.name}() takes ${fn.params.length} input${fn.params.length === 1 ? "" : "s"}, got ${values.length}`);
  const args = fn.params.map((p, i) => javaLit(p.type, values[i])).join(", ");
  const target = !fn.cls ? fn.name : fn.isStatic ? `${fn.cls}.${fn.name}` : `new ${fn.cls}().${fn.name}`;
  return `${code}\n${JAVA_RT}\npublic class Main {\n  public static void main(String[] __args) {\n    try { ${target}(${args}); }\n    catch (__VTStop e) { __VT.out.append("@@VL\\n"); }\n    catch (Throwable e) { __VT.err(e); }\n    finally { __VT.flush(); }\n  }\n}\n`;
}

// ---- C++ ----------------------------------------------------------------------------
const CPP_RT = String.raw`#include <bits/stdc++.h>
using namespace std;
namespace __vt {
static std::string o; static int n = 0; static bool first = true;
inline void flush() { fwrite(o.data(), 1, o.size(), stdout); fflush(stdout); o.clear(); }
inline void str(const std::string& s) {
  o += '"';
  for (unsigned char c : s) { if (c == '"' || c == '\\') { o += '\\'; o += (char)c; } else if (c < 0x20) { char b[8]; snprintf(b, sizeof b, "\\u%04x", c); o += b; } else o += (char)c; }
  o += '"';
}
inline void val(bool v) { o += v ? "true" : "false"; }
inline void val(char v) { str(std::string(1, v)); }
inline void val(signed char v) { o += std::to_string((int)v); }
inline void val(unsigned char v) { o += std::to_string((unsigned)v); }
inline void val(short v) { o += std::to_string(v); }
inline void val(unsigned short v) { o += std::to_string(v); }
inline void val(int v) { o += std::to_string(v); }
inline void val(unsigned v) { o += std::to_string(v); }
inline void val(long v) { o += std::to_string(v); }
inline void val(unsigned long v) { o += std::to_string(v); }
inline void val(long long v) { o += std::to_string(v); }
inline void val(unsigned long long v) { o += std::to_string(v); }
inline void val(double v) { if (std::isfinite(v)) { char b[40]; snprintf(b, sizeof b, "%.15g", v); o += b; } else str(std::to_string(v)); }
inline void val(float v) { val((double)v); }
inline void val(long double v) { val((double)v); }
inline void val(const std::string& s) { str(s); }
inline void val(const char* s) { if (s) str(s); else o += "null"; }
inline void val(char* s) { val((const char*)s); }
template<size_t N> void val(const char (&a)[N]);
template<class T, size_t N> void val(const T (&a)[N]);
template<class T, class A> void val(const std::vector<T, A>& v);
template<class T, class A> void val(const std::deque<T, A>& v);
template<class T, class A> void val(const std::list<T, A>& v);
template<class T, class C, class A> void val(const std::set<T, C, A>& v);
template<class T, class C, class A> void val(const std::multiset<T, C, A>& v);
template<class T, class H, class E, class A> void val(const std::unordered_set<T, H, E, A>& v);
template<class K, class V, class C, class A> void val(const std::map<K, V, C, A>& m);
template<class K, class V, class H, class E, class A> void val(const std::unordered_map<K, V, H, E, A>& m);
template<class A, class B> void val(const std::pair<A, B>& p);
template<class T, size_t N> void val(const std::array<T, N>& v);
template<class T> void val(const T&) { o += "\"?\""; }
template<class It> void seq(It b, It e) { o += '['; int i = 0; for (; b != e && i < 300; ++b, ++i) { if (i) o += ','; val(*b); } o += ']'; }
template<size_t N> void val(const char (&a)[N]) { str(std::string(a, strnlen(a, N))); }
template<class T, size_t N> void val(const T (&a)[N]) { seq(a, a + N); }
template<class T, class A> void val(const std::vector<T, A>& v) { o += '['; size_t i = 0; for (const T& x : v) { if (i == 300) break; if (i++) o += ','; val(x); } o += ']'; }
template<class T, class A> void val(const std::deque<T, A>& v) { seq(v.begin(), v.end()); }
template<class T, class A> void val(const std::list<T, A>& v) { seq(v.begin(), v.end()); }
template<class T, class C, class A> void val(const std::set<T, C, A>& v) { seq(v.begin(), v.end()); }
template<class T, class C, class A> void val(const std::multiset<T, C, A>& v) { seq(v.begin(), v.end()); }
template<class T, class H, class E, class A> void val(const std::unordered_set<T, H, E, A>& v) { seq(v.begin(), v.end()); }
template<class M> void obj(const M& m) {
  o += '{'; int i = 0;
  for (const auto& kv : m) { if (i == 300) break; if (i++) o += ','; std::string keep; keep.swap(o); val(kv.first); std::string k; k.swap(o); o.swap(keep); if (!k.empty() && k[0] == '"') o += k; else str(k); o += ':'; val(kv.second); }
  o += '}';
}
template<class K, class V, class C, class A> void val(const std::map<K, V, C, A>& m) { obj(m); }
template<class K, class V, class H, class E, class A> void val(const std::unordered_map<K, V, H, E, A>& m) { obj(m); }
template<class A, class B> void val(const std::pair<A, B>& p) { o += '['; val(p.first); o += ','; val(p.second); o += ']'; }
template<class T, size_t N> void val(const std::array<T, N>& v) { seq(v.begin(), v.end()); }
inline void kv() {}
template<class V, class... R> void kv(const char* k, const V& v, const R&... r) { if (!first) o += ','; first = false; str(k); o += ':'; val(v); kv(r...); }
inline void head(const char* e, int line) {
  if (++n > ${MAX_EVENTS}) { o += "@@VL\n"; flush(); std::exit(0); }
  o += "@@VT {\"e\":\""; o += e; o += "\",\"line\":"; o += std::to_string(line); o += ",\"vars\":{"; first = true;
}
template<class... A> bool t(int line, const A&... a) { head("line", line); kv(a...); o += "}}\n"; flush(); return true; }
template<class T, class... A> void r(int line, const T& ret, const A&... a) { head("return", line); kv(a...); o += "},\"ret\":"; val(ret); o += "}\n"; flush(); }
template<class... A> void rv(int line, const A&... a) { head("return", line); kv(a...); o += "},\"ret\":null}\n"; flush(); }
}
#line 1
`;

function cppProgram(code, fn, values) {
  const { decls, args } = cArgs("cpp", fn.params, values);
  const target = !fn.cls ? fn.name : fn.isStatic ? `${fn.cls}::${fn.name}` : `${fn.cls}().${fn.name}`;
  return `${CPP_RT}${code}\nint main() {\n  ${decls}\n  try { ${target}(${args}); }\n  catch (const std::exception& e) { __vt::o += "@@VE {\\"error\\":"; __vt::str(std::string("exception: ") + e.what()); __vt::o += ",\\"line\\":-1}\\n"; }\n  catch (...) { __vt::o += "@@VE {\\"error\\":\\"uncaught exception\\",\\"line\\":-1}\\n"; }\n  __vt::flush();\n  return 0;\n}\n`;
}

// ---- C ------------------------------------------------------------------------------
const C_RT = String.raw`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>
#include <ctype.h>
#include <limits.h>
#include <math.h>
static int __vtc_n = 0, __vtc_first = 1;
static void __vtc_str(const char* s, long max) {
  putchar('"');
  for (long i = 0; s && (max < 0 || i < max) && s[i] && i < 2000; i++) {
    unsigned char c = (unsigned char)s[i];
    if (c == '"' || c == '\\') { putchar('\\'); putchar(c); } else if (c < 0x20) printf("\\u%04x", c); else putchar(c);
  }
  putchar('"');
}
static void __vtc_b(int line) {
  if (++__vtc_n > ${MAX_EVENTS}) { fputs("@@VL\n", stdout); fflush(stdout); exit(0); }
  printf("@@VT {\"e\":\"line\",\"line\":%d,\"vars\":{", line); __vtc_first = 1;
}
static void __vtc_rb(int line) { printf("@@VT {\"e\":\"return\",\"line\":%d,\"vars\":{", line); __vtc_first = 1; }
static void __vtc_e(void) { fputs("}}\n", stdout); fflush(stdout); }
static void __vtc_ret(void) { fputs("},\"ret\":", stdout); }
static void __vtc_re(void) { fputs("}\n", stdout); fflush(stdout); }
static void __vtc_null(void) { fputs("null", stdout); }
static void __vtc_k(const char* k) { if (!__vtc_first) putchar(','); __vtc_first = 0; printf("\"%s\":", k); }
static void __vtc_s(const char* s) { if (s) __vtc_str(s, -1); else fputs("null", stdout); }
static void __vtc_sn(const char* s, long n) { __vtc_str(s, n); }
static void __vtc_vb(_Bool v) { fputs(v ? "true" : "false", stdout); }
static void __vtc_vc(char c) { char b[2] = { c, 0 }; __vtc_str(b, 1); }
static void __vtc_vll(long long v) { printf("%lld", v); }
static void __vtc_vull(unsigned long long v) { printf("%llu", v); }
static void __vtc_vd(long double v) { double d = (double)v; if (isfinite(d)) printf("%.15g", d); else printf("\"%g\"", d); }
#define __VTC_V(x) _Generic((x), _Bool: __vtc_vb, char: __vtc_vc, signed char: __vtc_vll, unsigned char: __vtc_vull, short: __vtc_vll, unsigned short: __vtc_vull, int: __vtc_vll, unsigned int: __vtc_vull, long: __vtc_vll, unsigned long: __vtc_vull, long long: __vtc_vll, unsigned long long: __vtc_vull, float: __vtc_vd, double: __vtc_vd, long double: __vtc_vd, char*: __vtc_s, const char*: __vtc_s, default: __vtc_vd)(x)
#define __VTC_ADEF(nm, T, P) static void nm(const T* a, long n) { putchar('['); for (long i = 0; a && i < n && i < 300; i++) { if (i) putchar(','); P; } putchar(']'); }
__VTC_ADEF(__vtc_ai, int, printf("%d", a[i]))
__VTC_ADEF(__vtc_au, unsigned, printf("%u", a[i]))
__VTC_ADEF(__vtc_al, long, printf("%ld", a[i]))
__VTC_ADEF(__vtc_aul, unsigned long, printf("%lu", a[i]))
__VTC_ADEF(__vtc_all, long long, printf("%lld", a[i]))
__VTC_ADEF(__vtc_aull, unsigned long long, printf("%llu", a[i]))
__VTC_ADEF(__vtc_ash, short, printf("%d", a[i]))
__VTC_ADEF(__vtc_aus, unsigned short, printf("%u", a[i]))
__VTC_ADEF(__vtc_asc, signed char, printf("%d", a[i]))
__VTC_ADEF(__vtc_auc, unsigned char, printf("%u", a[i]))
__VTC_ADEF(__vtc_ad, double, __vtc_vd(a[i]))
__VTC_ADEF(__vtc_af, float, __vtc_vd(a[i]))
__VTC_ADEF(__vtc_ab, _Bool, __vtc_vb(a[i]))
static void __vtc_ax(const void* a, long n) { (void)a; (void)n; fputs("\"?\"", stdout); }
#define __VTC_A(a, n) _Generic((a) + 0, int*: __vtc_ai, const int*: __vtc_ai, unsigned*: __vtc_au, const unsigned*: __vtc_au, long*: __vtc_al, const long*: __vtc_al, unsigned long*: __vtc_aul, const unsigned long*: __vtc_aul, long long*: __vtc_all, const long long*: __vtc_all, unsigned long long*: __vtc_aull, const unsigned long long*: __vtc_aull, short*: __vtc_ash, const short*: __vtc_ash, unsigned short*: __vtc_aus, const unsigned short*: __vtc_aus, signed char*: __vtc_asc, const signed char*: __vtc_asc, unsigned char*: __vtc_auc, const unsigned char*: __vtc_auc, double*: __vtc_ad, const double*: __vtc_ad, float*: __vtc_af, const float*: __vtc_af, _Bool*: __vtc_ab, const _Bool*: __vtc_ab, default: __vtc_ax)(a, (long)(n))
#line 1
`;

function cProgram(code, fn, values) {
  const { decls, args } = cArgs("c", fn.params, values);
  return `${C_RT}${code}\nint main(void) {\n  ${decls}\n  ${fn.name}(${args});\n  fflush(stdout);\n  return 0;\n}\n`;
}

export function buildProgram(lang, code, fn, values) {
  if (lang === "java") return javaProgram(code, fn, values);
  if (lang === "cpp") return cppProgram(code, fn, values);
  return cProgram(code, fn, values);
}

// ---- reading the run result ---------------------------------------------------------
const firstLine = (msg) => { const m = msg.match(/:(\d+):(?:\d+:)?\s*(?:fatal )?error/) || msg.match(/:(\d+):/); return m ? +m[1] : null; };

function tidyCompileError(msg, userLines) {
  const lines = msg.split(/\r?\n/);
  // column numbers are dropped: they count the inserted trace calls
  const errs = lines.filter((l) => /error/i.test(l) && !/^\s*\d+ errors?\s*$/.test(l)).slice(0, 3)
    .map((l) => l.replace(/^.*?(?:Main\.java|main\.c(?:pp)?|prog\.\w+|\/[\w./-]+\.(?:c|cpp|java)):(\d+):(?:\d+:)?/, "line $1:"));
  const text = (errs.length ? errs : lines.slice(0, 4)).join("\n");
  const line = firstLine(msg);
  return { error: text, line: line && line <= userLines ? line : null };
}

export function readRun(res, userLines) {
  if (!res) return { ok: false, error: "No response from the code runner." };
  if (res.stage === "setup") return { ok: false, error: res.error || "The code runner is unavailable." };
  if (res.stage === "compile") return { ok: false, ...tidyCompileError(res.compileError || "compilation failed", userLines) };
  const events = [];
  let err = null, limit = false;
  for (const raw of String(res.stdout || "").split("\n")) {
    const l = raw.replace(/\r$/, "");
    if (l.startsWith("@@VT ")) { try { events.push(JSON.parse(l.slice(5))); } catch { /* truncated line */ } }
    else if (l.startsWith("@@VE ")) { try { err = JSON.parse(l.slice(5)); } catch { err = { error: "runtime error" }; } }
    else if (l.startsWith("@@VL")) limit = true;
  }
  const lastLine = events.length ? events[events.length - 1].line : null;
  if (limit) return { ok: false, error: `Stopped after ${MAX_EVENTS} steps. Is there an infinite loop?`, line: lastLine };
  if (err) return { ok: false, error: err.error, line: err.line > 0 && err.line <= userLines ? err.line : lastLine };
  if (res.timedOut) return { ok: false, error: "Timed out. Is there an infinite loop?", line: lastLine };
  if (res.code !== 0) {
    const why = (res.stderr || "").trim().split("\n").slice(0, 3).join("\n");
    return { ok: false, error: `Runtime error (exit code ${res.code})${why ? ": " + why : ""}`, line: lastLine };
  }
  if (res.truncated) return { ok: false, error: "Too much output to trace." };
  return { ok: true, events };
}
