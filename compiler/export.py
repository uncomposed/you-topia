"""Build the page that shows what the solver found: python -m compiler.export out.html"""
import json
import sys
from itertools import product
from multiprocessing import Pool
from pathlib import Path

from . import language, solve

HERE = Path(__file__).parent
ORDER = ["summer-camp-forever", "more-utopia", "marx-engels-manifesto", "bellamy-looking-backward", "morris-nowhere"]
SHORT = {"summer-camp-forever": "Summer Camp Forever", "more-utopia": "More", "marx-engels-manifesto": "Marx and Engels",
         "bellamy-looking-backward": "Bellamy", "morris-nowhere": "Morris"}


def rule_view(u, b):
    who = {k: v for k, v in b.who.items()}
    return {"id": b.id, "kind": b.kind, "matter": b.matter, "mode": b.mode, "answer": b.answer, "who": solve.say(who, "everyone") if who else "",
            "only": b.only, "at": b.at, "quote": b.quote, "source": u.sources.get(b.source, ""), "to": b.to, "nearby": b.nearby, "inferred": b.inferred,
            "because": [{"text": r["text"], "rests": [f"{x}={v}" for x, v in r["rests"]]} for r in b.reasons], "value": b.value}


def export(uid):
    u = language.load(HERE / f"encodings/{uid}.utopia")
    r = solve.run(u)
    holes = solve.holes(u, r)
    c = solve.conclusions(r)
    status = {}
    for m in solve.asked(u):
        cases = solve.cases_of(m, bool(u.lower_group))
        got = [c.get((m, solve.name(p))) for p in cases]
        n = len(cases)
        status[m] = {"answered": sum(bool(g) and g != {"open"} for g in got) / n, "open": sum(g == {"open"} for g in got) / n,
                     "silent": sum(not g for g in got) / n}
    used = sorted({x for b in u.rules for y in b.reasons for x, _ in y["rests"]})
    base = solve.assumed(u)
    start = {x: base.get(x) or next(v for b in u.rules for y in b.reasons for k, v in y["rests"] if k == x) for x in used}
    before = set(solve.reasons(u)["lost"])
    switches = {}
    for flips in product([False, True], repeat=len(used)):
        world = {x: (("no" if start[x] == "yes" else "yes") if f else start[x]) for x, f in zip(used, flips)}
        got = solve.reasons(u, world)
        gone = [x for x in got["lost"]]
        now = {h[0] for h in solve.run(u.without(gone)).get("hole", [])} - {h["matter"] for h in holes}
        switches["".join("1" if f else "0" for f in flips)] = {"lost": gone, "stands": len(got["stands"]), "unstated": len(got["no_reason_given"]), "new_holes": sorted(now)}
    readings = [language.load(HERE / f"encodings/readings/{uid}.{x}.utopia") for x in "ab"]
    two = solve.compare_readings(*readings)
    return {"id": uid, "title": u.title, "short": SHORT[uid], "status": status, "tensions": solve.tensions(u, r), "repairs": solve.repairs(u),
            "holes": holes, "warnings": solve.warnings(u, r), "unkept": solve.unkept(u), "worst": solve.worst_placed(u, r), "quiz": solve.quiz(u),
            "blocks": {b.id: rule_view(u, b) for b in u.blocks}, "assumptions": start, "unsettled": [x for x in used if x not in base], "lost_already": sorted(before), "switches": switches,
            "options": solve.try_options(HERE / f"encodings/{uid}.utopia"),
            "only_by_inference": [w["kind"] for w in solve.warnings(u.stated_only()) if w["kind"] not in {x["kind"] for x in solve.warnings(u, r)}],
            "readings": {k: two[k] for k in ("cases", "same", "matters_compared", "matters_that_differ", "matters_in_conflict")},
            "settled": json.loads((HERE / f"encodings/{uid}.settled.json").read_text())}


def main(out):
    us = {i: language.load(HERE / f"encodings/{i}.utopia") for i in ORDER}
    with Pool() as pool:
        utopias = pool.map(export, ORDER)
    data = {"utopias": utopias,
            "pairs": {f"{a}|{b}": solve.compare(us[a], us[b]) for n, a in enumerate(ORDER) for b in ORDER[n + 1:]},
            "beside": {f"{a}|{b}": solve.beside(us[a], us[b]) for a in ORDER for b in ORDER},
            "matters": {m: {"ask": d["ask"], "severity": d["severity"]} for m, d in solve.MATTERS.items()},
            "assumptions": {k: v["says"] for k, v in language.WORLD["assumptions"].items()},
            "imported": json.loads((HERE / "imported.json").read_text()), "short": SHORT}
    text = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    Path(out).write_text((HERE / "page.html").read_text().replace("/*DATA*/null", text))
    print(f"{out}: {len(text) // 1024} KB of findings")


if __name__ == "__main__":
    main(sys.argv[1])
