#!/usr/bin/env python3
"""Check that every phrase in utopias/<id>/passages.json really is in the book it points to. Downloads the books, so it needs a network.

passages.json maps a decision id to a few words that open the passage it rests on. The site turns them into a link to that place.
"""
import html, json, pathlib, re, sys, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent

def text(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "you-topia-check"}), timeout=60) as r:
        t = r.read().decode("utf-8", "replace")
    t = re.sub(r"<(script|style).*?</\1>", " ", t, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", t)))

if __name__ == "__main__":
    bad = 0
    for p in sorted((ROOT / "utopias").glob("*/passages.json")):
        d = json.loads(p.read_text()); u = json.loads((p.parent / "utopia.json").read_text())
        ids = {x["id"] for s in u["slots"].values() for x in s.get("decisions", [])}
        t = text(d["text"])
        miss = [k for k, v in d["passages"].items() if v not in t or k not in ids]
        bad += len(miss)
        print(f"{'ok  ' if not miss else 'FAIL'} {p.parent.name}: {len(d['passages'])} phrases" + (f", not found: {', '.join(miss)}" if miss else ""))
    sys.exit(1 if bad else 0)
