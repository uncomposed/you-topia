# How the islands are audited, and how fast findings drop off

Written and committed on 2026-12-25 before the first round. Later changes are listed at the end with their reasons.

## The question

If fresh auditors keep reading the same islands against the same books, and clear errors are fixed between rounds, how quickly does the number of new errors fall?

## What is audited

Twenty-one islands. The ten added last had never been rechecked ("the ten"). The other eleven had one earlier book check ("the eleven"). Nozick is left out because the book's text is not available, and Summer Camp Forever because it is Cole's own.

A script lists every statement an island makes: summary, caption, big ideas, assumptions, trouble cases, rules and their short answers, roles with their gains and costs, notes on what the book leaves out, and open questions. The places on the scales are left out, because the framework behind them is being rethought. So are the links between rules, which repeat other text, and remarks about our own process.

## What counts as an error

A finding is a **clear error** if someone who has the passage in front of them would have to agree that the statement is wrong or would mislead a visitor. Five kinds:

1. **Contradicted.** A number, person, direction or fact differs from the text.
2. **Overstated.** An exception, hope, single case, or somebody's opinion is given as a general rule, or the reverse.
3. **False silence.** We say the book doesn't say, and it does.
4. **Invented.** The statement has a detail that is nowhere in the text.
5. **Missing condition.** The statement leaves out a limit, exception or excluded group, and the answer changes for the people it leaves out.

A wrong chapter or place name is a **citation error**. It is fixed and counted separately.

A finding is **debatable** if it turns on interpretation, emphasis, or a detail that would be nice to have. These are listed and not applied.

A clear error is **major** if a visitor would come away with a wrong idea of how the society works or treats someone. Otherwise it is **minor**.

One fault repeated in several statements counts once.

## Each round

1. **Copies.** Auditors get a numbered list of statements and the full source text, never the repo. Each copy has two planted errors, new ones every round. They exist only in the copies, in an order shuffled by a fixed seed.
2. **Auditors.** Two independent auditors for each of the ten, one for each of the eleven. Each is a new session that is told to read the whole text and to look for passages that contradict each statement. None is told about earlier findings, fixes, planted errors or the other auditor. Afterwards the session logs are searched for any use of the repo, earlier reports or project notes.
3. **Confirming.** A separate session gets the findings for an island in mixed order, without knowing who found them, and rules on each one against the passage. One made-up finding is mixed in for each island, to see whether the confirmer approves anything put in front of it.
4. **Fixing.** Clear errors and citation errors are corrected in the repo. The next round's auditors read the corrected text cold.

Every auditor, confirmer and planter starts from the same reminder of a real mistake this model made about Marx, as Cole asked.

## When it stops

- **The ten:** after the first round whose new clear errors are at most one fifth of round 1's, or after round 4, whichever comes first.
- **The eleven:** two rounds.

## What is measured

- **New clear errors per round**, planted ones excluded, for the ten and the eleven separately, and major ones alone.
- **Half-life**: the number of rounds for the count to halve, from a constant-rate decay fitted to the ten's rounds, with a range from resampling islands. If the range includes "not falling", no half-life is claimed.
- **Miss rate**: the share of planted errors an auditor missed, and the share both missed.
- **Overlap**: how many confirmed errors both auditors found, and the total that implies (Chapman's estimate). Both auditors are the same model and overlook the same things, so this estimate is a lower bound.
- **False findings**: the share of findings the confirmer rejects.
- **Errors introduced by fixes**: later confirmed errors that an earlier fix created.

## What the numbers can't show

The auditors, the confirmers, the planters and the author are the same AI model. A mistake they all make is never found, however many rounds are run, and planted errors are invented by that model too, so they may be easier to catch than real ones. A falling count means this method is running out of errors it can see. It doesn't mean the islands are right. The books are read in English, mostly in one edition, and some are uncorrected scans.

## Changes and departures

Added after the rounds, on 2026-12-25.

- **The blindness check was weaker than promised.** Session logs could not be searched, because they are not kept where the audit ran. From the round 1 confirming step on, a file watch covered the repo, the answer keys and the project notes. It showed no auditor opening them in rounds 2 and 3. Round 1's auditors were not watched, so for them there is only their instructions and their own reports.
- **Two leaks are known.** In round 1, one Christianopolis auditor saw the first lines of the other's script, about a planted error it had already written up. In round 2, the Owen confirmer saw a few lines of raw findings. Auditors shared a scratch folder in round 1 and had their own after that. Some confirmers' scratch folders from earlier rounds were still on the machine in round 3; nothing suggests they were read, but nobody was watching those.
- **Planted errors were reselected once,** before any auditor ran, because the first draw followed the order of the list.
- **One fault in both a planted and a real statement counts as a real error too.** This happened three times.
- **An extra step was added:** a fresh check of the last corrections, since no later round reads them.
- **Two planted errors were ruled debatable** by the confirmers (More and Marx). They count as caught, because the auditors raised them.

## Extension: one more round, decided after seeing the results

Written on 2026-12-25 after the rounds above, and before this one started. The stopping rules had been met, so this round is an addition and not part of the original plan. The project's coordinator asked for it, because Harrington had not settled and the eleven had too few rounds for a half-life.

- **Harrington** gets a fourth round with two auditors. The other nine do not, so the ten's half-life stays the one from rounds 1 to 3. Harrington's counts are reported on their own.
- **The eleven** get a third round with one auditor each. Their half-life is fitted again to all three rounds, whatever comes out, with a range from resampling islands.
- Briefs, definitions, confirming and fixing stay the same. Each island of the eleven gets one planted error instead of two, because only one unused one was left. Harrington gets two.
- Since the rounds were extended after seeing the counts, the new half-life is less trustworthy than one planned from the start.

Afterwards: Plato got no planted error, because its spare one no longer matched the corrected text, and the eleven had no made-up findings left. Scratch folders from earlier rounds were cleared first, and the file watch ran throughout and showed no auditor or confirmer opening the repo, the answer keys or the project notes.
