"""Warm-up specs, batch w1: start-0..2 and the warm-ups of LC 1, 217, 49, 347, 238, 560, 128, 15, 11, 42."""
import random
from lib import *


def R(seed):
    return random.Random(seed)


# ---------------- start ----------------
def has_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False


def has_duplicate_brute(nums):
    return any(nums[i] == nums[j] for i in range(len(nums)) for j in range(i + 1, len(nums)))


S0 = dict(
    id="start-0", title="Duplicate check", fn="hasDuplicate",
    params=[["nums", "int[]"]], ret="bool",
    desc="Return true if some value appears at least twice in `nums`, and false otherwise. A solution with two nested loops is O(n^2); aim for O(n) time using a hash set.",
    hint="O(n^2) time becomes O(n) time with O(n) extra space: remember every value you have seen in a set.",
    notes=["0 <= nums.length <= 2000"],
    tests=[[[1, 2, 3, 1]], [[1, 2, 3]], [[]], [[7]], [[5, 5]], [[-1, 0, 1, -1]], [R(1).sample(range(-10**6, 10**6), 1500)],
           [R(2).sample(range(-10**6, 10**6), 1499) + [5]]],
    examples=[([[1, 2, 3, 1]], True), ([[1, 2, 3]], False)],
    ref=has_duplicate, brute=has_duplicate_brute,
)


def reverse_array(nums):
    a = list(nums)
    i, j = 0, len(a) - 1
    while i < j:
        a[i], a[j] = a[j], a[i]
        i += 1
        j -= 1
    return a


S1 = dict(
    id="start-1", title="Reverse an array", fn="reverseArray",
    params=[["nums", "int[]"]], ret="int[]",
    desc="Return the elements of `nums` in reverse order. Practise doing it with two indices that swap elements from both ends towards the middle.",
    hint="Two indices, one at each end: swap, then move them towards each other until they meet.",
    notes=["0 <= nums.length <= 1000"],
    tests=[[[1, 2, 3]], [[1, 2, 3, 4]], [[]], [[9]], [[-1, 5]], [[2, 2, 3, 3, 2]], [R(3).sample(range(-1000, 1000), 1000)]],
    examples=[([[1, 2, 3]], [3, 2, 1])],
    ref=reverse_array,
)


def max_with_index(nums):
    bi = 0
    for i in range(1, len(nums)):
        if nums[i] > nums[bi]:
            bi = i
    return [nums[bi], bi]


def max_with_index_brute(nums):
    m = max(nums)
    return [m, nums.index(m)]


S2 = dict(
    id="start-2", title="Find the max", fn="maxWithIndex",
    params=[["nums", "int[]"]], ret="int[]",
    desc="`nums` is non-empty. Return an array `[value, index]` holding the largest element and the index of its first occurrence.",
    hint="One pass, remembering the index of the best element so far; only replace it on a strictly larger value.",
    notes=["1 <= nums.length <= 1000"],
    tests=[[[3, 9, 2, 9]], [[5]], [[-4, -2, -9]], [[1, 2, 3, 4, 5]], [[5, 4, 3, 2, 1]], [[2, 2, 2]], [R(4).sample(range(-5000, 5000), 1000)]],
    examples=[([[3, 9, 2, 9]], [9, 1])],
    ref=max_with_index, brute=max_with_index_brute,
)


# ---------------- LC 1 ----------------
def pair_sum_sorted(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        s = nums[lo] + nums[hi]
        if s == target:
            return True
        if s < target:
            lo += 1
        else:
            hi -= 1
    return False


def pair_sum_sorted_brute(nums, target):
    return any(nums[i] + nums[j] == target for i in range(len(nums)) for j in range(i + 1, len(nums)))


W1_0 = dict(
    id="1-0", title="Two Sum on a sorted array", fn="hasPairWithSum",
    params=[["nums", "int[]"], ["target", "int"]], ret="bool",
    desc="`nums` is sorted in ascending order. Return true if two different elements (different positions) add up to `target`, using only O(1) extra space.",
    hint="Two pointers: if the sum is too big move the right pointer left, if too small move the left pointer right.",
    notes=["0 <= nums.length <= 10^4", "nums is sorted ascending"],
    tests=[[[1, 2, 4, 7, 11], 9], [[1, 2, 4, 7, 11], 100], [[], 5], [[3], 6], [[3, 3], 6], [[-5, -2, 0, 4], -7],
           [list(range(0, 6000, 4)), 5996 + 5992], [list(range(0, 6000, 4)), 2]],
    examples=[([[1, 2, 4, 7, 11], 9], True), ([[1, 2, 4, 7, 11], 100], False)],
    ref=pair_sum_sorted, brute=pair_sum_sorted_brute,
)


def count_pairs(nums, target):
    seen, total = {}, 0
    for x in nums:
        total += seen.get(target - x, 0)
        seen[x] = seen.get(x, 0) + 1
    return total


def count_pairs_brute(nums, target):
    return sum(1 for i in range(len(nums)) for j in range(i + 1, len(nums)) if nums[i] + nums[j] == target)


W1_1 = dict(
    id="1-1", title="Count the pairs", fn="countPairsWithSum",
    params=[["nums", "int[]"], ["target", "int"]], ret="int",
    desc="Return how many pairs of positions `i < j` satisfy `nums[i] + nums[j] == target`. Equal values at different positions count as different pairs.",
    hint="Keep a hash map of how many times each number has appeared so far; for each element add the count of `target - x`.",
    notes=["0 <= nums.length <= 1500"],
    tests=[[[1, 5, 3, 3], 6], [[1, 1, 1], 2], [[], 3], [[4], 8], [[2, 2, 2, 2], 4], [[-3, 3, 0, 0, -3, 3], 0], [[1, 2, 3], 100],
           [[R(5).randint(0, 9) for _ in range(1500)], 9]],
    examples=[([[1, 1, 1], 2], 3), ([[1, 5, 3, 3], 6], 2)],
    ref=count_pairs, brute=count_pairs_brute,
)


# ---------------- LC 217 ----------------
def nearby_dup(nums, k):
    last = {}
    for i, x in enumerate(nums):
        if x in last and i - last[x] <= k:
            return True
        last[x] = i
    return False


def nearby_dup_brute(nums, k):
    return any(nums[i] == nums[j] for i in range(len(nums)) for j in range(i + 1, min(len(nums), i + k + 1)))


W217_0 = dict(
    id="217-0", title="Duplicates within distance k", fn="hasNearbyDuplicate",
    params=[["nums", "int[]"], ["k", "int"]], ret="bool",
    desc="Return true if there are two different indices `i` and `j` with `nums[i] == nums[j]` and `|i - j| <= k`. Otherwise return false.",
    hint="Hash map: value -> last index where you saw it. Compare the current index with that last index.",
    notes=["0 <= nums.length <= 1500", "0 <= k"],
    tests=[[[1, 2, 3, 1], 3], [[1, 0, 1, 1], 1], [[1, 2, 3, 1, 2, 3], 2], [[], 2], [[4], 5], [[5, 5], 0], [[5, 5], 1],
           [R(6).sample(range(1000000), 1400) + [-1, -2, -1], 1], [R(7).sample(range(1000000), 1400) + [-1, -2, -1], 2]],
    examples=[([[1, 2, 3, 1], 3], True), ([[1, 2, 3, 1, 2, 3], 2], False)],
    ref=nearby_dup, brute=nearby_dup_brute,
)


def first_repeating(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return x
        seen.add(x)
    return -1


def first_repeating_brute(nums):
    for j in range(len(nums)):
        if nums[j] in nums[:j]:
            return nums[j]
    return -1


W217_1 = dict(
    id="217-1", title="First repeating element", fn="firstRepeating",
    params=[["nums", "int[]"]], ret="int",
    desc="Scan `nums` from left to right and return the first value that has already appeared earlier in the scan. Return -1 if all values are distinct.",
    hint="A set of values seen so far answers it in one pass: the first element already in the set is the answer.",
    notes=["0 <= nums.length <= 1500"],
    tests=[[[2, 5, 1, 2, 3, 5, 1]], [[1, 2, 3]], [[]], [[9]], [[4, 4]], [[1, 2, 2, 1, 1]], [[3, 1, 3, 1]], [[-1, -1]],
           [R(8).sample(range(100000), 1000) + [7, 8, 7]]],
    examples=[([[2, 5, 1, 2, 3, 5, 1]], 2), ([[1, 2, 3]], -1)],
    ref=first_repeating, brute=first_repeating_brute,
)


# ---------------- LC 49 ----------------
def are_anagrams(a, b):
    if len(a) != len(b):
        return False
    cnt = {}
    for c in a:
        cnt[c] = cnt.get(c, 0) + 1
    for c in b:
        cnt[c] = cnt.get(c, 0) - 1
    return all(v == 0 for v in cnt.values())


def are_anagrams_brute(a, b):
    return sorted(a) == sorted(b)


W49_0 = dict(
    id="49-0", title="Are two strings anagrams?", fn="areAnagrams",
    params=[["a", "string"], ["b", "string"]], ret="bool",
    desc="Return true if `a` and `b` contain exactly the same characters with exactly the same counts (in any order). Both strings consist of lowercase letters and may be empty.",
    hint="Count letters: add for one string, subtract for the other. All zeros means anagram.",
    notes=["0 <= a.length, b.length <= 5000"],
    tests=[["listen", "silent"], ["ab", "abc"], ["", ""], ["a", "a"], ["aab", "abb"], ["rat", "car"], ["abc", "cba"],
           ["".join(R(9).choice("abcdefghij") for _ in range(3000)), "".join(sorted("".join(R(9).choice("abcdefghij") for _ in range(3000))))],
           ["".join(R(10).choice("abc") for _ in range(2000)), "".join(R(11).choice("abc") for _ in range(2000))]],
    examples=[(["listen", "silent"], True), (["ab", "abc"], False)],
    ref=are_anagrams, brute=are_anagrams_brute,
)


def group_digit_sum(nums):
    g = {}
    for x in nums:
        g.setdefault(sum(int(c) for c in str(x)), []).append(x)
    return list(g.values())


def group_digit_sum_brute(nums):
    def ds(x):
        s = 0
        while x:
            s += x % 10
            x //= 10
        return s
    out = []
    for s in sorted(set(ds(x) for x in nums)):
        out.append([x for x in nums if ds(x) == s])
    return out


W49_1 = dict(
    id="49-1", title="Group numbers by digit sum", fn="groupByDigitSum",
    params=[["nums", "int[]"]], ret="int[][]", cmp="unordered2",
    desc="Group the non-negative integers in `nums` so that numbers with the same sum of decimal digits share a group. Return the groups in any order; the order inside a group does not matter either. Every element of `nums` must appear in exactly one group (duplicates stay).",
    hint="Use the digit sum as the hash-map key, just like a sorted word is the key when grouping anagrams.",
    notes=["0 <= nums.length <= 1500", "0 <= nums[i] <= 10^9"],
    tests=[[[12, 21, 30, 3, 111]], [[5, 14, 23, 7]], [[]], [[0]], [[10, 100, 1, 1000]], [[19, 28, 37, 91, 55]], [[0, 0, 9, 18, 9]],
           [R(12).sample(range(1000000), 1000)]],
    examples=[([[12, 21, 30, 3, 111]], [[12, 21, 30, 3, 111]]), ([[5, 14, 23, 7]], [[5, 14, 23], [7]])],
    ref=group_digit_sum, brute=group_digit_sum_brute,
)


# ---------------- LC 347 ----------------
def most_frequent(nums):
    cnt = {}
    for x in nums:
        cnt[x] = cnt.get(x, 0) + 1
    best = None
    for v, c in cnt.items():
        if best is None or c > cnt[best] or (c == cnt[best] and v < best):
            best = v
    return best


def most_frequent_brute(nums):
    return max(set(nums), key=lambda v: (nums.count(v), -v))


W347_0 = dict(
    id="347-0", title="Most frequent element", fn="mostFrequentValue",
    params=[["nums", "int[]"]], ret="int",
    desc="`nums` is non-empty. Return the value that appears most often; if several values tie, return the smallest of them.",
    hint="One counting pass with a hash map, then pick the best count (break ties by the smaller value).",
    notes=["1 <= nums.length <= 1500"],
    tests=[[[1, 2, 2, 3, 3]], [[7]], [[5, 5, 5, 1]], [[-1, -1, 2, 2, -3]], [[4, 3, 2, 1]], [[1, 1, 2, 2, 3, 3, 3]],
           [[R(13).randint(-50, 50) for _ in range(1500)]]],
    examples=[([[1, 2, 2, 3, 3]], 2), ([[5, 5, 5, 1]], 5)],
    ref=most_frequent, brute=most_frequent_brute,
)


def sort_by_freq(s):
    cnt = {}
    for c in s:
        cnt[c] = cnt.get(c, 0) + 1
    buckets = {}
    for c, k in cnt.items():
        buckets.setdefault(k, []).append(c)
    out = []
    for k in range(len(s), 0, -1):
        for c in sorted(buckets.get(k, [])):
            out.append(c * k)
    return "".join(out)


def sort_by_freq_brute(s):
    return "".join(sorted(s, key=lambda c: (-s.count(c), c)))


W347_1 = dict(
    id="347-1", title="Sort characters by frequency", fn="sortByFrequency",
    params=[["s", "string"]], ret="string",
    desc="Rearrange the characters of `s` so that characters that appear more often come first, with all copies of a character kept together. Characters with the same frequency are ordered by their ASCII value, ascending.",
    hint="Count first, then bucket the characters by their count and read the buckets from the highest count down.",
    notes=["1 <= s.length <= 3000", "s has letters and digits only"],
    tests=[["tree"], ["cccaaa"], ["a"], ["Aabb"], ["abcabcab"], ["zzyyxx"], ["112233aA"],
           ["".join(R(14).choice("abcdefXYZ0123") for _ in range(2500))]],
    examples=[(["tree"], "eert"), (["cccaaa"], "aaaccc")],
    ref=sort_by_freq, brute=sort_by_freq_brute,
)


# ---------------- LC 238 ----------------
def range_sums(nums, queries):
    pre = [0]
    for x in nums:
        pre.append(pre[-1] + x)
    return [pre[r + 1] - pre[l] for l, r in queries]


def range_sums_brute(nums, queries):
    return [sum(nums[l:r + 1]) for l, r in queries]


_rs = R(15)
_rn = [_rs.randint(-1000, 1000) for _ in range(1000)]
_rq = []
for _ in range(400):
    a, b = sorted((_rs.randrange(1000), _rs.randrange(1000)))
    _rq.append([a, b])

W238_0 = dict(
    id="238-0", title="Range sum in O(1)", fn="rangeSums",
    params=[["nums", "int[]"], ["queries", "int[][]"]], ret="int[]",
    desc="Each query is `[l, r]` with `0 <= l <= r < nums.length`. Return, for every query in order, the sum of `nums[l..r]` inclusive. Build a prefix-sum array once so each query takes O(1).",
    hint="With prefix[i] = sum of the first i elements, sum(l..r) = prefix[r + 1] - prefix[l].",
    notes=["1 <= nums.length <= 1000", "0 <= queries.length <= 500", "|nums[i]| <= 1000"],
    tests=[[[1, 2, 3, 4, 5], [[0, 2], [1, 3]]], [[7], [[0, 0]]], [[1, 2, 3], []], [[-2, 0, 3, -5, 2, -1], [[0, 5], [2, 4], [3, 3]]],
           [[5, 5, 5, 5], [[0, 0], [0, 3], [1, 2]]], [[0, 0, 0], [[0, 2]]], [_rn, _rq]],
    examples=[([[1, 2, 3, 4, 5], [[0, 2], [1, 3]]], [6, 9])],
    ref=range_sums, brute=range_sums_brute,
)


def sum_except_self(nums):
    t = sum(nums)
    return [t - x for x in nums]


def sum_except_self_brute(nums):
    return [sum(nums[j] for j in range(len(nums)) if j != i) for i in range(len(nums))]


W238_1 = dict(
    id="238-1", title="Sum of all except self", fn="sumExceptSelf",
    params=[["nums", "int[]"]], ret="int[]",
    desc="Return an array `out` where `out[i]` is the sum of every element of `nums` except `nums[i]`. Do it without a nested loop.",
    hint="out[i] = total - nums[i]. Why can't you do the same trick for products when there are zeros?",
    notes=["1 <= nums.length <= 1500", "|nums[i]| <= 10^5"],
    tests=[[[1, 2, 3, 4]], [[5]], [[0, 0]], [[-1, 1, -1, 1]], [[10, 20]], [[3, 0, 2, 0]], [[R(16).randint(-100000, 100000) for _ in range(1500)]]],
    examples=[([[1, 2, 3, 4]], [9, 8, 7, 6])],
    ref=sum_except_self, brute=sum_except_self_brute,
)


# ---------------- LC 560 ----------------
def sub_pos(nums, k):
    lo, s = 0, 0
    for hi, x in enumerate(nums):
        s += x
        while s > k and lo <= hi:
            s -= nums[lo]
            lo += 1
        if s == k:
            return True
    return False


def sub_pos_brute(nums, k):
    return any(sum(nums[i:j]) == k for i in range(len(nums)) for j in range(i + 1, len(nums) + 1))


W560_0 = dict(
    id="560-0", title="Subarray with sum k (positives only)", fn="hasSubarrayWithSum",
    params=[["nums", "int[]"], ["k", "int"]], ret="bool",
    desc="Every number in `nums` is strictly positive and `k >= 1`. Return true if some non-empty contiguous subarray sums to exactly `k`; a sliding window runs in O(n).",
    hint="Grow the right end, and shrink the left end while the sum is too big. This breaks with negative numbers because shrinking no longer lowers the sum.",
    notes=["0 <= nums.length <= 1500", "nums[i] >= 1", "k >= 1"],
    tests=[[[1, 2, 3, 4], 6], [[1, 2, 3], 7], [[], 3], [[5], 5], [[5], 4], [[2, 4, 6], 5], [[3, 1, 1, 2, 8], 4],
           [[R(17).choice([2, 4, 6]) for _ in range(1500)], 3001], [[R(18).choice([2, 4, 6]) for _ in range(1500)], 3000]],
    examples=[([[1, 2, 3, 4], 6], True), ([[1, 2, 3], 7], False)],
    ref=sub_pos, brute=sub_pos_brute,
)


def count_zero(nums):
    cnt, s, total = {0: 1}, 0, 0
    for x in nums:
        s += x
        total += cnt.get(s, 0)
        cnt[s] = cnt.get(s, 0) + 1
    return total


def count_zero_brute(nums):
    return sum(1 for i in range(len(nums)) for j in range(i + 1, len(nums) + 1) if sum(nums[i:j]) == 0)


W560_1 = dict(
    id="560-1", title="Count zero-sum subarrays", fn="countZeroSumSubarrays",
    params=[["nums", "int[]"]], ret="int",
    desc="Return the number of non-empty contiguous subarrays of `nums` whose elements add up to exactly 0. Numbers may be negative, and subarrays at different positions count separately.",
    hint="Same idea as 'sum = k': two equal prefix sums enclose a zero-sum subarray, so count equal prefix sums in a hash map.",
    notes=["0 <= nums.length <= 1500", "|nums[i]| <= 1000"],
    tests=[[[1, -1, 1, -1]], [[0, 0, 0]], [[]], [[5]], [[0]], [[1, 2, 3]], [[3, -1, -2, 4, -4, 1]],
           [[R(19).randint(-3, 3) for _ in range(1500)]]],
    examples=[([[1, -1, 1, -1]], 4), ([[0, 0, 0]], 6)],
    ref=count_zero, brute=count_zero_brute,
)


# ---------------- LC 128 ----------------
def is_run(nums):
    return len(set(nums)) == len(nums) and max(nums) - min(nums) + 1 == len(nums)


def is_run_brute(nums):
    return sorted(nums) == list(range(min(nums), min(nums) + len(nums)))


W128_0 = dict(
    id="128-0", title="Is it one consecutive run?", fn="isConsecutiveRun",
    params=[["nums", "int[]"]], ret="bool",
    desc="`nums` is non-empty. Return true if its values are exactly a run of consecutive integers like 4,5,6,7 in any order, with no repeated value.",
    hint="max - min + 1 must equal the length, and a set must show no duplicates.",
    notes=["1 <= nums.length <= 1500"],
    tests=[[[4, 6, 5, 7]], [[1, 2, 4]], [[9]], [[1, 1, 2]], [[-2, -1, 0, 1]], [[3, 1]], [[2, 2]],
           [R(20).sample(range(-700, 800), 1500)], [R(21).sample(range(-700, 802), 1500)]],
    examples=[([[4, 6, 5, 7]], True), ([[1, 2, 4]], False)],
    ref=is_run, brute=is_run_brute,
)


def missing_number(nums):
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)


def missing_number_brute(nums):
    s = set(nums)
    return next(i for i in range(len(nums) + 1) if i not in s)


def _perm_without(seed, n, miss):
    a = [i for i in range(n + 1) if i != miss]
    R(seed).shuffle(a)
    return a


W128_1 = dict(
    id="128-1", title="Find the missing number", fn="findMissingNumber",
    params=[["nums", "int[]"]], ret="int",
    desc="`nums` holds `n` distinct integers taken from the range `0..n` (inclusive). Return the one number of that range that is missing.",
    hint="Compare the sum with n(n+1)/2, or put everything in a set and look for the gap.",
    notes=["0 <= nums.length <= 1500"],
    tests=[[[3, 0, 1]], [[0, 1]], [[]], [[1]], [[0]], [[9, 6, 4, 2, 3, 5, 7, 0, 1]], [_perm_without(22, 1500, 777)], [_perm_without(23, 1500, 1500)]],
    examples=[([[3, 0, 1]], 2), ([[0, 1]], 2)],
    ref=missing_number, brute=missing_number_brute,
)


# ---------------- LC 15 ----------------
def closest_pair(nums, target):
    lo, hi = 0, len(nums) - 1
    best = None
    while lo < hi:
        s = nums[lo] + nums[hi]
        key = (abs(s - target), s)
        if best is None or key < best:
            best = key
        if s == target:
            break
        if s < target:
            lo += 1
        else:
            hi -= 1
    return best[1]


def closest_pair_brute(nums, target):
    return min((abs(nums[i] + nums[j] - target), nums[i] + nums[j]) for i in range(len(nums)) for j in range(i + 1, len(nums)))[1]


W15_0 = dict(
    id="15-0", title="Closest pair to a target", fn="closestPairSum",
    params=[["nums", "int[]"], ["target", "int"]], ret="int",
    desc="`nums` is sorted ascending and has at least 2 elements. Among the sums of all pairs of different positions, return the sum closest to `target`; if two sums are equally close, return the smaller one.",
    hint="Two pointers moving inward; keep the best (smallest distance, then smaller sum) you have seen as you move them.",
    notes=["2 <= nums.length <= 1500", "nums is sorted ascending", "values and target fit in 10^6 in absolute value"],
    tests=[[[-4, -1, 1, 2], 1], [[1, 3, 8], 10], [[1, 2], 100], [[1, 2], -100], [[-5, -5, 5, 5], 0], [[0, 0, 0], 1], [[1, 4, 6, 9], 11],
           [sorted(R(24).randint(-10**6, 10**6) for _ in range(1500)), 123456], [sorted(R(25).randint(-10**6, 10**6) for _ in range(1500)), -999999]],
    examples=[([[-4, -1, 1, 2], 1], 1), ([[1, 3, 8], 10], 9)],
    ref=closest_pair, brute=closest_pair_brute,
)


def dedupe_sorted(nums):
    a = list(nums)
    if not a:
        return []
    slow = 0
    for fast in range(1, len(a)):
        if a[fast] != a[slow]:
            slow += 1
            a[slow] = a[fast]
    return a[:slow + 1]


def dedupe_sorted_brute(nums):
    return sorted(set(nums))


W15_1 = dict(
    id="15-1", title="Remove duplicates in place", fn="dedupeSorted",
    params=[["nums", "int[]"]], ret="int[]",
    desc="`nums` is sorted ascending. Remove duplicates the way an in-place algorithm would (a slow pointer writes, a fast pointer reads) and return the first `k` elements of the result, where `k` is the number of distinct values, in their original order.",
    hint="The slow pointer marks the last kept value; whenever the fast pointer sees a different value, advance slow and copy it there.",
    notes=["0 <= nums.length <= 1500", "nums is sorted ascending"],
    tests=[[[1, 1, 2]], [[0, 0, 1, 1, 1, 2, 2, 3, 3, 4]], [[]], [[5]], [[2, 2, 2, 2]], [[-3, -3, -1, 0, 0]], [[1, 2, 3]],
           [sorted(R(26).randint(-100, 100) for _ in range(1500))]],
    examples=[([[1, 1, 2]], [1, 2])],
    ref=dedupe_sorted, brute=dedupe_sorted_brute,
)


# ---------------- LC 11 ----------------
def pal_letters(s):
    t = [c.lower() for c in s if c.isalpha()]
    i, j = 0, len(t) - 1
    while i < j:
        if t[i] != t[j]:
            return False
        i += 1
        j -= 1
    return True


def pal_letters_brute(s):
    t = "".join(c.lower() for c in s if c.isalpha())
    return t == t[::-1]


_pl = R(27)
_half = "".join(_pl.choice("abcdefgh") for _ in range(700))
_noisy = "".join(c + _pl.choice(["", "-", ",", "!", "1"]) for c in _half + _half[::-1])

W11_0 = dict(
    id="11-0", title="Palindrome check", fn="isLetterPalindrome",
    params=[["s", "string"]], ret="bool",
    desc="Return true if the letters of `s` read the same forwards and backwards, ignoring case and ignoring every character that is not an English letter. A string with no letters counts as a palindrome.",
    hint="Put pointers at both ends and move them inward, skipping non-letters and comparing lower-cased letters.",
    notes=["1 <= s.length <= 3000", "s has no whitespace"],
    tests=[["A,man,a,plan,a,canal,Panama"], ["race-a-car"], ["!!!"], ["a"], ["Ab-BA"], ["ab"], ["No-lemon,no-melon"], ["a1b2c3b!a"],
           [_noisy], [_noisy + "z"]],
    examples=[(["A,man,a,plan,a,canal,Panama"], True), (["race-a-car"], False)],
    ref=pal_letters, brute=pal_letters_brute,
)


def sorted_squares(nums):
    n = len(nums)
    out = [0] * n
    lo, hi = 0, n - 1
    for p in range(n - 1, -1, -1):
        if abs(nums[lo]) > abs(nums[hi]):
            out[p] = nums[lo] ** 2
            lo += 1
        else:
            out[p] = nums[hi] ** 2
            hi -= 1
    return out


def sorted_squares_brute(nums):
    return sorted(x * x for x in nums)


W11_1 = dict(
    id="11-1", title="Squares of a sorted array", fn="sortedSquares",
    params=[["nums", "int[]"]], ret="int[]",
    desc="`nums` is sorted ascending and may contain negatives. Return the squares of its elements, also sorted ascending, in O(n) time.",
    hint="The largest square is at one of the two ends. Use two pointers and fill the answer from the back.",
    notes=["0 <= nums.length <= 1500", "|nums[i]| <= 10^4", "nums is sorted ascending"],
    tests=[[[-4, -1, 0, 3, 10]], [[-7, -3, 2, 3, 11]], [[]], [[0]], [[-5]], [[-3, -3, 3]], [[1, 2, 3]], [[-3, -2, -1]],
           [sorted(R(28).randint(-10000, 10000) for _ in range(1500))]],
    examples=[([[-4, -1, 0, 3, 10]], [0, 1, 9, 16, 100])],
    ref=sorted_squares, brute=sorted_squares_brute,
)


# ---------------- LC 42 ----------------
def left_right_max(nums):
    n = len(nums)
    left, right = [0] * n, [0] * n
    for i in range(n):
        left[i] = nums[i] if i == 0 else max(left[i - 1], nums[i])
    for i in range(n - 1, -1, -1):
        right[i] = nums[i] if i == n - 1 else max(right[i + 1], nums[i])
    return [left, right]


def left_right_max_brute(nums):
    n = len(nums)
    return [[max(nums[:i + 1]) for i in range(n)], [max(nums[i:]) for i in range(n)]]


W42_0 = dict(
    id="42-0", title="Max to the left and right", fn="leftRightMax",
    params=[["heights", "int[]"]], ret="int[][]",
    desc="`heights` is non-empty. Return two arrays `[left, right]`, where `left[i]` is the maximum of `heights[0..i]` and `right[i]` is the maximum of `heights[i..n-1]` (both inclusive of index `i`).",
    hint="Two passes: one left-to-right building left[], one right-to-left building right[]. These are the key arrays for trapping water.",
    notes=["1 <= heights.length <= 1500", "0 <= heights[i] <= 10^5"],
    tests=[[[2, 1, 3]], [[5]], [[1, 2, 3, 4]], [[4, 3, 2, 1]], [[0, 0, 0]], [[3, 0, 5, 0, 2, 7, 1]], [[1, 5]],
           [[R(29).randint(0, 100000) for _ in range(1500)]]],
    examples=[([[2, 1, 3]], [[2, 2, 3], [3, 3, 3]])],
    ref=left_right_max, brute=left_right_max_brute,
)


def best_profit(prices):
    lo, best = None, 0
    for p in prices:
        if lo is None or p < lo:
            lo = p
        best = max(best, p - lo)
    return best


def best_profit_brute(prices):
    return max([0] + [prices[j] - prices[i] for i in range(len(prices)) for j in range(i + 1, len(prices))])


W42_1 = dict(
    id="42-1", title="Buy and sell once", fn="bestSingleTrade",
    params=[["prices", "int[]"]], ret="int",
    desc="`prices[i]` is a stock price on day `i`. Buy on one day and sell on a strictly later day to maximise profit; return that maximum profit, or 0 if no trade makes money.",
    hint="Track the minimum price seen so far while scanning, and the best price - minimum so far.",
    notes=["0 <= prices.length <= 1500", "0 <= prices[i] <= 10^5"],
    tests=[[[7, 1, 5, 3, 6, 4]], [[7, 6, 4, 3, 1]], [[]], [[5]], [[1, 2]], [[2, 1]], [[3, 3, 3]], [[2, 4, 1, 7]],
           [[R(30).randint(0, 100000) for _ in range(1500)]]],
    examples=[([[7, 1, 5, 3, 6, 4]], 5), ([[7, 6, 4, 3, 1]], 0)],
    ref=best_profit, brute=best_profit_brute,
)


PROBLEMS = [S0, S1, S2, W1_0, W1_1, W217_0, W217_1, W49_0, W49_1, W347_0, W347_1, W238_0, W238_1,
            W560_0, W560_1, W128_0, W128_1, W15_0, W15_1, W11_0, W11_1, W42_0, W42_1]
