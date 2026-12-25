#!/usr/bin/env python3
"""Checks that the Python and browser validators agree, that links survive the trip, and that every seed draws. Needs node."""
import asyncio, copy, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import validate as V

docs = [json.loads(p.read_text()) for p in sorted((ROOT / "utopias").glob("*/utopia.json"))]
cases = [("seed " + d["id"], d) for d in docs]
def broken(name, fn):
    d = copy.deepcopy(next(x for x in docs if x["id"] == "more-utopia")); fn(d); cases.append((name, d))
prop = lambda d: d["slots"]["property"]["decisions"]
broken("missing field", lambda d: d.pop("roles"))
broken("extra field", lambda d: d.update(extra=1))
broken("bad id", lambda d: d.update(id="Bad Id"))
broken("empty name", lambda d: d.update(name=""))
broken("wrong type", lambda d: d.update(roles="none"))
broken("null slots", lambda d: d.update(slots=None))
broken("long summary", lambda d: d.update(summary="x" * 401))
broken("summary at limit, emoji", lambda d: d.update(summary="\U0001F3DD" * 400))
broken("two roles", lambda d: d.update(roles=d["roles"][:2]))
broken("missing slot", lambda d: d["slots"].pop("nature"))
broken("unknown slot", lambda d: d["slots"].update(food={"status": "silent", "note": "x"}))
broken("silent with decisions", lambda d: d["slots"]["nature"].update(status="silent", note="x"))
broken("silent without note", lambda d: d["slots"].update(nature={"status": "silent"}))
broken("stated without decisions", lambda d: d["slots"].update(nature={"status": "stated", "stance": "x", "decisions": []}))
broken("value not an option", lambda d: prop(d)[0]["parameter"].update(value="the moon"))
broken("shared options changed", lambda d: prop(d)[0]["parameter"]["domain"]["options"].append("the moon"))
broken("shared without parameter", lambda d: prop(d)[0].pop("parameter"))
broken("value out of range", lambda d: next(x for x in d["slots"]["work"]["decisions"] if x["id"] == "more-hours")["parameter"].update(value=30))
broken("text in a range", lambda d: next(x for x in d["slots"]["work"]["decisions"] if x["id"] == "more-hours")["parameter"].update(value="six"))
broken("domain of two kinds", lambda d: prop(d)[0]["parameter"]["domain"].update(min=1, max=2))
broken("unknown source", lambda d: prop(d)[0]["source"].update(ref="nobody"))
broken("seed without source", lambda d: prop(d)[0].pop("source"))
broken("duplicate decision", lambda d: prop(d).append(copy.deepcopy(prop(d)[0])))
broken("duplicate role", lambda d: d["roles"].append(copy.deepcopy(d["roles"][0])))
broken("bad stress source", lambda d: d["constraints"]["stress_events"][0].update(source={"ref": "x", "where": "y"}))
broken("personal without source", lambda d: (d.update(kind="personal"), prop(d)[0].pop("source")))

py = [not V.check_doc(d) for _, d in cases]
js = r"""
const fs=require('fs'),R=process.argv[1];for(const f of ['island','validate','model'])require(R+'/site/js/'+f+'.js');
const J=p=>JSON.parse(fs.readFileSync(R+'/'+p));const slots=J('schema/slots.json').slots,shared=J('schema/shared-questions.json'),schema=J('schema/utopia.schema.json');
const cases=JSON.parse(fs.readFileSync(0));const utopias=cases.filter(c=>c[0].startsWith('seed ')).map(c=>c[1]);Model.init({slots,shared,schema,utopias});Island.setQuestions(shared.questions);
(async()=>{const ids=slots.map(s=>s.id);const ok=cases.map(c=>!validateUtopia(c[1],schema,ids,Model.shared).length);const problems=[];
for(const u of utopias){if(!Island.draw(u).includes('</svg>')||/NaN|undefined/.test(Island.draw(u)))problems.push('draw '+u.id);
 if(JSON.stringify(await Model.unpack(await Model.pack(u)))!==JSON.stringify(u))problems.push('link '+u.id);
 const f=Model.fork(u);f.name='My version';f.summary='Mine.';f.authors=['A'];const r=Model.finish(f);if(r.gaps.length||validateUtopia(r.doc,schema,ids,Model.shared).length)problems.push('fork '+u.id+JSON.stringify(r.gaps));
 if(!Model.startWith(u)||Model.startWith(u).id===u.id)problems.push('startWith '+u.id);}
// every combination of answers must draw
for(const q of shared.questions)for(let i=0;i<q.options.length;i++)for(const seed of ['a','b','c']){const d=Model.blank();for(const p of shared.questions)Model.setAnswer(d,p,(i+seed.charCodeAt(0))%p.options.length);Model.setAnswer(d,q,i);if(/NaN|undefined/.test(Island.draw(d,{seed})))problems.push('combo '+q.slot+i);}
if(Model.finish(Model.blank()).gaps.length<5)problems.push('blank should have gaps');
let p='';try{Model.readJSON('Here you go!\n```json\n{"a":1}\n```\nEnjoy {it}')}catch(e){problems.push('readJSON '+e.message)}
const links=[];for(const u of utopias)links.push(await Model.pack(u));
console.log(JSON.stringify({ok,problems,links}))})()"""
out = json.loads(subprocess.run(["node", "-e", js, str(ROOT)], input=json.dumps(cases), capture_output=True, text=True, check=True).stdout)
bad = [f"validators disagree on '{n}': python {a}, browser {b}" for (n, _), a, b in zip(cases, py, out["ok"]) if a != b]
want = [n.startswith("seed ") and n != "seed without source" or n in ("summary at limit, emoji", "personal without source", "shared without parameter") for n, _ in cases]
bad += [f"'{n}' should be {'accepted' if w else 'rejected'}" for (n, _), a, w in zip(cases, py, want) if a != w]
bad += out["problems"]

if "--mcp" in sys.argv:
    from mcp import Client
    import importlib.util
    spec = importlib.util.spec_from_file_location("yt_server", ROOT / "mcp/server.py"); S = importlib.util.module_from_spec(spec); spec.loader.exec_module(S)
    async def go():
        async with Client(S.mcp) as c:
            async def call(n, **k):
                r = await c.call_tool(n, k); return r.structured_content if r.structured_content else json.loads(r.content[0].text)
            un = lambda x: x["result"] if isinstance(x, dict) and set(x) == {"result"} else x
            assert len(un(await call("list_utopias"))) == len(docs)
            f = un(await call("fork_utopia", utopia_id="more-utopia", new_id="tide-town-ab12", new_name="Tide Town", author="Sam"))
            assert un(await call("validate_utopia", utopia=f))["ok"]
            link = un(await call("open_link", utopia=f))["link"]
            js2 = "require(process.argv[1]+'/site/js/model.js');Model.unpack(process.argv[2]).then(d=>console.log(JSON.stringify(d)))"
            back = json.loads(subprocess.run(["node", "-e", js2, str(ROOT), link.split("#/s/")[1]], capture_output=True, text=True, check=True).stdout)
            assert back == f, "a link made by the server must open in the browser unchanged"
            f.pop("roles"); r = un(await call("open_link", utopia=f)); assert not r["ok"] and r["link"] is None and r["problems"]
            c2 = un(await call("compare_utopias", a="more-utopia", b="morris-nowhere")); assert c2["both_answer"] >= c2["same"] > 0
            assert len(un(await call("get_interview"))["areas"]) == 12
            r = await c.call_tool("get_utopia", {"utopia_id": "../etc"}); assert r.is_error
        print("mcp server ok")
    asyncio.run(go())

# Every recorded dependency points at a real rule and a real line, and quotes words that are in that line.
js3 = """const M=(require(process.argv[1]+'/site/js/model.js'),globalThis.Model),fs=require('fs'),R=process.argv[1],J=f=>JSON.parse(fs.readFileSync(R+'/'+f));
const L=J('site/links.json');M.init({slots:J('schema/slots.json').slots,shared:J('schema/shared-questions.json'),utopias:[],links:L});const bad=[];
for(const id in L)if(id!=='_note'){const ls=M.lines(J(`utopias/${id}/utopia.json`)),by=new Map(ls.map(l=>[l.id,l]));if(by.size!==ls.length)bad.push(id+': two lines share an id');
for(const r in L[id]){if(by.get(r)?.kind!=='rule')bad.push(id+': no rule '+r);for(const [k,p] of Object.entries(L[id][r])){const l=by.get(k);if(!l||!(l.head+' '+l.text).toLowerCase().includes(p.toLowerCase()))bad.push(`${id}: ${r} > ${k}: ${p}`)}}}console.log(bad.join('\\n'))"""
bad += [x for x in subprocess.run(["node", "-e", js3, str(ROOT)], capture_output=True, text=True, check=True).stdout.split("\n") if x]

# Every seed has a full set of big ideas, from the listed options, and each rests on something real.
ideas = json.loads((ROOT / "site/ideas.json").read_text()); options = {q["id"]: q["options"] for q in ideas["questions"]}
for d in docs.values() if isinstance(docs, dict) else docs:
    known = {"tech"} | {a["id"] for a in d["constraints"]["assumptions"]} | {x["id"] for s in d["slots"].values() for x in s.get("decisions", [])}; mine = ideas["utopias"].get(d["id"], {})
    if set(mine) != {"key", "axes", "problem", *options}: bad.append(f"{d['id']}: big ideas missing or extra")
    if set(mine["axes"]) != {a["id"] for a in ideas["axes"]}: bad.append(f"{d['id']}: scales missing or extra")
    for k, v in mine["axes"].items():
        if v["at"] not in (None, 0, 1, 2, 3, 4) or not v["why"] or (v["at"] is not None and not v["rests"]) or any(isinstance(r, str) and r not in known for r in v["rests"]): bad.append(f"{d['id']}: scale {k} is not backed up")
        if "chosen" in v and (v["at"] is not None or not v["rests"]): bad.append(f"{d['id']}: scale {k} is marked as left to others, so it needs a rule and no place")
        if (k == "remade") != ("parts" in v): bad.append(f"{d['id']}: parts belong on the scale 'remade' and nowhere else")
    new = mine["axes"]["remade"]["parts"]
    if len(set(new)) != len(new) or not set(new) <= set(ideas["parts"]) or mine["axes"]["remade"]["at"] != len(new) - 1: bad.append(f"{d['id']}: the place on 'remade' must be the number of parts minus one")
    for k, v in mine.items():
        if k in ("key", "axes"): continue
        if k in options and v["option"] not in options[k]: bad.append(f"{d['id']}: {k} is not a listed option")
        if not v["rests"] or any(isinstance(r, str) and r not in known for r in v["rests"]): bad.append(f"{d['id']}: {k} rests on nothing real")

for a in ideas["axes"]:
    if len(a["steps"]) != 5 or not all(a.get(k) for k in ("group", "name", "ask", "low", "high")): bad.append(f"scale {a['id']}: needs five steps and its words")
for q in ideas["questions"]:
    if not set(q.get("quiet", [])) <= set(q["options"]): bad.append(f"{q['id']}: a quiet option is not listed")
# One answer is allowed per question, so a label such as "the only one" says more about our list than about the book.
if any(w in (ROOT / "site/ideas.json").read_text().lower() for w in ("only one of the", "the only one", "most like", "most unlike", "most similar")): bad.append("site/ideas.json: ranks a utopia against the others")

print("\n".join(bad) or f"ok: {len(cases)} documents judged the same by both validators; {len(docs)} seeds draw, link and fork")
sys.exit(1 if bad else 0)
