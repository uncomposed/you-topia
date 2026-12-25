# Handoff

Updated 2026-12-25 for whoever picks this up next, human or agent. Read `docs/decisions.md` alongside it.

## State

- **Phase:** first version built, not published. The owner lifted the "no prototyping" rule on 2026-12-25.
- **Built:** twenty-three seeds, fifteen shared questions, the site, an MCP server that only reads, tests, a workflow that checks every pull request, and one that can publish to GitHub Pages.
- **Not built:** lenses, modules, merging, recorded pitches, submitting through the server. Three prototypes sit on their own branches, out of the site: sending trouble to an island (`claude/project-thread-dlr6eb`), judging by the worst-off person (`claude/project-thread-mva21e`), and two residents arguing.
- **Not switched on:** GitHub Pages, and any host for the MCP server. Do not publish anywhere without the owner's go-ahead.
- **License:** the owner chose to wait. Do not add one. The public collection stays closed until there is one; then set `COLLECTION_OPEN` in `site/js/app.js`.

To publish the site: the owner sets *Settings > Pages > Source* to *GitHub Actions*, then runs the *publish* workflow by hand.

## What has and has not been checked

| Thing | How | Result |
|---|---|---|
| All twenty-three seeds against the validator | Script | Pass |
| Python and browser validators agree | Script, 49 documents, 26 of them broken on purpose or edge cases | Pass |
| Passage links | Script, against the online books | Every phrase is in the book |
| First eleven books against their entries | AI, one fresh reader per book, in English translation; George's Books I to V only searched | **Every entry had errors.** The clear ones are corrected |
| Twenty-one entries, read again by fresh AI auditors (not Nozick or Summer Camp Forever) | Three rounds for the ten newest, two for the older eleven, clear errors fixed between rounds. Method and numbers in `docs/audit/` | New clear errors fell 49, 21, 8 and 25, 10. Harrington has not settled. Same model throughout, so **shared mistakes are still there** |
| Any rule, by a scholar or any other person | Nobody | Not done |
| Main journeys on the site | Script in Chromium, 1366x768 and 390x844 | Pass |
| Can a stranger use it? | AI reviewers playing first-time visitors, three per round | See *Reviews* |
| Can a person use it? | Nobody | **Not done. This is the biggest gap** |
| 3D world: journeys | `tests/world.js`, Chromium without a graphics card, laptop and phone size | Pass |
| 3D world: smoothness | The owner tried it on an iPhone: "only a little stutter when scrolling". The scene now draws less while the page scrolls; that fix has not been tried on a phone. At phone size the open sea draws 264,234 triangles with twenty-three islands (428,798 with thirteen before), at most 359,822 while sailing (500,500 before), and 77,158 on an island, lowers its own detail when slow, and gives way to the flat version if very slow | **Not measured** |
| Big ideas and the eleven scales (`site/ideas.json`) | An AI placed them from passages found by targeted search, not a full reread. A script checks that each rests on a real rule or a named chapter. The same AI made and checked them, and no person who knows the books has looked. Arguable places are listed in `docs/scales.md`. Utopias that visitors build are not placed | Partly checked |
| 3D world: use by a stranger, or by AI reviewers | Nobody | Not done. All four review rounds saw the flat version |
| Real phones, Safari, Firefox, a real screen reader | Nobody | Not done |
| The "use your AI" route with a real ChatGPT or Gemini | Nobody; reviewers played the assistant | Not done |
| MCP server | Script, on the same computer | Pass. Over HTTP: not tested |
| `nozick-framework` | Secondary source only | The book was not read |
| `visible_as` values and the ranges of sliders | Proposals by the drafter | Not from any source |
| Whether you-topia.dev is available | Nobody | Not checked |

### Paper test of the drawings

Null hypothesis: at thumbnail size, islands with different land ownership cannot be told apart. Two AI readers each matched 24 of 24 at 150 pixels wide, one with the key and one without, so it was rejected for AI readers. No person has been tested, and some drawings changed afterwards.

### Reviews

Four rounds, each with three fresh AI reviewers playing first-time visitors. Findings in rounds 1 to 4 included 13, 16, 9 and 10 blockers. The site was rebuilt around them each time. **The fixes from round 4 were checked by script only, not by a new reviewer.** AI reviewers keep finding things, so the next review should be by people.

What round 4 led to: a recorded list of which lines rest on which rule; a question about the description after every change; people whose rule is gone are no longer dealt; readings are no longer counted as matches; hours per week; showing a friend what changed since the version they saved.

Known and not fixed:

- The book's own sentence is not shown on the page. Each citation has one link to the first passage, even when it names several places.
- Links are long (about 2,000 characters for a small utopia, 10,000 for a changed book), and some apps may cut them.
- "Who agrees with you" matches the listed answer, not the visitor's words. The visitor can open each row and check.
- A visitor cannot place a building on the island. Rules with no drawing are listed beside it.
- No question about schools or transport. Visitors add their own rule for these.
- Some old words from the books (commonwealth, magistrate) are not explained.
- Joining a cut-off AI reply works in most forms, not all.
- For a utopia written by a visitor, the list of lines to recheck is found by word matching and will miss some.

## How the owner wants work done

- Lead with weaknesses and risks. No praise.
- Before any experiment or search, write down the null hypothesis and what result would change the decision. Skip work whose outcome is already predictable.
- Verify facts against real sources and say what was and was not verified. Report failures as plainly as successes.
- Respect scope: an approved step does not authorise the next one.
- Finish a request in one pass where possible.

## Waiting on the owner

- **Try the site cold**, then watch two or three people who have never seen it, with their own ideas.
- **License** (open question 8). Accept nothing from strangers before it is settled. After that the owner approves each entry.
- **The owner's own utopia**, through the site or an interview.
- **Publish**, then try the AI route with real assistants.
- **Three gaps in Summer Camp Forever** that only its author can fill: who repairs the "fully automated" factories, since the paper still counts maintenance labour; whether the guaranteed minimum includes rights, such as leaving, equal protection and never being cut off; and who enforces it.
- **Which prototype to build into the site**, if any.
- **Someone who knows the books** to read some entries. The "Not checked yet" notice stays until then.

## Can be done now

- **Audit Harrington again**, and perhaps More and Morris. See `docs/audit/results.md`.
- **Bring the reasons beside the scales up to date.** `docs/audit/results.md` lists the ones that lag behind corrected rules.
- **Work through the debatable points** in `docs/audit/findings.json`, one book per pull request.
- **Read what was only searched:** George's Books I to V, and Nozick's book if a copy can be had.
- **Check translations against originals**, as was done for part of Campanella. Mercier, Andreae and Fourier were read in old translations.
- **Refresh the prototypes** against the corrected rules: `scripts/check_lens.py` on the lens branch lists what changed.
- **Test on real phones**, Safari, Firefox and a screen reader, if a device is at hand.
- **Modules and frameworks** (open questions 2 and 3): write a proposal, but do not change the schema in the same pull request.

## Seed candidates

Each needs a primary-text read before it is written. For in-copyright fiction, represent the ideas and never the text.

- Whole utopias: al-Farabi's *Virtuous City*; Kang Youwei's *Datong Shu*; Howells's *A Traveler from Altruria*; Gandhi's village republics; Bookchin; Skinner's *Walden Two*; Callenbach's *Ecotopia*; Bostrom's *Deep Utopia*.
- Better as lenses: Rawls; utilitarianism; Nozick's voluntariness test; Sen and Nussbaum's capabilities; Popper and James Scott as sceptics of planned societies.
- Better as modules: basic income; participatory budgeting; worker co-ops; Ostrom-style commons; participatory economics. Erik Olin Wright's "real utopias" work is the map for these.
- Evidence for lens rules: kibbutzim, Shakers, Oneida, Twin Oaks, Auroville.

## MCP server

The reading half is built: see `mcp/README.md`. The rest of this section is the plan. The repo stays the source of truth; the server is a thin layer whose write path opens pull requests from a bot account, so review is the moderation step. It needs a live HTTPS host (the owner's VPS). GitHub Pages can serve the static site but cannot run the server.

| Group | Tools |
|---|---|
| Read | `list_utopias`, `get_utopia`, `get_schema`, `list_modules`, `list_lenses`, `get_survey` |
| Draft | `create_utopia`, `fork_utopia`, `set_parameter`, `set_module`, `add_requirement`, `set_theme` |
| Check | `validate`, `find_tensions`, `run_lens`, `role_report` |
| Publish | `submit` |
| Contributor | `propose_module`, `propose_lens` |

It should also ship an interview prompt equivalent to the steps in `AGENTS.md`.

## Prior art

Found on 2026-12-24. None combines values-in, explorable-world-out and fork-and-merge.

- Prompt-to-world builders: [Wishcraft](https://wishcraft.world/) (closest; heavy on mobile Safari by its own account), [Tiny World Builder](https://www.producthunt.com/products/tiny-world-builder), [Project Genie](https://techcrunch.com/2026/01/29/i-built-marshmallow-castles-in-googles-new-ai-world-generator-project-genie).
- Values-to-society games: [NationStates](https://www.nationstates.net/) (questionnaire and recurring issues, text only, running since 2002), [Half-Earth Socialism](https://github.com/frnsys/half_earth).
- Utopia collections: [FLI Worldbuilding Contest](https://futureoflife.org/project/worldbuilding-competition/), [FutureVisions](https://futurevisions.bham.ac.uk/), [Wikitopia](https://theopenutopia.org/write/).
