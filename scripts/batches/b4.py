"""Batch b4: backtracking, DP, tries."""
from lib import *
import random


def _t(*calls):
    return {"ops": [c[0] for c in calls], "args": [list(c[1:]) for c in calls]}


# ------------------------------------------------------------ 78 Subsets
def subsets(nums):
    res = [[]]
    for x in nums:
        res += [s + [x] for s in res]
    return res


def subsets_brute(nums):
    n = len(nums)
    return [[nums[i] for i in range(n) if m >> i & 1] for m in range(1 << n)]


P78 = dict(
    lc=78, title="Subsets", fn="subsets",
    params=[["nums", "int[]"]], ret="int[][]", cmp="unordered2",
    desc="Given an array `nums` of distinct integers, return every possible subset (the power set), including the "
         "empty subset and the full array. The subsets may be returned in any order, and each must appear exactly once.",
    notes=["1 <= nums.length <= 10", "-10 <= nums[i] <= 10", "all elements are distinct"],
    tests=[[[1, 2, 3]], [[0]], [[5]], [[-1, 0, 1]], [[3, 1]], [[1, 2, 3, 4]], [[-10, 10, 0, 7, -3]],
           [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]]],
    examples=[([[1, 2, 3]], [[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]]), ([[0]], [[], [0]])],
    ref=subsets, brute=subsets_brute,
)


# ------------------------------------------------------------ 39 Combination Sum
def combination_sum(candidates, target):
    cs = sorted(candidates)
    res = []

    def go(i, rem, cur):
        if rem == 0:
            res.append(cur[:])
            return
        for j in range(i, len(cs)):
            if cs[j] > rem:
                break
            cur.append(cs[j])
            go(j, rem - cs[j], cur)
            cur.pop()

    go(0, target, [])
    return res


def combination_sum_brute(candidates, target):
    # dp over coins: ways[t] = set of multisets (sorted tuples) reaching t
    ways = [set() for _ in range(target + 1)]
    ways[0].add(())
    for c in candidates:
        for t in range(c, target + 1):
            for w in list(ways[t - c]):
                ways[t].add(tuple(sorted(w + (c,))))
    return [list(w) for w in ways[target]]


P39 = dict(
    lc=39, title="Combination Sum", fn="combinationSum",
    params=[["candidates", "int[]"], ["target", "int"]], ret="int[][]", cmp="unordered2",
    desc="Given an array of distinct positive integers `candidates` and a positive integer `target`, return all "
         "unique combinations of candidates whose sum equals `target`. Each candidate may be used any number of "
         "times, and two combinations are different if the count of some number differs. Order of combinations "
         "and of numbers inside them does not matter.",
    notes=["1 <= candidates.length <= 30", "2 <= candidates[i] <= 40, all distinct", "1 <= target <= 40"],
    tests=[[[2, 3, 6, 7], 7], [[2, 3, 5], 8], [[2], 1], [[7], 7], [[3, 5], 4], [[2, 4, 6], 7],
           [[2, 3, 5, 7], 30], [[5, 3, 2], 10], [[8, 7, 4, 3], 11], [[2, 3, 4, 5, 6, 7, 8, 9], 25]],
    examples=[([[2, 3, 6, 7], 7], [[2, 2, 3], [7]]), ([[2, 3, 5], 8], [[2, 2, 2, 2], [2, 3, 3], [3, 5]]),
              ([[2], 1], [])],
    ref=combination_sum, brute=combination_sum_brute,
)


# ------------------------------------------------------------ 79 Word Search
def exist(board, word):
    R, C = len(board), len(board[0])
    seen = [[False] * C for _ in range(R)]

    def dfs(r, c, k):
        if board[r][c] != word[k]:
            return False
        if k == len(word) - 1:
            return True
        seen[r][c] = True
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and not seen[nr][nc] and dfs(nr, nc, k + 1):
                seen[r][c] = False
                return True
        seen[r][c] = False
        return False

    return any(dfs(r, c, 0) for r in range(R) for c in range(C))


def exist_brute(board, word):
    R, C = len(board), len(board[0])
    stack = [((r, c), frozenset([(r, c)]), 1) for r in range(R) for c in range(C) if board[r][c] == word[0]]
    while stack:
        (r, c), used, k = stack.pop()
        if k == len(word):
            return True
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in used and board[nr][nc] == word[k]:
                stack.append(((nr, nc), used | {(nr, nc)}, k + 1))
    return False


_rw = random.Random(79)
_bigb = ["".join(_rw.choice("ABC") for _ in range(8)) for _ in range(8)]
P79 = dict(
    lc=79, title="Word Search", fn="exist",
    params=[["board", "char[][]"], ["word", "string"]], ret="bool",
    desc="You are given a grid of uppercase letters `board` and a string `word`. Return true if `word` can be "
         "traced through the grid by moving between horizontally or vertically adjacent cells, never using the "
         "same cell twice within one path. Otherwise return false.",
    notes=["1 <= rows, cols <= 8", "1 <= word.length <= 15", "board and word contain only uppercase letters"],
    tests=[
        [["ABCE", "SFCS", "ADEE"], "ABCCED"],
        [["ABCE", "SFCS", "ADEE"], "SEE"],
        [["ABCE", "SFCS", "ADEE"], "ABCB"],
        [["A"], "A"],
        [["A"], "B"],
        [["AB"], "BA"],
        [["AA"], "AAA"],
        [["AAAA", "AAAA", "AAAA"], "AAAAAAAAAAAAB"],
        [["AAAA", "AAAA", "AAAA"], "AAAAAAAAAAAA"],
        [["ABC", "DEF", "GHI"], "ADGHEBCFI"],
        [_bigb, "ABCABCABCA"],
        [_bigb, "CCCCCCCCCCCCCCC"],
    ],
    examples=[([["ABCE", "SFCS", "ADEE"], "ABCCED"], True), ([["ABCE", "SFCS", "ADEE"], "SEE"], True),
              ([["ABCE", "SFCS", "ADEE"], "ABCB"], False)],
    ref=exist, brute=exist_brute,
)


# ------------------------------------------------------------ 70 Climbing Stairs
def climb_stairs(n):
    a, b = 1, 1
    for _ in range(n - 1):
        a, b = b, a + b
    return b


def climb_stairs_brute(n):
    from functools import lru_cache

    @lru_cache(None)
    def f(k):
        if k < 0:
            return 0
        if k == 0:
            return 1
        return f(k - 1) + f(k - 2)

    return f(n)


P70 = dict(
    lc=70, title="Climbing Stairs", fn="climbStairs",
    params=[["n", "int"]], ret="int",
    desc="A staircase has `n` steps. Each move you climb either 1 or 2 steps. Return the number of distinct "
         "sequences of moves that take you exactly to the top.",
    notes=["1 <= n <= 45"],
    tests=[[1], [2], [3], [4], [5], [10], [20], [30], [44], [45]],
    examples=[([2], 2), ([3], 3)],
    ref=climb_stairs, brute=climb_stairs_brute,
)


# ------------------------------------------------------------ 198 House Robber
def rob(nums):
    take, skip = 0, 0
    for x in nums:
        take, skip = skip + x, max(take, skip)
    return max(take, skip)


def rob_brute(nums):
    import sys
    from functools import lru_cache
    sys.setrecursionlimit(10000)

    @lru_cache(None)
    def f(i):
        if i >= len(nums):
            return 0
        return max(nums[i] + f(i + 2), f(i + 1))

    return f(0)


_rr = random.Random(198)
P198 = dict(
    lc=198, title="House Robber", fn="rob",
    params=[["nums", "int[]"]], ret="int",
    desc="Houses stand in a row and `nums[i]` is the money in house `i`. You may not rob two adjacent houses. "
         "Return the maximum total amount you can rob.",
    notes=["1 <= nums.length <= 100", "0 <= nums[i] <= 400"],
    tests=[[[1, 2, 3, 1]], [[2, 7, 9, 3, 1]], [[5]], [[2, 1]], [[0, 0, 0]], [[1, 1, 1, 1, 1]], [[100, 1, 1, 100]],
           [[400, 400, 400]], [[_rr.randint(0, 400) for _ in range(100)]], [[_rr.randint(0, 400) for _ in range(15)]]],
    examples=[([[1, 2, 3, 1]], 4), ([[2, 7, 9, 3, 1]], 12)],
    ref=rob, brute=rob_brute,
)


# ------------------------------------------------------------ 322 Coin Change
def coin_change(coins, amount):
    INF = amount + 1
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return dp[amount] if dp[amount] != INF else -1


def coin_change_brute(coins, amount):
    from collections import deque
    dist = {0: 0}
    q = deque([0])
    while q:
        s = q.popleft()
        for c in coins:
            t = s + c
            if t <= amount and t not in dist:
                dist[t] = dist[s] + 1
                q.append(t)
    return dist.get(amount, -1)


P322 = dict(
    lc=322, title="Coin Change", fn="coinChange",
    params=[["coins", "int[]"], ["amount", "int"]], ret="int",
    desc="Given coin denominations `coins` (each available in unlimited quantity) and a target `amount`, return "
         "the smallest number of coins that sum exactly to `amount`. If it cannot be made, return -1; an amount "
         "of 0 needs 0 coins.",
    notes=["1 <= coins.length <= 12", "1 <= coins[i] <= 2^31 - 1", "0 <= amount <= 10^4"],
    tests=[[[1, 2, 5], 11], [[2], 3], [[1], 0], [[1], 1], [[2], 0], [[186, 419, 83, 408], 6249], [[3, 7], 11],
           [[2, 5, 10, 1], 27], [[5, 10], 7], [[1, 5, 10, 25, 50], 9999], [[7, 13, 29], 10000], [[4, 6], 9999]],
    examples=[([[1, 2, 5], 11], 3), ([[2], 3], -1), ([[1], 0], 0)],
    ref=coin_change, brute=coin_change_brute,
)


# ------------------------------------------------------------ 300 LIS
def length_of_lis(nums):
    from bisect import bisect_left
    tails = []
    for x in nums:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)


def length_of_lis_brute(nums):
    n = len(nums)
    dp = [1] * n
    for i in range(n):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)


_rl = random.Random(300)
P300 = dict(
    lc=300, title="Longest Increasing Subsequence", fn="lengthOfLIS",
    params=[["nums", "int[]"]], ret="int",
    desc="Given an integer array `nums`, return the length of its longest strictly increasing subsequence. A "
         "subsequence keeps the relative order of elements but may skip any of them.",
    notes=["1 <= nums.length <= 2500", "-10^4 <= nums[i] <= 10^4"],
    tests=[[[10, 9, 2, 5, 3, 7, 101, 18]], [[0, 1, 0, 3, 2, 3]], [[7, 7, 7, 7, 7, 7, 7]], [[5]], [[1, 2, 3, 4, 5]],
           [[5, 4, 3, 2, 1]], [[-3, -1, -2, 0, -5, 4]], [[4, 10, 4, 3, 8, 9]],
           [[_rl.randint(-10000, 10000) for _ in range(2000)]], [list(range(-1000, 1000))]],
    examples=[([[10, 9, 2, 5, 3, 7, 101, 18]], 4), ([[0, 1, 0, 3, 2, 3]], 4), ([[7, 7, 7, 7, 7, 7, 7]], 1)],
    ref=length_of_lis, brute=length_of_lis_brute,
)


# ------------------------------------------------------------ 139 Word Break
def word_break(s, wordDict):
    words = set(wordDict)
    lens = sorted({len(w) for w in words})
    dp = [True] + [False] * len(s)
    for i in range(1, len(s) + 1):
        for L in lens:
            if L > i:
                break
            if dp[i - L] and s[i - L:i] in words:
                dp[i] = True
                break
    return dp[len(s)]


def word_break_brute(s, wordDict):
    from functools import lru_cache

    @lru_cache(None)
    def f(i):
        if i == len(s):
            return True
        return any(s.startswith(w, i) and f(i + len(w)) for w in wordDict)

    return f(0)


P139 = dict(
    lc=139, title="Word Break", fn="wordBreak",
    params=[["s", "string"], ["wordDict", "string[]"]], ret="bool",
    desc="Given a string `s` and a list of words `wordDict`, decide whether `s` can be split into a sequence of "
         "one or more dictionary words concatenated together. A dictionary word may be reused any number of times.",
    notes=["1 <= s.length <= 300", "1 <= wordDict.length <= 1000", "1 <= wordDict[i].length <= 20",
           "lowercase letters only; dictionary words are distinct"],
    tests=[["leetcode", ["leet", "code"]], ["applepenapple", ["apple", "pen"]],
           ["catsandog", ["cats", "dog", "sand", "and", "cat"]], ["a", ["a"]], ["a", ["b"]],
           ["aaaaaaa", ["aaaa", "aaa"]], ["aaaaaaab", ["a", "aa", "aaa"]], ["cars", ["car", "ca", "rs"]],
           ["a" * 299 + "b", ["a", "aa", "aaa", "aaaa"]], ["ab" * 100, ["ab", "ba", "aba"]],
           ["abcd", ["a", "abc", "b", "cd"]]],
    examples=[(["leetcode", ["leet", "code"]], True), (["applepenapple", ["apple", "pen"]], True),
              (["catsandog", ["cats", "dog", "sand", "and", "cat"]], False)],
    ref=word_break, brute=word_break_brute,
)


# ------------------------------------------------------------ 416 Partition Equal Subset Sum
def can_partition(nums):
    total = sum(nums)
    if total % 2:
        return False
    half = total // 2
    bits = 1
    mask = (1 << (half + 1)) - 1
    for x in nums:
        bits = (bits | (bits << x)) & mask
    return bool(bits >> half & 1)


def can_partition_brute(nums):
    total = sum(nums)
    sums = {0}
    for x in nums:
        sums |= {s + x for s in sums}
    return any(2 * s == total for s in sums)


_rp = random.Random(416)
P416 = dict(
    lc=416, title="Partition Equal Subset Sum", fn="canPartition",
    params=[["nums", "int[]"]], ret="bool",
    desc="Given an array `nums` of positive integers, determine whether its elements can be divided into two "
         "groups (every element in exactly one group) such that both groups have the same sum.",
    notes=["1 <= nums.length <= 200", "1 <= nums[i] <= 100"],
    tests=[[[1, 5, 11, 5]], [[1, 2, 3, 5]], [[1]], [[2, 2]], [[1, 1, 1]], [[100, 100, 100, 100, 99, 1]],
           [[3, 3, 3, 4, 5]], [[1, 2, 5]], [[_rp.randint(1, 100) for _ in range(200)]],
           [[100] * 199 + [99]], [[_rp.randint(1, 20) * 2 for _ in range(100)] + [1, 1]]],
    examples=[([[1, 5, 11, 5]], True), ([[1, 2, 3, 5]], False)],
    ref=can_partition, brute=can_partition_brute,
)


# ------------------------------------------------------------ 62 Unique Paths
def unique_paths(m, n):
    from math import comb
    return comb(m + n - 2, m - 1)


def unique_paths_brute(m, n):
    dp = [[1] * n for _ in range(m)]
    for i in range(1, m):
        for j in range(1, n):
            dp[i][j] = dp[i - 1][j] + dp[i][j - 1]
    return dp[m - 1][n - 1]


P62 = dict(
    lc=62, title="Unique Paths", fn="uniquePaths",
    params=[["m", "int"], ["n", "int"]], ret="int",
    desc="A robot sits at the top-left corner of an `m x n` grid and wants to reach the bottom-right corner. It "
         "can only move one cell right or one cell down at a time. Return the number of distinct paths it can take.",
    notes=["1 <= m, n <= 100", "the answer fits in a 32-bit signed integer"],
    tests=[[3, 7], [3, 2], [1, 1], [1, 10], [10, 1], [2, 2], [7, 3], [10, 10], [23, 12], [18, 18], [33, 2]],
    examples=[([3, 7], 28), ([3, 2], 3)],
    ref=unique_paths, brute=unique_paths_brute,
)


# ------------------------------------------------------------ 1143 LCS
def lcs(text1, text2):
    prev = [0] * (len(text2) + 1)
    for a in text1:
        cur = [0]
        for j, b in enumerate(text2):
            cur.append(prev[j] + 1 if a == b else max(prev[j + 1], cur[j]))
        prev = cur
    return prev[-1]


def lcs_brute(text1, text2):
    from functools import lru_cache

    @lru_cache(None)
    def f(i, j):
        if i == len(text1) or j == len(text2):
            return 0
        if text1[i] == text2[j]:
            return 1 + f(i + 1, j + 1)
        return max(f(i + 1, j), f(i, j + 1))

    return f(0, 0)


_rc = random.Random(1143)
P1143 = dict(
    lc=1143, title="Longest Common Subsequence", fn="longestCommonSubsequence",
    params=[["text1", "string"], ["text2", "string"]], ret="int",
    desc="Given two strings `text1` and `text2`, return the length of their longest common subsequence: the "
         "longest string that can be obtained from both by deleting some characters without reordering the rest. "
         "Return 0 if they share none.",
    notes=["1 <= text1.length, text2.length <= 1000", "lowercase letters only"],
    tests=[["abcde", "ace"], ["abc", "abc"], ["abc", "def"], ["a", "a"], ["a", "b"], ["bl", "yby"],
           ["abcba", "abcbcba"], ["aaaa", "aa"],
           ["".join(_rc.choice("abcd") for _ in range(400)), "".join(_rc.choice("abcd") for _ in range(400))],
           ["".join(_rc.choice("abcdefgh") for _ in range(30)), "".join(_rc.choice("abcdefgh") for _ in range(30))]],
    examples=[(["abcde", "ace"], 3), (["abc", "abc"], 3), (["abc", "def"], 0)],
    ref=lcs, brute=lcs_brute,
)


# ------------------------------------------------------------ 72 Edit Distance
def min_distance(word1, word2):
    n = len(word2)
    prev = list(range(n + 1))
    for i, a in enumerate(word1, 1):
        cur = [i]
        for j, b in enumerate(word2, 1):
            cur.append(prev[j - 1] if a == b else 1 + min(prev[j - 1], prev[j], cur[j - 1]))
        prev = cur
    return prev[n]


def min_distance_brute(word1, word2):
    from functools import lru_cache

    @lru_cache(None)
    def f(i, j):
        if i == len(word1):
            return len(word2) - j
        if j == len(word2):
            return len(word1) - i
        if word1[i] == word2[j]:
            return f(i + 1, j + 1)
        return 1 + min(f(i + 1, j), f(i, j + 1), f(i + 1, j + 1))

    return f(0, 0)


_re = random.Random(72)
P72 = dict(
    lc=72, title="Edit Distance", fn="minDistance",
    params=[["word1", "string"], ["word2", "string"]], ret="int",
    desc="Given two strings `word1` and `word2`, return the minimum number of single-character operations needed "
         "to turn `word1` into `word2`. The allowed operations are inserting a character, deleting a character, "
         "and replacing a character with another.",
    notes=["0 <= word1.length, word2.length <= 500", "lowercase letters only"],
    tests=[["horse", "ros"], ["intention", "execution"], ["", ""], ["", "abc"], ["abc", ""], ["abc", "abc"],
           ["a", "b"], ["kitten", "sitting"], ["abcdef", "azced"],
           ["".join(_re.choice("abc") for _ in range(250)), "".join(_re.choice("abc") for _ in range(230))],
           ["".join(_re.choice("abcd") for _ in range(25)), "".join(_re.choice("abcd") for _ in range(20))]],
    examples=[(["horse", "ros"], 3), (["intention", "execution"], 5)],
    ref=min_distance, brute=min_distance_brute,
)


# ------------------------------------------------------------ 208 Trie
class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True

    def search(self, word):
        node = self.root
        for ch in word:
            if ch not in node:
                return False
            node = node[ch]
        return "$" in node

    def startsWith(self, prefix):
        node = self.root
        for ch in prefix:
            if ch not in node:
                return False
            node = node[ch]
        return True


class TrieBrute:
    def __init__(self):
        self.words = set()

    def insert(self, word):
        self.words.add(word)

    def search(self, word):
        return word in self.words

    def startsWith(self, prefix):
        return any(w.startswith(prefix) for w in self.words)


_rt = random.Random(208)
_trie_big = [("Trie",)]
_wl = ["".join(_rt.choice("abc") for _ in range(_rt.randint(1, 6))) for _ in range(150)]
for _w in _wl[:60]:
    _trie_big.append(("insert", _w))
for _w in _wl:
    _trie_big.append(("search", _w))
    _trie_big.append(("startsWith", _w[:_rt.randint(1, len(_w))]))

P208 = dict(
    lc=208, title="Implement Trie (Prefix Tree)", fn="Trie", kind="design",
    ctor=[],
    methods=[["insert", [["word", "string"]], "void"], ["search", [["word", "string"]], "bool"],
             ["startsWith", [["prefix", "string"]], "bool"]],
    desc="Implement a prefix tree. `insert(word)` stores a word, `search(word)` returns true only if exactly that "
         "word was inserted earlier, and `startsWith(prefix)` returns true if any inserted word begins with "
         "`prefix`.",
    notes=["1 <= word.length, prefix.length <= 2000", "lowercase letters only"],
    tests=[
        _t(("Trie",), ("insert", "apple"), ("search", "apple"), ("search", "app"), ("startsWith", "app"),
           ("insert", "app"), ("search", "app")),
        _t(("Trie",), ("search", "a"), ("startsWith", "a")),
        _t(("Trie",), ("insert", "a"), ("search", "a"), ("startsWith", "a"), ("search", "ab"), ("startsWith", "ab")),
        _t(("Trie",), ("insert", "hello"), ("insert", "help"), ("insert", "hero"), ("startsWith", "he"),
           ("startsWith", "hel"), ("search", "hel"), ("search", "help"), ("startsWith", "hex"), ("search", "hero")),
        _t(("Trie",), ("insert", "abc"), ("insert", "abc"), ("search", "abc"), ("startsWith", "abcd"),
           ("startsWith", "b")),
        _t(("Trie",), ("insert", "zebra"), ("search", "zebr"), ("startsWith", "zebra"), ("startsWith", "zebras"),
           ("insert", "zebr"), ("search", "zebr")),
        _t(*_trie_big),
    ],
    examples=[(_t(("Trie",), ("insert", "apple"), ("search", "apple"), ("search", "app"), ("startsWith", "app"),
                  ("insert", "app"), ("search", "app")),
               [None, None, True, False, True, None, True])],
    ref=Trie, brute=TrieBrute,
)


# ------------------------------------------------------------ 211 WordDictionary
class WordDictionary:
    def __init__(self):
        self.root = {}

    def addWord(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True

    def search(self, word):
        def go(node, i):
            if i == len(word):
                return "$" in node
            ch = word[i]
            if ch == ".":
                return any(k != "$" and go(v, i + 1) for k, v in node.items())
            return ch in node and go(node[ch], i + 1)

        return go(self.root, 0)


class WordDictionaryBrute:
    def __init__(self):
        self.words = []

    def addWord(self, word):
        self.words.append(word)

    def search(self, word):
        return any(len(w) == len(word) and all(p == "." or p == c for p, c in zip(word, w)) for w in self.words)


_rd = random.Random(211)
_wd_big = [("WordDictionary",)]
_dw = ["".join(_rd.choice("abc") for _ in range(_rd.randint(1, 6))) for _ in range(60)]
for _w in _dw:
    _wd_big.append(("addWord", _w))
for _ in range(150):
    _base = _rd.choice(_dw) if _rd.random() < 0.6 else "".join(_rd.choice("abc") for _ in range(_rd.randint(1, 6)))
    _pat = "".join("." if _rd.random() < 0.35 else ch for ch in _base)
    _wd_big.append(("search", _pat))

PWD = dict(
    lc=211, title="Design Add and Search Words Data Structure", fn="WordDictionary", kind="design",
    ctor=[],
    methods=[["addWord", [["word", "string"]], "void"], ["search", [["word", "string"]], "bool"]],
    desc="Design a dictionary of words. `addWord(word)` stores a word. `search(word)` returns true if some stored "
         "word matches `word` in full, where the character `.` in the query stands for any single letter.",
    notes=["1 <= word.length <= 25", "addWord words are lowercase letters; search queries are lowercase letters or `.`"],
    tests=[
        _t(("WordDictionary",), ("addWord", "bad"), ("addWord", "dad"), ("addWord", "mad"), ("search", "pad"),
           ("search", "bad"), ("search", ".ad"), ("search", "b..")),
        _t(("WordDictionary",), ("search", "a"), ("search", ".")),
        _t(("WordDictionary",), ("addWord", "a"), ("search", "."), ("search", "a"), ("search", ".."), ("search", "b")),
        _t(("WordDictionary",), ("addWord", "at"), ("addWord", "and"), ("addWord", "an"), ("addWord", "add"),
           ("search", "a"), ("search", ".at"), ("search", "an."), ("search", "a.d"), ("search", "b."),
           ("search", "a.d."), ("search", "..."), ("search", "..")),
        _t(("WordDictionary",), ("addWord", "abc"), ("search", "ab"), ("search", "abcd"), ("search", "a.c"),
           ("search", "..."), ("search", "...."), ("search", "abc")),
        _t(("WordDictionary",), ("addWord", "hello"), ("search", "h.l.o"), ("search", "....."), ("search", "h...."),
           ("search", "hell."), ("search", "hellos"), ("search", "x....")),
        _t(*_wd_big),
    ],
    examples=[(_t(("WordDictionary",), ("addWord", "bad"), ("addWord", "dad"), ("addWord", "mad"), ("search", "pad"),
                  ("search", "bad"), ("search", ".ad"), ("search", "b..")),
               [None, None, None, None, False, True, True, True])],
    ref=WordDictionary, brute=WordDictionaryBrute,
)


# ------------------------------------------------------------ 212 Word Search II
def find_words(board, words):
    R, C = len(board), len(board[0])
    root = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {})
        node["$"] = w
    found = []

    def dfs(r, c, parent):
        ch = board[r][c]
        node = parent[ch]
        if "$" in node:
            found.append(node.pop("$"))
        board[r][c] = "#"
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and board[nr][nc] in node:
                dfs(nr, nc, node)
        board[r][c] = ch
        if not node:
            del parent[ch]

    for r in range(R):
        for c in range(C):
            if board[r][c] in root:
                dfs(r, c, root)
    return found


def find_words_brute(board, words):
    R, C = len(board), len(board[0])

    def has(word):
        def go(r, c, k, used):
            if board[r][c] != word[k]:
                return False
            if k == len(word) - 1:
                return True
            used = used | {(r, c)}
            return any(0 <= nr < R and 0 <= nc < C and (nr, nc) not in used and go(nr, nc, k + 1, used)
                       for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)))

        return any(go(r, c, 0, frozenset()) for r in range(R) for c in range(C))

    return [w for w in words if has(w)]


_rf = random.Random(212)
_fb = ["".join(_rf.choice("abc") for _ in range(10)) for _ in range(10)]
_fw = sorted({"".join(_rf.choice("abc") for _ in range(_rf.randint(2, 6))) for _ in range(40)})
_fb2 = ["".join(_rf.choice("abcdef") for _ in range(30)) for _ in range(30)]
_fw2 = sorted({"".join(_rf.choice("abcdef") for _ in range(_rf.randint(3, 4))) for _ in range(120)})
P212 = dict(
    lc=212, title="Word Search II", fn="findWords",
    params=[["board", "char[][]"], ["words", "string[]"]], ret="string[]", cmp="unordered",
    desc="You are given a grid of lowercase letters `board` and a list of distinct `words`. Return every word from "
         "the list that can be traced in the grid by moving between horizontally or vertically adjacent cells, "
         "without reusing a cell inside one word's path. The result may be in any order and may be empty.",
    notes=["1 <= rows, cols <= 30", "0 <= words.length <= 300", "1 <= words[i].length <= 10",
           "lowercase letters only; all words are distinct"],
    tests=[
        [["oaan", "etae", "ihkr", "iflv"], ["oath", "pea", "eat", "rain"]],
        [["ab", "cd"], ["abcb"]],
        [["a"], ["a"]],
        [["a"], ["b"]],
        [["ab"], ["ab", "ba", "a", "b", "aba"]],
        [["aa", "aa"], ["aaaa", "aaaaa", "aa"]],
        [["abc", "def", "ghi"], ["abcfedghi", "adg", "beh", "cfi", "aei", "xyz", "abe"]],
        [["ab", "cd"], []],
        [_fb, _fw],
        [_fb2, _fw2],
    ],
    examples=[([["oaan", "etae", "ihkr", "iflv"], ["oath", "pea", "eat", "rain"]], ["eat", "oath"]),
              ([["ab", "cd"], ["abcb"]], [])],
    ref=find_words, brute=find_words_brute,
)

PROBLEMS = [P78, P39, P79, P70, P198, P322, P300, P139, P416, P62, P1143, P72, P208, PWD, P212]
