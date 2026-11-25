"""TEMPLATE for warm-up specs (same format as scripts/batches/_example.py, plus `id` and `hint`).
Not part of the real build (file name starts with '_').  Check with:
    python scripts/build_problems.py --set warmups --batch _example --check

A warm-up is a SMALL coding task (about 10 minutes) related to the must-do problem it belongs to.
  id    = "<LeetCode number of the must-do problem>-<0 or 1>"   (the two warm-ups of that problem)
          or "start-0".."start-2" for the three 'getting started' ones
  title = short name (shown on the floating Warm-up bar)
  desc  = the question, at most 3 sentences, self-contained: say exactly what the function receives and returns
  hint  = one or two sentences, revealed on demand
"""
from lib import *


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


W1 = dict(
    id="1-0", title="Two Sum on a sorted array", fn="hasPairWithSum",
    params=[["nums", "int[]"], ["target", "int"]], ret="bool",
    desc="`nums` is sorted in ascending order. Return true if two different elements add up to `target`, using only O(1) extra space.",
    hint="Two pointers: if the sum is too big move the right pointer left, if too small move the left pointer right.",
    notes=["0 <= nums.length <= 10^4", "nums is sorted ascending"],
    tests=[[[1, 2, 4, 7, 11], 9], [[1, 2, 4, 7, 11], 100], [[], 5], [[3], 6], [[3, 3], 6], [[-5, -2, 0, 4], -7],
           [list(range(0, 6000, 3)), 5994 + 5991], [list(range(0, 6000, 3)), 1]],
    examples=[([[1, 2, 4, 7, 11], 9], True), ([[1, 2, 4, 7, 11], 100], False)],
    ref=pair_sum_sorted, brute=pair_sum_sorted_brute,
)


class MinStack:                                    # design-style warm-up (class name = fn)
    def __init__(self):
        self.s = []

    def push(self, x):
        self.s.append((x, x if not self.s else min(x, self.s[-1][1])))

    def pop(self):
        self.s.pop()

    def getMin(self):
        return self.s[-1][1]


def _t(*calls):
    return {"ops": [c[0] for c in calls], "args": [list(c[1:]) for c in calls]}


W2 = dict(
    id="146-0", title="Stack with getMin()", fn="MinStack", kind="design",
    ctor=[],
    methods=[["push", [["x", "int"]], "void"], ["pop", [], "void"], ["getMin", [], "int"]],
    desc="Design a stack of integers that supports `push(x)`, `pop()` and `getMin()`, all in O(1). `getMin` returns the smallest value currently in the stack; `pop` is only called on a non-empty stack.",
    hint="Store a second value with every element: the minimum of the stack up to and including it.",
    tests=[
        _t(("MinStack",), ("push", 5), ("push", 3), ("getMin",), ("push", 7), ("getMin",), ("pop",), ("getMin",), ("pop",), ("getMin",)),
        _t(("MinStack",), ("push", 1), ("getMin",)),
        _t(("MinStack",), ("push", 2), ("push", 2), ("getMin",), ("pop",), ("getMin",)),
        _t(("MinStack",), ("push", -1), ("push", -5), ("push", 0), ("getMin",), ("pop",), ("pop",), ("getMin",)),
        _t(("MinStack",), ("push", 9), ("push", 8), ("push", 7), ("push", 6), ("getMin",), ("pop",), ("getMin",), ("pop",), ("getMin",)),
        _t(("MinStack",), ("push", 3), ("pop",), ("push", 4), ("getMin",)),
    ],
    examples=[(_t(("MinStack",), ("push", 5), ("push", 3), ("getMin",), ("push", 7), ("getMin",), ("pop",), ("getMin",), ("pop",), ("getMin",)),
               [None, None, None, 3, None, 3, None, 3, None, 5])],
    ref=MinStack,
)

PROBLEMS = [W1, W2]
