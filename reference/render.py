"""Render the supplied revision-zero sample and a worked production brief."""
from html import escape
from textwrap import wrap

from .show import ROOT, ZONES, edit, review, sample

ASSETS = ROOT / "assets"
CREAM, GREEN, RED, BLUE, AMBER, GREY = "#F3EDE0 #84D9A2 #FF897F #88BEFF #FFC466 #B0B6B5".split()
COLORS = dict(KEEP=GREEN, ADD=BLUE, REMOVE=RED, MOVE=CREAM, REVIEW=AMBER)
NAMES = {"house-AQ1": "Shells", "house-Rumble": "Bass amp", "house-Deluxe": "Guitar amp",
         "house-stand-candidate": "Vocal stand"}
ICONS = {"lead": "mic", "guitar-amp": "amp", "bass-amp": "combo", "backing-stand": "micstand",
         "shells": "drums", "keyboard": "keys", "keyboard-stand": "stand"}


def name(asset):
    return NAMES.get(asset, asset[2:].replace("-", " ").capitalize())


def tiles(brief, view):
    if view == "changeover":
        for row in brief["changes"]:
            label = name(row["asset"])
            if row["action"] == "MOVE":
                label += f" {row['start']} → {row['end']}"
            yield (row["start"] or row["end"], row["action"], label, COLORS[row["action"]])
    else:
        act = brief["acts"][int(view == "B")]
        for p in act["performers"]:
            role = p["id"][2:]
            yield p["zone"], ICONS.get(role, role), role.title() + "  " + p["mix"][2:], CREAM
        for e in act["equipment"]:
            kind = e["id"][2:]
            color = {"venue": GREEN, "unknown": AMBER}.get(e["owner"], BLUE)
            if kind == "backing-stand":
                color = AMBER
            label = {"backing-stand": "Backing mic stand", "keyboard": "Keyboard",
                     "keyboard-stand": "Key stand"}.get(kind, name(e["candidate"]))
            yield e["zone"], ICONS.get(kind, "person"), label, color


def draw(brief, view, width):
    if brief["revision"] != 0:
        raise ValueError("These annotated plates illustrate only the original sample")
    mobile = width < 500
    change = view == "changeover"
    act = brief["acts"][int(view == "B")]
    title = "Changeover" if change else act["name"]
    deck_w, deck_h = (width - 16, 440) if mobile else (944, 590)
    margin, top = (8, 115) if mobile else (40, 170)
    side = margin if mobile else 1020
    body = []
    defs = (ASSETS / "symbols.svg").read_text().split("<defs>")[1].split("</defs>")[0]

    def label(x, y, text, size=14, color=CREAM, anchor="start", bold=False):
        body.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" '
                    f'text-anchor="{anchor}" font-weight="{700 if bold else 400}">{escape(text)}</text>')

    def line(x, y, xx, yy, color="#383C3B", dashed=False):
        dash = ' stroke-dasharray="4 6"' if dashed else ""
        body.append(f'<path d="M{x} {y}L{xx} {yy}" stroke="{color}"{dash}/>')

    def words(x, y, text, size=15, color=GREY):
        for part in wrap(text, int((width - x - margin) / (size * .56))):
            label(x, y, part, size, color)
            y += size + 6
        return y

    label(margin, 24 if mobile else 42, "BACKLINE     /     THE LEXINGTON     /     R" + str(brief["revision"]),
          12 if mobile else 16, AMBER, bold=True)
    label(margin, 60 if mobile else 108, title, 26 if mobile else 54, bold=True)
    label(margin, top-13, "STAGE RIGHT", 12, GREY, bold=True)
    label(margin+deck_w, top-13, "STAGE LEFT", 12, GREY, "end", True)
    label(margin+deck_w/2, top-13, "UPSTAGE", 11, GREY, "middle")
    body.append(f'<rect x="{margin}" y="{top}" width="{deck_w}" height="{deck_h}" '
                'fill="#191B1B" stroke="#505653" rx="6"/>')
    for point in (.35, .65):
        line(margin+point*deck_w, top, margin+point*deck_w, top+deck_h, dashed=True)
        line(margin, top+point*deck_h, margin+deck_w, top+point*deck_h, dashed=True)
    for x in (margin+5, margin+deck_w-30):
        body.append(f'<path d="M{x} {top+5}l26 -2 -2 6 -24 2z" fill="{AMBER}"/>')

    rows = list(tiles(brief, view))
    for i, zone in enumerate(ZONES):
        x = margin + deck_w * (.2 + .3 * (i % 3))
        y = top + deck_h * (.2 + .3 * (i // 3))
        items = [row for row in rows if row[0] == zone]
        if change and zone == "DL":
            label(x, y-22, "TO DL", 12 if mobile else 18, CREAM, "middle", True)
            start = margin + .2 * deck_w
            line(start, y+10, x, y+10, CREAM)
            line(x-8, y+4, x, y+10, CREAM)
            line(x-8, y+16, x, y+10, CREAM)
            label(margin+deck_w/2, y+32, "Backing vocal stand", 13 if mobile else 16, CREAM, "middle")
            continue
        if not items:
            line(x-5, y, x+5, y, "#595E5C")
            line(x, y-5, x, y+5, "#595E5C")
            continue
        label(x, y-(53 if mobile else 72), zone, 11 if mobile else 13, GREY, "middle", True)
        if change:
            # Numbered groups link the dense drum swap to the ordered key below.
            for n, action in enumerate(dict.fromkeys(r[1] for r in items)):
                count = sum(r[1] == action for r in items)
                label(x, y-22+n*(22 if mobile else 28), f"{action}  {count}",
                      12 if mobile else 18, COLORS[action], "middle", True)
        else:
            if items[0][1] != "person":
                size = 32 if mobile else 54
                body.append(f'<use href="#{items[0][1]}" x="{x-size/2}" y="{y-size-13}" '
                            f'width="{size}" height="{size}" fill="none" stroke="{items[0][3]}" '
                            'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>')
            for n, (_, icon, text, color) in enumerate(items):
                if mobile:
                    text = text.replace("Backing mic stand", "Vox stand")
                prefix = {GREEN: "• ", BLUE: "+ ", AMBER: "? "}.get(color, "")
                label(x, y-1+n*(15 if mobile else 20), prefix+text,
                      (12 if n == 0 else 11) if mobile else (20 if n == 0 else 15),
                      color, "middle", n == 0)
    bottom = top + deck_h
    label(width/2 if mobile else margin+deck_w/2, bottom+25, "—    AUDIENCE    —", 13, GREY, "middle", True)
    y = bottom+62 if mobile else top+18
    if change:
        label(side, y, f"{brief['changeoverTargetMinutes']} MIN TARGET  /  PROPOSED", 16, AMBER, bold=True)
        y += 34
        for zone, action, text, color in sorted(rows, key=lambda r: ["REVIEW","REMOVE","KEEP","MOVE","ADD"].index(r[1])):
            label(side, y, action, 13, color, bold=True)
            label(side+78, y, text if action == "MOVE" else zone+"   "+text, 14 if mobile else 16)
            y += 24
        y = words(side, y+14, "A clears personal gear. B brings keys, stand, pedal and snare. Confirm the house amp and B’s cymbals. Check the backing vocal and stereo keys.", 14)
    else:
        w = act["windows"][0]
        label(side, y, f"{len(act['performers'])} players  /  {len(act['sources'])} sources  /  {len(w['mixes'])} mixes", 16 if mobile else 18, CREAM, bold=True)
        y += 26
        for key, color in [("•  House request", GREEN), ("+  Artist brings", BLUE), ("?  Check supply or placement", AMBER)]:
            label(side, y+12, key, 15, color)
            y += 24
        y += 32
        if w["conflict"]:
            label(side, y, "5 MIXES REQUESTED  /  4 LISTED", 15, RED, bold=True)
            y = words(side, y+28, "Could two players share, or should the engineer review all five?", 16, CREAM)
        y = words(side, y+16, "A takes the cymbals after the set. The house kit lists stands. Can B bring cymbals?", 16, AMBER)
        y = words(side, y+14, "The backing vocal follows the guitarist in A and the bassist in B. M labels identify mixes. Speaker coverage needs review.", 14)
    y = words(side, y+16, "Schematic only. House gear and timing need production review.", 14)
    y = words(margin, max(y+26, 844 if not mobile else 0), brief["disclosure"], 13 if mobile else 16)
    height = y+8 if mobile else max(900, y+8)
    alt = " | ".join(f"{z} {kind} {t}" for z, kind, t, _ in rows)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
           f'viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc" font-family="Arial,sans-serif">'
           f'<title id="title">{title} · local stage reference</title><desc id="desc">'
           f'{brief["orientation"]} {escape(alt)}</desc><defs>{defs}</defs>'
           '<rect width="100%" height="100%" fill="#101211"/>')
    return svg + "\n".join(body) + "</svg>\n"


def report(brief):
    out = [f"## Revision {brief['revision']} · {brief['status']}", "", brief["disclosure"],
           "", "### Open questions", ""]
    out.extend("- " + q for q in brief["questions"])
    out.extend(["", brief["orientation"], ""])
    for act in brief["acts"]:
        out += [f"### {act['name']}", "", "| Performer | Zone | Mix | Sources |",
                "|---|---|---|---|"]
        for p in act["performers"]:
            sources = [r["source"] + (" (pending)" if r["status"] == "pending" else "")
                       for r in act["sources"] if r["performer"] == p["id"]]
            out.append(f"| {p['id']} · {p['scope']} | {p['zone'] or 'TBD'} | "
                       f"{p['mix'] or p['monitor'] or 'TBD'} | {', '.join(sources)} |")
        for w in act["windows"]:
            out += ["", f"{w['scope'].capitalize()} · {len(w['mixes'])} assigned wedge mixes."]
        out += [""]
    out += [f"### Changeover · {brief['changeoverTargetMinutes']} min target", "",
            "Confirm supply first. Clear private equipment before replacing it. "
            "Check the backing vocal change from guitar to bass and the new stereo keys after setup.",
            "", "| Proposal | Asset | Owner | From | To |", "|---|---|---|---|---|"]
    for r in sorted(brief["changes"], key=lambda r: ["REVIEW","REMOVE","KEEP","MOVE","ADD"].index(r["action"])):
        out.append(f"| {r['action']} | {r['asset']} | {r['owner']} | {r['start'] or '–'} | {r['end'] or '–'} |")
    out += ["", *brief["cues"], "", "Patch, schedule and contacts remain unspecified. "
            f"[Venue specification]({brief['venue']['source']}), pp. 2–3.", ""]
    return "\n".join(out)


def run():
    start = sample()
    for view in ("A", "changeover", "B"):
        for width in (1440, 390, 320):
            (ASSETS / f"{view}-{width}.svg").write_text(draw(review(start), view, width))
    paired = edit(start, "pair", 0, "B", "monitor", "B-drums", "B-M3")
    supplied = edit(paired, "bring", 1, "B", "supply", "B-cymbals", "B")
    guest = edit(supplied, "guest", 2, "B", "add", "B-sax")
    output = ["# A worked advance · local reference", "", report(review(start)),
              "## Three decisions", "", "1. Bass and drums agree to share M3. M5 stays with keys.",
              "2. B brings cymbals. A takes its set away.",
              "3. A sax guest joins for the last two songs. Confirm their connection and monitoring.",
              "", report(review(guest))]
    (ROOT / "examples" / "advance.md").write_text("\n".join(output))


if __name__ == "__main__":
    run()
