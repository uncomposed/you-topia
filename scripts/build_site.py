#!/usr/bin/env python3
"""Build the static site into dist/.

    python scripts/build_site.py            dist/ for a web host such as GitHub Pages
    python scripts/build_site.py --single   also dist/single.html, one file with everything inside it
"""
import base64, json, pathlib, re, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE, DIST = ROOT / "site", ROOT / "dist"
SCRIPTS = ["island.js", "validate.js", "model.js", "app.js"]

def load(p): return json.loads((ROOT / p).read_text())

def data_js():
    utopias = [json.loads(p.read_text()) for p in sorted((ROOT / "utopias").glob("*/utopia.json"))]
    data = {"slots": load("schema/slots.json")["slots"], "shared": load("schema/shared-questions.json"),
            "schema": load("schema/utopia.schema.json"), "utopias": utopias, "captions": load("site/captions.json"), "gaps": load("site/gaps.json"), "links": load("site/links.json"), "ideas": load("site/ideas.json"),
            "passages": {p.parent.name: json.loads(p.read_text()) for p in (ROOT / "utopias").glob("*/passages.json")}}
    # "<" is escaped so that no text in a utopia can close the script tag it sits in.
    return "window.YT_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + ";\n"

def main():
    if DIST.exists(): shutil.rmtree(DIST)
    shutil.copytree(SITE, DIST)
    (DIST / "js/data.js").write_text(data_js())
    (DIST / ".nojekyll").write_text("")
    # The raw data, for programs and AI agents.
    (DIST / "data").mkdir()
    for p in (ROOT / "schema").glob("*.json"): shutil.copy(p, DIST / "data" / p.name)
    for p in (ROOT / "utopias").glob("*/utopia.json"): shutil.copy(p, DIST / "data" / f"{p.parent.name}.json")
    if "--single" in sys.argv:
        html = (SITE / "index.html").read_text()
        def css(m):
            t = (SITE / m[1]).read_text()
            return "<style>" + re.sub(r"url\(\.\./(fonts/[^)]+)\)", lambda u: "url(data:font/woff2;base64," + base64.b64encode((SITE / u[1]).read_bytes()).decode() + ")", t) + "</style>"
        html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
        def js(m):
            t = data_js() if m[1] == "js/data.js" else (SITE / m[1]).read_text()
            return "<script>" + t + "</script>"
        html = html.replace("</title>", '</title><meta name="claude:search" content="A 3D sea of imagined perfect societies. Thirteen utopias from books are islands to fly to; visitors read how each works, are dealt a random life there, compare two, and build their own by answering fifteen questions.">', 1)
        html = html.replace("<!--config-->", "<script>window.YT_PREVIEW = true;</script>")
        html = re.sub(r'<script src="([^"]+)"></script>', js, html)
        (DIST / "single.html").write_text(html)
    print(f"built {DIST.relative_to(ROOT)}/ with {len(list((ROOT / 'utopias').glob('*/utopia.json')))} utopias")

if __name__ == "__main__":
    main()
