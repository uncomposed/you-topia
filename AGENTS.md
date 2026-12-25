# Instructions for AI agents

You are working in the YOU-topia repo. It holds utopias as structured JSON. Read `README.md` and `docs/decisions.md` before changing anything.

## Which job are you doing?

- **Adding or forking a utopia for someone:** follow the rest of this file.
- **Continuing to build the project itself** (schema, lenses, site, MCP server): read `docs/handoff.md` first. It says what is finished, what is unverified, and what to do next.

Either way, run `pip install -r requirements.txt` and `python scripts/validate.py` before and after you change anything under `utopias/` or `schema/`.

## The task you will usually get

A person wants to add their own utopia, or to fork an existing one. They may not know GitHub. Do the GitHub work for them and keep the conversation about their ideas.

### Adding a personal utopia

1. Read `schema/slots.json`. These are the twelve slots, or areas.
2. Interview your person one slot at a time. Ask the slot's questions from `schema/shared-questions.json` first, and offer their options. Ask follow-ups until you can write at least one decision, or until they say they have no view.
3. Ask the three cross-cutting questions:
   - What technology is available? (`era` with a year, `demonstrated` as of a year, or `unlimited`)
   - What are you assuming about people for this to work?
   - What happens when something goes wrong, such as a shortage, a disaster or people who refuse to cooperate?
4. Ask who has it hardest in their utopia. Write at least three roles, and include the hardest one.
5. Create `utopias/<id>/utopia.json` with `"kind": "personal"`. The `id` is lowercase words joined by hyphens and must equal the folder name.
6. Run `python scripts/validate.py` and fix every error.
7. Outside contributions are closed until the owner chooses a license, so only do this step for the owner: open a pull request. In the description, summarise the utopia in two or three sentences.

### Forking a utopia

Copy the folder, give it a new `id`, set `forked_from` to the original's `id`, and change only what your person wants changed. Say in the pull request which decisions differ.

## Rules

- **Their words, not yours.** In a personal utopia, write what the person decided. If you suggested an option and they picked it, that counts. Do not fill a slot with your own ideas to make it look complete.
- **Empty is allowed.** If they have no view on a slot, use `"status": "silent"` with a short `note`. Do not invent a stance.
- **Seeds need citations.** A `"kind": "seed"` utopia represents a published work. Every decision needs a `source` with a location, and `confidence` must be honest: `high` only if you checked the source text itself, `medium` for a secondary source, `low` for memory or inference. Use `unreviewed` for slots you did not check.
- **Shared questions.** To answer one, copy its `question` text exactly and give the `parameter` its exact `domain`. If no option fits, keep the question, leave `parameter` out and answer in words. Never force an option. If a source gives no clear answer, leave the question out and say why in `site/gaps.json`.
- **Passages.** For a seed whose text is online, add the opening words of each rule's passage to `passages.json`, then run `python scripts/check_passages.py` (it downloads the books).
- **New seeds** also need an entry in `site/ideas.json`: the key difference, the big ideas and a place on each scale, each with a reason and what it rests on. Read `docs/scales.md` first; it says how to place one. If the source does not settle a scale, use `null` and say so. Never write that a utopia is the only one to do something, or the one most like another. New seeds also need a line in `site/captions.json`. It must be true of the book as a whole, so do not build it from a low-confidence answer. Then list in `site/links.json`, for each rule, the other lines that would be wrong if it changed, with the words in them that would be. `tests/test_all.py` checks the ids and the words.
- **No copied text.** Describe a source in your own words. Do not paste passages from books, even public-domain ones, beyond a few words.
- **Parameters.** When an answer is a number or one of a few options, add a `parameter` with a `domain`. The domain is the range a survey may move it within. It is your person's choice, not the source's.
- **`visible_as` is a design suggestion.** It says what a visitor might see in a rendered world because of this decision. Leave it out if nothing comes to mind.
- **One folder per pull request.** Do not edit someone else's utopia. Fork it.
- **Schema changes need discussion.** If a utopia does not fit the slots or the schema, do not bend it to fit and do not change the schema in the same pull request. Open an issue describing what did not fit. That is useful information.

## Not built yet

Lenses, modules, merging two utopias, recorded pitches and submitting through the server. Do not start one unless the repo owner asks. `docs/decisions.md` lists what is decided and what is open, and `docs/handoff.md` lists the next steps.

## Changing the site or the server

- Run `python scripts/validate.py`, `python tests/test_all.py` and, after building, `node tests/flow.js` and `node tests/world.js` before and after.
- A drawn meaning must be the same in `site/js/island.js` (flat) and `site/js/world/isle.js` (3D). Change both. One exception: the building that shows how a utopia treats technology stands only in 3D; the flat version says it in words.
- `scripts/validate.py` and `site/js/validate.js` must agree. `tests/test_all.py` checks that they do.
- Never fill a gap for the visitor, never lose their words, and never show a guess as a fact.
