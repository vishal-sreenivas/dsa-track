"""Helpers shared by problem specs (scripts/batches/*.py) and the build script.

JSON-level value conventions (what appears in `tests`):
  int, double, bool, string        -> plain JSON values
  int[] / string[] / int[][] ...   -> JSON arrays
  char[]                           -> a string, e.g. "AABC"          (python ref receives list of 1-char strings)
  char[][]                         -> array of row strings ["ABCE","SFCS"]  (python ref receives list of lists of chars)
  TreeNode                         -> level-order array with null, e.g. [3,9,20,null,null,15,7]   ([] = empty tree)
  ListNode                         -> array of ints [1,2,3]                ([] = empty list)
  ListNode[]                       -> array of arrays [[1,4,5],[1,3,4]]
  ListNodeCycle                    -> [values, pos]  e.g. [[3,2,0,-4], 1]  (tail links to index pos; pos = -1 means no cycle)
  GraphNode                        -> adjacency list, 1-indexed neighbours  [[2,4],[1,3],[2,4],[1,3]]  ([] = null graph)
"""
from collections import deque


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Node:  # graph node (LeetCode "Clone Graph")
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []


# ---------------- trees ----------------
def arr_to_tree(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    q = deque([root])
    i = 1
    while q and i < len(arr):
        n = q.popleft()
        if i < len(arr) and arr[i] is not None:
            n.left = TreeNode(arr[i])
            q.append(n.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            n.right = TreeNode(arr[i])
            q.append(n.right)
        i += 1
    return root


def tree_to_arr(root):
    if root is None:
        return []
    out, q = [], deque([root])
    while q:
        n = q.popleft()
        if n is None:
            out.append(None)
        else:
            out.append(n.val)
            q.append(n.left)
            q.append(n.right)
    while out and out[-1] is None:
        out.pop()
    return out


# ---------------- linked lists ----------------
def arr_to_list(arr):
    head = None
    for v in reversed(arr):
        head = ListNode(v, head)
    return head


def list_to_arr(head):
    out, seen = [], set()
    while head is not None and id(head) not in seen:
        seen.add(id(head))
        out.append(head.val)
        head = head.next
    return out


def arr_to_cycle_list(arr, pos):
    head = arr_to_list(arr)
    if pos is not None and pos >= 0 and head is not None:
        nodes, cur = [], head
        while cur:
            nodes.append(cur)
            cur = cur.next
        nodes[-1].next = nodes[pos]
    return head


# ---------------- graphs ----------------
def adj_to_graph(adj):
    if not adj:
        return None
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, nb in enumerate(adj):
        nodes[i].neighbors = [nodes[j - 1] for j in nb]
    return nodes[0]


def graph_to_adj(node):
    if node is None:
        return []
    seen, order, q = {id(node)}, [node], deque([node])
    while q:
        n = q.popleft()
        for m in n.neighbors:
            if id(m) not in seen:
                seen.add(id(m))
                order.append(m)
                q.append(m)
    size = max(n.val for n in order)
    adj = [[] for _ in range(size)]
    for n in order:
        adj[n.val - 1] = [m.val for m in n.neighbors]
    return adj


# ---------------- JSON <-> python objects, by type name ----------------
def from_json(t, v):
    if t == "TreeNode":
        return arr_to_tree(v)
    if t == "ListNode":
        return arr_to_list(v)
    if t == "ListNode[]":
        return [arr_to_list(a) for a in v]
    if t == "ListNodeCycle":
        return arr_to_cycle_list(v[0], v[1])
    if t == "GraphNode":
        return adj_to_graph(v)
    if t == "char[]":
        return list(v)
    if t == "char[][]":
        return [list(r) for r in v]
    return v


def to_json(t, v):
    if t == "TreeNode":
        return tree_to_arr(v)
    if t == "ListNode":
        return list_to_arr(v)
    if t == "GraphNode":
        return graph_to_adj(v)
    if t == "double":
        return float(v)
    return v


# ---------------- comparison modes ----------------
import json as _json


def _key(x):
    return _json.dumps(x, sort_keys=True, separators=(",", ":"))


def norm(cmp, v):
    """Normalise a result so equal answers compare equal. Mirrors the browser's comparison."""
    if cmp == "unordered":
        return sorted(v, key=_key)
    if cmp == "unordered2":
        return sorted([sorted(x, key=_key) for x in v], key=_key)
    if cmp == "double":
        return round(v, 4)
    return v


def same(cmp, a, b):
    return _key(norm(cmp, a)) == _key(norm(cmp, b))
