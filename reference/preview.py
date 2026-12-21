"""Export four fixed design examples. Run python3 -B -m reference.preview."""
import json
from .show import ROOT, sample, edit, review


def examples():
    for shared in (False, True):
        for supplied in (False, True):
            state = sample()
            assert state["fictional"] and state["revision"] == 0
            if shared:
                state = edit(state, "share", 0, "B", "monitor", "B-drums", "B-M3")
            if supplied:
                state = edit(state, "supply", state["revision"], "B", "supply", "B-cymbals", "B")
            brief = review(state)
            assert brief["acts"][1]["windows"][0]["conflict"] == (not shared)
            assert any(r["action"] == "REVIEW" for r in brief["changes"]) == (not supplied)
            yield {k: brief[k] for k in ("acts", "changes", "disclosure", "changeoverTargetMinutes",
                                          "questions", "orientation", "revision")}


if __name__ == "__main__":
    data = json.dumps(list(examples()), ensure_ascii=False, separators=(",", ":"))
    (ROOT / "preview" / "scenes.js").write_text("export default " + data + "\n")
