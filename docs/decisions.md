# Decisions and open questions

Last updated 2026-12-24.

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

## Open

1. **How deep lenses go.** Rule checks that give a verdict per role, or running simulations. The current leaning is rule checks first.
2. **Modules.** Reusable mechanisms for a slot, such as a market or a land tax, are not in the schema yet. Decisions are free text plus optional parameters.
3. **Frameworks.** Nozick's framework contains many communities. The schema assumes one society, and most of its slots come out as "whatever members agree to".
4. **Merging.** How conflicts between two utopias are detected and shown.
5. **Visual channels.** Which slots get a primary visual cue. Ownership is the first candidate.
6. **Which thinkers are lenses, not utopias.** Rawls, utilitarianism, Nozick's voluntariness test and the capabilities approach judge societies and may fit better as lenses.
7. **First version scope.** A proposed cut: schema, seeds, survey remix, validation, and the role walk as text.
8. **License.**
9. **Name.** Other products use similar names. Whether you-topia.dev is available has not been checked.

## What the first three seeds showed

- All three validate against schema 0.1.0.
- More's *Utopia* fills eleven of twelve slots from the text. It fits the schema well.
- Nozick's framework strains it. See open question 3.
- Summer Camp Forever is silent on public finance, governance and education. An infrastructure concept answers some slots in great detail and others not at all, which the `silent` status was added to handle.
