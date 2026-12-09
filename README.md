# Udderly Wired

After Farmer Gerald dies, his cellar computer takes control of the sheep at RiggLi Field Farm. Daisy, the cow who knows where the cables are buried, has to keep the barn standing long enough to reconnect the farm and shut down the Ovine Computational Dominion (OCD).

This is the design phase. The planned game runs offline from a single `index.html`. Daisy moves with WASD, aims with the mouse and fires with left-click on the battlefield and inside relays. Players can also finish the entire game using only the keyboard.

## Design documents

| Document | What it answers |
|---|---|
| [Implementation plan](docs/plan.md) | What do we build first, and how do we know it plays correctly? |
| [Farm and campaign](docs/farm-and-campaign.md) | How do the lanes, landscape and final assault fit together? |
| [Lane defense](docs/lane-defense.md) | What does Daisy build, what do sheep attack, and what survives a breach? |
| [Territory capture](docs/territory-capture.md) | How does Daisy wire a relay under pressure, and what happens on her third hit? |
| [Staging Yard and controls](docs/staging-yard-and-controls.md) | How do movement, mouse aiming, keyboard shooting and interaction work across both maps? |
| [Single-file runtime and audio](docs/runtime-and-audio.md) | How does the game fit in one file, freeze the battlefield and handle sound? |

The boss unlocks after Daisy fully captures 1 of 2 lanes on Easy, 2 of 3 on Medium or 3 of 4 on Hard. Weapon names, costs, impact damage, the strength of each guard's contribution to a cable contest and the boss's attacks are first-playtest proposals.
