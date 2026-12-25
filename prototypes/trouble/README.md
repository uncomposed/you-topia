# Send trouble (prototype)

Send a bad harvest, a flood or a group that refuses to cooperate to an island. Guess who pays. Then see what the island's own rules say, one line at a time, and where they say nothing.

A prototype, not part of the site. Nothing here changes a utopia or the schema.

    python prototypes/trouble/check.py            # every rule, role and guess exists
    python prototypes/trouble/check.py --books    # every quoted passage is in its book (downloads eleven books)
    python prototypes/trouble/build.py            # one self-contained page, _site/trouble.html
    node prototypes/trouble/test.js               # plays all the cases on two phone sizes and a laptop

- `cases.json` holds the 39 cases, written by an AI. Rules, roles and drawings are read from `utopias/` and `site/` when it is built.
- Each line has a mark. *It covers this*: the source talks about this kind of trouble. *Nearest rule*: a rule made for something else that seems to reach it, which is our reading. *Left to each nation* or *community*: the source leaves it open on purpose. *Silent*: we found nothing.
- "Who pays" is empty when no line puts the cost on anyone. Never fill it to make a case feel finished.
- The picture shows the trouble arriving. It never shows an outcome.
- If a rule changes, reread the lines in `cases.json` that name it. The checks see a missing rule, not a changed meaning.
- A new island needs three cases before it appears here.

No person who knows the books has checked any of this.
