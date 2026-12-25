# The scales, and how to place a utopia on them

The scales, their steps and every place on them are in `site/ideas.json`. They are our readings, not part of the utopia format. An AI wrote them, and nobody who knows the books has checked them.

## Rules for placing one

1. **Read the passage first.** Find the text that settles the question, then pick the step whose words fit it. Do not start from what the book is famous for.
2. **Then look for the passage that proves you wrong.** Search the book for the opposite of what you wrote. Most of the errors found so far came from skipping this.
3. **Place the finished society, not the first step.** If the source describes a transition, put it in the reason and score the goal. If the goal is too thinly described to place, use `null`.
4. **Silence is `null`, never a low place.** Say what the book does mention nearby. Never infer a place from the author's reputation or other books.
5. **"Left to others" is `null` with `chosen`.** Use it when the source hands the matter to each community or nation. It needs a rule in `rests`.
6. **Count everyone who lives there:** women, slaves, captives, servants, foreigners and people judged unfit. The worst-placed group sets the place on *Ranks*.
7. **Say the awkward part in the reason.** If half the book pulls the other way, the reader should see it there.
8. **`rests` holds rule ids from the utopia, or `{"where": "Chapter IX"}`** for a passage that no rule covers yet. Prefer rules. A rule marked `low` in `utopia.json` is not enough on its own.
9. **Write for a curious sixteen-year-old:** one to three short sentences, no unexplained terms, no more than a few words quoted.

If two steps both seem to fit, choose the one the text supports most directly and name the doubt in the reason. If no step fits, leave `null`, say why, and open an issue. Do not reword a step to fit one book, because every other place depends on it.

## The eleven scales

The steps run from 0 to 4 and are listed in `axes[].steps`. These notes settle the cases the steps leave open.

| Id | Asks | Watch for |
|---|---|---|
| `laws` | Who makes the laws? | Only lawmaking. Rousseau's citizens vote on every law, yet may elect a few people to govern. Laws handed down by a founder and never changed are 0. A council that only listens is 1. |
| `charge` | Who holds power day to day, and who can remove them? | Not who makes the laws. An office for life, or a vote some adults lack, is 2 at most when the text says so. If the text is silent on women voting, say that in the reason. |
| `reach` | How much of life does the government run? | "Private life" means beliefs, partners, children or speech. Work and goods, or private life, is 3. Both is 4. Do not count what custom does without officials. |
| `own` | What is shared? | If only one class shares, that is 1. |
| `choice` | How much of your own life do you choose? | Judge an ordinary person, not a ruler. |
| `standing` | Is anyone below the others? | 0 if anyone is owned, sold or enslaved, even if the book denies having slaves. 4 needs the text itself to include women. Silence about women is 3 at most. |
| `sexes` | Are women and men treated alike? | Works in either direction: a country where men are shut away is also 0. If only one sex lives there, `null`. Set roles for each sex are 2, even with equal pay. |
| `travel` | May people move about inside it? | Being able to move is not being allowed to leave. |
| `leave` | May a person quit for good? | A travel permit, exile, trade, or a visitor going home does not settle this. Nor does a remark about leaving some other place. |
| `tech` | Would the finished plan work without machines? | Dependence, not enthusiasm. Dislike of machines goes in the reason. A marvel that the plan does not rest on is 1. Ask what its hours, output or transport would be with hand tools. |
| `remade` | How many of five parts of life are new? | List them in `parts`: `place`, `own`, `work`, `rule`, `family`. The place is the number of parts minus one. Compare with the author's own country and time, and count a part only if a rule or passage changes it for at least one whole class. |

## Before you finish

- Look at who shares each step with the new one (the page lists them). If the words of the step are not true of all of them, someone is misplaced.
- Run `python tests/test_all.py`. It checks the shape and that each `rests` id is real. It cannot check that a reading is right.

## Why there is no "most like"

The site used to name the utopia most like and most unlike each one. It put Rousseau beside Nozick. It was taken down on 2026-12-25, and the scales above were made afterwards.

We then tested whether it could come back. The null hypothesis was that a nearest match on the new scales is not robust. The bar was set before running it: at least six shared scales, no tie, and the same match when any one scale is dropped or any one of the island's own places moves one step. If fewer than half passed, the label stayed out.

- **Five of the first thirteen passed:** Plato (Campanella), Marx and Engels (Kropotkin), George (Howard), Howard (George), Morris (Kropotkin). For two there was too little to compare.
- **One of those five fails against the books.** Marx and Engels come out closest of all to Kropotkin, but only because the *Manifesto* does not settle the three scales about government. Its first stage puts production "in the hands of the State" (Section II). Kropotkin wants "Communism without government" (Chapter III). The match hides the thing they are best known for disagreeing about.

- **With all twenty-three it does worse: four hold.** Marx and Engels (Kropotkin), George (Howard), Howard (George), Morris (Kropotkin). Plato's match moved from Campanella to Cavendish once more islands were added.

So it stays out. `python scripts/likeness.py` repeats the test. Run it again if the scales or the collection change, and even if it passes, read the books before showing anything.

The same goes for "the only one". Each big idea allows one answer per utopia, so being alone under an answer says more about our list than about the book.

## Places a scholar could argue with

- **Plato, *Ranks* at 1.** Book IV mentions slaves in passing, so 0 is arguable.
- **Plato, *Machines* at 0.** Its city does depend on skilled hand trades. The scale asks only about machines.
- **More and Plato generally.** Readers have long disagreed about how literally either was meant.
- **Rousseau, *Being in charge* at 3.** He allows several forms of government, and the assembly can change any of them.
- **Marx and Engels, *Daily life* at 3.** The goal is one sentence long. `null` is arguable.
- **Bellamy, *Machines* at 3.** He credits organisation more than invention.
- **Howard, *Machines* at 3.** One town could stand at 2. The finished cluster of towns relies on its railways.
- **Howard, *Moving around* at 3.** Read from the plan for the railways. No rule says it.
- **Morris, *Leaving* at 4.** Inferred from there being no authority to stop anyone and from people having settled abroad. No rule says it.
- **Nozick, all places.** Taken from a secondary source. His book has not been read.

From the ten added on 2026-12-25:

- **Winstanley, *Ranks* at 0.** Lawbreakers can be made servants, in one case for life. The book never calls them slaves.
- **Winstanley and Harrington, *Women and men* at 0.** Their orders speak only of men. Neither book argues for shutting women out.
- **Andreae, *Women and men* at 0.** Girls go to school and women teach, but women have no voice in church or council.
- **Cavendish, *Women and men* at 0.** An Empress holds all the power. Other women are kept out of government and public worship.
- **Hossain, *Daily life* at 1 and *Moving around* at 0.** Both follow the men, who are kept indoors. The women would stand much higher.
- **Bacon, *Making the laws* at 0 and *Machines* at 3.** The laws came from a founder king, and the unfinished book never says how they are made now. The machines rest on what the college is for.
- **Mercier, *Making the laws* and *Being in charge* at 2.** The book does not say how the members of the estates are chosen.
- **Owen, *How far the rules reach* at 3.** 4 is arguable, since the village also raises the children.
- **Fourier, *How far the rules reach* at 3.** Custom and rivalry do most of what officials do elsewhere.
- **Wells, *Machines* at 4.** 3 is arguable.
