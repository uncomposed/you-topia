"""python -m unittest compiler.tests.test_compiler"""
import json
import random
import tempfile
import unittest
from itertools import combinations
from pathlib import Path

from compiler import language, reasons, solve

HERE = Path(__file__).parent.parent
S = '  source book at "1" quote "x"\n'
HEAD = 'utopia t "T"\nsource book "B"\ngroup lower "servants"\n'


def make(body, head=HEAD):
    """Rules written as 'name | who | on ...| extra lines' to keep tests short."""
    text = head
    for line in body.strip().splitlines():
        rid, who, on, *extra = [x.strip() for x in line.split("|")]
        text += f"rule {rid}\n" + (f"  who {who.replace('/', '|')}\n" if who else "") + f"  on {on}\n" + "".join(f"  {e}\n" for e in extra) + S
    return language.parse(text)


def kinds(u):
    return {(t["kind"], tuple(t["rules"])) for t in solve.tensions(u)}


class Compiles(unittest.TestCase):
    def errors(self, text):
        with self.assertRaises(language.CompileError) as e:
            language.parse(text)
        return "\n".join(map(str, e.exception.problems))

    def test_suggests_the_word_meant(self):
        self.assertIn("line 4: There is no matter called 'work_dut'. Did you mean 'work_duty'?", self.errors('utopia t "T"\nsource book "B"\nrule a\n  on work_dut must shared_duty\n' + S))

    def test_rule_that_can_never_apply(self):
        self.assertIn("can never apply", self.errors(HEAD + "rule a\n  who age=child\n  on refuse must cut_off\n" + S))

    def test_circle_of_overrides(self):
        self.assertIn("circle", self.errors(HEAD + "rule a\n  on refuse must cut_off\n  overrides b\n" + S + "rule b\n  on refuse must shut_out\n  overrides a\n" + S))

    def test_same_name_missing_source_and_unknown_source(self):
        text = self.errors(HEAD + "rule a\n  on leave may needs_permission\nrule a\n  on leave may needs_permission\n" + S + "rule c\n  on leave may needs_permission\n  source nook at \"1\" quote \"x\"\n")
        for part in ("already used", "has no source", "Did you mean 'book'"):
            self.assertIn(part, text)

    def test_quotes_are_looked_up(self):
        u = make("a || leave may needs_permission")
        with tempfile.NamedTemporaryFile("w", suffix=".txt") as f:
            f.write("nothing here"); f.flush()
            self.assertEqual(len(language.check_quotes(u, {"book": f.name})[1]), 1)

    def test_every_encoding_compiles(self):
        for p in [*HERE.glob("encodings/**/*.utopia"), *HERE.glob("lenses/*.utopia"), *HERE.glob("modules/*.utopia")]:
            with self.subTest(p.name):
                language.load(p)


class Broken(unittest.TestCase):
    """Utopias broken on purpose. Each must be caught."""

    def test_two_orders(self):
        self.assertIn(("two_orders", ("a", "b")), kinds(make("a | age=adult | work_duty must shared_duty\nb | sex=woman | work_duty must excused")))

    def test_only_reports_people_in_both(self):
        t = solve.tensions(make("a | age=adult standing=member | work_duty must shared_duty\nb | sex=woman | work_duty must excused"))[0]
        self.assertEqual(t["example"], "a woman")

    def test_every_answer_forbidden(self):
        body = "\n".join(f"n{i} || join never {a}" for i, a in enumerate(language.WORLD["matters"]["join"]["answers"]))
        self.assertIn("nothing_left", {k for k, _ in kinds(make(body))})

    def test_orphan_sent_to_dead_parents(self):
        t = [t for t in solve.tensions(make("a || raising must parents_alone")) if t["kind"] == "broken"]
        self.assertIn("orphan", t[0]["example"])

    def test_vote_for_everyone_but_women(self):
        self.assertIn(("clash", ("a", "b")), kinds(make("a || lawmaker must everyone_votes\nb | sex=woman | say must no")))

    def test_handed_over_but_fixed(self):
        u = language.parse(HEAD + "rule a\n  on leave must not_allowed\n" + S + "open b\n  on leave\n  to nation\n" + S)
        self.assertIn(("handed_over_but_fixed", ("a", "b")), kinds(u))

    def test_assumes_both(self):
        u = language.parse(HEAD + "assume scarce = yes\n" + S + "assume scarce = no\n" + S)
        self.assertEqual(solve.tensions(u)[0]["kind"], "torn")

    def test_hidden_exception_still_checked_against_other_exceptions(self):
        u = make('a || refuse must cut_off\nb || refuse must same_as_all | only "monks"\n')
        t = solve.tensions(u)
        self.assertEqual((t[0]["kind"], t[0]["only"]), ("two_orders", ["monks"]))

    def test_repair_is_smallest(self):
        u = make("a || refuse must cut_off\nb || refuse must shut_out\nc || refuse must same_as_all\nd | sex=woman | leave must not_allowed")
        self.assertEqual(len(solve.repair(u)), 2)


class Attacks(unittest.TestCase):
    """A fresh reader tried to get a false "no problems found". These are the ways that worked, now closed."""

    def lens(self, body):
        return {(x["requirement"], x["verdict"]) for x in solve.run_lens(make(body), language.load(HERE / "lenses/floor.utopia"))}

    def test_abandonment_stated_outright(self):
        for a in ("nobody", "own_community"):
            self.assertEqual([w["kind"] for w in solve.warnings(make(f"a || abuse must {a}\nb || leave must not_allowed"))], ["trapped"])
        self.assertEqual(solve.warnings(make("a || abuse must higher_authority\nb || leave must not_allowed")), [])

    def test_second_line_is_never_dropped(self):
        for bad in ("  on leave may needs_permission\n  on leave must not_allowed\n", "  on leave may needs_permission\n  by nation\n  by family\n", "  on leave may needs_permission\n  to nation\n"):
            with self.assertRaises(language.CompileError):
                language.parse(HEAD + "rule a\n" + bad + S)

    def test_second_passage_is_checked_too(self):
        u = make('a || leave may needs_permission | source book at "2" quote "nowhere to be found"')
        with tempfile.NamedTemporaryFile("w", suffix=".txt") as f:
            f.write("x"); f.flush()
            self.assertEqual((language.check_quotes(u, {"book": f.name})[0], len(language.check_quotes(u, {"book": f.name})[1])), (2, 1))

    def test_misspelt_decider(self):
        with self.assertRaises(language.CompileError):
            language.parse(HEAD + "open a\n  on leave\n  to natoin\n" + S)

    def test_two_hidden_conditions_at_once(self):
        t = solve.tensions(make('a || leave must goes_with_a_share | only "red"\nb || leave must not_allowed | only "blue"'))
        self.assertEqual(t[0]["only"], ["blue and also red"])
        self.assertIn("cannot know", t[0]["why"])

    def test_clashes_through_may_and_never(self):
        for body in ("a || change may start_another\nb || leave must not_allowed", "a || lawmaker must everyone_votes\nb || say never yes",
                     "a || refuse must punished_or_forced\nb || work_duty must excused"):
            self.assertIn(("clash", ("a", "b")), kinds(make(body)), body)

    def test_a_prisoner_who_cannot_leave_is_no_contradiction(self):
        self.assertEqual(kinds(make("a || change may start_another\nb | standing=convict | leave must not_allowed")), set())

    def test_answer_against_own_assumption(self):
        u = language.parse(HEAD + "assume machines = no\n" + S + "rule a\n  on upkeep must machines\n" + S)
        self.assertEqual(solve.tensions(u)[0]["kind"], "undercut")

    def test_lens_verdicts(self):
        self.assertIn(("anyone-may-leave", "meets it"), self.lens("a || leave never not_allowed"))
        self.assertIn(("nobody-is-killed-as-punishment", "breaks it in special cases"), self.lens('a || harm must make_amends\nb || harm must killed | only "traitors" | overrides a'))
        self.assertIn(("someone-steps-in", "contradicts itself"), self.lens("a || abuse must higher_authority\nb || abuse never higher_authority"))

    def test_compare_shows_hidden_exceptions(self):
        d = solve.compare(make("a || leave must goes_with_a_share"), make('a || leave must goes_with_a_share\nb || leave must not_allowed | only "red" | overrides a'))
        self.assertEqual((d["agree_on"], d["agree_except_in_special_cases"]), ([], ["leave"]))


class Valid(unittest.TestCase):
    """Sound utopias. None may be flagged."""

    def test_exceptions(self):
        for body in ("a || refuse must cut_off\nb | sex=woman | refuse must same_as_all | overrides a",
                     'a || refuse must cut_off\nb || refuse must same_as_all | only "monks" | overrides a',
                     "a | sex=man | refuse must cut_off\nb | sex=woman | refuse must same_as_all",
                     "a || leave may goes_with_nothing\nb || leave may needs_permission",
                     'a || refuse must punished_or_forced\nb || work_duty may excused | only "retired early"',
                     "a || enough must machines\nb || enough must wanting_less",
                     "a | family=parents | raising must parents_alone\nb | family=orphan | raising must community"):
            with self.subTest(body):
                self.assertEqual(solve.tensions(make(body)), [])

    def test_no_holes_when_everything_is_answered(self):
        body = "\n".join(f"r{i} || {m} must {d['answers'][-1]}" for i, (m, d) in enumerate(language.WORLD["matters"].items()))
        self.assertEqual(solve.holes(make(body, HEAD + 'has nations "several"\nhas outside "others"\n')), [])


class Meaning(unittest.TestCase):
    def test_silent_open_and_unread_stay_different(self):
        u = language.parse(HEAD + "silent a\n  on leave\nopen b\n  on refuse\n  to nation\n" + S)
        h = {x["matter"]: x["looked"] for x in solve.holes(u)}
        self.assertIs(h["leave"], True)
        self.assertIs(h["join"], False)
        self.assertNotIn("refuse", h)

    def test_only_forbidding_leaves_a_hole(self):
        self.assertIn("refuse", {h["matter"] for h in solve.holes(make("a || refuse never cut_off"))})

    def test_hidden_exception_does_not_fill_a_hole(self):
        self.assertIn("refuse", {h["matter"] for h in solve.holes(make('a || refuse must cut_off | only "monks"'))})

    def test_lost_reasons(self):
        u = make('a || refuse must cut_off | because "r" rests_on work_needed\n'
                 'b || leave must not_allowed | because "r" rests_on work_needed | because "s" value order\n'
                 'c || join must joins\nd || cut_off must never | because "x" rests_on scarce=no')
        r = solve.reasons(u, {"work_needed": "no"})
        self.assertEqual((r["lost"], r["stands"], r["no_reason_given"]), (["a"], ["b", "d"], ["c"]))
        self.assertEqual(solve.reasons(u)["lost"], [])

    def test_compare_sorts_by_cause(self):
        def u(w, answer, why):
            return language.parse(HEAD + f"assume work_needed = {w}\n" + S + f"rule a\n  on refuse must {answer}\n  because \"r\" {why}\n" + S + f"rule b\n  on leave must {'not_allowed' if w == 'yes' else 'goes_with_nothing'}\n  because \"r\" value order\n" + S)
        d = solve.compare(u("yes", "punished_or_forced", "rests_on work_needed"), u("no", "same_as_all", "rests_on work_needed=no"))
        self.assertEqual({x["matter"]: x["why"] for x in d["differences"]}, {"refuse": "assumptions", "leave": "choice"})

    def test_equality_is_never_claimed(self):
        w = [x for x in solve.quiz(make("a || say must yes")) if x["q"] == "Worse"][0]
        self.assertEqual(w["status"], "not determined")

    def test_import(self):
        rows = [{"id": "a", "rule": "x", "rests_on": ["LABOR"], "reason_quote": "q", "needs_work": "gone"},
                {"id": "b", "rule": "x", "rests_on": ["FAIR"], "reason_quote": "q", "needs_work": "holds"},
                {"id": "c", "rule": "x", "rests_on": [], "reason_quote": None, "needs_work": "no-reason-given"}]
        with tempfile.NamedTemporaryFile("w", suffix=".jsonl") as f:
            f.write("\n".join(map(json.dumps, rows))); f.flush()
            r = reasons.test_rows(reasons.load_rows(f.name))
        self.assertEqual((r["lost"], r["weakened"], r["stands"], r["no_reason_given"]), (1, 0, 1, 1))


class Nations(unittest.TestCase):
    HEAD = HEAD + 'has nations "several"\n'

    def found(self, body):
        return {w["kind"] for w in solve.warnings(make(body, self.HEAD))}

    def test_asked_only_where_there_are_nations(self):
        self.assertNotIn("nation_fails", {h["matter"] for h in solve.holes(make("a || leave must not_allowed"))})
        with self.assertRaises(language.CompileError):
            make("a || nation_fails must nobody")

    def test_may_step_in_is_not_must(self):
        self.assertIn("trapped", self.found("a || abuse may higher_authority"))
        self.assertNotIn("trapped", self.found("a || abuse must higher_authority"))
        self.assertNotIn("trapped", self.found("a || leave_community may goes_freely"))

    def test_leaving_a_community_does_not_help_against_the_nation(self):
        self.assertIn("trapped_nation", self.found("a || leave_community may goes_freely"))
        self.assertNotIn("trapped_nation", self.found("a || leave may goes_with_nothing"))

    def test_remedies_that_do_not_work(self):
        self.assertIn("voiceless", self.found("a || nation_fails must its_own_people"))
        self.assertNotIn("voiceless", self.found("a || nation_fails must its_own_people\nb || say must yes"))
        self.assertIn(("clash", ("a", "b")), kinds(make("a || above_nation must no\nb || nation_fails must other_nations", self.HEAD)))

    def test_moving_away_needs_all_three_links(self):
        go, door, travel = "b || leave must goes_with_nothing", "c || open_door must always_one", "d || moving may helped"
        for left_out, kind in ((go, "held"), (door, "no_door"), (travel, "stuck")):
            body = "\n".join(["a || nation_fails may they_may_leave"] + [x for x in (go, door, travel) if x != left_out])
            self.assertEqual(self.found(body) - {"trapped"}, {kind})
        self.assertEqual(self.found("\n".join(["a || nation_fails may they_may_leave", go, door, travel])), set())
        self.assertIn("no_door", self.found("a || nation_fails may they_may_leave\nb || open_door may always_one"))

    def test_accepted_is_kept_apart_and_never_hidden(self):
        body = self.HEAD + "rule a\n  on nation_fails may they_may_leave\n" + S
        accept = "accept b\n  gap held\n" + S
        got = lambda text: {w["kind"]: w["accepted"] for w in solve.warnings(language.parse(text))}
        self.assertIsNone(got(body)["held"])
        self.assertEqual((got(body + accept)["held"], got(body + accept)["no_door"]), ("b", None))
        with self.assertRaises(language.CompileError):
            language.parse(body + "accept b\n  gap hedl\n" + S)

    def test_a_sovereign_nation_can_break_promises(self):
        promise = "a || essentials never nothing"
        self.assertIn("breakable", self.found(promise + "\nb || above_nation must no"))
        self.assertNotIn("breakable", self.found(promise))
        self.assertNotIn("breakable", self.found(promise + " | by machines\nb || above_nation must no"))

    def test_settled_here_and_undone_there(self):
        leave = "open b\n  on leave\n  to nation\n" + S
        text = lambda r: language.parse(self.HEAD + "rule a\n  " + r + "\n" + S + leave)
        kinds_ = lambda u: {w["kind"] for w in solve.warnings(u)}
        self.assertIn("undone", kinds_(text("on change must start_another")))
        self.assertNotIn("undone", kinds_(text("on change must change_it")))
        refuse = "open b\n  on refuse\n  to community\n" + S
        promise = "rule a\n  on essentials never nothing\n" + S
        self.assertIn("undone", kinds_(language.parse(HEAD + promise + refuse)))
        self.assertNotIn("undone", kinds_(language.parse(HEAD + promise + refuse + "rule c\n  on refuse never cut_off\n" + S)))
        self.assertIn(("clash", ("a", "b")), kinds(make("a || essentials never nothing\nb || refuse must cut_off")))

    def test_cut_off_with_nowhere_certain_to_go(self):
        base = "open cut\n  on refuse\n  to community\n" + S
        found = lambda extra: "stranded" in {w["kind"] for w in solve.warnings(language.parse(self.HEAD + base + extra))}
        go = "rule go\n  on leave may goes_with_nothing\n" + S
        door = "rule door\n  on open_door must always_one\n" + S
        self.assertTrue(found(""))
        self.assertTrue(found(go))
        self.assertTrue(found(door))
        self.assertFalse(found(go + door))
        self.assertFalse(found("rule home\n  on taken_in must always_one\n" + S))
        self.assertFalse(found("rule kept\n  on refuse never cut_off\n" + S))

    def test_a_written_exception_is_not_reported_as_undone(self):
        body = "rule a\n  on essentials never nothing\n" + S + "open b\n  on refuse\n  to community\n" + S
        exception = 'rule c\n  on essentials may nothing\n  only "cut off"\n  overrides a\n' + S
        found = lambda t: "undone" in {w["kind"] for w in solve.warnings(language.parse(HEAD + t))}
        self.assertTrue(found(body))
        self.assertFalse(found(body + exception))

    def test_the_world_outside(self):
        head = self.HEAD + 'has outside "others"\n'
        r = lambda n, on: f"rule {n}\n  on {on}\n" + S
        found = lambda t: {w["kind"] for w in solve.warnings(language.parse(head + t))}
        self.assertIn("exposed", found(r("a", "around must any_kind")))
        self.assertNotIn("exposed", found(r("a", "around must any_kind") + r("b", "protected may own_defences")))
        self.assertIn("exposed", found(r("a", "around must any_kind") + r("b", "protected never hired_soldiers")))
        self.assertNotIn("exposed", found(r("a", "around must mostly_like_it")))
        self.assertIn("dependent", found(r("a", "goods must cannot_do_without")))
        self.assertNotIn("dependent", found(r("a", "goods must cannot_do_without") + r("b", "cut_off must never")))
        sovereign = r("s", "above_nation must no")
        self.assertIn("breakable", found(sovereign + r("p", "protected must promise_between_nations")))
        self.assertNotIn("breakable", found(sovereign + r("p", "protected must own_defences")))
        self.assertEqual({k for k, _ in kinds(language.parse(head + sovereign + r("p", "protected must common_authority")))}, {"clash"})
        self.assertEqual({k for k, _ in kinds(language.parse(head + r("a", "around must any_kind") + r("p", "protected must no_enemies_left")))}, {"clash"})
        with self.assertRaises(language.CompileError):
            language.parse(HEAD + r("a", "around must any_kind"))

    def test_peace_by_plenty_or_by_shared_fear(self):
        head = self.HEAD + 'has outside "others"\n'
        r = lambda n, on: f"rule {n}\n  on {on}\n" + S
        around, sovereign = r("a", "around must any_kind"), r("s", "above_nation must no")
        found = lambda t: {w["kind"] for w in solve.warnings(language.parse(head + t))}
        self.assertFalse(found(around + sovereign + r("p", "protected may nothing_worth_taking")) & {"exposed", "pretext"})
        self.assertIn("pretext", found(around + sovereign + r("p", "protected may shared_danger")))
        self.assertNotIn("pretext", found(around + r("p", "protected may shared_danger")))
        short = "assume scarce = yes\n" + S + r("p", "protected must nothing_worth_taking")
        self.assertEqual({k for k, _ in kinds(language.parse(head + short))}, {"undercut"})

    def test_neighbours(self):
        make_ = lambda i, *on: language.parse(HEAD.replace("utopia t ", f"utopia {i} ") + 'has outside "others"\n' + "".join(f"rule r{n}\n  on {o}\n" + S for n, o in enumerate(on)))
        grabber, meek = make_("grabber", "take_land may yes", "step_in may yes"), make_("meek", "take_land must no", "around must no_nations_left")
        walled = make_("walled", "take_land must no", "protected may own_defences")
        self.assertEqual([f["kind"] for f in solve.beside(meek, grabber)], ["threat", "meddled", "unlike"])
        self.assertEqual([f["kind"] for f in solve.beside(walled, grabber)], ["tested", "meddled"])
        self.assertEqual(solve.beside(walled, meek), [])
        self.assertEqual(solve.beside(meek, meek), [])
        self.assertEqual([f["kind"] for f in solve.beside(walled, make_("mute"))], ["unknown"])

    def test_two_deciders(self):
        two = lambda x, y: language.parse(HEAD + f"open a\n  on leave\n  to {x}\n" + S + f"open b\n  on leave\n  to {y}\n" + S)
        self.assertIn(("two_deciders", ("a", "b")), kinds(two("nation", "community")))
        self.assertEqual(kinds(two("nation", "nation")), set())

    def test_supplier_abroad(self):
        self.assertIn("hostage", self.found("a || second_supplier must another_nation"))
        self.assertNotIn("hostage", self.found("a || second_supplier must another_nation\nb || cut_off must never"))

    def test_inferences_can_be_left_out(self):
        u = make('a || leave must goes_with_nothing | inferred "a guess"')
        self.assertNotIn("leave", {h["matter"] for h in solve.holes(u)})
        self.assertEqual([h["looked"] for h in solve.holes(u.stated_only()) if h["matter"] == "leave"], [True])


class AgainstASecondDefinition(unittest.TestCase):
    """Random utopias, checked by a different method: try every possible set of permitted answers.
    A person's rules are consistent exactly when some non-empty set of permitted answers satisfies them all."""

    def consistent(self, m, live, handed):
        d = language.WORLD["matters"][m]
        for n in range(1, len(d["answers"]) + 1):
            for allowed in map(set, combinations(d["answers"], n)):
                ok = all((b.answer in allowed and (d.get("many") or len(allowed) == 1)) if b.mode == "must"
                         else (b.answer in allowed) == (b.mode == "may") for b in live)
                if ok and not (handed and len(allowed) < 2):
                    return True
        return False

    def test_random(self):
        rng, flagged, clean = random.Random(7), 0, 0
        people = language.WORLD["people"]
        for _ in range(150):
            m = rng.choice(["refuse", "harm", "enough", "join", "leave", "care"])
            d, text = language.WORLD["matters"][m], HEAD
            for i in range(rng.randint(1, 5)):
                text += f"rule r{i}\n"
                if d["about"] != "place" and rng.random() < .7:
                    k = rng.choice(["sex", "belief"])
                    text += f"  who {k}={rng.choice(people[k])}\n"
                text += f"  on {m} {rng.choice(['must', 'may', 'may', 'never'])} {rng.choice(d['answers'])}\n"
                if i and rng.random() < .3:
                    text += f"  overrides r{rng.randrange(i)}\n"
                text += S
            if rng.random() < .3:
                text += f"open o\n  on {m}\n  to nation\n" + S
            u = language.parse(text)
            r = solve.run(u)
            bad = {x[3] for x in r.get("conflict", [])} | {x[1] for x in r.get("nothing_left", []) + r.get("no_choice", [])}
            for p in solve.cases_of(m, True):
                applies = [b for b in u.rules if all(p.get(k) in v for k, v in b.who.items())]
                live = []
                for b in reversed(applies):  # overrides only point backwards here
                    if not any(b.id in x.overrides for x in live):
                        live.append(b)
                good = self.consistent(m, live, bool(u.of("open")))
                self.assertEqual(good, solve.name(p) not in bad, text + str(p))
                flagged, clean = flagged + (not good), clean + good
        self.assertGreater(min(flagged, clean), 500)

    def test_descriptions_are_exact(self):
        rng, everyone = random.Random(3), solve.cases_of("work_duty", True)
        for _ in range(12):
            want = [p for p in everyone if rng.random() < .5 or p["sex"] == "woman"]
            cubes = solve.describe(want, everyone)
            self.assertEqual([p for p in everyone if any(all(p.get(k) in v for k, v in c.items()) for c in cubes)], want)


if __name__ == "__main__":
    unittest.main()
