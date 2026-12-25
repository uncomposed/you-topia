"""python -m compiler <command>. The names follow the plan in docs/handoff.md."""
import json
import sys

from . import language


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
        missing = [m for m in language.WORLD["matters"] if m not in covered]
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


COMMANDS = {"check": check, "check-quotes": quotes}
HELP = "python -m compiler check <file> | check-quotes <file> book=<text>"
