// Turns a problem spec (src/problems.json entry) into:
//   - starter code (python / java / c)
//   - a runnable program = hidden prelude + the user's code + a generated test harness
//   - the stdin text that feeds every test case to that harness
//   - the comparison of the harness' output against the expected answers
//
// stdin format (whitespace separated tokens):  <numTests> then per test the arguments in order.
//   int/double: the number          bool: 1/0           string / char[]: "~" + text   ("~" alone = empty)
//   int[]: n v1..vn    string[]: n ~a ~b ..   int[][]: m then m int[]   char[][]: m then m "~row"
//   TreeNode: n then n tokens (N = null)   ListNode: like int[]   ListNode[]: m then m lists
//   ListNodeCycle: int[] then pos          GraphNode: int[][] adjacency list
// Output: one line per test: the answer as compact JSON (doubles with 5 decimals).

export const LANGS = {
  python: { label: "Python", mode: "python" },
  java: { label: "Java", mode: "java" },
  c: { label: "C", mode: "c" },
};

const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const upperFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------------------------------------------ helpers */
function typesUsed(p) {
  const s = new Set();
  if (p.kind === "codec") { s.add("TreeNode"); return s; }
  if (p.kind === "design") {
    (p.ctor || []).forEach(([, t]) => s.add(t));
    (p.methods || []).forEach(([, ps, r]) => { ps.forEach(([, t]) => s.add(t)); s.add(r); });
  } else {
    p.params.forEach(([, t]) => s.add(t));
    s.add(p.ret);
  }
  return s;
}
const usesTree = (p) => typesUsed(p).has("TreeNode");
const usesList = (p) => ["ListNode", "ListNode[]", "ListNodeCycle"].some((t) => typesUsed(p).has(t));
const usesGraph = (p) => typesUsed(p).has("GraphNode");

/* ------------------------------------------------------------------ stdin encoding */
function enc(t, v, out) {
  switch (t) {
    case "int": case "double": out.push(String(v)); break;
    case "bool": out.push(v ? "1" : "0"); break;
    case "string": case "char[]": out.push("~" + v); break;
    case "int[]": case "ListNode": out.push(v.length); for (const x of v) out.push(x); break;
    case "string[]": out.push(v.length); for (const x of v) out.push("~" + x); break;
    case "int[][]": case "GraphNode": out.push(v.length); for (const r of v) enc("int[]", r, out); break;
    case "char[][]": out.push(v.length); for (const r of v) out.push("~" + r); break;
    case "TreeNode": out.push(v.length); for (const x of v) out.push(x === null ? "N" : x); break;
    case "ListNode[]": out.push(v.length); for (const l of v) enc("int[]", l, out); break;
    case "ListNodeCycle": enc("int[]", v[0], out); out.push(v[1]); break;
    default: throw new Error("cannot encode type " + t);
  }
}

export function encodeTests(p) {
  const out = [p.tests.length];
  for (const t of p.tests) {
    if (p.kind === "function") {
      p.params.forEach(([, ty], i) => enc(ty, t.in[i], out));
    } else if (p.kind === "codec") {
      enc("TreeNode", t.in, out);
    } else {
      const sigs = designSigs(p);
      out.push(t.in.ops.length);
      t.in.ops.forEach((op, i) => {
        out.push(op);
        sigs[op].args.forEach(([, ty], k) => enc(ty, t.in.args[i][k], out));
      });
    }
  }
  return out.join("\n") + "\n";
}

function designSigs(p) {
  const m = { [p.fn]: { args: p.ctor || [], ret: "void" } };
  for (const [name, ps, ret] of p.methods) m[name] = { args: ps, ret };
  return m;
}

/* ------------------------------------------------------------------ comparison */
const keyOf = (x) => JSON.stringify(x);
function norm(cmp, v) {
  if (!Array.isArray(v)) return v;
  if (cmp === "unordered") return [...v].sort((a, b) => (keyOf(a) < keyOf(b) ? -1 : 1));
  if (cmp === "unordered2")
    return v.map((x) => (Array.isArray(x) ? [...x].sort((a, b) => (keyOf(a) < keyOf(b) ? -1 : 1)) : x))
      .sort((a, b) => (keyOf(a) < keyOf(b) ? -1 : 1));
  return v;
}
function deepEqual(a, b) {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= 1e-5;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  return a === b;
}
/** line = the program's output line; returns {ok, got} where got is the parsed (or raw) output */
export function checkLine(p, expected, line) {
  if (line === undefined) return { ok: false, got: undefined, missing: true };
  if (/^ERROR/.test(line)) return { ok: false, got: line, error: true };
  let got;
  try { got = JSON.parse(line); } catch { return { ok: false, got: line }; }
  if (p.kind === "design") return { ok: deepEqual(got, expected), got };
  return { ok: deepEqual(norm(p.cmp, got), norm(p.cmp, expected)), got };
}

/* ------------------------------------------------------------------ type name tables */
const PY_T = { int: "int", double: "float", bool: "bool", string: "str", "char[]": "List[str]", "char[][]": "List[List[str]]",
  "int[]": "List[int]", "string[]": "List[str]", "int[][]": "List[List[int]]", "string[][]": "List[List[str]]",
  TreeNode: "Optional[TreeNode]", ListNode: "Optional[ListNode]", "ListNode[]": "List[Optional[ListNode]]",
  ListNodeCycle: "Optional[ListNode]", GraphNode: "Optional['Node']", void: "None" };
const PY_DEF = { int: "0", double: "0.0", bool: "False", string: '""', void: "None" };
const JV_T = { int: "int", double: "double", bool: "boolean", string: "String", "char[]": "char[]", "char[][]": "char[][]",
  "int[]": "int[]", "string[]": "String[]", "int[][]": "int[][]", "string[][]": "String[][]", TreeNode: "TreeNode",
  ListNode: "ListNode", "ListNode[]": "ListNode[]", ListNodeCycle: "ListNode", GraphNode: "Node", void: "void" };
const JV_DEF = { int: "0", double: "0", bool: "false", string: '""', "int[]": "new int[0]", "int[][]": "new int[0][]",
  "string[]": "new String[0]", "string[][]": "new String[0][]", "char[]": "new char[0]", "char[][]": "new char[0][]" };

/* ------------------------------------------------------------------ starter code */
export function starterCode(p, lang) {
  return { python: pyStarter, java: javaStarter, c: cStarter }[lang](p);
}

function pyStarter(p) {
  const L = ["from typing import List, Optional", ""];
  if (usesTree(p)) L.push("# class TreeNode:  val, left, right");
  if (usesList(p)) L.push("# class ListNode:  val, next");
  if (usesGraph(p)) L.push("# class Node:  val, neighbors  (list of Node)");
  if (L[L.length - 1] !== "") L.push("");
  if (p.kind === "function") {
    const ps = p.params.map(([n, t]) => `${n}: ${PY_T[t]}`).join(", ");
    L.push("class Solution:", `    def ${p.fn}(self${ps ? ", " + ps : ""}) -> ${PY_T[p.ret]}:`, "        # write your code here",
      `        return ${PY_DEF[p.ret] ?? (p.ret.endsWith("]") ? "[]" : "None")}`);
  } else if (p.kind === "codec") {
    L.push("class Codec:", "    def serialize(self, root: Optional[TreeNode]) -> str:", "        # encode the tree into a string",
      '        return ""', "", "    def deserialize(self, data: str) -> Optional[TreeNode]:", "        # decode the string back into the same tree",
      "        return None");
  } else {
    const cps = (p.ctor || []).map(([n, t]) => `${n}: ${PY_T[t]}`).join(", ");
    L.push(`class ${p.fn}:`, `    def __init__(self${cps ? ", " + cps : ""}):`, "        pass");
    for (const [name, ps, ret] of p.methods) {
      L.push("", `    def ${name}(self${ps.length ? ", " + ps.map(([n, t]) => `${n}: ${PY_T[t]}`).join(", ") : ""}) -> ${PY_T[ret]}:`,
        `        ${ret === "void" ? "pass" : "return " + (PY_DEF[ret] ?? "None")}`);
    }
  }
  return L.join("\n") + "\n";
}

function javaStarter(p) {
  const L = ["import java.util.*;", ""];
  if (usesTree(p)) L.push("// class TreeNode { int val; TreeNode left, right; }");
  if (usesList(p)) L.push("// class ListNode { int val; ListNode next; }");
  if (usesGraph(p)) L.push("// class Node { int val; List<Node> neighbors; }");
  if (L[L.length - 1] !== "") L.push("");
  const def = (t) => JV_DEF[t] ?? "null";
  if (p.kind === "function") {
    const ps = p.params.map(([n, t]) => `${JV_T[t]} ${n}`).join(", ");
    L.push("class Solution {", `    public ${JV_T[p.ret]} ${p.fn}(${ps}) {`, "        // write your code here", `        return ${def(p.ret)};`, "    }", "}");
  } else if (p.kind === "codec") {
    L.push("class Codec {", "    public String serialize(TreeNode root) {", "        return \"\";", "    }", "",
      "    public TreeNode deserialize(String data) {", "        return null;", "    }", "}");
  } else {
    L.push(`class ${p.fn} {`, `    public ${p.fn}(${(p.ctor || []).map(([n, t]) => `${JV_T[t]} ${n}`).join(", ")}) {`, "    }");
    for (const [name, ps, ret] of p.methods) {
      L.push("", `    public ${JV_T[ret]} ${name}(${ps.map(([n, t]) => `${JV_T[t]} ${n}`).join(", ")}) {`,
        ...(ret === "void" ? [] : [`        return ${def(ret)};`]), "    }");
    }
    L.push("}");
  }
  return L.join("\n") + "\n";
}

/* C signature pieces */
function cParam(n, t) {
  switch (t) {
    case "int": return [`int ${n}`];
    case "double": return [`double ${n}`];
    case "bool": return [`bool ${n}`];
    case "string": return [`char* ${n}`];
    case "char[]": return [`char* ${n}`, `int ${n}Size`];
    case "int[]": return [`int* ${n}`, `int ${n}Size`];
    case "string[]": return [`char** ${n}`, `int ${n}Size`];
    case "int[][]": return [`int** ${n}`, `int ${n}Size`, `int* ${n}ColSize`];
    case "char[][]": return [`char** ${n}`, `int ${n}Size`, `int* ${n}ColSize`];
    case "TreeNode": return [`struct TreeNode* ${n}`];
    case "ListNode": case "ListNodeCycle": return [`struct ListNode* ${n}`];
    case "ListNode[]": return [`struct ListNode** ${n}`, `int ${n}Size`];
    case "GraphNode": return [`struct Node* ${n}`];
    default: throw new Error("C param type " + t);
  }
}
function cRet(t) { // [c type, extra params, default-return lines]
  switch (t) {
    case "int": return ["int", [], ["return 0;"]];
    case "double": return ["double", [], ["return 0;"]];
    case "bool": return ["bool", [], ["return false;"]];
    case "string": return ["char*", [], ['return "";']];
    case "int[]": return ["int*", ["int* returnSize"], ["*returnSize = 0;", "return NULL;"]];
    case "string[]": return ["char**", ["int* returnSize"], ["*returnSize = 0;", "return NULL;"]];
    case "int[][]": return ["int**", ["int* returnSize", "int** returnColumnSizes"], ["*returnSize = 0;", "*returnColumnSizes = NULL;", "return NULL;"]];
    case "string[][]": return ["char***", ["int* returnSize", "int** returnColumnSizes"], ["*returnSize = 0;", "*returnColumnSizes = NULL;", "return NULL;"]];
    case "TreeNode": return ["struct TreeNode*", [], ["return NULL;"]];
    case "ListNode": return ["struct ListNode*", [], ["return NULL;"]];
    case "GraphNode": return ["struct Node*", [], ["return NULL;"]];
    default: throw new Error("C ret type " + t);
  }
}
const cDesign = (p, name) => lowerFirst(p.fn) + upperFirst(name);
const cType = (t) => ({ int: "int", double: "double", bool: "bool", string: "char*" }[t]);

function cStarter(p) {
  const L = [];
  if (usesTree(p)) L.push("// struct TreeNode { int val; struct TreeNode *left, *right; };");
  if (usesList(p)) L.push("// struct ListNode { int val; struct ListNode *next; };");
  if (usesGraph(p)) L.push("// struct Node { int val; int numNeighbors; struct Node** neighbors; };");
  if (p.kind === "function") {
    const [rt, extra, body] = cRet(p.ret);
    const ps = [...p.params.flatMap(([n, t]) => cParam(n, t)), ...extra].join(", ");
    L.push("", `${rt} ${p.fn}(${ps}) {`, "    // write your code here", ...body.map((b) => "    " + b), "}");
  } else if (p.kind === "codec") {
    L.push("", "char* serialize(struct TreeNode* root) {", "    return \"\";", "}", "",
      "struct TreeNode* deserialize(char* data) {", "    return NULL;", "}");
  } else {
    L.push("", "typedef struct {", "    // your data here", `} ${p.fn};`, "");
    const cps = (p.ctor || []).map(([n, t]) => `${cType(t)} ${n}`).join(", ");
    L.push(`${p.fn}* ${cDesign(p, "create")}(${cps}) {`, "    return NULL;", "}");
    for (const [name, ps, ret] of p.methods) {
      const params = [`${p.fn}* obj`, ...ps.map(([n, t]) => `${cType(t)} ${n}`), ...(ret === "int[]" ? ["int* returnSize"] : [])].join(", ");
      const rt = ret === "void" ? "void" : ret === "int[]" ? "int*" : cType(ret);
      const body = ret === "void" ? [] : ret === "int[]" ? ["    *returnSize = 0;", "    return NULL;"] : [`    return ${ret === "string" ? '""' : "0"};`];
      L.push("", `${rt} ${cDesign(p, name)}(${params}) {`, ...body, "}");
    }
    L.push("", `void ${cDesign(p, "free")}(${p.fn}* obj) {`, "}");
  }
  return L.join("\n").replace(/^\n/, "") + "\n";
}

/* ------------------------------------------------------------------ program = prelude + user code + harness */
export function buildSource(p, lang, userCode) {
  const user = userCode.endsWith("\n") ? userCode : userCode + "\n";
  const [pre, post] = { python: pyParts, java: javaParts, c: cParts }[lang](p);
  return { source: pre + user + post, offset: pre.split("\n").length - 1 };
}

/* ====================================================================== PYTHON */
function pyParts(p) {
  let pre = String.raw`import sys, math, heapq, bisect, itertools, functools, random, json as _json, threading as _th
from typing import *
from collections import *
sys.setrecursionlimit(100000)
`;
  if (usesTree(p)) pre += "class TreeNode:\n    def __init__(self, val=0, left=None, right=None):\n        self.val = val\n        self.left = left\n        self.right = right\n";
  if (usesList(p)) pre += "class ListNode:\n    def __init__(self, val=0, next=None):\n        self.val = val\n        self.next = next\n";
  if (usesGraph(p)) pre += "class Node:\n    def __init__(self, val=0, neighbors=None):\n        self.val = val\n        self.neighbors = neighbors if neighbors is not None else []\n";

  let post = String.raw`
# ---------------- test harness (generated) ----------------
_data = sys.stdin.read().split()
_pos = 0
def _tok():
    global _pos
    t = _data[_pos]; _pos += 1
    return t
def _ri(): return int(_tok())
def _rs(): return _tok()[1:]
def _rarr(f): return [f() for _ in range(_ri())]
def _fmt(t, v):
    if t == 'double': return format(v, '.5f')
    if t == 'TreeNode': v = _tree_to_arr(v)
    elif t == 'ListNode': v = _list_to_arr(v)
    elif t == 'GraphNode': v = _graph_to_adj(v)
    return _json.dumps(v, separators=(',', ':'))
_R = {
    'int': _ri, 'double': lambda: float(_tok()), 'bool': lambda: _tok() == '1', 'string': _rs,
    'char[]': lambda: list(_rs()), 'int[]': lambda: _rarr(_ri), 'string[]': lambda: _rarr(_rs),
    'int[][]': lambda: _rarr(lambda: _rarr(_ri)), 'char[][]': lambda: _rarr(lambda: list(_rs())),
}
`;
  if (usesTree(p)) post += String.raw`def _arr_to_tree(arr):
    if not arr or arr[0] is None: return None
    root = TreeNode(arr[0]); q = deque([root]); i = 1
    while q and i < len(arr):
        n = q.popleft()
        if i < len(arr) and arr[i] is not None:
            n.left = TreeNode(arr[i]); q.append(n.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            n.right = TreeNode(arr[i]); q.append(n.right)
        i += 1
    return root
def _tree_to_arr(root):
    if root is None: return []
    out, q = [], deque([root])
    while q:
        n = q.popleft()
        if n is None: out.append(None)
        else:
            out.append(n.val); q.append(n.left); q.append(n.right)
    while out and out[-1] is None: out.pop()
    return out
def _rtree():
    n = _ri()
    return _arr_to_tree([None if t == 'N' else int(t) for t in [_tok() for _ in range(n)]])
_R['TreeNode'] = _rtree
`;
  if (usesList(p)) post += String.raw`def _mklist(a):
    h = None
    for v in reversed(a): h = ListNode(v, h)
    return h
def _list_to_arr(h):
    out, seen = [], set()
    while h is not None and id(h) not in seen:
        seen.add(id(h)); out.append(h.val); h = h.next
    return out
def _rcyc():
    a = _rarr(_ri); pos = _ri(); h = _mklist(a)
    if pos >= 0 and h is not None:
        nodes, c = [], h
        while c: nodes.append(c); c = c.next
        nodes[-1].next = nodes[pos]
    return h
_R['ListNode'] = lambda: _mklist(_rarr(_ri))
_R['ListNode[]'] = lambda: [_mklist(_rarr(_ri)) for _ in range(_ri())]
_R['ListNodeCycle'] = _rcyc
`;
  if (usesGraph(p)) post += String.raw`def _rgraph():
    adj = _rarr(lambda: _rarr(_ri))
    if not adj: return None
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, nb in enumerate(adj): nodes[i].neighbors = [nodes[j - 1] for j in nb]
    return nodes[0]
def _graph_nodes(node):
    if node is None: return []
    seen, order, q = {id(node)}, [node], deque([node])
    while q:
        n = q.popleft()
        for m in n.neighbors:
            if id(m) not in seen: seen.add(id(m)); order.append(m); q.append(m)
    return order
def _graph_to_adj(node):
    order = _graph_nodes(node)
    if not order: return []
    adj = [[] for _ in range(max(n.val for n in order))]
    for n in order: adj[n.val - 1] = [m.val for m in n.neighbors]
    return adj
_R['GraphNode'] = _rgraph
`;
  const err = String.raw`print("ERROR " + type(e).__name__ + ": " + str(e).replace("\n", " ")[:300])`;
  if (p.kind === "function") {
    const reads = p.params.map(([, t]) => `_R['${t}']()`).join(", ");
    const graphCheck = p.ret === "GraphNode" && p.params.some(([, t]) => t === "GraphNode");
    post += `def _run():
    for _ in range(_ri()):
        args = [${reads}]
        try:
${graphCheck ? "            _orig = set(id(n) for n in _graph_nodes(args[0]))\n" : ""}            res = Solution().${p.fn}(*args)
${graphCheck ? "            if any(id(n) in _orig for n in _graph_nodes(res)):\n                print('\"SHARED\"'); sys.stdout.flush(); continue\n" : ""}            print(_fmt('${p.ret}', res))
        except BaseException as e:
            ${err}
        sys.stdout.flush()
`;
  } else if (p.kind === "codec") {
    post += `def _run():
    for _ in range(_ri()):
        root = _R['TreeNode']()
        try:
            c = Codec()
            print(_fmt('TreeNode', c.deserialize(c.serialize(root))))
        except BaseException as e:
            ${err}
        sys.stdout.flush()
`;
  } else {
    const sigs = designSigs(p);
    const sigJs = Object.entries(sigs).map(([n, s]) => `${JSON.stringify(n)}: ([${s.args.map(([, t]) => `'${t}'`).join(", ")}], '${s.ret}')`).join(", ");
    post += `_SIG = {${sigJs}}
def _run():
    for _ in range(_ri()):
        ops = []
        for _i in range(_ri()):
            name = _tok(); at, rt = _SIG[name]
            ops.append((name, [_R[t]() for t in at], rt))
        try:
            obj, outs = None, []
            for name, args, rt in ops:
                if name == '${p.fn}':
                    obj = ${p.fn}(*args); outs.append('null')
                else:
                    r = getattr(obj, name)(*args)
                    outs.append('null' if rt == 'void' else _fmt(rt, r))
            print('[' + ','.join(outs) + ']')
        except BaseException as e:
            ${err}
        sys.stdout.flush()
`;
  }
  post += String.raw`try: _th.stack_size(128 * 1024 * 1024)
except Exception: pass
_t = _th.Thread(target=_run); _t.start(); _t.join()
`;
  return [pre, post];
}

/* ====================================================================== JAVA */
function javaParts(p) {
  const pre = "import java.util.*;\nimport java.io.*;\n";
  let post = "\n";
  if (usesTree(p)) post += "class TreeNode { int val; TreeNode left; TreeNode right; TreeNode() {} TreeNode(int val) { this.val = val; } TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; } }\n";
  if (usesList(p)) post += "class ListNode { int val; ListNode next; ListNode() {} ListNode(int val) { this.val = val; } ListNode(int val, ListNode next) { this.val = val; this.next = next; } }\n";
  if (usesGraph(p)) post += "class Node { public int val; public List<Node> neighbors; public Node() { val = 0; neighbors = new ArrayList<Node>(); } public Node(int _val) { val = _val; neighbors = new ArrayList<Node>(); } public Node(int _val, ArrayList<Node> _neighbors) { val = _val; neighbors = _neighbors; } }\n";
  post += String.raw`public class Main {
    static String[] T; static int P = 0;
    static String tok() { return T[P++]; }
    static int ni() { return Integer.parseInt(tok()); }
    static double nd() { return Double.parseDouble(tok()); }
    static boolean nb() { return tok().equals("1"); }
    static String ns() { return tok().substring(1); }
    static int[] ia() { int n = ni(); int[] a = new int[n]; for (int i = 0; i < n; i++) a[i] = ni(); return a; }
    static int[][] ia2() { int n = ni(); int[][] a = new int[n][]; for (int i = 0; i < n; i++) a[i] = ia(); return a; }
    static String[] sa() { int n = ni(); String[] a = new String[n]; for (int i = 0; i < n; i++) a[i] = ns(); return a; }
    static char[] ca() { return ns().toCharArray(); }
    static char[][] ca2() { int n = ni(); char[][] a = new char[n][]; for (int i = 0; i < n; i++) a[i] = ns().toCharArray(); return a; }
    static String f(int v) { return "" + v; }
    static String f(boolean v) { return v ? "true" : "false"; }
    static String f(double v) { return String.format(Locale.ROOT, "%.5f", v); }
    static String f(String s) { return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\""; }
    static String f(int[] a) { if (a == null) return "[]"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(a[i]); } return b.append(']').toString(); }
    static String f(int[][] a) { if (a == null) return "[]"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(f(a[i])); } return b.append(']').toString(); }
    static String f(String[] a) { if (a == null) return "[]"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(f(a[i])); } return b.append(']').toString(); }
    static String f(String[][] a) { if (a == null) return "[]"; StringBuilder b = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(f(a[i])); } return b.append(']').toString(); }
`;
  if (usesTree(p)) post += String.raw`    static TreeNode tree() {
        int n = ni(); Integer[] a = new Integer[n];
        for (int i = 0; i < n; i++) { String s = tok(); a[i] = s.equals("N") ? null : Integer.valueOf(s); }
        if (n == 0 || a[0] == null) return null;
        TreeNode root = new TreeNode(a[0]); ArrayDeque<TreeNode> q = new ArrayDeque<>(); q.add(root); int i = 1;
        while (!q.isEmpty() && i < n) {
            TreeNode c = q.poll();
            if (i < n) { if (a[i] != null) { c.left = new TreeNode(a[i]); q.add(c.left); } i++; }
            if (i < n) { if (a[i] != null) { c.right = new TreeNode(a[i]); q.add(c.right); } i++; }
        }
        return root;
    }
    static String f(TreeNode root) {
        if (root == null) return "[]";
        ArrayList<String> out = new ArrayList<>(); LinkedList<TreeNode> q = new LinkedList<>(); q.add(root);
        while (!q.isEmpty()) { TreeNode c = q.poll(); if (c == null) { out.add("null"); } else { out.add("" + c.val); q.add(c.left); q.add(c.right); } }
        int end = out.size(); while (end > 0 && out.get(end - 1).equals("null")) end--;
        return "[" + String.join(",", out.subList(0, end)) + "]";
    }
`;
  if (usesList(p)) post += String.raw`    static ListNode mklist(int[] a) { ListNode h = null; for (int i = a.length - 1; i >= 0; i--) h = new ListNode(a[i], h); return h; }
    static ListNode list() { return mklist(ia()); }
    static ListNode[] lists() { int n = ni(); ListNode[] r = new ListNode[n]; for (int i = 0; i < n; i++) r[i] = list(); return r; }
    static ListNode cyc() {
        int[] a = ia(); int pos = ni(); ListNode h = mklist(a);
        if (pos >= 0 && h != null) { ArrayList<ListNode> nodes = new ArrayList<>(); for (ListNode c = h; c != null; c = c.next) nodes.add(c); nodes.get(nodes.size() - 1).next = nodes.get(pos); }
        return h;
    }
    static String f(ListNode h) {
        StringBuilder b = new StringBuilder("["); IdentityHashMap<ListNode, Boolean> seen = new IdentityHashMap<>(); boolean first = true;
        while (h != null && !seen.containsKey(h)) { seen.put(h, true); if (!first) b.append(','); b.append(h.val); first = false; h = h.next; }
        return b.append(']').toString();
    }
`;
  if (usesGraph(p)) post += String.raw`    static Node graph() {
        int[][] adj = ia2(); if (adj.length == 0) return null;
        Node[] ns = new Node[adj.length]; for (int i = 0; i < ns.length; i++) ns[i] = new Node(i + 1);
        for (int i = 0; i < ns.length; i++) for (int j : adj[i]) ns[i].neighbors.add(ns[j - 1]);
        return ns[0];
    }
    static ArrayList<Node> gnodes(Node s) {
        ArrayList<Node> order = new ArrayList<>(); if (s == null) return order;
        IdentityHashMap<Node, Boolean> seen = new IdentityHashMap<>(); ArrayDeque<Node> q = new ArrayDeque<>();
        seen.put(s, true); order.add(s); q.add(s);
        while (!q.isEmpty()) { Node c = q.poll(); for (Node m : c.neighbors) if (!seen.containsKey(m)) { seen.put(m, true); order.add(m); q.add(m); } }
        return order;
    }
    static String f(Node s) {
        ArrayList<Node> order = gnodes(s); if (order.isEmpty()) return "[]";
        int mx = 0; for (Node n : order) mx = Math.max(mx, n.val);
        StringBuilder[] rows = new StringBuilder[mx];
        for (Node n : order) { StringBuilder b = new StringBuilder("["); for (int i = 0; i < n.neighbors.size(); i++) { if (i > 0) b.append(','); b.append(n.neighbors.get(i).val); } rows[n.val - 1] = b.append(']'); }
        StringBuilder out = new StringBuilder("["); for (int i = 0; i < mx; i++) { if (i > 0) out.append(','); out.append(rows[i] == null ? "[]" : rows[i]); }
        return out.append(']').toString();
    }
`;
  const read = { int: "ni()", double: "nd()", bool: "nb()", string: "ns()", "char[]": "ca()", "char[][]": "ca2()", "int[]": "ia()",
    "string[]": "sa()", "int[][]": "ia2()", TreeNode: "tree()", ListNode: "list()", "ListNode[]": "lists()", ListNodeCycle: "cyc()", GraphNode: "graph()" };
  const errLine = String.raw`System.out.println("ERROR " + e.getClass().getSimpleName() + ": " + String.valueOf(e.getMessage()).replace('\n', ' '));`;
  post += "    static void run() throws Exception {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        StringBuilder sb = new StringBuilder(); String line;\n        while ((line = br.readLine()) != null) sb.append(line).append(' ');\n        T = sb.toString().trim().split(\"\\\\s+\");\n        int cases = ni();\n        for (int c = 0; c < cases; c++) {\n";
  if (p.kind === "function") {
    post += p.params.map(([, t], i) => `            ${JV_T[t]} a${i} = ${read[t]};\n`).join("");
    const graphCheck = p.ret === "GraphNode" && p.params.some(([, t]) => t === "GraphNode");
    post += `            try {\n`;
    if (graphCheck) post += `                IdentityHashMap<Node, Boolean> orig = new IdentityHashMap<>(); for (Node n : gnodes(a0)) orig.put(n, true);\n`;
    post += `                ${JV_T[p.ret]} res = new Solution().${p.fn}(${p.params.map((_, i) => "a" + i).join(", ")});\n`;
    if (graphCheck) post += `                boolean shared = false; for (Node n : gnodes(res)) if (orig.containsKey(n)) shared = true;\n                if (shared) { System.out.println("\\"SHARED\\""); System.out.flush(); continue; }\n`;
    post += `                System.out.println(f(res));\n            } catch (Throwable e) { ${errLine} }\n`;
  } else if (p.kind === "codec") {
    post += `            TreeNode root = tree();\n            try {\n                Codec cd = new Codec();\n                System.out.println(f(cd.deserialize(cd.serialize(root))));\n            } catch (Throwable e) { ${errLine} }\n`;
  } else {
    const sigs = designSigs(p);
    post += "            int n = ni(); String[] names = new String[n]; Object[][] av = new Object[n][];\n            for (int i = 0; i < n; i++) {\n                names[i] = tok(); Object[] a;\n                switch (names[i]) {\n";
    for (const [name, s] of Object.entries(sigs)) {
      post += `                    case ${JSON.stringify(name)}: a = new Object[]{${s.args.map(([, t]) => read[t]).join(", ")}}; break;\n`;
    }
    post += "                    default: a = new Object[0];\n                }\n                av[i] = a;\n            }\n            try {\n                " + p.fn + " obj = null; StringBuilder outs = new StringBuilder(\"[\");\n                for (int i = 0; i < n; i++) {\n                    if (i > 0) outs.append(',');\n                    String r = \"null\";\n                    switch (names[i]) {\n";
    post += `                        case ${JSON.stringify(p.fn)}: obj = new ${p.fn}(${(p.ctor || []).map(([, t], k) => `(${{ int: "Integer", double: "Double", bool: "Boolean", string: "String" }[t]}) av[i][${k}]`).join(", ")}); break;\n`;
    for (const [name, ps, ret] of p.methods) {
      const call = `obj.${name}(${ps.map(([, t], k) => `(${{ int: "Integer", double: "Double", bool: "Boolean", string: "String" }[t]}) av[i][${k}]`).join(", ")})`;
      post += `                        case ${JSON.stringify(name)}: ${ret === "void" ? call + ";" : `r = f(${call});`} break;\n`;
    }
    post += `                    }\n                    outs.append(r);\n                }\n                System.out.println(outs.append(']'));\n            } catch (Throwable e) { ${errLine} }\n`;
  }
  post += "            System.out.flush();\n        }\n    }\n";
  post += "    public static void main(String[] args) throws Exception {\n        Thread t = new Thread(null, () -> { try { run(); } catch (Exception e) { e.printStackTrace(); } }, \"main\", 1L << 29);\n        t.start(); t.join();\n    }\n}\n";
  return [pre, post];
}

/* ====================================================================== C */
function cParts(p) {
  let pre = "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <stdbool.h>\n#include <limits.h>\n";
  if (usesTree(p)) pre += "struct TreeNode { int val; struct TreeNode *left; struct TreeNode *right; };\n";
  if (usesList(p)) pre += "struct ListNode { int val; struct ListNode *next; };\n";
  if (usesGraph(p)) pre += "struct Node { int val; int numNeighbors; struct Node** neighbors; };\n";

  let post = String.raw`
/* ---------------- test harness (generated) ---------------- */
static char _buf[1 << 20];
static char* _dup(const char* s) { size_t n = strlen(s); char* r = (char*)malloc(n + 1); memcpy(r, s, n + 1); return r; }
static int _ri(void) { int x = 0; if (scanf("%d", &x) != 1) return 0; return x; }
static double _rd(void) { double x = 0; if (scanf("%lf", &x) != 1) return 0; return x; }
static char* _rs(void) { if (scanf("%s", _buf) != 1) return _dup(""); return _dup(_buf + 1); }
static int* _ria(int* n) { *n = _ri(); int* a = (int*)malloc(sizeof(int) * (*n > 0 ? *n : 1)); for (int i = 0; i < *n; i++) a[i] = _ri(); return a; }
static int** _ria2(int* n, int** cols) {
    *n = _ri(); int** a = (int**)malloc(sizeof(int*) * (*n > 0 ? *n : 1)); *cols = (int*)malloc(sizeof(int) * (*n > 0 ? *n : 1));
    for (int i = 0; i < *n; i++) a[i] = _ria(&(*cols)[i]);
    return a;
}
static char** _rsa(int* n) { *n = _ri(); char** a = (char**)malloc(sizeof(char*) * (*n > 0 ? *n : 1)); for (int i = 0; i < *n; i++) a[i] = _rs(); return a; }
static char** _rca2(int* n, int** cols) {
    *n = _ri(); char** a = (char**)malloc(sizeof(char*) * (*n > 0 ? *n : 1)); *cols = (int*)malloc(sizeof(int) * (*n > 0 ? *n : 1));
    for (int i = 0; i < *n; i++) { a[i] = _rs(); (*cols)[i] = (int)strlen(a[i]); }
    return a;
}
static char* _rcs(int* n) { char* s = _rs(); *n = (int)strlen(s); return s; }
static void _pia(int* a, int n) { putchar('['); for (int i = 0; i < n; i++) { if (i) putchar(','); printf("%d", a[i]); } putchar(']'); }
static void _pia2(int** a, int n, int* cols) { putchar('['); for (int i = 0; i < n; i++) { if (i) putchar(','); _pia(a[i], cols ? cols[i] : 0); } putchar(']'); }
static void _pstr(const char* s) { putchar('"'); for (; s && *s; s++) { if (*s == '"' || *s == '\\') putchar('\\'); putchar(*s); } putchar('"'); }
static void _psa(char** a, int n) { putchar('['); for (int i = 0; i < n; i++) { if (i) putchar(','); _pstr(a[i]); } putchar(']'); }
static void _psa2(char*** a, int n, int* cols) { putchar('['); for (int i = 0; i < n; i++) { if (i) putchar(','); _psa(a[i], cols ? cols[i] : 0); } putchar(']'); }
`;
  if (usesTree(p)) post += String.raw`static struct TreeNode* _mkt(int v) { struct TreeNode* t = (struct TreeNode*)calloc(1, sizeof(struct TreeNode)); t->val = v; return t; }
static struct TreeNode* _rtree(void) {
    int n = _ri(); if (n == 0) return NULL;
    int* v = (int*)malloc(sizeof(int) * n); int* h = (int*)malloc(sizeof(int) * n); char tk[64];
    for (int i = 0; i < n; i++) { if (scanf("%63s", tk) != 1) tk[0] = 'N'; if (tk[0] == 'N') { h[i] = 0; v[i] = 0; } else { h[i] = 1; v[i] = (int)strtol(tk, NULL, 10); } }
    if (!h[0]) return NULL;
    struct TreeNode** q = (struct TreeNode**)malloc(sizeof(struct TreeNode*) * n); int qh = 0, qt = 0, i = 1;
    struct TreeNode* root = _mkt(v[0]); q[qt++] = root;
    while (qh < qt && i < n) {
        struct TreeNode* c = q[qh++];
        if (i < n) { if (h[i]) { c->left = _mkt(v[i]); q[qt++] = c->left; } i++; }
        if (i < n) { if (h[i]) { c->right = _mkt(v[i]); q[qt++] = c->right; } i++; }
    }
    return root;
}
static int _tcnt(struct TreeNode* r) { return r ? 1 + _tcnt(r->left) + _tcnt(r->right) : 0; }
static void _ptree(struct TreeNode* root) {
    if (!root) { printf("[]"); return; }
    int cnt = _tcnt(root); int cap = 2 * cnt + 3;
    struct TreeNode** q = (struct TreeNode**)malloc(sizeof(struct TreeNode*) * cap); int qh = 0, qt = 0; q[qt++] = root;
    int* vals = (int*)malloc(sizeof(int) * cap); int* isn = (int*)malloc(sizeof(int) * cap); int m = 0;
    while (qh < qt) {
        struct TreeNode* c = q[qh++];
        if (!c) { isn[m] = 1; vals[m++] = 0; } else { isn[m] = 0; vals[m++] = c->val; q[qt++] = c->left; q[qt++] = c->right; }
    }
    while (m > 0 && isn[m - 1]) m--;
    putchar('['); for (int i = 0; i < m; i++) { if (i) putchar(','); if (isn[i]) printf("null"); else printf("%d", vals[i]); } putchar(']');
}
`;
  if (usesList(p)) post += String.raw`static struct ListNode* _mkl(int* a, int n) { struct ListNode* h = NULL; for (int i = n - 1; i >= 0; i--) { struct ListNode* x = (struct ListNode*)malloc(sizeof(struct ListNode)); x->val = a[i]; x->next = h; h = x; } return h; }
static struct ListNode* _rlist(void) { int n; int* a = _ria(&n); return _mkl(a, n); }
static struct ListNode** _rlists(int* n) { *n = _ri(); struct ListNode** r = (struct ListNode**)malloc(sizeof(struct ListNode*) * (*n > 0 ? *n : 1)); for (int i = 0; i < *n; i++) r[i] = _rlist(); return r; }
static struct ListNode* _rcyc(void) {
    int n; int* a = _ria(&n); int pos = _ri(); struct ListNode* h = _mkl(a, n);
    if (pos >= 0 && h) { struct ListNode* at = h; for (int i = 0; i < pos; i++) at = at->next; struct ListNode* t = h; while (t->next) t = t->next; t->next = at; }
    return h;
}
static void _plist(struct ListNode* h) {
    putchar('['); int steps = 0; struct ListNode* slow = h; struct ListNode* fast = h; int cyc = 0;
    while (h && steps < 2000000) { if (steps) putchar(','); printf("%d", h->val); h = h->next; steps++; if (steps % 2 == 0) { slow = slow->next; } if (fast && fast->next) { fast = fast->next->next; } else fast = NULL; if (fast && fast == slow) { cyc = 1; } if (cyc) { break; } }
    putchar(']');
}
`;
  if (usesGraph(p)) post += String.raw`static struct Node* _rgraph(void) {
    int n; int* cols; int** adj = _ria2(&n, &cols); if (n == 0) return NULL;
    struct Node** ns = (struct Node**)malloc(sizeof(struct Node*) * n);
    for (int i = 0; i < n; i++) { ns[i] = (struct Node*)calloc(1, sizeof(struct Node)); ns[i]->val = i + 1; }
    for (int i = 0; i < n; i++) { ns[i]->numNeighbors = cols[i]; ns[i]->neighbors = (struct Node**)malloc(sizeof(struct Node*) * (cols[i] > 0 ? cols[i] : 1)); for (int j = 0; j < cols[i]; j++) ns[i]->neighbors[j] = ns[adj[i][j] - 1]; }
    return ns[0];
}
static int _gcollect(struct Node* s, struct Node** order) {
    if (!s) return 0; int qh = 0, qt = 0; order[qt++] = s;
    while (qh < qt) { struct Node* c = order[qh++]; for (int j = 0; j < c->numNeighbors; j++) { struct Node* m = c->neighbors[j]; int seen = 0; for (int k = 0; k < qt; k++) if (order[k] == m) { seen = 1; break; } if (!seen && qt < 1000) order[qt++] = m; } }
    return qt;
}
static void _pgraph(struct Node* s) {
    static struct Node* order[1005]; int cnt = _gcollect(s, order); if (!cnt) { printf("[]"); return; }
    int mx = 0; for (int i = 0; i < cnt; i++) if (order[i]->val > mx) mx = order[i]->val;
    putchar('[');
    for (int v = 1; v <= mx; v++) {
        if (v > 1) putchar(',');
        putchar('['); struct Node* n = NULL; for (int i = 0; i < cnt; i++) if (order[i]->val == v) n = order[i];
        if (n) for (int j = 0; j < n->numNeighbors; j++) { if (j) putchar(','); printf("%d", n->neighbors[j]->val); }
        putchar(']');
    }
    putchar(']');
}
`;

  // per-type: declaration + call-args for reading a parameter named a<i>
  const rd = (t, i) => {
    const a = "a" + i;
    switch (t) {
      case "int": return [`int ${a} = _ri();`, [a]];
      case "double": return [`double ${a} = _rd();`, [a]];
      case "bool": return [`bool ${a} = _ri() != 0;`, [a]];
      case "string": return [`char* ${a} = _rs();`, [a]];
      case "char[]": return [`int ${a}n; char* ${a} = _rcs(&${a}n);`, [a, a + "n"]];
      case "int[]": return [`int ${a}n; int* ${a} = _ria(&${a}n);`, [a, a + "n"]];
      case "string[]": return [`int ${a}n; char** ${a} = _rsa(&${a}n);`, [a, a + "n"]];
      case "int[][]": return [`int ${a}n; int* ${a}c; int** ${a} = _ria2(&${a}n, &${a}c);`, [a, a + "n", a + "c"]];
      case "char[][]": return [`int ${a}n; int* ${a}c; char** ${a} = _rca2(&${a}n, &${a}c);`, [a, a + "n", a + "c"]];
      case "TreeNode": return [`struct TreeNode* ${a} = _rtree();`, [a]];
      case "ListNode": return [`struct ListNode* ${a} = _rlist();`, [a]];
      case "ListNodeCycle": return [`struct ListNode* ${a} = _rcyc();`, [a]];
      case "ListNode[]": return [`int ${a}n; struct ListNode** ${a} = _rlists(&${a}n);`, [a, a + "n"]];
      case "GraphNode": return [`struct Node* ${a} = _rgraph();`, [a]];
      default: throw new Error("C read " + t);
    }
  };
  // call a function returning type t, then print the result (code string)
  const callPrint = (t, call, extraArgs) => {
    const ea = (extraArgs.length ? ", " : "") + extraArgs.join(", ");
    switch (t) {
      case "int": return `int r = ${call(ea ? extraArgs : [])}; printf("%d", r);`;
      case "double": return `double r = ${call([])}; printf("%.5f", r);`;
      case "bool": return `bool r = ${call([])}; printf(r ? "true" : "false");`;
      case "string": return `char* r = ${call([])}; _pstr(r);`;
      case "int[]": return `int rs = 0; int* r = ${call(["&rs"])}; _pia(r, r ? rs : 0);`;
      case "string[]": return `int rs = 0; char** r = ${call(["&rs"])}; _psa(r, r ? rs : 0);`;
      case "int[][]": return `int rs = 0; int* rc = NULL; int** r = ${call(["&rs", "&rc"])}; _pia2(r, r ? rs : 0, rc);`;
      case "string[][]": return `int rs = 0; int* rc = NULL; char*** r = ${call(["&rs", "&rc"])}; _psa2(r, r ? rs : 0, rc);`;
      case "TreeNode": return `struct TreeNode* r = ${call([])}; _ptree(r);`;
      case "ListNode": return `struct ListNode* r = ${call([])}; _plist(r);`;
      case "GraphNode": return `struct Node* r = ${call([])}; _pgraph(r);`;
      default: throw new Error("C print " + t);
    }
  };

  post += "int main(void) {\n    int cases = _ri();\n    for (int c = 0; c < cases; c++) {\n";
  if (p.kind === "function") {
    const reads = p.params.map(([, t], i) => rd(t, i));
    post += reads.map(([d]) => `        ${d}\n`).join("");
    const args = reads.flatMap(([, a]) => a);
    const graphCheck = p.ret === "GraphNode" && p.params.some(([, t]) => t === "GraphNode");
    if (graphCheck) post += "        static struct Node* orig[1005]; int ocnt = _gcollect(a0, orig);\n";
    post += `        ${callPrint(p.ret, (extra) => `${p.fn}(${[...args, ...extra].join(", ")})`, [])}\n`;
    if (graphCheck) {
      // re-run print check: detect shared nodes
      post = post.replace(/struct Node\* r = ([^;]+); _pgraph\(r\);/, `struct Node* r = $1; { static struct Node* got[1005]; int gcnt = _gcollect(r, got); int shared = 0; for (int x = 0; x < gcnt; x++) for (int y = 0; y < ocnt; y++) if (got[x] == orig[y]) shared = 1; if (shared) printf("\\"SHARED\\""); else _pgraph(r); }`);
    }
    post += '        printf("\\n"); fflush(stdout);\n';
  } else if (p.kind === "codec") {
    post += "        struct TreeNode* root = _rtree();\n        char* s = serialize(root);\n        struct TreeNode* t = deserialize(s);\n        _ptree(t); printf(\"\\n\"); fflush(stdout);\n";
  } else {
    const sigs = designSigs(p);
    const maxArgs = Math.max(1, ...Object.values(sigs).map((s) => s.args.length));
    post += `        int n = _ri(); char** names = (char**)malloc(sizeof(char*) * (n > 0 ? n : 1));\n        union Arg { int i; double d; char* s; };\n        union Arg (*av)[${maxArgs}] = (union Arg (*)[${maxArgs}])malloc(sizeof(union Arg) * ${maxArgs} * (n > 0 ? n : 1));\n        for (int i = 0; i < n; i++) {\n            if (scanf("%s", _buf) != 1) _buf[0] = 0; names[i] = _dup(_buf);\n`;
    let first = true;
    for (const [name, s] of Object.entries(sigs)) {
      post += `            ${first ? "" : "else "}if (strcmp(names[i], ${JSON.stringify(name)}) == 0) {${s.args.map(([, t], k) => ` av[i][${k}].${{ int: "i", bool: "i", double: "d", string: "s" }[t]} = ${{ int: "_ri()", bool: "_ri()", double: "_rd()", string: "_rs()" }[t]};`).join("")} }\n`;
      first = false;
    }
    post += `        }\n        ${p.fn}* obj = NULL; putchar('[');\n        for (int i = 0; i < n; i++) {\n            if (i) putchar(',');\n`;
    first = true;
    for (const [name, s] of Object.entries(sigs)) {
      const argsC = s.args.map(([, t], k) => `av[i][${k}].${{ int: "i", bool: "i", double: "d", string: "s" }[t]}`);
      let body;
      if (name === p.fn) body = `obj = ${cDesign(p, "create")}(${argsC.join(", ")}); printf("null");`;
      else {
        const call = `${cDesign(p, name)}(${["obj", ...argsC].join(", ")})`;
        body = s.ret === "void" ? `${call}; printf("null");`
          : s.ret === "int" ? `printf("%d", ${call});`
          : s.ret === "bool" ? `printf(${call} ? "true" : "false");`
          : s.ret === "double" ? `printf("%.5f", ${call});`
          : s.ret === "int[]" ? `{ int rs = 0; int* r = ${cDesign(p, name)}(${["obj", ...argsC, "&rs"].join(", ")}); _pia(r, r ? rs : 0); }`
          : `_pstr(${call});`;
      }
      post += `            ${first ? "" : "else "}if (strcmp(names[i], ${JSON.stringify(name)}) == 0) { ${body} }\n`;
      first = false;
    }
    post += `        }\n        putchar(']'); if (obj) ${cDesign(p, "free")}(obj); printf("\\n"); fflush(stdout);\n`;
  }
  post += "    }\n    return 0;\n}\n";
  return [pre, post];
}

/* ------------------------------------------------------------------ error line fix-up */
export function fixErrorLines(text, lang, offset) {
  if (!text) return text;
  const re = lang === "python" ? /(File "[^"]*main\.py", line )(\d+)/g : lang === "java" ? /(Main\.java:)(\d+)/g : /(main\.c:)(\d+)/g;
  return text.replace(re, (m, a, n) => {
    const k = Number(n) - offset;
    return k > 0 ? a + k : a + n + " (harness)";
  });
}

/* ------------------------------------------------------------------ display helpers */
export function showInput(p, test) {
  if (p.kind === "function") return p.params.map(([n], i) => `${n} = ${JSON.stringify(test.in[i])}`).join("\n");
  if (p.kind === "codec") return `root = ${JSON.stringify(test.in)}`;
  const ops = test.in.ops.map((op, i) => `${op}(${test.in.args[i].map((a) => JSON.stringify(a)).join(", ")})`);
  return ops.join("\n");
}
export function showOutput(p, v) {
  if (v === undefined) return "(no output)";
  return typeof v === "string" ? (p.ret === "string" ? JSON.stringify(v) : v) : JSON.stringify(v);
}
