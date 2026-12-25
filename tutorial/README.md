# Two bands. One stage. Fifteen minutes between sets.

*Teaching draft for Backline. The Agentplace build and publication steps still need verification.*

Backline helps concert organisers and artists agree on what goes on stage, who brings it and what changes between sets.

Both stage plots show a drum kit. The first drummer packs up the cymbals. The next drummer expects the venue to provide them. In this walkthrough, we’ll catch that gap before soundcheck and follow one answer through the artist’s packing list and the crew’s changeover plan.

## Connect the authoring client

Follow the [Agentplace connection guide](https://agentplace.io/docs/getting-started/build-with-chatgpt-or-mcp). For this build we used Codex CLI with the official authoring endpoint. If you already installed the Agentplace plugin, use that connection and skip registration.

```sh
codex mcp list
codex mcp add agentplace --url https://api.agentplace.io/mcp/authoring
```

Run the second command only when the authoring endpoint is missing. Sign in through your browser and review the permissions. In a fresh Codex session, ask for a read-only account check. Verify the owner and project creation permission. In our check, sign-in succeeded while project creation was still unavailable. Check plan access before spending time on an agent prompt.

Use the [small stage exercise](../docs/stage-lab.md) to test movement and per-act state in a private project ahead of the full show. Verify Luna in the project settings. The [sample and proposed agent instructions](../handoff/README.md) supply the two inputs for the full experience.

## Start with evidence

Read the two fictional riders for [The Paper Satellites](../examples/paper-satellites.txt) and [After Midnight](../examples/after-midnight.txt). Keep each band's statements separate from [the venue snapshot](../venue.json). Page 3 of the [technical specification](https://thelexington.co.uk/pdfs/Lexington%20Tech%20Spec%20v2.92.pdf) lists cymbal stands and assigns cymbals to the drummer. A useful question is “Can your drummer bring cymbals, or should production investigate another source?”

## Give each object a stable identity

Put the audience below the plot. Downstage right appears on the reader's left. Follow the backing vocal stand from the guitarist on the [first plot](../assets/A-1440.svg) to the bassist on the [second](../assets/B-1440.svg). Its candidate ID stays the same, so the [changeover](../assets/changeover-1440.svg) proposes moving it. The guitar amps occupy the same spot but belong to different suppliers. Plan a swap unless both bands agree to a loan and production checks suitability.

## Try three changes

1. Say “Our bassist and drummer can share.” Assign both people to M3. Count M1, M2, M3 and M5 once each. Five musicians still need coverage. On a fresh sample, decline sharing instead and keep the fifth mix open for the engineer.
2. Say “We'll bring our cymbals.” Check that After Midnight’s packing list puts cymbals under Bring. The crew’s changeover should show the first drummer taking a set away and the second drummer bringing one on.
3. Add a guest saxophonist for the last two songs. Leave the mic and monitoring undecided. If the guest requests a separate mix, flag five groups for those songs only.

Compare the [before and after briefs](../examples/advance.md). Keep the remaining questions visible, assign a person to answer each and label the 15 minutes as a target.

## Reproduce the local example

Run `python3 -B -m unittest discover -s tests -v` followed by `python3 -B -m reference.render` from the project root. The Python reference reads the fictional fixture and writes the illustrations and example briefs.

## Evidence still needed before publication

Record the actual connection and Luna selection, initial private project setup, supported stage controls, configuration of isolated state and validation, Preview results and publication steps. Include only sanitised evidence and demonstrate the published agent in a fresh session. Replace local links with accessible examples before sharing.
