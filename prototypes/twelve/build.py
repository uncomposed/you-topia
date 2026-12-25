#!/usr/bin/env python3
"""Put the questions, readings, drawings and logic into one page: python3 prototypes/twelve/build.py [output file]"""
import json, pathlib, sys
H = pathlib.Path(__file__).resolve().parent
J = lambda f: json.dumps(json.loads((H / f).read_text()), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
data = f"const QS={J('questions.json')};\nconst BOOKS={J('readings.json')};\n" + (H / "logic.js").read_text() + (H / "art.js").read_text()
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else H / "index.html")
out.write_text((H / "index.src.html").read_text().replace("/*DATA*/", data))
print(out, out.stat().st_size)
