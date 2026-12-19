import unittest
from collections import Counter
from copy import deepcopy

from reference.show import compare, edit, find, review, sample


def change(s, action, key, value=None, who="B"):
    return edit(s, str(s["revision"]), s["revision"], who, action, key, value)


def windows(s):
    return review(s)["acts"][1]["windows"]


def gear(s):
    return {r["asset"]: r["action"] for r in compare(s)}


class ReferenceTests(unittest.TestCase):
    def setUp(self):
        self.s = sample()
        self.a, self.b = self.s["acts"]

    def test_baseline(self):
        self.assertEqual([(len(a["performers"]), len(a["sources"])) for a in self.s["acts"]],
                         [(4, 8), (5, 10)])
        self.assertEqual(Counter(gear(self.s).values()),
                         dict(KEEP=2, MOVE=1, REMOVE=4, ADD=5, REVIEW=1))
        self.assertEqual(gear(self.s)["A-guitar-amp"], "REMOVE")
        self.assertEqual(gear(self.s)["house-Deluxe"], "ADD")
        self.assertTrue(windows(self.s)[0]["conflict"])

    def test_refusal(self):
        refused = change(self.s, "decline", "sharing")
        self.assertEqual(windows(refused), windows(self.s))
        self.assertIn("Engineer", review(refused)["questions"][0])
        self.assertNotIn("share?", str(review(refused)["questions"]))
        self.assertEqual(gear(refused)["B-cymbals"], "REVIEW")

    def test_refusal_survives_guest_and_no_op(self):
        refused = change(self.s, "decline", "sharing")
        self.assertIs(change(refused, "monitor", "B-lead", "B-M1"), refused)
        guest = change(refused, "add", "B-sax")
        for choice in ("none", "independent", "B-M1"):
            updated = change(guest, "monitor", "B-sax", choice)
            self.assertNotIn("Can two people share?", str(review(updated)["questions"]))
            self.assertTrue(windows(updated)[0]["conflict"])
        agreed = change(refused, "monitor", "B-drums", "B-M3")
        self.assertFalse(windows(agreed)[0]["conflict"])
        self.assertNotIn("declined", agreed["acts"][1])

    def test_cymbals(self):
        with self.assertRaises(ValueError):
            change(self.s, "supply", "B-cymbals", "venue")
        s = change(self.s, "supply", "B-cymbals", "B")
        self.assertEqual(gear(s), {**gear(self.s), "B-cymbals": "ADD"})
        self.assertNotIn("cymbals", str(review(s)["questions"]))
        self.assertTrue(windows(s)[0]["conflict"])
        self.assertEqual(gear(change(s, "supply", "B-cymbals", "unknown")), gear(self.s))

    def test_regression(self):
        paired = change(self.s, "monitor", "B-drums", "B-M3")
        self.assertEqual(windows(paired)[0]["mixes"], ["B-M1", "B-M2", "B-M3", "B-M5"])
        guest = change(paired, "add", "B-sax")
        self.assertEqual(windows(guest)[1]["undecided"], ["B-sax"])
        self.assertEqual(guest["acts"][1]["sources"][-1]["status"], "pending")
        self.assertIsNone(guest["acts"][1]["performers"][-1]["zone"])
        separate = change(guest, "monitor", "B-sax", "independent")
        self.assertEqual([w["conflict"] for w in windows(separate)], [False, True])
        removed = change(separate, "remove", "B-sax")
        self.assertIs(edit(removed, "3", 3, "B", "remove", "B-sax"), removed)
        self.assertEqual(removed["acts"], paired["acts"])
        self.assertEqual(removed["acts"][0], self.a)
        self.assertEqual(review(removed)["revision"], 4)
        self.assertEqual(review(removed)["cues"], [])
        self.assertEqual(gear(removed)["B-cymbals"], "REVIEW")

    def test_guest_alternatives(self):
        guest = change(change(self.s, "monitor", "B-drums", "B-M3"), "add", "B-sax")
        for choice in ("B-M3", "none", "in-ears"):
            s = change(guest, "monitor", "B-sax", choice)
            self.assertEqual([len(w["mixes"]) for w in windows(s)], [4, 4])
            self.assertEqual(windows(s)[1]["undecided"], [])

    def test_keys(self):
        s = change(self.s, "add", "A-keys", who="A")
        self.assertEqual(len(s["acts"][0]["sources"]), 10)
        self.assertEqual(len(s["acts"][0]["equipment"]), 9)
        self.assertEqual(change(s, "remove", "A-keys", who="A")["acts"], self.s["acts"])

    def test_moves(self):
        s = change(self.s, "move", "B-guitar", "DL")
        self.assertEqual(change(s, "move", "B-guitar", "DR")["acts"], self.s["acts"])
        s = change(s, "move", "B-backing-stand", "DR")
        self.assertEqual(gear(s)["house-stand-candidate"], "KEEP")
        self.assertEqual(s["acts"][0], self.a)
        self.assertEqual(find(s["acts"][1]["performers"], "B-guitar")["zone"], "DL")

    def test_loan(self):
        with self.assertRaises(ValueError):
            change(self.s, "loan", "A-guitar-amp", "accept")
        offered = change(self.s, "loan", "A-guitar-amp", "offer", "A")
        self.assertEqual(gear(offered), gear(self.s))
        accepted = change(offered, "loan", "A-guitar-amp", "accept")
        self.assertEqual(gear(accepted)["A-guitar-amp"], "KEEP")
        self.assertNotIn("house-Deluxe", gear(accepted))
        self.assertIn("suitability", str(review(accepted)["questions"]))
        withdrawn = change(accepted, "loan", "A-guitar-amp", "withdraw", "A")
        self.assertEqual(withdrawn["acts"], self.s["acts"])

    def test_reject_atomically(self):
        baseline = deepcopy(self.s)
        for args in (("move", "A-guitar", "UR"), ("move", "B-bass", "ZZ"),
                     ("monitor", "B-drums", "A-M3"), ("approve", "all", True),
                     ("add", "B-keys", None), ("supply", "B-cymbals", "A")):
            with self.subTest(args=args), self.assertRaises(ValueError):
                change(self.s, *args)
            self.assertEqual(self.s, baseline)

    def test_retries(self):
        self.assertIs(change(self.s, "move", "B-guitar", "DR"), self.s)
        s = change(self.s, "add", "B-sax")
        with self.assertRaises(ValueError):
            edit(s, "new", 0, "B", "remove", "B-sax")
        with self.assertRaises(ValueError):
            edit(s, "0", 1, "B", "remove", "B-sax")

    def test_isolation(self):
        other, snapshot = sample(), review(self.s)
        self.assertNotEqual(other["id"], self.s["id"])
        snapshot["acts"][1]["sources"].clear()
        self.assertEqual(self.s["acts"], other["acts"])
        self.assertEqual(len(self.b["sources"]), 10)
