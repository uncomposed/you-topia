# Instructions for AI agents

You are working in the YOU-topia repo. It holds utopias as structured JSON. Read `README.md` and `docs/decisions.md` before changing anything.

## Which job are you doing?

- **Adding or forking a utopia for someone:** follow the rest of this file.
- **Continuing to build the project itself** (schema, lenses, site, MCP server): read `docs/handoff.md` first. It says what is finished, what is unverified, and what to do next.

Either way, run `pip install -r requirements.txt` and `python scripts/validate.py` before and after you change anything under `utopias/` or `schema/`.

## The task you will usually get

A person wants to add their own utopia, or to fork an existing one. They may not know GitHub. Do the GitHub work for them and keep the conversation about their ideas.

### Adding a personal utopia

1. Read `schema/slots.json`. These are the twelve slots.
2. Interview your person one slot at a time, using the slot's `question`. Ask follow-ups until you can write at least one decision, or until they say they have no view.
3. Ask the three cross-cutting questions:
   - What technology is available? (`era` with a year, `demonstrated` as of a year, or `unlimited`)
   - What are you assuming about people for this to work?
   - What happens when something goes wrong, such as a shortage, a disaster or people who refuse to cooperate?
4. Ask who has it hardest in their utopia. Write at least three roles, and include the hardest one.
5. Create `utopias/<id>/utopia.json` with `"kind": "personal"`. The `id` is lowercase words joined by hyphens and must equal the folder name.
6. Run `python scripts/validate.py` and fix every error.
7. Open a pull request. In the description, summarise the utopia in two or three sentences.

### Forking a utopia

Copy the folder, give it a new `id`, set `forked_from` to the original's `id`, and change only what your person wants changed. Say in the pull request which decisions differ.

## Rules

- **Their words, not yours.** In a personal utopia, write what the person decided. If you suggested an option and they picked it, that counts. Do not fill a slot with your own ideas to make it look complete.
- **Empty is allowed.** If they have no view on a slot, use `"status": "silent"` with a short `note`. Do not invent a stance.
- **Seeds need citations.** A `"kind": "seed"` utopia represents a published work. Every decision needs a `source` with a location, and `confidence` must be honest: `high` only if you checked the source text itself, `medium` for a secondary source, `low` for memory or inference. Use `unreviewed` for slots you did not check.
- **No copied text.** Describe a source in your own words. Do not paste passages from books, even public-domain ones, beyond a few words.
- **Parameters.** When an answer is a number or one of a few options, add a `parameter` with a `domain`. The domain is the range a survey may move it within. It is your person's choice, not the source's.
- **`visible_as` is a design suggestion.** It says what a visitor might see in a rendered world because of this decision. Leave it out if nothing comes to mind.
- **One folder per pull request.** Do not edit someone else's utopia. Fork it.
- **Schema changes need discussion.** If a utopia does not fit the slots or the schema, do not bend it to fit and do not change the schema in the same pull request. Open an issue describing what did not fit. That is useful information.

## Not built yet

There is no website and no MCP server. Do not write code for either unless the repo owner asks. `docs/decisions.md` lists what is decided and what is open, and `docs/handoff.md` lists the next steps.
