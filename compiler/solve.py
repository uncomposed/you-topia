"""Hand a compiled utopia to clingo and put its answers into plain groups."""
from itertools import combinations, product
from pathlib import Path

import clingo

from .language import WORLD

RULES = (Path(__file__).parent / "rules.lp").read_text()
MATTERS = WORLD["matters"]
BOTH = " and also "
CAVEAT = ("The solver is certain only about this encoding. If a rule was translated wrongly, the answer is wrong. "
          "A hole is a gap relative to the people and situations in this model, and there are others it cannot see.")


def people(lower=True):
    out = []
    keys = WORLD["people"]
    for sex, age, health, standing, belief in product(keys["sex"], keys["age"], keys["health"], keys["standing"], keys["belief"]):
        if standing == "lower" and not lower:
            continue
        base = {"sex": sex, "age": age, "health": health, "standing": standing, "belief": belief}
        for fam in (keys["family"] if age == "child" else [None]):
            out.append({**base, "family": fam} if fam else base)
    return out


PLACES = [{"outage": o} for o in WORLD["place"]["outage"]]


def asked(*us):
    """The questions that make sense for these utopias."""
    return {m: d for m, d in MATTERS.items() if any(u.asked(m) for u in us)}


def cases_of(matter, lower=True):
    m = MATTERS[matter]
    if m["about"] == "place":
        return PLACES if m.get("uses") else PLACES[:1]
    return [p for p in people(lower) if all(p.get(k) in v for k, v in m["about"].items())]


def q(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"').replace("\n", " ") + '"'


def name(p):
    if "outage" in p:
        return f'place({q(p["outage"])})'
    return "p(" + ",".join(q(p.get(k, "-")) for k in WORLD["people"]) + ")"


def facts(u, world):
    lower = bool(u.lower_group)
    who = {name(p): p for p in people(lower) + PLACES}
    f = []
    for n, p in who.items():
        f.append(f"person({n}).")
        f += [f"attr({n},{q(k)},{q(v)})." for k, v in p.items()]
    for m, d in asked(u).items():
        if "guarantee" in d:
            f.append(f"guarantee({q(m)},{q(d['guarantee'])}).")
        if "failure" in d:
            f.append(f"failure({q(m)},{q(d['failure'])}).")
        f += [f"answer({q(m)},{q(a)})." for a in d["answers"]]
        f += [f"relevant({q(m)},{name(p)})." for p in cases_of(m, lower)]
        if d.get("many"):
            f.append(f"many({q(m)}).")
        if d.get("promise"):
            f.append(f"promise({q(m)}).")
    for c in WORLD["cannot_happen"]:
        f += [f"impossible({q(c['matter'])},{name(p)},{q(c['answer'])})." for p in cases_of(c["matter"], lower)
              if all(p.get(k) == v for k, v in c["who"].items())]
    for c in WORLD["clashes"]:
        f.append(f"clash({q(c['a'][0])},{q(c['a'][1])},{q(c['b'][0])},{q(c['b'][1])}).")
        if c.get("strict"):
            f.append(f"strict({q(c['a'][0])},{q(c['a'][1])},{q(c['b'][0])},{q(c['b'][1])}).")
        f += [f"only_for({q(c['a'][0])},{q(c['b'][0])},{q(v)})." for v in c.get("standing", [])]
    f += [f"needs({q(n['matter'])},{q(n['answer'])},{q(n['assumption'])},{n['value']})." for n in WORLD["needs"]]
    hidden = sorted({b.only for b in u.rules if b.only})
    for c in WORLD["implies"]:
        f.append(f"implies({q(c['if'][0])},{q(c['if'][1])},{q(c['then'][0])},{q(c['then'][1])}).")
    f.append('scenario("none").')
    # every combination of hidden conditions, or up to three at once when there are many
    for size in range(1, (len(hidden) if len(hidden) <= 6 else 3) + 1):
        for on in combinations(hidden, size):
            f.append(f"scenario({q(BOTH.join(on))}).")
            f += [f"active({q(BOTH.join(on))},{q(x)})." for x in on]
    for b in u.blocks:
        i = q(b.id)
        for k, vs in b.who.items():
            f.append(f"cond({i},{q(k)}).")
            f += [f"allows({i},{q(k)},{q(v)})." for v in vs]
        if b.kind == "rule":
            f.append(f"rule({i},{q(b.matter)},{b.mode},{q(b.answer)}).")
            f += [f"overrides({i},{q(o)})." for o in b.overrides]
            if b.only:
                f.append(f"only({i},{q(b.only)}).")
            if b.by:
                f.append(f"by({i}). keeper({i},{q(b.by)}).")
            for n, r in enumerate(b.reasons):
                f.append(f"reason({i},{n}).")
                f += [f"rests({i},{n},{q(x)},{v})." for x, v in r["rests"]]
        elif b.kind in ("open", "silent"):
            f.append(f"{b.kind}({i},{q(b.matter)}).")
            if b.to:
                f.append(f"to({i},{q(b.to)}).")
        elif b.kind == "assume":
            f.append(f"assumed({q(b.matter)},{b.value}).")
    f += [f"world({q(x)},{v})." for x, v in world.items()]
    return "\n".join(f), who


def assumed(u):
    """The world a utopia believes in. Where it contradicts itself, neither side is used."""
    seen = {}
    for b in u.of("assume"):
        seen.setdefault(b.matter, set()).add(b.value)
    return {x: v.pop() for x, v in seen.items() if len(v) == 1}


def run(u, world=None):
    """One exact answer: every conflict, hole and reason under this world."""
    world = assumed(u) if world is None else world
    program, who = facts(u, world)
    ctl = clingo.Control(["--warn=none"])
    ctl.add("base", [], RULES + "\n" + program)
    ctl.ground([("base", [])])
    out = {}
    with ctl.solve(yield_=True) as handle:
        models = 0
        for model in handle:
            models += 1
            for s in model.symbols(atoms=True):
                out.setdefault(s.name, []).append([a.string if a.type == clingo.SymbolType.String else str(a) for a in s.arguments])
        if models != 1:
            raise RuntimeError(f"expected exactly one answer, got {models}")
    out["who"] = who
    return out


# ---- turning lists of people into short descriptions

def describe(group, universe):
    """The fewest attribute=value descriptions that cover `group` and nobody else in `universe`."""
    key = lambda p: tuple(sorted(p.items()))
    target, everyone = {key(p) for p in group}, {key(p): p for p in universe}
    outside = [p for k, p in everyone.items() if k not in target]
    if not outside:
        return [{}]
    options = {}
    for p in universe:
        for k, v in p.items():
            options.setdefault(k, [])
            if v not in options[k]:
                options[k].append(v)
    keys = [k for k in options if len(options[k]) > 1 or any(k not in p for p in universe)]
    cubes = []
    for size in range(1, len(keys) + 1):
        for ks in combinations(keys, size):
            sets = [[c for r in range(1, max(2, len(options[k]))) for c in combinations(options[k], r)] for k in ks]
            for vals in product(*sets):
                cube = dict(zip(ks, vals))
                hit = {k for k, p in everyone.items() if all(p.get(a) in v for a, v in cube.items())}
                if hit and hit <= target:
                    cubes.append((hit, cube))
        if set().union(*[h for h, _ in cubes] or [set()]) == target:
            break
    left, chosen = set(target), []
    while left:
        hit, cube = max(cubes, key=lambda c: (len(c[0] & left), -sum(len(v) for v in c[1].values())))
        chosen.append({k: list(v) for k, v in cube.items()})
        left -= hit
    return chosen


WORDS = {"3-days": "for three days", "7-days": "for seven days", "longer": "for more than seven days",
         "convict": "being punished for a crime", "lower": "in the lower group", "stranger": "a stranger", "member": "a member",
         "ill": "too ill to work", "well": "in good health", "orphan": "an orphan", "parents": "with living parents",
         "dissents": "of another belief", "shares": "of the shared belief"}


def say(cube, everyone="everyone it could apply to"):
    if not cube:
        return everyone
    w = lambda vs: " or ".join(WORDS.get(v, v) for v in vs)
    noun = []
    if "sex" in cube and "age" in cube and cube["age"] == ["child"]:
        noun = ["a girl" if cube["sex"] == ["woman"] else "a boy"]
    else:
        if "sex" in cube:
            noun.append("a woman" if cube["sex"] == ["woman"] else "a man")
        if "age" in cube:
            a = {"child": "a child", "adult": "an adult", "old": "an old person"}
            noun.append(" or ".join(a[v] for v in cube["age"]) if not noun else "aged as " + w(cube["age"]))
    rest = [w(cube[k]) for k in ("family", "health", "standing", "belief", "outage") if k in cube]
    return ", ".join(noun + rest) if noun else ("anyone " if "outage" not in cube else "") + ", ".join(rest)


def concrete(p):
    if "outage" in p:
        return "a community whose supplies have stopped " + WORDS[p["outage"]]
    noun = {("woman", "child"): "a girl", ("man", "child"): "a boy", ("woman", "adult"): "a woman", ("man", "adult"): "a man",
            ("woman", "old"): "an old woman", ("man", "old"): "an old man"}[(p["sex"], p["age"])]
    bits = [WORDS[p[k]] for k in ("family", "health", "standing", "belief") if k in p and p[k] not in ("well", "member", "shares", "parents")]
    return ", ".join([noun] + bits)


KINDS = {
    "two_orders": "They require different things, and only one can happen.",
    "ordered_and_banned": "One requires what the other rules out.",
    "allowed_and_banned": "One allows what the other rules out.",
    "fixed_but_allowed_otherwise": "One says it always goes one way, the other allows another way, and neither is marked as the exception.",
    "handed_over_but_fixed": "The choice is handed to someone else, and a rule has already made it.",
    "two_deciders": "The same choice is handed to two different deciders.",
    "clash": "The two answers cannot both be true.",
    "no_choice": "The choice is handed to someone else, and rules forbid all but one answer.",
    "nothing_left": "Together these rules forbid every possible answer.",
    "broken": "The rule cannot be carried out for this person.",
    "undercut": "The answer needs something the utopia itself assumes is false.",
    "torn": "The utopia assumes this is true and also that it is false.",
}


def tensions(u, facts_out=None):
    """Smallest sets of statements that conflict, each with a concrete person."""
    r = facts_out or run(u)
    who, blocks, groups = r["who"], {b.id: b for b in u.blocks}, {}
    def add(kind, ids, p, scenario, why=""):
        g = groups.setdefault((kind, tuple(sorted(ids))), {"kind": kind, "rules": sorted(ids), "people": [], "only": set(), "why": why or KINDS[kind]})
        g["people"].append(who[p])
        g["only"].add(scenario)
    for kind, a, b, p, s in r.get("conflict", []):
        why = ""
        if kind == "clash":
            x, y = blocks[a], blocks[b]
            # a "never" rule fixes some other answer, so only orders and permissions must match the table
            fit = lambda side, z: side[0] == z.matter and (z.mode == "never" or side[1] == z.answer)
            table = WORLD["clashes"] + [{"a": c["then"], "b": c["if"], "why": c["why"]} for c in WORLD["implies"]]
            why = next(c["why"] for c in table if fit(c["a"], x) and fit(c["b"], y))
            why = why[0].upper() + why[1:] + "."
        add(kind, (a, b), p, s, why)
    for m, p, s in r.get("nothing_left", []):
        live = {x[0] for x in r["live"] if x[1] == p and x[2] == s}
        first = {}
        for b in u.rules:  # one rule per forbidden answer is enough
            if b.id in live and b.matter == m and b.mode == "never":
                first.setdefault(b.answer, b.id)
        add("nothing_left", first.values(), p, s)
    for i, x, p, s in r.get("undercut", []):
        add("undercut", [i] + [b.id for b in u.of("assume") if b.matter == x], p, s)
    for i, p, s in r.get("no_choice", []):
        live = {x[0] for x in r["live"] if x[1] == p and x[2] == s}
        add("no_choice", [i] + [b.id for b in u.rules if b.id in live and b.matter == blocks[i].matter and b.mode == "never"], p, s)
    for i, p, s in r.get("broken", []):
        why = next(c["why"] for c in WORLD["cannot_happen"] if c["matter"] == blocks[i].matter and c["answer"] == blocks[i].answer)
        add("broken", (i,), p, s, KINDS["broken"] + f" In this case {why}.")
    out = []
    for g in groups.values():
        matter = next(blocks[i].matter for i in g["rules"] if blocks[i].kind != "assume")
        people_ = [p for p in g["people"] if "outage" not in p] or g["people"]
        g["matter"] = matter
        g["severity"] = max(MATTERS[blocks[i].matter]["severity"] for i in g["rules"] if blocks[i].kind != "assume")
        g["example"] = concrete(people_[0]) if len(people_[0]) > 1 or MATTERS[matter].get("uses") else "the whole place"
        g["count"] = len({name(p) for p in people_})
        if "none" in g["only"]:
            g["only"] = []
        else:  # keep only the smallest combination of hidden conditions that triggers it
            least = min(x.count(BOTH) for x in g["only"])
            g["only"] = sorted(x for x in g["only"] if x.count(BOTH) == least)
            if least:
                g["why"] += " This assumes one person can be both, which the solver cannot know."
        del g["people"]
        out.append(g)
    for (x,) in r.get("torn", []):
        out.append({"kind": "torn", "rules": [b.id for b in u.of("assume") if b.matter == x], "matter": x, "severity": 3, "why": KINDS["torn"], "example": "the whole place", "count": 1, "only": []})
    return sorted(out, key=lambda g: (-g["severity"], -g["count"], g["rules"]))


def holes(u, facts_out=None):
    r = facts_out or run(u)
    who, noted, by = r["who"], {tuple(x) for x in r.get("noted", [])}, {}
    for m, p in r.get("hole", []):
        by.setdefault((m, (m, p) in noted), []).append(who[p])
    out = []
    for (m, looked), group in by.items():
        everybody = cases_of(m, bool(u.lower_group))
        cubes = describe(group, everybody)
        place = MATTERS[m]["about"] == "place"
        out.append({"matter": m, "ask": MATTERS[m]["ask"], "severity": MATTERS[m]["severity"], "looked": looked,
                    "who": ["the whole place" if place and not c else say(c, "everyone") for c in cubes], "share": round(len(group) / len(everybody), 2),
                    "example": concrete(group[0]) if not place or MATTERS[m].get("uses") else "the whole place",
                    "nearby": [b.nearby for b in u.of("silent") if b.matter == m and b.nearby] if looked else []})
    return sorted(out, key=lambda h: (-h["severity"], -h["share"], h["matter"]))


def worst_placed(u, facts_out=None):
    """The person with the most serious silence around them, and what is missing."""
    r = facts_out or run(u)
    missing = {}
    for m, p in r.get("hole", []):
        if not p.startswith("place"):
            missing.setdefault(p, []).append(m)
    if not missing:
        return None
    rank = lambda ms: (sum(MATTERS[m]["severity"] == 3 for m in ms), sum(MATTERS[m]["severity"] for m in ms))
    top = max(rank(ms) for ms in missing.values())
    tied = [p for p in missing if rank(missing[p]) == top]
    # the person needing the fewest words
    p = min(tied, key=lambda n: (len(concrete(r["who"][n])), n))
    ms = sorted(missing[p], key=lambda m: -MATTERS[m]["severity"])
    return {"person": concrete(r["who"][p]), "matters": ms, "serious": top[0], "tied": len(tied)}


def reasons(u, switch=None):
    """Which rules lose every stated reason when assumptions are switched."""
    world = {**assumed(u), **(switch or {})}
    r = run(u, world)
    one = lambda k: sorted(x[0] for x in r.get(k, []))
    return {"lost": one("lost"), "stands": one("stands"), "no_reason_given": one("unreasoned")}


def repairs(u):
    """Every smallest choice of statements to reconsider so that no contradiction is left (at most eight are listed)."""
    sets = [t["rules"] for t in tensions(u) if t["kind"] != "torn"]
    if not sets:
        return []
    ctl = clingo.Control(["--opt-mode=optN", "--warn=none", "0"])
    prog = "".join("1 { drop(X) : in(%d,X) }.\n" % n + "".join(f"in({n},{q(x)})." for x in s) for n, s in enumerate(sets))
    ctl.add("base", [], prog + "\n#minimize { 1,X : drop(X) }. #show drop/1.")
    ctl.ground([("base", [])])
    found = set()
    with ctl.solve(yield_=True) as handle:
        for m in handle:
            if m.optimality_proven:
                found.add(tuple(sorted(s.arguments[0].string for s in m.symbols(shown=True))))
            if len(found) == 8:
                break
    return [list(x) for x in sorted(found)]


def repair(u):
    return (repairs(u) or [[]])[0]


def warnings(u, facts_out=None):
    """Gaps that only show when two matters are read together."""
    r, out = facts_out or run(u), []
    if r.get("trapped"):
        ps = [r["who"][x[0]] for x in r["trapped"]]
        out.append({"kind": "trapped", "who": [say(c, "everyone") for c in describe(ps, cases_of("leave", bool(u.lower_group)))],
                    "text": "If the people running their community mistreat them, no rule makes anyone outside it step in, and no rule says they may simply leave."})
    if r.get("trapped_nation"):
        ps = [r["who"][x[0]] for x in r["trapped_nation"]]
        out.append({"kind": "trapped_nation", "who": [say(c, "everyone") for c in describe(ps, cases_of("leave", bool(u.lower_group)))],
                    "text": "If the nation itself mistreats them, no rule names anyone who can put it right, and no rule says they may leave it."})
    for kind, matter, text in (("held", "leave", "The remedy is to move to another nation, and no rule says their own nation must let them go."),
                               ("stuck", "moving", "The remedy is to move to another nation, and nothing says how they would get there.")):
        if r.get(kind):
            ps = [r["who"][x[0]] for x in r[kind]]
            out.append({"kind": kind, "who": [say(c, "everyone") for c in describe(ps, cases_of(matter, bool(u.lower_group)))], "text": text})
    if "no_door" in r:
        out.append({"kind": "no_door", "who": ["the whole place"], "text": "The remedy is to move to another nation, and no nation is certain to take people in."})
    if r.get("voiceless"):
        ps = [r["who"][x[0]] for x in r["voiceless"]]
        out.append({"kind": "voiceless", "who": [say(c, "everyone") for c in describe(ps, cases_of("say", bool(u.lower_group)))],
                    "text": "Its own people are the remedy when a nation fails, and no rule gives them a say in it."})
    if "hostage" in r:
        out.append({"kind": "hostage", "who": ["the whole place"], "text": "The second supplier is in another nation, and no rule stops whoever controls it from refusing."})
    if r.get("stranded"):
        ps = [r["who"][x[0]] for x in r["stranded"]]
        out.append({"kind": "stranded", "who": [say(c, "everyone") for c in describe(ps, cases_of("leave", bool(u.lower_group)))],
                    "text": "Their community may cut them off for not working, and no other community must take them in. Moving abroad is not certain either: it needs their nation to let them go and another one to accept them."})
    if "exposed" in r:
        out.append({"kind": "exposed", "who": ["the whole place"], "text": "Other countries may be of any kind, and nothing says what stops one of them from taking this one over."})
    if "pretext" in r:
        out.append({"kind": "pretext", "who": ["the whole place"], "text": "A shared danger keeps nations careful, but it is also a reason to attack a nation suspected of causing it. Nations are sovereign, so nobody may inspect one to settle the doubt."})
    if "dependent" in r:
        out.append({"kind": "dependent", "who": ["the whole place"], "text": "It cannot do without goods from elsewhere, and no rule stops a supplier from refusing."})
    pairs, block = {}, {b.id: b for b in u.blocks}
    for x, y, p in r.get("undone", []):
        pairs.setdefault((x, y), []).append(r["who"][p])
    for (x, y), ps in sorted(pairs.items()):
        dom = cases_of(block[x].matter if "outage" not in ps[0] else block[y].matter, bool(u.lower_group))
        whole = "outage" in ps[0]
        out.append({"kind": "undone", "who": ["the whole place"] if whole else [say(c, "everyone") for c in describe(ps, [p for p in dom if "outage" not in p] or ps)], "rules": [x, y],
                    "text": f"The first of these is settled, but the second lets each {block[y].to.replace('_', ' ')} decide something that would undo it."})
    if r.get("breakable"):
        out.append({"kind": "breakable", "who": ["the whole place"], "rules": sorted(x[0] for x in r["breakable"]),
                    "text": "Nations are sovereign, so nobody can make a nation keep these promises."})
    if "unmanned" in r:
        out.append({"kind": "unmanned", "who": ["the whole place"], "text": "It assumes some human work is needed, and no rule says who does it."})
    # a consequence the author has accepted is still reported, but not as an unanswered question
    accepted = {x.gap: x.id for x in u.of("accept")}
    for w in out:
        w["accepted"] = accepted.get(w["kind"])
    return out


def try_options(path):
    """Unsettled questions, each answered every way listed, and what the solver then finds."""
    from . import language
    import json as _json
    text, base = Path(path).read_text(), language.load(path)

    def found(u, r):
        """Every finding under its own key, so that two answers can be compared. A gap that lists promises counts once for each."""
        rows = {("contradiction", *t["rules"]): {"type": "contradiction", **t} for t in tensions(u, r)}
        for w in warnings(u, r):
            for ids in ([[x] for x in w["rules"]] if w["kind"] == "breakable" else [w.get("rules", [])]):
                rows[(w["kind"], *ids, *w["who"])] = {"type": "accepted" if w["accepted"] else "gap", **w, "rules": ids}
        return rows
    now = found(base, run(base))
    options = Path(str(path).replace(".utopia", ".options.json"))
    out = []
    for item in _json.loads(options.read_text()) if options.exists() else []:
        rows = []
        for o in item["options"]:
            u = language.parse(text + "\n" + "\n".join(o.get("add", [])) + "\n").without(o.get("drop", []))
            r = run(u)
            then = found(u, r)
            rows.append({"label": o["label"], "gone": [v for k, v in now.items() if k not in then], "new": [v for k, v in then.items() if k not in now],
                         "same": len(now.keys() & then.keys()), "tensions": tensions(u, r), "warnings": warnings(u, r), "holes": sorted(h["matter"] for h in holes(u, r))})
        out.append({"question": item["question"], "note": item.get("note", ""), "options": rows})
    return out


def unkept(u):
    return sorted(x[0] for x in run(u).get("unkept", []))


def conclusions(r):
    """(matter, person) -> set of answers, or 'open'; missing means a hole."""
    out = {}
    blocks_open = {(b, m) for b, m in r.get("open", [])}
    for m, p, a in r.get("says", []):
        out.setdefault((m, p), set()).add(a)
    for b, p in r.get("handed", []):
        for bb, m in blocks_open:
            if bb == b:
                out.setdefault((m, p), set()).add("open")
    return {k: frozenset(v) for k, v in out.items()}


def compare(a, b):
    """Differences between two utopias, sorted by whether they come from different assumptions."""
    wa, wb = assumed(a), assumed(b)
    split = {x: (wa[x], wb[x]) for x in wa if x in wb and wa[x] != wb[x]}
    ra, rb = run(a), run(b)
    ca, cb = conclusions(ra), conclusions(rb)
    lost_a = set(reasons(a, {x: v[1] for x, v in split.items()})["lost"]) - set(reasons(a)["lost"])
    lost_b = set(reasons(b, {x: v[0] for x, v in split.items()})["lost"]) - set(reasons(b)["lost"])
    given = lambda u: {x.id for x in u.rules if x.reasons}
    ga, gb = given(a), given(b)
    def makers(r, u, m, p):
        live = {x[0] for x in r.get("live", []) if x[1] == p and x[2] == "none"}
        return {x.id for x in u.rules if x.id in live and x.matter == m and x.mode != "never"}
    groups, agree, oneside = {}, set(), set()
    for k in set(ca) | set(cb):
        if k not in ca or k not in cb:
            oneside.add(k[0])
            continue
        if ca[k] & cb[k]:
            agree.add(k[0])
            continue
        m, p = k
        ma, mb = makers(ra, a, m, p), makers(rb, b, m, p)
        if (ma and ma <= lost_a) or (mb and mb <= lost_b):
            why = "assumptions"
        elif ma and mb and ma & ga - lost_a and mb & gb - lost_b:
            why = "choice"
        else:
            why = "cannot_tell"
        g = groups.setdefault((m, why, ca[k], cb[k]), {"matter": m, "ask": MATTERS[m]["ask"], "why": why, "a": sorted(ca[k]), "b": sorted(cb[k]), "a_rules": sorted(ma), "b_rules": sorted(mb), "people": []})
        g["people"].append(ra["who"][p])
    out = []
    for g in groups.values():
        dom = [p for p in cases_of(g["matter"], bool(a.lower_group and b.lower_group))]
        g["who"] = [say(c, "everyone") for c in describe(g.pop("people"), dom)]
        out.append(g)
    # exceptions the model cannot place on a person: shown apart, so "agree" never hides them
    extra = sorted({x.matter for u in (a, b) for x in u.rules if x.only})
    return {"agree_except_in_special_cases": sorted(set(extra) & (agree - {g["matter"] for g in out})), "different_assumptions": split, "differences": sorted(out, key=lambda g: (g["why"], g["matter"])),
            "agree_on": sorted(agree - {g["matter"] for g in out} - set(extra)), "only_one_answers": sorted(oneside - agree - {g["matter"] for g in out})}


def beside(a, b):
    """What goes wrong for `a` if `b` is its neighbour. Read off the answers both give about the outside world."""
    PLACE = name(PLACES[0])
    ca, cb = conclusions(run(a)), conclusions(run(b))
    mine, theirs = (lambda m: ca.get((m, PLACE), frozenset())), (lambda m: cb.get((m, PLACE), frozenset()))
    same, out = a.id == b.id, []
    if "yes" in theirs("take_land"):
        shield = sorted(mine("protected"))
        out.append({"kind": "threat" if not shield else "tested", "matters": ["take_land", "protected"], "shield": shield})
    if "yes" in theirs("step_in"):
        out.append({"kind": "meddled", "matters": ["step_in"]})
    if not same and mine("around") & {"mostly_like_it", "no_nations_left"}:
        out.append({"kind": "unlike", "matters": ["around"], "expects": sorted(mine("around"))})
    if not theirs("take_land"):
        out.append({"kind": "unknown", "matters": ["take_land"]})
    return out


def compare_readings(a, b):
    """Two encodings of one source: where do they behave differently?"""
    lower = bool(a.lower_group or b.lower_group)
    ca, cb = conclusions(run(a)), conclusions(run(b))
    rows = []
    same = total = 0
    for m in asked(a, b):
        n = {"same": [], "different": [], "only_a": [], "only_b": []}
        for p in cases_of(m, lower):
            k = (m, name(p))
            x, y = ca.get(k), cb.get(k)
            total += 1
            if x == y:
                same += 1
                n["same"].append(p)
            else:
                n["different" if x and y else "only_a" if x else "only_b"].append(p)
        for kind in ("different", "only_a", "only_b"):
            if n[kind]:
                first = [(m, name(p)) for p in n[kind]]
                rows.append({"matter": m, "kind": kind, "cases": len(n[kind]), "who": [say(c, "everyone") for c in describe(n[kind], cases_of(m, lower))],
                             "a": sorted({v for k in first for v in ca.get(k, [])}), "b": sorted({v for k in first for v in cb.get(k, [])})})
    return {"cases": total, "same": same, "matters_compared": len(asked(a, b)), "matters_that_differ": len({r["matter"] for r in rows}),
            "matters_in_conflict": len({r["matter"] for r in rows if r["kind"] == "different"}), "rows": rows}


# ---- the twelve fixed questions of the quiz

QUIZ = [("Enough", "enough"), ("Ground", "ground"), ("Coat", "essentials"), ("Refuse", "refuse"), ("Rule", "lawmaker"), ("Outvoted", "outvoted"),
        ("Harm", "harm"), ("Religion", "religion"), ("Baby", "raising"), ("Worse", None), ("Different", "different"), ("Change", "change")]
FEWER_RIGHTS = ["essentials", "work_duty", "say", "speak", "religion", "care", "top_job", "leave"]


def quiz(u):
    r = run(u)
    c, lower, out = conclusions(r), bool(u.lower_group), []
    contested = {(blocks_matter, p) for blocks_matter, p in ((next(b.matter for b in u.rules if b.id == x[1]), x[3]) for x in r.get("conflict", []) if any(b.id == x[1] for b in u.rules)) }
    for title, m in QUIZ:
        if m is None:
            out.append({"q": title, **worse(u, c, lower)})
            continue
        dom = [p for p in cases_of(m, lower) if p.get("standing", "member") == "member" and p.get("family", "parents") == "parents"]
        got = {}
        for p in dom:
            got.setdefault(c.get((m, name(p))), []).append(p)
        known = {k: v for k, v in got.items() if k}
        if any((m, name(p)) in contested for p in dom):
            out.append({"q": title, "status": "contradictory", "answers": sorted(set().union(*known))})
        elif not known:
            out.append({"q": title, "status": "not determined", "answers": []})
        elif len(got) == 1:
            k = next(iter(known))
            out.append({"q": title, "status": "left open" if k == {"open"} else "answered", "answers": sorted(k)})
        else:
            out.append({"q": title, "status": "depends on who", "answers": [{"who": [say(x, "everyone") for x in describe(v, dom)], "answer": sorted(k) if k else ["not determined"]} for k, v in got.items()]})
    return out


def worse(u, c, lower):
    """Compare each person with the same person minus one trait, on matters whose answers run from best to worst."""
    found, compared = {}, 0
    for trait, low, high, label in (("sex", "woman", "man", "women"), ("sex", "man", "woman", "men"), ("standing", "convict", "member", "people being punished"), ("standing", "lower", "member", "the lower group")):
        for m in FEWER_RIGHTS:
            for p in cases_of(m, lower):
                if p.get(trait) != low:
                    continue
                other = {**p, trait: high}
                x, y = c.get((m, name(p))), c.get((m, name(other)))
                if not x or not y or "open" in x | y:
                    continue
                compared += 1
                order = MATTERS[m]["answers"].index
                if min(map(order, x)) > min(map(order, y)):
                    found.setdefault(label, set()).add(m)
    if found:
        return {"status": "answered", "answers": sorted(found), "because": {k: sorted(v) for k, v in found.items()}}
    # finding no gap is not proof of equality unless every right was compared
    return {"status": "not determined", "answers": []}


# ---- lenses: a set of rules for judging a utopia (docs/decisions.md, decision 6)

def run_lens(u, lens):
    """For each requirement: broken, met, contradictory or not said, and for whom. Hidden exceptions count."""
    r, out = run(u), []
    said, opened, banned, fighting = {}, set(), {}, set()
    for m, p, a, s in r.get("says_if", []):
        said.setdefault((m, p), {}).setdefault(s, set()).add(a)
    for m, p, a, s in r.get("ruledout", []):
        if s == "none":
            banned.setdefault((m, p), set()).add(a)
    matter = {b.id: b.matter for b in u.blocks}
    for b, p in r.get("handed", []):
        opened.add((matter[b], p))
    for _, x, y, p, s in r.get("conflict", []):
        if s == "none":
            fighting |= {(matter[x], p), (matter[y], p)}
    for q_ in lens.rules:
        groups = {}
        everybody = cases_of(q_.matter, bool(u.lower_group))
        for p in [p for p in everybody if all(p.get(k) in v for k, v in q_.who.items())]:
            k = (q_.matter, name(p))
            by_case, no = said.get(k, {}), banned.get(k, set())
            wrong = lambda got: q_.answer in got if q_.mode == "never" else (got != {q_.answer} if q_.mode == "must" else q_.answer not in got)
            if k in fighting:
                verdict = "contradicts itself"
            elif any(wrong(got) for s, got in by_case.items() if s == "none"):
                verdict = "breaks it"
            elif any(wrong(got) for got in by_case.values()):
                verdict = "breaks it in special cases"
            elif "none" in by_case or (q_.mode == "never" and q_.answer in no):
                verdict = "meets it"
            elif k in opened:
                verdict = "left open"
            elif q_.mode != "never" and q_.answer in no:
                verdict = "breaks it"
            else:
                verdict = "does not say"
            groups.setdefault(verdict, []).append(p)
        for verdict, ps in groups.items():
            names = {name(p) for p in ps}
            rules = sorted({x[0] for x in r.get("live", []) if x[1] in names} & {b.id for b in u.rules if b.matter == q_.matter}) if "breaks" in verdict or "contradicts" in verdict else []
            out.append({"requirement": q_.id, "verdict": verdict, "who": [say(x, "everyone") for x in describe(ps, everybody)], "rules": rules})
    return out
