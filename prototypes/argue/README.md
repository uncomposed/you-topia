# Whose shore? (prototype)

Two residents of two utopias argue over one question. The visitor sits in a boat between them, leans toward one, asks one question of their own and lands. Then somebody on that island whom the argument left out speaks up, and the visitor may row across.

```
python prototypes/argue/build.py          # writes dist/argue.html, one file that needs no server
node prototypes/argue/test.js [folder]    # needs Playwright; plays every pairing at phone size
```

| File | What it is |
|---|---|
| `lines.json` | Every line, with the ids of the recorded rules it rests on. Also why an island is silent on a question |
| `read-against.json` | A fingerprint of each rule's wording when its lines were last read against it |
| `build.py` | Checks the lines and builds the page. It stops if a rule is gone or its wording changed |
| `game.js`, `people.js`, `style.css`, `page.html` | The game, the figures and the look |

**When a rule changes** the build names it and stops. Reread the lines that rest on it, fix them, then run `build.py --accept`.

**To add an island**, give it a name in `names`, a line or a reason for silence in each of `extras`, and in each question either a case (plus a place in `groups`) or a reason in `silent`.

## Rules for the lines

- A resident says only what a recorded rule, role, assumption or stress event says. If the source is silent, the line says so or the island sits that question out.
- "Left to each nation" (Summer Camp Forever) is an answer. It is not the same as silence, and the two are worded differently.
- The questions the residents ask each other, the "what they really disagree about" lines and the clothes are ours. The page says that the words and questions are ours.
- Nobody wins. There is no score, and no island is called best.
