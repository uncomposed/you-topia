# YOU-topia

A collection of people's ideas of utopia, written as structured data so they can be explored, compared, forked and merged.

People think different things are important, so their utopias emphasise different things. This repo is where those utopias live. A website that renders them as small explorable worlds, and an MCP server so any AI agent can help someone write one, are planned and not built yet.

**Status:** specification stage. There is a schema, a validator and three seed utopias. There is no site and no server.

## What is here

| Path | What it is |
|---|---|
| `schema/slots.json` | The twelve questions every utopia answers, or admits it does not answer |
| `schema/utopia.schema.json` | The format of a utopia document |
| `utopias/<id>/utopia.json` | One utopia per folder |
| `scripts/validate.py` | Checks every utopia against the schema and a few extra rules |
| `docs/decisions.md` | What has been decided about the project so far, and what is still open |
| `docs/handoff.md` | Current state, what is unverified, and next steps |
| `AGENTS.md` | Instructions for AI agents working in this repo |

## The three seeds

| Utopia | Source | How it was checked |
|---|---|---|
| `more-utopia` | Thomas More, *Utopia*, Book II (1516) | Against the Project Gutenberg text, section by section |
| `nozick-framework` | Robert Nozick, *Anarchy, State, and Utopia*, Part III (1974) | Through the Stanford Encyclopedia of Philosophy entry only; the book was not read |
| `summer-camp-forever` | An unpublished 2026 infrastructure concept by this repo's owner | Against the full paper |

Every decision in a seed carries a citation and a confidence level. A slot marked `silent` means the source was checked and says nothing. A slot marked `unreviewed` means nobody has checked yet.

## How a utopia is structured

- **Slots.** Twelve areas of life, such as property, work and governance. Each holds decisions.
- **Decisions.** A question and this utopia's answer. Some carry a parameter with a range, which is what a survey can adjust.
- **Roles.** Positions a visitor could be dealt, such as householder, slave or newcomer, with what each gains and what it costs them.
- **Constraints.** The technology allowed, the assumptions made about people, and how the society responds to stress.

## Adding your own utopia

The easiest way is to ask an AI agent that can use GitHub to do it with you. Point it at this repo and say you want to add a utopia. `AGENTS.md` tells it what to do, including how to interview you.

By hand: copy a folder in `utopias/`, rename it, edit `utopia.json`, run the validator, and open a pull request.

```
pip install -r requirements.txt
python scripts/validate.py
```

## License

No license has been chosen yet. Until one is, the contents are not licensed for reuse, and the terms for contributions are undecided.
