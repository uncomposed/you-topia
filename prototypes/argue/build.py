"""Build the "Whose shore?" prototype into one HTML file.

    python prototypes/argue/build.py [out.html]     default: dist/argue.html
    python prototypes/argue/build.py --accept       after rereading lines whose rules changed

Every line a resident says names the recorded rules it rests on. The build stops if a rule is gone, if an island is
neither given a case nor listed as silent, or if a rule's wording changed since its lines were last read against it.
"""
import base64, hashlib, json, sys
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
load = lambda p: json.loads(p.read_text())


def rules_of(doc):
    """Everything in a utopia that a line may rest on, by id."""
    src = {s["id"]: s for s in doc["sources"]}
    out = {}

    def add(item, kind, q, text):
        s = item.get("source") or {}
        book = src.get(s.get("ref"), {})
        out[item["id"]] = {"kind": kind, "q": q, "text": text, "where": s.get("where", ""), "book": book.get("title", ""),
                           "url": book.get("url"), "confidence": item.get("confidence")}

    for slot in doc["slots"].values():
        for d in slot.get("decisions", []):
            add(d, "rule", d["question"], d["answer"])
    for a in doc["constraints"].get("assumptions", []):
        add(a, "assumption", "What the plan assumes", a["statement"])
    for e in doc["constraints"].get("stress_events", []):
        add(e, "stress", e["event"], e["response"])
    for r in doc["roles"]:
        text = r["situation"] + "".join(f" {label}: {'; '.join(r[key])}." for key, label in (("gains", "Gains"), ("costs", "Costs")) if r[key])
        add(r, "role", r["name"], text)
    return out


def check(lines, rules):
    """Return a list of problems and the set of (utopia, rule) pairs that are used."""
    bad, used = [], set()

    def line(where, uid, pair):
        text, ids = pair
        if not text:
            return
        if not ids:
            bad.append(f"{where}: no rule named")
        for i in ids:
            if i not in rules[uid]:
                bad.append(f"{where}: {uid} has no rule called {i}")
            used.add((uid, i))

    for q in lines["questions"]:
        if set(q["cells"]) & set(q["silent"]) or set(q["cells"]) | set(q["silent"]) != set(lines["names"]):
            bad.append(f"{q['id']}: every island must have either a case or a reason it is silent")
        if sorted(sum(q["groups"].values(), [])) != sorted(q["cells"]):
            bad.append(f"{q['id']}: groups and cases differ")
        g = sorted(q["groups"])
        need = {f"{x}|{y}" for i, x in enumerate(g) for y in g[i:] if x != y or len(q["groups"][x]) > 1}
        if need - set(q["split"]):
            bad.append(f"{q['id']}: no split for {sorted(need - set(q['split']))}")
        for uid, c in q["cells"].items():
            for name, pair in (("open", c["open"]), ("answer", c["answer"]), ("after", c["after"]["say"])):
                line(f"{q['id']}/{uid}/{name}", uid, pair)
    for e in lines["extras"]:
        if set(e["lines"]) != set(lines["names"]):
            bad.append(f"extra {e['id']}: an island is missing")
        for uid, pair in e["lines"].items():
            if pair[0]:
                line(f"extra {e['id']}/{uid}", uid, pair)
    return bad, used


def main():
    args = [a for a in sys.argv[1:] if a != "--accept"]
    lines = load(HERE / "lines.json")
    docs = {uid: load(ROOT / "utopias" / uid / "utopia.json") for uid in lines["names"]}
    rules = {uid: rules_of(d) for uid, d in docs.items()}
    bad, used = check(lines, rules)
    if bad:
        sys.exit("\n".join(bad))

    prints = {f"{u}/{i}": hashlib.sha256((rules[u][i]["q"] + rules[u][i]["text"]).encode()).hexdigest()[:10] for u, i in sorted(used)}
    lock = HERE / "read-against.json"
    if "--accept" in sys.argv or not lock.exists():
        lock.write_text(json.dumps(prints, indent=0) + "\n")
    old = load(lock)
    changed = [k for k in prints if old.get(k) != prints[k]]
    if changed:
        sys.exit("These rules changed since the residents' lines were written. Reread the lines that rest on them, then run with --accept:\n  " + "\n  ".join(changed))

    # The island drawing needs only the answers to the shared questions, not the whole entry.
    small = {uid: {"id": uid, "slots": {s: {"status": v["status"], "decisions": [{"question": d["question"], "parameter": d["parameter"]} for d in v.get("decisions", []) if "parameter" in d]}
                                       for s, v in d["slots"].items()}} for uid, d in docs.items()}
    data = {"lines": lines, "rules": {u: {i: rules[u][i] for (w, i) in sorted(used) if w == u} for u in docs}, "docs": small,
            "shared": load(ROOT / "schema" / "shared-questions.json")["questions"]}
    fonts = "".join(f'@font-face{{font-family:"{fam}";font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{base64.b64encode((ROOT / "site/fonts" / f).read_bytes()).decode()}) format("woff2")}}'
                    for fam, w, f in (("Alegreya", 800, "alegreya-latin-800-normal.woff2"), ("Alegreya Sans", 400, "alegreya-sans-latin-400-normal.woff2"), ("Alegreya Sans", 700, "alegreya-sans-latin-700-normal.woff2")))
    page = (HERE / "page.html").read_text()
    for mark, text in {"/*FONTS*/": fonts, "/*ISLAND_CSS*/": (ROOT / "site/css/island.css").read_text(), "/*STYLE*/": (HERE / "style.css").read_text(),
                       "/*ISLAND_JS*/": (ROOT / "site/js/island.js").read_text(), "/*PEOPLE_JS*/": (HERE / "people.js").read_text(),
                       "/*GAME_JS*/": (HERE / "game.js").read_text(), "/*DATA*/": json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")}.items():
        assert page.count(mark) == 1, mark
        page = page.replace(mark, text)
    out = Path(args[0]) if args else ROOT / "dist" / "argue.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page)
    print(f"{out}: {len(page) // 1024} KB, {sum(len(q['cells']) for q in lines['questions'])} cases, {len(used)} rules used")


if __name__ == "__main__":
    main()
