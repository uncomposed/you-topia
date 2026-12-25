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
16. **Differences first** (2026-12-25). After trying it on a phone, the owner asked for each utopia's key difference, its assumptions, its relationship to technology, and its place on several axes, with the most like and most unlike.

## Choices made while building

The owner has not ruled on these. They can be changed.

1. **Shared questions.** Fifteen questions are asked the same way of every utopia (`schema/shared-questions.json`), because rules worded freely cannot be compared or drawn. No option is forced: an answer can be in words.
2. **No overall match.** The site shows who agrees with each answer and gives no "closest book". Three rounds of review found every single score misleading, because most rules cannot be matched.
3. **Only what was read in the book is counted** when comparing. Readings and guesses are labelled and shown for the visitor to judge.
4. **Leftovers.** After a change to a collected utopia, the site lists the lines that rest on the old rule. They come from a list an AI made by reading every line (`site/links.json`), because matching words gave too many false alarms and missed real ones. For a utopia a visitor wrote, there is no such list, so it still matches words. After any change the site asks whether the description is still right.
5. **A link holds the whole utopia.** Nothing is stored on a server. Links are long, and a sent link keeps showing the version it was made from.
6. **3D rules.** A rule is shown by shape and layout, as in the flat drawings. Colours, trees and building style only give each island its own look. The world runs in the browser with three.js, makes its own sound, and downloads no models. A device that cannot run it, or a visitor who turns it off, gets the flat version.
7. **The nine axes are ours.** Who makes the rules, how much government, property, daily life, class and rank, women and men, leaving, technology and how much changes were chosen by the AI, and so was each place on them (`site/ideas.json`). They are kept out of the utopia format, because they are readings and not part of the source.
   - "Most like" is the smallest average gap, with every axis counting the same. Only axes the source settles for both count, so silence is never likeness. Two utopias are compared only if they share at least five, and a nearest match with an average gap above 0.75 of a step is labelled "Nearest, but not close". Summer Camp Forever settles three axes, so it has no match.
   - A null place with `chosen` is a real answer: the matter is left to each community or nation. It is shown as that, and not as "does not say".
   - Summer Camp Forever holds its author's own statements from 2026-12-25 beside the paper. They have their own source, `scf-author`, and the site shows that they are not in the paper.
   - The technology axis asks one thing: would the plan fail without it? Needing modern industry as a whole (Marx and Engels, Kropotkin) and being built around its own equipment (Summer Camp Forever) are the same place on the axis, and two different answers to "What part does technology play?".
   - On 2026-12-25 the owner found a mistake in the technology axis at a glance. An audit by another AI thread then found 20 faults in the first seven axes and the texts beside them. "Who decides" became two axes, "standing" became two, and "The only one like this" was removed because it was false for Herland and only reflected one allowed answer each. The audit searched for passages and did not reread the books, so the site still says these readings are not checked.
8. **The server only reads.** It can hand out the interview, check a draft and make a link. It cannot submit one.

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
