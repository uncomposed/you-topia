#!/usr/bin/env python3
"""You-topia MCP server: lets a visitor's own AI agent read, draft, check and open utopias.

    python mcp/server.py                     for an agent on the same computer (stdio)
    python mcp/server.py --http --port 8000  for agents elsewhere (streamable HTTP at /mcp)

It keeps nothing: a draft lives in the conversation, and the finished utopia travels inside a link to the site.
It never writes to the repo. Set YOUTOPIA_SITE to the address where the site is hosted.
"""
import argparse, base64, copy, json, os, pathlib, sys, zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import validate as checker  # noqa: E402

from mcp.server.mcpserver import MCPServer  # noqa: E402

SITE = os.environ.get("YOUTOPIA_SITE", "https://uncomposed.github.io/you-topia/").rstrip("/") + "/"
MAX_BYTES = 200_000

def _load(p): return json.loads((ROOT / p).read_text())
SLOTS = _load("schema/slots.json")["slots"]
_SHARED = _load("schema/shared-questions.json")
SHARED = _SHARED["questions"] + _SHARED["more"] + _SHARED["numbers"]
UTOPIAS = {p.parent.name: json.loads(p.read_text()) for p in sorted((ROOT / "utopias").glob("*/utopia.json"))}

mcp = MCPServer(
    "you-topia",
    instructions="Utopias as structured data. To help someone write one: call get_interview and follow it, "
    "build the document as you talk, call validate_utopia, then give them the link from open_link. "
    "Write what the person decides, never your own preferences.",
)

def _get(uid):
    if uid not in UTOPIAS:
        raise ValueError(f"There is no utopia called '{uid}'. Choose one of: {', '.join(UTOPIAS)}")
    return UTOPIAS[uid]

def _answers(doc):
    out = {}
    for q in SHARED:
        for d in doc.get("slots", {}).get(q["slot"], {}).get("decisions", []):
            v = d.get("parameter", {}).get("value")
            if d.get("question") == q["question"]:
                out[q["id"]] = {"value": v, "answer": d["answer"], "guess": doc["kind"] == "seed" and d.get("confidence") != "high"}
    return out

@mcp.tool()
def list_utopias() -> list[dict]:
    """List every utopia in the collection with its id, name, source and a short summary."""
    return [{"id": u["id"], "name": u["name"], "kind": u["kind"], "summary": u["summary"],
             "source": f"{u['sources'][0]['author']}, {u['sources'][0]['title']}" if u["sources"] else None} for u in UTOPIAS.values()]

@mcp.tool()
def get_utopia(utopia_id: str) -> dict:
    """Get one whole utopia: its rules in twelve areas, who lives there, what it assumes, its sources and its doubts."""
    return _get(utopia_id)

@mcp.tool()
def get_interview() -> dict:
    """Get the interview for helping a person write their own utopia, and the exact format to write it in."""
    return {
        "how": [
            "Ask one short question at a time and wait. If they have no view on an area, move on.",
            "Go through the twelve areas. Ask each area's shared questions, offer their options, and follow up when an answer is vague.",
            "Then ask what technology is allowed, what they assume about people, and what happens when something goes wrong.",
            "Then ask who lives there: at least three people, including whoever has it hardest.",
            "Point out answers that pull against each other. Let the person decide. Never fill a gap yourself.",
        ],
        "areas": [{**s, "shared_questions": [q for q in SHARED if q["slot"] == s["id"]]} for s in SLOTS],
        "schema": _load("schema/utopia.schema.json"),
        "notes": [
            "Use kind 'personal'. Give sources one entry: id 'me', access 'own_words'. Cite it as {'ref': 'me', 'where': 'Stated by the author'} with confidence 'high'.",
            "For an answered shared question, copy the question text exactly and set parameter to {'value': option, 'domain': {'options': all options in order}}. "
            "For the one with a number, the domain is its min and max. If no option fits, keep the question text, leave parameter out and write the answer in words.",
            "An area with no view is {'status': 'silent', 'note': 'The author gave no view.'}.",
            "End the id with four random letters or digits so it does not clash with another.",
        ],
    }

@mcp.tool()
def fork_utopia(utopia_id: str, new_id: str, new_name: str, author: str) -> dict:
    """Copy an existing utopia as the start of someone's own version. Change it, then validate it."""
    d = copy.deepcopy(_get(utopia_id))
    d.update(id=new_id, name=new_name, kind="personal", forked_from=utopia_id, authors=[author])
    if not any(s["id"] == "me" for s in d["sources"]):
        d["sources"].append({"id": "me", "title": "The author's own words", "author": author, "year": None, "url": None, "access": "own_words"})
    return d

@mcp.tool()
def validate_utopia(utopia: dict) -> dict:
    """Check a utopia. Returns ok, and a list of problems to fix. Fix the format without changing what the person decided."""
    if len(json.dumps(utopia)) > MAX_BYTES:
        return {"ok": False, "problems": ["The utopia is too large."]}
    errs = checker.check_doc(utopia)
    if utopia.get("id") in UTOPIAS and utopia != UTOPIAS[utopia["id"]]:
        errs.append(f"id: '{utopia['id']}' is already used in the collection")
    return {"ok": not errs, "problems": errs}

@mcp.tool()
def compare_utopias(a: str, b: str) -> dict:
    """Compare two utopias in the collection on the questions asked of all of them. Working hours within an hour of each other are 'close'. Only answers read in the book are counted, not readings or guesses. Most rules cannot be matched, so do not present the count as how alike the two are."""
    x, y = _answers(_get(a)), _answers(_get(b))
    def result(p, q):
        if not p or not q or p["value"] is None or q["value"] is None or p["guess"] or q["guess"]: return "cannot tell"
        if isinstance(p["value"], (int, float)) and 0 < abs(p["value"] - q["value"]) <= 1: return "close"
        return "same" if p["value"] == q["value"] else "different"
    rows = [{"question": q["question"], a: x.get(q["id"]), b: y.get(q["id"]), "result": result(x.get(q["id"]), y.get(q["id"]))} for q in SHARED]
    return {"note": "Read the rows; the counts cover only what can be matched.", "same": sum(r["result"] == "same" for r in rows), "both_answer": sum(r["result"] != "cannot tell" for r in rows), "rows": rows}

@mcp.tool()
def open_link(utopia: dict) -> dict:
    """Make a link that opens a finished utopia on the website, drawn as an island. The link contains the whole utopia; nothing is uploaded."""
    r = validate_utopia(utopia)
    if not r["ok"]:
        return {"link": None, **r}
    z = zlib.compressobj(9, zlib.DEFLATED, -15)
    raw = z.compress(json.dumps(utopia, ensure_ascii=False, separators=(",", ":")).encode()) + z.flush()
    return {"link": SITE + "#/s/" + base64.urlsafe_b64encode(raw).decode().rstrip("="), "ok": True, "problems": []}

@mcp.prompt()
def write_my_utopia() -> str:
    """Interview me and write my own utopia."""
    return "Help me write my own utopia. Call get_interview and follow it. When we finish, validate the result and give me the link to open it."

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--http", action="store_true")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8000)
    a = ap.parse_args()
    if a.http: mcp.run("streamable-http", host=a.host, port=a.port)
    else: mcp.run()
