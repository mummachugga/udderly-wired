# Udderly Wired

After Farmer Gerald dies, his cellar computer takes control of the sheep at RiggLi Field Farm. Daisy, the cow who knows where the cables are buried, has to keep the barn standing long enough to reconnect the farm and shut down the Ovine Computational Dominion (OCD).

Open [index.html](index.html) in a desktop browser to play. You can copy that file anywhere and play offline. It contains the complete campaign, original Canvas artwork, generated effects and all five music tracks.

Walk to **New Game** with WASD and press **E**, or click the gate sign to enter the home barn. Walk up to a difficulty sign and press **E**, or click the sign. Easy is open from the start. Beat the Bellwether on Easy to unlock Medium, then beat it on Medium to unlock Hard. Cleared difficulties stay open for replay, even after starting another run. The barn doorway and **Esc** both return to the yard.

Enter the field with 60 Scrap. Build at the marked pads near the barn or follow a road east to its first relay. The battlefield freezes while Daisy wires the sockets. A third hit sends her back to the field with a five-second stun.

| Action | Controls |
|---|---|
| Move Daisy | WASD. The yard also accepts arrow keys. |
| Aim and shoot | Mouse and left-click, or arrow keys and Space. Hold fire to repeat. |
| Build, use a gate or handle a plug | E near the object. Q reels in a carried plug. |
| Pause or navigate panels | Esc to pause or go back. Arrows to choose. Enter to confirm. |

**Load Game** opens the home barn. If you have a checkpoint, Daisy arrives at the **Resume** sign. Press **E** or click it to continue. You can also walk to an unlocked difficulty sign to start a new run. Your checkpoint is replaced when you confirm **Enter the field**.

Checkpoints are written at run start, on relay entry and return, and when leaving the field for the yard. Leaving an unfinished relay restores its entry checkpoint. If the browser blocks local storage, progress lasts for the current session. Browsers that restrict autoplay start the music on your first input.

## Design documents

| Document | What it answers |
|---|---|
| [Implementation plan](docs/plan.md) | What do we build first, and how do we know it plays correctly? |
| [Farm and campaign](docs/farm-and-campaign.md) | How do the lanes, landscape and final assault fit together? |
| [Lane defense](docs/lane-defense.md) | What does Daisy build, what do sheep attack, and what survives a breach? |
| [Territory capture](docs/territory-capture.md) | How does Daisy wire a relay under pressure, and what happens on her third hit? |
| [Staging Yard and controls](docs/staging-yard-and-controls.md) | How do movement, mouse aiming, keyboard shooting and interaction work across both maps? |
| [Single-file runtime and audio](docs/runtime-and-audio.md) | How does the game fit in one file, freeze the battlefield and handle sound? |

The cellar lever unlocks after Daisy fully captures 1 of 2 lanes on Easy, 2 of 3 on Medium or 3 of 4 on Hard. Approach it at the east end of a completed lane to call the Bellwether. The release uses the first-playtest economy and impact values from the design docs.
