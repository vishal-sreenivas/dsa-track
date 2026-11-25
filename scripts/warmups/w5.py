"""Warm-up specs batch w5: LC 417, 207, 684, 743, 127, 78, 39, 79, 70, 198."""
from lib import *
import random


def _t(*calls):
    return {"ops": [c[0] for c in calls], "args": [list(c[1:]) for c in calls]}


def _grid(seed, h, w, lo, hi):
    r = random.Random(seed)
    return [[r.randint(lo, hi) for _ in range(w)] for _ in range(h)]


# ---------------------------------------------------------------- 417-0
def pacific_cells(heights):
    from collections import deque
    h = len(heights)
    w = len(heights[0])
    seen = set()
    q = deque()
    for r in range(h):
        for c in range(w):
            if r == 0 or c == 0:
                seen.add((r, c))
                q.append((r, c))
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < h and 0 <= nc < w and (nr, nc) not in seen and heights[nr][nc] >= heights[r][c]:
                seen.add((nr, nc))
                q.append((nr, nc))
    return [[r, c] for r, c in sorted(seen)]


def pacific_cells_brute(heights):
    h = len(heights)
    w = len(heights[0])
    out = []
    for r in range(h):
        for c in range(w):
            stack = [(r, c)]
            vis = {(r, c)}
            ok = False
            while stack:
                x, y = stack.pop()
                if x == 0 or y == 0:
                    ok = True
                    break
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < h and 0 <= ny < w and (nx, ny) not in vis and heights[nx][ny] <= heights[x][y]:
                        vis.add((nx, ny))
                        stack.append((nx, ny))
            if ok:
                out.append([r, c])
    return out


W417_0 = dict(
    id="417-0", title="Reverse the question", fn="cellsReachingPacific",
    params=[["heights", "int[][]"]], ret="int[][]", cmp="unordered",
    desc="`heights` is a non-empty grid of heights; water in a cell can flow to a 4-neighbour of equal or lower height. The Pacific touches the top row and the left column, so water reaches it by flowing into any cell of those. Return every cell `[row, col]` from which water can reach the Pacific, in any order.",
    hint="Instead of flowing out from every cell, start a search from the top row and left column and move to neighbours of the same height or higher.",
    notes=["1 <= rows, cols <= 50", "0 <= heights[r][c] <= 1000"],
    tests=[[[[1, 2], [2, 1]]], [[[5]]], [[[3, 3, 3], [3, 3, 3]]], [[[1, 2, 3], [2, 3, 4], [3, 4, 5]]],
           [[[5, 4, 3], [4, 3, 2], [3, 2, 1]]], [[[1], [2], [1]]], [[[1, 5, 1], [5, 9, 5], [1, 5, 1]]],
           [_grid(1, 10, 10, 0, 6)], [_grid(2, 30, 30, 0, 20)]],
    examples=[([[[1, 2], [2, 1]]], [[0, 0], [0, 1], [1, 0]])],
    ref=pacific_cells, brute=pacific_cells_brute,
)


# ---------------------------------------------------------------- 417-1
def capture_regions(board):
    from collections import deque
    h = len(board)
    w = len(board[0])
    keep = set()
    q = deque()
    for r in range(h):
        for c in range(w):
            if (r in (0, h - 1) or c in (0, w - 1)) and board[r][c] == 'O':
                keep.add((r, c))
                q.append((r, c))
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < h and 0 <= nc < w and board[nr][nc] == 'O' and (nr, nc) not in keep:
                keep.add((nr, nc))
                q.append((nr, nc))
    return ["".join('O' if (r, c) in keep else 'X' for c in range(w)) for r in range(h)]


def capture_regions_brute(board):
    h = len(board)
    w = len(board[0])
    safe = [[board[r][c] == 'O' and (r in (0, h - 1) or c in (0, w - 1)) for c in range(w)] for r in range(h)]
    changed = True
    while changed:
        changed = False
        for r in range(h):
            for c in range(w):
                if board[r][c] == 'O' and not safe[r][c]:
                    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nr, nc = r + dr, c + dc
                        if 0 <= nr < h and 0 <= nc < w and safe[nr][nc]:
                            safe[r][c] = True
                            changed = True
                            break
    return ["".join('O' if safe[r][c] else 'X' for c in range(w)) for r in range(h)]


def _board(seed, h, w):
    r = random.Random(seed)
    return ["".join(r.choice("XOO") for _ in range(w)) for _ in range(h)]


W417_1 = dict(
    id="417-1", title="Surrounded regions", fn="captureRegions",
    params=[["board", "char[][]"]], ret="string[]",
    desc="`board` is a non-empty grid of the characters 'X' and 'O'. Every group of 4-connected 'O' cells that does not touch the border of the board is captured, meaning all its cells become 'X'. Return the resulting board as an array of row strings.",
    hint="Mark the border-connected O's first (DFS or BFS from the border), then flip every other O to X.",
    notes=["1 <= rows, cols <= 200", "board contains only 'X' and 'O'"],
    tests=[[["XXX", "XOX", "XXX"]], [["XOX", "XOX"]], [["O"]], [["XXXX", "XOOX", "XXOX", "XOXX"]],
           [["OOO", "OXO", "OOO"]], [["XXXXX", "XOOOX", "XOXOX", "XOOOX", "XXXXX"]], [["X"]],
           [_board(3, 8, 8)], [_board(4, 20, 20)]],
    examples=[([["XXX", "XOX", "XXX"]], ["XXX", "XXX", "XXX"]), ([["XOX", "XOX"]], ["XOX", "XOX"])],
    ref=capture_regions, brute=capture_regions_brute,
)


# ---------------------------------------------------------------- 207-0
def has_directed_cycle(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    state = [0] * n
    for s in range(n):
        if state[s]:
            continue
        state[s] = 1
        stack = [(s, 0)]
        while stack:
            u, i = stack.pop()
            if i < len(adj[u]):
                stack.append((u, i + 1))
                v = adj[u][i]
                if state[v] == 1:
                    return True
                if state[v] == 0:
                    state[v] = 1
                    stack.append((v, 0))
            else:
                state[u] = 2
    return False


def has_directed_cycle_brute(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    for s in range(n):
        seen = set()
        stack = list(adj[s])
        while stack:
            x = stack.pop()
            if x == s:
                return True
            if x not in seen:
                seen.add(x)
                stack.extend(adj[x])
    return False


def _dag(seed, n, m, back):
    r = random.Random(seed)
    perm = list(range(n))
    r.shuffle(perm)
    es = set()
    while len(es) < m:
        a, b = r.sample(range(n), 2)
        if a > b:
            a, b = b, a
        es.add((a, b))
    edges = [[perm[a], perm[b]] for a, b in sorted(es)]
    if back:
        edges.append([perm[n - 1], perm[0]])
        edges.append([perm[0], perm[n - 1]])
    return [n, edges]


W207_0 = dict(
    id="207-0", title="Cycle in a directed graph", fn="hasDirectedCycle",
    params=[["n", "int"], ["edges", "int[][]"]], ret="bool",
    desc="A directed graph has `n` nodes labelled 0..n-1 and a list `edges` of pairs `[from, to]`. Return true if the graph contains a directed cycle (a self-loop counts), otherwise false.",
    hint="DFS with three states per node: unvisited, visiting (on the current path) and done. Meeting a visiting node again means a cycle.",
    notes=["1 <= n <= 2000", "0 <= edges.length <= 5000", "edges may repeat"],
    tests=[[2, [[0, 1], [1, 0]]], [2, [[0, 1]]], [1, []], [1, [[0, 0]]], [4, [[0, 1], [1, 2], [2, 3]]],
           [4, [[0, 1], [1, 2], [2, 0], [2, 3]]], [5, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]]],
           [5, [[0, 1], [1, 2], [3, 4], [4, 3]]], _dag(5, 200, 600, False), _dag(6, 200, 600, True)],
    examples=[([2, [[0, 1], [1, 0]]], True), ([2, [[0, 1]]], False)],
    ref=has_directed_cycle, brute=has_directed_cycle_brute,
)


# ---------------------------------------------------------------- 207-1
def compute_in_degrees(n, edges):
    deg = [0] * n
    for u, v in edges:
        deg[v] += 1
    return deg


def compute_in_degrees_brute(n, edges):
    return [sum(1 for e in edges if e[1] == v) for v in range(n)]


_r207 = random.Random(7)
W207_1 = dict(
    id="207-1", title="Compute in-degrees", fn="computeInDegrees",
    params=[["n", "int"], ["edges", "int[][]"]], ret="int[]",
    desc="A directed graph has `n` nodes labelled 0..n-1 and a list `edges` of pairs `[from, to]`. Return an array of length `n` whose entry `v` is the number of edges that point into node `v` (repeated edges count each time).",
    hint="For every edge u -> v add 1 to indegree[v]. Nodes with in-degree 0 are where Kahn's algorithm starts.",
    notes=["1 <= n <= 2000", "0 <= edges.length <= 5000"],
    tests=[[3, [[0, 1], [0, 2], [1, 2]]], [1, []], [1, [[0, 0]]], [4, []], [3, [[0, 1], [0, 1], [0, 1]]],
           [5, [[4, 3], [3, 2], [2, 1], [1, 0]]], [4, [[0, 1], [1, 0], [2, 3], [3, 3]]],
           [300, [[_r207.randrange(300), _r207.randrange(300)] for _ in range(700)]]],
    examples=[([3, [[0, 1], [0, 2], [1, 2]]], [0, 1, 2])],
    ref=compute_in_degrees, brute=compute_in_degrees_brute,
)


# ---------------------------------------------------------------- 684-0
class DisjointSetUnion:
    def __init__(self, n):
        self.parent = list(range(n))
        self.groups = n

    def _find(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a, b):
        ra, rb = self._find(a), self._find(b)
        if ra != rb:
            self.parent[ra] = rb
            self.groups -= 1

    def connected(self, a, b):
        return self._find(a) == self._find(b)

    def countGroups(self):
        return self.groups


class DisjointSetUnionBrute:
    def __init__(self, n):
        self.label = list(range(n))

    def union(self, a, b):
        la, lb = self.label[a], self.label[b]
        self.label = [la if x == lb else x for x in self.label]

    def connected(self, a, b):
        return self.label[a] == self.label[b]

    def countGroups(self):
        return len(set(self.label))


_dsu_r = random.Random(9)
_dsu_calls = [("DisjointSetUnion", 40)]
for _ in range(150):
    _op = _dsu_r.choice(["union", "union", "connected", "countGroups"])
    if _op == "countGroups":
        _dsu_calls.append((_op,))
    else:
        _dsu_calls.append((_op, _dsu_r.randrange(40), _dsu_r.randrange(40)))

W684_0 = dict(
    id="684-0", title="find() with path compression", fn="DisjointSetUnion", kind="design",
    ctor=[["n", "int"]],
    methods=[["union", [["a", "int"], ["b", "int"]], "void"], ["connected", [["a", "int"], ["b", "int"]], "bool"],
             ["countGroups", [], "int"]],
    desc="Implement union-find over the elements 0..n-1, each starting in its own group. `union(a, b)` merges the groups of `a` and `b`, `connected(a, b)` tells whether they are in the same group, and `countGroups()` returns the current number of groups.",
    hint="Keep a parent array. find(x) walks up to the root and makes every node on the path point straight to it (path compression); union links one root under the other.",
    tests=[
        _t(("DisjointSetUnion", 4), ("union", 0, 1), ("connected", 0, 1), ("connected", 0, 2), ("union", 1, 2), ("connected", 0, 2), ("countGroups",)),
        _t(("DisjointSetUnion", 1), ("connected", 0, 0), ("countGroups",)),
        _t(("DisjointSetUnion", 3), ("union", 0, 0), ("countGroups",), ("connected", 1, 2)),
        _t(("DisjointSetUnion", 5), ("union", 0, 1), ("union", 1, 0), ("countGroups",), ("union", 2, 3), ("union", 3, 4), ("connected", 2, 4), ("connected", 0, 4), ("countGroups",)),
        _t(("DisjointSetUnion", 6), ("union", 0, 1), ("union", 2, 3), ("union", 4, 5), ("union", 1, 3), ("connected", 0, 2), ("connected", 0, 5), ("union", 3, 5), ("connected", 0, 4), ("countGroups",)),
        _t(("DisjointSetUnion", 8), ("union", 7, 6), ("union", 6, 5), ("union", 5, 4), ("union", 4, 3), ("union", 3, 2), ("union", 2, 1), ("connected", 7, 1), ("connected", 7, 0), ("countGroups",)),
        _t(*_dsu_calls),
    ],
    examples=[(_t(("DisjointSetUnion", 4), ("union", 0, 1), ("connected", 0, 1), ("connected", 0, 2), ("union", 1, 2), ("connected", 0, 2), ("countGroups",)),
               [None, None, True, False, None, True, 2])],
    ref=DisjointSetUnion, brute=DisjointSetUnionBrute,
)


# ---------------------------------------------------------------- 684-1
def already_connected_flags(n, edges):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    out = []
    for u, v in edges:
        ru, rv = find(u), find(v)
        if ru == rv:
            out.append(1)
        else:
            out.append(0)
            parent[ru] = rv
    return out


def already_connected_flags_brute(n, edges):
    out = []
    for i, (u, v) in enumerate(edges):
        adj = [[] for _ in range(n)]
        for a, b in edges[:i]:
            adj[a].append(b)
            adj[b].append(a)
        seen = {u}
        stack = [u]
        while stack:
            x = stack.pop()
            for y in adj[x]:
                if y not in seen:
                    seen.add(y)
                    stack.append(y)
        out.append(1 if v in seen else 0)
    return out


_r684 = random.Random(11)
W684_1 = dict(
    id="684-1", title="Already connected?", fn="alreadyConnectedFlags",
    params=[["n", "int"], ["edges", "int[][]"]], ret="int[]",
    desc="An undirected graph with nodes 0..n-1 starts with no edges, and the pairs in `edges` are added one by one in order. Return an array with one entry per edge: 1 if its two ends were already connected (by a path of earlier edges) just before it was added, otherwise 0. A self-loop `[a, a]` counts as already connected.",
    hint="Run union-find: if both ends have the same root, this edge closes a cycle; otherwise union them.",
    notes=["1 <= n <= 1000", "0 <= edges.length <= 1000"],
    tests=[[3, [[0, 1], [1, 2], [2, 0]]], [2, [[0, 1], [0, 1]]], [1, []], [1, [[0, 0]]],
           [5, [[0, 1], [2, 3], [1, 2], [0, 3], [3, 4], [4, 0]]], [4, [[0, 1], [2, 3]]],
           [6, [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0], [0, 5], [0, 3]]],
           [400, [[_r684.randrange(400), _r684.randrange(400)] for _ in range(500)]]],
    examples=[([3, [[0, 1], [1, 2], [2, 0]]], [0, 0, 1]), ([2, [[0, 1], [0, 1]]], [0, 1])],
    ref=already_connected_flags, brute=already_connected_flags_brute,
)


# ---------------------------------------------------------------- 743-0
def shortest_hops(n, edges, src, dst):
    from collections import deque
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    dist = [-1] * n
    dist[src] = 0
    q = deque([src])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if dist[v] < 0:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist[dst]


def shortest_hops_brute(n, edges, src, dst):
    INF = float("inf")
    d = [INF] * n
    d[src] = 0
    for _ in range(n):
        for u, v in edges:
            if d[u] + 1 < d[v]:
                d[v] = d[u] + 1
    return -1 if d[dst] == INF else d[dst]


_r743 = random.Random(13)
W743_0 = dict(
    id="743-0", title="Shortest path, unweighted", fn="fewestEdges",
    params=[["n", "int"], ["edges", "int[][]"], ["src", "int"], ["dst", "int"]], ret="int",
    desc="A directed graph has `n` nodes labelled 0..n-1 and edges `[from, to]`, each of length 1. Return the minimum number of edges on a path from `src` to `dst`, or -1 if `dst` cannot be reached. If `src == dst` the answer is 0.",
    hint="BFS from the source gives the shortest distance directly, because every edge costs the same.",
    notes=["1 <= n <= 2000", "0 <= edges.length <= 5000"],
    tests=[[4, [[0, 1], [1, 2], [0, 2], [2, 3]], 0, 3], [3, [[0, 1]], 0, 2], [1, [], 0, 0], [3, [[0, 1], [1, 2]], 2, 0],
           [5, [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]], 0, 4], [5, [[0, 1], [1, 0], [1, 2], [2, 3], [3, 1]], 0, 3],
           [4, [[0, 0], [0, 1], [1, 1]], 0, 1],
           [300, [[_r743.randrange(300), _r743.randrange(300)] for _ in range(450)], 0, 299]],
    examples=[([4, [[0, 1], [1, 2], [0, 2], [2, 3]], 0, 3], 2), ([3, [[0, 1]], 0, 2], -1)],
    ref=shortest_hops, brute=shortest_hops_brute,
)


# ---------------------------------------------------------------- 743-1
def relax_edges_once(dist, edges):
    INF = 10 ** 9
    d = list(dist)
    for u, v, w in edges:
        if d[u] < INF and d[u] + w < d[v]:
            d[v] = d[u] + w
    return d


W743_1 = dict(
    id="743-1", title="Relax one edge", fn="relaxEdgesOnce",
    params=[["dist", "int[]"], ["edges", "int[][]"]], ret="int[]",
    desc="`dist[i]` is the best known distance to node `i`, where 1000000000 means unknown. Go through `edges` (each `[u, v, w]`) once in the given order; for each, if `dist[u]` is known and `dist[u] + w < dist[v]`, set `dist[v] = dist[u] + w` immediately (later edges see the update). Return the final `dist`.",
    hint="min(dist[v], dist[u] + w) is the core step of Dijkstra and Bellman-Ford; just skip edges whose source is still unknown.",
    notes=["1 <= dist.length <= 1000", "0 <= w <= 1000"],
    tests=[[[0, 1000000000, 1000000000], [[0, 1, 4], [1, 2, 3]]], [[0, 9], [[0, 1, 3]]], [[0], []],
           [[0, 5], [[0, 1, 7]]], [[1000000000, 1000000000], [[0, 1, 2]]],
           [[0, 1000000000, 1000000000], [[1, 2, 3], [0, 1, 4]]],
           [[0, 10, 10, 10], [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 5]]],
           [[3, 4], [[0, 1, 0], [1, 0, 0]]]],
    examples=[([[0, 1000000000, 1000000000], [[0, 1, 4], [1, 2, 3]]], [0, 4, 7]), ([[0, 9], [[0, 1, 3]]], [0, 3])],
    ref=relax_edges_once,
)


# ---------------------------------------------------------------- 127-0
def differ_by_one(a, b):
    if len(a) != len(b):
        return False
    diff = 0
    for x, y in zip(a, b):
        if x != y:
            diff += 1
            if diff > 1:
                return False
    return diff == 1


def differ_by_one_brute(a, b):
    return len(a) == len(b) and sum(1 for i in range(len(a)) if a[i] != b[i]) == 1


W127_0 = dict(
    id="127-0", title="One letter apart?", fn="differByOneLetter",
    params=[["first", "string"], ["second", "string"]], ret="bool",
    desc="Given two lowercase words, return true if they have the same length and differ in exactly one position. Identical words, or words of different lengths, give false.",
    hint="Compare position by position and count the differences; you can stop as soon as the count passes 1.",
    notes=["1 <= length <= 100"],
    tests=[["hot", "hit"], ["hot", "hot"], ["hot", "cat"], ["a", "b"], ["a", "a"], ["hot", "ho"], ["abcde", "abcdf"],
           ["abcde", "xbcdf"], ["ab", "abc"], ["z" * 100, "z" * 99 + "y"]],
    examples=[(["hot", "hit"], True), (["hot", "hot"], False)],
    ref=differ_by_one, brute=differ_by_one_brute,
)


# ---------------------------------------------------------------- 127-1
def word_neighbours(word, words):
    out = []
    for w in words:
        if len(w) == len(word):
            d = 0
            for x, y in zip(w, word):
                if x != y:
                    d += 1
            if d == 1:
                out.append(w)
    return out


def word_neighbours_brute(word, words):
    out = []
    for w in words:
        for i in range(len(word)):
            for ch in "abcdefghijklmnopqrstuvwxyz":
                if ch != word[i] and word[:i] + ch + word[i + 1:] == w:
                    out.append(w)
                    break
            else:
                continue
            break
    return out


_r127 = random.Random(15)
_big127 = sorted({"".join(_r127.choice("abc") for _ in range(6)) for _ in range(300)})
W127_1 = dict(
    id="127-1", title="Generate neighbours", fn="wordNeighbours",
    params=[["word", "string"], ["words", "string[]"]], ret="string[]",
    desc="Given a lowercase `word` and a list `words` of distinct lowercase words, return those words from the list that differ from `word` in exactly one position (same length required). Keep them in the order they appear in `words`; `word` itself is never a neighbour.",
    hint="Try every position and every letter a-z and look the result up in a set, or use wildcard patterns like h*t.",
    notes=["1 <= word.length <= 10", "0 <= words.length <= 1000"],
    tests=[["hot", ["dot", "lot", "hit", "hot", "cat"]], ["a", ["b", "c", "a", "ab"]], ["abc", []], ["abc", ["abc"]],
           ["abc", ["abd", "xbc", "axc", "ab", "abcd", "xyz"]], ["zz", ["zy", "yz", "yy", "zz", "zzz"]],
           ["cog", ["log", "dog", "cot", "cog", "cat", "cug"]], ["abcabc", _big127]],
    examples=[(["hot", ["dot", "lot", "hit", "hot", "cat"]], ["dot", "lot", "hit"])],
    ref=word_neighbours, brute=word_neighbours_brute,
)


# ---------------------------------------------------------------- 78-0
def binary_strings(n):
    out = []
    cur = []

    def go():
        if len(cur) == n:
            out.append("".join(cur))
            return
        for ch in "01":
            cur.append(ch)
            go()
            cur.pop()

    go()
    return out


def binary_strings_brute(n):
    return [format(i, "0%db" % n) for i in range(2 ** n)]


W78_0 = dict(
    id="78-0", title="All binary strings of length n", fn="allBinaryStrings",
    params=[["n", "int"]], ret="string[]", cmp="unordered",
    desc="Return every string of length `n` made only of the characters '0' and '1', in any order. There must be exactly 2^n strings and no duplicates.",
    hint="Choose '0' or '1' at each position, recurse to the next position, then un-choose (backtrack).",
    notes=["1 <= n <= 10"],
    tests=[[1], [2], [3], [4], [5], [7], [10]],
    examples=[([2], ["00", "01", "10", "11"])],
    ref=binary_strings, brute=binary_strings_brute,
)


# ---------------------------------------------------------------- 78-1
def count_subsets_with_sum(nums, target):
    n = len(nums)

    def go(i, remaining):
        if i == n:
            return 1 if remaining == 0 else 0
        return go(i + 1, remaining) + go(i + 1, remaining - nums[i])

    return go(0, target)


def count_subsets_with_sum_brute(nums, target):
    n = len(nums)
    total = 0
    for mask in range(1 << n):
        if sum(nums[i] for i in range(n) if mask >> i & 1) == target:
            total += 1
    return total


_r78 = random.Random(17)
W78_1 = dict(
    id="78-1", title="Count the subsets", fn="countSubsetsWithSum",
    params=[["nums", "int[]"], ["target", "int"]], ret="int",
    desc="Count the subsets of `nums` (chosen by position, so equal values at different positions count separately) whose elements add up to `target`. The empty subset has sum 0 and is counted when `target` is 0.",
    hint="Each element is either included or excluded, giving 2^n subsets; recurse with include/exclude and track the remaining sum.",
    notes=["0 <= nums.length <= 16", "-100 <= nums[i] <= 100"],
    tests=[[[1, 2, 3], 3], [[], 0], [[], 5], [[5], 5], [[5], 0], [[1, 1, 1, 1], 2], [[-1, 1, 2, -2], 0],
           [[2, 4, 6, 10], 16], [[3, 34, 4, 12, 5, 2], 9], [[_r78.randint(-5, 10) for _ in range(16)], 12]],
    examples=[([[1, 2, 3], 3], 2), ([[], 0], 1)],
    ref=count_subsets_with_sum, brute=count_subsets_with_sum_brute,
)


# ---------------------------------------------------------------- 39-0
def permutations_of_n(n):
    out = []
    used = [False] * (n + 1)
    cur = []

    def go():
        if len(cur) == n:
            out.append(list(cur))
            return
        for x in range(1, n + 1):
            if not used[x]:
                used[x] = True
                cur.append(x)
                go()
                cur.pop()
                used[x] = False

    go()
    return out


def permutations_of_n_brute(n):
    from itertools import permutations
    return [list(p) for p in permutations(range(1, n + 1))]


W39_0 = dict(
    id="39-0", title="Permutations of 1..n", fn="permutationsOfN",
    params=[["n", "int"]], ret="int[][]", cmp="unordered",
    desc="Return every ordering (permutation) of the numbers 1, 2, ..., `n` as a list of lists, in any order. There must be n! lists, each using every number exactly once.",
    hint="Choose an unused number, recurse, then un-choose it (backtrack).",
    notes=["1 <= n <= 6"],
    tests=[[1], [2], [3], [4], [5], [6]],
    examples=[([2], [[1, 2], [2, 1]])],
    ref=permutations_of_n, brute=permutations_of_n_brute,
)


# ---------------------------------------------------------------- 39-1
def n_choose_k(n, k):
    out = []
    cur = []

    def go(start):
        if len(cur) == k:
            out.append(list(cur))
            return
        for x in range(start, n + 1):
            cur.append(x)
            go(x + 1)
            cur.pop()

    go(1)
    return out


def n_choose_k_brute(n, k):
    from itertools import combinations
    return [list(c) for c in combinations(range(1, n + 1), k)]


W39_1 = dict(
    id="39-1", title="n choose k", fn="chooseKFromN",
    params=[["n", "int"], ["k", "int"]], ret="int[][]", cmp="unordered",
    desc="Return every way to pick `k` different numbers from 1..`n`, as a list of lists with each inner list in increasing order. The lists may be returned in any order.",
    hint="Only pick numbers bigger than the last one picked, so each combination is generated once.",
    notes=["1 <= k <= n <= 10"],
    tests=[[4, 2], [1, 1], [3, 3], [3, 1], [5, 2], [5, 3], [6, 4], [10, 5], [8, 1]],
    examples=[([4, 2], [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]])],
    ref=n_choose_k, brute=n_choose_k_brute,
)


# ---------------------------------------------------------------- 79-0
def region_size(grid, row, col):
    h, w = len(grid), len(grid[0])
    val = grid[row][col]
    seen = [[False] * w for _ in range(h)]

    def dfs(r, c):
        if r < 0 or c < 0 or r >= h or c >= w or seen[r][c] or grid[r][c] != val:
            return 0
        seen[r][c] = True
        return 1 + dfs(r + 1, c) + dfs(r - 1, c) + dfs(r, c + 1) + dfs(r, c - 1)

    return dfs(row, col)


def region_size_brute(grid, row, col):
    h, w = len(grid), len(grid[0])
    val = grid[row][col]
    region = {(row, col)}
    changed = True
    while changed:
        changed = False
        for r in range(h):
            for c in range(w):
                if grid[r][c] == val and (r, c) not in region:
                    if any((r + dr, c + dc) in region for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        region.add((r, c))
                        changed = True
    return len(region)


W79_0 = dict(
    id="79-0", title="The 4-direction skeleton", fn="regionSize",
    params=[["grid", "int[][]"], ["row", "int"], ["col", "int"]], ret="int",
    desc="`grid` is a non-empty grid of integers and `(row, col)` is a valid cell. Return the number of cells in the group of 4-connected (up, down, left, right) cells that have the same value as that cell and include it.",
    hint="DFS with bounds checks and a visited mark: stop if out of bounds, visited or a different value, otherwise mark it and recurse in the four directions.",
    notes=["1 <= rows, cols <= 30", "-10 <= grid[r][c] <= 10"],
    tests=[[[[1, 1, 0], [0, 1, 0], [0, 0, 1]], 0, 0], [[[1, 1, 0], [0, 1, 0], [0, 0, 1]], 2, 2], [[[7]], 0, 0],
           [[[1, 1, 1], [1, 1, 1]], 1, 2], [[[1, 2], [2, 1]], 0, 0], [[[0, 0, 0], [1, 1, 0], [0, 0, 0]], 0, 0],
           [[[-1, -1], [-1, 2]], 1, 1], [_grid(21, 12, 12, 0, 1), 5, 5], [_grid(22, 30, 30, 0, 1), 0, 0]],
    examples=[([[[1, 1, 0], [0, 1, 0], [0, 0, 1]], 0, 0], 3), ([[[1, 1, 0], [0, 1, 0], [0, 0, 1]], 2, 2], 1)],
    ref=region_size, brute=region_size_brute,
)


# ---------------------------------------------------------------- 79-1
def count_grid_paths(grid):
    h, w = len(grid), len(grid[0])
    if grid[0][0] == 1 or grid[h - 1][w - 1] == 1:
        return 0
    seen = [[False] * w for _ in range(h)]

    def go(r, c):
        if r == h - 1 and c == w - 1:
            return 1
        seen[r][c] = True
        total = 0
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < h and 0 <= nc < w and grid[nr][nc] == 0 and not seen[nr][nc]:
                total += go(nr, nc)
        seen[r][c] = False
        return total

    return go(0, 0)


def count_grid_paths_brute(grid):
    h, w = len(grid), len(grid[0])
    if grid[0][0] == 1 or grid[h - 1][w - 1] == 1:
        return 0
    total = 0
    stack = [((0, 0), frozenset([(0, 0)]))]
    while stack:
        (r, c), path = stack.pop()
        if (r, c) == (h - 1, w - 1):
            total += 1
            continue
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nxt = (r + dr, c + dc)
            if 0 <= nxt[0] < h and 0 <= nxt[1] < w and grid[nxt[0]][nxt[1]] == 0 and nxt not in path:
                stack.append((nxt, path | {nxt}))
    return total


W79_1 = dict(
    id="79-1", title="Count maze paths", fn="countMazePaths",
    params=[["grid", "int[][]"]], ret="int",
    desc="`grid` is a maze where 0 is an open cell and 1 is a wall. Count the distinct paths from the top-left to the bottom-right cell that move up, down, left or right through open cells without visiting any cell twice. If the start or end cell is a wall the answer is 0; a 1x1 open grid has exactly 1 path.",
    hint="Backtracking: mark the current cell visited, try the four directions, then unmark it so other paths can use it.",
    notes=["1 <= rows, cols <= 5"],
    tests=[[[[0, 0], [0, 0]]], [[[0]]], [[[0, 1], [0, 0]]], [[[1, 0], [0, 0]]], [[[0, 0], [0, 1]]],
           [[[0, 0, 0], [0, 0, 0], [0, 0, 0]]], [[[0, 0, 0], [0, 1, 0], [0, 0, 0]]], [[[0, 1, 0], [0, 1, 0], [0, 0, 0]]],
           [[[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]], [[[0] * 5 for _ in range(5)]],
           [[[0, 0, 0, 0], [0, 1, 1, 0], [0, 0, 0, 0], [1, 0, 1, 0]]]],
    examples=[([[[0, 0], [0, 0]]], 2), ([[[0, 1], [0, 0]]], 1)],
    ref=count_grid_paths, brute=count_grid_paths_brute,
)


# ---------------------------------------------------------------- 70-0
def fib_memo(n):
    cache = {0: 0, 1: 1}

    def f(k):
        if k not in cache:
            cache[k] = f(k - 1) + f(k - 2)
        return cache[k]

    return f(n)


def fib_memo_brute(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


W70_0 = dict(
    id="70-0", title="Fibonacci with memo", fn="fibWithMemo",
    params=[["n", "int"]], ret="int",
    desc="The Fibonacci numbers are fib(0) = 0, fib(1) = 1 and fib(k) = fib(k-1) + fib(k-2). Return fib(`n`) in O(n) time by caching results instead of recomputing them.",
    hint="Store each computed value in a dictionary or an array and look it up before recursing.",
    notes=["0 <= n <= 46"],
    tests=[[0], [1], [2], [3], [10], [20], [30], [45], [46]],
    examples=[([10], 55), ([0], 0)],
    ref=fib_memo, brute=fib_memo_brute,
)


# ---------------------------------------------------------------- 70-1
def tribonacci_term(n):
    t = [0, 1, 1]
    if n < 3:
        return t[n]
    a, b, c = t
    for _ in range(n - 2):
        a, b, c = b, c, a + b + c
    return c


def tribonacci_term_brute(n):
    seq = [0, 1, 1]
    while len(seq) <= n:
        seq.append(seq[-1] + seq[-2] + seq[-3])
    return seq[n]


W70_1 = dict(
    id="70-1", title="Tribonacci", fn="tribonacciTerm",
    params=[["n", "int"]], ret="int",
    desc="The tribonacci sequence starts T(0) = 0, T(1) = 1, T(2) = 1 and every later term is the sum of the previous three: T(k) = T(k-1) + T(k-2) + T(k-3). Return T(`n`).",
    hint="Keep only the last three values and slide them forward, for O(1) extra space.",
    notes=["0 <= n <= 37"],
    tests=[[0], [1], [2], [3], [4], [10], [25], [36], [37]],
    examples=[([4], 4), ([25], 1389537)],
    ref=tribonacci_term, brute=tribonacci_term_brute,
)


# ---------------------------------------------------------------- 198-0
def robbing_table(nums):
    dp = []
    for i, x in enumerate(nums):
        skip = dp[i - 1] if i >= 1 else 0
        take = x + (dp[i - 2] if i >= 2 else 0)
        dp.append(max(skip, take))
    return dp


def robbing_table_brute(nums):
    out = []
    for i in range(len(nums)):
        best = 0
        for mask in range(1 << (i + 1)):
            if mask & (mask >> 1):
                continue
            best = max(best, sum(nums[j] for j in range(i + 1) if mask >> j & 1))
        out.append(best)
    return out


_r198 = random.Random(23)
W198_0 = dict(
    id="198-0", title="Take it or skip it", fn="bestLootTable",
    params=[["nums", "int[]"]], ret="int[]",
    desc="`nums[i]` is the money in house `i` of a street, and you may not take from two neighbouring houses. Return an array `dp` where `dp[i]` is the largest total you can collect using only houses 0..i.",
    hint="dp[i] = max(dp[i-1], dp[i-2] + nums[i]): skip house i, or take it and skip house i-1.",
    notes=["0 <= nums.length <= 200", "0 <= nums[i] <= 400"],
    tests=[[[2, 7, 9, 3, 1]], [[]], [[5]], [[1, 2]], [[2, 1, 1, 2]], [[0, 0, 0]], [[4, 4, 4, 4, 4]],
           [[10, 1, 1, 10, 1, 1, 10]], [[_r198.randint(0, 400) for _ in range(12)]],
           [[_r198.randint(0, 400) for _ in range(200)]]],
    examples=[([[2, 7, 9, 3, 1]], [2, 7, 11, 11, 12])],
    ref=robbing_table, brute=robbing_table_brute,
)


# ---------------------------------------------------------------- 198-1
def min_cost_climb(cost):
    n = len(cost)
    a, b = 0, 0                      # cheapest cost to stand at position i-2, i-1
    for i in range(2, n + 1):
        a, b = b, min(b + cost[i - 1], a + cost[i - 2])
    return b


def min_cost_climb_brute(cost):
    n = len(cost)

    def f(i):                        # cheapest cost to reach position i (position n = the top)
        if i <= 1:
            return 0
        return min(f(i - 1) + cost[i - 1], f(i - 2) + cost[i - 2])

    return f(n)


_r198b = random.Random(29)
W198_1 = dict(
    id="198-1", title="Min cost climbing stairs", fn="minCostToTop",
    params=[["cost", "int[]"]], ret="int",
    desc="`cost[i]` is the price of stepping on stair `i`. You may start on stair 0 or stair 1, and after paying for a stair you climb 1 or 2 stairs; the top is one position past the last stair. Return the minimum total price to reach the top.",
    hint="Let best[i] be the cheapest cost to reach position i: best[i] = min(best[i-1] + cost[i-1], best[i-2] + cost[i-2]).",
    notes=["2 <= cost.length <= 1000", "0 <= cost[i] <= 999"],
    tests=[[[10, 15, 20]], [[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]], [[0, 0]], [[5, 3]], [[1, 2, 3]], [[7, 7, 7, 7]],
           [[0, 100, 100, 0, 100, 100, 0]], [[_r198b.randint(0, 999) for _ in range(15)]],
           [[_r198b.randint(0, 999) for _ in range(1000)]]],
    examples=[([[10, 15, 20]], 15), ([[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]], 6)],
    ref=min_cost_climb, brute=min_cost_climb_brute,
)


PROBLEMS = [W417_0, W417_1, W207_0, W207_1, W684_0, W684_1, W743_0, W743_1, W127_0, W127_1,
            W78_0, W78_1, W39_0, W39_1, W79_0, W79_1, W70_0, W70_1, W198_0, W198_1]
