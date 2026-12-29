"""Parse and type-check .utopia files. No solving happens here."""
import difflib
import json
import re
from dataclasses import dataclass, field, replace
from pathlib import Path

HERE = Path(__file__).parent
WORLD = json.loads((HERE / "world.json").read_text())
MODES = ("must", "may", "never")
MAX_QUOTE_WORDS = 25
# which lines may stand in which block; anything else is an error, never ignored
LINES = {"who": ("rule", "open", "silent"), "when": ("rule", "open", "silent"), "on": ("rule", "open", "silent"), "only": ("rule",), "inferred": ("rule", "open"), "gap": ("accept",),
         "because": ("rule",), "overrides": ("rule",), "by": ("rule",), "to": ("open",), "nearby": ("silent",), "source": ("rule", "open", "assume", "accept")}


@dataclass
class Problem:
    line: int
    text: str

    def __str__(self):
        return f"line {self.line}: {self.text}"


@dataclass
class Block:
    kind: str
    id: str
    line: int
    matter: str = None
    mode: str = None
    answer: str = None
    who: dict = field(default_factory=dict)
    reasons: list = field(default_factory=list)
    overrides: list = field(default_factory=list)
    by: str = None
    to: str = None
    nearby: str = None
    value: str = None
    source: str = None
    at: str = None
    quote: str = None
    module: str = None
    only: str = None
    gap: str = None
    inferred: str = None  # why a reader concluded this, when the source does not say it outright
    more: list = field(default_factory=list)  # further passages: (source, at, quote)


@dataclass
class Utopia:
    id: str = ""
    title: str = ""
    reading: str = ""
    kind: str = "utopia"
    sources: dict = field(default_factory=dict)
    lower_group: str = None
    has: dict = field(default_factory=dict)
    blocks: list = field(default_factory=list)

    def of(self, kind):
        return [b for b in self.blocks if b.kind == kind]

    def asked(self, matter):
        return WORLD["matters"][matter].get("only_if") in (None, *self.has)

    def without(self, ids):
        """The same utopia with some statements taken out, and overrides of them dropped."""
        ids = set(ids)
        kept = [replace(b, overrides=[o for o in b.overrides if o not in ids]) for b in self.blocks if b.id not in ids]
        return replace(self, blocks=kept)

    def stated_only(self):
        """Leave out what a reader inferred. The gap that opens was looked at, so it counts as silent, not unread."""
        rest = self.without(b.id for b in self.blocks if b.inferred)
        gaps = [replace(b, kind="silent", nearby="Inferred, not said: " + b.inferred) for b in self.blocks if b.inferred]
        return replace(rest, blocks=rest.blocks + gaps)

    @property
    def rules(self):
        return self.of("rule")


class CompileError(Exception):
    def __init__(self, problems):
        self.problems = problems
        super().__init__("\n".join(map(str, problems)))


def _near(word, options):
    options = list(options)
    guess = difflib.get_close_matches(word, options, 1)
    hint = f" Did you mean '{guess[0]}'?" if guess else ""
    return f"{hint} Choose from: {', '.join(options)}."


SOURCE = re.compile(r'^(\S+)\s+at\s+"([^"]*)"(?:\s+quote\s+"([^"]*)")?$')
BECAUSE = re.compile(r'^"([^"]*)"(.*)$')


def parse(text, name="", load_module=None):
    u, problems, block, seen, used = Utopia(), [], None, {}, set()

    def bad(n, msg):
        problems.append(Problem(n, msg))

    def start(kind, ident, n):
        nonlocal block
        if ident in seen:
            bad(n, f"'{ident}' is already used on line {seen[ident]}. Give this one another name.")
        seen[ident] = n
        block = Block(kind, ident, n)
        u.blocks.append(block)

    for n, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        # a comment may follow a statement, but a # inside quotes is text
        cut = re.match(r'^((?:[^"#]|"[^"]*")*?)\s+#.*$', line)
        if cut:
            line = cut.group(1).strip()
        word, _, rest = line.partition(" ")
        rest = rest.strip()
        if raw[0] not in " \t":
            block = None
            if word in ("utopia", "lens", "module"):
                m = re.match(r'^([a-z0-9-]+)\s+"([^"]*)"$', rest)
                if not m:
                    bad(n, f'Write: {word} some-id "Its title". The id is lowercase words joined by hyphens.')
                elif u.id:
                    bad(n, "A file holds one utopia, and this one already has a name.")
                else:
                    u.kind, u.id, u.title = word, m[1], m[2]
            elif word == "reading":
                u.reading = rest
            elif word == "source":
                m = re.match(r'^([a-z0-9-]+)\s+"([^"]*)"$', rest)
                if m:
                    u.sources[m[1]] = m[2]
                else:
                    bad(n, 'Write: source book "Author, Title, edition"')
            elif word == "group":
                m = re.match(r'^lower\s+"([^"]*)"$', rest)
                if m:
                    u.lower_group = m[1]
                else:
                    bad(n, 'Write: group lower "who they are"')
            elif word == "has":
                m = re.match(r'^(\w+)\s+"([^"]*)"$', rest)
                if m and m[1] in WORLD["has"]:
                    u.has[m[1]] = m[2]
                else:
                    bad(n, 'Write: has nations "how they are arranged"')
            elif word == "assume":
                m = re.match(r"^(\w+)\s*=\s*(\w+)$", rest)
                if not m:
                    bad(n, "Write: assume work_needed = yes")
                    block = Block("ignored", "", n)
                else:
                    k = sum(b.kind == "assume" and b.matter == m[1] for b in u.blocks)
                    start("assume", f"assume-{m[1]}" + (f"-{k + 1}" if k else ""), n)
                    block.matter, block.value = m[1], m[2]
                    if m[1] not in WORLD["assumptions"]:
                        bad(n, f"There is no assumption called '{m[1]}'." + _near(m[1], WORLD["assumptions"]))
                    if m[2] not in ("yes", "no"):
                        bad(n, f"An assumption is yes or no, not '{m[2]}'.")
            elif word in ("rule", "open", "silent", "accept"):
                if not re.match(r"^[a-z0-9][a-z0-9-]*$", rest):
                    bad(n, f"Give this {word} one short name in lowercase with hyphens, not '{rest}'.")
                start(word, rest or f"unnamed-{n}", n)
            elif word == "use":
                try:
                    other = (load_module or _module)(rest)
                    for b in other.blocks:
                        if b.id in seen:
                            bad(n, f"Module '{rest}' brings in '{b.id}', a name this file already uses.")
                        seen[b.id] = n
                        b.module, b.line = rest, n
                        u.blocks.append(b)
                    u.sources.update({k: v for k, v in other.sources.items() if k not in u.sources})
                except FileNotFoundError:
                    bad(n, f"There is no module called '{rest}'.")
            else:
                bad(n, f"I don't know the statement '{word}'." + _near(word, ["utopia", "reading", "source", "group", "has", "assume", "rule", "open", "silent", "accept", "use"]))
                block = Block("ignored", "", n)
            continue

        if block is None:
            bad(n, f"'{line}' is indented but belongs to no block. Put it under a rule, open, silent or assume.")
            continue
        if block.kind == "ignored":
            continue
        if word in LINES and block.kind not in LINES[word]:
            bad(n, f"'{word}' does not belong in {block.kind} '{block.id}'.")
            continue
        if word in LINES and word not in ("because", "overrides", "source"):
            if (block.id, word) in used:
                bad(n, f"{block.kind} '{block.id}' already has a '{word}' line. Write a second {block.kind} instead.")
                continue
            used.add((block.id, word))
        if word == "who":
            for part in rest.split():
                key, eq, vals = part.partition("=")
                if not eq or key not in WORLD["people"]:
                    bad(n, f"'{part}' does not describe a person." + _near(key, WORLD["people"]))
                    continue
                if key in block.who:
                    bad(n, f"'{key}' is given twice. Write {key}=one|two for either.")
                chosen = vals.split("|")
                for v in chosen:
                    if v not in WORLD["people"][key]:
                        bad(n, f"'{v}' is not a kind of {key}." + _near(v, WORLD["people"][key]))
                block.who[key] = chosen
        elif word == "when":
            m = re.match(r"^outage=(\S+)$", rest)
            if not m or any(v not in WORLD["place"]["outage"] for v in m[1].split("|")):
                bad(n, "Write: when outage=3-days|7-days|longer")
            else:
                block.who["outage"] = m[1].split("|")
        elif word == "on":
            bits = rest.split()
            need = 3 if block.kind == "rule" else 1
            if len(bits) != need:
                bad(n, "Write: on <matter> must|may|never <answer>" if need == 3 else "Write: on <matter>, with no answer after it.")
                continue
            if bits[0] not in WORLD["matters"]:
                bad(n, f"There is no matter called '{bits[0]}'." + _near(bits[0], WORLD["matters"]))
                continue
            block.matter = bits[0]
            if need == 3:
                if bits[1] not in MODES:
                    bad(n, f"'{bits[1]}' is not one of must, may, never.")
                answers = WORLD["matters"][bits[0]]["answers"]
                if bits[2] not in answers:
                    bad(n, f"'{bits[2]}' is not an answer to {bits[0]}." + _near(bits[2], answers))
                else:
                    block.mode, block.answer = bits[1], bits[2]
        elif word == "because":
            m = BECAUSE.match(rest)
            if not m:
                bad(n, 'Write: because "the reason" rests_on work_needed, value fairness')
                continue
            rests, values = [], []
            for part in re.split(r"[,\s]+", m[2].strip()):
                if part in ("", "rests_on", "value"):
                    continue
                key, eq, val = part.partition("=")
                if key in WORLD["assumptions"] and (not eq or val in ("yes", "no")):
                    rests.append((key, val or "yes"))
                elif key in WORLD["values"] and not eq:
                    values.append(key)
                else:
                    bad(n, f"'{part}' is not something a reason can rest on." + _near(key, [*WORLD["assumptions"], *WORLD["values"]]))
            if not rests and not values:
                bad(n, "Say what this reason rests on: an assumption after rests_on, or a value such as 'value other'.")
            block.reasons.append({"text": m[1], "rests": rests, "values": values})
        elif word == "overrides":
            block.overrides += re.split(r"[,\s]+", rest)
        elif word == "by":
            if rest not in WORLD["keepers"]:
                bad(n, f"'{rest}' cannot keep a promise here." + _near(rest, WORLD["keepers"]))
            block.by = rest
        elif word == "to":
            if rest not in WORLD["deciders"]:
                bad(n, f"'{rest}' cannot be handed a decision here." + _near(rest, WORLD["deciders"]))
            block.to = rest
        elif word == "gap":
            if rest not in WORLD["gaps"]:
                bad(n, f"There is no gap called '{rest}'." + _near(rest, WORLD["gaps"]))
            block.gap = rest
        elif word == "inferred":
            m = re.match(r'^"([^"]+)"$', rest)
            if not m:
                bad(n, 'Write: inferred "what it was concluded from"')
            else:
                block.inferred = m[1]
        elif word == "only":
            m = re.match(r'^"([^"]+)"$', rest)
            if not m:
                bad(n, 'Inside a rule, write: only "chosen scholars"')
            else:
                block.only = m[1]
        elif word == "nearby":
            block.nearby = rest.strip('"')
        elif word == "source":
            m = SOURCE.match(rest)
            if not m:
                bad(n, 'Write: source book at "chapter" quote "a few words". No double quotes inside the quote.')
                continue
            if block.source:
                block.more.append((m[1], m[2], m[3]))
            else:
                block.source, block.at, block.quote = m[1], m[2], m[3]
            if m[3] and len(m[3].split()) > MAX_QUOTE_WORDS:
                bad(n, f"The quote is {len(m[3].split())} words. Keep it to {MAX_QUOTE_WORDS}.")
        else:
            bad(n, f"I don't know '{word}' inside a {block.kind}." + _near(word, ["who", "when", "only", "inferred", "on", "because", "overrides", "by", "to", "nearby", "source"]))

    if not u.id:
        bad(1, 'Start with: utopia some-id "Its title"')
    _types(u, bad)
    if problems:
        raise CompileError(sorted(problems, key=lambda p: p.line))
    return u


def _types(u, bad):
    rules = {b.id: b for b in u.rules}
    for b in u.blocks:
        if b.kind in ("rule", "open", "silent"):
            if not b.matter:
                bad(b.line, f"{b.kind} '{b.id}' does not say what it is about. Add an 'on' line.")
                continue
            m = WORLD["matters"][b.matter]
            if u.kind == "utopia" and not u.asked(b.matter):
                bad(b.line, f"'{b.matter}' is only asked of a utopia with {m['only_if']}. Add at the top: has {m['only_if']} \"how they are arranged\"")
            if m["about"] == "place":
                if set(b.who) - {"outage"}:
                    bad(b.line, f"'{b.matter}' is about the whole place, so '{b.id}' cannot say who. Remove the 'who' line.")
                if "outage" in b.who and "outage" not in m.get("uses", []):
                    bad(b.line, f"'{b.matter}' does not depend on an outage. Remove the 'when' line.")
            else:
                if "outage" in b.who:
                    bad(b.line, f"'when outage' only fits a matter about supplies, not '{b.matter}'.")
                for key, allowed in m["about"].items():
                    if key in b.who and not set(b.who[key]) & set(allowed):
                        bad(b.line, f"'{b.id}' can never apply: '{b.matter}' is only asked of {key} {' or '.join(allowed)}.")
                if b.who.get("standing") == ["lower"] and not u.lower_group:
                    bad(b.line, f"'{b.id}' is about a lower group, but none is declared. Add: group lower \"who they are\"")
                if "family" in b.who and "child" not in b.who.get("age", ["child"]):
                    bad(b.line, f"'{b.id}' can never apply: only children are asked about family.")
        if b.kind == "rule":
            for o in b.overrides:
                if o not in rules:
                    bad(b.line, f"'{b.id}' overrides '{o}', which is not a rule here." + _near(o, rules))
                elif rules[o].matter != b.matter:
                    bad(b.line, f"'{b.id}' is about {b.matter} and cannot override '{o}', which is about {rules[o].matter}.")
        if b.kind == "accept" and not b.gap:
            bad(b.line, f"accept '{b.id}' must say which consequence is accepted. Add: gap held")
        if b.kind == "open" and not b.to:
            bad(b.line, f"open '{b.id}' must say who decides instead. Add: to nation")
        if u.kind == "utopia" and b.kind in ("rule", "open", "assume", "accept") and not b.module:
            if not b.source:
                bad(b.line, f"'{b.id}' has no source. Add: source book at \"chapter\" quote \"a few words\"")
            for cited in [b.source] * bool(b.source) + [x[0] for x in b.more]:
                if cited not in u.sources:
                    bad(b.line, f"'{b.id}' cites '{cited}', which is not declared at the top." + _near(cited, u.sources or ["(none declared)"]))
    # an override loop would make "which rule wins" meaningless
    done = set()
    for rid in rules:
        loop = _loop(rules, rid)
        if loop and not done & set(loop):
            bad(rules[loop[0]].line, "These rules override each other in a circle: " + ", ".join(loop))
            done |= set(loop)


def _loop(rules, start):
    stack = [(start, [start])]
    seen = set()
    while stack:
        rid, path = stack.pop()
        for o in rules[rid].overrides:
            if o == start:
                return path
            if o in rules and o not in seen:
                seen.add(o)
                stack.append((o, path + [o]))
    return None


def _module(name):
    if not re.match(r"^[a-z0-9-]+$", name):
        raise FileNotFoundError(name)
    return parse((HERE / "modules" / f"{name}.utopia").read_text(), name)


def load(path):
    return parse(Path(path).read_text(), str(path))


def _plain(s):
    s = s.translate(str.maketrans({"’": "'", "‘": "'", "“": '"', "”": '"', "—": "-", "–": "-", "_": "", "*": ""}))
    s = re.sub(r"\s*-+\s*", "-", s)
    return re.sub(r"\s+", " ", s).strip().lower()


def check_quotes(u, texts):
    """Every quote must stand in its source text. Returns (checked, failures)."""
    plain = {k: _plain(Path(p).read_text(errors="replace")) for k, p in texts.items()}
    checked, failures = 0, []
    for b in u.blocks:
        for source, _, quote in [(b.source, b.at, b.quote), *b.more]:
            if source not in plain or b.module:
                continue
            checked += 1
            if not quote:
                failures.append(Problem(b.line, f"'{b.id}' gives no quote."))
            elif _plain(quote).strip(" .,;:") not in plain[source]:
                failures.append(Problem(b.line, f"'{b.id}': these words are not in {source}: \"{quote}\""))
    return checked, failures
