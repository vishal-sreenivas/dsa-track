"""Batch b3: heaps, intervals, greedy, graphs."""
import random
from lib import *   # TreeNode, ListNode, Node, ...


def _t(*calls):
    return {"ops": [c[0] for c in calls], "args": [list(c[1:]) for c in calls]}


# ============================================================ 215 Kth Largest
def kth_largest(nums, k):
    import heapq
    h = []
    for x in nums:
        if len(h) < k:
            heapq.heappush(h, x)
        elif x > h[0]:
            heapq.heapreplace(h, x)
    return h[0]


def kth_largest_brute(nums, k):
    return sorted(nums, reverse=True)[k - 1]


_r = random.Random(215)
P215 = dict(
    lc=215, title="Kth Largest Element in an Array", fn="findKthLargest",
    params=[["nums", "int[]"], ["k", "int"]], ret="int",
    desc="Given an integer array `nums` and an integer `k`, return the `k`-th largest value in the array. "
         "The ranking is by sorted order, so duplicate values each occupy their own position (it is not the "
         "`k`-th distinct value).",
    notes=["1 <= k <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4", "Aim for better than a full sort, e.g. O(n log k) or O(n) average"],
    tests=[
        [[3, 2, 1, 5, 6, 4], 2],
        [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4],
        [[1], 1],
        [[2, 2, 2], 2],
        [[-1, -5, -3], 3],
        [[7, 6, 5, 4, 3, 2, 1], 7],
        [[5, 5, 4, 4, 3, 3], 3],
        [[_r.randint(-10000, 10000) for _ in range(2000)], 777],
        [list(range(1000)), 1],
        [[_r.randint(-5, 5) for _ in range(1500)], 600],
    ],
    examples=[([[3, 2, 1, 5, 6, 4], 2], 5), ([[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], 4)],
    ref=kth_largest, brute=kth_largest_brute,
)


# ============================================================ 295 Median from Data Stream
class MedianFinder:
    def __init__(self):
        import heapq
        self.hq = heapq
        self.lo = []   # max-heap (negated)
        self.hi = []   # min-heap

    def addNum(self, num):
        self.hq.heappush(self.lo, -num)
        self.hq.heappush(self.hi, -self.hq.heappop(self.lo))
        if len(self.hi) > len(self.lo):
            self.hq.heappush(self.lo, -self.hq.heappop(self.hi))

    def findMedian(self):
        if len(self.lo) > len(self.hi):
            return float(-self.lo[0])
        return (-self.lo[0] + self.hi[0]) / 2.0


class MedianFinderBrute:
    def __init__(self):
        self.a = []

    def addNum(self, num):
        self.a.append(num)

    def findMedian(self):
        s = sorted(self.a)
        n = len(s)
        if n % 2:
            return float(s[n // 2])
        return (s[n // 2 - 1] + s[n // 2]) / 2.0


def _stream(seed, count, every, lo=-100000, hi=100000):
    rr = random.Random(seed)
    calls = [("MedianFinder",)]
    for i in range(count):
        calls.append(("addNum", rr.randint(lo, hi)))
        if i % every == 0:
            calls.append(("findMedian",))
    calls.append(("findMedian",))
    return _t(*calls)


P295 = dict(
    lc=295, title="Find Median from Data Stream", fn="MedianFinder", kind="design",
    ctor=[],
    methods=[["addNum", [["num", "int"]], "void"], ["findMedian", [], "double"]],
    desc="Design a structure that receives integers one at a time and can report the median of everything received "
         "so far. `addNum(num)` inserts a number; `findMedian()` returns the middle value, or the mean of the two "
         "middle values when the count is even.",
    notes=["-10^5 <= num <= 10^5", "findMedian is only called after at least one addNum", "Both operations should be fast: aim for O(log n) add and O(1) median"],
    tests=[
        _t(("MedianFinder",), ("addNum", 1), ("addNum", 2), ("findMedian",), ("addNum", 3), ("findMedian",)),
        _t(("MedianFinder",), ("addNum", 5), ("findMedian",)),
        _t(("MedianFinder",), ("addNum", -1), ("findMedian",), ("addNum", -2), ("findMedian",), ("addNum", -3),
           ("findMedian",), ("addNum", -4), ("findMedian",), ("addNum", -5), ("findMedian",)),
        _t(("MedianFinder",), ("addNum", 4), ("addNum", 4), ("addNum", 4), ("findMedian",), ("addNum", 4), ("findMedian",)),
        _t(("MedianFinder",), ("addNum", 10), ("addNum", 1), ("findMedian",), ("addNum", 7), ("findMedian",),
           ("addNum", 3), ("findMedian",), ("addNum", 100000), ("findMedian",), ("addNum", -100000), ("findMedian",)),
        _t(("MedianFinder",), ("addNum", 6), ("addNum", 5), ("addNum", 4), ("addNum", 3), ("findMedian",), ("addNum", 2),
           ("addNum", 1), ("findMedian",)),
        _t(("MedianFinder",), ("addNum", 0), ("addNum", 0), ("findMedian",), ("addNum", 1), ("findMedian",)),
        _stream(295, 1000, 3),
        _stream(296, 800, 1, -5, 5),
    ],
    examples=[(_t(("MedianFinder",), ("addNum", 1), ("addNum", 2), ("findMedian",), ("addNum", 3), ("findMedian",)),
               [None, None, None, 1.5, None, 2.0])],
    ref=MedianFinder, brute=MedianFinderBrute,
)


# ============================================================ 621 Task Scheduler
def least_interval(tasks, n):
    from collections import Counter
    cnt = Counter(tasks)
    mx = max(cnt.values())
    num_max = sum(1 for v in cnt.values() if v == mx)
    return max(len(tasks), (mx - 1) * (n + 1) + num_max)


def least_interval_brute(tasks, n):
    from collections import Counter
    cnt = Counter(tasks)
    last = {}
    t = 0
    remaining = len(tasks)
    while remaining:
        best = None
        for ch, c in cnt.items():
            if c > 0 and last.get(ch, -10 ** 9) + n < t:
                if best is None or c > cnt[best]:
                    best = ch
        if best is not None:
            cnt[best] -= 1
            last[best] = t
            remaining -= 1
        t += 1
    return t


_r = random.Random(621)
P621 = dict(
    lc=621, title="Task Scheduler", fn="leastInterval",
    params=[["tasks", "char[]"], ["n", "int"]], ret="int",
    desc="You are given `tasks`, a string where each capital letter is one task, and a cooldown `n`. Every task "
         "takes one time unit, and the CPU may idle in a unit. Two executions of the same letter must be at least "
         "`n` units apart (that is, `n` other units in between). Tasks may run in any order; return the minimum "
         "number of time units needed to finish them all.",
    notes=["1 <= tasks.length <= 10^4", "tasks[i] is an uppercase English letter", "0 <= n <= 100"],
    tests=[
        ["AAABBB", 2],
        ["AAABBB", 0],
        ["AAAAAABCDEFG", 2],
        ["A", 5],
        ["ABCD", 3],
        ["AABBCC", 1],
        ["AAAABBBBCC", 2],
        ["AAAAAA", 3],
        ["ABABABAB", 1],
        ["".join(_r.choice("ABCDEFGHIJKLMNOPQRSTUVWXYZ") for _ in range(2000)), 5],
        ["A" * 500 + "B" * 300 + "C" * 100, 10],
    ],
    examples=[(["AAABBB", 2], 8), (["AAABBB", 0], 6), (["AAAAAABCDEFG", 2], 16)],
    ref=least_interval, brute=least_interval_brute,
)


# ============================================================ 56 Merge Intervals
def merge_intervals(intervals):
    res = []
    for s, e in sorted(intervals):
        if res and s <= res[-1][1]:
            if e > res[-1][1]:
                res[-1][1] = e
        else:
            res.append([s, e])
    return res


def merge_intervals_brute(intervals):
    n = len(intervals)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x

    for i in range(n):
        for j in range(i + 1, n):
            a, b = intervals[i], intervals[j]
            if a[0] <= b[1] and b[0] <= a[1]:
                parent[find(i)] = find(j)
    groups = {}
    for i in range(n):
        g = groups.setdefault(find(i), [intervals[i][0], intervals[i][1]])
        g[0] = min(g[0], intervals[i][0])
        g[1] = max(g[1], intervals[i][1])
    return sorted(groups.values())


_r = random.Random(56)
_big56 = []
for _ in range(1000):
    _s = _r.randint(0, 10000)
    _big56.append([_s, _s + _r.randint(0, 15)])
P56 = dict(
    lc=56, title="Merge Intervals", fn="merge",
    params=[["intervals", "int[][]"]], ret="int[][]", cmp="exact",
    desc="Given a list of closed intervals `[start, end]` in no particular order, merge every group of overlapping "
         "intervals into one and return the resulting disjoint intervals sorted by start. Intervals that merely "
         "touch at an endpoint, such as `[1,4]` and `[4,5]`, count as overlapping.",
    notes=["1 <= intervals.length <= 10^4", "start <= end", "0 <= start, end <= 10^4"],
    tests=[
        [[[1, 3], [2, 6], [8, 10], [15, 18]]],
        [[[1, 4], [4, 5]]],
        [[[1, 4], [0, 4]]],
        [[[5, 6]]],
        [[[5, 6], [1, 2], [3, 4]]],
        [[[1, 10], [2, 3], [4, 5]]],
        [[[1, 1], [1, 1], [2, 2]]],
        [[[2, 3], [4, 5], [6, 7], [8, 9], [1, 10]]],
        [[[1, 4], [2, 3]]],
        [[[0, 0], [0, 0], [0, 1], [3, 3]]],
        [_big56],
    ],
    examples=[([[[1, 3], [2, 6], [8, 10], [15, 18]]], [[1, 6], [8, 10], [15, 18]]), ([[[1, 4], [4, 5]]], [[1, 5]])],
    ref=merge_intervals, brute=merge_intervals_brute,
)


# ============================================================ 435 Non-overlapping Intervals
def erase_overlap(intervals):
    count = 0
    end = None
    for s, e in sorted(intervals, key=lambda x: x[1]):
        if end is None or s >= end:
            end = e
        else:
            count += 1
    return count


def erase_overlap_brute(intervals):
    iv = sorted(intervals)
    n = len(iv)
    if n == 0:
        return 0
    best = [1] * n
    for i in range(n):
        for j in range(i):
            if iv[j][1] <= iv[i][0]:
                best[i] = max(best[i], best[j] + 1)
    return n - max(best)


_r = random.Random(435)
_big435 = []
for _ in range(1000):
    _s = _r.randint(-20000, 20000)
    _big435.append([_s, _s + _r.randint(1, 60)])
P435 = dict(
    lc=435, title="Non-overlapping Intervals", fn="eraseOverlapIntervals",
    params=[["intervals", "int[][]"]], ret="int",
    desc="Given an array of intervals `[start, end]`, find the smallest number of intervals you must delete so "
         "that the remaining ones do not overlap. Two intervals overlap only if they share an interior portion; "
         "intervals that just touch at an endpoint, like `[1,2]` and `[2,3]`, do not overlap.",
    notes=["1 <= intervals.length <= 10^5", "-5 * 10^4 <= start < end <= 5 * 10^4"],
    tests=[
        [[[1, 2], [2, 3], [3, 4], [1, 3]]],
        [[[1, 2], [1, 2], [1, 2]]],
        [[[1, 2], [2, 3]]],
        [[[1, 2]]],
        [[[1, 100], [11, 22], [1, 11], [2, 12]]],
        [[[-5, -1], [-3, 0], [0, 4]]],
        [[[1, 5], [2, 3], [3, 4], [4, 6], [5, 7]]],
        [[[0, 2], [1, 3], [2, 4], [3, 5], [4, 6]]],
        [[[1, 10], [2, 9], [3, 8], [4, 7], [5, 6]]],
        [_big435],
    ],
    examples=[([[[1, 2], [2, 3], [3, 4], [1, 3]]], 1), ([[[1, 2], [1, 2], [1, 2]]], 2), ([[[1, 2], [2, 3]]], 0)],
    ref=erase_overlap, brute=erase_overlap_brute,
)


# ============================================================ 55 Jump Game
def can_jump(nums):
    far = 0
    for i, x in enumerate(nums):
        if i > far:
            return False
        far = max(far, i + x)
    return True


def can_jump_brute(nums):
    n = len(nums)
    reach = [False] * n
    reach[0] = True
    for i in range(1, n):
        for j in range(i):
            if reach[j] and j + nums[j] >= i:
                reach[i] = True
                break
    return reach[-1]


_r = random.Random(55)
P55 = dict(
    lc=55, title="Jump Game", fn="canJump",
    params=[["nums", "int[]"]], ret="bool",
    desc="You start at index 0 of the array `nums`, where `nums[i]` is the maximum number of steps you may jump "
         "forward from index `i`. Return `true` if you can reach the last index, otherwise `false`.",
    notes=["1 <= nums.length <= 10^4", "0 <= nums[i] <= 10^5"],
    tests=[
        [[2, 3, 1, 1, 4]],
        [[3, 2, 1, 0, 4]],
        [[0]],
        [[0, 1]],
        [[1, 0, 1]],
        [[2, 0, 0]],
        [[1, 1, 1, 1, 0]],
        [[5, 0, 0, 0, 0, 0]],
        [[1] * 1000 + [0] + [1] * 5],
        [[1] * 1000 + [0]],
        [[_r.choice([0, 0, 1, 2, 3]) for _ in range(2000)]],
        [[_r.choice([0, 1, 1, 2]) for _ in range(40)]],
    ],
    examples=[([[2, 3, 1, 1, 4]], True), ([[3, 2, 1, 0, 4]], False)],
    ref=can_jump, brute=can_jump_brute,
)


# ============================================================ 134 Gas Station
def can_complete(gas, cost):
    if sum(gas) < sum(cost):
        return -1
    tank = 0
    start = 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:
            tank = 0
            start = i + 1
    return start


def can_complete_brute(gas, cost):
    n = len(gas)
    found = []
    for s in range(n):
        tank = 0
        ok = True
        for k in range(n):
            i = (s + k) % n
            tank += gas[i] - cost[i]
            if tank < 0:
                ok = False
                break
        if ok:
            found.append(s)
    assert len(found) <= 1, "test violates uniqueness"
    return found[0] if found else -1


def _starts(g, c):
    n = len(g)
    cnt = 0
    for s in range(n):
        tank = 0
        ok = True
        for k in range(n):
            i = (s + k) % n
            tank += g[i] - c[i]
            if tank < 0:
                ok = False
                break
        cnt += ok
    return cnt


def _gen_gas(seed, n, want_exists):
    rr = random.Random(seed)
    while True:
        g = [rr.randint(0, 9) for _ in range(n)]
        c = [rr.randint(0, 9) for _ in range(n)]
        if want_exists:
            last = sum(g) - sum(c[:-1])
            if last < 0:
                continue
            c[-1] = last
        else:
            if sum(g) >= sum(c):
                continue
        if _starts(g, c) == (1 if want_exists else 0):
            return [g, c]


P134 = dict(
    lc=134, title="Gas Station", fn="canCompleteCircuit",
    params=[["gas", "int[]"], ["cost", "int[]"]], ret="int",
    desc="There are stations arranged in a circle; station `i` offers `gas[i]` fuel and driving from station `i` "
         "to the next one costs `cost[i]`. Starting with an empty tank, choose a station to begin at and drive "
         "clockwise around the full circle. Return the index of the starting station that makes this possible, "
         "or -1 if no start works. If a valid start exists it is unique.",
    notes=["n == gas.length == cost.length, 1 <= n <= 10^5", "0 <= gas[i], cost[i] <= 10^4", "the answer is unique whenever it exists"],
    tests=[
        [[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]],
        [[2, 3, 4], [3, 4, 3]],
        [[5], [4]],
        [[2], [3]],
        [[5, 1, 2, 3, 4], [4, 4, 1, 5, 1]],
        [[3, 3, 4], [3, 4, 4]],
        [[0, 0, 5], [1, 1, 1]],
        [[4, 0, 0], [1, 2, 1]],
        _gen_gas(134, 300, True),
        _gen_gas(135, 300, False),
        _gen_gas(136, 400, True),
    ],
    examples=[([[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]], 3), ([[2, 3, 4], [3, 4, 3]], -1)],
    ref=can_complete, brute=can_complete_brute,
)


# ============================================================ 200 Number of Islands
def num_islands(grid):
    m, n = len(grid), len(grid[0])
    seen = [[False] * n for _ in range(m)]
    count = 0
    for i in range(m):
        for j in range(n):
            if grid[i][j] == '1' and not seen[i][j]:
                count += 1
                seen[i][j] = True
                st = [(i, j)]
                while st:
                    r, c = st.pop()
                    for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                        if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == '1' and not seen[nr][nc]:
                            seen[nr][nc] = True
                            st.append((nr, nc))
    return count


def num_islands_brute(grid):
    m, n = len(grid), len(grid[0])
    parent = list(range(m * n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i in range(m):
        for j in range(n):
            if grid[i][j] == '1':
                if i + 1 < m and grid[i + 1][j] == '1':
                    parent[find(i * n + j)] = find((i + 1) * n + j)
                if j + 1 < n and grid[i][j + 1] == '1':
                    parent[find(i * n + j)] = find(i * n + j + 1)
    return len({find(i * n + j) for i in range(m) for j in range(n) if grid[i][j] == '1'})


def _rgrid(seed, m, n, p):
    rr = random.Random(seed)
    return ["".join('1' if rr.random() < p else '0' for _ in range(n)) for _ in range(m)]


P200 = dict(
    lc=200, title="Number of Islands", fn="numIslands",
    params=[["grid", "char[][]"]], ret="int",
    desc="You are given a rectangular `grid` of characters where '1' is land and '0' is water. An island is a "
         "maximal group of land cells connected horizontally or vertically (diagonals do not connect). Return "
         "how many islands the grid contains.",
    notes=["1 <= rows, cols <= 300", "grid[i][j] is '0' or '1'"],
    tests=[
        [["11110", "11010", "11000", "00000"]],
        [["11000", "11000", "00100", "00011"]],
        [["1"]],
        [["0"]],
        [["101", "010", "101"]],
        [["1111"]],
        [["1", "0", "1", "1"]],
        [["111", "101", "111"]],
        [["".join('1' if (i + j) % 2 == 0 else '0' for j in range(40)) for i in range(40)]],
        [["1" * 40 for _ in range(40)]],
        [_rgrid(200, 40, 40, 0.5)],
        [_rgrid(201, 40, 40, 0.35)],
    ],
    examples=[([["11110", "11010", "11000", "00000"]], 1), ([["11000", "11000", "00100", "00011"]], 3)],
    ref=num_islands, brute=num_islands_brute,
)


# ============================================================ 133 Clone Graph
def clone_graph(node):
    if node is None:
        return None
    from collections import deque
    copies = {node: Node(node.val)}
    q = deque([node])
    while q:
        cur = q.popleft()
        for nb in cur.neighbors:
            if nb not in copies:
                copies[nb] = Node(nb.val)
                q.append(nb)
            copies[cur].neighbors.append(copies[nb])
    return copies[node]


def clone_graph_brute(node):
    import sys
    sys.setrecursionlimit(10000)
    memo = {}

    def dfs(x):
        if x is None:
            return None
        if id(x) in memo:
            return memo[id(x)]
        c = Node(x.val)
        memo[id(x)] = c
        for nb in x.neighbors:
            c.neighbors.append(dfs(nb))
        return c

    return dfs(node)


def _rgraph(seed, n, extra):
    rr = random.Random(seed)
    adj = [set() for _ in range(n)]
    for i in range(1, n):
        j = rr.randrange(i)
        adj[i].add(j + 1)
        adj[j].add(i + 1)
    for _ in range(extra):
        a, b = rr.randrange(n), rr.randrange(n)
        if a != b:
            adj[a].add(b + 1)
            adj[b].add(a + 1)
    return [sorted(s) for s in adj]


P133 = dict(
    lc=133, title="Clone Graph", fn="cloneGraph",
    params=[["node", "GraphNode"]], ret="GraphNode",
    desc="Given a reference to one node of a connected undirected graph, return a deep copy of the whole graph. "
         "Each node has an integer `val` and a list `neighbors`. Your copy must consist of brand new node "
         "objects with the same values and the same neighbour structure; returning or reusing original nodes is "
         "not a valid clone. For a null input, return null.",
    notes=["0 <= number of nodes <= 100", "node values are unique, 1..n", "no repeated edges and no self-loops; the graph is connected",
           "the test input is the adjacency list; the node passed in is node 1"],
    tests=[
        [[[2, 4], [1, 3], [2, 4], [1, 3]]],
        [[[]]],
        [[]],
        [[[2], [1]]],
        [[[2, 3], [1, 3], [1, 2]]],
        [[[2], [1, 3], [2, 4], [3, 5], [4]]],
        [[[2, 3, 4, 5], [1, 3, 4, 5], [1, 2, 4, 5], [1, 2, 3, 5], [1, 2, 3, 4]]],
        [[[2, 3, 4, 5, 6], [1], [1], [1], [1], [1]]],
        [_rgraph(133, 30, 20)],
        [_rgraph(134, 100, 60)],
    ],
    examples=[([[[2, 4], [1, 3], [2, 4], [1, 3]]], [[2, 4], [1, 3], [2, 4], [1, 3]]), ([[[]]], [[]]), ([[]], [])],
    ref=clone_graph, brute=clone_graph_brute,
)


# ============================================================ 994 Rotting Oranges
def oranges_rotting(grid):
    from collections import deque
    m, n = len(grid), len(grid[0])
    q = deque()
    fresh = 0
    for i in range(m):
        for j in range(n):
            if grid[i][j] == 2:
                q.append((i, j))
            elif grid[i][j] == 1:
                fresh += 1
    seen = [row[:] for row in grid]
    minutes = 0
    while q and fresh:
        for _ in range(len(q)):
            r, c = q.popleft()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < m and 0 <= nc < n and seen[nr][nc] == 1:
                    seen[nr][nc] = 2
                    fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1


def oranges_rotting_brute(grid):
    g = [row[:] for row in grid]
    m, n = len(g), len(g[0])
    minutes = 0
    while True:
        new = [row[:] for row in g]
        changed = False
        for i in range(m):
            for j in range(n):
                if g[i][j] == 1:
                    for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        a, b = i + di, j + dj
                        if 0 <= a < m and 0 <= b < n and g[a][b] == 2:
                            new[i][j] = 2
                            changed = True
                            break
        if not changed:
            break
        g = new
        minutes += 1
    return -1 if any(1 in row for row in g) else minutes


def _orange_grid(seed, m, n, weights):
    rr = random.Random(seed)
    return [[rr.choices([0, 1, 2], weights)[0] for _ in range(n)] for _ in range(m)]


P994 = dict(
    lc=994, title="Rotting Oranges", fn="orangesRotting",
    params=[["grid", "int[][]"]], ret="int",
    desc="In a `grid`, 0 is an empty cell, 1 is a fresh orange and 2 is a rotten orange. Every minute, each fresh "
         "orange that is directly up, down, left or right of a rotten orange becomes rotten. Return the minimum "
         "number of minutes until no fresh orange remains, or -1 if some fresh orange can never rot. A grid with "
         "no fresh oranges needs 0 minutes.",
    notes=["1 <= rows, cols <= 10", "grid[i][j] is 0, 1 or 2 (the tests here may be larger)"],
    tests=[
        [[[2, 1, 1], [1, 1, 0], [0, 1, 1]]],
        [[[2, 1, 1], [0, 1, 1], [1, 0, 1]]],
        [[[0, 2]]],
        [[[0]]],
        [[[1]]],
        [[[2]]],
        [[[1, 2]]],
        [[[2, 2], [2, 2]]],
        [[[2, 1, 0, 1, 1]]],
        [[[2] + [1] * 39] + [[1] * 40 for _ in range(39)]],
        [_orange_grid(994, 30, 30, [1, 6, 1])],
        [_orange_grid(995, 40, 40, [2, 8, 1])],
        [[[1, 1, 1, 0, 2], [0, 0, 1, 0, 0], [1, 1, 1, 0, 1]]],
    ],
    examples=[([[[2, 1, 1], [1, 1, 0], [0, 1, 1]]], 4), ([[[2, 1, 1], [0, 1, 1], [1, 0, 1]]], -1), ([[[0, 2]]], 0)],
    ref=oranges_rotting, brute=oranges_rotting_brute,
)


# ============================================================ 417 Pacific Atlantic
def pacific_atlantic(heights):
    m, n = len(heights), len(heights[0])

    def reach(starts):
        seen = set(starts)
        st = list(starts)
        while st:
            r, c = st.pop()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < m and 0 <= nc < n and (nr, nc) not in seen and heights[nr][nc] >= heights[r][c]:
                    seen.add((nr, nc))
                    st.append((nr, nc))
        return seen

    pac = [(0, c) for c in range(n)] + [(r, 0) for r in range(m)]
    atl = [(m - 1, c) for c in range(n)] + [(r, n - 1) for r in range(m)]
    return [[r, c] for r, c in sorted(reach(pac) & reach(atl))]


def pacific_atlantic_brute(heights):
    m, n = len(heights), len(heights[0])
    res = []
    for i in range(m):
        for j in range(n):
            seen = {(i, j)}
            st = [(i, j)]
            p = a = False
            while st:
                r, c = st.pop()
                if r == 0 or c == 0:
                    p = True
                if r == m - 1 or c == n - 1:
                    a = True
                for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= nr < m and 0 <= nc < n and (nr, nc) not in seen and heights[nr][nc] <= heights[r][c]:
                        seen.add((nr, nc))
                        st.append((nr, nc))
            if p and a:
                res.append([i, j])
    return res


def _heights(seed, m, n, hi):
    rr = random.Random(seed)
    return [[rr.randint(0, hi) for _ in range(n)] for _ in range(m)]


P417 = dict(
    lc=417, title="Pacific Atlantic Water Flow", fn="pacificAtlantic",
    params=[["heights", "int[][]"]], ret="int[][]", cmp="unordered",
    desc="An island is split into cells whose elevations are given by the matrix `heights`. The Pacific ocean "
         "touches the top and left edges and the Atlantic touches the bottom and right edges. Water on a cell "
         "flows up/down/left/right to a neighbour whose height is less than or equal to its own. Return all "
         "cells `[row, col]` from which water can reach both oceans, in any order.",
    notes=["1 <= rows, cols <= 200", "0 <= heights[r][c] <= 10^5"],
    tests=[
        [[[1, 2, 2, 3, 5], [3, 2, 3, 4, 4], [2, 4, 5, 3, 1], [6, 7, 1, 4, 5], [5, 1, 1, 2, 4]]],
        [[[1]]],
        [[[1, 1], [1, 1]]],
        [[[1, 2, 3], [8, 9, 4], [7, 6, 5]]],
        [[[1, 2, 3, 4]]],
        [[[4], [3], [2], [1]]],
        [[[3, 3, 3], [3, 1, 3], [0, 2, 4]]],
        [[[i + j for j in range(30)] for i in range(30)]],
        [_heights(417, 40, 40, 20)],
        [_heights(418, 25, 35, 1000)],
        [[[10, 10, 10], [10, 1, 10], [10, 10, 10]]],
    ],
    examples=[([[[1, 2, 2, 3, 5], [3, 2, 3, 4, 4], [2, 4, 5, 3, 1], [6, 7, 1, 4, 5], [5, 1, 1, 2, 4]]],
               [[0, 4], [1, 3], [1, 4], [2, 2], [3, 0], [3, 1], [4, 0]]), ([[[1]]], [[0, 0]])],
    ref=pacific_atlantic, brute=pacific_atlantic_brute,
)


# ============================================================ 207 Course Schedule
def can_finish(numCourses, prerequisites):
    from collections import deque
    adj = [[] for _ in range(numCourses)]
    indeg = [0] * numCourses
    for a, b in prerequisites:
        adj[b].append(a)
        indeg[a] += 1
    q = deque(i for i in range(numCourses) if indeg[i] == 0)
    done = 0
    while q:
        x = q.popleft()
        done += 1
        for y in adj[x]:
            indeg[y] -= 1
            if indeg[y] == 0:
                q.append(y)
    return done == numCourses


def can_finish_brute(numCourses, prerequisites):
    import sys
    sys.setrecursionlimit(10000)
    adj = [[] for _ in range(numCourses)]
    for a, b in prerequisites:
        adj[b].append(a)
    color = [0] * numCourses

    def has_cycle(x):
        color[x] = 1
        for y in adj[x]:
            if color[y] == 1:
                return True
            if color[y] == 0 and has_cycle(y):
                return True
        color[x] = 2
        return False

    for i in range(numCourses):
        if color[i] == 0 and has_cycle(i):
            return False
    return True


_r = random.Random(207)
_dag = [[i, i - 1] for i in range(1, 700)]
for _ in range(500):
    _a = _r.randint(1, 699)
    _b = _r.randint(0, _a - 1)
    _dag.append([_a, _b])
_r.shuffle(_dag)
_cyc = _dag + [[0, 699]]
P207 = dict(
    lc=207, title="Course Schedule", fn="canFinish",
    params=[["numCourses", "int"], ["prerequisites", "int[][]"]], ret="bool",
    desc="There are `numCourses` courses labelled `0` to `numCourses - 1`. Each pair `[a, b]` in `prerequisites` "
         "means course `b` must be completed before course `a`. Return `true` if it is possible to finish every "
         "course, which is the case exactly when the prerequisite relations contain no cycle.",
    notes=["1 <= numCourses <= 2000", "0 <= prerequisites.length <= 5000", "a != b; all pairs may contain duplicates"],
    tests=[
        [2, [[1, 0]]],
        [2, [[1, 0], [0, 1]]],
        [1, []],
        [5, []],
        [3, [[1, 0], [2, 1]]],
        [3, [[1, 0], [2, 1], [0, 2]]],
        [4, [[1, 0], [1, 0], [2, 1], [3, 2]]],
        [6, [[1, 0], [2, 1], [3, 4], [4, 5], [5, 3]]],
        [4, [[1, 0], [2, 0], [3, 1], [3, 2]]],
        [700, _dag],
        [700, _cyc],
    ],
    examples=[([2, [[1, 0]]], True), ([2, [[1, 0], [0, 1]]], False)],
    ref=can_finish, brute=can_finish_brute,
)


# ============================================================ 684 Redundant Connection
def find_redundant(edges):
    n = len(edges)
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for u, v in edges:
        ru, rv = find(u), find(v)
        if ru == rv:
            return [u, v]
        parent[ru] = rv
    return []


def find_redundant_brute(edges):
    n = len(edges)
    for i in range(n - 1, -1, -1):
        adj = [[] for _ in range(n + 1)]
        for j, (u, v) in enumerate(edges):
            if j != i:
                adj[u].append(v)
                adj[v].append(u)
        seen = {1}
        st = [1]
        while st:
            x = st.pop()
            for y in adj[x]:
                if y not in seen:
                    seen.add(y)
                    st.append(y)
        if len(seen) == n:
            return edges[i]
    return []


def _redundant_test(seed, n):
    rr = random.Random(seed)
    edges = []
    adjset = set()
    for i in range(2, n + 1):
        j = rr.randint(1, i - 1)
        edges.append([j, i])
        adjset.add((j, i))
    while True:
        a, b = sorted(rr.sample(range(1, n + 1), 2))
        if (a, b) not in adjset:
            break
    rr.shuffle(edges)
    edges.insert(rr.randint(0, len(edges)), [a, b])
    return edges


P684 = dict(
    lc=684, title="Redundant Connection", fn="findRedundantConnection",
    params=[["edges", "int[][]"]], ret="int[]", cmp="exact",
    desc="A tree with `n` nodes labelled `1..n` had one extra edge added, producing the graph given as the list "
         "`edges` (each entry `[a, b]` is an undirected edge, and `edges.length == n`). Return an edge whose "
         "removal leaves a tree. If several edges qualify, return the one that appears last in `edges`.",
    notes=["3 <= n <= 1000", "1 <= a < b <= n; no repeated edges", "the graph is connected and has exactly one cycle"],
    tests=[
        [[[1, 2], [1, 3], [2, 3]]],
        [[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]],
        [[[1, 2], [2, 3], [1, 3]]],
        [[[1, 4], [3, 4], [1, 3], [1, 2], [4, 5]]],
        [[[1, 2], [1, 3], [1, 4], [3, 4]]],
        [[[2, 3], [1, 2], [1, 3], [3, 4]]],
        [[[1, 2], [2, 3], [3, 4], [4, 5], [1, 5]]],
        [[[1, 2], [1, 3], [2, 4], [3, 5], [4, 5], [5, 6]]],
        [_redundant_test(684, 40)],
        [_redundant_test(685, 800)],
    ],
    examples=[([[[1, 2], [1, 3], [2, 3]]], [2, 3]), ([[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]], [1, 4])],
    ref=find_redundant, brute=find_redundant_brute,
)


# ============================================================ 743 Network Delay Time
def network_delay(times, n, k):
    import heapq
    adj = [[] for _ in range(n + 1)]
    for u, v, w in times:
        adj[u].append((v, w))
    dist = [None] * (n + 1)
    h = [(0, k)]
    while h:
        d, u = heapq.heappop(h)
        if dist[u] is not None:
            continue
        dist[u] = d
        for v, w in adj[u]:
            if dist[v] is None:
                heapq.heappush(h, (d + w, v))
    ds = dist[1:]
    if any(d is None for d in ds):
        return -1
    return max(ds)


def network_delay_brute(times, n, k):
    INF = float('inf')
    dist = [INF] * (n + 1)
    dist[k] = 0
    for _ in range(n):
        for u, v, w in times:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    m = max(dist[1:])
    return -1 if m == INF else m


def _net(seed, n, e):
    rr = random.Random(seed)
    seen = {}
    while len(seen) < e:
        u, v = rr.randint(1, n), rr.randint(1, n)
        if u != v and (u, v) not in seen:
            seen[(u, v)] = rr.randint(1, 100)
    return [[u, v, w] for (u, v), w in seen.items()]


P743 = dict(
    lc=743, title="Network Delay Time", fn="networkDelayTime",
    params=[["times", "int[][]"], ["n", "int"], ["k", "int"]], ret="int",
    desc="A network has `n` nodes labelled `1..n`. Each entry `[u, v, w]` in `times` is a directed link along which "
         "a signal travels from `u` to `v` in `w` time units. A signal is sent from node `k`. Return the time at "
         "which every node has received it (the largest shortest-path distance from `k`), or -1 if some node can "
         "never be reached.",
    notes=["1 <= k <= n <= 100", "0 <= times.length <= 6000", "1 <= u, v <= n, u != v; 0 <= w <= 100", "each ordered pair (u, v) appears at most once"],
    tests=[
        [[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2],
        [[[1, 2, 1]], 2, 1],
        [[[1, 2, 1]], 2, 2],
        [[], 1, 1],
        [[[1, 2, 5], [1, 3, 2], [3, 2, 1]], 3, 1],
        [[[1, 2, 1], [2, 3, 2], [1, 3, 4]], 3, 1],
        [[[1, 2, 0], [2, 3, 0]], 3, 1],
        [[[1, 2, 1], [2, 1, 3], [2, 3, 1], [3, 4, 5], [1, 4, 100]], 4, 1],
        [[[3, 1, 5], [3, 2, 2], [2, 1, 2], [2, 4, 1]], 4, 3],
        [_net(743, 100, 900), 100, 1],
        [_net(744, 60, 150), 60, 7],
        [_net(745, 100, 200), 100, 50],
    ],
    examples=[([[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2], 2), ([[[1, 2, 1]], 2, 1], 1), ([[[1, 2, 1]], 2, 2], -1)],
    ref=network_delay, brute=network_delay_brute,
)


# ============================================================ 127 Word Ladder
def ladder_length(beginWord, endWord, wordList):
    from collections import deque, defaultdict
    words = set(wordList)
    if endWord not in words:
        return 0
    buckets = defaultdict(list)
    for w in words | {beginWord}:
        for i in range(len(w)):
            buckets[w[:i] + '*' + w[i + 1:]].append(w)
    dist = {beginWord: 1}
    q = deque([beginWord])
    while q:
        w = q.popleft()
        if w == endWord:
            return dist[w]
        for i in range(len(w)):
            for x in buckets[w[:i] + '*' + w[i + 1:]]:
                if x not in dist:
                    dist[x] = dist[w] + 1
                    q.append(x)
    return 0


def ladder_length_brute(beginWord, endWord, wordList):
    nodes = [beginWord] + [w for w in wordList if w != beginWord]
    if endWord not in nodes:
        return 0

    def adjacent(a, b):
        return sum(x != y for x, y in zip(a, b)) == 1

    level = {beginWord}
    seen = {beginWord}
    steps = 1
    while level:
        if endWord in level:
            return steps
        nxt = set()
        for a in level:
            for b in nodes:
                if b not in seen and adjacent(a, b):
                    nxt.add(b)
        seen |= nxt
        level = nxt
        steps += 1
    return 0


_r = random.Random(127)
_alpha = [a + b + c + d + e for a in "abc" for b in "abc" for c in "abc" for d in "abc" for e in "abc"]
_wl = _alpha[:]
_r.shuffle(_wl)
_bw, _ew = "aaaaa", "ccccc"
_wl = [w for w in _wl if w != _bw]
_wl2 = [w for w in _wl if not (w.count('b') == 0 and w not in (_ew,)) or w == _ew]
P127 = dict(
    lc=127, title="Word Ladder", fn="ladderLength",
    params=[["beginWord", "string"], ["endWord", "string"], ["wordList", "string[]"]], ret="int",
    desc="Transform `beginWord` into `endWord` one letter at a time, where every intermediate word must appear in "
         "`wordList` and consecutive words differ in exactly one position. Return the number of words in the "
         "shortest such sequence, counting both `beginWord` and `endWord`, or 0 if no sequence exists. "
         "`beginWord` itself does not have to be in the list.",
    notes=["1 <= beginWord.length <= 10", "endWord.length == beginWord.length; beginWord != endWord", "all words are lowercase letters; words in wordList are distinct",
           "1 <= wordList.length <= 5000"],
    tests=[
        ["hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"]],
        ["hit", "cog", ["hot", "dot", "dog", "lot", "log"]],
        ["a", "c", ["a", "b", "c"]],
        ["hot", "dog", ["hot", "dog"]],
        ["hot", "dot", ["dot"]],
        ["abc", "xyz", ["abd", "acd", "xyz"]],
        ["red", "tax", ["ted", "tex", "red", "tax", "tad", "den", "rex", "pee"]],
        ["lead", "gold", ["load", "goad", "gold", "lead"]],
        ["aaaaa", "ccccc", _wl],
        ["aaaaa", "bbbbb", _wl2],
        ["aaaaa", "ccccc", ["aaaab", "bbbbb", "cbbbb", "ccccc"]],
    ],
    examples=[(["hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"]], 5),
              (["hit", "cog", ["hot", "dot", "dog", "lot", "log"]], 0)],
    ref=ladder_length, brute=ladder_length_brute,
)


PROBLEMS = [P215, P295, P621, P56, P435, P55, P134, P200, P133, P994, P417, P207, P684, P743, P127]
