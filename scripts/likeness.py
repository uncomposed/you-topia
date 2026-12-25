#!/usr/bin/env python3
"""Would a "most like" label hold up? The site shows none. Run this before anyone brings it back; docs/scales.md says what to do with the answer.

A nearest match passes only if it shares at least six settled scales with the island, has no tie, and stays the nearest
when any one scale is dropped and when any one of the island's own places moves by one step.
Passing is not enough: someone must also read both books for a founding rule of one that the other forbids.
"""
import json, pathlib
ROOT, NEED = pathlib.Path(__file__).resolve().parent.parent, 6
d = json.loads((ROOT / "site/ideas.json").read_text())
AXES = [a["id"] for a in d["axes"]]
places = {u: {a: x["axes"][a]["at"] for a in AXES} for u, x in d["utopias"].items()}

def nearest(u, mine, axes):
    """The utopias with the smallest average gap, over the scales both settle. Silence never counts."""
    far = {}
    for v, theirs in places.items():
        both = [a for a in axes if mine[a] is not None and theirs[a] is not None]
        if v != u and len(both) >= NEED: far[v] = round(sum(abs(mine[a] - theirs[a]) for a in both) / len(both), 6)
    return {v for v in far if far[v] == min(far.values())}, min(far.values(), default=None)

def check(u):
    mine = places[u]; best, gap = nearest(u, mine, AXES)
    if not best: return "no match", best, gap, set()
    others = set()
    for a in AXES:
        others |= nearest(u, mine, [b for b in AXES if b != a])[0]
        for step in (-1, 1):
            if mine[a] is not None and 0 <= mine[a] + step <= 4: others |= nearest(u, {**mine, a: mine[a] + step}, AXES)[0]
    others -= best
    return ("tie" if len(best) > 1 else "changes" if others else "holds"), best, gap, others

if __name__ == "__main__":
    out = {u: check(u) for u in places}
    for u, (how, best, gap, others) in out.items():
        print(f"{how:9}{u}: {' = '.join(sorted(best)) or '-'}" + (f" (average gap {gap:.2f})" if best else "") + (f"; one small change makes it {', '.join(sorted(others))}" if others else ""))
    n = sum(x[0] == "holds" for x in out.values())
    print(f"{n} of {len(out)} hold. {'Fewer than half, so leave the label out.' if n * 2 < len(out) else 'Half or more: now read the books for contradictions.'}")
