# Backline

**Two bands. One stage. Fifteen minutes between sets.**

Backline helps concert organisers and artists agree on what goes on stage, who brings it and what changes between sets. It flags missing gear and conflicting requests before anyone arrives at the venue.

Both bands request the house drum kit. The first drummer takes their cymbals home. The venue lists three stands. **Who brings cymbals for the second set?** Backline puts that question and the person who can answer it at the top of the [production brief](../examples/advance.md).

![After Midnight on stage with five requested mixes, four listed, and cymbals still to confirm](../assets/B-1440.svg)

Independent demo based on [The Lexington’s published specifications](https://thelexington.co.uk/#venue-hire). The acts are fictional. Nothing is sent to the venue.

## Walk through one changeover

| First set | Changeover | Second set |
|---|---|---|
| [The Paper Satellites](../assets/A-390.svg) | [Stage moves](../assets/changeover-390.svg) | [After Midnight](../assets/B-390.svg) |
| Four people, eight sources | One backing vocal stand moves from guitar to bass | Five people, ten sources |

1. After Midnight requests five separate wedge mixes. The venue lists four. When bass and drums agree to share M3, all five players stay on stage. If they decline, the engineer gets an open question.
2. The second drummer agrees to bring cymbals. The changeover now has six additions. The first drummer still takes their own set away.
3. A sax player joins for the last two songs. A separate wedge mix for the guest creates a conflict for those songs alone.

[Read the walkthrough](../tutorial/README.md) · [Inspect the proposed changeover](../assets/changeover-1440.svg) · [Explore 30 evaluation cases](../evaluation.json)

## Run the offline checks

From the repository root, use Python 3.11+ and Node.js 20+. Both use their standard libraries. No account or dependencies are needed.

```sh
python3 -B -m reference.preflight
```

The check runs the fixture and regression suites, rehearses six show revisions and checks the prepared sample against the source data. Regenerate the nine stage illustrations and worked brief with `python3 -B -m reference.render`.

## What runs where

- [Show logic](../reference/show.py) handles scoped edits, temporary guests, equipment loans, comparisons and draft briefs for the fictional show.
- [Stage exercise](../reference/lab.mjs) tests the [spatial editing sequence](../docs/stage-lab.md) independently of a renderer.
- [Authoring inputs](../handoff/) contain the fictional sample, the venue snapshot and proposed Luna instructions for the native Agentplace build.

These examples run locally. The Agentplace implementation, model selection and visitor interactions still need verification in Preview.
