#!/usr/bin/env python3
"""Check cases.json: every rule and role exists, every line rests on something, and (with --books) every passage is in its book.

--books downloads the texts, so it needs a network. --books DIR reads <ebook number>.html files from DIR instead.
"""
import json, pathlib, re, sys
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

def main():
    data = json.loads((HERE / "cases.json").read_text())
    bad, cites = [], {}
    kinds = {"plan", "near", "gap", "left"}
    islands = sorted(p.parent.name for p in (ROOT / "utopias").glob("*/utopia.json"))
    for i in islands:
        if set(data["cases"].get(i, {})) != set(data["troubles"]):
            print(f"note: {i} does not have a case for every trouble yet")
    for i, cases in data["cases"].items():
        u = json.loads((ROOT / "utopias" / i / "utopia.json").read_text())
        rules = {d["id"] for s in u["slots"].values() for d in s.get("decisions", [])} | {e["id"] for e in u["constraints"].get("stress_events", [])}
        roles = {r["id"] for r in u["roles"]}
        for t, c in cases.items():
            at = f"{i}/{t}"
            who = roles | set(data["people"])
            for s in c["steps"]:
                if s["k"] not in kinds: bad.append(f"{at}: unknown kind {s['k']}")
                if s["k"] != "gap" and not s.get("r") and not s.get("c"): bad.append(f"{at}: rests on nothing: {s['t'][:50]}")
                bad += [f"{at}: no such rule {r}" for r in s.get("r", []) if r not in rules]
                if "c" in s: cites.setdefault(i, []).append((at, s["c"]["q"]))
            bad += [f"{at}: no such person {b}" for b in c["bets"] + [p["who"] for p in c["pays"]] if b not in who]
            bad += [f"{at}: {p['who']} pays but cannot be guessed" for p in c["pays"] if p["who"] not in c["bets"]]
            if "nosay" not in c["bets"]: bad.append(f"{at}: 'it doesn't say' must be a possible guess")
            if any(p["who"] == "nosay" for p in c["pays"]): bad.append(f"{at}: leave pays empty when the source does not say")
    if "--books" in sys.argv:
        from check_passages import text
        k = sys.argv.index("--books"); folder = sys.argv[k + 1] if len(sys.argv) > k + 1 else None
        for i, qs in cites.items():
            url = json.loads((ROOT / "utopias" / i / "passages.json").read_text())["text"]
            if folder: url = (pathlib.Path(folder).resolve() / (re.search(r"pg(\d+)", url).group(1) + ".html")).as_uri()
            book = text(url)
            for at, q in qs:
                n = book.count(q)
                if n != 1: bad.append(f"{at}: passage found {n} times: {q}")
        print(f"{sum(map(len, cites.values()))} passages looked up")
    print("\n".join(bad) or f"ok: {sum(map(len, data['cases'].values()))} cases on {len(data['cases'])} islands")
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
