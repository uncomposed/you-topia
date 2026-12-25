# The language

A utopia is a plain text file ending in `.utopia`. One statement per block; indented lines belong to the block above. `#` starts a comment.

```
utopia example "An example"
reading a
source book "Author, Title, edition"
source author "Said by the author, not in the book"

group lower "bonded servants"          # only if the source has a lower group

assume work_needed = yes
  source book at "Book II, Of trades" quote "words from the passage"

rule everyone-works                    # a name you choose
  who age=adult health=well            # leave out for everybody; age=adult|old means either
  on work_duty must shared_duty        # matter, then must / may / never, then an answer
  because "idle people live off others" rests_on work_needed, value fairness
  because "it trains character" rests_on people_shaped
  by officials                         # who must carry it out, if the source says
  source book at "Book II, Of trades" quote "words from the passage"

rule scholars-excused
  who age=adult
  on work_duty may excused
  only "a chosen few students"         # a condition the model of people cannot see
  overrides everyone-works             # only if the source itself makes the exception
  source book at "…" quote "…"

open leaving                           # deliberately handed to someone else to decide
  on leave
  to nation
  source author at "…" quote "…"

silent orphans                         # you looked, and the source does not say
  who family=orphan
  on raising
  nearby "It mentions schools but not children without parents"
```

- `must X`: X is what happens. `may X`: X is allowed. `never X`: X is ruled out.
- Each `because` is a separate reason. Everything listed after `rests_on` in one `because` is needed for that reason. A rule loses its reasons only when every `because` has failed.
- Write a `because` only for a reason the source itself gives. No reason given: leave it out.
- `inferred "what it was concluded from"` marks a rule the source does not say outright. `find-tensions --stated-only` leaves these out.
- `accept some-name`, with a `gap` line and a source, marks a consequence the author knows about and accepts. It is still reported, but apart from the unanswered ones. The gaps are listed in `world.json`.
- `has nations "…"` at the top adds the questions about nations and communities.
- `has outside "…"` at the top adds five questions about the world around it: other countries, protection, goods, land taken by force, and stepping into others' affairs.
- `only` is for an exception that covers some people but not everyone the `who` line names. Without it the exception would apply to all of them.
- `by` names who must keep a promise. Leave it out when the source does not say.
- `open` and `silent` are different things and are never merged. A matter with neither, and no rule, is reported as "nobody has looked".
- `use <module>` adds a ready-made set of rules from `modules/`.
- A quote is at most 25 words, word for word. `check-quotes` looks it up in the source text.

The people, matters, answers and assumptions you may use are all in `world.json`.
