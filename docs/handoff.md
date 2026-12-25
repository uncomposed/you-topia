# Handoff

Updated 2026-12-25 for whoever picks this up next, human or agent. Read `docs/decisions.md` alongside it.

## State

- **Phase:** first version built, not published. The owner lifted the "no prototyping" rule on 2026-12-25.
- **Built:** thirteen seeds, fifteen shared questions, the site, an MCP server that only reads, tests, a workflow that checks every pull request, and one that can publish to GitHub Pages.
- **Not built:** lenses, modules, merging, recorded pitches, submitting through the server.
- **Not switched on:** GitHub Pages, and any host for the MCP server. Do not publish anywhere without the owner's go-ahead.
- **License:** the owner chose to wait. Do not add one. The public collection stays closed until there is one; then set `COLLECTION_OPEN` in `site/js/app.js`.

To publish the site: the owner sets *Settings > Pages > Source* to *GitHub Actions*, then runs the *publish* workflow by hand.

## What has and has not been checked

| Thing | How | Result |
|---|---|---|
| All thirteen seeds against the validator | Script | Pass |
| Python and browser validators agree | Script, 39 documents, 26 of them broken on purpose or edge cases | Pass |
| Passage links | Script, against the online books | Every phrase is in the book |
| Rules in the ten newer seeds against the text | AI, with a quote for each of 300 rules | A quote was found for each. Reviewers later found two wrong or loose statements, in `more-utopia` and `rousseau-republic`, now corrected. Expect more |
| Any rule, by a scholar or any other person | Nobody | Not done |
| Main journeys on the site | Script in Chromium, 1366x768 and 390x844 | Pass |
| Can a stranger use it? | AI reviewers playing first-time visitors, three per round | See *Reviews* |
| Can a person use it? | Nobody | **Not done. This is the biggest gap** |
| 3D world: journeys | `tests/world.js`, Chromium without a graphics card, laptop and phone size | Pass |
| 3D world: smoothness | The owner tried it on an iPhone: "only a little stutter when scrolling". The scene now draws less while the page scrolls; that fix has not been tried on a phone. It draws about 430,000 triangles at phone size on the open sea and 77,000 on an island, lowers its own detail when slow, and gives way to the flat version if very slow | **Not measured** |
| Big ideas and axes (`site/ideas.json`) | An AI placed them from the entries and, for the wording on technology and the problem, from the book texts. A script checks that each rests on a real rule. No scholar has looked. Utopias that visitors build are not placed on the axes | Partly checked |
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

## Next steps, in order

1. **The owner tries the built site cold**, then two or three people who have never seen it, with their own ideas.
2. **License** (open question 8). Accept nothing from strangers before it is settled. After that the owner approves each entry.
3. **The owner's own utopia**, through the site or an interview.
4. **Publish**, then try the AI route with real assistants.
5. **Settle lens depth** (open question 1), then write one lens as a spec. "How does the worst-off person fare" is the simplest candidate, since every seed already lists people with gains and costs.
6. **Modules and frameworks** (open questions 2 and 3).

## Seed candidates

Each needs a primary-text read before it is written. For in-copyright fiction, represent the ideas and never the text.

- Whole utopias: al-Farabi's *Virtuous City*; Bacon's *New Atlantis*; Kang Youwei's *Datong Shu*; Fourier; Owen; Gandhi's village republics; Bookchin; Skinner's *Walden Two*; Callenbach's *Ecotopia*; Bostrom's *Deep Utopia*.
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
