# You-topia

A collection of people's ideas of utopia, written as structured data so they can be explored, compared, forked and merged.

People think different things are important, so their utopias emphasise different things. This repo holds those utopias, a website that draws each one as an island, and a small server that lets a visitor's own AI agent help them write one.

**Status:** first version. The site is built from this repo and works on a laptop and a phone, but it is **not published**, and no person outside the project has tried it. What has and has not been checked is in `docs/handoff.md`.

## What a visitor can do

- Sail a living 3D sea of twenty-three utopias. Tap one to fly down to it, watch people go about a day as long as its rules make it, and tap a building to read the rule behind it.
- Find where in the book each rule comes from.
- Be given a random life in one of them, and say whether they would stay.
- Compare two of them question by question.
- Build their own, and watch the island change with every answer: fifteen questions with an answer to pick or their own words, no account and no AI needed.
- Start from an existing one and change it. The site shows what changed and lists lines that may still describe the old rule.
- Do the same by talking to their own AI (ChatGPT, Claude or another), and paste back what it writes.
- Send the result as a link that holds the whole utopia. Nothing is uploaded.
- Copy any utopia as plain text, for notes or to talk over with an AI.

## What is here

| Path | What it is |
|---|---|
| `utopias/<id>/utopia.json` | One utopia per folder |
| `utopias/<id>/passages.json` | The opening words of the passage behind each rule, used to link to that place in the book |
| `schema/slots.json` | The twelve areas every utopia covers, or admits it does not |
| `schema/shared-questions.json` | Fifteen questions asked the same way of every utopia. They drive the map, comparing and building |
| `schema/utopia.schema.json` | The format of a utopia document |
| `site/` | The website: plain HTML, CSS and JavaScript. One library, three.js, for the 3D world |
| `site/js/world/` | The 3D world: `kit.js` makes the shapes, `isle.js` turns a utopia into an island, `scene.js` runs the sea, sky, people, camera and sound. `site/js/island.js` draws the flat version |
| `site/captions.json`, `site/gaps.json` | A one-line description of each collected utopia, and why a book has no clear answer to a question |
| `site/links.json` | Which lines of a collected utopia would be wrong if a rule were changed |
| `mcp/` | A server for AI agents ([how to run it](mcp/README.md)) |
| `scripts/` | `validate.py` checks utopias, `build_site.py` builds the site, `check_passages.py` checks the passage links against the books |
| `tests/` | `test_all.py` checks the data code, `flow.js` walks the flat site in a real browser, `world.js` walks the 3D one |
| `docs/` | `decisions.md`: what is decided and open. `handoff.md`: state, what is unverified, next steps |
| `AGENTS.md` | Instructions for AI agents working in this repo |

## Run it

```
pip install -r requirements.txt
python scripts/validate.py
python scripts/build_site.py
python -m http.server 8000 -d dist
```

Then open http://localhost:8000. `python scripts/build_site.py --single` also makes `dist/single.html`, the whole site in one file.

## The collection

| Utopia | Source | How it was checked |
|---|---|---|
| `plato-republic` | Plato, *The Republic* | Jowett's translation |
| `more-utopia` | Thomas More, *Utopia*, Book II (1516) | Project Gutenberg text |
| `campanella-city-of-the-sun` | Tommaso Campanella, *The City of the Sun* (1623) | English translation |
| `rousseau-republic` | Jean-Jacques Rousseau, *The Social Contract* (1762) | English translation |
| `marx-engels-manifesto` | Karl Marx and Friedrich Engels, *The Communist Manifesto* (1848) | English translation |
| `george-single-tax` | Henry George, *Progress and Poverty* (1879) | Read in part |
| `bellamy-looking-backward` | Edward Bellamy, *Looking Backward* (1888) | Whole text |
| `morris-nowhere` | William Morris, *News from Nowhere* (1890) | Whole text |
| `kropotkin-commune` | Peter Kropotkin, *The Conquest of Bread* | English text |
| `howard-garden-city` | Ebenezer Howard, *Garden Cities of To-morrow* | English text |
| `bacon-new-atlantis` | Francis Bacon, *New Atlantis* (1627) | Whole text; the book is unfinished |
| `andreae-christianopolis` | Johann Valentin Andreae, *Christianopolis* (1619) | Whole of Held's 1916 translation, from a scan |
| `winstanley-law-of-freedom` | Gerrard Winstanley, *The Law of Freedom* (1652) | Whole text |
| `harrington-oceana` | James Harrington, *Oceana* (1656) | Whole text |
| `cavendish-blazing-world` | Margaret Cavendish, *The Blazing World* (1666) | Whole text, 1668 printing |
| `mercier-year-2440` | Louis-Sébastien Mercier, *The Year 2440* (1771) | Whole of Hooper's 1772 translation, from a scan |
| `owen-villages` | Robert Owen, *Report to the County of Lanark* (1820) and *A New View of Society* | Both texts, the report from a scan |
| `fourier-phalanx` | Charles Fourier, *Selections from the Works* (1901) | One book of translated extracts, from a scan |
| `wells-modern-utopia` | H. G. Wells, *A Modern Utopia* (1905) | Whole text |
| `hossain-sultanas-dream` | Rokeya Sakhawat Hossain, *Sultana's Dream* (1905) | Whole story |
| `gilman-herland` | Charlotte Perkins Gilman, *Herland* (1915) | Whole text |
| `nozick-framework` | Robert Nozick, *Anarchy, State, and Utopia*, Part III (1974) | Through the Stanford Encyclopedia of Philosophy only; the book was not read |
| `summer-camp-forever` | An unpublished 2026 infrastructure concept by this repo's owner | The full paper, and what its author said on 2026-12-25, marked as such |

An AI (Claude) wrote these from the sources. **No scholar has checked them.** Each rule says where it comes from and how sure the reading is. An area marked `silent` was checked and the source says nothing; `unreviewed` means nobody has checked yet.

## How a utopia is structured

- **Slots.** Twelve areas of life, such as property, work and governance. Each holds decisions.
- **Decisions.** A question and this utopia's answer. Some carry a parameter with a range, which is what a visitor can adjust. A decision that uses the exact words of a shared question can be drawn and compared.
- **Roles.** Positions a visitor could be dealt, such as householder, slave or newcomer, with what each gains and what it costs them.
- **Constraints.** The technology allowed, the assumptions made about people, and how the society responds to stress.

## Adding your own utopia

**The collection is not open to outside contributions yet**, because no license has been chosen. You can build a utopia on the site and share it by link. Once it opens, the owner of this repo approves each one, and it will work like this.

Ask an AI agent that can use GitHub: point it at this repo and say you want to add a utopia. `AGENTS.md` tells it what to do, including how to interview you.

By hand: copy a folder in `utopias/`, rename it, edit `utopia.json`, run the validator, and open a pull request.

```
pip install -r requirements.txt
python scripts/validate.py
```

## License

No license has been chosen yet. Until one is, the contents are not licensed for reuse, and the collection takes no contributions from outside.

## Compiler

`compiler/` holds a small language for writing a utopia's rules, and a solver that looks for contradictions, gaps and rules that lose their reasons. Start with `compiler/README.md`.
