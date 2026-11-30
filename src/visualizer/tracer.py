# Runs inside Pyodide (in a Web Worker).
# viz_trace() runs the user's code under sys.settrace and records, for every line executed in
# any function the user wrote, the line number and a JSON snapshot of that frame's locals.
# Objects (ListNode, TreeNode, Trie nodes, `self` of a design class, ...) are sent as
# {"$ref": id} plus a per-event "heap" {id: {"$cls": name, field: value}} so the page can draw them.
import json
import sys
from typing import List, Optional, Dict, Tuple, Set  # noqa: F401  (available to user code)

MAX_EVENTS = 4000
MAX_OBJECTS = 400
USER_FILE = "<user>"


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


class Node:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []


class TooManySteps(Exception):
    pass


# ---------------------------------------------------------------- building inputs
def _list(vals):
    dummy = ListNode()
    cur = dummy
    for v in vals:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next


def _tree(vals):
    if not vals or vals[0] is None:
        return None
    root = TreeNode(vals[0])
    queue, qi, i = [root], 0, 1
    while i < len(vals) and qi < len(queue):
        node = queue[qi]
        qi += 1
        if i < len(vals) and vals[i] is not None:
            node.left = TreeNode(vals[i])
            queue.append(node.left)
        i += 1
        if i < len(vals) and vals[i] is not None:
            node.right = TreeNode(vals[i])
            queue.append(node.right)
        i += 1
    return root


def _graph(adj):
    if not adj:
        return None
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, nb in enumerate(adj):
        nodes[i].neighbors = [nodes[j - 1] for j in nb]
    return nodes[0]


def _build(t, v):
    if t == "ListNode":
        return _list(v)
    if t == "ListNodeCycle":
        vals, pos = v
        head = _list(vals)
        if head is not None and pos is not None and pos >= 0:
            tail, target, k = head, None, 0
            while True:
                if k == pos:
                    target = tail
                if tail.next is None:
                    break
                tail, k = tail.next, k + 1
            tail.next = target
        return head
    if t == "ListNode[]":
        return [_list(x) for x in v]
    if t == "TreeNode":
        return _tree(v)
    if t == "GraphNode":
        return _graph(v)
    if t == "char[][]":
        return [list(r) for r in v]
    if t == "char[]":
        return list(v) if isinstance(v, str) else v
    return v


def _plain(v, depth=0):
    """Return value → plain JSON (lists for linked lists, level order for trees)."""
    if depth > 6:
        return repr(v)
    if isinstance(v, ListNode):
        out, seen = [], set()
        while v is not None and id(v) not in seen and len(out) < 200000:
            seen.add(id(v))
            out.append(v.val)
            v = v.next
        return out
    if isinstance(v, TreeNode):
        out, q, i = [], [v], 0
        while i < len(q) and len(out) < 200000:
            n = q[i]
            i += 1
            out.append(None if n is None else n.val)
            if n is not None:
                q.extend([n.left, n.right])
        while out and out[-1] is None:
            out.pop()
        return out
    if isinstance(v, Node):
        return v.val
    if isinstance(v, (list, tuple)):
        return [_plain(x, depth + 1) for x in v]
    if isinstance(v, float):
        return round(v, 5)
    if v is None or isinstance(v, (bool, int, str)):
        return v
    return repr(v)


def _plain_ret(t, v):
    """Like the judge: an empty list/tree is [], a graph is its adjacency list."""
    if t in ("ListNode", "TreeNode") and v is None:
        return []
    if t == "GraphNode":
        if v is None:
            return []
        seen, order, q = {id(v)}, [], [v]
        while q:
            n = q.pop(0)
            order.append(n)
            for nb in n.neighbors:
                if id(nb) not in seen:
                    seen.add(id(nb))
                    q.append(nb)
        order.sort(key=lambda n: n.val)
        return [[nb.val for nb in n.neighbors] for n in order]
    return _plain(v)


# ---------------------------------------------------------------- snapshots
_ids = {}
_keep = []  # keeps objects alive so ids stay unique


def _oid(o):
    k = id(o)
    if k not in _ids:
        _ids[k] = len(_ids) + 1
        _keep.append(o)
    return _ids[k]


def _is_obj(v):
    return hasattr(v, "__dict__") and not isinstance(v, type) and not callable(v) and type(v).__module__ != "builtins"


class _Snap:
    def __init__(self):
        self.heap = {}
        self.todo = []

    def val(self, v, depth=0):
        if v is None or isinstance(v, (bool, int, str)):
            return v
        if isinstance(v, float):
            return v if v == v and v not in (float("inf"), float("-inf")) else repr(v)
        # containers first: Counter / defaultdict / OrderedDict are dicts that also have a __dict__
        is_seq = isinstance(v, (list, tuple)) or type(v).__name__ == "deque"
        if (is_seq or isinstance(v, (set, frozenset, dict))) and depth >= 4:
            return repr(v)[:60]
        if is_seq:
            return [self.val(x, depth + 1) for x in list(v)[:300]]
        if isinstance(v, (set, frozenset)):
            try:
                items = sorted(v)
            except TypeError:
                items = list(v)
            return {"$set": [self.val(x, depth + 1) for x in items[:300]]}
        if isinstance(v, dict):
            return {"$map": [[self.val(k, depth + 1), self.val(x, depth + 1)] for k, x in list(v.items())[:300]]}
        if _is_obj(v):
            oid = _oid(v)
            if oid not in self.heap and len(self.heap) < MAX_OBJECTS:
                self.heap[oid] = None
                self.todo.append((oid, v))
            return {"$ref": oid}
        return repr(v)[:80]

    def finish(self):
        while self.todo:
            oid, o = self.todo.pop()
            fields = {"$cls": type(o).__name__}
            for k, x in vars(o).items():
                if not callable(x):
                    fields[k] = self.val(x, 1)
            self.heap[oid] = fields
        return {str(k): v for k, v in self.heap.items() if v is not None}


def _locals(frame):
    out = {}
    for k, v in frame.f_locals.items():
        if k.startswith("__") or callable(v) or isinstance(v, type):
            continue
        if k == "self" and _is_obj(v) and not vars(v):
            continue  # an empty `Solution` instance: nothing to show
        out[k] = v
    return out


# ---------------------------------------------------------------- run
def _user_line(exc):
    if isinstance(exc, SyntaxError) and exc.filename == USER_FILE:
        return exc.lineno
    line = None
    tb = exc.__traceback__
    while tb is not None:
        if tb.tb_frame.f_code.co_filename == USER_FILE:
            line = tb.tb_lineno
        tb = tb.tb_next
    return line


def _is_user_fn(v):
    code = getattr(v, "__code__", None)
    return callable(v) and code is not None and code.co_filename == USER_FILE


def _find_entry(ns, entry):
    """A module-level function, or a method of `class Solution` (LeetCode style)."""
    fn = ns.get(entry)
    if _is_user_fn(fn):
        return fn
    for v in list(ns.values()):
        if isinstance(v, type) and getattr(v, "__module__", "") == "__viz__" and _is_user_fn(getattr(v, entry, None)):
            return getattr(v(), entry)
    fns = [v for v in ns.values() if _is_user_fn(v)]
    if fns:
        return fns[0]
    raise NameError(f"define {entry}(...) (or class Solution with a {entry} method)")


def viz_trace(src, entry, args_src, spec_src="null"):
    events = []
    frame_ids = {}
    stack = []
    cur = {"op": None}
    spec = json.loads(spec_src) or {}
    kind = spec.get("kind", "function")

    def tracer(frame, event, arg):
        code = frame.f_code
        if code.co_filename != USER_FILE or code.co_name.startswith("<"):
            return None
        if event == "call":
            frame_ids[id(frame)] = len(frame_ids) + 1
            stack.append(id(frame))
            return tracer
        if event in ("line", "return"):
            snap = _Snap()
            ev = {"e": event, "line": frame.f_lineno, "f": frame_ids.get(id(frame), 0), "fn": code.co_name,
                  "d": len(stack), "vars": {k: snap.val(v) for k, v in _locals(frame).items()}}
            if event == "return":
                ev["ret"] = snap.val(arg)
            heap = snap.finish()
            if heap:
                ev["heap"] = heap
            if cur["op"]:
                ev["op"] = cur["op"]
            events.append(ev)
            if event == "return" and stack:
                stack.pop()
            if len(events) >= MAX_EVENTS:
                raise TooManySteps()
        return tracer

    try:
        ns = {"__name__": "__viz__", "ListNode": ListNode, "TreeNode": TreeNode, "Node": Node,
              "List": List, "Optional": Optional, "Dict": Dict, "Tuple": Tuple, "Set": Set}
        exec(compile(src, USER_FILE, "exec"), ns)
        args = json.loads(args_src)
        args = list(args) if isinstance(args, list) else [args]
        params = spec.get("params") or []
        result = None

        sys.settrace(tracer)
        try:
            if kind == "design":
                cls = ns.get(spec["fn"])
                if not isinstance(cls, type):
                    raise NameError(f"define class {spec['fn']}")
                ops, op_args = args
                inst, outs = None, []
                for op, a in zip(ops, op_args):
                    cur["op"] = f"{op}({', '.join(json.dumps(x) for x in a)})"
                    if inst is None:
                        inst = cls(*a)
                        outs.append(None)
                    else:
                        outs.append(_plain(getattr(inst, op)(*a)))
                result = outs
            elif kind == "codec":
                cls = ns.get("Codec")
                if not isinstance(cls, type):
                    raise NameError("define class Codec")
                root = _tree(args[0])
                cur["op"] = "serialize(root)"
                data = cls().serialize(root)
                cur["op"] = f"deserialize({json.dumps(data)[:40]})"
                result = _plain_ret("TreeNode", cls().deserialize(data))
            else:
                fn = _find_entry(ns, entry)
                built = [_build(params[i][1], a) if i < len(params) else a for i, a in enumerate(args)]
                result = _plain_ret(spec.get("ret"), fn(*built))
        finally:
            sys.settrace(None)
        return json.dumps({"ok": True, "events": events, "result": result})
    except TooManySteps:
        sys.settrace(None)
        return json.dumps({"ok": True, "events": events, "truncated": MAX_EVENTS})
    except BaseException as exc:
        sys.settrace(None)
        return json.dumps({"ok": False, "error": f"{type(exc).__name__}: {exc}", "line": _user_line(exc)})
