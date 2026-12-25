# Twelve situations

A prototype, kept apart from the site. You settle twelve situations with a tap each, answer one question about your world, pick the answer you would defend hardest, and meet a book that settled it differently. Steps 1 and 2 of the quiz design only: no AI check, no publishing, no retakes.

`python3 build.py` makes `index.html`, one self-contained page. `node test.js` plays it in Chromium at three sizes.

| File | What it holds |
| --- | --- |
| `questions.json` | The 12 core questions. Fixed wording: do not reword them |
| `readings.json` | Each book's answers, passages and notes, and how much human work it assumes |
| `logic.js` | How two answers compare |
| `art.js` | One drawing per answer |
| `index.src.html` | The page |

## Rules it follows
- No book is named until all twelve are answered.
- No score and no closest match. When tested, a closest match held for only 7 of 20 books.
- A book that answers fewer than 7 of the 12 is too quiet to compare: the *Manifesto* (4) and the Summer Camp Forever paper (1). Nozick is left out because the book was not read.
- Yellow is the visitor and blue is the book, always with words beside them.
- Answers stay on the device. The visitor copies them out as text. An answer changed after meeting a book is marked in that text.

## Different worlds
Some rules only make sense if people's work is needed. So each book has a `world`: everyone's work is needed, not much of it is, machines do most, or machines could do all. Seven books don't say. None of these books was read as saying machines could do all of it.

If two places are more than one step apart, or only one says machines could do everything, a split on a question that rests on work is shown as "different worlds", not as a disagreement. If either side is unknown, the page says it can't tell. The page never guesses what an author would say about full automation.

Which questions rest on it, and why:
- **Enough, Coat, Refuse.** Kropotkin's five-hour day works "on condition ... that all men work". Winstanley gives free use of the storehouse "as every one works to advance the Common Stock".
- **Worse**, when servants, slaves or foreigners are in the answer. In More, "all the uneasy and sordid services" of the dining halls are done by slaves.
- **Harm**, for More only. Convicts are enslaved, not killed, because "their labour is a greater benefit to the public than their death could be".

This list is one AI's judgement.

## Where the readings come from
Blind readings of the books made for the framework research, except Ground, which comes from `utopias/`. Every passage was checked word for word against the online texts, except Owen's (read from page scans), one line in Andreae with a page header printed through it, and the Summer Camp Forever paper. The notes were rewritten in plain words. Compared with the raw readings:
- More, Harm: changed from "killed" to "locked up or made to work". The passage given was about foreign enemies.
- More and Bellamy, Change: changed to "doesn't say". The passages were not about changing the finished society.
- 17 readings were marked down to guesses because the passage is about something nearby.

## Not checked
No person who knows the books has checked any reading. No visitor has tried the quiz. It has not run on a real phone or in Safari. The drawings may push people towards an answer.
