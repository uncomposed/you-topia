# Handoff

Written 2026-12-24 for whoever picks this up next, human or agent. Read `docs/decisions.md` alongside it.

## State

- **Phase:** clarifying and specifying. The owner has asked for no prototyping beyond very quick throwaway tests until more is nailed down.
- **Built:** schema 0.1.0, twelve slots, a validator, a CI workflow, three seeds.
- **Not built:** site, renderer, lenses, survey, MCP server.
- **GitHub:** at the time of writing this folder had not been pushed anywhere. The intended home is a public repo `uncomposed/you-topia`. The owner creates it; do not create public repos or publish anything without their go-ahead.
- **License:** deliberately undecided. Do not add one.
- **`CLAUDE.md`:** there is none. Claude Code reads `AGENTS.md` when no `CLAUDE.md` exists. If a tool needs one, add a `CLAUDE.md` containing the single line `@AGENTS.md`.

## What has and has not been checked

| Thing | Status |
|---|---|
| Three seeds against the validator | Pass |
| Validator against seven deliberately broken documents | Rejected all seven |
| CI workflow | Never run; it only runs on GitHub |
| `more-utopia` facts | Checked against the Gutenberg text, Book II. Nature slot unreviewed. Whether every citizen learns a trade was not re-checked |
| `nozick-framework` facts | Secondary source only (Stanford Encyclopedia). The book was not read. All decisions are `medium` |
| `summer-camp-forever` facts | Checked against the full white paper, which is in a private repo |
| `visible_as` values and parameter `domain` ranges | Proposals by the drafter, not from any source |
| Whether you-topia.dev is available | Not checked |

## How the owner wants work done

- Lead with weaknesses and risks. No praise.
- Before any experiment or search, write down the null hypothesis and what result would change the decision. Skip work whose outcome is already predictable.
- Verify facts against real sources and say what was and was not verified. Report failures as plainly as successes.
- Respect scope: an approved step does not authorise the next one.
- Finish a request in one pass where possible.

## Next steps, in order

1. **Paper test of the look-alike problem.** One small village described under four ownership types (individual, state, corporate, commons) and two themes. Null hypothesis: at thumbnail size the four cannot be told apart. If that holds, the structural cues in `docs/decisions.md` item 7 need rethinking before any renderer is built.
2. **Settle lens depth** (open question 1). Then write one lens as a spec, not code. A Rawls-style "how does the worst-off role fare" lens is the simplest candidate, since every seed already lists roles with gains and costs.
3. **Decide whether modules enter the schema** (open question 2). Test by trying to express "land value tax" and "worker co-op" as reusable pieces across two seeds.
4. **Decide how frameworks fit** (open question 3), using `nozick-framework` as the test case.
5. **Add seeds that stress different slots.** Candidates below. One agent per seed works well, because seeds are independent.
6. **Only then:** survey generation from parameters, the static site, the MCP server.

## Seed candidates

Each needs a primary-text read before it is written. For in-copyright fiction, represent the ideas and never the text.

- Whole utopias: Plato's *Republic*; al-Farabi's *Virtuous City*; Bacon's *New Atlantis*; Campanella's *City of the Sun*; Kang Youwei's *Datong Shu*; Fourier; Owen; Bellamy's *Looking Backward*; Morris's *News from Nowhere*; Howard's Garden City; Henry George; Gilman's *Herland*; Gandhi's village republics; Kropotkin; Bookchin; Skinner's *Walden Two*; Callenbach's *Ecotopia*; Bostrom's *Deep Utopia*.
- Better as lenses: Rawls; utilitarianism; Nozick's voluntariness test; Sen and Nussbaum's capabilities; Popper and James Scott as sceptics of planned societies.
- Better as modules: basic income; participatory budgeting; worker co-ops; Ostrom-style commons; participatory economics. Erik Olin Wright's "real utopias" work is the map for these.
- Evidence for lens rules: kibbutzim, Shakers, Oneida, Twin Oaks, Auroville.

## Planned MCP server

Not built. The repo stays the source of truth; the server is a thin layer whose write path opens pull requests from a bot account, so review is the moderation step. It needs a live HTTPS host (the owner's VPS). GitHub Pages can serve the static site but cannot run the server.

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
