# Lens: how does the worst-off person fare?

A lens asks one question of every plan. This one asks it of every person listed in a
plan, using rules and passages, not a simulation.

## The five checks

1. Needs: are food, shelter and care promised to them?
2. Safety: are they safe from being killed, hurt, locked up or sent to fight?
3. Say: do they have a say in the rules they live under?
4. Stay or go: may they stay, and may they leave, as they choose?
5. Choice: do they choose their own work, and who they share their life with?

"Stay or go" covers both directions because many of the worst-off people in these books
are driven out, not kept in.

## The answers

| Value | Shown as | Means |
|---|---|---|
| `yes` | Yes | A rule gives them this, and no rule takes it away. |
| `strings` | With strings | They have it on a condition. |
| `no` | No | A rule takes it away, or gives it to others and not to them. |
| `local` | Up to each place | The plan leaves it to each community or nation on purpose. |
| `unknown` | Can't tell | Nothing we have settles it. `silence` says whether the book, our entry or a secondary source is the gap. |
| `na` | Not asked | The question makes no sense for this person. |

Every answer needs a rule id, a quoted passage or, for `unknown`, a named silence.
`reading: true` marks an answer that is an inference and not something the rule states.

## Who the checks point to

There is no score. Person A is worse off than person B only if A gets a "no" on every
check where B does, and on at least one more. Checks not asked of both are skipped. If
nobody is worse off than A and A has a "no", the checks point to A. If that leaves several
people who fail different things, it is a tie and the visitor has to choose. If the
"can't tell" answers could change the result for somebody, the page says it can't rule
them out.

## Files

- `lens.json`: the checks and the answers.
- `islands/<id>.json`: `everyone` holds the default answers and `people` the ones that
  differ. `misses` is harm the checks can't see. `not_listed` names people the entry leaves
  out. `reply` is what the plan's side would say.
- `rules-seen.json`: a fingerprint of every rule cited.

## Running it

    python3 scripts/check_lens.py            # coverage and citations, and who it points to
    python3 scripts/check_lens.py --books    # also look up each quoted passage online
    python3 scripts/build_lens_page.py       # writes dist-lens/index.html
    node tests/lens.js [screenshot-folder]   # clicks through the page

If a cited rule is edited, the first command names the answers that depended on it. Reread
those, fix them, then run it with `--accept`. A new island needs its own file in `islands/`.

## Limits

- An AI gave every answer. No person who knows the books has checked them.
- The lens only sees the people an entry lists.
- It sees rules. Grief, contempt and lost land do not show up unless a rule causes them.
- A book that is frank about its unluckiest people collects more "no" answers than a book
  that never mentions them, so islands should not be ranked with it.
- The five checks favour what a modern liberal reader cares about. Plato would dispute "say".
