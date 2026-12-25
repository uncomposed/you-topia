#!/usr/bin/env python3
"""Build the prototype into one self-contained page: python prototypes/trouble/build.py [OUT.html]

Rules, roles and drawings come from utopias/ and site/, so a correction there shows here after a rebuild. Default output: _site/trouble.html
"""
import base64, json, pathlib, re, sys, urllib.parse
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
load = lambda p: json.loads((ROOT / p).read_text())
ORDER = ["more-utopia", "plato-republic", "bellamy-looking-backward", "kropotkin-commune", "gilman-herland", "summer-camp-forever", "campanella-city-of-the-sun",
         "rousseau-republic", "morris-nowhere", "george-single-tax", "marx-engels-manifesto", "howard-garden-city", "nozick-framework"]
SHORT = {"more-utopia": "Thomas More, 1516", "plato-republic": "Plato, about 375 BC", "summer-camp-forever": "The author of this site, 2026", "marx-engels-manifesto": "Karl Marx and Friedrich Engels, 1848"}

def fragment(url, words):  # a link that scrolls to the words
    return url + "#:~:text=" + urllib.parse.quote(words, safe="").replace("-", "%2D")

def main():
    cases = json.loads((HERE / "cases.json").read_text())
    captions, shared = load("site/captions.json"), load("schema/shared-questions.json")
    questions = shared["questions"]; asked = {q["question"] for q in questions}
    islands = {}
    for i in ORDER + sorted(set(cases["cases"]) - set(ORDER)):
        u = load(f"utopias/{i}/utopia.json"); f = ROOT / f"utopias/{i}/passages.json"
        p = json.loads(f.read_text()) if f.exists() else {"text": None, "passages": {}}
        used = {r for c in cases["cases"][i].values() for s in c["steps"] for r in s.get("r", [])}
        src = {s["id"]: s for s in u["sources"]}
        rules = {}
        for s in u["slots"].values():
            for d in s.get("decisions", []):
                if d["id"] in used:
                    rules[d["id"]] = {"q": d["question"], "a": d["answer"], "where": d["source"]["where"], "conf": d["confidence"],
                                      "url": fragment(p["text"], p["passages"][d["id"]]) if d["id"] in p["passages"] else src[d["source"]["ref"]].get("url")}
        for e in u["constraints"].get("stress_events", []):
            if e["id"] in used:
                rules[e["id"]] = {"q": e["event"], "a": e["response"], "where": e["source"]["where"], "conf": "high", "url": src[e["source"]["ref"]].get("url")}
        for c in cases["cases"][i].values():
            for s in c["steps"]:
                if "c" in s: s["c"]["url"] = fragment(p["text"], s["c"]["q"])
        slots = {k: {"status": s["status"], "decisions": [{"question": d["question"], "parameter": d.get("parameter")} for d in s.get("decisions", []) if d.get("parameter") and (d["question"] in asked or k == "settlement")]} for k, s in u["slots"].items()}
        first = u["sources"][0]
        islands[i] = {"name": u["name"], "by": SHORT.get(i, f"{first['author']}, {first['year']}"), "caption": captions[i], "doc": {"id": i, "slots": slots}, "rules": rules,
                      "roles": {r["id"]: {"name": r["name"], "situation": r["situation"]} for r in u["roles"]}, "cases": cases["cases"][i]}
    data = {"order": list(islands), "troubles": cases["troubles"], "people": cases["people"], "questions": questions, "islands": islands}
    fonts = "".join(f'@font-face{{font-family:"{n}";font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{base64.b64encode((ROOT / "site/fonts" / f).read_bytes()).decode()}) format("woff2")}}'
                    for n, w, f in [("Alegreya", 500, "alegreya-latin-500-normal.woff2"), ("Alegreya", 800, "alegreya-latin-800-normal.woff2"), ("Alegreya Sans", 400, "alegreya-sans-latin-400-normal.woff2"), ("Alegreya Sans", 700, "alegreya-sans-latin-700-normal.woff2")])
    island_css = "\n".join(l for l in (ROOT / "site/css/island.css").read_text().split("\n") if l.startswith("."))
    parts = {"FONTS": fonts, "CSS": (HERE / "trouble.css").read_text() + island_css, "DATA": json.dumps(data, ensure_ascii=False).replace("<", "\\u003c"),
             "ISLAND": (ROOT / "site/js/island.js").read_text(), "JS": (HERE / "trouble.js").read_text()}
    page = re.sub(r"/\*(FONTS|CSS|DATA|ISLAND|JS)\*/", lambda m: parts[m.group(1)], (HERE / "page.html").read_text())
    out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site/trouble.html"
    out.parent.mkdir(parents=True, exist_ok=True); out.write_text(page)
    print(f"{out}: {len(page) // 1024} KB, {len(islands)} islands")

if __name__ == "__main__":
    main()
