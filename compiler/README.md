# A compiler for utopias

Write a utopia's assumptions and rules in a small language ([LANGUAGE.md](LANGUAGE.md)). The compiler checks the text, and a solver ([clingo](https://potassco.org/clingo/)) goes through every kind of person and situation in the model.

```sh
pip install -r requirements.txt
python -m compiler check compiler/encodings/*.utopia
python -m compiler find-tensions compiler/encodings/summer-camp-forever.utopia
python -m compiler switch compiler/encodings/more-utopia.utopia work_needed=no
python -m unittest compiler.tests.test_compiler      # about 40 seconds
python -m compiler.export out.html                   # the findings page, under a minute
```

## What it finds

- **Contradictions:** the statements that cannot both hold, with a person they fail for, and the fewest to reconsider.
- **Holes:** who gets no answer to a question. "The source does not say", "left to someone else" and "nobody has looked" stay different.
- **Gaps between answers:** for example, mistreated by your own community with nobody outside who must step in and no right to leave.
- **Settled here, undone there:** one answer is fixed, and a choice left to someone else could go against it.
- **Lost reasons:** rules whose every stated reason fails when an assumption is switched. A lost reason does not refute a rule.
- **Differences between two utopias:** from different assumptions, from different choices, or impossible to tell because one side gives no reason.
- **Unsettled questions, tried every way:** `try-options` answers each one as listed in `<id>.options.json` and reports what follows.
- **Quiz answers:** the twelve core questions, computed from the rules.

## What it cannot tell you

- **Whether the translation is right.** The logic is exact about the encoding and nothing else. `check-quotes` proves the words are in the source, not that they were understood.
- **Anything outside [world.json](world.json).** A hole is relative to 23 questions (30 where there are several nations) and one list of people. Severity and the table of clashes are our judgement.
- **Whether a special case overlaps another.** With `only "scholars"` and `only "monks"`, it says what happens if someone is both, not whether anyone is.
- **Whether a consistent utopia is a good one.** That is what a lens is for.

## How it fits the plan in `docs/`

| Planned | Here |
|---|---|
| `find_tensions`, `role_report`, `run_lens` | Commands with the same names |
| Lens: rules for judging a utopia (decision 6) | A `.utopia` file starting with `lens`; one example in `lenses/` |
| Module: a reusable mechanism for a slot (open question 2) | A file in `modules/`, added with `use`; one example |
| Framework: hands choices to communities (open question 3) | `open … to community`, which the solver treats as a real answer |
| The twelve slots | Every question in `world.json` names its slot |

Three departures, with reasons:

1. **A separate file, not a new field in `utopia.json`.** The existing schema holds free-text answers, which a solver cannot read. It is unchanged.
2. **Answers come from a fixed list.** Free wording cannot contradict anything. What fits no answer is written as `silent` with a note, or the model gains a question.
3. **The `era` technology constraint became yes-or-no assumptions**, so that they can be switched.

## The five encodings

Two readers encoded each source separately (`encodings/readings/`, never edited afterwards). The solver listed where the two behaved differently, and a third reader settled each difference against the passage (`encodings/*.settled.json`). All readers were the same AI. Summer Camp Forever was settled by the AI that built the tool.

| Source | Differences | First right | Second right | Both defensible | Both wrong |
|---|---|---|---|---|---|
| Summer Camp Forever | 2 | 1 | 1 | 0 | 0 |
| More | 10 | 6 | 0 | 1 | 3 |
| Marx and Engels | 1 | 1 | 0 | 0 | 0 |
| Bellamy | 6 | 2 | 2 | 0 | 2 |
| Morris | 7 | 4 | 2 | 0 | 1 |

Comparing readings does not catch shared mistakes. In four of the five sources, both readers agreed on something the passage does not say, such as treating More's travel passes as a rule about leaving for good. The third reader found those by opening the passages.

Two things were changed after the readings: `only` was added, because exceptions for a few people were being applied to everyone, and the question `owners` was added, because two of Summer Camp Forever's statements fitted no question. Its one contradiction depends on that addition.

### Later answers about Summer Camp Forever

On 25 December 2026 the author answered five more questions: nations are sovereign, communities are not, necessary work is automated or paid more, some nations might admit people from others, and a sovereign nation may block people from leaving. That last cost is marked `accept`, so it is reported apart from unanswered questions. One reader encoded them; they were not read twice. Nine statements are marked `inferred`, because the author did not say them outright. Seven questions about nations were added to the model for this. Whether the two-supplier promise binds a sovereign nation is unsettled. That, and a comparison in which leaving is protected, are in `summer-camp-forever.options.json`.

The author then took the twelve-question quiz. The answers were compared with the computed ones first, and then encoded from their own source, `quiz`. Two inferences and one assumption were removed as overreadings: that people who refuse work keep the minimum, that nobody is made to work, and that the paper assumes human work is needed. For Summer Camp Forever, `survey` now mostly repeats the author's answers, so it no longer checks them.

## The world outside

The author then said that many utopias fail to define their scope, and have to work out what international environment would let them exist. Five questions about the outside world are now asked of each source that says `has outside`: what it takes other countries to be like, what protects it, what it needs from them, whether it takes land by force, and whether it steps into their affairs. `beside a b` reads those answers together and says what goes wrong if the two are neighbours. All five sources were read once for this, by one AI, unlike the older questions, which were read twice.

The author's own answer is encoded too: with plenty there is nothing worth taking, and shared fear of a misaligned AI keeps nations careful. Both rest on assumptions that can be switched off. The solver adds that a shared fear can also be a reason to attack a nation suspected of causing the danger.

The checker does not know how strong a country is, who is near whom, or how alliances form. It can show that a plan names no protection. It cannot show that a named protection would work.

## Testing

- Utopias broken on purpose, which it must catch, and sound ones, which it must not flag.
- 150 random utopias, checked person by person against a second method that tries every possible set of permitted answers.
- A fresh reader made 55 attempts to fool it. Fourteen worked: twelve were faults, now fixed and kept as tests, and two are limits (it does not link a community being cut off to a person being cut off, and it does not object to cruelty that is consistent). One of the fixes then flagged a sound rule in Bellamy, and that is now a test too.

## Rules coded for 21 books

`import-reasons` reads files made with the project's reasons codebook. They say what each reason rests on, but not who a rule covers, so only the lost-reason test runs on them. `imported.json` holds the counts for 3,063 rules. One AI coded them and no person has checked them.
