#!/usr/bin/env python3
"""Build the playable page for the worst-off lens: dist-lens/index.html, one file with everything inside it.

    python scripts/build_lens_page.py
"""
import base64, json, re, sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from check_lens import LENS, ROOT, load, standing, verdicts

SRC, SITE, OUT = ROOT / "prototypes/worst-off", ROOT / "site", ROOT / "dist-lens"
# Some entries say who has it hardest. The visitor is asked that, so the page leaves those sentences out.
TELLS = re.compile(r"\s*[^.]*\b(hardest|least secure position)\b[^.]*\.")

def island(isle, checks):
    u = load(ROOT / f"utopias/{isle['utopia']}/utopia.json")
    p = ROOT / f"utopias/{u['id']}/passages.json"
    book = load(p) if p.exists() else {"text": None, "passages": {}}
    src = {s["id"]: s for s in u["sources"]}
    link = lambda words: f"{book['text']}#:~:text=" + __import__("urllib.parse").parse.quote(words, safe="").replace("-", "%2D") if words and book["text"] else None
    entry = {}
    for s in u["slots"].values():
        for d in s.get("decisions", []):
            entry[d["id"]] = {"q": d["question"], "a": d["answer"], "where": d["source"]["where"], "link": link(book["passages"].get(d["id"])), "sure": d["confidence"]}
    for e in u["constraints"]["stress_events"]:
        entry[e["id"]] = {"q": "What happens when: " + e["event"][0].lower() + e["event"][1:] + "?", "a": e["response"], "where": e.get("source", {}).get("where"), "link": None, "sure": None}
    for a in u["constraints"]["assumptions"]:
        entry[a["id"]] = {"q": "What does it take for granted?", "a": a["statement"], "where": a.get("source", {}).get("where"), "link": None, "sure": None}
    used, v = {}, verdicts(isle, checks)
    def rests(items):
        out = []
        for b in items:
            if isinstance(b, dict): out.append({"where": b["where"], "link": link(b["opens"])})
            elif b == "role": out.append("role")
            else: used[b] = entry[b]; out.append(b)
        return out
    people = []
    for r in u["roles"]:
        cells = {c: {"v": x["verdict"], "why": x["why"], "on": rests(x.get("because", [])), "reading": x.get("reading", False), "silence": x.get("silence")} for c, x in v[r["id"]].items()}
        people.append({"id": r["id"], "name": r["name"], "situation": TELLS.sub("", r["situation"]).strip(), "cells": cells, "misses": isle["people"][r["id"]].get("misses")})
    reply = isle["reply"]
    if reply:
        reply = {"text": reply["text"], "where": reply.get("where") or entry[reply["rests"]]["where"], "link": link(reply.get("opens")) or (entry[reply["rests"]]["link"] if reply.get("rests") else None)}
    # Only what the drawing needs, so the page stays small.
    draw = {"id": u["id"], "slots": {k: {"status": s["status"], "decisions": [{"question": d["question"], "answer": "", "parameter": d["parameter"]} for d in s.get("decisions", []) if "parameter" in d]} for k, s in u["slots"].items()}}
    first = src[next(iter(src))]
    return {"id": u["id"], "name": u["name"], "year": first["year"], "book": first["title"].split(" (")[0], "author": first["author"], "draw": draw, "people": people, "rules": used,
            "reply": reply, "not_listed": isle["not_listed"], "note": isle.get("note"), **standing(v)}

def main():
    lens, captions = load(LENS / "lens.json"), load(SITE / "captions.json")
    checks = [c["id"] for c in lens["checks"]]
    isles = [island(load(p), checks) for p in sorted((LENS / "islands").glob("*.json"))]
    for i in isles: i["caption"] = captions[i["id"]]
    isles.sort(key=lambda i: i["year"] or 0)
    data = {"lens": lens, "shared": load(ROOT / "schema/shared-questions.json")["questions"], "isles": isles}
    font = lambda m: "url(data:font/woff2;base64," + base64.b64encode((SITE / "fonts" / m[1]).read_bytes()).decode() + ")"
    css = re.sub(r"url\(fonts/([^)]+)\)", font, (SITE / "css/island.css").read_text() + (SRC / "style.css").read_text())
    parts = {"css": css, "data": "window.LENS = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + ";",
             "island": (SITE / "js/island.js").read_text(), "app": (SRC / "app.js").read_text()}
    page = re.sub(r"/\*\{(\w+)\}\*/", lambda m: parts[m[1]], (SRC / "index.html").read_text())
    OUT.mkdir(exist_ok=True); (OUT / "index.html").write_text(page)
    print(f"built dist-lens/index.html, {len(page) // 1024} KB, {len(isles)} islands, {sum(len(i['people']) for i in isles)} people")

if __name__ == "__main__":
    main()
