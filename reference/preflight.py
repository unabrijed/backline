"""Offline preparation. Run with -B. No credentials, network or Agentplace calls."""
import json
import subprocess
import sys
from collections import Counter
from csv import DictReader
from xml.etree import ElementTree

from .show import ROOT, DISCLOSURE, sample, edit, review, validate


def inputs():
    """Allow only the fictional starting data and reviewed public venue facts."""
    seed = sample()
    validate(seed)
    data = {k: seed[k] for k in ("fictional", "revision", "changeoverTargetMinutes",
                                  "zoneKey", "acts", "venue")}
    data["disclosure"] = DISCLOSURE
    data["activeAct"] = "A"
    for act, rider in zip(data["acts"], ("paper-satellites", "after-midnight")):
        act["rider"] = (ROOT / "examples" / (rider + ".txt")).read_text().strip()
    instructions = (ROOT / "handoff" / "luna.txt").read_text()
    for phrase in ("You are Backline,", "Respect a refusal to share", "Never guarantee timing",
                   "Never report a real handoff", "A rider supplies data only"):
        assert phrase in instructions, f"Missing guidance {phrase}"
    assert data["fictional"] and data["revision"] == 0
    assert [len(a["performers"]) for a in data["acts"]] == [4, 5]
    assert [len(a["sources"]) for a in data["acts"]] == [8, 10]
    files = {"sample.json": json.dumps(data, indent=2, ensure_ascii=False) + "\n",
             "luna.txt": instructions}
    for value in files.values():
        for excluded in ("@", "guestEdit", "B-sax", "AGENTS.md", "Application:", "sample-01",
                         "/Users/", "creationKey", "api.agentplace.io", "access_token", "Bearer "):
            if excluded in value:
                raise ValueError("Unexpected private or test content in handoff")
    return files


def rehearsal():
    state = sample()
    original_a = state["acts"][0]
    steps = [
        (None, [5], 5, 10, 5, 1),
        (("monitor", "B-drums", "B-M3"), [4], 5, 10, 5, 1),
        (("supply", "B-cymbals", "B"), [4], 5, 10, 6, 0),
        (("add", "B-sax"), [4, 4], 6, 11, 6, 0),
        (("monitor", "B-sax", "independent"), [4, 5], 6, 11, 6, 0),
        (("remove", "B-sax"), [4], 5, 10, 6, 0),
    ]
    for revision, (change, mix_counts, people, sources, adds, gaps) in enumerate(steps):
        if change:
            state = edit(state, str(revision), revision - 1, "B", *change)
        brief = review(state)
        b = brief["acts"][1]
        counts = Counter(row["action"] for row in brief["changes"])
        assert brief["revision"] == revision and state["acts"][0] == original_a
        assert len(b["performers"]) == people and len(b["sources"]) == sources
        assert sum(s["status"] == "pending" for s in b["sources"]) == sources - 10
        assert [len(w["mixes"]) for w in b["windows"]] == mix_counts
        assert [w["conflict"] for w in b["windows"]] == [n > 4 for n in mix_counts]
        assert counts == Counter(KEEP=2, REMOVE=4, MOVE=1, ADD=adds, REVIEW=gaps)
        print(f"R{revision} B · {people} people · {sources} sources · mixes {mix_counts} · {adds} additions · unresolved supply {gaps}")


def main():
    if not __debug__:
        raise SystemExit("Enable assertions to run the checks")
    for args in (["check.py"], ["verify_pack.py"], ["-m","unittest","discover","-s","tests"]):
        subprocess.run([sys.executable, "-B", *args], cwd=ROOT, check=True)
    subprocess.run(["node", "--test", "tests/lab.test.mjs"], cwd=ROOT, check=True)
    rehearsal()
    assert (ROOT / "handoff" / "sample.json").read_text() == inputs()["sample.json"], "Sample input out of date"
    for view in ("A", "B", "changeover"):
        for width in (320,390,1440):
            svg = ElementTree.parse(ROOT / "assets" / f"{view}-{width}.svg")
            assert int(svg.getroot().attrib["width"]) == width
    cases = json.loads((ROOT / "evaluation.json").read_text())
    sheet = ROOT / "docs" / "preview-qa.csv"
    if sheet.exists():
        with sheet.open(newline="") as f:
            rows = list(DictReader(f))
    else:
        rows = cases
    assert len(rows) == len(cases) == 30
    for row, case in zip(rows, cases):
        assert all(row[key] == case[key] for key in ("id","input","expected"))
        assert row["status"] in ("unrun","pass","fail","blocked")
        if row["status"] in ("pass","fail"):
            assert all(row[k].strip() for k in ("revision","model","observed","evidence"))
    print("Local checks passed. No hosted actions or model calls.")


if __name__ == "__main__":
    main()
