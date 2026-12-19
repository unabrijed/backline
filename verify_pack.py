"""Offline checks for the provided examples only. No external services."""
import json
from pathlib import Path
from collections import Counter
from copy import deepcopy

ROOT = Path(__file__).resolve().parent

def read(filename):
    return json.loads((ROOT / filename).read_text(encoding="utf-8"))

def demo_diff(first, second):
    """Only for these explicit, single-quantity candidates with no artist loans."""
    def index(act):
        result = {e["candidate"]: e for e in act["equipment"]}
        assert len(result) == len(act["equipment"])
        return result
    a, b = index(first), index(second)
    out = {}
    for key in sorted(a.keys() | b.keys()):
        if key not in b:
            action = "REMOVE"
        elif b[key]["owner"] == "unknown":
            action = "REVIEW"
        elif key not in a:
            action = "ADD"
        elif a[key]["owner"] == b[key]["owner"] == "venue":
            action = "KEEP" if a[key]["zone"] == b[key]["zone"] else "MOVE"
        else:
            action = "REVIEW"
        out[key] = action
    return out

def run():
    if not __debug__:
        raise RuntimeError("Run without Python optimisation to enable assertions")
    sample = read("show.json")
    a, b = deepcopy(sample["acts"])
    assert [len(act["performers"]) for act in (a, b)] == [4, 5]
    for act in (a, b):
        people = {p["id"] for p in act["performers"]}
        assert all(s["performer"] in people for s in act["sources"])
        assert all(s["patch"] is None for s in act["sources"])
        for row in act["performers"] + act["equipment"]:
            assert row["zone"] in {x+y for x in "UCD" for y in "RCL"}
            assert row["id"].startswith(act["id"]+"-")
    diff = demo_diff(a,b)
    counts = Counter(diff.values())
    assert counts == {"KEEP":2,"MOVE":1,"REMOVE":4,"ADD":5,"REVIEW":1}
    assert diff["A-guitar-amp"] == "REMOVE" and diff["house-Deluxe"] == "ADD"
    assert diff["A-cymbals"] == "REMOVE" and diff["B-cymbals"] == "REVIEW"
    print("Initial proposed equipment changes", dict(counts))
    for person in b["performers"]:
        if person["id"] == "B-drums":
            person["mix"] = "B-M3"
    assert {p["mix"] for p in b["performers"]} == {"B-M1","B-M2","B-M3","B-M5"}
    assert demo_diff(a,b) == diff
    assert len(b["sources"]) == 10 and len(b["performers"]) == 5
    for e in b["equipment"]:
        if e["id"] == "B-cymbals":
            e.update(owner="B",status="artist intends to bring")
    assert demo_diff(a,b) == {**diff, "B-cymbals":"ADD"}
    assert a == sample["acts"][0] and sample == read("show.json")
    cases = read("evaluation.json")
    assert [c["id"] for c in cases] == [f"{n:02d}" for n in range(1,31)]
    assert all(c["status"] == "unrun" for c in cases)
    print("Offline examples verified. The 30 hosted scenarios are unrun.")

if __name__ == "__main__":
    run()
