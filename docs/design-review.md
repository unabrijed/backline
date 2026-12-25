# Backline design review

25 December 2026. The evidence below comes from published product descriptions, the existing venue snapshot and simulated role reviews. No venue or artist was contacted. These are hypotheses for a real crew test.

## What matters at changeover

[Stage Plan](https://stage-plan.com/StagePlan) already has an instrument finder, input lists and PDF output. [Ridermaker](https://ridermaker.com/help/create-and-change-a-rider-with-ai) documents written changes, follow-up questions and undo. [Ticket Fairy](https://www.ticketfairy.com/solutions/production-managers) describes shared gear counts, scheduling and comparing riders against stages. Finding gear and drawing a plot are established features.

[The Backline Company's changeover guide](https://www.thebacklinecompany.com/the-handbook/festival-backline-and-artist-changeovers) emphasizes component-level responsibilities and a current running plan. [KEXP's artist workshop](https://www.kexp.org/read/2017/8/25/mastering-the-hustle-your-sound-and-performance/) connects the plot with input and monitoring needs. The useful test for Backline is whether a person reading the stage can identify what is still missing, see why, and get the correct decision into both the crew and artist documents.

| A problem in our previous preview | What the manager needs | What the artist needs | Check in this revision |
|---|---|---|---|
| A kit drawing hides a missing part | Identify the incoming supplier before the stage clears | Decline to lend or bring an item without losing the request | Mark B’s cymbals as a venue request. Supply still needs review. Decline and check that production owns the next step. |
| Five wedge mixes exceed the four listed | Know when and for whom the limit applies | Keep a refusal or agree to a specific pairing | Share bass and drums. Add an independent guest mix. Only the last two songs exceed the limit. |
| Similar names obscure who owns the unit | Distinguish the current item, a house listing and a product | Prevent replacement of an exact model | Search for “Rumbel 800”. Inspect the spelling explanation, scope and separate add action. |
| A combined rider includes another act | Print a crew checklist, including backing vocals and keyboard L/R | Print just the active rider with a packing list | Open Packing list, then This act’s rider. Check that the other act is absent. |
| Single-band files lose the programme | Resume the pair with the same layout | Keep separate decisions and data | Use New show, add a second act and save both. Reopen from Show details after a refresh. |

[The Lexington technical specification](https://thelexington.co.uk/pdfs/Lexington%20Tech%20Spec%20v2.92.pdf) pp. 2–3 is the basis for the supplied venue snapshot. The illustrative 8.4 × 5.3 m deck exceeds the recorded span. This remains a visible production question. The Compact preset is a proposal, never a fit confirmation.

## Show workspace

The local preview opens on Show overview. The two sides of the running order share a stage, event name, date and doors. Selecting a band opens its lineup, soundcheck and set times, packing list and decisions. Act rider prints that band alone. Technical rider from the overview prints the whole programme. Use Stage plot for camera work, stage design and drag placement.

Gear list shows one row per request. The same house candidate can appear once per act. Filtering by artist scopes catalogue additions. When both acts are in view, adding an item requires choosing a recipient. The crew sees possible physical reuse in Changeover.

## Interface decisions

- [Hallmark](https://github.com/nutlope/hallmark) guided the new design and visual checks. An original guitar screenprint, the venue name and running order establish the show. The interface uses locally hosted Barlow and Inter.
- [Astryx](https://github.com/meta/astryx) guided the navigation, item lists, side drawer and keyboard search pattern. The preview retains its existing browser modules. Arrow keys move the selected result, Enter opens it and Escape closes search.
- [Hairline](https://github.com/lucasmarkes/hairline) informed the original stage thumbnails. The current picker uses overhead silhouettes with the same edges, orientation and audience placement as the rider. The large targets stay fixed while the preview changes.
- “Design system” is interpreted as stage layout presets. Search covers both sample acts or the visitor’s own programme, never a mixture. Results match all terms, reward exact names and models, then partial words, aliases and nearby spellings. The active act wins otherwise similar matches. A result explains text relevance only. No technical equivalence or inventory availability is inferred.
- The existing preview opens on the sample to demonstrate the decisions. New show keeps a separate local workspace. Custom programmes have one or two acts, one stage and a 15-minute target. Files live on the visitor’s device. A reload loses unsaved changes. Reopening a programme replaces the custom workspace after confirmation and starts a new local undo history.

## Independent role reviews

Scores are subjective reviews of this local interface by two separate agents. They are not usability data from real people.

| Reviewer | First review of the new workspace | After corrections |
|---|---|---|
| Production manager | 8/10. The heading lost the date on act switch and the catalogue ignored the selected act. | 9.5/10. Verified event fields across act changes, undo and exports, plus targeted gear additions. |
| Artist team | 8/10. The catalogue could send gear to the wrong act. The instrument picker depended on a visible stage. | 9.5/10. Verified scoped additions, custom instruments, refusals and act-only handoffs in desktop and narrow Chrome. |

The act-only PDF test also checks the extracted text for accidental exposure of the other act or background screen. This caught a print stylesheet conflict during integration.

## Repeat the local review

Run the following from the project root. The browser checks need Chrome and playwright-core on the Node module path. The PDF isolation check uses pdftotext from Poppler. Playwright reads the preview files directly through request interception. All browser checks run with the server stopped.

```sh
python3 -B -m reference.preflight
node --test tests/*.test.mjs
NODE_PATH=.local/qa/node_modules node tests/desk.browser.mjs
NODE_PATH=.local/qa/node_modules node tests/stage.browser.mjs
NODE_PATH=.local/qa/node_modules node tests/advance.browser.mjs
```

This is a design and logic preview. Native project edits, Luna behaviour, live collaboration, physical phones, technical approval and actual venue availability remain unverified.
