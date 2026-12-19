"""Offline reference for the two fictional riders. No runtime or storage calls."""
import json
from copy import deepcopy
from pathlib import Path
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
ZONES = [r + c for r in "UCD" for c in "RCL"]
WHOLE, END = "whole set", "last two songs"
DISCLOSURE = ("Independent Backline demo based on The Lexington's published "
              "specifications. The acts are fictional. Nothing is sent to the venue.")


def sample():
    show = json.loads((ROOT / "show.json").read_text())
    show["venue"] = json.loads((ROOT / "venue.json").read_text())
    show.update(id=uuid4().hex, history=[], loan=None)
    show.pop("activeAct")
    show.pop("guestEdit")
    for act in show["acts"]:
        act.pop("notes")
        for gear in act["equipment"]:
            kind = gear["id"].split("-", 1)[1]
            role = {"keyboard": "keys", "keyboard-stand": "keys",
                    "bass-amp": "bass", "guitar-amp": "guitar",
                    "backing-stand": "guitar" if act["id"] == "A" else "bass"}
            gear["performer"] = act["id"] + "-" + role.get(kind, "drums")
    return show


def find(rows, key):
    matches = [row for row in rows if row["id"] == key]
    if len(matches) != 1:
        raise ValueError("Choose one existing target in this act")
    return matches[0]


def intervals(act, limit):
    people = act["performers"]
    windows = ["earlier songs", END] if any(p["scope"] == END for p in people) else [WHOLE]
    for window in windows:
        active = [p for p in people if p["scope"] in (WHOLE, window)]
        mixes = sorted({p["mix"] for p in active if p["monitor"] == "wedge"})
        yield dict(scope=window, mixes=mixes, conflict=len(mixes) > limit,
                   undecided=[p["id"] for p in active if p["monitor"] is None])


def compare(show):
    """One request per candidate in each of the supplied acts."""
    a, b = show["acts"]
    left, right = ({e["candidate"]: e for e in act["equipment"]} for act in (a, b))
    rows = []
    for candidate in sorted(left.keys() | right.keys()):
        old, new = left.get(candidate), right.get(candidate)
        if not new:
            action = "REMOVE"
        elif new["owner"] == "unknown":
            action = "REVIEW"
        elif not old:
            action = "ADD"
        elif old["owner"] == new["owner"] == "venue" or (
                candidate == "A-guitar-amp" and show["loan"] == "accepted"
                and old["owner"] == new["owner"] == "A"):
            action = "KEEP" if old["zone"] == new["zone"] else "MOVE"
        else:
            action = "REVIEW"
        rows.append(dict(action=action, asset=candidate, owner=(new or old)["owner"],
                         start=old and old["zone"], end=new and new["zone"]))
    return rows


def add_player(act, key):
    prefix = act["id"] + "-"
    if key not in (prefix + "keys", "B-sax") or not key.startswith(prefix):
        raise ValueError("Only stereo keys and the fictional B guest are defined")
    if any(p["id"] == key for p in act["performers"]):
        raise ValueError("Performer already exists")
    keys = key.endswith("-keys")
    act["performers"].append(dict(id=key, zone="CL" if keys else None,
                                  scope=WHOLE if keys else END, mix=None, monitor=None))
    for label in (["keys L", "keys R"] if keys else ["sax"]):
        act["sources"].append(dict(id=prefix + "source-" + label.replace(" ", "-"),
                                   performer=key, source=label, patch=None, connection=None,
                                   status="proposed" if keys else "pending"))
    if keys:
        for kind in ("keyboard", "keyboard-stand"):
            act["equipment"].append(dict(id=prefix + kind, performer=key, zone="CL",
                                         candidate=prefix + kind, owner="unknown",
                                         status="unresolved", sharingApproved=False))


def assign(act, key, choice):
    person = find(act["performers"], key)
    if choice in ("none", "in-ears"):
        person.update(monitor=choice, mix=None)
    elif choice == "independent":
        person.update(monitor="wedge", mix=key + "-independent")
    elif choice in {p["mix"] for p in act["performers"] if p["monitor"] == "wedge"}:
        person.update(monitor="wedge", mix=choice)
    else:
        raise ValueError("Choose an existing mix in this act or a monitor type")
    # A guest's choice cannot reverse the full band's earlier refusal.
    if person["scope"] == WHOLE and person["monitor"] == "wedge" and any(
            p["id"] != key and p["scope"] == WHOLE and p["mix"] == person["mix"]
            for p in act["performers"]):
        act.pop("declined", None)


def amp_loan(show, who, key, answer):
    # One narrowly scoped offer. Keep the original B request until acceptance.
    if key != "A-guitar-amp":
        raise ValueError("Specify A's guitar amp")
    a, b = show["acts"]
    find(a["equipment"], key)
    request = find(b["equipment"], "B-guitar-amp")
    if who == "A" and answer == "offer" and not show["loan"]:
        show["loan"] = "offered"
    elif who == "B" and answer == "accept" and show["loan"] == "offered":
        request.update(candidate=key, owner="A", status="loan pending technical review")
        show["loan"] = "accepted"
    elif who == "A" and answer == "withdraw" and show["loan"]:
        request.update(candidate="house-Deluxe", owner="venue", status="requested")
        show["loan"] = None
    else:
        raise ValueError("Check owner permission and recipient acceptance")


def validate(show):
    seen = set()
    for act in show["acts"]:
        people = {p["id"] for p in act["performers"]}
        for row in act["performers"] + act["sources"] + act["equipment"]:
            if row["id"] in seen or not row["id"].startswith(act["id"] + "-"):
                raise ValueError("Duplicate or cross-act identity")
            seen.add(row["id"])
            if row.get("performer", row["id"]) not in people:
                raise ValueError("Orphaned dependency")
            if "zone" in row and row["zone"] not in ZONES + [None]:
                raise ValueError("Unknown stage zone")
        if len({e["candidate"] for e in act["equipment"]}) != len(act["equipment"]):
            raise ValueError("Ambiguous equipment identity")


def edit(show, op_id, expected, who, action, key, value=None):
    """Apply one structured decision to a copy. Reject stale or ambiguous edits."""
    change = (who, action, key, value)
    for entry in show["history"]:
        if entry["op"] == op_id:
            if tuple(entry["change"]) != change:
                raise ValueError("Operation ID reused")
            return show
    if expected != show["revision"]:
        raise ValueError("Review the latest revision")
    draft = deepcopy(show)
    act = find(draft["acts"], who)
    if action == "move" and value in ZONES:
        find(act["performers"] + act["equipment"], key)["zone"] = value
    elif action == "add":
        add_player(act, key)
    elif action == "remove":
        find(act["performers"], key)
        if draft["loan"] and key in ("A-guitar", "B-guitar"):
            raise ValueError("Withdraw the amp offer before removing this guitarist")
        for group in ("performers", "sources", "equipment"):
            act[group] = [r for r in act[group] if r.get("performer", r["id"]) != key]
    elif action == "monitor":
        assign(act, key, value)
    elif action == "decline" and key == "sharing":
        act["declined"] = True
    elif action == "supply" and value in (who, "unknown"):
        gear = find(act["equipment"], key)
        if gear["owner"] not in ("unknown", who) or gear["id"] == "A-guitar-amp":
            raise ValueError("Cannot change this asset's owner")
        gear.update(owner=value, status="unresolved" if value == "unknown"
                    else "artist intends to bring")
    elif action == "loan":
        amp_loan(draft, who, key, value)
    else:
        raise ValueError("Unsupported request or missing authority")
    validate(draft)
    if draft == show:
        return show
    draft["revision"] += 1
    draft["history"].append(dict(op=op_id, change=change, revision=draft["revision"]))
    return draft


def review(show):
    """Detached draft. No confirmed receipt or technical approval implied."""
    limit = show["venue"]["page2"]["wedgeMixLimit"]
    brief = deepcopy({k: show[k] for k in ("revision", "acts", "venue", "changeoverTargetMinutes", "loan")})
    brief.update(disclosure=DISCLOSURE, status="Draft only. No record saved.",
                 orientation="Audience below. Stage right is on screen left.",
                 changes=compare(show), questions=[], cues=[])
    ask = brief["questions"].append
    for act in brief["acts"]:
        act["windows"] = list(intervals(act, limit))
        for window in act["windows"]:
            if window["conflict"]:
                owner = "Engineer" if act.get("declined") else act["name"]
                ask(f"{owner} · {act['id']} / {window['scope']} needs {len(window['mixes'])} "
                    f"mixes against {limit} listed. " +
                    ("Review independent mixes." if act.get("declined") else "Can two people share?"))
        for item in act["equipment"]:
            if item["owner"] == "unknown":
                ask(f"{act['name']} · Who supplies {item['id']}? Check rental options with production if needed.")
        for person in act["performers"]:
            if person["id"] == "B-sax":
                ask("Guest · Bringing a sax mic or need one? Confirm position.")
                brief["cues"].append("Engineer · Prepare sax input at changeover. Guest enters for the last two songs.")
            if person["monitor"] is None:
                ask(f"{act['name']} · What monitoring does {person['id']} need?")
    if show["loan"] == "offered":
        ask("After Midnight · Accept A's guitar amp in place of the house request?")
    if show["loan"]:
        ask("Engineer · Verify suitability of A's amp before any loan.")
    ask("Production · Confirm house availability, exact amp models, fee and changeover timing.")
    ask("Engineer · Verify speaker coverage, positions, connections and patch.")
    return brief
