"""Warm-up specs batch w2: LC 3, 76, 33, 153, 875, 206, 141, 146, 23, 20."""
import random
from lib import *


def _t(*calls):
    return {"ops": [c[0] for c in calls], "args": [list(c[1:]) for c in calls]}


# ---------------- LC 3 ----------------
def longest_run(s):
    best = cur = 0
    prev = None
    for ch in s:
        cur = cur + 1 if ch == prev else 1
        prev = ch
        best = max(best, cur)
    return best


def longest_run_brute(s):
    best = 0
    for i in range(len(s)):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        best = max(best, j - i)
    return best


_r = random.Random(3)
W3_0 = dict(
    id="3-0", title="Longest run of the same character", fn="longestRunLength",
    params=[["s", "string"]], ret="int",
    desc="Given a string `s`, return the length of the longest block of identical consecutive characters. The empty string gives 0.",
    hint="Keep a running counter that grows while the character repeats and resets to 1 when it changes.",
    notes=["0 <= s.length <= 10^5"],
    tests=[["aabbbc"], [""], ["a"], ["abcdef"], ["zzzzzz"], ["aabaaab"], ["abbbbaaaaaab"],
           ["".join(_r.choice("ab") for _ in range(1200))], ["x" * 700 + "y" * 300]],
    examples=[(["aabbbc"], 3), ([""], 0)],
    ref=longest_run, brute=longest_run_brute,
)


def max_window_sum(nums, k):
    cur = sum(nums[:k])
    best = cur
    for i in range(k, len(nums)):
        cur += nums[i] - nums[i - k]
        best = max(best, cur)
    return best


def max_window_sum_brute(nums, k):
    return max(sum(nums[i:i + k]) for i in range(len(nums) - k + 1))


_r = random.Random(31)
W3_1 = dict(
    id="3-1", title="Max sum of k consecutive numbers", fn="maxWindowSum",
    params=[["nums", "int[]"], ["k", "int"]], ret="int",
    desc="Given an integer array `nums` and an integer `k` with 1 <= k <= nums.length, return the largest sum of any `k` consecutive elements. Values may be negative.",
    hint="Slide the window: add the new element and subtract the one that left, instead of re-summing.",
    notes=["1 <= k <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4"],
    tests=[[[1, 2, 3, 4, 5], 2], [[5], 1], [[-3, -1, -2], 2], [[4, -1, 2, -7, 8], 3], [[1, 1, 1, 1], 4],
           [[-5, 10, -5, 10], 1], [[_r.randint(-1000, 1000) for _ in range(1200)], 300],
           [[_r.randint(-1000, 1000) for _ in range(1000)], 1]],
    examples=[([[1, 2, 3, 4, 5], 2], 9), ([[-3, -1, -2], 2], -3)],
    ref=max_window_sum, brute=max_window_sum_brute,
)


# ---------------- LC 76 ----------------
def shortest_at_least(nums, target):
    best = len(nums) + 1
    lo = tot = 0
    for hi, v in enumerate(nums):
        tot += v
        while tot >= target:
            best = min(best, hi - lo + 1)
            tot -= nums[lo]
            lo += 1
    return 0 if best == len(nums) + 1 else best


def shortest_at_least_brute(nums, target):
    best = 0
    for i in range(len(nums)):
        s = 0
        for j in range(i, len(nums)):
            s += nums[j]
            if s >= target:
                if best == 0 or j - i + 1 < best:
                    best = j - i + 1
                break
    return best


_r = random.Random(76)
W76_0 = dict(
    id="76-0", title="Smallest subarray with sum >= target", fn="shortestSubarrayAtLeast",
    params=[["nums", "int[]"], ["target", "int"]], ret="int",
    desc="`nums` contains only positive integers. Return the length of the shortest contiguous subarray whose sum is at least `target`, or 0 if no subarray qualifies.",
    hint="Expand the right end, then shrink the left end while the sum is still enough.",
    notes=["1 <= nums.length <= 10^5", "1 <= nums[i] <= 10^4", "1 <= target <= 10^9"],
    tests=[[[2, 3, 1, 2, 4, 3], 7], [[1, 1, 1], 10], [[5], 5], [[1, 4, 4], 4], [[1, 2, 3, 4, 5], 15],
           [[1, 2, 3, 4, 5], 16], [[_r.randint(1, 50) for _ in range(1200)], 2000],
           [[_r.randint(1, 10) for _ in range(1000)], 5]],
    examples=[([[2, 3, 1, 2, 4, 3], 7], 2), ([[1, 1, 1], 10], 0)],
    ref=shortest_at_least, brute=shortest_at_least_brute,
)


def anagram_window(s, t):
    from collections import Counter
    m = len(t)
    if m > len(s):
        return False
    need = Counter(t)
    have = Counter(s[:m])
    if have == need:
        return True
    for i in range(m, len(s)):
        have[s[i]] += 1
        have[s[i - m]] -= 1
        if have[s[i - m]] == 0:
            del have[s[i - m]]
        if have == need:
            return True
    return False


def anagram_window_brute(s, t):
    m = len(t)
    return any(sorted(s[i:i + m]) == sorted(t) for i in range(len(s) - m + 1))


_r = random.Random(761)
W76_1 = dict(
    id="76-1", title="Anagram window", fn="hasAnagramWindow",
    params=[["s", "string"], ["t", "string"]], ret="bool",
    desc="Given strings `s` and non-empty `t`, return true if some contiguous substring of `s` of length `t.length` is a permutation of `t` (same letters with the same counts). Otherwise return false.",
    hint="Use a fixed-size window of length m with a letter-count map; add the new letter and remove the one that left.",
    notes=["1 <= t.length", "0 <= s.length <= 10^5", "lowercase letters"],
    tests=[["cbaebabacd", "abc"], ["abdc", "abc"], ["", "a"], ["ab", "abc"], ["abc", "cab"], ["aaaa", "aa"],
           ["abcabcabd", "bdc"], ["".join(_r.choice("abc") for _ in range(1200)), "abcabcabcabcabcabc" + "dd"],
           ["".join(_r.choice("abcd") for _ in range(1200)), "aaaaabbbbbcccccddddd"]],
    examples=[(["cbaebabacd", "abc"], True), (["abdc", "abc"], False)],
    ref=anagram_window, brute=anagram_window_brute,
)


# ---------------- LC 33 ----------------
def find_position(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1


def find_position_brute(nums, target):
    for i, v in enumerate(nums):
        if v == target:
            return i
    return -1


_r = random.Random(33)
_big = sorted(_r.sample(range(-100000, 100000), 1200))
W33_0 = dict(
    id="33-0", title="Plain binary search", fn="findPosition",
    params=[["nums", "int[]"], ["target", "int"]], ret="int",
    desc="`nums` is sorted in ascending order and has distinct values. Return the index of `target` in `nums`, or -1 if it is absent, in O(log n) time.",
    hint="Keep lo and hi; look at mid = (lo + hi) / 2 and discard the half that cannot hold the target. Watch the loop condition.",
    notes=["0 <= nums.length <= 10^4", "nums is strictly increasing"],
    tests=[[[-1, 0, 3, 5, 9, 12], 9], [[-1, 0, 3, 5, 9, 12], 2], [[], 4], [[5], 5], [[5], -5], [[1, 3], 3],
           [[1, 3], 1], [_big, _big[777]], [_big, 1000001], [_big, _big[0]]],
    examples=[([[-1, 0, 3, 5, 9, 12], 9], 4), ([[-1, 0, 3, 5, 9, 12], 2], -1)],
    ref=find_position, brute=find_position_brute,
)


def insert_position(nums, target):
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo


def insert_position_brute(nums, target):
    i = 0
    while i < len(nums) and nums[i] < target:
        i += 1
    return i


_r = random.Random(332)
_bigd = sorted(_r.randint(-500, 500) for _ in range(1200))
W33_1 = dict(
    id="33-1", title="Insert position", fn="insertPosition",
    params=[["nums", "int[]"], ["target", "int"]], ret="int",
    desc="`nums` is sorted in ascending order and may contain duplicates. Return the smallest index `i` such that inserting `target` at `i` keeps the array sorted, i.e. the index of the first element that is >= `target` (or `nums.length` if none).",
    hint="Binary search for the first index whose value is >= target.",
    notes=["0 <= nums.length <= 10^4"],
    tests=[[[1, 3, 5, 6], 5], [[1, 3, 5, 6], 2], [[1, 3, 5, 6], 7], [[1, 3, 5, 6], 0], [[], 3], [[2, 2, 2, 2], 2],
           [[2, 2, 2, 2], 3], [[1, 2, 2, 2, 3], 2], [_bigd, 0], [_bigd, 501], [_bigd, -501]],
    examples=[([[1, 3, 5, 6], 5], 2), ([[1, 3, 5, 6], 2], 1)],
    ref=insert_position, brute=insert_position_brute,
)


# ---------------- LC 153 ----------------
def rotation_count(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1
        else:
            hi = mid
    return lo


def rotation_count_brute(nums):
    return nums.index(min(nums))


def _rot(n, k, seed):
    a = sorted(random.Random(seed).sample(range(-100000, 100000), n))
    return a[n - k:] + a[:n - k] if k else a


W153_0 = dict(
    id="153-0", title="How many times was it rotated?", fn="rotationCount",
    params=[["nums", "int[]"]], ret="int",
    desc="A strictly increasing array was rotated to the right some number of times (0 up to length-1), so for example [0,1,2,4] rotated twice is [2,4,0,1]. Given the rotated `nums` (distinct values, non-empty), return the number of rotations in O(log n).",
    hint="The index of the minimum element equals the rotation count; binary search by comparing mid with the right end.",
    notes=["1 <= nums.length <= 5000", "all values distinct"],
    tests=[[[4, 5, 6, 7, 0, 1, 2]], [[0, 1, 2, 4]], [[2, 4, 0, 1]], [[7]], [[2, 1]], [[1, 2]], [[3, 4, 5, 1, 2]],
           [_rot(1200, 0, 1)], [_rot(1200, 1, 2)], [_rot(1200, 1199, 3)], [_rot(1200, 600, 4)]],
    examples=[([[4, 5, 6, 7, 0, 1, 2]], 4), ([[0, 1, 2, 4]], 0)],
    ref=rotation_count, brute=rotation_count_brute,
)


def peak_index(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < nums[mid + 1]:
            lo = mid + 1
        else:
            hi = mid
    return lo


def peak_index_brute(nums):
    return max(range(len(nums)), key=lambda i: nums[i])


def _mountain(n, p, seed):
    vals = sorted(random.Random(seed).sample(range(-100000, 100000), n))
    top = vals.pop()
    left = vals[::2][:p]
    ls = set(left)
    right = [v for v in vals if v not in ls]
    return left + [top] + sorted(right, reverse=True)


W153_1 = dict(
    id="153-1", title="Find a peak element", fn="findPeakIndex",
    params=[["nums", "int[]"]], ret="int",
    desc="`nums` is a mountain array: its values strictly increase up to one peak element and then strictly decrease (either side may be empty). Return the index of that peak in O(log n).",
    hint="Compare nums[mid] with nums[mid+1]: if it is still rising the peak is to the right, otherwise it is at mid or to the left.",
    notes=["1 <= nums.length <= 10^4", "strictly increasing then strictly decreasing"],
    tests=[[[1, 3, 5, 4, 2]], [[5]], [[1, 2]], [[2, 1]], [[1, 2, 3, 4, 5]], [[5, 4, 3, 2, 1]], [[0, 10, 5, 2]],
           [[-5, -2, -3]], [_mountain(1200, 400, 7)], [_mountain(1200, 0, 8)], [_mountain(1200, 599, 9)]],
    examples=[([[1, 3, 5, 4, 2]], 2), ([[1, 2]], 1)],
    ref=peak_index, brute=peak_index_brute,
)


# ---------------- LC 875 ----------------
def integer_sqrt(x):
    lo, hi = 0, 46341
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if mid * mid <= x:
            lo = mid
        else:
            hi = mid - 1
    return lo


def integer_sqrt_brute(x):
    r = 0
    while (r + 1) * (r + 1) <= x:
        r += 1
    return r


W875_0 = dict(
    id="875-0", title="Integer square root", fn="floorSquareRoot",
    params=[["x", "int"]], ret="int",
    desc="Given a non-negative integer `x`, return the largest integer `m` such that `m * m <= x`, without using a built-in square-root function. Beware of overflow when squaring.",
    hint="Binary search on the answer: find the largest m with m*m <= x, using 64-bit arithmetic for the product.",
    notes=["0 <= x <= 2^31 - 1"],
    tests=[[0], [1], [2], [8], [15], [16], [17], [99999], [2147395600], [2147483647], [1000000], [46340 * 46340 - 1]],
    examples=[([8], 2), ([16], 4)],
    ref=integer_sqrt, brute=integer_sqrt_brute,
)


def can_ship(weights, capacity, days):
    if max(weights) > capacity:
        return False
    used, load = 1, 0
    for w in weights:
        if load + w > capacity:
            used += 1
            load = 0
        load += w
    return used <= days


def can_ship_brute(weights, capacity, days):
    if any(w > capacity for w in weights):
        return False
    n = len(weights)
    INF = 10 ** 9
    dp = [INF] * (n + 1)
    dp[0] = 0
    for i in range(1, n + 1):
        s = 0
        for j in range(i, 0, -1):
            s += weights[j - 1]
            if s > capacity:
                break
            dp[i] = min(dp[i], dp[j - 1] + 1)
    return dp[n] <= days


_r = random.Random(875)
_bw = [_r.randint(1, 100) for _ in range(1000)]
W875_1 = dict(
    id="875-1", title="Can we ship in D days?", fn="canShipInDays",
    params=[["weights", "int[]"], ["capacity", "int"], ["days", "int"]], ret="bool",
    desc="Packages with the given `weights` must be shipped in the given order; each day the ship carries a prefix of the remaining packages whose total weight is at most `capacity`. Return true if all packages can be shipped within `days` days.",
    hint="Greedy simulation: load packages until the next one does not fit, then start a new day and count days. This feasibility check is what you binary search over.",
    notes=["1 <= weights.length <= 5 * 10^4", "1 <= weights[i] <= 500", "capacity, days >= 1"],
    tests=[[[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 15, 5], [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 10, 5],
           [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 55, 1], [[3, 2, 2, 4, 1, 4], 6, 3], [[3, 2, 2, 4, 1, 4], 5, 3],
           [[5], 4, 10], [[5], 5, 1], [[1, 1, 1, 1], 1, 3], [_bw, 500, 100], [_bw, 500, 101], [_bw, 99, 1000]],
    examples=[([[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 15, 5], True), ([[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 10, 5], False)],
    ref=can_ship, brute=can_ship_brute,
)


# ---------------- LC 206 ----------------
def reversed_values(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out[::-1]


def reversed_values_brute(head):
    out = []
    while head:
        out.insert(0, head.val)
        head = head.next
    return out


_r = random.Random(206)
W206_0 = dict(
    id="206-0", title="Print a list backwards", fn="valuesBackwards",
    params=[["head", "ListNode"]], ret="int[]",
    desc="Given the head of a singly linked list, return an array with its values from the last node to the first, without modifying the list. An empty list gives an empty array.",
    hint="Recursion, or push every value onto a stack and pop them all at the end.",
    notes=["0 <= list length <= 5000"],
    tests=[[[1, 2, 3]], [[]], [[7]], [[1, 2]], [[-1, 0, 5, 5, -9]], [[1, 1, 1, 1]],
           [[_r.randint(-1000, 1000) for _ in range(500)]]],
    examples=[([[1, 2, 3]], [3, 2, 1]), ([[]], [])],
    ref=reversed_values, brute=reversed_values_brute,
)


def middle_node(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow


def middle_node_brute(head):
    nodes = []
    while head:
        nodes.append(head)
        head = head.next
    return nodes[len(nodes) // 2] if nodes else None


W206_1 = dict(
    id="206-1", title="Middle of a linked list", fn="findMiddleNode",
    params=[["head", "ListNode"]], ret="ListNode",
    desc="Given the head of a singly linked list, return the middle node, meaning the returned list runs from the middle node to the end. If there are two middle nodes, return the second one; an empty list returns an empty list. Do it in one pass.",
    hint="Slow pointer moves 1 step, fast pointer moves 2; when fast reaches the end, slow is in the middle.",
    notes=["0 <= list length <= 5000"],
    tests=[[[1, 2, 3, 4, 5]], [[1, 2, 3, 4, 5, 6]], [[]], [[9]], [[1, 2]], [[1, 2, 3]],
           [list(range(500))], [list(range(499))]],
    examples=[([[1, 2, 3, 4, 5]], [3, 4, 5]), ([[1, 2, 3, 4, 5, 6]], [4, 5, 6])],
    ref=middle_node, brute=middle_node_brute,
)


# ---------------- LC 141 ----------------
def cycle_length(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            n = 1
            cur = slow.next
            while cur is not slow:
                cur = cur.next
                n += 1
            return n
    return 0


def cycle_length_brute(head):
    seen = {}
    i = 0
    while head:
        if id(head) in seen:
            return i - seen[id(head)]
        seen[id(head)] = i
        i += 1
        head = head.next
    return 0


W141_0 = dict(
    id="141-0", title="Length of the cycle", fn="cycleLength",
    params=[["head", "ListNodeCycle"]], ret="int",
    desc="Given the head of a singly linked list that may contain a cycle, return the number of nodes inside the cycle, or 0 if the list has no cycle. Try to use O(1) extra memory.",
    hint="After the slow and fast pointers meet, walk one pointer around until it comes back to the meeting node, counting steps.",
    notes=["0 <= list length <= 10^4"],
    tests=[[[[3, 2, 0, -4], 1]], [[[1, 2], 0]], [[[1], -1]], [[[], -1]], [[[1], 0]], [[[1, 2, 3, 4, 5], -1]],
           [[[1, 2, 3, 4, 5], 4]], [[list(range(500)), 100]], [[list(range(500)), -1]], [[list(range(500)), 499]]],
    examples=[([[[3, 2, 0, -4], 1]], 3), ([[[1, 2, 3, 4, 5], -1]], 0)],
    ref=cycle_length, brute=cycle_length_brute,
)


def nth_from_end(head, n):
    lead = head
    for _ in range(n):
        lead = lead.next
    trail = head
    while lead:
        lead = lead.next
        trail = trail.next
    return trail


def nth_from_end_brute(head, n):
    nodes = []
    while head:
        nodes.append(head)
        head = head.next
    return nodes[len(nodes) - n]


W141_1 = dict(
    id="141-1", title="Nth node from the end", fn="nthFromEnd",
    params=[["head", "ListNode"], ["n", "int"]], ret="ListNode",
    desc="Given the head of a singly linked list and an integer `n` with 1 <= n <= list length, return the n-th node from the end (1 means the last node); the returned list runs from that node to the end. Do it in a single pass.",
    hint="Start two pointers n steps apart and move them together until the front one falls off the end.",
    notes=["1 <= n <= list length <= 5000"],
    tests=[[[1, 2, 3, 4, 5], 2], [[1, 2, 3, 4, 5], 1], [[1, 2, 3, 4, 5], 5], [[7], 1], [[1, 2], 2], [[1, 2], 1],
           [list(range(500)), 250], [list(range(500)), 1]],
    examples=[([[1, 2, 3, 4, 5], 2], [4, 5]), ([[1, 2, 3, 4, 5], 5], [1, 2, 3, 4, 5])],
    ref=nth_from_end, brute=nth_from_end_brute,
)


# ---------------- LC 146 ----------------
class MinValueStack:
    def __init__(self):
        self.s = []

    def push(self, x):
        self.s.append((x, x if not self.s else min(x, self.s[-1][1])))

    def pop(self):
        self.s.pop()

    def getMin(self):
        return self.s[-1][1]


class MinValueStackBrute:
    def __init__(self):
        self.a = []

    def push(self, x):
        self.a.append(x)

    def pop(self):
        self.a.pop()

    def getMin(self):
        return min(self.a)


_r = random.Random(146)
_ops = [("MinValueStack",)]
_size = 0
for _ in range(400):
    if _size and _r.random() < 0.35:
        _ops.append(("pop",))
        _size -= 1
    elif _size and _r.random() < 0.3:
        _ops.append(("getMin",))
    else:
        _ops.append(("push", _r.randint(-1000, 1000)))
        _size += 1
if _size:
    _ops.append(("getMin",))

W146_0 = dict(
    id="146-0", title="Stack with getMin()", fn="MinValueStack", kind="design",
    ctor=[],
    methods=[["push", [["x", "int"]], "void"], ["pop", [], "void"], ["getMin", [], "int"]],
    desc="Design a stack of integers that supports `push(x)`, `pop()` and `getMin()`, all in O(1) time. `getMin` returns the smallest value currently in the stack; `pop` and `getMin` are only called on a non-empty stack.",
    hint="Store a second value with every element: the minimum of the stack up to and including it (or keep a second stack of running minimums).",
    tests=[
        _t(("MinValueStack",), ("push", 5), ("push", 3), ("getMin",), ("push", 7), ("getMin",), ("pop",), ("getMin",), ("pop",), ("getMin",)),
        _t(("MinValueStack",), ("push", 1), ("getMin",)),
        _t(("MinValueStack",), ("push", 2), ("push", 2), ("getMin",), ("pop",), ("getMin",)),
        _t(("MinValueStack",), ("push", -1), ("push", -5), ("push", 0), ("getMin",), ("pop",), ("pop",), ("getMin",)),
        _t(("MinValueStack",), ("push", 9), ("push", 8), ("push", 7), ("push", 6), ("getMin",), ("pop",), ("getMin",), ("pop",), ("getMin",)),
        _t(("MinValueStack",), ("push", 3), ("pop",), ("push", 4), ("getMin",)),
        _t(*_ops),
    ],
    examples=[(_t(("MinValueStack",), ("push", 5), ("push", 3), ("getMin",), ("push", 7), ("getMin",), ("pop",), ("getMin",), ("pop",), ("getMin",)),
               [None, None, None, 3, None, 3, None, 3, None, 5])],
    ref=MinValueStack,
)


class BrowserHistory:
    def __init__(self, homepage):
        self.back_s = [homepage]
        self.fwd_s = []

    def visit(self, url):
        self.back_s.append(url)
        self.fwd_s = []

    def back(self, steps):
        while steps > 0 and len(self.back_s) > 1:
            self.fwd_s.append(self.back_s.pop())
            steps -= 1
        return self.back_s[-1]

    def forward(self, steps):
        while steps > 0 and self.fwd_s:
            self.back_s.append(self.fwd_s.pop())
            steps -= 1
        return self.back_s[-1]


class BrowserHistoryBrute:
    def __init__(self, homepage):
        self.h = [homepage]
        self.i = 0

    def visit(self, url):
        self.h = self.h[:self.i + 1] + [url]
        self.i += 1

    def back(self, steps):
        self.i = max(0, self.i - steps)
        return self.h[self.i]

    def forward(self, steps):
        self.i = min(len(self.h) - 1, self.i + steps)
        return self.h[self.i]


_r = random.Random(1462)
_ops2 = [("BrowserHistory", "home")]
for _i in range(400):
    _c = _r.random()
    if _c < 0.4:
        _ops2.append(("visit", "site%d" % _i))
    elif _c < 0.7:
        _ops2.append(("back", _r.randint(1, 6)))
    else:
        _ops2.append(("forward", _r.randint(1, 6)))

W146_1 = dict(
    id="146-1", title="Browser history", fn="BrowserHistory", kind="design",
    ctor=[["homepage", "string"]],
    methods=[["visit", [["url", "string"]], "void"], ["back", [["steps", "int"]], "string"], ["forward", [["steps", "int"]], "string"]],
    desc="Design a browser history that starts on `homepage`. `visit(url)` opens `url` from the current page and discards all forward history; `back(steps)` and `forward(steps)` move at most that many pages in that direction (stopping at the oldest/newest page) and return the URL of the page you end on.",
    hint="Two stacks (back and forward), or an array with a current index where visit truncates everything after the index.",
    tests=[
        _t(("BrowserHistory", "a"), ("visit", "b"), ("visit", "c"), ("back", 1), ("back", 5), ("forward", 1), ("visit", "d"), ("forward", 2)),
        _t(("BrowserHistory", "home"), ("back", 3), ("forward", 3)),
        _t(("BrowserHistory", "x"), ("visit", "y"), ("back", 1), ("forward", 1), ("forward", 1)),
        _t(("BrowserHistory", "a"), ("visit", "b"), ("visit", "c"), ("visit", "d"), ("back", 2), ("visit", "e"), ("forward", 1), ("back", 1), ("back", 1)),
        _t(("BrowserHistory", "p"), ("visit", "q"), ("back", 1), ("visit", "r"), ("back", 1), ("forward", 1)),
        _t(("BrowserHistory", "a"), ("back", 0), ("visit", "b"), ("forward", 0), ("back", 0)),
        _t(*_ops2),
    ],
    examples=[(_t(("BrowserHistory", "a"), ("visit", "b"), ("visit", "c"), ("back", 1), ("back", 5), ("forward", 1), ("visit", "d"), ("forward", 2)),
               [None, None, None, "b", "a", "b", None, "d"])],
    ref=BrowserHistory,
)
# brute-force classes: the build calls them via the constructor op name, so give them the same names
MinValueStackBrute.__name__ = "MinValueStack"
BrowserHistoryBrute.__name__ = "BrowserHistory"
W146_0["brute"] = MinValueStackBrute
W146_1["brute"] = BrowserHistoryBrute


# ---------------- LC 23 ----------------
def merge_two_sorted(l1, l2):
    dummy = tail = ListNode(0)
    while l1 and l2:
        if l2.val < l1.val:
            tail.next, l2 = l2, l2.next
        else:
            tail.next, l1 = l1, l1.next
        tail = tail.next
    tail.next = l1 or l2
    return dummy.next


def merge_two_sorted_brute(l1, l2):
    vals = []
    for h in (l1, l2):
        while h:
            vals.append(h.val)
            h = h.next
    head = None
    for v in sorted(vals, reverse=True):
        head = ListNode(v, head)
    return head


_r = random.Random(23)
W23_0 = dict(
    id="23-0", title="Merge two sorted lists", fn="mergeTwoSorted",
    params=[["list1", "ListNode"], ["list2", "ListNode"]], ret="ListNode",
    desc="Given the heads of two singly linked lists, each sorted in non-decreasing order, merge them into one sorted list and return its head. Either list may be empty.",
    hint="Use a dummy head and keep comparing the two front nodes, appending the smaller one.",
    notes=["0 <= each list length <= 500"],
    tests=[[[1, 2, 4], [1, 3, 4]], [[], []], [[], [0]], [[5], []], [[1, 2, 3], [4, 5, 6]], [[4, 5, 6], [1, 2, 3]],
           [[2, 2, 2], [2, 2]], [[-5, -1, 3], [-4, 0]],
           [sorted(_r.randint(-1000, 1000) for _ in range(400)), sorted(_r.randint(-1000, 1000) for _ in range(500))]],
    examples=[([[1, 2, 4], [1, 3, 4]], [1, 1, 2, 3, 4, 4]), ([[], [0]], [0])],
    ref=merge_two_sorted, brute=merge_two_sorted_brute,
)


def take_smallest_n(lists, n):
    import heapq
    heap = [(l[0], i, 0) for i, l in enumerate(lists) if l]
    heapq.heapify(heap)
    out = []
    while heap and len(out) < n:
        v, i, j = heapq.heappop(heap)
        out.append(v)
        if j + 1 < len(lists[i]):
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))
    return out


def take_smallest_n_brute(lists, n):
    return sorted(v for l in lists for v in l)[:n]


_r = random.Random(232)
_ls = [sorted(_r.randint(-1000, 1000) for _ in range(_r.randint(0, 60))) for _ in range(20)]
W23_1 = dict(
    id="23-1", title="Smallest of k fronts", fn="takeSmallestN",
    params=[["lists", "int[][]"], ["n", "int"]], ret="int[]",
    desc="`lists` holds k arrays, each sorted in non-decreasing order (some may be empty). Return the `n` smallest values over all arrays in ascending order (or all of them if there are fewer than `n`), by repeatedly picking the smallest current front in O(log k).",
    hint="A min-heap holding the current front element of each list gives the smallest in O(log k); after popping, push the next element of that list.",
    notes=["0 <= k <= 100", "0 <= n", "total number of values <= 10^4"],
    tests=[[[[1, 4, 5], [1, 3, 4], [2, 6]], 4], [[[1, 4, 5], [1, 3, 4], [2, 6]], 100], [[], 3], [[[], []], 2],
           [[[5]], 1], [[[1, 2, 3]], 0], [[[2, 2], [2], [2, 2]], 4], [[[-3, 0], [-5, -4, 9]], 3],
           [_ls, 150], [_ls, 5000]],
    examples=[([[[1, 4, 5], [1, 3, 4], [2, 6]], 4], [1, 1, 2, 3]), ([[[5]], 1], [5])],
    ref=take_smallest_n, brute=take_smallest_n_brute,
)


# ---------------- LC 20 ----------------
def remove_outer(s):
    depth = 0
    out = []
    for ch in s:
        if ch == "(":
            if depth > 0:
                out.append(ch)
            depth += 1
        else:
            depth -= 1
            if depth > 0:
                out.append(ch)
    return "".join(out)


def remove_outer_brute(s):
    parts, start, bal = [], 0, 0
    for i, ch in enumerate(s):
        bal += 1 if ch == "(" else -1
        if bal == 0:
            parts.append(s[start + 1:i])
            start = i + 1
    return "".join(parts)


def _balanced(n, seed):
    r = random.Random(seed)
    out, open_ = [], 0
    for i in range(2 * n):
        remaining = 2 * n - i
        if open_ == 0 or (open_ < remaining and r.random() < 0.5):
            out.append("(")
            open_ += 1
        else:
            out.append(")")
            open_ -= 1
    return "".join(out)


W20_0 = dict(
    id="20-0", title="Remove the outer parentheses", fn="removeOuterParens",
    params=[["s", "string"]], ret="string",
    desc="`s` is a valid parentheses string made only of '(' and ')'. Split it into primitive parts (smallest non-empty balanced pieces), remove the outermost pair of each part and return the concatenation, e.g. \"(()())(())\" becomes \"()()()\". The result may be empty.",
    hint="Track the depth; skip a bracket when the depth goes 0 to 1 (opening) or 1 to 0 (closing), keep all others.",
    notes=["0 <= s.length <= 10^5", "s is a valid parentheses string"],
    tests=[["(()())(())"], ["()"], [""], ["()()()"], ["((()))"], ["(()())(())(()(()))"], ["(())(())"],
           [_balanced(300, 1)], [_balanced(500, 2)], ["(" * 400 + ")" * 400]],
    examples=[(["(()())(())"], "()()()"), (["()()"], "")],
    ref=remove_outer, brute=remove_outer_brute,
)


def min_add_balance(s):
    open_ = add = 0
    for ch in s:
        if ch == "(":
            open_ += 1
        elif open_:
            open_ -= 1
        else:
            add += 1
    return add + open_


def min_add_balance_brute(s):
    prev = None
    while prev != s:
        prev = s
        s = s.replace("()", "")
    return len(s)


_r = random.Random(20)
W20_1 = dict(
    id="20-1", title="Minimum insertions to balance", fn="minInsertionsToBalance",
    params=[["s", "string"]], ret="int",
    desc="Given a string `s` of only '(' and ')', return the minimum number of parentheses you must insert (anywhere) so that the string becomes balanced. A string is balanced when every '(' is matched by a later ')' and vice versa.",
    hint="Keep a counter of currently open brackets; a ')' with no open bracket means one insertion, and leftover open brackets at the end each need one more.",
    notes=["0 <= s.length <= 10^5"],
    tests=[["())"], ["((("], ["()))(("], [""], ["()"], [")("], ["(()"], [")))((("],
           ["".join(_r.choice("()") for _ in range(1200))], [_balanced(400, 5)], ["(" * 500 + ")" * 300]],
    examples=[(["())"], 1), (["()))(("], 4)],
    ref=min_add_balance, brute=min_add_balance_brute,
)

PROBLEMS = [W3_0, W3_1, W76_0, W76_1, W33_0, W33_1, W153_0, W153_1, W875_0, W875_1,
            W206_0, W206_1, W141_0, W141_1, W146_0, W146_1, W23_0, W23_1, W20_0, W20_1]
