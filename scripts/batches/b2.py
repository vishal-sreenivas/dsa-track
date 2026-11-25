"""Batch b2: linked lists, stacks, binary trees, LRU, codec."""
import random
from lib import *   # TreeNode, ListNode, tree_to_arr, arr_to_tree, ...


# ------------------------------------------------------------------ test-building helpers (not part of refs)
def rtree(n, seed, lo=-1000, hi=1000, unique=False):
    r = random.Random(seed)
    vals = r.sample(range(lo, hi + 1), n) if unique else [r.randint(lo, hi) for _ in range(n)]
    root = TreeNode(vals[0])
    slots = [(root, 0), (root, 1)]
    for v in vals[1:]:
        i = r.randrange(len(slots))
        slots[i], slots[-1] = slots[-1], slots[i]
        node, side = slots.pop()
        nn = TreeNode(v)
        if side == 0:
            node.left = nn
        else:
            node.right = nn
        slots += [(nn, 0), (nn, 1)]
    return tree_to_arr(root)


def skew(vals, side):
    root = TreeNode(vals[0])
    cur = root
    for v in vals[1:]:
        nn = TreeNode(v)
        if side == 0:
            cur.left = nn
        else:
            cur.right = nn
        cur = nn
    return tree_to_arr(root)


def bst_arr(vals):
    root = TreeNode(vals[0])
    for v in vals[1:]:
        cur = root
        while True:
            if v < cur.val:
                if cur.left is None:
                    cur.left = TreeNode(v)
                    break
                cur = cur.left
            else:
                if cur.right is None:
                    cur.right = TreeNode(v)
                    break
                cur = cur.right
    return tree_to_arr(root)


def orders(arr):
    root = arr_to_tree(arr)
    pre, st = [], [root]
    while st:
        n = st.pop()
        pre.append(n.val)
        if n.right:
            st.append(n.right)
        if n.left:
            st.append(n.left)
    ino, st, cur = [], [], root
    while st or cur:
        while cur:
            st.append(cur)
            cur = cur.left
        cur = st.pop()
        ino.append(cur.val)
        cur = cur.right
    return pre, ino


def tree_vals(arr):
    return [v for v in arr if v is not None]


# ================================================================== 206 Reverse Linked List
def reverse_list(head):
    prev = None
    while head:
        nxt = head.next
        head.next = prev
        prev, head = head, nxt
    return prev


def reverse_list_brute(head):
    vals = []
    while head:
        vals.append(head.val)
        head = head.next
    out = None
    for v in vals:
        out = ListNode(v, out)
    return out


P206 = dict(
    lc=206, title="Reverse Linked List", fn="reverseList",
    params=[["head", "ListNode"]], ret="ListNode",
    desc="Given the head of a singly linked list, reverse the order of its nodes and return the head of the "
         "reversed list. If the list is empty, return an empty list.",
    notes=["0 <= number of nodes <= 5000", "-5000 <= Node.val <= 5000", "Try both an iterative and a recursive solution"],
    tests=[[[1, 2, 3, 4, 5]], [[1, 2]], [[]], [[7]], [[1, 1, 1]], [[-3, 0, 3, -5000, 5000]],
           [list(range(-500, 500))]],
    examples=[([[1, 2, 3, 4, 5]], [5, 4, 3, 2, 1]), ([[1, 2]], [2, 1]), ([[]], [])],
    ref=reverse_list, brute=reverse_list_brute,
)


# ================================================================== 141 Linked List Cycle
def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False


def has_cycle_brute(head):
    seen = set()
    while head:
        if id(head) in seen:
            return True
        seen.add(id(head))
        head = head.next
    return False


P141 = dict(
    lc=141, title="Linked List Cycle", fn="hasCycle",
    params=[["head", "ListNodeCycle"]], ret="bool",
    desc="You are given the head of a singly linked list whose last node may point back to some earlier node, "
         "forming a cycle. Return `true` if following `next` pointers from `head` can go on forever (the list "
         "contains a cycle), otherwise `false`. In the test input the list is given as `[values, pos]`, where the "
         "tail links to index `pos`, and `pos = -1` means there is no cycle.",
    notes=["0 <= number of nodes <= 10^4", "Aim for O(1) extra memory"],
    tests=[[[[3, 2, 0, -4], 1]], [[[1, 2], 0]], [[[1], -1]], [[[], -1]], [[[1], 0]], [[[1, 2, 3, 4, 5], -1]],
           [[[1, 2, 3, 4, 5], 4]], [[list(range(1000)), 500]], [[list(range(1000)), -1]], [[list(range(1000)), 999]]],
    examples=[([[[3, 2, 0, -4], 1]], True), ([[[1, 2], 0]], True), ([[[1], -1]], False)],
    ref=has_cycle, brute=has_cycle_brute,
)


# ================================================================== 146 LRU Cache
class LRUCache:
    def __init__(self, capacity):
        from collections import OrderedDict
        self.cap, self.d = capacity, OrderedDict()

    def get(self, key):
        if key not in self.d:
            return -1
        self.d.move_to_end(key)
        return self.d[key]

    def put(self, key, value):
        if key in self.d:
            self.d.move_to_end(key)
        self.d[key] = value
        if len(self.d) > self.cap:
            self.d.popitem(last=False)


class LRUCacheBrute:
    def __init__(self, capacity):
        self.cap, self.items = capacity, []   # least recent first

    def get(self, key):
        for i, (k, v) in enumerate(self.items):
            if k == key:
                self.items.append(self.items.pop(i))
                return v
        return -1

    def put(self, key, value):
        for i, (k, v) in enumerate(self.items):
            if k == key:
                self.items.pop(i)
                break
        self.items.append((key, value))
        if len(self.items) > self.cap:
            self.items.pop(0)


def _t(*calls):
    return {"ops": [c[0] for c in calls], "args": [list(c[1:]) for c in calls]}


def _lru_rand(seed, cap, keys, nops):
    r = random.Random(seed)
    calls = [("LRUCache", cap)]
    for _ in range(nops):
        if r.random() < 0.5:
            calls.append(("put", r.randint(0, keys), r.randint(0, 10 ** 5)))
        else:
            calls.append(("get", r.randint(0, keys)))
    return _t(*calls)


P146 = dict(
    lc=146, title="LRU Cache", fn="LRUCache", kind="design",
    ctor=[["capacity", "int"]],
    methods=[["get", [["key", "int"]], "int"], ["put", [["key", "int"], ["value", "int"]], "void"]],
    desc="Design a cache with a fixed `capacity` that discards the least recently used key when it overflows. "
         "`get(key)` returns the stored value or -1 if absent, and counts as a use; `put(key, value)` inserts or "
         "updates the key (also a use) and, if the size now exceeds `capacity`, evicts the least recently used key. "
         "Both operations must run in O(1) average time.",
    notes=["1 <= capacity <= 3000", "0 <= key <= 10^4", "0 <= value <= 10^5", "At most 2*10^5 calls"],
    tests=[
        _t(("LRUCache", 2), ("put", 1, 1), ("put", 2, 2), ("get", 1), ("put", 3, 3), ("get", 2), ("put", 4, 4),
           ("get", 1), ("get", 3), ("get", 4)),
        _t(("LRUCache", 1), ("put", 2, 1), ("get", 2), ("put", 3, 2), ("get", 2), ("get", 3)),
        _t(("LRUCache", 2), ("get", 2), ("put", 2, 6), ("get", 1), ("put", 1, 5), ("put", 1, 2), ("get", 1), ("get", 2)),
        _t(("LRUCache", 3), ("put", 1, 1), ("put", 2, 2), ("put", 3, 3), ("get", 1), ("put", 4, 4), ("get", 2), ("get", 3)),
        _t(("LRUCache", 2), ("put", 1, 1), ("put", 1, 9), ("get", 1), ("put", 2, 2), ("put", 3, 3), ("get", 1)),
        _t(("LRUCache", 2), ("get", 5), ("get", 6)),
        _t(("LRUCache", 2), ("put", 1, 1), ("put", 2, 2), ("get", 1), ("put", 2, 20), ("put", 3, 3), ("get", 1),
           ("get", 2), ("get", 3)),
        _t(("LRUCache", 3), ("put", 1, 1), ("put", 2, 2), ("put", 3, 3), ("put", 1, 10), ("put", 4, 4), ("get", 2),
           ("get", 1), ("get", 3), ("get", 4)),
        _lru_rand(1, 5, 12, 40),
        _lru_rand(2, 20, 60, 800),
        _lru_rand(3, 300, 600, 1500),
    ],
    examples=[(_t(("LRUCache", 2), ("put", 1, 1), ("put", 2, 2), ("get", 1), ("put", 3, 3), ("get", 2), ("put", 4, 4),
                  ("get", 1), ("get", 3), ("get", 4)),
               [None, None, None, 1, None, -1, None, -1, 3, 4])],
    ref=LRUCache, brute=LRUCacheBrute,
)


# ================================================================== 23 Merge k Sorted Lists
def merge_k_lists(lists):
    import heapq
    h = []
    for i, node in enumerate(lists):
        if node:
            h.append((node.val, i, node))
    heapq.heapify(h)
    dummy = tail = ListNode(0)
    while h:
        _, i, node = heapq.heappop(h)
        tail.next = node
        tail = node
        if node.next:
            heapq.heappush(h, (node.next.val, i, node.next))
    tail.next = None
    return dummy.next


def merge_k_lists_brute(lists):
    vals = []
    for node in lists:
        while node:
            vals.append(node.val)
            node = node.next
    vals.sort()
    out = None
    for v in reversed(vals):
        out = ListNode(v, out)
    return out


def _klists(seed, k, maxlen):
    r = random.Random(seed)
    return [sorted(r.randint(-10 ** 4, 10 ** 4) for _ in range(r.randint(0, maxlen))) for _ in range(k)]


P23 = dict(
    lc=23, title="Merge k Sorted Lists", fn="mergeKLists",
    params=[["lists", "ListNode[]"]], ret="ListNode",
    desc="You are given an array `lists` of `k` singly linked lists, each sorted in non-decreasing order. Merge "
         "them into one sorted linked list and return its head. Some lists, or the whole array, may be empty.",
    notes=["0 <= k <= 10^4", "0 <= length of each list <= 500", "-10^4 <= Node.val <= 10^4",
           "Total number of nodes is at most 10^4"],
    tests=[[[[1, 4, 5], [1, 3, 4], [2, 6]]], [[]], [[[]]], [[[], [], []]], [[[], [5], []]], [[[1], [1], [1]]],
           [[[-5, -3, 0], [-4, 2], [10]]], [[[1, 2, 3], [4, 5, 6]]], [_klists(7, 20, 40)], [_klists(8, 60, 20)]],
    examples=[([[[1, 4, 5], [1, 3, 4], [2, 6]]], [1, 1, 2, 3, 4, 4, 5, 6]), ([[]], []), ([[[]]], [])],
    ref=merge_k_lists, brute=merge_k_lists_brute,
)


# ================================================================== 20 Valid Parentheses
def is_valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    st = []
    for c in s:
        if c in pairs:
            if not st or st.pop() != pairs[c]:
                return False
        else:
            st.append(c)
    return not st


def is_valid_brute(s):
    prev = None
    while prev != s:
        prev = s
        s = s.replace("()", "").replace("[]", "").replace("{}", "")
    return s == ""


def _rand_brackets(seed, n):
    r = random.Random(seed)
    pairs = ["()", "[]", "{}"]
    out, st = [], []
    for _ in range(n):
        if st and r.random() < 0.5:
            out.append(st.pop())
        else:
            p = r.choice(pairs)
            out.append(p[0])
            st.append(p[1])
    while st:
        out.append(st.pop())
    return "".join(out)


_rb = _rand_brackets(5, 1000)
P20 = dict(
    lc=20, title="Valid Parentheses", fn="isValid",
    params=[["s", "string"]], ret="bool",
    desc="Given a string `s` consisting only of the characters `(`, `)`, `[`, `]`, `{` and `}`, decide whether it is "
         "valid. A string is valid when every opening bracket is closed by a bracket of the same kind, and "
         "brackets are closed in the correct order. The empty string counts as valid.",
    notes=["0 <= s.length <= 10^4", "s contains only ()[]{}"],
    tests=[["()"], ["()[]{}"], ["(]"], ["([)]"], ["{[]}"], [""], ["("], [")"], ["((("], ["(" * 500 + ")" * 500],
           ["(" * 500 + ")" * 499 + "]"], ["{[()]}[]({})"], ["{[(])}"], [_rb], [_rb[:-1] + "("], ["]["]],
    examples=[(["()"], True), (["()[]{}"], True), (["(]"], False)],
    ref=is_valid, brute=is_valid_brute,
)


# ================================================================== 739 Daily Temperatures
def daily_temperatures(temperatures):
    n = len(temperatures)
    ans = [0] * n
    st = []
    for i, t in enumerate(temperatures):
        while st and temperatures[st[-1]] < t:
            j = st.pop()
            ans[j] = i - j
        st.append(i)
    return ans


def daily_temperatures_brute(temperatures):
    n = len(temperatures)
    ans = []
    for i in range(n):
        d = 0
        for j in range(i + 1, n):
            if temperatures[j] > temperatures[i]:
                d = j - i
                break
        ans.append(d)
    return ans


_r = random.Random(11)
P739 = dict(
    lc=739, title="Daily Temperatures", fn="dailyTemperatures",
    params=[["temperatures", "int[]"]], ret="int[]",
    desc="Given an array `temperatures` of daily temperatures, return an array `answer` where `answer[i]` is the "
         "number of days you must wait after day `i` to see a strictly warmer temperature. If no later day is "
         "warmer, `answer[i]` is 0.",
    notes=["1 <= temperatures.length <= 10^5", "30 <= temperatures[i] <= 100"],
    tests=[[[73, 74, 75, 71, 69, 72, 76, 73]], [[30, 40, 50, 60]], [[30, 60, 90]], [[50]], [[60, 60, 60]],
           [[90, 80, 70, 60, 50]], [[70, 71, 70, 71, 70, 71]], [list(range(30, 101)) * 2],
           [[_r.randint(30, 100) for _ in range(2000)]], [list(range(100, 29, -1)) * 20]],
    examples=[([[73, 74, 75, 71, 69, 72, 76, 73]], [1, 1, 4, 2, 1, 1, 0, 0]), ([[30, 40, 50, 60]], [1, 1, 1, 0]),
              ([[30, 60, 90]], [1, 1, 0])],
    ref=daily_temperatures, brute=daily_temperatures_brute,
)


# ================================================================== 84 Largest Rectangle in Histogram
def largest_rectangle_area(heights):
    st = []   # indices with increasing heights
    best = 0
    n = len(heights)
    for i in range(n + 1):
        h = heights[i] if i < n else 0
        while st and heights[st[-1]] >= h:
            height = heights[st.pop()]
            left = st[-1] if st else -1
            best = max(best, height * (i - left - 1))
        st.append(i)
    return best


def largest_rectangle_area_brute(heights):
    n = len(heights)
    best = 0
    for i in range(n):
        m = heights[i]
        for j in range(i, n):
            m = min(m, heights[j])
            best = max(best, m * (j - i + 1))
    return best


_r = random.Random(21)
P84 = dict(
    lc=84, title="Largest Rectangle in Histogram", fn="largestRectangleArea",
    params=[["heights", "int[]"]], ret="int",
    desc="You are given an array `heights` describing a histogram of bars, each of width 1. Return the area of the "
         "largest rectangle that fits entirely inside the histogram, where the rectangle must be formed from "
         "consecutive bars.",
    notes=["1 <= heights.length <= 10^5", "0 <= heights[i] <= 10^4"],
    tests=[[[2, 1, 5, 6, 2, 3]], [[2, 4]], [[5]], [[0]], [[0, 0, 0]], [[3, 3, 3, 3]], [[1, 2, 3, 4, 5]],
           [[5, 4, 3, 2, 1]], [[2, 1, 2]], [[6, 2, 5, 4, 5, 1, 6]],
           [[_r.randint(0, 10000) for _ in range(2000)]], [[10000] * 2000], [list(range(1, 2001))]],
    examples=[([[2, 1, 5, 6, 2, 3]], 10), ([[2, 4]], 4)],
    ref=largest_rectangle_area, brute=largest_rectangle_area_brute,
)


# ================================================================== 104 Maximum Depth of Binary Tree
def max_depth(root):
    if root is None:
        return 0
    depth = 0
    level = [root]
    while level:
        depth += 1
        level = [c for n in level for c in (n.left, n.right) if c]
    return depth


def max_depth_brute(root):
    if root is None:
        return 0
    return 1 + max(max_depth_brute(root.left), max_depth_brute(root.right))


P104 = dict(
    lc=104, title="Maximum Depth of Binary Tree", fn="maxDepth",
    params=[["root", "TreeNode"]], ret="int",
    desc="Return the maximum depth of a binary tree: the number of nodes along the longest path from the root "
         "down to the farthest leaf. An empty tree has depth 0.",
    notes=["0 <= number of nodes <= 10^4", "-100 <= Node.val <= 100"],
    tests=[[[3, 9, 20, None, None, 15, 7]], [[1, None, 2]], [[]], [[0]], [[1, 2, 3, 4, None, None, 5]],
           [[1, 2, None, 3, None, 4, None, 5]], [skew(list(range(400)), 0)], [skew(list(range(400)), 1)],
           [rtree(1000, 3, -100, 100)]],
    examples=[([[3, 9, 20, None, None, 15, 7]], 3), ([[1, None, 2]], 2)],
    ref=max_depth, brute=max_depth_brute,
)


# ================================================================== 102 Binary Tree Level Order Traversal
def level_order(root):
    if root is None:
        return []
    res, level = [], [root]
    while level:
        res.append([n.val for n in level])
        level = [c for n in level for c in (n.left, n.right) if c]
    return res


def level_order_brute(root):
    levels = {}

    def dfs(n, d):
        if n is None:
            return
        levels.setdefault(d, []).append(n.val)
        dfs(n.left, d + 1)
        dfs(n.right, d + 1)

    dfs(root, 0)
    return [levels[d] for d in sorted(levels)]


P102 = dict(
    lc=102, title="Binary Tree Level Order Traversal", fn="levelOrder",
    params=[["root", "TreeNode"]], ret="int[][]", cmp="exact",
    desc="Given the root of a binary tree, return its node values grouped by depth: one list per level, from the "
         "root level downwards, each listed left to right. An empty tree gives an empty list.",
    notes=["0 <= number of nodes <= 2000", "-1000 <= Node.val <= 1000"],
    tests=[[[3, 9, 20, None, None, 15, 7]], [[1]], [[]], [[1, 2, 3, 4, 5, 6, 7]], [[1, None, 2, None, 3]],
           [[1, 2, None, 3, None, 4]], [[1, 2, 3, None, 4, 5]], [[5, 5, 5, 5, 5]], [rtree(1000, 4)],
           [skew(list(range(-200, 200)), 0)]],
    examples=[([[3, 9, 20, None, None, 15, 7]], [[3], [9, 20], [15, 7]]), ([[1]], [[1]]), ([[]], [])],
    ref=level_order, brute=level_order_brute,
)


# ================================================================== 98 Validate Binary Search Tree
def is_valid_bst(root):
    if root is None:
        return True
    st = [(root, None, None)]
    while st:
        n, lo, hi = st.pop()
        if (lo is not None and n.val <= lo) or (hi is not None and n.val >= hi):
            return False
        if n.left:
            st.append((n.left, lo, n.val))
        if n.right:
            st.append((n.right, n.val, hi))
    return True


def is_valid_bst_brute(root):
    vals = []

    def inorder(n):
        if n:
            inorder(n.left)
            vals.append(n.val)
            inorder(n.right)

    inorder(root)
    return all(vals[i] < vals[i + 1] for i in range(len(vals) - 1))


_bv = random.Random(31).sample(range(-5000, 5000), 1000)
_big_bst = bst_arr(_bv)
_bad = list(_big_bst)
_idx = [i for i, v in enumerate(_bad) if v is not None]
_bad[_idx[len(_idx) // 2]] = _bad[0]          # duplicate the root value somewhere inside
P98 = dict(
    lc=98, title="Validate Binary Search Tree", fn="isValidBST",
    params=[["root", "TreeNode"]], ret="bool",
    desc="Given the root of a binary tree, determine whether it is a valid binary search tree. In a valid BST, "
         "every node's left subtree holds only strictly smaller values, every node's right subtree holds only "
         "strictly larger values, and both subtrees are themselves valid BSTs. An empty tree is valid.",
    notes=["0 <= number of nodes <= 10^4", "-2^31 <= Node.val <= 2^31 - 1"],
    tests=[[[2, 1, 3]], [[5, 1, 4, None, None, 3, 6]], [[]], [[2147483647]], [[-2147483648]], [[2, 2, 2]],
           [[1, 1]], [[1, None, 1]], [[0, -1]], [[5, 4, 6, None, None, 3, 7]], [[10, 5, 15, None, None, 6, 20]],
           [[-2147483648, None, 2147483647]], [[2147483647, 2147483647]], [[2147483647, -2147483648]],
           [[3, 1, 5, 0, 2, 4, 6]], [[3, 1, 5, 0, 2, 4, 6, None, None, None, 3]], [_big_bst], [_bad],
           [bst_arr(list(range(500)))], [skew(list(range(500, 0, -1)), 0)]],
    examples=[([[2, 1, 3]], True), ([[5, 1, 4, None, None, 3, 6]], False)],
    ref=is_valid_bst, brute=is_valid_bst_brute,
)


# ================================================================== 230 Kth Smallest Element in a BST
def kth_smallest(root, k):
    st, cur = [], root
    while st or cur:
        while cur:
            st.append(cur)
            cur = cur.left
        cur = st.pop()
        k -= 1
        if k == 0:
            return cur.val
        cur = cur.right


def kth_smallest_brute(root, k):
    vals = []

    def collect(n):
        if n:
            vals.append(n.val)
            collect(n.left)
            collect(n.right)

    collect(root)
    return sorted(vals)[k - 1]


_kv = random.Random(41).sample(range(0, 10001), 1000)
P230 = dict(
    lc=230, title="Kth Smallest Element in a BST", fn="kthSmallest",
    params=[["root", "TreeNode"], ["k", "int"]], ret="int",
    desc="Given the root of a binary search tree and an integer `k`, return the `k`-th smallest value stored in "
         "the tree, counting from 1. All values in the tree are distinct.",
    notes=["1 <= k <= number of nodes <= 10^4", "0 <= Node.val <= 10^4", "The tree is a valid BST"],
    tests=[[[3, 1, 4, None, 2], 1], [[5, 3, 6, 2, 4, None, None, 1], 3], [[1], 1], [[2, 1], 2], [[2, 1, 3], 3],
           [[2, 1, 3], 2], [bst_arr(list(range(300))), 300], [skew(list(range(300, 0, -1)), 0), 1],
           [bst_arr(_kv), 1], [bst_arr(_kv), 1000], [bst_arr(_kv), 500], [bst_arr(_kv), 777]],
    examples=[([[3, 1, 4, None, 2], 1], 1), ([[5, 3, 6, 2, 4, None, None, 1], 3], 3)],
    ref=kth_smallest, brute=kth_smallest_brute,
)


# ================================================================== 236 Lowest Common Ancestor of a Binary Tree
def lowest_common_ancestor(root, p, q):
    parent = {root: None}
    st = [root]
    while st:
        n = st.pop()
        for c in (n.left, n.right):
            if c:
                parent[c] = n
                st.append(c)
    byval = {n.val: n for n in parent}
    ancestors = set()
    cur = byval[p]
    while cur:
        ancestors.add(cur)
        cur = parent[cur]
    cur = byval[q]
    while cur not in ancestors:
        cur = parent[cur]
    return cur.val


def lowest_common_ancestor_brute(root, p, q):
    def path(n, target):
        if n is None:
            return None
        if n.val == target:
            return [n.val]
        for c in (n.left, n.right):
            r = path(c, target)
            if r is not None:
                return [n.val] + r
        return None

    a, b = path(root, p), path(root, q)
    i = 0
    while i < len(a) and i < len(b) and a[i] == b[i]:
        i += 1
    return a[i - 1]


def _lca_case(seed, n):
    arr = rtree(n, seed, -5000, 5000, unique=True)
    r = random.Random(seed + 1000)
    vs = tree_vals(arr)
    return [arr, r.choice(vs), r.choice(vs)]


_lcat = [3, 5, 1, 6, 2, 0, 8, None, None, 7, 4]
P236 = dict(
    lc=236, title="Lowest Common Ancestor of a Binary Tree", fn="lowestCommonAncestor",
    params=[["root", "TreeNode"], ["p", "int"], ["q", "int"]], ret="int",
    desc="Given a binary tree whose node values are all distinct, and two values `p` and `q` that both occur in "
         "the tree, return the value of their lowest common ancestor: the deepest node that has both nodes as "
         "descendants. A node counts as a descendant of itself, so a node can be its own ancestor.",
    notes=["2 <= number of nodes <= 10^4", "All values are unique", "`p` and `q` are values present in the tree"],
    tests=[[_lcat, 5, 1], [_lcat, 5, 4], [_lcat, 7, 4], [_lcat, 6, 8], [_lcat, 3, 0], [_lcat, 4, 4], [[1, 2], 1, 2],
           [[1, 2], 2, 1], [[1, None, 2, None, 3], 2, 3], [skew(list(range(300)), 0), 299, 150],
           _lca_case(1, 12), _lca_case(2, 40), _lca_case(3, 1000), _lca_case(4, 1000)],
    examples=[([_lcat, 5, 1], 3), ([_lcat, 5, 4], 5), ([[1, 2], 1, 2], 1)],
    ref=lowest_common_ancestor, brute=lowest_common_ancestor_brute,
)


# ================================================================== 105 Construct Binary Tree from Preorder and Inorder
def build_tree(preorder, inorder):
    if not preorder:
        return None
    root = TreeNode(preorder[0])
    st = [root]
    j = 0
    for i in range(1, len(preorder)):
        node = st[-1]
        if node.val != inorder[j]:
            node.left = TreeNode(preorder[i])
            st.append(node.left)
        else:
            while st and st[-1].val == inorder[j]:
                node = st.pop()
                j += 1
            node.right = TreeNode(preorder[i])
            st.append(node.right)
    return root


def build_tree_brute(preorder, inorder):
    if not preorder:
        return None
    root = TreeNode(preorder[0])
    k = inorder.index(preorder[0])
    root.left = build_tree_brute(preorder[1:k + 1], inorder[:k])
    root.right = build_tree_brute(preorder[k + 1:], inorder[k + 1:])
    return root


def _pi(arr):
    pre, ino = orders(arr)
    return [pre, ino]


P105 = dict(
    lc=105, title="Construct Binary Tree from Preorder and Inorder Traversal", fn="buildTree",
    params=[["preorder", "int[]"], ["inorder", "int[]"]], ret="TreeNode",
    desc="You are given the preorder and the inorder traversal of the same binary tree, whose node values are all "
         "distinct. Rebuild the tree and return its root. The result is checked as the tree's level-order array "
         "(with `null` for missing children).",
    notes=["1 <= preorder.length <= 3000", "inorder.length == preorder.length", "All values are unique",
           "Both arrays describe the same valid binary tree"],
    tests=[[[3, 9, 20, 15, 7], [9, 3, 15, 20, 7]], [[-1], [-1]], [[1, 2], [2, 1]], [[1, 2], [1, 2]],
           [[1, 2, 3], [2, 1, 3]], [[1, 2, 3], [3, 2, 1]], [[1, 2, 3], [1, 3, 2]],
           _pi([1, 2, 3, 4, 5, 6, 7]), _pi(rtree(30, 5, -3000, 3000, unique=True)),
           _pi(skew(list(range(400)), 0)), _pi(skew(list(range(400)), 1)), _pi(rtree(1000, 6, -3000, 3000, unique=True))],
    examples=[([[3, 9, 20, 15, 7], [9, 3, 15, 20, 7]], [3, 9, 20, None, None, 15, 7]), ([[-1], [-1]], [-1])],
    ref=build_tree, brute=build_tree_brute,
)


# ================================================================== 124 Binary Tree Maximum Path Sum
def max_path_sum(root):
    order, st = [], [root]
    while st:
        n = st.pop()
        order.append(n)
        if n.left:
            st.append(n.left)
        if n.right:
            st.append(n.right)
    gain = {}
    best = root.val
    for n in reversed(order):
        l = max(0, gain[n.left]) if n.left else 0
        r = max(0, gain[n.right]) if n.right else 0
        best = max(best, n.val + l + r)
        gain[n] = n.val + max(l, r)
    return best


def max_path_sum_brute(root):
    parent, depth, nodes = {root: None}, {root: 0}, []
    st = [root]
    while st:
        n = st.pop()
        nodes.append(n)
        for c in (n.left, n.right):
            if c:
                parent[c] = n
                depth[c] = depth[n] + 1
                st.append(c)
    best = None
    for i in range(len(nodes)):
        for j in range(i, len(nodes)):
            u, v = nodes[i], nodes[j]
            total = 0
            if u is v:
                total = u.val
            else:
                while u is not v:
                    if depth[u] >= depth[v]:
                        total += u.val
                        u = parent[u]
                    else:
                        total += v.val
                        v = parent[v]
                total += u.val
            if best is None or total > best:
                best = total
    return best


P124 = dict(
    lc=124, title="Binary Tree Maximum Path Sum", fn="maxPathSum",
    params=[["root", "TreeNode"]], ret="int",
    desc="A path in a binary tree is a sequence of nodes where each consecutive pair is joined by an edge, and no "
         "node appears twice; it need not pass through the root. Given a non-empty tree whose values may be "
         "negative, return the largest possible sum of the node values along any path.",
    notes=["1 <= number of nodes <= 3*10^4", "-1000 <= Node.val <= 1000", "A path must contain at least one node"],
    tests=[[[1, 2, 3]], [[-10, 9, 20, None, None, 15, 7]], [[-3]], [[5]], [[-1, -2, -3]], [[2, -1]], [[-2, 1]],
           [[1, -2, 3]], [[1, -2, -3, 1, 3, -2, None, -1]], [[9, 6, -3, None, None, -6, 2, None, None, 2, None, -6, -6, -6]],
           [rtree(15, 7)], [rtree(1000, 8)], [rtree(1000, 9, -1000, -1)], [skew([1000] * 400, 0)],
           [skew([(-1) ** i * 7 * (i % 50) for i in range(400)], 1)]],
    examples=[([[1, 2, 3]], 6), ([[-10, 9, 20, None, None, 15, 7]], 42)],
    ref=max_path_sum, brute=max_path_sum_brute,
)


# ================================================================== 297 Serialize and Deserialize Binary Tree
class Codec:
    def serialize(self, root):
        from collections import deque
        if root is None:
            return "#"
        out, q = [], deque([root])
        while q:
            n = q.popleft()
            if n is None:
                out.append("#")
            else:
                out.append(str(n.val))
                q.append(n.left)
                q.append(n.right)
        return ",".join(out)

    def deserialize(self, data):
        from collections import deque
        parts = data.split(",")
        if not parts or parts[0] == "#" or parts[0] == "":
            return None
        root = TreeNode(int(parts[0]))
        q = deque([root])
        i = 1
        while q and i < len(parts):
            n = q.popleft()
            if parts[i] != "#":
                n.left = TreeNode(int(parts[i]))
                q.append(n.left)
            i += 1
            if i < len(parts) and parts[i] != "#":
                n.right = TreeNode(int(parts[i]))
                q.append(n.right)
            i += 1
        return root


P297 = dict(
    lc=297, title="Serialize and Deserialize Binary Tree", fn="Codec", kind="codec",
    desc="Design a `Codec` class that turns a binary tree into a string with `serialize(root)` and rebuilds the "
         "identical tree from that string with `deserialize(data)`. The format is up to you, but the string must "
         "contain no whitespace and `deserialize(serialize(root))` must reproduce the original tree exactly, "
         "including the empty tree.",
    notes=["0 <= number of nodes <= 10^4", "-1000 <= Node.val <= 1000", "Do not rely on global or static state"],
    tests=[[1, 2, 3, None, None, 4, 5], [], [1], skew(list(range(1, 301)), 0), skew(list(range(1, 301)), 1),
           [-1, -2, -3, None, -4, None, -5], [0, 0, 0, 0, 0], [1, None, 2, 3], [5, 3, 8, 1, 4, 7, 9],
           rtree(1000, 12)],
    ref=Codec,
)

PROBLEMS = [P206, P141, P146, P23, P20, P739, P84, P104, P102, P98, P230, P236, P105, P124, P297]
