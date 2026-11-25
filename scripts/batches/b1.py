"""Batch b1: arrays / hashing / two pointers / sliding window / binary search (15 problems)."""
import random
from lib import *   # noqa


# ---------------------------------------------------------------- test-side helpers (not part of refs)
def _pairs(nums, t):
    c = {}
    n = 0
    for x in nums:
        n += c.get(t - x, 0)
        c[x] = c.get(x, 0) + 1
    return n


def _rotated(seed, n, lo=-10**6, hi=10**6):
    rng = random.Random(seed)
    a = sorted(rng.sample(range(lo, hi), n))
    r = rng.randrange(n)
    return a[r:] + a[:r]


def _min_windows(s, t):
    """number of minimum-length windows of s containing t (0 if none)."""
    from collections import Counter
    need = Counter(t)
    best, cnt, have, miss = None, 0, Counter(), len(need)
    # for each right end, shortest valid left via two pointers
    l = 0
    lens = []
    for r, ch in enumerate(s):
        have[ch] += 1
        if ch in need and have[ch] == need[ch]:
            miss -= 1
        while miss == 0:
            lens.append(r - l + 1)
            c2 = s[l]
            have[c2] -= 1
            if c2 in need and have[c2] < need[c2]:
                miss += 1
            l += 1
    if not lens:
        return 0
    m = min(lens)
    return lens.count(m)


# ================================================================ 1 Two Sum
def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []


def two_sum_brute(nums, target):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []


_big_ts = list(range(0, 4000, 2)) + [4001, 4003]
for _seed in range(11, 400):
    _rng = random.Random(_seed)
    _big_ts2 = _rng.sample(range(-10**6, 10**6), 2000)
    _ts2_target = _big_ts2[17] + _big_ts2[1733]
    if _pairs(_big_ts2, _ts2_target) == 1:
        break
_ts_tests = [
    [[2, 7, 11, 15], 9],
    [[3, 2, 4], 6],
    [[3, 3], 6],
    [[-1, -2, -3, -4, -5], -8],
    [[0, 4, 3, 0], 0],
    [[1, 5, 9, 14, 20], 34],
    [[-3, 4, 3, 90], 0],
    [[5, 75, 25], 100],
    [_big_ts, 4001 + 4003],
    [_big_ts2, _ts2_target],
]
for _a, _t in _ts_tests:
    pass
for _t in _ts_tests:
    assert _pairs(_t[0], _t[1]) == 1, _t[1]

P1 = dict(
    lc=1, title="Two Sum", fn="twoSum",
    params=[["nums", "int[]"], ["target", "int"]], ret="int[]", cmp="unordered",
    desc="Given an array of integers `nums` and an integer `target`, find the two different positions whose "
         "values add up to `target` and return those two indices. It is guaranteed that exactly one such pair "
         "exists, and the same element cannot be used twice. The indices may be returned in any order.",
    notes=["2 <= nums.length <= 10^4", "-10^9 <= nums[i], target <= 10^9", "exactly one valid pair exists"],
    tests=_ts_tests,
    examples=[([[2, 7, 11, 15], 9], [0, 1]), ([[3, 2, 4], 6], [1, 2]), ([[3, 3], 6], [0, 1])],
    ref=two_sum, brute=two_sum_brute,
)


# ================================================================ 217 Contains Duplicate
def contains_duplicate(nums):
    return len(set(nums)) != len(nums)


def contains_duplicate_brute(nums):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False


_rng = random.Random(21)
_cd_big_a = _rng.sample(range(-10**9, 10**9), 2500)
_cd_big_b = _cd_big_a + [_cd_big_a[1234]]

P2 = dict(
    lc=217, title="Contains Duplicate", fn="containsDuplicate",
    params=[["nums", "int[]"]], ret="bool",
    desc="Given an integer array `nums`, return `true` if some value occurs at least twice in the array, and "
         "`false` if every element is distinct.",
    notes=["1 <= nums.length <= 10^5", "-10^9 <= nums[i] <= 10^9"],
    tests=[
        [[1, 2, 3, 1]], [[1, 2, 3, 4]], [[1, 1, 1, 3, 3, 4, 3, 2, 4, 2]], [[7]], [[5, 5]], [[-1, 0, -1]],
        [[1000000000, -1000000000, 0, 1000000000]], [[0, 4, 5, 0, 3, 6]],
        [_cd_big_a], [_cd_big_b],
    ],
    examples=[([[1, 2, 3, 1]], True), ([[1, 2, 3, 4]], False)],
    ref=contains_duplicate, brute=contains_duplicate_brute,
)


# ================================================================ 49 Group Anagrams
def group_anagrams(strs):
    groups = {}
    for s in strs:
        groups.setdefault("".join(sorted(s)), []).append(s)
    return list(groups.values())


def group_anagrams_brute(strs):
    from collections import Counter
    out = []
    for s in strs:
        for g in out:
            if Counter(g[0]) == Counter(s):
                g.append(s)
                break
        else:
            out.append([s])
    return out


_rng = random.Random(31)
_ga_big = ["".join(_rng.choice("abc") for _ in range(_rng.randint(0, 6))) for _ in range(1500)]

P3 = dict(
    lc=49, title="Group Anagrams", fn="groupAnagrams",
    params=[["strs", "string[]"]], ret="string[][]", cmp="unordered2",
    desc="Given an array of strings `strs`, group together the strings that are anagrams of each other (they use "
         "exactly the same letters with the same counts). Return the groups as a list of lists; the order of the "
         "groups and the order of the words inside a group do not matter.",
    notes=["1 <= strs.length <= 10^4", "0 <= strs[i].length <= 100", "strs[i] consists of lowercase English letters",
           "an empty string is a valid word"],
    tests=[
        [["eat", "tea", "tan", "ate", "nat", "bat"]],
        [[""]],
        [["a"]],
        [["", ""]],
        [["abc", "bca", "cab", "abc"]],
        [["ab", "ba", "abc", "a", "b", "cba", ""]],
        [["aab", "aba", "baa", "abb", "bab", "bba"]],
        [["listen", "silent", "enlist", "google", "gogole", "cat", "act", "tac"]],
        [_ga_big],
    ],
    examples=[([["eat", "tea", "tan", "ate", "nat", "bat"]], [["bat"], ["nat", "tan"], ["ate", "eat", "tea"]]),
              ([[""]], [[""]]), ([["a"]], [["a"]])],
    ref=group_anagrams, brute=group_anagrams_brute,
)


# ================================================================ 347 Top K Frequent Elements
def top_k_frequent(nums, k):
    from collections import Counter
    cnt = Counter(nums)
    buckets = [[] for _ in range(len(nums) + 1)]
    for v, c in cnt.items():
        buckets[c].append(v)
    out = []
    for c in range(len(nums), 0, -1):
        for v in buckets[c]:
            out.append(v)
            if len(out) == k:
                return out
    return out


def top_k_frequent_brute(nums, k):
    vals = sorted(set(nums), key=lambda v: -nums.count(v))
    return vals[:k]


def _mk_topk(seed, nvals, k):
    rng = random.Random(seed)
    vals = rng.sample(range(-10**5, 10**5), nvals)
    counts = rng.sample(range(1, nvals + 1), nvals)   # distinct counts
    arr = []
    for v, c in zip(vals, counts):
        arr += [v] * c
    rng.shuffle(arr)
    return [arr, k]


def _topk_unique(nums, k):
    from collections import Counter
    cs = sorted(Counter(nums).values(), reverse=True)
    return k >= len(cs) or cs[k - 1] > cs[k]


_topk_tests = [
    [[1, 1, 1, 2, 2, 3], 2],
    [[1], 1],
    [[4, 1, -1, 2, -1, 2, 3], 2],
    [[5, 5, 5, 5, 3, 3, 3, 1, 1, 0], 3],
    [[-1, -1, -1, -2, -2, -3], 1],
    [[1, 2, 3], 3],
    [[7, 7, 8, 8, 8, 9], 1],
    _mk_topk(5, 60, 7),
    _mk_topk(6, 70, 25),
]
for _t in _topk_tests:
    assert _topk_unique(*_t)

P4 = dict(
    lc=347, title="Top K Frequent Elements", fn="topKFrequent",
    params=[["nums", "int[]"], ["k", "int"]], ret="int[]", cmp="unordered",
    desc="Given an integer array `nums` and an integer `k`, return the `k` values that appear most often in "
         "`nums`. The answer is guaranteed to be unique as a set of values, and may be returned in any order. "
         "Aim for better than O(n log n) time.",
    notes=["1 <= nums.length <= 10^5", "1 <= k <= number of distinct values in nums",
           "the set of k most frequent values is unique"],
    tests=_topk_tests,
    examples=[([[1, 1, 1, 2, 2, 3], 2], [1, 2]), ([[1], 1], [1])],
    ref=top_k_frequent, brute=top_k_frequent_brute,
)


# ================================================================ 238 Product of Array Except Self
def product_except_self(nums):
    n = len(nums)
    out = [1] * n
    p = 1
    for i in range(n):
        out[i] = p
        p *= nums[i]
    p = 1
    for i in range(n - 1, -1, -1):
        out[i] *= p
        p *= nums[i]
    return out


def product_except_self_brute(nums):
    out = []
    for i in range(len(nums)):
        p = 1
        for j in range(len(nums)):
            if j != i:
                p *= nums[j]
        out.append(p)
    return out


_rng = random.Random(41)
_pes_big = [_rng.choice([1, 1, 1, -1]) for _ in range(1500)]
for _i in _rng.sample(range(1500), 20):
    _pes_big[_i] = 2

P5 = dict(
    lc=238, title="Product of Array Except Self", fn="productExceptSelf",
    params=[["nums", "int[]"]], ret="int[]",
    desc="Given an integer array `nums`, return an array `answer` where `answer[i]` is the product of all "
         "elements of `nums` except `nums[i]`. Solve it in O(n) time without using division. Every product "
         "fits in a 32-bit signed integer.",
    notes=["2 <= nums.length <= 10^5", "-30 <= nums[i] <= 30", "every prefix/suffix product fits in a 32-bit integer"],
    tests=[
        [[1, 2, 3, 4]],
        [[-1, 1, 0, -3, 3]],
        [[0, 0]],
        [[0, 4, 5]],
        [[2, 3]],
        [[-2, -3, -4]],
        [[1, 1, 1, 1, 1]],
        [[5, 0, 2, 0]],
        [[-1, -1, -1, -1]],
        [_pes_big],
    ],
    examples=[([[1, 2, 3, 4]], [24, 12, 8, 6]), ([[-1, 1, 0, -3, 3]], [0, 0, 9, 0, 0])],
    ref=product_except_self, brute=product_except_self_brute,
)


# ================================================================ 560 Subarray Sum Equals K
def subarray_sum(nums, k):
    cnt = {0: 1}
    s = 0
    res = 0
    for x in nums:
        s += x
        res += cnt.get(s - k, 0)
        cnt[s] = cnt.get(s, 0) + 1
    return res


def subarray_sum_brute(nums, k):
    n = len(nums)
    res = 0
    for i in range(n):
        for j in range(i, n):
            if sum(nums[i:j + 1]) == k:
                res += 1
    return res


_rng = random.Random(51)
_ss_big = [_rng.randint(-5, 5) for _ in range(2000)]

P6 = dict(
    lc=560, title="Subarray Sum Equals K", fn="subarraySum",
    params=[["nums", "int[]"], ["k", "int"]], ret="int",
    desc="Given an integer array `nums` (which may contain negative numbers and zeros) and an integer `k`, "
         "count the contiguous, non-empty subarrays whose elements add up to exactly `k`.",
    notes=["1 <= nums.length <= 2 * 10^4", "-1000 <= nums[i] <= 1000", "-10^7 <= k <= 10^7"],
    tests=[
        [[1, 1, 1], 2],
        [[1, 2, 3], 3],
        [[1], 0],
        [[1], 1],
        [[0, 0, 0, 0], 0],
        [[-1, -1, 1], 0],
        [[3, 4, 7, 2, -3, 1, 4, 2], 7],
        [[1, -1, 0], 0],
        [[-5, 5, -5, 5], 0],
        [_ss_big, 7],
        [_ss_big, 0],
    ],
    examples=[([[1, 1, 1], 2], 2), ([[1, 2, 3], 3], 2)],
    ref=subarray_sum, brute=subarray_sum_brute,
)


# ================================================================ 128 Longest Consecutive Sequence
def longest_consecutive(nums):
    s = set(nums)
    best = 0
    for x in s:
        if x - 1 not in s:
            y = x
            while y + 1 in s:
                y += 1
            best = max(best, y - x + 1)
    return best


def longest_consecutive_brute(nums):
    a = sorted(set(nums))
    if not a:
        return 0
    best = cur = 1
    for i in range(1, len(a)):
        cur = cur + 1 if a[i] == a[i - 1] + 1 else 1
        best = max(best, cur)
    return best


_rng = random.Random(61)
_lc_big = list(range(5000, 6200)) + _rng.sample(range(-10**9, -10**8), 1000) + [7000, 7001, 7002] * 3
_rng.shuffle(_lc_big)

P7 = dict(
    lc=128, title="Longest Consecutive Sequence", fn="longestConsecutive",
    params=[["nums", "int[]"]], ret="int",
    desc="Given an unsorted array of integers `nums`, return the length of the longest run of consecutive "
         "integer values (such as 4, 5, 6, 7) that can be formed from its elements; the elements do not need to "
         "be adjacent in the array. Your algorithm should run in O(n) time.",
    notes=["0 <= nums.length <= 10^5", "-10^9 <= nums[i] <= 10^9"],
    tests=[
        [[100, 4, 200, 1, 3, 2]],
        [[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]],
        [[]],
        [[5]],
        [[1, 1, 1, 1]],
        [[-1, -2, -3, 0, 1]],
        [[9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6]],
        [[1000000000, 999999999, -1000000000, -999999999, -999999998]],
        [_lc_big],
    ],
    examples=[([[100, 4, 200, 1, 3, 2]], 4), ([[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]], 9)],
    ref=longest_consecutive, brute=longest_consecutive_brute,
)


# ================================================================ 15 3Sum
def three_sum(nums):
    a = sorted(nums)
    n = len(a)
    res = []
    for i in range(n - 2):
        if a[i] > 0:
            break
        if i > 0 and a[i] == a[i - 1]:
            continue
        l, r = i + 1, n - 1
        while l < r:
            s = a[i] + a[l] + a[r]
            if s < 0:
                l += 1
            elif s > 0:
                r -= 1
            else:
                res.append([a[i], a[l], a[r]])
                l += 1
                r -= 1
                while l < r and a[l] == a[l - 1]:
                    l += 1
                while l < r and a[r] == a[r + 1]:
                    r -= 1
    return res


def three_sum_brute(nums):
    n = len(nums)
    found = set()
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if nums[i] + nums[j] + nums[k] == 0:
                    found.add(tuple(sorted((nums[i], nums[j], nums[k]))))
    return [list(t) for t in sorted(found)]


_rng = random.Random(71)
_3s_big = [_rng.randint(-2000, 2000) for _ in range(250)]

P8 = dict(
    lc=15, title="3Sum", fn="threeSum",
    params=[["nums", "int[]"]], ret="int[][]", cmp="unordered2",
    desc="Given an integer array `nums`, return all distinct triplets of values `[a, b, c]` taken from three "
         "different positions of the array such that `a + b + c = 0`. The result must not contain duplicate "
         "triplets (two triplets are the same if they hold the same multiset of values); the order of triplets "
         "and of values inside a triplet is irrelevant.",
    notes=["3 <= nums.length <= 3000", "-10^5 <= nums[i] <= 10^5"],
    tests=[
        [[-1, 0, 1, 2, -1, -4]],
        [[0, 1, 1]],
        [[0, 0, 0]],
        [[0, 0, 0, 0, 0]],
        [[-2, 0, 1, 1, 2]],
        [[1, 2, 3]],
        [[-4, -2, -2, -2, 0, 1, 2, 2, 2, 3, 3, 4, 4, 6, 6]],
        [[-1, -1, -1, 2, 2, 2]],
        [[3, -1, -7, 5, 2, -2, 4, -3, 1, 0, -5, 6]],
        [_3s_big],
    ],
    examples=[([[-1, 0, 1, 2, -1, -4]], [[-1, -1, 2], [-1, 0, 1]]), ([[0, 1, 1]], []), ([[0, 0, 0]], [[0, 0, 0]])],
    ref=three_sum, brute=three_sum_brute,
)


# ================================================================ 11 Container With Most Water
def max_area(height):
    l, r = 0, len(height) - 1
    best = 0
    while l < r:
        best = max(best, min(height[l], height[r]) * (r - l))
        if height[l] < height[r]:
            l += 1
        else:
            r -= 1
    return best


def max_area_brute(height):
    n = len(height)
    best = 0
    for i in range(n):
        for j in range(i + 1, n):
            best = max(best, min(height[i], height[j]) * (j - i))
    return best


_rng = random.Random(81)
_ma_big = [_rng.randint(0, 10000) for _ in range(3000)]

P9 = dict(
    lc=11, title="Container With Most Water", fn="maxArea",
    params=[["height", "int[]"]], ret="int",
    desc="You are given an array `height` where `height[i]` is the height of a vertical line drawn at "
         "position `i`. Choose two lines that, together with the x-axis, form a container, and return the "
         "largest amount of water such a container can hold. The water level is limited by the shorter of the "
         "two lines and the width is the distance between them; the container cannot be tilted.",
    notes=["2 <= height.length <= 10^5", "0 <= height[i] <= 10^4"],
    tests=[
        [[1, 8, 6, 2, 5, 4, 8, 3, 7]],
        [[1, 1]],
        [[0, 0]],
        [[5, 5, 5, 5, 5]],
        [[1, 2, 3, 4, 5]],
        [[5, 4, 3, 2, 1]],
        [[2, 3, 4, 5, 18, 17, 6]],
        [[10000, 0, 0, 0, 10000]],
        [_ma_big],
    ],
    examples=[([[1, 8, 6, 2, 5, 4, 8, 3, 7]], 49), ([[1, 1]], 1)],
    ref=max_area, brute=max_area_brute,
)


# ================================================================ 42 Trapping Rain Water
def trap(height):
    l, r = 0, len(height) - 1
    lm = rm = 0
    water = 0
    while l < r:
        if height[l] < height[r]:
            lm = max(lm, height[l])
            water += lm - height[l]
            l += 1
        else:
            rm = max(rm, height[r])
            water += rm - height[r]
            r -= 1
    return water


def trap_brute(height):
    n = len(height)
    total = 0
    for i in range(n):
        left = max(height[:i + 1])
        right = max(height[i:])
        total += min(left, right) - height[i]
    return total


_rng = random.Random(91)
_tr_big = [_rng.randint(0, 1000) for _ in range(3000)]

P10 = dict(
    lc=42, title="Trapping Rain Water", fn="trap",
    params=[["height", "int[]"]], ret="int",
    desc="Given an array `height` of non-negative integers describing an elevation map where every bar has "
         "width 1, compute how many units of rain water are held between the bars after it rains. A cell holds "
         "water up to the lower of the tallest bars on its left and on its right.",
    notes=["1 <= height.length <= 2 * 10^4", "0 <= height[i] <= 10^5"],
    tests=[
        [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]],
        [[4, 2, 0, 3, 2, 5]],
        [[1]],
        [[3, 3]],
        [[0, 0, 0]],
        [[1, 2, 3, 4]],
        [[4, 3, 2, 1]],
        [[5, 0, 0, 0, 5]],
        [[2, 0, 2]],
        [[3, 0, 1, 3, 0, 5]],
        [_tr_big],
    ],
    examples=[([[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], 6), ([[4, 2, 0, 3, 2, 5]], 9)],
    ref=trap, brute=trap_brute,
)


# ================================================================ 3 Longest Substring Without Repeating Characters
def length_of_longest_substring(s):
    last = {}
    start = 0
    best = 0
    for i, ch in enumerate(s):
        if ch in last and last[ch] >= start:
            start = last[ch] + 1
        last[ch] = i
        best = max(best, i - start + 1)
    return best


def length_of_longest_substring_brute(s):
    n = len(s)
    best = 0
    for i in range(n):
        seen = set()
        for j in range(i, n):
            if s[j] in seen:
                break
            seen.add(s[j])
            best = max(best, j - i + 1)
    return best


_rng = random.Random(101)
_ls_big = "".join(_rng.choice("abcdefghijklmnopqrstuvwxyz0123456789") for _ in range(3000))
_ls_big2 = "ab" * 1500

P11 = dict(
    lc=3, title="Longest Substring Without Repeating Characters", fn="lengthOfLongestSubstring",
    params=[["s", "string"]], ret="int",
    desc="Given a string `s`, find the length of the longest contiguous substring in which no character "
         "appears more than once. An empty string gives 0.",
    notes=["0 <= s.length <= 5 * 10^4", "s contains letters, digits and symbols (no whitespace in the tests)"],
    tests=[
        ["abcabcbb"], ["bbbbb"], ["pwwkew"], [""], ["a"], ["au"], ["dvdf"], ["abba"], ["tmmzuxt"],
        ["abcdefghijklmnopqrstuvwxyz"], ["a1b2!c3@a1"],
        [_ls_big], [_ls_big2],
    ],
    examples=[(["abcabcbb"], 3), (["bbbbb"], 1), (["pwwkew"], 3)],
    ref=length_of_longest_substring, brute=length_of_longest_substring_brute,
)


# ================================================================ 76 Minimum Window Substring
def min_window(s, t):
    from collections import Counter
    if not t or len(t) > len(s):
        return ""
    need = Counter(t)
    missing = len(t)
    best_l, best_len = 0, len(s) + 1
    l = 0
    for r, ch in enumerate(s):
        if need[ch] > 0:
            missing -= 1
        need[ch] -= 1
        if missing == 0:
            while need[s[l]] < 0:
                need[s[l]] += 1
                l += 1
            if r - l + 1 < best_len:
                best_l, best_len = l, r - l + 1
            need[s[l]] += 1
            missing += 1
            l += 1
    return "" if best_len > len(s) else s[best_l:best_l + best_len]


def min_window_brute(s, t):
    from collections import Counter
    need = Counter(t)
    n = len(s)
    for length in range(len(t), n + 1):
        for i in range(n - length + 1):
            w = Counter(s[i:i + length])
            if all(w[c] >= need[c] for c in need):
                return s[i:i + length]
    return ""


_rng = random.Random(111)


def _mw_big(seed):
    rng = random.Random(seed)
    s = "".join(rng.choice("abcdefghijklm") for _ in range(2000))
    p = rng.randrange(2000)
    s = s[:p] + "z" + s[p + 1:]
    t = "zabc" + "dd"
    return s, t


for _seed in range(1, 200):
    _s, _t = _mw_big(_seed)
    if _min_windows(_s, _t) == 1:
        break
else:
    raise AssertionError("no unique big window")

_mw_tests = [
    ["ADOBECODEBANC", "ABC"],
    ["a", "a"],
    ["a", "aa"],
    ["ABC", "ABC"],
    ["aa", "aa"],
    ["abc", "d"],
    ["bba", "ab"],
    ["abcdbdde", "bde"],
    ["xxaxxbxxcxxabcxx", "abc"],
    ["aaflslflsldkalskaaa", "aaa"],
    ["cabwefgewcwaefgcf", "cae"],
    [_s, _t],
]
for _a, _b in _mw_tests:
    assert _min_windows(_a, _b) <= 1, (_a, _b)

P12 = dict(
    lc=76, title="Minimum Window Substring", fn="minWindow",
    params=[["s", "string"], ["t", "string"]], ret="string",
    desc="Given two strings `s` and `t`, return the shortest substring of `s` that contains every character of "
         "`t`, counting duplicates (if `t` has two `a` characters, the window needs at least two `a` characters). "
         "If no such substring exists, return the empty string. The tests are built so the shortest window is unique.",
    notes=["1 <= s.length, t.length <= 10^5", "s and t consist of English letters", "the minimum window is unique"],
    tests=_mw_tests,
    examples=[(["ADOBECODEBANC", "ABC"], "BANC"), (["a", "a"], "a"), (["a", "aa"], "")],
    ref=min_window, brute=min_window_brute,
)


# ================================================================ 33 Search in Rotated Sorted Array
def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1


def search_brute(nums, target):
    for i, x in enumerate(nums):
        if x == target:
            return i
    return -1


_rs_big = _rotated(121, 2500)
_rs_big2 = _rotated(122, 2000)

P13 = dict(
    lc=33, title="Search in Rotated Sorted Array", fn="search",
    params=[["nums", "int[]"], ["target", "int"]], ret="int",
    desc="An array of distinct integers was sorted in ascending order and then rotated at an unknown pivot (for "
         "example `[0,1,2,4,5,6,7]` may become `[4,5,6,7,0,1,2]`). Given the rotated array `nums` and an integer "
         "`target`, return the index of `target`, or -1 if it is not present. Your solution must run in O(log n) time.",
    notes=["1 <= nums.length <= 5000", "all values of nums are distinct", "nums may be rotated by 0 positions"],
    tests=[
        [[4, 5, 6, 7, 0, 1, 2], 0],
        [[4, 5, 6, 7, 0, 1, 2], 3],
        [[1], 0],
        [[1], 1],
        [[1, 3], 3],
        [[3, 1], 1],
        [[1, 2, 3, 4, 5], 4],
        [[1, 2, 3, 4, 5], 6],
        [[5, 1, 2, 3, 4], 5],
        [[6, 7, 8, 1, 2, 3, 4, 5], 8],
        [[-5, -3, 0, 2, 9, -20, -10], -20],
        [_rs_big, _rs_big[1777]],
        [_rs_big2, 2 * 10**6],
    ],
    examples=[([[4, 5, 6, 7, 0, 1, 2], 0], 4), ([[4, 5, 6, 7, 0, 1, 2], 3], -1), ([[1], 0], -1)],
    ref=search, brute=search_brute,
)


# ================================================================ 153 Find Minimum in Rotated Sorted Array
def find_min(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1
        else:
            hi = mid
    return nums[lo]


def find_min_brute(nums):
    m = nums[0]
    for x in nums:
        if x < m:
            m = x
    return m


_fm_big = _rotated(131, 2500)
_fm_big2 = sorted(_rotated(132, 2000))

P14 = dict(
    lc=153, title="Find Minimum in Rotated Sorted Array", fn="findMin",
    params=[["nums", "int[]"]], ret="int",
    desc="A sorted array of distinct integers has been rotated an unknown number of times (a rotation moves a "
         "prefix of the array to the end). Given the rotated array `nums`, return its smallest element. "
         "The algorithm must run in O(log n) time.",
    notes=["1 <= nums.length <= 5000", "-5000 <= nums[i] <= 5000 (distinct values)", "may be rotated by 0 positions"],
    tests=[
        [[3, 4, 5, 1, 2]],
        [[4, 5, 6, 7, 0, 1, 2]],
        [[11, 13, 15, 17]],
        [[1]],
        [[2, 1]],
        [[1, 2]],
        [[2, 3, 1]],
        [[-3, -2, -1, -10, -9, -8, -5]],
        [[5, 6, 7, 8, 9, 1, 2, 3, 4]],
        [_fm_big],
        [_fm_big2],
    ],
    examples=[([[3, 4, 5, 1, 2]], 1), ([[4, 5, 6, 7, 0, 1, 2]], 0), ([[11, 13, 15, 17]], 11)],
    ref=find_min, brute=find_min_brute,
)


# ================================================================ 875 Koko Eating Bananas
def min_eating_speed(piles, h):
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        hours = 0
        for p in piles:
            hours += (p + mid - 1) // mid
        if hours <= h:
            hi = mid
        else:
            lo = mid + 1
    return lo


def min_eating_speed_brute(piles, h):
    k = max(1, -(-sum(piles) // h))      # fewer than ceil(total/h) is impossible
    while True:
        if sum(-(-p // k) for p in piles) <= h:
            return k
        k += 1


_rng = random.Random(141)
_ke_big = [_rng.randint(1, 10**6) for _ in range(1000)]

P15 = dict(
    lc=875, title="Koko Eating Bananas", fn="minEatingSpeed",
    params=[["piles", "int[]"], ["h", "int"]], ret="int",
    desc="There are several piles of bananas, `piles[i]` bananas in the i-th pile, and the guards return in `h` "
         "hours. Koko picks an integer eating speed `k` (bananas per hour); each hour she chooses one pile and "
         "eats up to `k` bananas from it, and if the pile has fewer than `k` she finishes it and wastes the rest of "
         "that hour. Return the smallest `k` that lets her eat all the bananas within `h` hours.",
    notes=["1 <= piles.length <= h <= 10^9", "1 <= piles[i] <= 10^9", "the total hours at any speed fit in a 32-bit integer for the tests"],
    tests=[
        [[3, 6, 7, 11], 8],
        [[30, 11, 23, 4, 20], 5],
        [[30, 11, 23, 4, 20], 6],
        [[1], 1],
        [[1000000000], 1000000000],
        [[1000000000, 1000000000], 2000000000],
        [[1, 1, 1, 1], 4],
        [[5, 5, 5], 100],
        [[999, 1000], 3],
        [[2, 2], 3],
        [_ke_big, 1000],
        [_ke_big, 2500],
        [_ke_big, 100000],
    ],
    examples=[([[3, 6, 7, 11], 8], 4), ([[30, 11, 23, 4, 20], 5], 30), ([[30, 11, 23, 4, 20], 6], 23)],
    ref=min_eating_speed, brute=min_eating_speed_brute,
)


PROBLEMS = [P1, P2, P3, P4, P5, P6, P7, P8, P9, P10, P11, P12, P13, P14, P15]
