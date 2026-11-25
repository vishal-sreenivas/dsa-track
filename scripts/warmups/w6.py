"""Warm-ups for must-do problems 322, 300, 139, 416, 62, 1143, 72, 208, 211, 212."""
import random
from lib import *


# ---------------------------------------------------------------- 322-0
def coin_ways(coins, amount):
    dp = [0] * (amount + 1)
    dp[0] = 1
    for c in coins:
        for a in range(c, amount + 1):
            dp[a] += dp[a - c]
    return dp[amount]


def coin_ways_brute(coins, amount):
    def f(i, rem):
        if rem == 0:
            return 1
        if i == len(coins):
            return 0
        total, k = 0, 0
        while k * coins[i] <= rem:
            total += f(i + 1, rem - k * coins[i])
            k += 1
        return total
    return f(0, amount)


W0 = dict(
    id="322-0", title="Ways to make change", fn="countCoinWays",
    params=[["coins", "int[]"], ["amount", "int"]], ret="int",
    desc="`coins` holds distinct positive coin values, each usable any number of times. Return the number of different combinations (order does not matter) of coins that sum to exactly `amount`. The answer fits in a 32-bit integer.",
    hint="Loop over the coins on the outside and over the amounts on the inside so each combination is counted once, not once per ordering.",
    notes=["1 <= coins.length <= 12", "0 <= amount <= 300"],
    tests=[[[1, 2, 5], 5], [[2], 3], [[10], 10], [[1], 0], [[3, 5], 0], [[2, 5, 3, 6], 10], [[1, 2, 5, 10, 20, 50, 100, 200], 200],
           [[7, 3, 11], 50], [[5], 25]],
    examples=[([[1, 2, 5], 5], 4), ([[2], 3], 0)],
    ref=coin_ways, brute=coin_ways_brute,
)


# ---------------------------------------------------------------- 322-1
def greedy_gap(coins, amount):
    greedy, rem = 0, amount
    for c in sorted(coins, reverse=True):
        greedy += rem // c
        rem %= c
    INF = float("inf")
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return greedy - dp[amount]


def greedy_gap_brute(coins, amount):
    from collections import deque
    greedy, rem = 0, amount
    for c in sorted(coins, reverse=True):
        while rem >= c:
            rem -= c
            greedy += 1
    seen, q = {0}, deque([(0, 0)])
    while q:
        v, d = q.popleft()
        if v == amount:
            return greedy - d
        for c in coins:
            if v + c <= amount and v + c not in seen:
                seen.add(v + c)
                q.append((v + c, d + 1))


W1 = dict(
    id="322-1", title="When greedy fails", fn="greedyExtraCoins",
    params=[["coins", "int[]"], ["amount", "int"]], ret="int",
    desc="`coins` holds distinct positive coin values and always contains 1. The greedy strategy repeatedly takes the largest coin that still fits into the remaining amount; return how many more coins greedy uses than the true minimum number of coins needed for `amount`.",
    hint="Simulate greedy with a loop over the coins from largest to smallest, and compute the real minimum with a dp over amounts. For coins {1,3,4} and amount 6, greedy uses 3 coins but 3+3 needs only 2.",
    notes=["1 <= coins.length <= 10", "0 <= amount <= 10^4", "1 is always in coins"],
    tests=[[[1, 3, 4], 6], [[1, 2, 5], 11], [[1], 7], [[1, 5], 0], [[1, 15, 25], 30], [[1, 5, 10, 25], 63], [[1, 6, 10], 12],
           [[4, 1, 3], 6], [[1, 7, 10, 13], 14]],
    examples=[([[1, 3, 4], 6], 1), ([[1, 2, 5], 11], 0)],
    ref=greedy_gap, brute=greedy_gap_brute,
)


# ---------------------------------------------------------------- 300-0
def longest_run(nums):
    best = cur = 0
    for i, v in enumerate(nums):
        cur = cur + 1 if i > 0 and v > nums[i - 1] else 1
        best = max(best, cur)
    return best


def longest_run_brute(nums):
    best = 0
    for i in range(len(nums)):
        for j in range(i, len(nums)):
            if all(nums[k] < nums[k + 1] for k in range(i, j)):
                best = max(best, j - i + 1)
    return best


_r = random.Random(3001)
W2 = dict(
    id="300-0", title="Longest increasing run", fn="longestIncreasingRun",
    params=[["nums", "int[]"]], ret="int",
    desc="Given `nums`, return the length of the longest contiguous block of elements in which every element is strictly larger than the one before it. An empty array gives 0.",
    hint="One pass with a counter: extend it when nums[i] > nums[i-1], otherwise reset it to 1, and remember the best value.",
    notes=["0 <= nums.length <= 10^4"],
    tests=[[[1, 3, 2, 4, 5, 6, 1]], [[]], [[7]], [[5, 5, 5]], [[5, 4, 3, 2]], [[1, 2, 3, 4, 5]], [[-3, -2, -2, -1, 0]],
           [[_r.randint(-50, 50) for _ in range(1200)]]],
    examples=[([[1, 3, 2, 4, 5, 6, 1]], 4), ([[2, 2]], 1)],
    ref=longest_run, brute=longest_run_brute,
)


# ---------------------------------------------------------------- 300-1
def lis_end_table(nums):
    dp = []
    for i in range(len(nums)):
        best = 1
        for j in range(i):
            if nums[j] < nums[i]:
                best = max(best, dp[j] + 1)
        dp.append(best)
    return dp


def lis_end_table_brute(nums):
    from functools import lru_cache

    @lru_cache(None)
    def f(i):
        # longest strictly increasing subsequence that ends exactly at index i
        return 1 + max([f(j) for j in range(i) if nums[j] < nums[i]], default=0)
    nums = tuple(nums)
    return [f(i) for i in range(len(nums))]


W3 = dict(
    id="300-1", title="Fill the dp by hand", fn="lisEndingAtEach",
    params=[["nums", "int[]"]], ret="int[]",
    desc="For every index `i` of `nums`, compute the length of the longest strictly increasing subsequence (not necessarily contiguous) that ends at index `i`. Return these lengths as an array of the same length as `nums`.",
    hint="dp[i] = 1 + max(dp[j]) over all j < i with nums[j] < nums[i], or just 1 if there is no such j.",
    notes=["0 <= nums.length <= 2500"],
    tests=[[[1, 3, 2, 4]], [[]], [[9]], [[4, 4, 4]], [[5, 4, 3, 2, 1]], [[10, 9, 2, 5, 3, 7, 101, 18]], [[-1, 0, -2, 1, -3, 2]],
           [[random.Random(3002).randint(-100, 100) for _ in range(1000)]]],
    examples=[([[1, 3, 2, 4]], [1, 2, 2, 3]), ([[3, 3]], [1, 1])],
    ref=lis_end_table, brute=lis_end_table_brute,
)


# ---------------------------------------------------------------- 139-0
def starts_with_any(s, words):
    return any(s.startswith(w) for w in words)


def starts_with_any_brute(s, words):
    return any(len(w) <= len(s) and s[:len(w)] == w for w in words)


W4 = dict(
    id="139-0", title="Is any word a prefix?", fn="startsWithAnyWord",
    params=[["s", "string"], ["words", "string[]"]], ret="bool",
    desc="Given a string `s` and a list `words` of non-empty strings, return true if at least one word in the list is a prefix of `s`. An empty list gives false.",
    hint="Check s.startswith(word) for each word; a trie could answer it in one walk down `s`.",
    notes=["0 <= words.length <= 1000", "all strings are non-empty, lowercase letters"],
    tests=[["leetcode", ["leet", "code"]], ["leetcode", ["code", "tree"]], ["abc", []], ["abc", ["abc"]], ["abc", ["abcd"]],
           ["a", ["b", "a"]], ["banana", ["ban", "bananas", "nan"]], ["z" * 1200, ["y" * 5, "z" * 1201, "z" * 1200]]],
    examples=[(["leetcode", ["leet", "code"]], True), (["abc", ["abcd"]], False)],
    ref=starts_with_any, brute=starts_with_any_brute,
)


# ---------------------------------------------------------------- 139-1
def word_break_states(s, words):
    ws = set(words)
    n = len(s)
    dp = [0] * (n + 1)
    dp[0] = 1
    for i in range(1, n + 1):
        for j in range(i):
            if dp[j] and s[j:i] in ws:
                dp[i] = 1
                break
    return dp


def word_break_states_brute(s, words):
    n = len(s)
    out = []
    for i in range(n + 1):
        seen, stack, ok = {0}, [0], False
        while stack:
            p = stack.pop()
            if p == i:
                ok = True
                break
            for w in words:
                if s.startswith(w, p) and p + len(w) <= i and p + len(w) not in seen:
                    seen.add(p + len(w))
                    stack.append(p + len(w))
        out.append(1 if ok else 0)
    return out


_r = random.Random(1391)
_big = "".join(_r.choice(["ab", "abc", "ba"]) for _ in range(300))
W5 = dict(
    id="139-1", title="Which earlier cut to check?", fn="splittablePrefixes",
    params=[["s", "string"], ["words", "string[]"]], ret="int[]",
    desc="Given a string `s` and a dictionary `words` of non-empty strings, return an array `dp` of length `s.length + 1` where `dp[i]` is 1 if the prefix `s[0..i)` can be split into one or more dictionary words (words may be reused), else 0. `dp[0]` is always 1 (the empty prefix).",
    hint="dp[i] is 1 if there is some j < i with dp[j] = 1 and s[j..i) in the dictionary.",
    notes=["0 <= s.length <= 1500", "1 <= words.length <= 100"],
    tests=[["leetcode", ["leet", "code"]], ["", ["a"]], ["a", ["a"]], ["a", ["b"]], ["applepenapple", ["apple", "pen"]],
           ["catsandog", ["cats", "dog", "sand", "and", "cat"]], ["aaaaab", ["a", "aa", "aaa"]], ["abab", ["ab", "b"]],
           [_big, ["ab", "abc", "ba"]]],
    examples=[(["leetcode", ["leet", "code"]], [1, 0, 0, 0, 1, 0, 0, 0, 1]), (["ab", ["b"]], [1, 0, 0])],
    ref=word_break_states, brute=word_break_states_brute,
)


# ---------------------------------------------------------------- 416-0
def subset_sum(nums, target):
    if target < 0:
        return False
    dp = [False] * (target + 1)
    dp[0] = True
    for v in nums:
        for s in range(target, v - 1, -1):
            if dp[s - v]:
                dp[s] = True
    return dp[target]


def subset_sum_brute(nums, target):
    sums = {0}
    for v in nums:
        sums |= {x + v for x in sums}
    return target in sums


_r = random.Random(4161)
W6 = dict(
    id="416-0", title="Subset sum", fn="hasSubsetWithSum",
    params=[["nums", "int[]"], ["target", "int"]], ret="bool",
    desc="`nums` holds positive integers. Return true if some subset of the elements (each used at most once, the empty subset allowed) adds up to exactly `target`.",
    hint="dp[s] means the sum s is reachable; for each number update the sums from high to low so it is used at most once.",
    notes=["0 <= nums.length <= 200", "1 <= nums[i] <= 100", "0 <= target <= 10^4"],
    tests=[[[3, 34, 4, 12, 5, 2], 9], [[3, 34, 4, 12, 5, 2], 30], [[], 0], [[], 5], [[7], 7], [[7], 8], [[2, 4, 6], 5],
           [[5, 5, 5], 10], [[_r.randint(10, 100) * 2 for _ in range(100)], 4999], [[_r.randint(1, 100) for _ in range(150)], 4321]],
    examples=[([[3, 34, 4, 12, 5, 2], 9], True), ([[2, 4, 6], 5], False)],
    ref=subset_sum, brute=subset_sum_brute,
)


# ---------------------------------------------------------------- 416-1
def equal_split_target(nums):
    t = sum(nums)
    return t // 2 if t % 2 == 0 else -1


def equal_split_target_brute(nums):
    t = sum(nums)
    for x in range(t + 1):
        if 2 * x == t:
            return x
    return -1


W7 = dict(
    id="416-1", title="Is the total even?", fn="equalHalfTarget",
    params=[["nums", "int[]"]], ret="int",
    desc="`nums` holds non-negative integers. If the array could possibly be split into two groups with equal sums, return the sum each group must have; if the total is odd (so it is certainly impossible), return -1.",
    hint="An odd total can never be split into two equal integer halves. Otherwise each half must equal total / 2.",
    notes=["0 <= nums.length <= 200", "0 <= nums[i] <= 100"],
    tests=[[[1, 5, 11, 5]], [[1, 2, 3, 5]], [[]], [[0]], [[7]], [[4, 4]], [[1, 1, 1]], [[100] * 200], [[100] * 199 + [99]]],
    examples=[([[1, 5, 11, 5]], 11), ([[1, 2, 3, 5]], -1)],
    ref=equal_split_target, brute=equal_split_target_brute,
)


# ---------------------------------------------------------------- 62-0
def grid_paths(rows, cols):
    dp = [1] * cols
    for _ in range(1, rows):
        for j in range(1, cols):
            dp[j] += dp[j - 1]
    return dp[-1]


def grid_paths_brute(rows, cols):
    import math
    return math.comb(rows + cols - 2, rows - 1)


W8 = dict(
    id="62-0", title="Paths in one row", fn="countGridPaths",
    params=[["rows", "int"], ["cols", "int"]], ret="int",
    desc="A robot starts at the top-left cell of a `rows` x `cols` grid and may only move one step right or one step down. Return the number of different paths to the bottom-right cell; the answer fits in a 32-bit integer.",
    hint="The first row and the first column each have exactly one path per cell (the base case); every other cell is the sum of the cell above and the cell to its left.",
    notes=["1 <= rows, cols", "the answer is at most 2 * 10^9"],
    tests=[[1, 1], [1, 7], [7, 1], [3, 7], [3, 2], [2, 2], [10, 10], [17, 17], [1, 1000], [33, 3]],
    examples=[([3, 7], 28), ([1, 5], 1)],
    ref=grid_paths, brute=grid_paths_brute,
)


# ---------------------------------------------------------------- 62-1
def min_path_sum(grid):
    m, n = len(grid), len(grid[0])
    dp = [0] * n
    for i in range(m):
        for j in range(n):
            if i == 0 and j == 0:
                dp[j] = grid[0][0]
            elif i == 0:
                dp[j] = dp[j - 1] + grid[i][j]
            elif j == 0:
                dp[j] += grid[i][j]
            else:
                dp[j] = min(dp[j], dp[j - 1]) + grid[i][j]
    return dp[-1]


def min_path_sum_brute(grid):
    m, n = len(grid), len(grid[0])

    def f(i, j):
        if i == m - 1 and j == n - 1:
            return grid[i][j]
        opts = []
        if i + 1 < m:
            opts.append(f(i + 1, j))
        if j + 1 < n:
            opts.append(f(i, j + 1))
        return grid[i][j] + min(opts)
    return f(0, 0)


_r = random.Random(621)
W9 = dict(
    id="62-1", title="Minimum path sum", fn="cheapestGridPath",
    params=[["grid", "int[][]"]], ret="int",
    desc="`grid` is a non-empty rectangle of non-negative costs. Starting at the top-left cell and moving only right or down to reach the bottom-right cell, return the smallest possible sum of the costs of all visited cells (both endpoints included).",
    hint="dp[i][j] = grid[i][j] + min(dp[i-1][j], dp[i][j-1]); on the first row or column only one predecessor exists.",
    notes=["1 <= rows, cols <= 200", "0 <= grid[i][j] <= 100"],
    tests=[[[[1, 3, 1], [1, 5, 1], [4, 2, 1]]], [[[5]]], [[[1, 2, 3]]], [[[1], [2], [3]]], [[[1, 2], [1, 1]]], [[[0, 0], [0, 0]]],
           [[[_r.randint(0, 9) for _ in range(8)] for _ in range(6)]], [[[_r.randint(0, 99) for _ in range(40)] for _ in range(40)]]],
    examples=[([[[1, 3, 1], [1, 5, 1], [4, 2, 1]]], 7), ([[[1, 2, 3]]], 6)],
    ref=min_path_sum, brute=min_path_sum_brute,
)


# ---------------------------------------------------------------- 1143-0
def common_prefix_len(a, b):
    i = 0
    while i < len(a) and i < len(b) and a[i] == b[i]:
        i += 1
    return i


def common_prefix_len_brute(a, b):
    best = 0
    for k in range(min(len(a), len(b)) + 1):
        if a[:k] == b[:k]:
            best = k
    return best


W10 = dict(
    id="1143-0", title="Longest common prefix", fn="commonPrefixLength",
    params=[["a", "string"], ["b", "string"]], ret="int",
    desc="Return the length of the longest prefix that the two strings `a` and `b` have in common. Either string may be empty, in which case the answer is 0.",
    hint="Walk both strings from the left with one index until the characters differ or one string ends.",
    notes=["0 <= a.length, b.length <= 1500"],
    tests=[["flower", "flow"], ["abc", "xyz"], ["", "abc"], ["", ""], ["same", "same"], ["ab", "abcd"], ["x" * 1000 + "a", "x" * 1000 + "b"],
           ["aaa", "aa"]],
    examples=[(["flower", "flow"], 4), (["abc", "xyz"], 0)],
    ref=common_prefix_len, brute=common_prefix_len_brute,
)


# ---------------------------------------------------------------- 1143-1
def is_subseq(s, t):
    i = 0
    for ch in t:
        if i < len(s) and s[i] == ch:
            i += 1
    return i == len(s)


def is_subseq_brute(s, t):
    # LCS length equals len(s) exactly when s is a subsequence of t
    m, n = len(s), len(t)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m):
        for j in range(n):
            dp[i + 1][j + 1] = dp[i][j] + 1 if s[i] == t[j] else max(dp[i][j + 1], dp[i + 1][j])
    return dp[m][n] == m


_r = random.Random(11431)
_t = "".join(_r.choice("abc") for _ in range(1200))
W11 = dict(
    id="1143-1", title="Is s a subsequence of t?", fn="isSubsequenceOf",
    params=[["s", "string"], ["t", "string"]], ret="bool",
    desc="Return true if `s` can be obtained from `t` by deleting zero or more characters of `t` without reordering the rest. The empty string is a subsequence of every string.",
    hint="Two pointers: scan t, and advance the pointer in s only when the characters match; s is a subsequence if its pointer reaches the end.",
    notes=["0 <= s.length, t.length <= 1500"],
    tests=[["abc", "ahbgdc"], ["axc", "ahbgdc"], ["", "abc"], ["", ""], ["a", ""], ["abc", "abc"], ["aaa", "aa"], [_t[::97], _t],
           ["c" * 5 + "a", _t]],
    examples=[(["abc", "ahbgdc"], True), (["axc", "ahbgdc"], False)],
    ref=is_subseq, brute=is_subseq_brute,
)


# ---------------------------------------------------------------- 72-0
def hamming(a, b):
    return sum(1 for x, y in zip(a, b) if x != y)


def hamming_brute(a, b):
    c = 0
    for i in range(len(a)):
        if a[i] != b[i]:
            c += 1
    return c


_r = random.Random(721)
_a = "".join(_r.choice("abcd") for _ in range(1200))
_b = "".join(_r.choice("abcd") for _ in range(1200))
W12 = dict(
    id="72-0", title="Hamming distance", fn="hammingDistance",
    params=[["a", "string"], ["b", "string"]], ret="int",
    desc="`a` and `b` are strings of the same length. Return the number of positions `i` where `a[i]` differs from `b[i]`.",
    hint="One pass over both strings, counting mismatches.",
    notes=["a.length == b.length", "0 <= a.length <= 1500"],
    tests=[["karolin", "kathrin"], ["", ""], ["a", "a"], ["a", "b"], ["abc", "abc"], ["abc", "cba"], ["aaaa", "bbbb"], [_a, _b]],
    examples=[(["karolin", "kathrin"], 3), (["abc", "abc"], 0)],
    ref=hamming, brute=hamming_brute,
)


# ---------------------------------------------------------------- 72-1
def one_edit(a, b):
    if abs(len(a) - len(b)) > 1:
        return False
    if len(a) > len(b):
        a, b = b, a
    i = 0
    while i < len(a) and a[i] == b[i]:
        i += 1
    if i == len(a):
        return True            # equal, or one trailing insert
    if len(a) == len(b):
        return a[i + 1:] == b[i + 1:]
    return a[i:] == b[i + 1:]


def one_edit_brute(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i
    for j in range(n + 1):
        dp[0][j] = j
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            dp[i][j] = min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] != b[j - 1]))
    return dp[m][n] <= 1


_r = random.Random(722)
_s = "".join(_r.choice("abc") for _ in range(1000))
W13 = dict(
    id="72-1", title="One edit away", fn="isAtMostOneEdit",
    params=[["a", "string"], ["b", "string"]], ret="bool",
    desc="An edit is inserting one character, deleting one character, or replacing one character. Return true if string `a` can be turned into string `b` using at most one edit (zero edits means they are equal).",
    hint="If the lengths differ by more than 1 the answer is false. Otherwise find the first mismatch and compare the remainders (skipping one character of the longer string, or of both when the lengths are equal).",
    notes=["0 <= a.length, b.length <= 1500"],
    tests=[["pale", "ple"], ["pales", "pale"], ["pale", "bale"], ["pale", "bake"], ["", ""], ["", "a"], ["", "ab"], ["abc", "abc"],
           ["abc", "acb"], [_s, _s[:500] + "x" + _s[500:]], [_s, _s[:500] + "z" + _s[501:] + "q"]],
    examples=[(["pale", "ple"], True), (["pale", "bake"], False)],
    ref=one_edit, brute=one_edit_brute,
)


# ---------------------------------------------------------------- 208-0
def words_with_prefix(words, prefix):
    return [w for w in words if w.startswith(prefix)]


def words_with_prefix_brute(words, prefix):
    out = []
    for w in words:
        if len(w) >= len(prefix) and all(w[i] == prefix[i] for i in range(len(prefix))):
            out.append(w)
    return out


_r = random.Random(2081)
_ws = ["".join(_r.choice("abc") for _ in range(_r.randint(1, 6))) for _ in range(500)]
W14 = dict(
    id="208-0", title="Why a trie?", fn="listWordsWithPrefix",
    params=[["words", "string[]"], ["prefix", "string"]], ret="string[]",
    desc="Return, in their original order, every word in `words` that starts with `prefix` (a word equal to the prefix counts; duplicates in the list are kept). This is the brute-force version of what a trie speeds up.",
    hint="Brute force costs words x prefix length: test each word with startswith. A trie would only walk len(prefix) nodes.",
    notes=["0 <= words.length <= 1000", "words and prefix are non-empty, lowercase letters"],
    tests=[[["cat", "car", "dog", "ca", "cart", "cab"], "ca"], [["cat", "dog"], "x"], [[], "a"], [["a", "a", "ab"], "a"],
           [["apple"], "apple"], [["apple"], "apples"], [["abc", "abd", "ab"], "abc"], [_ws, "ab"], [_ws, "cabc"]],
    examples=[([["cat", "car", "dog", "ca", "cart", "cab"], "ca"], ["cat", "car", "ca", "cart", "cab"]), ([["cat", "dog"], "x"], [])],
    ref=words_with_prefix, brute=words_with_prefix_brute,
)


# ---------------------------------------------------------------- 208-1
class PrefixCounter:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
            node["#"] = node.get("#", 0) + 1

    def countPrefix(self, prefix):
        node = self.root
        for ch in prefix:
            if ch not in node:
                return 0
            node = node[ch]
        return node.get("#", 0)


class PrefixCounterBrute:
    def __init__(self):
        self.words = []

    def insert(self, word):
        self.words.append(word)

    def countPrefix(self, prefix):
        return sum(1 for w in self.words if w.startswith(prefix))


def _d(*calls):
    return {"ops": [c[0] for c in calls], "args": [list(c[1:]) for c in calls]}


_r = random.Random(2082)
_calls = [("PrefixCounter",)]
for _ in range(300):
    _w = "".join(_r.choice("ab") for _ in range(_r.randint(1, 5)))
    _calls.append(("insert", _w) if _r.random() < 0.5 else ("countPrefix", _w))

W15 = dict(
    id="208-1", title="Count words with a prefix", fn="PrefixCounter", kind="design",
    ctor=[],
    methods=[["insert", [["word", "string"]], "void"], ["countPrefix", [["prefix", "string"]], "int"]],
    desc="Design `PrefixCounter`: `insert(word)` adds a non-empty word (the same word may be inserted several times and counts each time), and `countPrefix(prefix)` returns how many inserted words start with the non-empty `prefix`. Each call should cost O(length of its argument).",
    hint="Build a trie and keep a counter on every node; increment it on each node you pass while inserting.",
    tests=[
        _d(("PrefixCounter",), ("insert", "apple"), ("insert", "app"), ("countPrefix", "app"), ("countPrefix", "apple"), ("countPrefix", "b")),
        _d(("PrefixCounter",), ("countPrefix", "a")),
        _d(("PrefixCounter",), ("insert", "a"), ("insert", "a"), ("countPrefix", "a"), ("countPrefix", "aa")),
        _d(("PrefixCounter",), ("insert", "abc"), ("countPrefix", "abcd"), ("countPrefix", "ab"), ("countPrefix", "abc")),
        _d(("PrefixCounter",), ("insert", "cat"), ("insert", "car"), ("insert", "dog"), ("countPrefix", "ca"), ("countPrefix", "c"),
           ("countPrefix", "d"), ("insert", "cab"), ("countPrefix", "ca")),
        _d(("PrefixCounter",), ("insert", "zzz"), ("countPrefix", "z"), ("countPrefix", "zz"), ("countPrefix", "zzz"), ("countPrefix", "zzzz")),
        _d(*_calls),
    ],
    examples=[(_d(("PrefixCounter",), ("insert", "apple"), ("insert", "app"), ("countPrefix", "app"), ("countPrefix", "apple"), ("countPrefix", "b")),
               [None, None, None, 2, 1, 0])],
    ref=PrefixCounter, brute=PrefixCounterBrute,
)


# ---------------------------------------------------------------- 211-0
def matches_pattern(word, pattern):
    return len(word) == len(pattern) and all(p == "." or p == c for c, p in zip(word, pattern))


def matches_pattern_brute(word, pattern):
    if len(word) != len(pattern):
        return False
    for i in range(len(word)):
        if pattern[i] != "." and pattern[i] != word[i]:
            return False
    return True


W16 = dict(
    id="211-0", title="Match a pattern with '.'", fn="matchesDotPattern",
    params=[["word", "string"], ["pattern", "string"]], ret="bool",
    desc="`pattern` consists of lowercase letters and the character '.', which stands for exactly one arbitrary letter. Return true if `word` has the same length as `pattern` and matches it at every position.",
    hint="Compare the characters position by position; a '.' in the pattern always matches.",
    notes=["0 <= word.length, pattern.length <= 1500"],
    tests=[["bad", "b.d"], ["bad", ".ad"], ["bad", "..."], ["bad", "b.."], ["bad", "ba"], ["bad", "bad."], ["bad", "bat"], ["", ""],
           ["a", "."], ["a" * 1000, "." * 1000], ["a" * 1000, "." * 999 + "b"]],
    examples=[(["bad", "b.d"], True), (["bad", "ba"], False)],
    ref=matches_pattern, brute=matches_pattern_brute,
)


# ---------------------------------------------------------------- 211-1
def common_prefix_words(words):
    if not words:
        return ""
    p = words[0]
    for w in words[1:]:
        i = 0
        while i < len(p) and i < len(w) and p[i] == w[i]:
            i += 1
        p = p[:i]
    return p


def common_prefix_words_brute(words):
    if not words:
        return ""
    best = ""
    for k in range(1, len(words[0]) + 1):
        cand = words[0][:k]
        if all(w.startswith(cand) for w in words):
            best = cand
    return best


W17 = dict(
    id="211-1", title="Common prefix of many words", fn="sharedPrefixOfWords",
    params=[["words", "string[]"]], ret="string",
    desc="Return the longest string that is a prefix of every word in `words`. If `words` is empty or the words share no first letter, return the empty string.",
    hint="Shrink a candidate prefix (start with the first word) against each other word, or walk a trie while a node has exactly one child and is not a word end.",
    notes=["0 <= words.length <= 200", "words are non-empty, lowercase letters"],
    tests=[[["flower", "flow", "flight"]], [["dog", "racecar", "car"]], [[]], [["alone"]], [["abc", "abc", "abc"]], [["ab", "abc", "abcd"]],
           [["abc", "ab", "abd", "a"]], [["x" * 500 + "a", "x" * 500 + "b", "x" * 600]], [["interview", "internet", "interval", "intern"]]],
    examples=[([["flower", "flow", "flight"]], "fl"), ([["dog", "racecar", "car"]], "")],
    ref=common_prefix_words, brute=common_prefix_words_brute,
)


# ---------------------------------------------------------------- 212-0
def count_prefix_paths(board, words):
    m, n = len(board), len(board[0])
    prefixes = set()
    for w in words:
        for k in range(1, len(w) + 1):
            prefixes.add(w[:k])
    total = 0

    def dfs(i, j, cur, seen):
        nonlocal total
        cur += board[i][j]
        if cur not in prefixes:          # prune: no word starts like this
            return
        total += 1
        seen.add((i, j))
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if 0 <= a < m and 0 <= b < n and (a, b) not in seen:
                dfs(a, b, cur, seen)
        seen.discard((i, j))

    for i in range(m):
        for j in range(n):
            dfs(i, j, "", set())
    return total


def count_prefix_paths_brute(board, words):
    m, n = len(board), len(board[0])
    maxlen = max((len(w) for w in words), default=0)
    total = 0

    def dfs(path):
        nonlocal total
        s = "".join(board[a][b] for a, b in path)
        if any(w.startswith(s) for w in words):
            total += 1
        if len(path) == maxlen:
            return
        i, j = path[-1]
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if 0 <= a < m and 0 <= b < n and (a, b) not in path:
                dfs(path + [(a, b)])

    if maxlen:
        for i in range(m):
            for j in range(n):
                dfs([(i, j)])
    return total


W18 = dict(
    id="212-0", title="Prune with a prefix", fn="countPrefixPaths",
    params=[["board", "char[][]"], ["words", "string[]"]], ret="int",
    desc="A path is a sequence of distinct cells of `board` where consecutive cells are adjacent horizontally or vertically (a single cell is a path; different cell sequences are different paths). Return the number of paths whose letters, read in order, form a prefix of at least one word in `words`.",
    hint="No word can start with a string that is not a prefix of any word, so every extension of such a path is wasted work: stop the DFS there. Keep the set of all prefixes of all words.",
    notes=["1 <= board.length, board[0].length <= 6", "1 <= words.length <= 10", "words are non-empty, at most 8 letters, lowercase"],
    tests=[[["ab", "cd"], ["abd"]], [["a"], ["a"]], [["a"], ["b"]], [["aa", "aa"], ["aaa"]],
           [["oaan", "etae", "ihkr", "iflv"], ["oath", "pea", "eat", "rain"]],
           [["abc", "def", "ghi"], ["abe", "dhg", "zz"]], [["ab", "ba"], ["a", "b"]], [["aaa", "aaa", "aaa"], ["aaaa"]],
           [["abca", "bcab", "cabc"], ["abc", "cab", "bca"]]],
    examples=[([["ab", "cd"], ["abd"]], 3), ([["a"], ["b"]], 0)],
    ref=count_prefix_paths, brute=count_prefix_paths_brute,
)


# ---------------------------------------------------------------- 212-1
def word_search(board, word):
    m, n = len(board), len(board[0])

    def dfs(i, j, k):
        if board[i][j] != word[k]:
            return False
        if k == len(word) - 1:
            return True
        c = board[i][j]
        board[i][j] = "#"
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if 0 <= a < m and 0 <= b < n and board[a][b] != "#" and dfs(a, b, k + 1):
                board[i][j] = c
                return True
        board[i][j] = c
        return False

    return any(dfs(i, j, 0) for i in range(m) for j in range(n))


def word_search_brute(board, word):
    m, n = len(board), len(board[0])
    found = [False]

    def walk(path, s):
        if len(s) == len(word):
            if s == word:
                found[0] = True
            return
        i, j = path[-1]
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, j + dj
            if 0 <= a < m and 0 <= b < n and (a, b) not in path:
                walk(path + [(a, b)], s + board[a][b])

    for i in range(m):
        for j in range(n):
            walk([(i, j)], board[i][j])
    return found[0]


W19 = dict(
    id="212-1", title="Find one word in a grid", fn="gridContainsWord",
    params=[["board", "char[][]"], ["word", "string"]], ret="bool",
    desc="Return true if `word` can be spelled by walking through horizontally or vertically adjacent cells of `board`, never using the same cell twice in one walk. The word is non-empty.",
    hint="DFS from every cell, marking the current cell as visited while you explore and restoring it on the way back. Think afterwards about how a trie would share this work for many words.",
    notes=["1 <= board.length, board[0].length <= 6", "1 <= word.length <= 10"],
    tests=[[["ABCE", "SFCS", "ADEE"], "ABCCED"], [["ABCE", "SFCS", "ADEE"], "SEE"], [["ABCE", "SFCS", "ADEE"], "ABCB"], [["A"], "A"], [["A"], "B"],
           [["AB"], "BA"], [["AB"], "ABA"], [["AAAA", "AAAA", "AAAA"], "AAAAAAAB"], [["AAAA", "AAAA", "AAAA"], "AAAAAAAAAA"]],
    examples=[([["ABCE", "SFCS", "ADEE"], "ABCCED"], True), ([["ABCE", "SFCS", "ADEE"], "ABCB"], False)],
    ref=word_search, brute=word_search_brute,
)

PROBLEMS = [W0, W1, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11, W12, W13, W14, W15, W16, W17, W18, W19]
