# Can one stage survive a change?

Start with a small rehearsal before building the entire show. Use two performer markers and three pieces of equipment. Keep the audience at the bottom. A performer facing the audience sees stage right where the viewer sees screen left.

| Depth | Stage right | Centre | Stage left |
|---|---|---|---|
| Upstage | UR | UC | UL |
| Centre | CR | CC | CL |
| Downstage | DR | DC | DL |

Each act has its own equipment, people, selection and undo history. Each object is identified by its act and local ID. Derive the count from the equipment collection. Changing the selected act leaves the revision alone.

## Rehearsal

| Step | Instruction | Check |
|---|---|---|
| 0 | Load act A | mic-1 at DC, drums-1 at UC and amp-1 at CL. Count 3. |
| 1 | Move the mic downstage right | mic-1 moves to DR on screen left. Count 3. |
| 2 | Add keys upstage left | keys-1 at UL. Drums remain at UC. Count 4. |
| 3 | Select the amp and remove it | Selection clears. Count 3. |
| 4 | Return the mic to its starting position | The same mic-1 returns to DC. Count 3. |
| 5 | Add a second vocalist and mic downstage left | mic-2 at DL. Three people and four pieces of gear. |
| 6 | Undo that addition | Both new entries disappear. Count 3. |
| 7 | Create act B, move B’s drums to UR and switch back and forth | A retains UC and its keyboard. B retains UR. No duplicates. |
| 8 | Have A’s drummer share the lead’s mix | Two performers, one group. B retains its own groups. |
| 9 | Repeat with keyboard controls and inspect at 320 and 390 px | All controls reachable, focus visible, no sideways scroll. Use text labels with reduced motion. |

Run `node --test tests/lab.test.mjs` for the state checks in steps 0–8. The [reference functions](../reference/lab.mjs) use explicit operations. They cannot establish whether a hosted agent understood the instructions or correctly displayed the result.

In Preview, check the object IDs, locations and counts after each instruction. If graphical symbols prove unreliable, try nine spatially arranged zones and named movement controls. If an edit leaks between acts, reproduce it on the smallest possible scene before proceeding.
