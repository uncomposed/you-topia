"""Join the parts into one page: python prototypes/kings/build.py [out.html]"""
import pathlib, sys
here = pathlib.Path(__file__).parent
read = lambda n: (here / n).read_text(encoding="utf-8")
page = read("page.html").replace("/*CSS*/", read("kings.css")).replace("/*JS*/", read("content.js") + read("kings.js"))
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else here.parents[1] / "_site" / "kings.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page, encoding="utf-8")
print(out, len(page))
