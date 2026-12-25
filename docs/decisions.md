# Decisions and open questions

Last updated 2026-12-25.

## Decided

1. **A utopia is structured data.** The explorable world is a rendering of it. Forking and merging operate on the data.
2. **Twelve slots**, listed in `schema/slots.json`. A utopia may be silent on a slot.
3. **Three cross-cutting constraints:** the technology allowed, assumptions about people, and stress events.
4. **Two ways to remix.** A survey moves parameters within the ranges a utopia's author allows. Deeper changes, such as replacing how a slot works, are done with an AI agent.
5. **Roles.** A visitor can be placed in a position inside a utopia and asked whether they would stay. Every utopia names at least three roles, including a hard one.
6. **Lenses.** A lens is a set of rules for judging a utopia, based on one school of thought. Different schools have different lenses. Any utopia can be run under any lens. Lenses live in a public repo and are written by contributors, not by ordinary players.
7. **Views and themes.** Ownership and similar facts show through fixed structural cues such as boundaries and how much buildings vary. Colour and architectural style are set by a theme. A visitor can apply their own theme to anyone's utopia.
8. **Creator pitch.** A utopia can carry a recording of about sixty seconds. The creator's own voice is preferred; a synthesised voice is allowed. Recordings are transcribed for moderation.
9. **Utopias change.** Public critique is expected, and a utopia keeps its revision history.
10. **Hosting.** The repo is the source of truth. A static site can be served from GitHub Pages. An MCP server needs a live host and would run on a VPS. Submissions through the server become pull requests.
11. **Building comes before the owner's own utopia.** On 2026-12-25 the owner asked for the whole plan to be built, including the site, and for well-known utopias from philosophers and politicians to be added.
12. **With or without an AI.** A stranger must be able to explore and build with their own AI, and ideally without one.
13. **No license yet** (2026-12-25). The owner chose to wait, knowing the public collection stays closed until there is one.
14. **Moderation** (2026-12-25). Once the collection opens, the owner approves each utopia, through its pull request.
15. **An immersive 3D experience** (2026-12-25). The owner asked for the site to be "closer to a AAA interactive web experience". The flat drawings stay as the fallback.
16. **Differences first** (2026-12-25). After trying it on a phone, the owner asked for each utopia's key difference, its assumptions, its relationship to technology, and its place on several axes, with the most like and most unlike. "Most like" and "most unlike" were later taken out with the owner's agreement (see choice 7 below).

## Choices made while building

The owner has not ruled on these. They can be changed.

1. **Shared questions.** Fifteen questions are asked the same way of every utopia (`schema/shared-questions.json`), because rules worded freely cannot be compared or drawn. No option is forced: an answer can be in words.
2. **No overall match.** The site shows who agrees with each answer and gives no "closest book". Three rounds of review found every single score misleading, because most rules cannot be matched.
3. **Only what was read in the book is counted** when comparing. Readings and guesses are labelled and shown for the visitor to judge.
4. **Leftovers.** After a change to a collected utopia, the site lists the lines that rest on the old rule. They come from a list an AI made by reading every line (`site/links.json`), because matching words gave too many false alarms and missed real ones. For a utopia a visitor wrote, there is no such list, so it still matches words. After any change the site asks whether the description is still right.
5. **A link holds the whole utopia.** Nothing is stored on a server. Links are long, and a sent link keeps showing the version it was made from.
6. **3D rules.** A rule is shown by shape and layout, as in the flat drawings. Colours, trees and building style only give each island its own look. The world runs in the browser with three.js, makes its own sound, and downloads no models. A device that cannot run it, or a visitor who turns it off, gets the flat version.
7. **The eleven scales are ours**, and so is every place on them (`site/ideas.json`). They are kept out of the utopia format, because they are readings and not part of the source. Each scale has five written steps, so a place is a claim that can be checked. `docs/scales.md` says how to place a utopia and lists the places a scholar could argue with.
   - "Who decides" is three scales: who makes the laws, who is in charge day to day, and how far the rules reach. Moving around and leaving for good are separate too.
   - The finished society is placed, and any transition is described in the reason. That leaves Marx and Engels unplaced on the three "who decides" scales, because the *Manifesto* barely describes the goal.
   - *Ranks* counts everyone, so slaves, women and people judged unfit set the place. Women and men also have their own scale. One fact can lower both; nothing adds the scales up.
   - "How much is remade" is a count of five parts of life, not a judgement.
   - The machines scale asks one thing: would the plan fail without them? Needing modern industry as a whole and being built around its own equipment are the same place on the scale, and two answers to "What part does technology play?".
   - A null place with `chosen` is a real answer: the matter is left to each community or nation. Silence is shown as silence, and two silences are never shown as the same.
   - "Most like", "most unlike", "the only one", "at the far end" and "none of the others" are gone. Four of twenty-three nearest matches held up under a bar set beforehand, and one of those hides the best-known disagreement between the two.
   - Grouping the islands by a big idea puts each in one group, though many would fit more than one. The page says so.
   - The owner found the first mistake here at a glance, and an audit then found twenty more. The readings were made and checked by the same AI, so the site still says they are not checked.
8. **The server only reads.** It can hand out the interview, check a draft and make a link. It cannot submit one.
9. **Summer Camp Forever holds its author's own statements** from 2026-12-25 beside the paper. They have their own source, `scf-author`, and the site shows they are not in the paper. The rule that every community can get its essentials from two suppliers with different owners was suggested and worded by an AI and agreed to by the author; the entry says so.
10. **Which ten islands were added.** Bacon, Andreae, Winstanley, Harrington, Cavendish, Mercier, Owen, Fourier, Wells and Hossain, because the full texts could be read free online. Three of them answer a big idea in a way no listed answer covered, so three answers were added: "how work is organised" (Fourier), "what people know" and "finding it out is the point" (both Bacon). The last has its own building, an observatory.
11. **Shared questions in the ten new islands.** Where two answers were possible, these were picked:
   - Bacon: who makes the rules is left out, because the unfinished book has a king but never says how laws are made now.
   - Cavendish: community size is "a whole nation or more", and the hardest-off role is a townsperson of a nation the Empress attacks.
   - Winstanley: the rules come from elected representatives, although drafts go to the people and a month's silence counts as consent.
   - Mercier: who makes the rules is answered in words, because an assembly, a senate and a king share it. The title year is the author's 2440, not the translator's 2500.
   - Andreae: who owns the land is answered in words, because the book never says.
   - Harrington: community size is "a whole nation or more", and the duty to work is left out.
   - Owen: village rules come from the Lanark report. *A New View of Society* supplies the ideas behind them and is labelled where used.
   - Fourier: the land belongs to a company, since members hold shares that can be sold.
   - Wells: the rules come from trained experts, though the samurai volunteer and qualify by examination.
   - Hossain: people are "born for different work". This is the weakest reading of the ten, because the story may be mocking that idea.
12. **What the books say about peoples is attributed to the book.** Fourier's attack on Jews, George's phrase "the inferior races", and Wells on peoples called inferior are reported as theirs, never in the site's voice.
13. **Corrections from the book checks.** An AI compared each of the first eleven books with its entry, and every one had errors. Only corrections the text settles were applied. Points where the text can be read two ways were left alone, including dropping Bellamy's low-confidence answer that rules come from elected representatives, and calling Howard's landowner the town instead of a trust.
14. **Campanella follows the Italian where the English is cut.** The free English edition drops rules about women found barren and men who have sex with men. They were added from the Italian, and the entry says so.
15. **People who live elsewhere are described but not dealt as a random life.** A hired soldier abroad, a colonised neighbour, a visitor.
16. **Islands seen from a distance are drawn with simpler shapes**, and at full detail once you fly down. This is what keeps twenty-three islands light on a phone.
17. **The clock does not guess.** On an island whose source gives no working hours it says so, where it used to say "People are at work".
18. **Three prototypes stay on their own branches**, out of the site: sending trouble to an island, judging each by its worst-off person, and two residents arguing. They need refreshing whenever a rule they rest on changes.

## Open

1. **How deep lenses go.** Rule checks that give a verdict per role, or running simulations. The current leaning is rule checks first.
2. **Modules.** Reusable mechanisms for a slot, such as a market or a land tax, are not in the schema yet. Decisions are free text plus optional parameters.
3. **Frameworks.** Nozick's framework contains many communities. The schema assumes one society, and most of its slots come out as "whatever members agree to".
4. **Merging.** How conflicts between two utopias are detected and shown.
5. **Visual channels.** Nine areas have fixed drawings now, with ownership shown by boundaries. A rule with no fitting drawing gets a signpost. Whether people read the drawings as meant has only been tested with AI readers.
6. **Which thinkers are lenses, not utopias.** Rawls, utilitarianism, Nozick's voluntariness test and the capabilities approach judge societies and may fit better as lenses.
7. **Moderation rule.** The owner approves each entry. What gets refused has not been written down.
8. **License.** Until one is chosen, nobody may reuse the contents, and the collection is closed (`COLLECTION_OPEN` in `site/js/app.js`).
9. **Name.** Other products use similar names. Whether you-topia.dev is available has not been checked.

## What the first three seeds showed

- All three validate against schema 0.1.0.
- More's *Utopia* fills eleven of twelve slots from the text. It fits the schema well.
- Nozick's framework strains it. See open question 3.
- Summer Camp Forever is silent on public finance, governance and education. An infrastructure concept answers some slots in great detail and others not at all, which the `silent` status was added to handle.
