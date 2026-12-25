# How a band prepares a show

Research and design notes · 21 December 2026

A technical rider tells the crew what to prepare. A stage plot shows where to put it. The advance is the conversation that resolves the differences between the band's requests and the venue's offer.

## What the crew needs

- **Before the show**, one person collects the band's current setup and confirms the plan with production. [KEXP’s panel with a production manager, engineer and touring musicians](https://www.kexp.org/read/2017/8/25/mastering-the-hustle-your-sound-and-performance/) describes the advance and soundcheck process. Backline groups the contact role, load-in, soundcheck, set length and lighting requests under Show details.
- **When arranging equipment**, record what travels with the band, what the venue should provide and which substitutions need agreement. The [Robert Thomas and the Session Men rider](https://www.robertthomasandthesessionmen.com/wp-content/uploads/2024/07/Robert-Thomas-and-the-sessionmen-Tech-Rider-2024.pdf) includes alternate setups, distinct outlet locations, an in-ear rack, instrument connections and restrictions on sharing. Its electrical values belong to that show. The local editor lets each act link an item to a player, name its model and request a substitute or an exact match.
- **For the sound engineer**, one input is one signal. A keyboard can send left and right signals through two connections while using one mains socket. A sound mix describes what a player hears. Two people can hear the same mix and still need separate speakers. Enter sound inputs on the player and physical devices on the stage. The preview never adds an input just because a device is visible.
- **Between sets**, check which exact items can stay. The two sample acts request the same bass combo but different guitar amps. An equal model name alone is insufficient to share personal equipment. The gear comparison is a proposal for the crew. The 15 minutes remain a target.

## Evidence for the device editor

| Source | How the preview uses it |
|---|---|
| [The Lexington technical specification](https://thelexington.co.uk/pdfs/Lexington%20Tech%20Spec%20v2.92.pdf), pp. 2–3, file v2.92, cover v2.9 | Four independent speaker mixes. The list places 13 A backline power at stage right and centre. It describes stage-left power separately for the monitor console. There is no guaranteed outlet count or usable circuit budget for this show. The kit and amp models are requests. Verify the supplier, exact units, availability and fees. |
| [Yamaha CK61 / CK88 manual](https://data.yamaha.com/files/download/other_assets/2/1547682/CK88_owners_manual_En_E0.pdf#page=75) | The CK61 preset uses left and right unbalanced 6.3 mm connections and the PA-150B adapter setup. The specified 11 W applies to that setup. The adapter output is separate from the mains requirement. |
| [Shure SM58 guide](https://www.shure.com/en-US/docs/guide/SM58) and [Shure on phantom power](https://www.shure.com/en-US/insights/what-is-phantom-power-why-do-i-need-it) | A wired dynamic vocal microphone with a three-pin XLR connection. The SM58 does not need phantom power. The engineer still reviews each proposed input. |
| [Fender Tone Master Deluxe Reverb](https://intl.fender.com/products/tone-master-deluxe-reverb) | A microphone or balanced line output is a planning decision. The published speaker output rating cannot fill the electrical consumption field. Check the label on the actual unit. |

Sample powered amps and keyboards each request one socket as an editable planning assumption. Their input watts start unknown. The power report only adds entered values. It does not size a circuit, approve power distribution or guarantee safety. A qualified venue technician must review the actual equipment and installation.

## Stage shapes and the technical rider

The [People’s Theatre stage specification](https://www.peoplestheatre.org.uk/uploads/venue-hire-Main%20Stage%20Technical.pdf#page=1) measures a central thrust separately from the rest of the apron. [bergenPAC’s technical information](https://www.bergenpac.org/host-an-event/production-technical-information) lists different wing sizes and two pit extension options. [WIcreations’ production case study](https://www.wicreations.com/cases/concerts-touring/take-that-this-life-on-tour) describes a catwalk connecting a main deck to a B-stage. These are useful patterns for a section-by-section rider. The dimensions in the editor presets are illustrative.

The [Theatres Trust overview](https://www.theatrestrust.org.uk/discover-theatres/theatre-faqs/170-what-are-the-types-of-theatre-stages-and-auditoria) explains curved thrusts and audience arrangements. Choose the crowd independently from the deck shape. Front stays at the bottom of the printed drawing even with the audience on multiple sides.

| Planning case | Editor and rider behaviour |
|---|---|
| Rectangular deck | Choose a default size or enter width and depth in metres. Enter height above floor if known. The existing illustration opens at 8.4 × 5.3 m. This exceeds The Lexington’s published span, as the editor and rider flag. |
| Apron, thrust or runway | Add a front section. Give it a width, depth, name and signed offset. A curved front is a half ellipse. Select another straight front section as a parent for an end platform. |
| Split fronts, asymmetric wings or back extensions | Use separate sections with individual dimensions. A negative offset goes left on front and back edges, or toward the back on the sides. Rectangular bounds must meet the parent and cannot overlap another extension. The overall span includes gaps. |
| Raised drum or keyboard platform | Add a raised platform on the main deck. Set its width, depth, offsets from centre and rise above deck. An item whose anchor lies on the platform is lifted and identified in the rider. |
| Access and obstructions | Reserve a rectangular keep-clear area on the main deck. Conflicts appear in the editor and rider. Document stairs, ramps, orchestra pits, cables, sightlines, surface restrictions and other requests in the access field. Confirm the actual venue plan separately. |
| Changing acts | Both sample bands share dimensions. Each act keeps its own people, equipment and power requests. Removing a section returns its contents to the main deck. Undo restores the layout and assignments. |

The section builder supports up to 20 extra sections and a 60 × 60 m overall span. These are editor limits. The model uses item anchor points and conservative rectangular bounds for section conflicts, including curves. It does not calculate equipment footprints, determine structural capacity, certify access, model slopes or lifts, or replace a surveyed drawing. Attach official drawings separately for irregular outlines and engineered structures.

## Local walkthrough

From the project root run `python3 -m http.server 4177 --bind 127.0.0.1 --directory preview` and open [the local preview](http://127.0.0.1:4177/). The self-hosted Three.js library is version 0.180.0.

Open **Stage plot → Stage setup**. Choose from 12 layouts. The front is always at the bottom. Dots indicate audience placement, yellow sections extend the main deck and violet sections are raised. The L shape adds one offset extension, the cross adds four arms, and the drum and twin riser layouts add platforms within the main deck. In the round keeps the rectangular deck and places the audience on all sides.

Pick **Runway + B**, then select the runway or end platform on the diagram to edit it. **Customize** also provides the section list, exact measurements, audience and access notes. **Reset** restores the stage as it was when the editor opened. The preview warns if a removed section would move equipment to the main deck.

Select **Apply layout**. In **Top**, drag a device onto the B-stage. Check its location under **All items** and in **Technical rider**. The rider uses letters for sections and numbers for people and equipment. Save the layout with **Show details → Save setup file**.

### Moving around the 3D stage

- Select **Orbit** to rotate automatically. Select **Pause** to stay at that angle. Starting an edit also pauses the camera.
- Drag empty space to look around. Hold Alt while dragging to orbit even over a performer. Shift-drag or right-drag to pan. Scroll to zoom toward the pointer. On touchscreens, use two fingers to pan or pinch.
- Focus the stage and use the arrow keys to rotate, + or − to zoom, and Home to restore the Stage view.
- Drag from **Instruments** onto the stage. The gold ring shows where the instrument will land. Grab its body or label to reposition it. Escape cancels a drag. Use **Top** for precise placement.
- Use **Custom instrument** for unlisted gear. Pick a representative shape, name the instrument and enter the model. A guitar held by a performer moves with that performer. Add a separate instrument for a spare or a second position.

### Reviewing a show

1. Open After Midnight. Select Gear below the stage to identify devices. Choose Keyboard and use the optional CK61 specifications. Confirm the power supply, who brings it and any alternatives.
2. Select the keyboardist. Inspect the two sound inputs and add channel numbers, requested cables and a listening preference as needed. Select Power to see outstanding requests by location.
3. Drag a performer in Top view. Switch to Audience to check the same arrangement. Use the item list for overlapping objects or the Plot view for keyboard operation.
4. Open Technical rider to print the plan or save a PDF. Use Show details to save a single band's editable setup as a local JSON file. On your own stage, use Show details to reopen it. No automatic storage or synchronization is enabled.

The 3D scene is an original schematic. Its people, held instruments, lights, curtains, speaker positions and camera views are illustrative. Only listed equipment is included in the rider. The preview does not measure clearance, simulate sound, verify venue availability or call Luna.

### Local checks

Run `node --test tests/*.test.mjs` for the model, placement and geometry tests. The optional browser suite uses Chrome and `playwright-core`. With the preview server running and the dependency installed under `.local/qa`, run `NODE_PATH=.local/qa/node_modules node tests/stage.browser.mjs`. Screenshots, the fictional setup export and its PDF stay under `.local/stage-test/`.
