#!/usr/bin/env python3
"""Check the worst-off lens, and work out who it points to.

    python scripts/check_lens.py             every person has every verdict, and each rests on a real rule
    python scripts/check_lens.py --books     also look up each quoted passage in the online books (needs a network)
    python scripts/check_lens.py --accept    record the rules as they are now, after rereading the verdicts that rest on them
"""
import hashlib, json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
LENS = ROOT / "lenses/worst-off"
LOCK = LENS / "rules-seen.json"

def load(p): return json.loads(pathlib.Path(p).read_text())

def rules(u):
    """Everything in a utopia a verdict may rest on: id -> the words it says."""
    out = {d["id"]: d["answer"] for s in u["slots"].values() for d in s.get("decisions", [])}
    out.update({e["id"]: e["event"] + " " + e["response"] for e in u["constraints"]["stress_events"]})
    out.update({a["id"]: a["statement"] for a in u["constraints"]["assumptions"]})
    return out

def verdicts(isle, checks):
    """role id -> check id -> verdict. What is said of one person wins over what is said of everyone."""
    return {r: {c: own.get(c) or isle["everyone"].get(c) for c in checks} for r, own in isle["people"].items()}

def worse(a, b):
    """True if a fails every check that b fails, and at least one more. Checks not asked of either one are left out."""
    both = [c for c in a if "na" not in (a[c]["verdict"], b[c]["verdict"])]
    fa, fb = ({c for c in both if x[c]["verdict"] == "no"} for x in (a, b))
    return fb < fa

def standing(v):
    """Who no one else is worse than, and who might be level with them if the silences turned out badly."""
    fails = {r: [c for c, x in cs.items() if x["verdict"] == "no"] for r, cs in v.items()}
    worst = [r for r in v if fails[r] and not any(worse(v[o], v[r]) for o in v if o != r)]
    # Read every "can't tell" of b as a no, unless a has the same gap. If a is still worse, b is ruled out.
    def sure(a, b):
        return worse(a, {c: {"verdict": "no"} if b[c]["verdict"] == "unknown" and a[c]["verdict"] != "unknown" else b[c] for c in b})
    maybe = [r for r in v if worst and r not in worst and not any(sure(v[w], v[r]) for w in worst)]
    beaten = {r: next(w for w in worst if worse(v[w], v[r])) for r in v if r not in worst and any(worse(v[w], v[r]) for w in worst)}
    return {"worst": worst, "maybe": maybe, "beaten_by": beaten, "fails": fails}

def main():
    lens, bad, seen = load(LENS / "lens.json"), [], {}
    checks = [c["id"] for c in lens["checks"]]
    old = load(LOCK) if LOCK.exists() else {}
    books = "--books" in sys.argv
    for p in sorted((LENS / "islands").glob("*.json")):
        isle, name = load(p), p.stem
        u = load(ROOT / f"utopias/{name}/utopia.json"); known = rules(u); roles = [r["id"] for r in u["roles"]]
        say = lambda m: bad.append(f"{name}: {m}")
        if isle["utopia"] != name: say("the file name and the utopia do not match")
        for r in roles:
            if r not in isle["people"]: say(f"{r} has no verdicts")
        for r in isle["people"]:
            if r not in roles: say(f"{r} is not a person in the entry")
        cited, passages = set(), []
        def rests(where, items):
            for b in items:
                if isinstance(b, dict): passages.append((where, b))
                elif b != "role" and b not in known: say(f"{where} rests on {b}, which is not in the entry")
                elif b != "role": cited.add(b)
        cells = [("everyone", c, x) for c, x in isle["everyone"].items()] + [(r, c, x) for r, o in isle["people"].items() for c, x in o.items() if c != "misses"]
        for who, c, x in cells:
            at = f"{who}/{c}"
            if c not in checks: say(f"{at} is not a check"); continue
            if x["verdict"] not in lens["verdicts"]: say(f"{at} has an unknown verdict"); continue
            if not x.get("why"): say(f"{at} gives no reason")
            if x["verdict"] == "unknown":
                if x.get("silence") not in lens["silences"]: say(f"{at} cannot tell, but does not say whose silence it is")
            elif x["verdict"] != "na" and not x.get("because"): say(f"{at} rests on nothing")
            if x["verdict"] in ("unknown", "na") and x.get("because"): say(f"{at} rests on a rule but gives no answer")
            rests(at, x.get("because", []))
        for r, cs in verdicts(isle, checks).items():
            for c, x in cs.items():
                if not x: say(f"{r} has no verdict on {c}")
        reply = isle.get("reply")
        if reply:
            if reply.get("rests"): rests("reply", [reply["rests"]])
            elif reply.get("opens"): passages.append(("reply", reply))
            else: say("the reply rests on nothing")
        now = {k: hashlib.sha256(known[k].encode()).hexdigest()[:12] for k in sorted(cited)}
        seen[name] = now
        if "--accept" not in sys.argv:
            for k, h in now.items():
                if old.get(name, {}).get(k) != h:
                    at = sorted({f"{w}/{c}" for w, c, x in cells if k in x.get("because", [])}) or ["reply"]
                    say(f"rule {k} has changed. Reread {', '.join(at)}, then run with --accept")
        if books and passages:
            from check_passages import text
            t = text(load(ROOT / f"utopias/{name}/passages.json")["text"])
            for at, b in passages:
                if b["opens"] not in t: say(f"{at}: “{b['opens']}” is not in the book")
        if not bad:
            s = standing(verdicts(isle, checks))
            print(f"ok   {name}: {', '.join(s['worst']) or 'nobody fails a check'}" + (f"  (can't rule out: {', '.join(s['maybe'])})" if s["maybe"] else ""))
    if "--accept" in sys.argv: LOCK.write_text(json.dumps(seen, indent=1) + "\n")
    for b in bad: print("FAIL", b)
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
