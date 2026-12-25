#!/usr/bin/env python3
"""Validate every utopias/<id>/utopia.json. Exit 1 on any error."""
import json, sys, pathlib
from jsonschema import Draft202012Validator

ROOT = pathlib.Path(__file__).resolve().parent.parent
schema = json.loads((ROOT / "schema/utopia.schema.json").read_text())
slot_ids = [s["id"] for s in json.loads((ROOT / "schema/slots.json").read_text())["slots"]]
validator = Draft202012Validator(schema)

_shared = json.loads((ROOT / "schema/shared-questions.json").read_text())
shared = _shared["questions"] + _shared["more"] + _shared["numbers"]

def check(path):
    """Check a file. Returns (errors, document)."""
    try:
        doc = json.loads(path.read_text())
    except json.JSONDecodeError as e:
        return [f"not valid JSON: {e}"], None
    errs = check_doc(doc)
    if not errs and doc["id"] != path.parent.name:
        errs.append(f"id '{doc['id']}' must equal folder name '{path.parent.name}'")
    return errs, doc

def check_doc(doc):
    """Check a document that may not be a file yet. Returns a list of errors."""
    errs = []
    for e in sorted(validator.iter_errors(doc), key=lambda e: list(e.absolute_path)):
        errs.append(f"{'/'.join(map(str, e.absolute_path)) or '(root)'}: {e.message[:200]}")
    if errs:
        return errs
    missing = [s for s in slot_ids if s not in doc["slots"]]
    extra = [s for s in doc["slots"] if s not in slot_ids]
    if missing: errs.append(f"missing slots: {missing}")
    if extra: errs.append(f"unknown slots: {extra}")
    refs = {s["id"] for s in doc["sources"]}
    seen = set()
    def cite(c, where):
        if c and c["ref"] not in refs:
            errs.append(f"{where}: source ref '{c['ref']}' is not in sources")
    for sid, slot in doc["slots"].items():
        for d in slot.get("decisions", []):
            w = f"slots/{sid}/{d['id']}"
            if d["id"] in seen: errs.append(f"{w}: duplicate decision id")
            seen.add(d["id"])
            cite(d.get("source"), w)
            if doc["kind"] == "seed" and "source" not in d:
                errs.append(f"{w}: seed decisions must cite a source")
            p = d.get("parameter")
            if p:
                dom, v = p["domain"], p["value"]
                if "options" in dom and v not in dom["options"]:
                    errs.append(f"{w}: value {v!r} not in options")
                if "min" in dom and not (isinstance(v, (int, float)) and dom["min"] <= v <= dom["max"]):
                    errs.append(f"{w}: value {v!r} outside {dom['min']}..{dom['max']}")
    for q in shared:  # an answered shared question must keep its domain, or comparison and the map ignore the answer
        want = {"options": q["options"]} if "options" in q else {"min": q["min"], "max": q["max"]}
        for d in doc["slots"].get(q["slot"], {}).get("decisions", []):
            if d["question"] == q["question"] and "parameter" in d and d["parameter"]["domain"] != want:
                errs.append(f"slots/{q['slot']}/{d['id']}: this shared question needs exactly this domain: {json.dumps(want)}")
    for a in doc["constraints"]["assumptions"]: cite(a.get("source"), f"assumptions/{a['id']}")
    for a in doc["constraints"]["stress_events"]: cite(a.get("source"), f"stress_events/{a['id']}")
    rids = [r["id"] for r in doc["roles"]]
    if len(rids) != len(set(rids)): errs.append("duplicate role ids")
    return errs

def main():
    files = sorted((ROOT / "utopias").glob("*/utopia.json"))
    if not files:
        print("no utopias found"); return 1
    bad = 0
    for f in files:
        errs, doc = check(f)
        if errs:
            bad += 1
            print(f"FAIL {f.relative_to(ROOT)}")
            for e in errs: print(f"  - {e}")
        else:
            st = [s["status"] for s in doc["slots"].values()]
            n = sum(len(s.get("decisions", [])) for s in doc["slots"].values())
            print(f"ok   {f.relative_to(ROOT)}  decisions={n} roles={len(doc['roles'])} "
                  f"stated={st.count('stated')} silent={st.count('silent')} unreviewed={st.count('unreviewed')}")
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
