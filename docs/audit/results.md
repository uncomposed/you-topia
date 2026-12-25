# How fast the audits stopped finding errors

Run on 2026-12-25 under [the method](method.md), which was committed before the first round. Every finding, with its ruling, is in [findings.json](findings.json). One more round, for Harrington and the older eleven, was added after the first results were in; the method page says why.

## In short

- In the ten islands added last, new clear errors went **49, 21, 8** over three rounds. The half-life is about **0.8 rounds** (95% range 0.5 to 1.2).
- The older eleven went **25, 10, 9**. The fitted half-life is about **1.2 rounds** (95% range 0.7 to 5.4), but nearly all the fall came after round 1. Six of the last nine had already been raised by an earlier auditor and ruled debatable then.
- Harrington's extra round found no clear errors, after 7, 6 and 4.
- Auditors missed only 4 of 178 planted errors (2.2%). **That number is far too flattering.** In round 1, two auditors reading the same island together missed at least 37% of the real errors we now know were there.
- The auditors, confirmers, planters and author are the same AI model. A falling count means this method is running out of errors it can see, not that the islands are right. No person who knows the books has checked anything.

## New errors per round

| | Round 1 | Round 2 | Round 3 |
|---|---|---|---|
| The ten: clear errors | 49 | 21 | 8 |
| of these, major | 12 | 1 | 1 |
| The ten: wrong chapter or place names | 15 | 7 | 2 |
| The eleven: clear errors | 25 | 10 | 9 (extra round) |
| of these, major | 5 | 0 | 0 |
| The eleven: wrong chapter or place names | 4 | 0 | 3 |

The ten had two auditors each round, the eleven had one. Planted errors are not counted. The ten stopped after round 3, because 8 is less than a fifth of 49. The eleven were planned for two rounds and got a third.

Clear errors by island:

| The ten | Rounds 1, 2, 3 | The eleven | Rounds 1, 2, 3 |
|---|---|---|---|
| Andreae | 3, 2, 0 | Bellamy | 1, 0, 0 |
| Bacon | 5, 0, 0 | Campanella | 4, 0, 0 |
| Cavendish | 7, 3, 0 | George | 0, 1, 0 |
| Fourier | 4, 3, 1 | Gilman | 1, 0, 1 |
| Harrington | 7, 6, 4, then 0 | Howard | 1, 1, 0 |
| Hossain | 8, 0, 1 | Kropotkin | 0, 1, 1 |
| Mercier | 5, 1, 1 | Marx and Engels | 2, 0, 1 |
| Owen | 2, 2, 0 | More | 8, 2, 1 |
| Wells | 4, 4, 1 | Morris | 2, 3, 1 |
| Winstanley | 4, 0, 0 | Plato | 4, 1, 1 |
| | | Rousseau | 2, 1, 3 |

**Harrington** gave half of the ten's round 3 errors, then none in its fourth round from two auditors, who also caught both planted errors. That is one quiet round, not proof that it is clean. **Rousseau** is the only island that gave more in its last round than before, and all three had been raised earlier as debatable.

## The half-life

| | Half-life in rounds | 95% range |
|---|---|---|
| The ten, three rounds | 0.78 | 0.49 to 1.22 |
| The ten, only errors no earlier auditor had raised (49, 13, 5) | 0.57 | not worked out |
| The eleven, three rounds | 1.21 | 0.67 to 5.4 |
| The eleven, only errors no earlier auditor had raised (25, 7, 3) | 0.61 | not worked out |

A constant rate was fitted to the counts, and the range comes from resampling islands. If the rates held, about five or six more errors would turn up in the ten and about ten in the eleven. That is a guess about what this method can still find, not about what is wrong.

The eleven's figure is the weaker one. Its third round was added after the first two were known, there was one auditor per island, and rounds 2 and 3 are about level. When the islands are resampled, round 3 is no lower than round 2 in 45% of the draws.

Two things blur both figures:

- **Part of the tail is changed minds.** Of the ten's later errors, 8 of 21 in round 2 and 3 of 8 in round 3 had already been raised by an earlier auditor and ruled debatable by that round's confirmer. In the eleven it was 3 of 10 in round 2 and 6 of 9 in round 3. By then the rounds were mostly drawing the line in a different place, not finding new faults.
- **Debatable points did not fall.** The ten had 57, 44 and 48 per round and the eleven 39, 43 and 47. They were not applied, so many come up again each round.

## How much gets missed

| Measure | Result |
|---|---|
| Planted errors missed by an auditor | 4 of 178 (2.2%) |
| Planted errors missed by both of a pair | 0 of 62 |
| Real round 1 errors in the ten that the pair failed to establish | at least 29 of 78 (37%) |
| The same, not even raised as debatable | at least 18 of 78 (23%) |

Planted errors were easy because the same model invented them as flat contradictions with a passage to match. The real ones are mostly missing exceptions and over-general statements.

The usual estimate from overlap failed as well. In round 1 the two auditors found 40 and 42 of the 49, with 33 in common, which implies about 51 errors in all. At least 78 were there. Two copies of one model overlook the same things, so their agreement says little.

The 78 counts every later error as present in round 1. One known exception, in Plato, is in the eleven and not in this count.

## Other measures

- **False findings:** confirmers rejected 12 of 740 real findings (1.6%), and all 52 made-up ones. Confirmers are the same model, so a wrong finding that sounds right could pass both.
- **Errors introduced by our fixes:** one clear error (a Plato note on care, since corrected) and two wrong places (Fourier and Wells, both corrected).
- **Last corrections:** no later round read these, so three fresh sessions checked the 25 corrected statements. None was clearly wrong, 20 were right and 5 were debatable: one each in Harrington, Fourier and Plato, and two in Rousseau. After the extra round, 14 more were checked: 13 right, 1 debatable (Kropotkin).

## The worst errors, all corrected

1. **Fourier** softened his attack on Jews. It left out that he calls for repression and forced labour.
2. **Mercier** said each person chooses a trade. Women are shut out of trades and expected to work at home.
3. **Winstanley** said lost freedom can be won back. A third breach of any law can cost it for ever.
4. **Bellamy** said everyone serves from 21 to 45. Most women serve five to fifteen years.
5. **Harrington** said citizens vote. Voting on civil matters starts at thirty.
6. **Plato** listed treatment as a gain for the chronically ill, who are refused it.
7. **Fourier** gave 16,000 to 17,000 people as a community's fullest size, against 1,500 to 1,600 in the plan itself. We had passed on what looks like a tenfold misprint in the old translation.
8. **Bacon** named the wrong person losing an inheritance. It is the children of an unapproved marriage, not the person who married.
9. **More** left out that the conquered pay for wars, and that bounties are offered for killing enemy leaders.
10. **Wells** said people without money get help only by giving up freedom. It left out loans and found work.

## What only a person who knows the books can settle

- **Hossain:** when is *Sultana's Dream* mocking the claims its characters make, and when does it mean them?
- **Fourier:** what does the French original give for the 16,000 to 17,000 figure? One page of the scan, 184, is also missing.
- **Andreae:** who is the "Caesar" in Christianopolis, and what power is left to him?
- **Harrington:** when are the speeches of the Lord Archon the author's own view, and when are they the character's?
- **Marx and Engels:** how far do the lines on personal appropriation let people keep more than they need to live?
- **Plato, More, Mercier, Andreae and Fourier:** which findings come from the translator? All were read in old English versions.
- **The debatable entries in `findings.json`.** They are choices about emphasis and reading. This process can list them but not decide them.

## Not covered

- **The scales.** They were left alone while the framework is rethought. Some reasons written beside them now lag behind the corrected entries: Bacon on leaving ("shipwrecked strangers"), Bellamy on choice (work from 21 to 45), Mercier on choice and on what is remade (trades open to all), Winstanley on standing ("in one case for life") and Fourier on standing (the milder wording about Jews).
- **The prototypes**, which still use the old rules.
- **Nozick and Summer Camp Forever.**
- **Links between rules.**

## What to do next

Stop auditing with this model. The last rounds found only minor errors in the eleven, and mostly ones already on the debatable list. A different reader, best of all a person who knows the book, would tell us more, and the debatable list is where they should start.
