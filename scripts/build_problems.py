"""Builds src/problems.json from the problem specs in scripts/batches/*.py.

    python scripts/build_problems.py                 # build everything -> src/problems.json
    python scripts/build_problems.py --batch b1 --check   # validate one batch only (writes nothing)

For every problem it
  * runs the python `ref` on every test to produce the expected output,
  * asserts the official `examples` (known answers) agree with `ref`,
  * asserts the optional `brute` solution agrees with `ref` on every test,
  * and emits everything the browser needs (statement, signature, tests, expected output).
"""
import argparse, copy, importlib.util, inspect, json, pathlib, sys, textwrap, traceback

ROOT = pathlib.Path(__file__).parent
sys.path.insert(0, str(ROOT))
from lib import from_json, to_json, same, arr_to_tree, tree_to_arr  # noqa: E402

TYPES = {"int", "double", "bool", "string", "char[]", "char[][]", "int[]", "string[]", "int[][]", "string[][]",
         "TreeNode", "ListNode", "ListNode[]", "ListNodeCycle", "GraphNode", "void"}
CMPS = {"exact", "unordered", "unordered2"}


def label(p):
    return f"WARM-UP {p.get('id')} {p.get('title')}" if "id" in p else f"LC {p.get('lc')} {p.get('title')}"


def load(folder, name):
    path = ROOT / folder / f"{name}.py"
    spec = importlib.util.spec_from_file_location(f"batch_{name}", path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = mod          # inspect.getsource() needs this for classes
    spec.loader.exec_module(mod)
    return mod.PROBLEMS


def run_function(p, impl, args_json):
    args = [from_json(t, copy.deepcopy(v)) for (_, t), v in zip(p["params"], args_json)]
    return to_json(p["ret"], impl(*args))


def run_design(p, impl, test):
    ops, args = test["ops"], test["args"]
    obj, out = None, []
    method_ret = {m[0]: m[2] for m in p["methods"]}
    for op, a in zip(ops, copy.deepcopy(args)):
        if op == p["fn"]:
            obj = impl(*a)
            out.append(None)
        else:
            r = getattr(obj, op)(*a)
            out.append(None if method_ret[op] == "void" else to_json(method_ret[op], r))
    return out


def design_same(a, b):
    if len(a) != len(b):
        return False
    for x, y in zip(a, b):
        if isinstance(x, (int, float)) and isinstance(y, (int, float)) and not isinstance(x, bool):
            if abs(x - y) > 1e-5:
                return False
        elif x != y:
            return False
    return True


def validate_shape(p):
    where = label(p)
    need = ("title", "fn", "desc", "tests", "ref") + (("id", "hint") if "id" in p else ("lc",))
    for k in need:
        assert k in p, f"{where}: missing '{k}'"
    kind = p.setdefault("kind", "function")
    assert kind in ("function", "design", "codec"), f"{where}: bad kind"
    assert len(p["desc"]) >= 25, f"{where}: description too short"
    assert len(p["tests"]) >= 6, f"{where}: need at least 6 tests, got {len(p['tests'])}"
    if kind == "function":
        for k in ("params", "ret"):
            assert k in p, f"{where}: missing '{k}'"
        for n, t in p["params"]:
            assert t in TYPES, f"{where}: unknown param type {t}"
        assert p["ret"] in TYPES and p["ret"] != "void", f"{where}: bad ret type {p['ret']}"
        p.setdefault("cmp", "exact")
        assert p["cmp"] in CMPS, f"{where}: bad cmp"
        for i, t in enumerate(p["tests"]):
            assert isinstance(t, list) and len(t) == len(p["params"]), f"{where}: test {i} needs {len(p['params'])} args"
    elif kind == "design":
        assert "ctor" in p and "methods" in p, f"{where}: design needs ctor + methods"
        for _, t in p["ctor"]:
            assert t in TYPES, f"{where}: unknown ctor type {t}"
        for m in p["methods"]:
            assert m[2] in TYPES, f"{where}: unknown method return type {m[2]}"
            for _, t in m[1]:
                assert t in TYPES, f"{where}: unknown method param type {t}"
        assert inspect.isclass(p["ref"]) and p["ref"].__name__ == p["fn"], f"{where}: ref must be a class named {p['fn']}"
        for i, t in enumerate(p["tests"]):
            assert set(t) == {"ops", "args"} and len(t["ops"]) == len(t["args"]), f"{where}: bad design test {i}"
            assert t["ops"][0] == p["fn"], f"{where}: test {i} must start with the constructor"
    else:  # codec
        assert inspect.isclass(p["ref"]) and p["ref"].__name__ == p["fn"], f"{where}: ref must be a class named {p['fn']}"
        p.setdefault("cmp", "exact")


def build_one(p):
    validate_shape(p)
    where = label(p)
    kind, tests_out = p["kind"], []

    for i, t in enumerate(p["tests"]):
        try:
            if kind == "function":
                exp = run_function(p, p["ref"], t)
                if "brute" in p and len(json.dumps(t)) <= 600:   # brute force only on small tests
                    b = run_function(p, p["brute"], t)
                    assert same(p["cmp"], exp, b), f"brute != ref on test {i}: ref={exp} brute={b}"
                tests_out.append({"in": t, "out": exp})
            elif kind == "design":
                exp = run_design(p, p["ref"], t)
                if "brute" in p and len(json.dumps(t)) <= 600:
                    b = run_design(p, p["brute"], t)
                    assert design_same(exp, b), f"brute != ref on test {i}"
                tests_out.append({"in": t, "out": exp})
            else:
                ref = p["ref"]()
                root = arr_to_tree(t)
                back = tree_to_arr(ref.deserialize(ref.serialize(root)))
                want = tree_to_arr(arr_to_tree(t))
                assert back == want, f"codec round trip failed on test {i}: {back} != {want}"
                tests_out.append({"in": t, "out": want})
        except AssertionError:
            raise
        except Exception:
            raise AssertionError(f"{where}: test {i} raised\n{traceback.format_exc()}")

    # official examples must agree with the reference solution
    for ex in p.get("examples", []):
        args, want = ex
        if kind == "function":
            got = run_function(p, p["ref"], args)
            assert same(p["cmp"], got, want), f"{where}: example {args} -> ref gave {got}, expected {want}"
        elif kind == "design":
            got = run_design(p, p["ref"], args)
            assert design_same(got, want), f"{where}: design example gave {got}, expected {want}"
    if kind != "codec":
        assert p.get("examples"), f"{where}: provide at least one official `examples` entry to sanity-check ref"

    src = textwrap.dedent(inspect.getsource(p["ref"]))
    if kind == "function":
        py = f"{src}\nclass Solution:\n    def {p['fn']}(self, *args):\n        return {p['ref'].__name__}(*args)\n"
    else:
        py = src

    out = {k: p[k] for k in ("lc", "id", "title", "fn", "kind", "desc", "hint") if k in p}
    out["notes"] = p.get("notes", [])
    out["cmp"] = p.get("cmp", "exact")
    for k in ("params", "ret", "ctor", "methods"):
        if k in p:
            out[k] = p[k]
    out["tests"] = tests_out
    out["refPy"] = py
    return out


def write_warmup_js(problems, dest):
    groups, start = {}, []
    for q in sorted(problems, key=lambda q: q["id"]):
        head, idx = q["id"].rsplit("-", 1)
        row = (int(idx), [q["title"], q["desc"], q["hint"]])
        if head == "start":
            start.append(row)
        else:
            groups.setdefault(int(head), []).append(row)
    j = lambda v: json.dumps(v, ensure_ascii=False)
    lines = ["// GENERATED by scripts/build_problems.py --set warmups. Edit the specs in scripts/warmups/, not this file.",
             "// Key = the must-do problem the warm-up is related to.  Value = [title, question, hint][].",
             "export const WARMUPS = {"]
    for parent in sorted(groups):
        rows = [r for _, r in sorted(groups[parent], key=lambda x: x[0])]
        lines.append(f"  {parent}: [")
        lines += [f"    {j(r)}," for r in rows]
        lines.append("  ],")
    lines += ["};", "", "export const WARMUP_START = ["]
    lines += [f"  {j(r)}," for _, r in sorted(start, key=lambda x: x[0])]
    lines += ["];", ""]
    dest.write_text("\n".join(lines), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--set", choices=["problems", "warmups"], default="problems", help="which specs to build")
    ap.add_argument("--batch", action="append", help="batch name(s) without .py (default: all, ignoring names starting with _)")
    ap.add_argument("--check", action="store_true", help="validate only, write nothing")
    a = ap.parse_args()

    folder = "batches" if a.set == "problems" else "warmups"
    names = a.batch or sorted(f.stem for f in (ROOT / folder).glob("*.py") if not f.stem.startswith("_"))
    problems, errors, seen = [], [], set()
    for n in names:
        for p in load(folder, n):
            try:
                key = p.get("id", p.get("lc"))
                assert key not in seen, f"{key} defined twice"
                seen.add(key)
                problems.append(build_one(p))
                print(f"  ok   {label(p):<60} ({len(p['tests'])} tests)")
            except AssertionError as e:
                errors.append(str(e))
                print(f"  FAIL {label(p)}\n       {str(e)[:600]}")
            except Exception:
                errors.append(traceback.format_exc())
                print(f"  FAIL {label(p)}\n{traceback.format_exc()[:800]}")

    print(f"\n{len(problems)} specs ok, {len(errors)} failed")
    if errors:
        sys.exit(1)
    if not a.check:
        src = ROOT.parent / "src"
        if a.set == "problems":
            dest = src / "problems.json"
        else:
            dest = src / "warmupProblems.json"
            write_warmup_js(problems, src / "warmups.js")
            print(f"wrote {src / 'warmups.js'}")
        # reference solutions are NOT shipped to the browser (they would give away the answers); they stay here for the self-test
        refs = {str(q.get("id", q.get("lc"))): q.pop("refPy") for q in problems}
        (ROOT / f"refs_{a.set}.json").write_text(json.dumps(refs), encoding="utf-8")
        dest.write_text(json.dumps(problems, separators=(",", ":")), encoding="utf-8")
        print(f"wrote {dest} ({dest.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
