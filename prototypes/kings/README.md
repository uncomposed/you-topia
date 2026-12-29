# Philosopher Kings (prototype)

A talking game for two people and one phone. Each founds a utopia on three principles, rules on cases, gives reasons, and speaks for whoever loses by the other's rulings. The world moves from hunger to machines to plenty, and laws whose reasons stop being true come back.

A prototype, not part of the site. It changes no utopia and no schema.

    python prototypes/kings/build.py out.html                     # one page
    node prototypes/kings/test.js out.html [screenshots-folder]   # 30 random games, about a minute

- `content.js`: principles, eras and the 18 cases. Every offered ruling has its own law, loser, objection and practical reason.
- `kings.js`: the rules of play. A practical reason rests on a fact of the era. The game can't judge a typed reason, so it asks both players in each new era.
- Stones: straight fits, cracked doesn't fit, leaning is disputed, banded was mended, fallen was dropped.

## What it is testing

Does ruling, being argued with and meeting your own law again under new conditions make two people talk? It fails if every choice feels obvious.

## Limits

- No pair of people has played it. Four AI reviewers have; their last findings were fixed and checked by script only.
- The cases and the three borrowed foundings were written by an AI. The foundings are short readings of More, Bellamy and Morris.
- It doesn't use the compiler. It borrows its idea of a law losing its reason.
- One phone only: no online play. No link to the 23 islands yet.
