"""Warm-up specs, batch w3: LC 739, 84, 104, 102, 98, 230, 236, 105, 124, 297."""
import random
from lib import *


# ---------------- test helpers ----------------
def _rt(n, seed, lo=-50, hi=50, unique=False):
    """Random binary tree with n nodes as a level-order array."""
    rng = random.Random(seed)
    vals = rng.sample(range(lo, hi + 1), n) if unique else [rng.randint(lo, hi) for _ in range(n)]
    root = TreeNode(vals[0])
    slots = [(root, 0), (root, 1)]
    for v in vals[1:]:
        k = rng.randrange(len(slots))
        slots[k], slots[-1] = slots[-1], slots[k]
        par, side = slots.pop()
        node = TreeNode(v)
        if side == 0:
            par.left = node
        else:
            par.right = node
        slots += [(node, 0), (node, 1)]
    return tree_to_arr(root)


def _chain(vals, side):
    root = TreeNode(vals[0])
    cur = root
    for v in vals[1:]:
        nd = TreeNode(v)
        if side == 0:
            cur.left = nd
        else:
            cur.right = nd
        cur = nd
    return tree_to_arr(root)


def _bst(n, seed, lo=-1000, hi=1000):
    rng = random.Random(seed)
    vals = rng.sample(range(lo, hi + 1), n)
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


def _ints(n, seed, lo, hi):
    rng = random.Random(seed)
    return [rng.randint(lo, hi) for _ in range(n)]


# =============== 739 ===============
def next_greater(nums):
    res = [-1] * len(nums)
    st = []
    for i, x in enumerate(nums):
        while st and nums[st[-1]] < x:
            res[st.pop()] = x
        st.append(i)
    return res


def next_greater_brute(nums):
    out = []
    for i in range(len(nums)):
        r = -1
        for j in range(i + 1, len(nums)):
            if nums[j] > nums[i]:
                r = nums[j]
                break
        out.append(r)
    return out


W739_0 = dict(
    id="739-0", title="Next greater element", fn="nextGreaterValues",
    params=[["nums", "int[]"]], ret="int[]",
    desc="Given `nums`, return an array where entry `i` is the first value to the right of position `i` that is strictly larger than `nums[i]`, or -1 if there is none. Aim for O(n) time.",
    hint="Keep a stack of indices whose answer is still unknown; values on it are non-increasing, so a bigger incoming value resolves the top ones.",
    notes=["0 <= nums.length <= 10^5"],
    tests=[[[2, 1, 5, 3, 6]], [[]], [[7]], [[5, 4, 3, 2, 1]], [[1, 2, 3, 4, 5]], [[2, 2, 2]], [[-3, -1, -2, 0, -5]],
           [_ints(6000, 1, -1000, 1000)], [list(range(5000, 0, -1)) + [9999]]],
    examples=[([[2, 1, 5, 3, 6]], [5, 5, 6, 6, -1]), ([[3, 3]], [-1, -1])],
    ref=next_greater, brute=next_greater_brute,
)


def stock_span(prices):
    res = []
    st = []
    for i, p in enumerate(prices):
        while st and prices[st[-1]] <= p:
            st.pop()
        res.append(i - (st[-1] if st else -1))
        st.append(i)
    return res


def stock_span_brute(prices):
    out = []
    for i in range(len(prices)):
        c = 0
        j = i
        while j >= 0 and prices[j] <= prices[i]:
            c += 1
            j -= 1
        out.append(c)
    return out


W739_1 = dict(
    id="739-1", title="Stock span", fn="computeStockSpans",
    params=[["prices", "int[]"]], ret="int[]",
    desc="`prices[i]` is a stock price on day `i`. Return an array where entry `i` is the number of consecutive days ending at day `i` (including day `i`) whose price is at most `prices[i]`.",
    hint="Pop smaller-or-equal prices from a stack of indices; the span is the distance to the index left on top.",
    notes=["0 <= prices.length <= 10^5"],
    tests=[[[100, 80, 60, 70, 60, 75, 85]], [[]], [[4]], [[1, 2, 3, 4, 5]], [[5, 4, 3, 2, 1]], [[3, 3, 3, 3]], [[-2, -5, 0, -1]],
           [_ints(6000, 2, 1, 500)], [list(range(1, 5001))]],
    examples=[([[100, 80, 60, 70, 60, 75, 85]], [1, 1, 1, 2, 1, 4, 6]), ([[2, 2]], [1, 2])],
    ref=stock_span, brute=stock_span_brute,
)


# =============== 84 ===============
def prev_smaller(nums):
    res = []
    st = []
    for x in nums:
        while st and st[-1] >= x:
            st.pop()
        res.append(st[-1] if st else -1)
        st.append(x)
    return res


def prev_smaller_brute(nums):
    out = []
    for i in range(len(nums)):
        r = -1
        for j in range(i - 1, -1, -1):
            if nums[j] < nums[i]:
                r = nums[j]
                break
        out.append(r)
    return out


W84_0 = dict(
    id="84-0", title="Previous smaller element", fn="previousSmallerValues",
    params=[["nums", "int[]"]], ret="int[]",
    desc="Given `nums` (all values are 0 or larger), return an array where entry `i` is the nearest value to the left of position `i` that is strictly smaller than `nums[i]`, or -1 if none exists. Aim for O(n) time.",
    hint="Monotonic increasing stack: pop everything that is greater than or equal to the new value, then the top (if any) is the answer.",
    notes=["0 <= nums.length <= 10^5", "0 <= nums[i] <= 10^9"],
    tests=[[[3, 7, 8, 4]], [[]], [[5]], [[1, 2, 3, 4]], [[4, 3, 2, 1]], [[2, 2, 2, 1, 2]], [[0, 5, 0, 5]],
           [_ints(6000, 3, 0, 1000)], [list(range(5000, 0, -1))]],
    examples=[([[3, 7, 8, 4]], [-1, 3, 7, 3]), ([[2, 2]], [-1, -1])],
    ref=prev_smaller, brute=prev_smaller_brute,
)


def best_window_rect(heights, k):
    from collections import deque
    dq = deque()
    best = 0
    for i, h in enumerate(heights):
        while dq and heights[dq[-1]] >= h:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()
        if i >= k - 1:
            best = max(best, heights[dq[0]] * k)
    return best


def best_window_rect_brute(heights, k):
    best = 0
    for i in range(len(heights) - k + 1):
        best = max(best, min(heights[i:i + k]) * k)
    return best


W84_1 = dict(
    id="84-1", title="Best rectangle of k adjacent bars", fn="bestRectangleOfWidth",
    params=[["heights", "int[]"], ["k", "int"]], ret="int",
    desc="`heights` are the bar heights of a histogram (each bar has width 1). Return the largest rectangle area among rectangles spanning exactly `k` adjacent bars, i.e. `k` times the minimum height of the window, taking the best window.",
    hint="For k = 2 the area is min(h[i], h[i+1]) * 2. For general k slide a window and track its minimum (e.g. with a monotonic deque).",
    notes=["1 <= k <= heights.length <= 10^5", "0 <= heights[i] <= 10^4"],
    tests=[[[2, 1, 5, 6, 2, 3], 2], [[2, 1, 5, 6, 2, 3], 3], [[5], 1], [[0, 0, 0], 2], [[4, 4, 4, 4], 4], [[1, 2, 3, 4, 5], 1],
           [[6, 2, 5, 4, 5, 1, 6], 7], [_ints(5000, 4, 0, 10000), 37], [_ints(5000, 5, 0, 10000), 2]],
    examples=[([[2, 1, 5, 6, 2, 3], 2], 10), ([[2, 1, 5, 6, 2, 3], 3], 6)],
    ref=best_window_rect, brute=best_window_rect_brute,
)


# =============== 104 ===============
def count_nodes(root):
    if root is None:
        return 0
    st = [root]
    c = 0
    while st:
        n = st.pop()
        c += 1
        if n.left:
            st.append(n.left)
        if n.right:
            st.append(n.right)
    return c


def count_nodes_brute(root):
    def rec(n):
        return 0 if n is None else 1 + rec(n.left) + rec(n.right)
    return rec(root)


W104_0 = dict(
    id="104-0", title="Count the nodes", fn="countTreeNodes",
    params=[["root", "TreeNode"]], ret="int",
    desc="Given the `root` of a binary tree (possibly empty), return the total number of nodes in it.",
    hint="1 + count(left) + count(right), with 0 for an empty tree.",
    notes=["0 <= number of nodes <= 1000"],
    tests=[[[3, 9, 20, None, None, 15, 7]], [[]], [[1]], [_chain(list(range(1, 400)), 0)], [_chain(list(range(1, 400)), 1)],
           [[1, 2, 3, 4, 5, 6, 7]], [[1, None, 2]], [_rt(500, 6)]],
    examples=[([[3, 9, 20, None, None, 15, 7]], 5), ([[]], 0)],
    ref=count_nodes, brute=count_nodes_brute,
)


def min_depth(root):
    from collections import deque
    if root is None:
        return 0
    q = deque([(root, 1)])
    while q:
        n, d = q.popleft()
        if n.left is None and n.right is None:
            return d
        if n.left:
            q.append((n.left, d + 1))
        if n.right:
            q.append((n.right, d + 1))


def min_depth_brute(root):
    if root is None:
        return 0
    paths = []

    def rec(n, d):
        if n.left is None and n.right is None:
            paths.append(d)
            return
        if n.left:
            rec(n.left, d + 1)
        if n.right:
            rec(n.right, d + 1)
    rec(root, 1)
    return min(paths)


W104_1 = dict(
    id="104-1", title="Minimum depth", fn="shortestRootToLeaf",
    params=[["root", "TreeNode"]], ret="int",
    desc="Given the `root` of a binary tree, return the number of nodes on the shortest path from the root down to a leaf (a node with no children). An empty tree gives 0.",
    hint="Careful with a node that has only one child: that side is not a leaf path. BFS stops at the first leaf it meets.",
    notes=["0 <= number of nodes <= 1000"],
    tests=[[[3, 9, 20, None, None, 15, 7]], [[]], [[1]], [[2, None, 3, None, 4]], [[1, 2]], [[1, 2, 3, 4, 5]],
           [_chain(list(range(1, 400)), 0)], [_rt(500, 7)], [_rt(300, 8)]],
    examples=[([[3, 9, 20, None, None, 15, 7]], 2), ([[2, None, 3, None, 4]], 3)],
    ref=min_depth, brute=min_depth_brute,
)


# =============== 102 ===============
def right_side(root):
    if root is None:
        return []
    res = []
    level = [root]
    while level:
        res.append(level[-1].val)
        level = [c for n in level for c in (n.left, n.right) if c]
    return res


def right_side_brute(root):
    best = {}

    def rec(n, d):
        if n is None:
            return
        best[d] = n.val          # later (more right) nodes overwrite, visiting left before right
        rec(n.left, d + 1)
        rec(n.right, d + 1)
    rec(root, 0)
    return [best[d] for d in sorted(best)]


W102_0 = dict(
    id="102-0", title="Right side view", fn="rightSideValues",
    params=[["root", "TreeNode"]], ret="int[]",
    desc="Given the `root` of a binary tree, return the values you would see standing on its right side, ordered from top to bottom: the last (rightmost) node of every level.",
    hint="Level order traversal; keep the last node of each level.",
    notes=["0 <= number of nodes <= 1000"],
    tests=[[[1, 2, 3, None, 5, None, 4]], [[]], [[1]], [[1, 2, 3, 4]], [[1, None, 3]], [_chain(list(range(1, 300)), 0)],
           [[5, -1, 2, -3, None, None, 7]], [_rt(500, 9)], [_rt(400, 10)]],
    examples=[([[1, 2, 3, None, 5, None, 4]], [1, 3, 4]), ([[1, 2, 3, 4]], [1, 3, 4])],
    ref=right_side, brute=right_side_brute,
)


def level_avgs(root):
    if root is None:
        return []
    res = []
    level = [root]
    while level:
        res.append(sum(n.val for n in level) // len(level))
        level = [c for n in level for c in (n.left, n.right) if c]
    return res


def level_avgs_brute(root):
    sums, cnts = {}, {}

    def rec(n, d):
        if n is None:
            return
        sums[d] = sums.get(d, 0) + n.val
        cnts[d] = cnts.get(d, 0) + 1
        rec(n.left, d + 1)
        rec(n.right, d + 1)
    rec(root, 0)
    return [sums[d] // cnts[d] for d in sorted(sums)]


W102_1 = dict(
    id="102-1", title="Average of each level", fn="levelAverages",
    params=[["root", "TreeNode"]], ret="int[]",
    desc="Given the `root` of a binary tree whose values are all non-negative, return for every level (top to bottom) the average of its values rounded down to an integer. An empty tree gives an empty array.",
    hint="Same BFS: sum each level, then divide by its size.",
    notes=["0 <= number of nodes <= 1000", "0 <= node.val <= 10^6"],
    tests=[[[3, 9, 20, None, None, 15, 7]], [[]], [[0]], [[1, 2, 3, 4, 5, 6, 7]], [[5, 1, None, 2]], [[1, 2]],
           [_chain(list(range(1, 300)), 1)], [_rt(500, 11, 0, 1000000)], [_rt(300, 12, 0, 1000000)]],
    examples=[([[3, 9, 20, None, None, 15, 7]], [3, 14, 11]), ([[1, 2]], [1, 2])],
    ref=level_avgs, brute=level_avgs_brute,
)


# =============== 98 ===============
def bst_by_inorder(root):
    prev = None
    st = []
    cur = root
    while st or cur:
        while cur:
            st.append(cur)
            cur = cur.left
        cur = st.pop()
        if prev is not None and cur.val <= prev:
            return False
        prev = cur.val
        cur = cur.right
    return True


def bst_by_inorder_brute(root):
    def ok(n, lo, hi):
        if n is None:
            return True
        if (lo is not None and n.val <= lo) or (hi is not None and n.val >= hi):
            return False
        return ok(n.left, lo, n.val) and ok(n.right, n.val, hi)
    return ok(root, None, None)


W98_0 = dict(
    id="98-0", title="Inorder is sorted", fn="isBstByInorder",
    params=[["root", "TreeNode"]], ret="bool",
    desc="Given the `root` of a binary tree, return true if it is a valid binary search tree (left subtree values strictly smaller, right subtree values strictly larger, recursively). Do it by checking that an inorder traversal is strictly increasing.",
    hint="left, node, right visits a BST in ascending order; remember the previous value and compare as you go.",
    notes=["0 <= number of nodes <= 1000", "-2^31 <= node.val <= 2^31 - 1"],
    tests=[[[2, 1, 3]], [[5, 1, 4, None, None, 3, 6]], [[]], [[1]], [[2, 2, 2]], [[5, 4, 6, None, None, 3, 7]],
           [[2147483647, 2147483647]], [_bst(500, 13)], [_rt(100, 14)], [_chain(list(range(1, 400)), 0)],
           [_chain(list(range(400, 0, -1)), 0)]],
    examples=[([[2, 1, 3]], True), ([[5, 1, 4, None, None, 3, 6]], False)],
    ref=bst_by_inorder, brute=bst_by_inorder_brute,
)


def search_bst(root, x):
    cur = root
    while cur is not None and cur.val != x:
        cur = cur.left if x < cur.val else cur.right
    return cur


def search_bst_brute(root, x):
    st = [root] if root else []
    while st:
        n = st.pop()
        if n.val == x:
            return n
        for c in (n.left, n.right):
            if c:
                st.append(c)
    return None


W98_1 = dict(
    id="98-1", title="Search in a BST", fn="findInBst",
    params=[["root", "TreeNode"], ["x", "int"]], ret="TreeNode",
    desc="`root` is a valid binary search tree with distinct values. Return the subtree rooted at the node whose value is `x` (that node with all its descendants), or an empty tree if no such node exists. It should take O(height) time.",
    hint="Go left if x < node.val, otherwise right; stop when you hit the value or run out of nodes.",
    notes=["0 <= number of nodes <= 1000", "all values distinct"],
    tests=[[[4, 2, 7, 1, 3], 2], [[4, 2, 7, 1, 3], 5], [[], 1], [[4, 2, 7, 1, 3], 4], [[1], 1], [[1], 2],
           [[8, 3, 10, 1, 6, None, 14, None, None, 4, 7, 13], 6], [_bst(500, 15), _bst(500, 15)[0]],
           [_bst(500, 16), _bst(500, 16)[-1]], [_bst(300, 17), 5000]],
    examples=[([[4, 2, 7, 1, 3], 2], [2, 1, 3]), ([[4, 2, 7, 1, 3], 5], [])],
    ref=search_bst, brute=search_bst_brute,
)


# =============== 230 ===============
def bst_min_max(root):
    lo = root
    while lo.left:
        lo = lo.left
    hi = root
    while hi.right:
        hi = hi.right
    return [lo.val, hi.val]


def bst_min_max_brute(root):
    vals = []
    st = [root]
    while st:
        n = st.pop()
        vals.append(n.val)
        for c in (n.left, n.right):
            if c:
                st.append(c)
    return [min(vals), max(vals)]


W230_0 = dict(
    id="230-0", title="Min and max of a BST", fn="bstMinAndMax",
    params=[["root", "TreeNode"]], ret="int[]",
    desc="`root` is a non-empty valid binary search tree. Return `[smallest value, largest value]` without visiting every node (O(height) time).",
    hint="Keep going left for the minimum, keep going right for the maximum.",
    notes=["1 <= number of nodes <= 1000"],
    tests=[[[5, 3, 8, 2, 4, 7, 9]], [[1]], [[5, 3]], [[5, None, 9]], [_chain(list(range(400, 0, -1)), 0)],
           [_chain(list(range(1, 400)), 1)], [[0, -10, 10]], [_bst(500, 18)], [_bst(300, 19)]],
    examples=[([[5, 3, 8, 2, 4, 7, 9]], [2, 9]), ([[1]], [1, 1])],
    ref=bst_min_max, brute=bst_min_max_brute,
)


def inorder_iter(root):
    res, st, cur = [], [], root
    while st or cur:
        while cur:
            st.append(cur)
            cur = cur.left
        cur = st.pop()
        res.append(cur.val)
        cur = cur.right
    return res


def inorder_brute(root):
    out = []

    def rec(n):
        if n:
            rec(n.left)
            out.append(n.val)
            rec(n.right)
    rec(root)
    return out


W230_1 = dict(
    id="230-1", title="Iterative inorder", fn="inorderTraversal",
    params=[["root", "TreeNode"]], ret="int[]",
    desc="Given the `root` of a binary tree, return its inorder traversal (left subtree, node, right subtree) as an array of values. Try to do it with an explicit stack instead of recursion.",
    hint="Explicit stack: push all left nodes, pop one and record it, then move to its right child and repeat.",
    notes=["0 <= number of nodes <= 1000"],
    tests=[[[3, 1, 4, None, 2]], [[]], [[1]], [[1, None, 2, 3]], [[1, 2, 3, 4, 5, 6, 7]], [_chain(list(range(1, 400)), 0)],
           [_chain(list(range(1, 400)), 1)], [_rt(500, 20)], [_rt(200, 21)]],
    examples=[([[3, 1, 4, None, 2]], [1, 2, 3, 4]), ([[1, None, 2, 3]], [1, 3, 2])],
    ref=inorder_iter, brute=inorder_brute,
)


# =============== 236 ===============
def bst_lca(root, p, q):
    cur = root
    while cur:
        if p < cur.val and q < cur.val:
            cur = cur.left
        elif p > cur.val and q > cur.val:
            cur = cur.right
        else:
            return cur.val


def bst_lca_brute(root, p, q):
    def path(t):
        out = []

        def dfs(n):
            if n is None:
                return False
            out.append(n.val)
            if n.val == t or dfs(n.left) or dfs(n.right):
                return True
            out.pop()
            return False
        dfs(root)
        return out
    a, b = path(p), path(q)
    r = None
    for x, y in zip(a, b):
        if x == y:
            r = x
        else:
            break
    return r


_B7 = [6, 2, 8, 0, 4, 7, 9]
_BL = _bst(400, 22)
_BV = sorted(v for v in _BL if v is not None)

W236_0 = dict(
    id="236-0", title="LCA in a BST", fn="bstLowestCommonAncestor",
    params=[["root", "TreeNode"], ["p", "int"], ["q", "int"]], ret="int",
    desc="`root` is a binary search tree with distinct values, and `p` and `q` are values that both occur in it. Return the value of their lowest common ancestor (a node counts as its own ancestor).",
    hint="If both values are smaller than the current node go left, if both are larger go right, otherwise the current node is the answer.",
    notes=["1 <= number of nodes <= 1000", "p and q exist in the tree"],
    tests=[[_B7, 2, 8], [_B7, 2, 4], [_B7, 7, 9], [_B7, 0, 9], [[5], 5, 5], [[5, 3], 3, 5], [_B7, 6, 6],
           [_BL, _BV[0], _BV[-1]], [_BL, _BV[100], _BV[300]], [_BL, _BV[200], _BV[201]],
           [_chain(list(range(400, 0, -1)), 0), 1, 400]],
    examples=[([_B7, 2, 8], 6), ([_B7, 2, 4], 2)],
    ref=bst_lca, brute=bst_lca_brute,
)


def path_to_node(root, target):
    if root is None:
        return []
    res = []
    st = [(root, 0)]
    path = []
    # iterative DFS keeping the current root path
    while st:
        n, d = st.pop()
        del path[d:]
        path.append(n.val)
        if n.val == target:
            return path[:]
        if n.right:
            st.append((n.right, d + 1))
        if n.left:
            st.append((n.left, d + 1))
    return res


def path_to_node_brute(root, target):
    def rec(n):
        if n is None:
            return None
        if n.val == target:
            return [n.val]
        for c in (n.left, n.right):
            r = rec(c)
            if r is not None:
                return [n.val] + r
        return None
    r = rec(root)
    return [] if r is None else r


_T3 = [3, 5, 1, 6, 2, 0, 8, None, None, 7, 4]

W236_1 = dict(
    id="236-1", title="Path from the root to a node", fn="pathFromRoot",
    params=[["root", "TreeNode"], ["target", "int"]], ret="int[]",
    desc="`root` is a binary tree whose node values are all distinct. Return the values on the path from the root down to the node holding `target` (both ends included), or an empty array if `target` is not in the tree.",
    hint="DFS: push the node on the way down, pop it when you backtrack from a dead end.",
    notes=["0 <= number of nodes <= 1000", "all values distinct"],
    tests=[[_T3, 4], [_T3, 3], [_T3, 8], [_T3, 99], [[], 1], [[1], 1], [[1], 2],
           [_chain(list(range(1, 400)), 0), 399], [_rt(500, 23, -1000, 1000, True), None]],
    examples=[([_T3, 4], [3, 5, 2, 4]), ([_T3, 99], [])],
    ref=path_to_node, brute=path_to_node_brute,
)
# the last test needs a value that exists: use the last node of that tree
_lt = _rt(500, 23, -1000, 1000, True)
W236_1["tests"][-1] = [_lt, _lt[-1] if _lt[-1] is not None else _lt[0]]
W236_1["tests"].append([_rt(300, 24, -1000, 1000, True), 12345])


# =============== 105 ===============
def root_and_left_size(preorder, inorder):
    r = preorder[0]
    return [r, inorder.index(r)]


def root_and_left_size_brute(preorder, inorder):
    def build(pre, ino):
        if not pre:
            return None
        n = TreeNode(pre[0])
        k = ino.index(pre[0])
        n.left = build(pre[1:1 + k], ino[:k])
        n.right = build(pre[1 + k:], ino[k + 1:])
        return n

    def size(n):
        return 0 if n is None else 1 + size(n.left) + size(n.right)
    t = build(preorder, inorder)
    return [t.val, size(t.left)]


def _pre_in(arr):
    t = arr_to_tree(arr)
    pre, ino = [], []

    def rec(n):
        if n:
            pre.append(n.val)
            rec(n.left)
            ino.append(n.val)
            rec(n.right)
    rec(t)
    return [pre, ino]


W105_0 = dict(
    id="105-0", title="Root and left size", fn="rootAndLeftSize",
    params=[["preorder", "int[]"], ["inorder", "int[]"]], ret="int[]",
    desc="`preorder` and `inorder` are the traversals of the same non-empty binary tree with distinct values. Return `[root value, number of nodes in the left subtree]`.",
    hint="The root is the first preorder value. Everything left of it in the inorder array is the left subtree.",
    notes=["1 <= number of nodes <= 3000", "all values distinct"],
    tests=[[[3, 9, 20, 15, 7], [9, 3, 15, 20, 7]], [[1], [1]], [[1, 2], [2, 1]], [[1, 2], [1, 2]],
           _pre_in([5, 3, 8, 2, 4, 7, 9]), _pre_in([1, None, 2, None, 3]), _pre_in(_rt(300, 25, -1000, 1000, True)),
           _pre_in(_rt(400, 26, -1000, 1000, True))],
    examples=[([[3, 9, 20, 15, 7], [9, 3, 15, 20, 7]], [3, 1]), ([[1, 2], [1, 2]], [1, 0])],
    ref=root_and_left_size, brute=root_and_left_size_brute,
)


def sorted_to_bst(nums):
    def build(lo, hi):
        if lo > hi:
            return None
        m = (lo + hi) // 2
        return TreeNode(nums[m], build(lo, m - 1), build(m + 1, hi))
    return build(0, len(nums) - 1)


def sorted_to_bst_brute(nums):
    def build(a):
        if not a:
            return None
        m = (len(a) - 1) // 2
        return TreeNode(a[m], build(a[:m]), build(a[m + 1:]))
    return build(nums)


W105_1 = dict(
    id="105-1", title="BST from a sorted array", fn="buildBalancedBst",
    params=[["nums", "int[]"]], ret="TreeNode",
    desc="`nums` is sorted ascending with distinct values. Build a height-balanced BST by always taking the element at index `(lo + hi) / 2` (rounded down) of the current range `[lo, hi]` as the root, then recursing on the left part and the right part; return its root.",
    hint="The middle element becomes the root; build the left child from the left half and the right child from the right half.",
    notes=["0 <= nums.length <= 1000", "nums sorted ascending, distinct"],
    tests=[[[-10, -3, 0, 5, 9]], [[]], [[1]], [[1, 3]], [[1, 2, 3]], [[1, 2, 3, 4]], [list(range(-5, 2))],
           [list(range(0, 1000, 2))], [sorted(random.Random(27).sample(range(-10 ** 6, 10 ** 6), 500))]],
    examples=[([[-10, -3, 0, 5, 9]], [0, -10, 5, None, -3, None, 9]), ([[1, 3]], [1, None, 3])],
    ref=sorted_to_bst, brute=sorted_to_bst_brute,
)


# =============== 124 ===============
def tree_diameter(root):
    best = 0
    h = {}
    st = [(root, False)] if root else []
    while st:
        n, done = st.pop()
        if not done:
            st.append((n, True))
            for c in (n.left, n.right):
                if c:
                    st.append((c, False))
        else:
            l = h[n.left] if n.left else 0
            r = h[n.right] if n.right else 0
            best = max(best, l + r)
            h[n] = 1 + max(l, r)
    return best


def tree_diameter_brute(root):
    from collections import deque
    if root is None:
        return 0
    adj = {}
    ids = {}
    st = [root]
    ids[root] = 0
    adj[0] = []
    while st:
        n = st.pop()
        for c in (n.left, n.right):
            if c:
                ids[c] = len(ids)
                adj[ids[c]] = []
                adj[ids[n]].append(ids[c])
                adj[ids[c]].append(ids[n])
                st.append(c)
    best = 0
    for s in adj:
        dist = {s: 0}
        q = deque([s])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if v not in dist:
                    dist[v] = dist[u] + 1
                    q.append(v)
        best = max(best, max(dist.values()))
    return best


W124_0 = dict(
    id="124-0", title="Tree diameter", fn="treeDiameter",
    params=[["root", "TreeNode"]], ret="int",
    desc="Given the `root` of a binary tree, return the length (counted in edges) of the longest path between any two nodes; the path need not pass through the root. An empty tree or a single node gives 0.",
    hint="At each node the best path through it is left height + right height. Return 1 + the larger height to the parent.",
    notes=["0 <= number of nodes <= 1000"],
    tests=[[[1, 2, 3, 4, 5]], [[]], [[1]], [[1, 2]], [[1, None, 2, None, 3, None, 4]],
           [[1, 2, None, 3, 4, 5, None, None, 6]], [_chain(list(range(1, 300)), 0)], [_rt(500, 28)], [_rt(120, 29)]],
    examples=[([[1, 2, 3, 4, 5]], 3), ([[1, 2]], 1)],
    ref=tree_diameter, brute=tree_diameter_brute,
)


def max_root_leaf_sum(root):
    if root is None:
        return 0
    best = None
    st = [(root, root.val)]
    while st:
        n, s = st.pop()
        if n.left is None and n.right is None:
            best = s if best is None else max(best, s)
        for c in (n.left, n.right):
            if c:
                st.append((c, s + c.val))
    return best


def max_root_leaf_sum_brute(root):
    if root is None:
        return 0
    paths = []

    def rec(n, acc):
        acc = acc + [n.val]
        if n.left is None and n.right is None:
            paths.append(acc)
        if n.left:
            rec(n.left, acc)
        if n.right:
            rec(n.right, acc)
    rec(root, [])
    return max(sum(p) for p in paths)


W124_1 = dict(
    id="124-1", title="Max root-to-leaf sum", fn="maxRootToLeafSum",
    params=[["root", "TreeNode"]], ret="int",
    desc="Given the `root` of a binary tree whose values may be negative, return the largest sum of node values along a path that starts at the root and ends at a leaf (a node without children). An empty tree gives 0.",
    hint="best(node) = node.val + max(best(left), best(right)); each node hands only one branch up to its parent.",
    notes=["0 <= number of nodes <= 1000", "sums fit in 32-bit signed integers"],
    tests=[[[5, 4, 8, 11, None, 13, 4, 7, 2]], [[]], [[-7]], [[-1, -2, -3]], [[1, -2, None, -3]], [[1, 2, 3]],
           [_chain(list(range(-200, 100)), 0)], [_rt(500, 30)], [_rt(200, 31, -1000, 1000)]],
    examples=[([[5, 4, 8, 11, None, 13, 4, 7, 2]], 27), ([[-1, -2, -3]], -3)],
    ref=max_root_leaf_sum, brute=max_root_leaf_sum_brute,
)


# =============== 297 ===============
def serialize_pre(root):
    out = []
    st = [root]
    while st:
        n = st.pop()
        if n is None:
            out.append("#")
        else:
            out.append(str(n.val))
            st.append(n.right)
            st.append(n.left)
    return ",".join(out)


def serialize_pre_brute(root):
    def rec(n):
        if n is None:
            return ["#"]
        return [str(n.val)] + rec(n.left) + rec(n.right)
    return ",".join(rec(root))


W297_0 = dict(
    id="297-0", title="Preorder with null markers", fn="preorderWithMarkers",
    params=[["root", "TreeNode"]], ret="string",
    desc="Given the `root` of a binary tree, return a string made by a preorder walk (node, left, right) where every value is written in decimal and every missing child is written as `#`, all joined by commas with no spaces. An empty tree gives `\"#\"`.",
    hint="Visit the node, then left, then right, writing # for every null you meet.",
    notes=["0 <= number of nodes <= 1000"],
    tests=[[[1, 2, 3, None, None, 4, 5]], [[]], [[7]], [[1, 2]], [[1, None, 2]], [[-1, -2, None, -3]],
           [_chain(list(range(1, 300)), 0)], [_rt(500, 32)], [_rt(100, 33)]],
    examples=[([[1, 2, 3, None, None, 4, 5]], "1,2,#,#,3,4,#,#,5,#,#"), ([[]], "#")],
    ref=serialize_pre, brute=serialize_pre_brute,
)


def same_tree(a, b):
    st = [(a, b)]
    while st:
        x, y = st.pop()
        if x is None and y is None:
            continue
        if x is None or y is None or x.val != y.val:
            return False
        st.append((x.left, y.left))
        st.append((x.right, y.right))
    return True


def same_tree_brute(a, b):
    return tree_to_arr(a) == tree_to_arr(b)


_R1 = _rt(400, 34)
_R2 = list(_R1)
_R3 = list(_R1)
for _i in range(len(_R3) - 1, -1, -1):
    if _R3[_i] is not None:
        _R3[_i] += 1
        break

W297_1 = dict(
    id="297-1", title="Same tree?", fn="areSameTrees",
    params=[["a", "TreeNode"], ["b", "TreeNode"]], ret="bool",
    desc="Given the roots `a` and `b` of two binary trees (either may be empty), return true if they have exactly the same shape and the same value at every position.",
    hint="Both null: true; only one null: false; otherwise the values must match and both left subtrees and both right subtrees must be the same.",
    notes=["0 <= number of nodes in each tree <= 1000"],
    tests=[[[1, 2, 3], [1, 2, 3]], [[1, 2], [1, None, 2]], [[], []], [[], [1]], [[1], [1]], [[1, 2, 1], [1, 1, 2]],
           [[1, 2, 3], [1, 2, 4]], [_R1, _R2], [_R1, _R3], [_chain(list(range(1, 300)), 0), _chain(list(range(1, 300)), 1)]],
    examples=[([[1, 2, 3], [1, 2, 3]], True), ([[1, 2], [1, None, 2]], False)],
    ref=same_tree, brute=same_tree_brute,
)


PROBLEMS = [W739_0, W739_1, W84_0, W84_1, W104_0, W104_1, W102_0, W102_1, W98_0, W98_1,
            W230_0, W230_1, W236_0, W236_1, W105_0, W105_1, W124_0, W124_1, W297_0, W297_1]
