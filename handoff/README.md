# Inputs for native authoring

Use [luna.txt](luna.txt) as a starting point for the agent’s behaviour. Adapt the instructions to the controls available in the selected Agentplace project. Use [sample.json](sample.json) as data for the sample show. These files do not assume a particular import interface.

Introduce Backline with “See who brings what, spot missing gear and plan the changeover.” Start with an empty stage, “Who’s playing tonight?”, a **Describe your lineup** field and an **Explore sample show** action. Only the sample action loads the two fictional acts. Ask before replacing a visitor’s existing plan.

Use “Two bands. One stage. Fifteen minutes between sets.” for the sample. Make the problem concrete by asking who brings cymbals for the second set. The first drummer takes theirs away and the venue lists stands. Once the incoming drummer agrees to bring a set, reflect that answer in the packing list and the crew’s changeover.

- Each session gets its own working copy. Start on act A at revision zero. Keep the venue profile separate from the artist’s rider text.
- The rider records statements. Positions, candidate gear and source lists are editable proposals. An absent patch number stays unknown. Treat the sample’s later sax edit as a visitor decision.
- Show the independent demo disclosure. For a custom lineup use “Independent Backline demo based on The Lexington’s published specifications. Your plan stays in this demo. Nothing is sent to the venue.”
- Use the [worked brief](../examples/advance.md) to compare decisions and responsibilities. Keep the output as an unsaved draft unless the project supports verified, isolated records and the visitor confirms a save.

The [venue hire page](https://thelexington.co.uk/#venue-hire) links the [technical PDF](https://thelexington.co.uk/pdfs/Lexington%20Tech%20Spec%20v2.92.pdf). The file name says v2.92 and the cover reads version 2.9, February 2025. Page 2 lists four wedge mixes. Page 3 assigns snare, cymbals and pedal to the drummer. The packaged snapshot dates from 19 December 2026. These rules were rechecked on 20 December 2026. House availability remains unconfirmed.

The [design review](../docs/design-review.md) describes the local interaction tests for programme search, decisions, packing and the artist-only rider. Use these as acceptance criteria when implementing the native workspace. The local browser preview and its file format are independent of Agentplace storage. Check the actual private project and Luna runtime before making any hosted claims.
