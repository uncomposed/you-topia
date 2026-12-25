"""python -m compiler <command>. The names follow the plan in docs/handoff.md."""
import json
import sys

from . import language, solve


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if not argv or argv[0] in ("-h", "--help"):
        print(HELP)
        return 0
    command, rest = argv[0], argv[1:]
    if command not in COMMANDS:
        print(f"No command '{command}'.\n{HELP}")
        return 2
    try:
        return COMMANDS[command](rest)
    except language.CompileError as e:
        print("Does not compile:")
        for p in e.problems:
            print("  " + str(p))
        return 1


def check(args):
    for path in args:
        u = language.load(path)
        print(f"{path}: compiles. {len(u.rules)} rules, {len(u.of('open'))} left open, {len(u.of('silent'))} silent, {len(u.of('assume'))} assumptions.")
        covered = {b.matter for b in u.blocks if b.kind != "assume"}
        missing = [m for m in solve.asked(u) if m not in covered]
        if missing:
            print("  No statement at all on: " + ", ".join(missing))
    return 0


def quotes(args):
    u = language.load(args[0])
    n, bad = language.check_quotes(u, dict(a.split("=", 1) for a in args[1:]))
    print(f"{n} quotes looked up, {len(bad)} not found.")
    for p in bad:
        print("  " + str(p))
    return 1 if bad else 0


def find_tensions(args):
    u = language.load(args[0])
    if "--stated-only" in args:
        u = u.stated_only()
    r = solve.run(u)
    tensions, holes = solve.tensions(u, r), solve.holes(u, r)
    if "--json" in args:
        print(json.dumps({"tensions": tensions, "holes": holes, "repairs": solve.repairs(u), "unkept": solve.unkept(u), "warnings": solve.warnings(u, r), "caveat": solve.CAVEAT}, indent=1, ensure_ascii=False))
        return 0
    print(f"Contradictions: {len(tensions)}")
    for t in tensions:
        only = f" (for {', '.join(t['only'])})" if t["only"] else ""
        print(f"  {t['matter']}: {' + '.join(t['rules'])}\n    {t['why']} For example, {t['example']}{only}.")
    if tensions:
        print("  Fewest to reconsider: " + ("; or ".join(" and ".join(x) for x in solve.repairs(u)) or "the assumption itself"))
    print(f"Holes: {len(holes)}, most serious first")
    for h in holes:
        print(f"  {'!' * h['severity']:<3} {h['matter']}: {'; '.join(h['who'])}. {'The source was checked and does not say.' if h['looked'] else 'NOBODY HAS LOOKED.'}")
    for w in solve.warnings(u, r):
        label = f"Accepted by the author ({w['accepted']})" if w["accepted"] else "Read together"
        print(f"{label}: {'; '.join(w['who'])}. {w['text']}" + (f" ({', '.join(w['rules'])})" if w.get("rules") else ""))
    print("Promises that name nobody to keep them: " + (", ".join(solve.unkept(u)) or "none"))
    print(solve.CAVEAT)
    return 0


def try_options(args):
    for item in solve.try_options(args[0]):
        print(item["question"])
        for o in item["options"]:
            print(f"  If: {o['label']}")
            for word in ("gone", "new"):
                for x in o[word]:
                    names = f" ({', '.join(x['rules'])})" if x.get("rules") else ""
                    print(f"    {word}, {x['type']}: {'' if x['type'] == 'contradiction' else '; '.join(x['who']) + '. '}{x.get('text') or x['why']}{names}")
            print(f"    unchanged: {o['same']} other findings")
    print(solve.CAVEAT)
    return 0


def role_report(args):
    w = solve.worst_placed(language.load(args[0]))
    if not w:
        print("Every person in the model gets an answer to every question.")
    else:
        print(f"Most left out: {w['person']}. Nothing is said about: {', '.join(w['matters'])}. ({w['tied']} kinds of person are equally left out.)")
    print(solve.CAVEAT)
    return 0


def switch(args):
    u = language.load(args[0])
    world = {}
    for a in args[1:]:
        k, _, v = a.partition("=")
        if k not in language.WORLD["assumptions"] or v not in ("yes", "no"):
            print(f"Write an assumption as work_needed=no. '{a}' is not one of: {', '.join(language.WORLD['assumptions'])}")
            return 2
        world[k] = v
    before, after = solve.reasons(u), solve.reasons(u, world)
    lost = set(after["lost"]) - set(before["lost"])
    for b in u.rules:
        if b.id in lost:
            print(f"  loses its only stated reasons: {b.id} ({'; '.join(r['text'] for r in b.reasons)})")
    print(f"{len(lost)} lose every stated reason, {len(after['stands'])} keep one, {len(after['no_reason_given'])} never had one stated.")
    print("Losing its reason does not refute a rule. There may be other reasons the source never gives.")
    return 0


def compare(args):
    a, b = map(language.load, args[:2])
    print(json.dumps(solve.compare(a, b), indent=1, ensure_ascii=False))
    print(solve.CAVEAT)
    return 0


def compare_readings(args):
    a, b = map(language.load, args[:2])
    d = solve.compare_readings(a, b)
    print(f"{d['same']} of {d['cases']} cases behave the same. {d['matters_that_differ']} of {d['matters_compared']} matters differ, {d['matters_in_conflict']} of them in direct disagreement.")
    for r in d["rows"]:
        print(f"  {r['matter']} [{r['kind']}] {'; '.join(r['who'])}: a says {', '.join(r['a']) or 'nothing'} | b says {', '.join(r['b']) or 'nothing'}")
    return 0


NEXT_DOOR = {"threat": "may take its land by force, and it names nothing to stop that", "tested": "may take its land by force, and it relies on: {shield}",
             "meddled": "may step into how it runs its own affairs", "unlike": "is not the kind of neighbour it counts on: {expects}",
             "unknown": "does not say whether it takes land by force"}


def beside(args):
    a, b = map(language.load, args[:2])
    for x, y in ((a, b), (b, a)) if a.id != b.id else ((a, a),):
        print(f"{x.title}, with {'a copy of itself' if x is y else y.title} next door:")
        for f in solve.beside(x, y):
            print("  the neighbour " + NEXT_DOOR[f["kind"]].format(shield=", ".join(f.get("shield", [])), expects=", ".join(f.get("expects", []))))
    print(solve.CAVEAT)
    return 0


def survey(args):
    for x in solve.quiz(language.load(args[0])):
        print(f"{x['q']:<10} {x['status']}: {x['answers'] or ''}")
    print(solve.CAVEAT)
    return 0


def run_lens(args):
    u, lens = map(language.load, args[:2])
    for r in solve.run_lens(u, lens):
        print(f"  {r['verdict']:<14} {r['requirement']}: {'; '.join(r['who'])}" + (f" ({', '.join(r['rules'])})" if r["rules"] else ""))
    print("A lens is one school's rules, not the truth. 'Does not say' is not a failure. " + solve.CAVEAT)
    return 0


def import_reasons(args):
    from .reasons import load_rows, test_rows
    out = test_rows(load_rows(args[0]))
    print(json.dumps(out, indent=1, ensure_ascii=False))
    return 0


COMMANDS = {"check": check, "check-quotes": quotes, "find-tensions": find_tensions, "try-options": try_options, "role-report": role_report, "switch": switch,
            "compare": compare, "compare-readings": compare_readings, "beside": beside, "survey": survey, "run-lens": run_lens, "import-reasons": import_reasons}
HELP = """python -m compiler <command>
  check <file>...                        parse and type-check
  check-quotes <file> book=<text>        look every quote up in the source text
  find-tensions <file> [--json] [--stated-only]
                                         contradictions, holes, promises nobody must keep;
                                         --stated-only leaves out what a reader inferred
  try-options <file>                     answer each unsettled question every way listed
  role-report <file>                     who is most left out
  switch <file> work_needed=no           which rules lose every stated reason
  compare <file> <file>                  differences: from assumptions, or from choices
  compare-readings <file> <file>         where two encodings of one source behave differently
  beside <file> <file>                   what goes wrong if they are neighbours
  survey <file>                          the twelve quiz answers, computed
  run-lens <file> <lens>                 judge a utopia by a lens
  import-reasons <file.jsonl>            test rules coded with the reasons codebook"""
