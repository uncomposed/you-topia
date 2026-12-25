"""Import rules coded with /mnt/project-files/build/reasons/codebook.md.

Those rows have a reason and what it rests on, but not who a rule covers or which answer it gives.
So only the lost-reason test runs on them, never contradictions or holes."""
import json
from pathlib import Path

import clingo

from .language import WORLD
from .solve import RULES, q

CODE = {v["code"]: k for k, v in WORLD["assumptions"].items()}
ENDS = {"FAIR", "GOODLIFE", "ORDER"}


def load_rows(path):
    rows = []
    for n, line in enumerate(Path(path).read_text().splitlines(), 1):
        if not line.strip():
            continue
        try:
            row = json.loads(line)
        except json.JSONDecodeError as e:
            raise SystemExit(f"{path}, line {n}: not valid JSON ({e.msg})")
        for need in ("id", "rule", "rests_on"):
            if need not in row:
                raise SystemExit(f"{path}, line {n}: '{need}' is missing")
        rows.append(row)
    return rows


def test_rows(rows, switch=(("work_needed", "no"),)):
    """The codebook lists what a stated reason rests on. All of it is treated as needed for that one reason."""
    f, unknown = [], set()
    for r in rows:
        f.append(f"rule({q(r['id'])},\"imported\",must,\"imported\").")
        if not r.get("reason_quote"):
            continue
        f.append(f"reason({q(r['id'])},0).")
        for code in r["rests_on"]:
            code = str(code).split(":")[0].strip()
            if code in CODE:
                f.append(f"rests({q(r['id'])},0,{q(CODE[code])},yes).")
            elif code not in ENDS:
                unknown.add(code)
    f += [f"world({q(k)},{v})." for k, v in switch]
    ctl = clingo.Control(["--warn=none"])
    ctl.add("base", [], RULES + "\n".join(f))
    ctl.ground([("base", [])])
    got = {"lost": set(), "stands": set(), "unreasoned": set()}
    ctl.solve(on_model=lambda m: [got[s.name].add(s.arguments[0].string) for s in m.symbols(atoms=True) if s.name in got])
    # the solver finds every reason that rests on the switched assumption. The coder also judged how badly
    # each one suffers, so "lost" keeps only those judged gone, and the rest are counted as weakened.
    judged = {r["id"]: r.get("needs_work") for r in rows}
    touched = got["lost"]
    lost = {i for i in touched if judged[i] == "gone"}
    return {"rules": len(rows), "lost": len(lost), "weakened": len(touched - lost), "stands": len(got["stands"]), "no_reason_given": len(got["unreasoned"]),
            "coder_disagrees": sum(judged[i] == "holds" for i in touched) + sum(judged[i] == "gone" for i in got["stands"]), "codes_not_modelled": sorted(unknown)}
