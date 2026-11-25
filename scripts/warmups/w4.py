"""Warm-ups for LC 215, 295, 621, 56, 435, 55, 134, 200, 133, 994."""
import random
from lib import *


def _t(*calls):
    return {"ops": [c[0] for c in calls], "args": [list(c[1:]) for c in calls]}


# ---------------------------------------------------------------- 215-0
class TopThree:
    def __init__(self):
        import heapq
        self.h = []
        self.hq = heapq

    def add(self, x):
        self.hq.heappush(self.h, x)
        if len(self.h) > 3:
            self.hq.heappop(self.h)

    def getTop(self):
        return sorted(self.h, reverse=True)


class TopThreeBrute:
    def __init__(self):
        self.a = []

    def add(self, x):
        self.a.append(x)

    def getTop(self):
        return sorted(self.a, reverse=True)[:3]


def _top_test(seed, n):
    r = random.Random(seed)
    calls = [("TopThree",)]
    for i in range(n):
        calls.append(("add", r.randint(-50, 50)))
        if r.random() < 0.4:
            calls.append(("getTop",))
    calls.append(("getTop",))
    return _t(*calls)


_big_top = _t(*([("TopThree",)] + [("add", (i * 7919) % 1001 - 500) for i in range(1200)] + [("getTop",)]))

W215_0 = dict(
    id="215-0", title="Keep the top 3", fn="TopThree", kind="design",
    ctor=[],
    methods=[["add", [["x", "int"]], "void"], ["getTop", [], "int[]"]],
    desc="Design a class `TopThree` that receives numbers one at a time with `add(x)`. `getTop()` returns the largest values seen so far, in descending order, as an array of at most 3 elements (duplicates count separately). Each `add` should take O(log 3) time and use O(1) extra space.",
    hint="A min-heap of size 3: push every number, and pop the smallest when the heap grows past 3.",
    tests=[
        _t(("TopThree",), ("getTop",)),
        _t(("TopThree",), ("add", 5), ("getTop",), ("add", 1), ("getTop",), ("add", 9), ("add", 7), ("getTop",)),
        _t(("TopThree",), ("add", 4), ("add", 4), ("add", 4), ("add", 4), ("getTop",)),
        _t(("TopThree",), ("add", -1), ("add", -5), ("add", -3), ("add", -2), ("getTop",)),
        _t(("TopThree",), ("add", 1), ("add", 2), ("add", 3), ("getTop",), ("add", 0), ("getTop",), ("add", 10), ("getTop",)),
        _top_test(1, 30),
        _top_test(2, 40),
        _big_top,
    ],
    examples=[(_t(("TopThree",), ("add", 5), ("add", 1), ("getTop",), ("add", 9), ("add", 7), ("getTop",)),
               [None, None, None, [5, 1], None, None, [9, 7, 5]])],
    ref=TopThree, brute=TopThreeBrute,
)


# ---------------------------------------------------------------- 215-1
def last_stone(stones):
    import heapq
    h = [-s for s in stones]
    heapq.heapify(h)
    while len(h) > 1:
        a = -heapq.heappop(h)
        b = -heapq.heappop(h)
        if a != b:
            heapq.heappush(h, -(a - b))
    return -h[0] if h else 0


def last_stone_brute(stones):
    a = list(stones)
    while len(a) > 1:
        a.sort()
        x = a.pop()
        y = a.pop()
        if x != y:
            a.append(x - y)
    return a[0] if a else 0


_r = random.Random(5)
W215_1 = dict(
    id="215-1", title="Last stone weight", fn="lastStoneWeight",
    params=[["stones", "int[]"]], ret="int",
    desc="`stones` holds positive stone weights. Repeatedly take the two heaviest stones: if their weights are equal both vanish, otherwise the lighter one vanishes and the heavier one shrinks by the lighter's weight. Return the weight of the last remaining stone, or 0 if none remain.",
    hint="Max-heap: pop two, and push back the difference when it is not zero.",
    tests=[[[2, 7, 4, 1, 8, 1]], [[2, 2]], [[5]], [[]], [[3, 3, 3]], [[1, 1000000]], [[9, 3, 2, 10]],
           [[_r.randint(1, 1000) for _ in range(30)]], [[_r.randint(1, 100000) for _ in range(1000)]]],
    examples=[([[2, 7, 4, 1, 8, 1]], 1), ([[2, 2]], 0)],
    ref=last_stone, brute=last_stone_brute,
)


# ---------------------------------------------------------------- 295-0
def median_sorted(nums):
    n = len(nums)
    if n % 2:
        return float(nums[n // 2])
    return (nums[n // 2 - 1] + nums[n // 2]) / 2.0


def median_sorted_brute(nums):
    import statistics
    return float(statistics.median(nums))


_r = random.Random(6)
W295_0 = dict(
    id="295-0", title="Median of a sorted array", fn="medianOfSorted",
    params=[["nums", "int[]"]], ret="double",
    desc="`nums` is a non-empty array sorted in ascending order. Return its median: the middle element for an odd length, or the average of the two middle elements for an even length.",
    hint="Look at index n/2 (and n/2 - 1 when n is even); no sorting needed.",
    tests=[[[1, 2, 3]], [[1, 2, 3, 4]], [[7]], [[-5, -1]], [[2, 2, 2, 2]], [[-10, -3, 0, 4, 9]], [[1, 2]],
           [sorted(_r.randint(-10**9, 10**9) for _ in range(1001))], [sorted(_r.randint(-10**9, 10**9) for _ in range(1000))]],
    examples=[([[1, 2, 3]], 2.0), ([[1, 2, 3, 4]], 2.5)],
    ref=median_sorted, brute=median_sorted_brute,
)


# ---------------------------------------------------------------- 295-1
class MaxMinTracker:
    def __init__(self):
        import heapq
        self.hq = heapq
        self.mx = []
        self.mn = []

    def add(self, x):
        self.hq.heappush(self.mx, -x)
        self.hq.heappush(self.mn, x)

    def getMax(self):
        return -self.mx[0]

    def getMin(self):
        return self.mn[0]


class MaxMinTrackerBrute:
    def __init__(self):
        self.a = []

    def add(self, x):
        self.a.append(x)

    def getMax(self):
        return max(self.a)

    def getMin(self):
        return min(self.a)


def _mm_test(seed, n):
    r = random.Random(seed)
    calls = [("MaxMinTracker",), ("add", r.randint(-100, 100))]
    for _ in range(n):
        c = r.random()
        if c < 0.5:
            calls.append(("add", r.randint(-100, 100)))
        elif c < 0.75:
            calls.append(("getMax",))
        else:
            calls.append(("getMin",))
    return _t(*calls)


W295_1 = dict(
    id="295-1", title="Running max and min", fn="MaxMinTracker", kind="design",
    ctor=[],
    methods=[["add", [["x", "int"]], "void"], ["getMax", [], "int"], ["getMin", [], "int"]],
    desc="Design a class `MaxMinTracker` with `add(x)`, `getMax()` and `getMin()`. The getters return the largest and smallest value added so far and are only called after at least one `add`. Aim for O(log n) per `add`, using a heap.",
    hint="One max-heap and one min-heap, both fed on every add. The median problem uses the same pair in a different way.",
    tests=[
        _t(("MaxMinTracker",), ("add", 3), ("add", 8), ("getMax",), ("getMin",)),
        _t(("MaxMinTracker",), ("add", 5), ("getMax",), ("getMin",)),
        _t(("MaxMinTracker",), ("add", -2), ("add", -9), ("add", -4), ("getMax",), ("getMin",)),
        _t(("MaxMinTracker",), ("add", 1), ("add", 1), ("add", 1), ("getMax",), ("getMin",)),
        _t(("MaxMinTracker",), ("add", 2), ("getMax",), ("add", 10), ("getMax",), ("add", -10), ("getMin",), ("getMax",)),
        _mm_test(3, 40),
        _mm_test(4, 60),
        _t(*([("MaxMinTracker",)] + [("add", (i * 7919) % 2003 - 1000) for i in range(1000)] + [("getMax",), ("getMin",)])),
    ],
    examples=[(_t(("MaxMinTracker",), ("add", 3), ("add", 8), ("getMax",), ("getMin",)), [None, None, None, 8, 3])],
    ref=MaxMinTracker, brute=MaxMinTrackerBrute,
)


# ---------------------------------------------------------------- 621-0
def freq_info(tasks):
    from collections import Counter
    if not tasks:
        return [0, 0]
    c = Counter(tasks)
    m = max(c.values())
    return [m, sum(1 for v in c.values() if v == m)]


def freq_info_brute(tasks):
    letters = set(tasks)
    counts = [tasks.count(ch) for ch in letters]
    if not counts:
        return [0, 0]
    return [max(counts), counts.count(max(counts))]


_r = random.Random(7)
W621_0 = dict(
    id="621-0", title="Most frequent task", fn="maxFrequencyInfo",
    params=[["tasks", "string"]], ret="int[]",
    desc="`tasks` is a string of uppercase letters, each letter being a task type (it may be empty). Return an array `[best, ties]` where `best` is the highest number of times any letter occurs and `ties` is how many different letters occur exactly that many times. For the empty string return `[0, 0]`.",
    hint="Count the letters. The maximum frequency, and how many letters share it, drive the length of the schedule.",
    tests=[["AABACB"], ["AABB"], [""], ["Z"], ["ABCDEF"], ["AAAAAA"], ["ABABCC"],
           ["".join(_r.choice("ABCDEFGHIJ") for _ in range(1000))], ["".join(_r.choice("AB") for _ in range(1001))]],
    examples=[(["AABACB"], [3, 1]), (["AABB"], [2, 2])],
    ref=freq_info, brute=freq_info_brute,
)


# ---------------------------------------------------------------- 621-1
def can_reorg(s):
    from collections import Counter
    return max(Counter(s).values()) <= (len(s) + 1) // 2


def can_reorg_brute(s):
    from functools import lru_cache
    letters = sorted(set(s))
    start = tuple(s.count(ch) for ch in letters)

    @lru_cache(maxsize=None)
    def go(counts, last):
        if sum(counts) == 0:
            return True
        for i in range(len(counts)):
            if counts[i] > 0 and i != last:
                nxt = counts[:i] + (counts[i] - 1,) + counts[i + 1:]
                if go(nxt, i):
                    return True
        return False
    return go(start, -1)


_r = random.Random(8)
W621_1 = dict(
    id="621-1", title="Reorganize a string", fn="canRearrangeNoAdjacent",
    params=[["s", "string"]], ret="bool",
    desc="`s` is a non-empty string of lowercase letters. Return true if its characters can be rearranged so that no two adjacent characters are equal, otherwise false.",
    hint="Max-heap of counts: always place the most frequent letter that isn't the previous one. The answer is true exactly when no letter is too frequent.",
    tests=[["aab"], ["aaab"], ["a"], ["aa"], ["abab"], ["aabbcc"], ["aaabbbc"], ["aaaabbc"],
           ["".join(_r.choice("abcd") for _ in range(900))], ["a" * 450 + "b" * 449], ["a" * 451 + "b" * 449]],
    examples=[(["aab"], True), (["aaab"], False)],
    ref=can_reorg, brute=can_reorg_brute,
)


# ---------------------------------------------------------------- 56-0
def can_attend(intervals):
    iv = sorted(intervals)
    return all(iv[i][0] >= iv[i - 1][1] for i in range(1, len(iv)))


def can_attend_brute(intervals):
    for i in range(len(intervals)):
        for j in range(i + 1, len(intervals)):
            a, b = intervals[i], intervals[j]
            if a[0] < b[1] and b[0] < a[1]:
                return False
    return True


_r = random.Random(9)
_big_att = [[i * 10, i * 10 + _r.randint(1, 10)] for i in range(600)]
_r.shuffle(_big_att)
_big_att2 = [[i * 10, i * 10 + _r.randint(1, 10)] for i in range(600)]
_big_att2[300][1] = _big_att2[301][0] + 1
_r.shuffle(_big_att2)
W56_0 = dict(
    id="56-0", title="Can you attend all meetings?", fn="canAttendAll",
    params=[["intervals", "int[][]"]], ret="bool",
    desc="`intervals[i] = [start, end]` is a meeting that occupies the half-open time range `[start, end)` and the list may be unsorted or empty. Return true if no two meetings overlap. A meeting that starts exactly when another ends does not overlap it.",
    hint="Sort by start time and compare each start with the previous end.",
    tests=[[[[0, 30], [5, 10], [15, 20]]], [[[7, 10], [2, 4]]], [[]], [[[1, 5]]], [[[1, 3], [3, 5]]], [[[1, 3], [2, 4]]],
           [[[5, 8], [1, 10]]], [[[4, 6], [1, 2], [6, 9], [2, 4]]], [_big_att], [_big_att2]],
    examples=[([[[0, 30], [5, 10], [15, 20]]], False), ([[[7, 10], [2, 4]]], True)],
    ref=can_attend, brute=can_attend_brute,
)


# ---------------------------------------------------------------- 56-1
def insert_iv(intervals, newInterval):
    out = []
    s, e = newInterval
    i, n = 0, len(intervals)
    while i < n and intervals[i][1] < s:
        out.append(intervals[i])
        i += 1
    while i < n and intervals[i][0] <= e:
        s = min(s, intervals[i][0])
        e = max(e, intervals[i][1])
        i += 1
    out.append([s, e])
    out.extend(intervals[i:])
    return out


def insert_iv_brute(intervals, newInterval):
    allv = sorted([list(x) for x in intervals] + [list(newInterval)])
    out = []
    for a, b in allv:
        if out and a <= out[-1][1]:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return out


_r = random.Random(10)
_big_ins = [[i * 6, i * 6 + _r.randint(1, 4)] for i in range(600)]
W56_1 = dict(
    id="56-1", title="Insert one interval", fn="insertInterval",
    params=[["intervals", "int[][]"], ["newInterval", "int[]"]], ret="int[][]",
    desc="`intervals` is a list of closed intervals `[start, end]`, sorted by start and pairwise non-overlapping (it may be empty). Insert `newInterval` and merge every interval that overlaps it or touches it at an endpoint. Return the resulting sorted list.",
    hint="Copy the intervals that end before the new one starts, merge all the overlapping ones into it, then copy the rest.",
    tests=[[[[1, 3], [6, 9]], [2, 5]], [[[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8]], [[], [5, 7]],
           [[[1, 5]], [2, 3]], [[[1, 5]], [6, 8]], [[[3, 5]], [0, 1]], [[[1, 2], [3, 4]], [2, 3]],
           [[[1, 2], [5, 6]], [0, 10]], [_big_ins, [1000, 2500]], [_big_ins, [-5, -1]]],
    examples=[([[[1, 3], [6, 9]], [2, 5]], [[1, 5], [6, 9]]),
              ([[[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8]], [[1, 2], [3, 10], [12, 16]])],
    ref=insert_iv, brute=insert_iv_brute,
)


# ---------------------------------------------------------------- 435-0
def min_rooms(intervals):
    s = sorted(a for a, _ in intervals)
    e = sorted(b for _, b in intervals)
    j = best = 0
    for i in range(len(s)):
        if s[i] >= e[j]:
            j += 1
        best = max(best, i - j + 1)
    return best


def min_rooms_brute(intervals):
    best = 0
    for a, _ in intervals:
        best = max(best, sum(1 for x, y in intervals if x <= a < y))
    return best


_r = random.Random(11)


def _rand_iv(n, hi, ml):
    out = []
    for _ in range(n):
        a = _r.randint(0, hi)
        out.append([a, a + _r.randint(1, ml)])
    return out


W435_0 = dict(
    id="435-0", title="Minimum meeting rooms", fn="minMeetingRooms",
    params=[["intervals", "int[][]"]], ret="int",
    desc="`intervals[i] = [start, end]` is a meeting occupying the half-open range `[start, end)` with `start < end`, and the list may be empty. Return the minimum number of rooms so that no two overlapping meetings share a room. A meeting starting exactly when another ends can reuse its room.",
    hint="Sort starts and ends separately and sweep, or keep a min-heap of end times.",
    tests=[[[[0, 30], [5, 10], [15, 20]]], [[[7, 10], [2, 4]]], [[]], [[[1, 2]]], [[[1, 5], [1, 5], [1, 5]]],
           [[[1, 3], [3, 5], [5, 7]]], [[[1, 10], [2, 3], [4, 5], [6, 7]]], [_rand_iv(30, 40, 10)],
           [_rand_iv(1000, 100000, 3000)]],
    examples=[([[[0, 30], [5, 10], [15, 20]]], 2), ([[[7, 10], [2, 4]]], 1)],
    ref=min_rooms, brute=min_rooms_brute,
)


# ---------------------------------------------------------------- 435-1
def max_activities(intervals):
    cnt, last = 0, None
    for a, b in sorted(intervals, key=lambda x: x[1]):
        if last is None or a >= last:
            cnt += 1
            last = b
    return cnt


def max_activities_brute(intervals):
    iv = sorted(intervals, key=lambda x: (x[0], x[1]))
    n = len(iv)
    dp = [1] * n
    for i in range(n):
        for j in range(i):
            if iv[j][1] <= iv[i][0]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp) if n else 0


W435_1 = dict(
    id="435-1", title="Maximum activities", fn="maxNonOverlapping",
    params=[["intervals", "int[][]"]], ret="int",
    desc="`intervals[i] = [start, end]` is an activity occupying the half-open range `[start, end)` with `start < end`, and the list may be empty. Return the largest number of activities you can choose so that no two chosen ones overlap. An activity starting exactly when another ends is allowed.",
    hint="Greedy: sort by end time and take every activity that starts at or after the end of the last one taken.",
    tests=[[[[1, 3], [2, 4], [3, 5]]], [[[1, 2], [1, 2], [1, 2]]], [[]], [[[4, 9]]], [[[1, 10], [2, 3], [4, 5], [6, 7]]],
           [[[1, 4], [2, 3], [3, 6], [5, 7], [6, 9]]], [[[0, 5], [1, 2], [2, 3], [3, 4], [4, 5]]], [_rand_iv(30, 40, 8)],
           [_rand_iv(1000, 100000, 300)]],
    examples=[([[[1, 3], [2, 4], [3, 5]]], 2), ([[[1, 2], [1, 2], [1, 2]]], 1)],
    ref=max_activities, brute=max_activities_brute,
)


# ---------------------------------------------------------------- 55-0
def farthest_reach(nums):
    reach = 0
    n = len(nums)
    i = 0
    while i <= reach and i < n:
        reach = max(reach, i + nums[i])
        i += 1
    return min(reach, n - 1)


def farthest_reach_brute(nums):
    n = len(nums)
    seen = {0}
    stack = [0]
    while stack:
        i = stack.pop()
        for j in range(i + 1, min(n - 1, i + nums[i]) + 1):
            if j not in seen:
                seen.add(j)
                stack.append(j)
    return max(seen)


_r = random.Random(12)
W55_0 = dict(
    id="55-0", title="Farthest reach", fn="farthestReach",
    params=[["nums", "int[]"]], ret="int",
    desc="`nums` is a non-empty array of non-negative jump lengths: from index `i` you may jump to any index from `i+1` to `i + nums[i]`. Starting at index 0, return the largest index you can reach (never more than the last index).",
    hint="Walk i from 0 while i <= reach and update reach = max(reach, i + nums[i]).",
    tests=[[[2, 3, 1, 1, 4]], [[3, 2, 1, 0, 4]], [[0]], [[0, 5, 5]], [[1, 1, 1, 1]], [[5, 0, 0]], [[1, 0, 9, 9]],
           [[_r.choice([0, 0, 1, 2, 3]) for _ in range(40)]], [[_r.choice([0, 1, 1, 2, 3, 5]) for _ in range(1000)]]],
    examples=[([[2, 3, 1, 1, 4]], 4), ([[3, 2, 1, 0, 4]], 3)],
    ref=farthest_reach, brute=farthest_reach_brute,
)


# ---------------------------------------------------------------- 55-1
def min_jumps(nums):
    n = len(nums)
    if n == 1:
        return 0
    jumps = cur_end = far = 0
    for i in range(n - 1):
        far = max(far, i + nums[i])
        if i == cur_end:
            if far <= i:
                return -1
            jumps += 1
            cur_end = far
            if cur_end >= n - 1:
                return jumps
    return jumps if cur_end >= n - 1 else -1


def min_jumps_brute(nums):
    n = len(nums)
    INF = 10 ** 9
    dp = [INF] * n
    dp[0] = 0
    for i in range(n):
        if dp[i] < INF:
            for j in range(i + 1, min(n - 1, i + nums[i]) + 1):
                dp[j] = min(dp[j], dp[i] + 1)
    return dp[-1] if dp[-1] < INF else -1


_r = random.Random(13)
W55_1 = dict(
    id="55-1", title="Minimum jumps", fn="minJumpsToEnd",
    params=[["nums", "int[]"]], ret="int",
    desc="`nums` is a non-empty array of non-negative jump lengths: from index `i` you may jump to any index from `i+1` to `i + nums[i]`. Return the fewest jumps needed to get from index 0 to the last index, or -1 if it cannot be reached.",
    hint="Greedy 'levels': keep the range reachable with the current number of jumps and the farthest index reachable with one more.",
    tests=[[[2, 3, 1, 1, 4]], [[3, 2, 1, 0, 4]], [[0]], [[1, 1, 1, 1]], [[5, 0, 0, 0, 0, 0]], [[0, 1]], [[2, 0, 0]],
           [[_r.choice([1, 2, 3, 4]) for _ in range(40)]], [[_r.choice([1, 2, 3, 4, 10]) for _ in range(1000)]],
           [[_r.choice([0, 1, 2]) for _ in range(30)]]],
    examples=[([[2, 3, 1, 1, 4]], 2), ([[3, 2, 1, 0, 4]], -1), ([[0]], 0)],
    ref=min_jumps, brute=min_jumps_brute,
)


# ---------------------------------------------------------------- 134-0
def can_lap(gas, cost):
    return sum(gas) >= sum(cost)


def can_lap_brute(gas, cost):
    n = len(gas)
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
            return True
    return False


_r = random.Random(14)
_g = [_r.randint(0, 100) for _ in range(1000)]
W134_0 = dict(
    id="134-0", title="Is a full lap possible at all?", fn="canCompleteLap",
    params=[["gas", "int[]"], ["cost", "int[]"]], ret="bool",
    desc="There are `n >= 1` stations on a circular road; `gas[i]` is the fuel you can take at station `i` and `cost[i]` is the fuel needed to drive from station `i` to the next one. Starting with an empty tank at some station of your choice, return true if you can drive a full lap.",
    hint="If the total gas is less than the total cost, no start works. Otherwise, some start always does.",
    tests=[[[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]], [[2, 3, 4], [3, 4, 3]], [[5], [4]], [[5], [6]], [[0, 0], [0, 0]],
           [[1, 1, 1], [1, 1, 1]], [[3, 1, 1], [1, 2, 2]], [[4, 0, 0, 0], [1, 1, 1, 2]],
           [_g, [x - 1 if x > 0 else 0 for x in _g]], [_g, [x + 1 for x in _g]]],
    examples=[([[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]], True), ([[2, 3, 4], [3, 4, 3]], False)],
    ref=can_lap, brute=can_lap_brute,
)


# ---------------------------------------------------------------- 134-1
def max_sub(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    return best


def max_sub_brute(nums):
    best = nums[0]
    for i in range(len(nums)):
        s = 0
        for j in range(i, len(nums)):
            s += nums[j]
            best = max(best, s)
    return best


_r = random.Random(15)
W134_1 = dict(
    id="134-1", title="Maximum subarray", fn="maxSubarraySum",
    params=[["nums", "int[]"]], ret="int",
    desc="`nums` is a non-empty array of integers (negatives allowed). Return the largest sum of any non-empty contiguous subarray.",
    hint="Kadane: if the running sum goes negative, restart from the next element. It's the same reset idea as the gas station.",
    tests=[[[-2, 1, -3, 4, -1, 2, 1, -5, 4]], [[-3, -1, -2]], [[7]], [[-7]], [[1, 2, 3]], [[5, -10, 5]], [[0, 0, 0]],
           [[_r.randint(-20, 20) for _ in range(40)]], [[_r.randint(-1000, 1000) for _ in range(1200)]]],
    examples=[([[-2, 1, -3, 4, -1, 2, 1, -5, 4]], 6), ([[-3, -1, -2]], -1)],
    ref=max_sub, brute=max_sub_brute,
)


# ---------------------------------------------------------------- 200-0
def flood_fill(grid, sr, sc, color):
    old = grid[sr][sc]
    if old == color:
        return grid
    m, n = len(grid), len(grid[0])
    stack = [(sr, sc)]
    grid[sr][sc] = color
    while stack:
        r, c = stack.pop()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = r + dr, c + dc
            if 0 <= a < m and 0 <= b < n and grid[a][b] == old:
                grid[a][b] = color
                stack.append((a, b))
    return grid


def flood_fill_brute(grid, sr, sc, color):
    import sys
    sys.setrecursionlimit(10000)
    old = grid[sr][sc]
    res = [row[:] for row in grid]
    if old == color:
        return res
    seen = set()

    def dfs(r, c):
        if not (0 <= r < len(grid) and 0 <= c < len(grid[0])) or (r, c) in seen or grid[r][c] != old:
            return
        seen.add((r, c))
        res[r][c] = color
        dfs(r + 1, c)
        dfs(r - 1, c)
        dfs(r, c + 1)
        dfs(r, c - 1)
    dfs(sr, sc)
    return res


_r = random.Random(16)
_fg = [[_r.choice([0, 1, 1]) for _ in range(30)] for _ in range(30)]
_fg2 = [[_r.choice([0, 1, 2]) for _ in range(12)] for _ in range(9)]
W200_0 = dict(
    id="200-0", title="Flood fill", fn="floodFill",
    params=[["grid", "int[][]"], ["sr", "int"], ["sc", "int"], ["color", "int"]], ret="int[][]",
    desc="`grid` is a non-empty rectangular grid of colours. Starting at cell `(sr, sc)`, recolour with `color` every cell that is connected to it through up/down/left/right moves over cells of the same original colour as the start cell. Return the resulting grid.",
    hint="DFS or BFS in 4 directions; mark visited by recolouring, and return early if the new colour equals the old one.",
    tests=[[[[1, 1, 1], [1, 1, 0], [1, 0, 1]], 1, 1, 2], [[[0, 0, 0], [0, 0, 0]], 0, 0, 0], [[[5]], 0, 0, 9],
           [[[1, 0, 1], [0, 1, 0], [1, 0, 1]], 1, 1, 7], [[[1, 1, 1, 1]], 0, 3, 3], [[[1], [1], [2], [1]], 3, 0, 4],
           [[[2, 2], [2, 2]], 1, 0, 1], [_fg2, 4, 5, 3], [_fg, 15, 15, 5], [[[0] * 30 for _ in range(30)], 0, 0, 1]],
    examples=[([[[1, 1, 1], [1, 1, 0], [1, 0, 1]], 1, 1, 2], [[2, 2, 2], [2, 2, 0], [2, 0, 1]]),
              ([[[0, 0, 0], [0, 0, 0]], 0, 0, 0], [[0, 0, 0], [0, 0, 0]])],
    ref=flood_fill, brute=flood_fill_brute,
)


# ---------------------------------------------------------------- 200-1
def largest_island(grid):
    m, n = len(grid), len(grid[0])
    seen = [[False] * n for _ in range(m)]
    best = 0
    for i in range(m):
        for j in range(n):
            if grid[i][j] == 1 and not seen[i][j]:
                seen[i][j] = True
                stack = [(i, j)]
                size = 0
                while stack:
                    r, c = stack.pop()
                    size += 1
                    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        a, b = r + dr, c + dc
                        if 0 <= a < m and 0 <= b < n and grid[a][b] == 1 and not seen[a][b]:
                            seen[a][b] = True
                            stack.append((a, b))
                best = max(best, size)
    return best


def largest_island_brute(grid):
    from collections import deque
    m, n = len(grid), len(grid[0])
    cells = {(i, j) for i in range(m) for j in range(n) if grid[i][j] == 1}
    best = 0
    while cells:
        start = next(iter(cells))
        comp = {start}
        q = deque([start])
        while q:
            r, c = q.popleft()
            for nb in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if nb in cells and nb not in comp:
                    comp.add(nb)
                    q.append(nb)
        best = max(best, len(comp))
        cells -= comp
    return best


_r = random.Random(17)
W200_1 = dict(
    id="200-1", title="Largest island", fn="largestIslandSize",
    params=[["grid", "int[][]"]], ret="int",
    desc="`grid` is a non-empty rectangular grid of 0s (water) and 1s (land). An island is a group of land cells connected through up/down/left/right moves. Return the number of cells of the largest island, or 0 if there is no land.",
    hint="Run a DFS from each unvisited land cell; it returns 1 plus the sizes explored from its neighbours.",
    tests=[[[[1, 1, 0], [0, 1, 0], [0, 0, 1]]], [[[0]]], [[[1]]], [[[1, 0, 1], [0, 1, 0], [1, 0, 1]]], [[[1, 1], [1, 1]]],
           [[[0, 0, 0]]], [[[1], [1], [0], [1]]], [[[_r.choice([0, 1]) for _ in range(10)] for _ in range(8)]],
           [[[_r.choice([0, 1, 1]) for _ in range(30)] for _ in range(30)]], [[[1] * 30 for _ in range(30)]]],
    examples=[([[[1, 1, 0], [0, 1, 0], [0, 0, 1]]], 3), ([[[0]]], 0)],
    ref=largest_island, brute=largest_island_brute,
)


# ---------------------------------------------------------------- 133-0
def has_path(n, edges, a, b):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen = {a}
    stack = [a]
    while stack:
        u = stack.pop()
        if u == b:
            return True
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return False


def has_path_brute(n, edges, a, b):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    for u, v in edges:
        parent[find(u)] = find(v)
    return find(a) == find(b)


_r = random.Random(18)


def _rand_edges(n, m):
    return [[_r.randrange(n), _r.randrange(n)] for _ in range(m)]


W133_0 = dict(
    id="133-0", title="Does a path exist?", fn="hasPathBetween",
    params=[["n", "int"], ["edges", "int[][]"], ["a", "int"], ["b", "int"]], ret="bool",
    desc="An undirected graph has nodes `0..n-1` and `edges[i] = [u, v]` joins two nodes (duplicates and self-loops may occur). Return true if there is a path from node `a` to node `b`; a node always has a path to itself.",
    hint="BFS or DFS from `a` with a visited set, and stop when you meet `b`.",
    tests=[[4, [[0, 1], [1, 2]], 0, 2], [4, [[0, 1], [1, 2]], 0, 3], [1, [], 0, 0], [3, [], 0, 2], [5, [[0, 1], [3, 4]], 1, 4],
           [4, [[0, 1], [1, 2], [2, 3], [3, 0]], 1, 3], [3, [[1, 1], [0, 1], [0, 1]], 0, 1],
           [40, _rand_edges(40, 30), 3, 17], [1000, _rand_edges(1000, 700), 5, 900], [1000, [[i, i + 1] for i in range(499)], 0, 499]],
    examples=[([4, [[0, 1], [1, 2]], 0, 2], True), ([4, [[0, 1], [1, 2]], 0, 3], False)],
    ref=has_path, brute=has_path_brute,
)


# ---------------------------------------------------------------- 133-1
def count_comps(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen = [False] * n
    cnt = 0
    for s in range(n):
        if not seen[s]:
            cnt += 1
            seen[s] = True
            stack = [s]
            while stack:
                u = stack.pop()
                for v in adj[u]:
                    if not seen[v]:
                        seen[v] = True
                        stack.append(v)
    return cnt


def count_comps_brute(n, edges):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x
    for u, v in edges:
        parent[find(u)] = find(v)
    return len({find(i) for i in range(n)})


W133_1 = dict(
    id="133-1", title="Count connected components", fn="countComponents",
    params=[["n", "int"], ["edges", "int[][]"]], ret="int",
    desc="An undirected graph has nodes `0..n-1` (with `n >= 1`) and `edges[i] = [u, v]` joins two nodes (duplicates and self-loops may occur). Return the number of connected components, where an isolated node counts as one.",
    hint="Start a DFS from every unvisited node and count the starts.",
    tests=[[5, [[0, 1], [1, 2], [3, 4]]], [3, []], [1, []], [4, [[0, 1], [1, 2], [2, 3]]], [4, [[0, 0], [1, 1]]],
           [6, [[0, 1], [0, 1], [2, 3], [3, 2]]], [40, _rand_edges(40, 25)], [1000, _rand_edges(1000, 500)],
           [1000, _rand_edges(1000, 1400)], [1000, [[i, i + 1] for i in range(0, 998, 2)]]],
    examples=[([5, [[0, 1], [1, 2], [3, 4]]], 2), ([3, []], 3)],
    ref=count_comps, brute=count_comps_brute,
)


# ---------------------------------------------------------------- 994-0
def nearest_zero(grid):
    from collections import deque
    m, n = len(grid), len(grid[0])
    dist = [[-1] * n for _ in range(m)]
    q = deque()
    for i in range(m):
        for j in range(n):
            if grid[i][j] == 0:
                dist[i][j] = 0
                q.append((i, j))
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = r + dr, c + dc
            if 0 <= a < m and 0 <= b < n and dist[a][b] == -1:
                dist[a][b] = dist[r][c] + 1
                q.append((a, b))
    return dist


def nearest_zero_brute(grid):
    zeros = [(i, j) for i in range(len(grid)) for j in range(len(grid[0])) if grid[i][j] == 0]
    return [[min(abs(i - a) + abs(j - b) for a, b in zeros) for j in range(len(grid[0]))] for i in range(len(grid))]


_r = random.Random(19)


def _zg(m, n, p):
    g = [[0 if _r.random() < p else 1 for _ in range(n)] for _ in range(m)]
    g[_r.randrange(m)][_r.randrange(n)] = 0
    return g


W994_0 = dict(
    id="994-0", title="Distance to the nearest 0", fn="nearestZeroDistances",
    params=[["grid", "int[][]"]], ret="int[][]",
    desc="`grid` is a non-empty rectangular grid of 0s and 1s that contains at least one 0. Return a grid of the same size where each cell holds the number of up/down/left/right steps to the nearest 0 (0 for the zero cells themselves).",
    hint="Multi-source BFS: put all the 0 cells in the queue at the start and expand level by level.",
    tests=[[[[0, 0, 0], [0, 1, 0], [1, 1, 1]]], [[[0, 1]]], [[[0]]], [[[1], [1], [1], [0]]], [[[0, 1, 1, 1, 1, 0]]],
           [[[1, 1, 1], [1, 0, 1], [1, 1, 1]]], [_zg(6, 7, 0.2)], [_zg(30, 30, 0.03)], [_zg(30, 30, 0.5)]],
    examples=[([[[0, 0, 0], [0, 1, 0], [1, 1, 1]]], [[0, 0, 0], [0, 1, 0], [1, 2, 1]]), ([[[0, 1]]], [[0, 1]])],
    ref=nearest_zero, brute=nearest_zero_brute,
)


# ---------------------------------------------------------------- 994-1
def bfs_levels(adj, start):
    seen = {start}
    level = [start]
    out = []
    while level:
        out.append(sorted(level))
        nxt = []
        for u in level:
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    nxt.append(v)
        level = nxt
    return out


def bfs_levels_brute(adj, start):
    n = len(adj)
    INF = 10 ** 9
    d = [INF] * n
    d[start] = 0
    for _ in range(n):
        for u in range(n):
            if d[u] < INF:
                for v in adj[u]:
                    d[v] = min(d[v], d[u] + 1)
    reach = [x for x in d if x < INF]
    return [[v for v in range(n) if d[v] == k] for k in range(max(reach) + 1)]


_r = random.Random(20)


def _rand_adj(n, m):
    adj = [[] for _ in range(n)]
    for _ in range(m):
        u, v = _r.randrange(n), _r.randrange(n)
        if u != v and v not in adj[u]:
            adj[u].append(v)
            adj[v].append(u)
    return adj


W994_1 = dict(
    id="994-1", title="BFS level by level", fn="bfsLevels",
    params=[["adj", "int[][]"], ["start", "int"]], ret="int[][]",
    desc="`adj[i]` lists the neighbours of node `i` in an undirected graph with nodes `0..n-1`. Return the nodes reachable from `start`, grouped by their distance from it: element 0 is `[start]`, element 1 holds the nodes at distance 1, and so on, each group sorted ascending.",
    hint="Process exactly the current queue size in each loop iteration; that batch is one level.",
    tests=[[[[1, 2], [0, 3], [0, 3], [1, 2]], 0], [[[], []], 1], [[[]], 0], [[[1], [0, 2], [1]], 1], [[[1], [0], [3], [2]], 2],
           [[[1, 2, 3], [0], [0], [0]], 3], [_rand_adj(12, 14), 0], [_rand_adj(200, 260), 7],
           [_rand_adj(500, 700), 123], [[[i + 1] if i == 0 else ([i - 1, i + 1] if i < 399 else [i - 1]) for i in range(400)], 0]],
    examples=[([[[1, 2], [0, 3], [0, 3], [1, 2]], 0], [[0], [1, 2], [3]]), ([[[], []], 1], [[1]])],
    ref=bfs_levels, brute=bfs_levels_brute,
)

PROBLEMS = [W215_0, W215_1, W295_0, W295_1, W621_0, W621_1, W56_0, W56_1, W435_0, W435_1, W55_0, W55_1,
            W134_0, W134_1, W200_0, W200_1, W133_0, W133_1, W994_0, W994_1]
