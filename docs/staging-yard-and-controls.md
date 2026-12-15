# Staging Yard and controls

Start with Daisy standing below three gate signs in a small fenced yard. From left to right they read **New Game**, **Load Game** and **Settings**. Walking close opens the gate and shows its action beside Daisy. Walking away closes it. The west path leads out. This follows the Staging Yard layout and interaction rhythm in `loop-troop`. Draw the yard in the new game's own farm art.

| Destination | Keyboard flow |
|---|---|
| New Game | Press E to enter the home barn. Walk to a difficulty sign and press E, or click it. Easy starts open. Each victory unlocks the next difficulty. If a saved run exists, confirm replacement before starting. Use the barn doorway or Esc to return to the yard. |
| Load Game | Enter the home barn. With a checkpoint, Daisy arrives at the Resume sign. Press E to continue the saved run, or choose an unlocked difficulty. Without a checkpoint, the difficulty signs are still available. |
| Settings | Press E to enter. Arrows choose or adjust effects volume, supplied music volume and mute. Enter confirms and Esc returns Daisy to the gate. |
| West exit | Walk west along the exit path. Fade to a resting title screen with “Press Enter to return to the yard.” This gives the browser version a usable exit gate. |

## Controls for the first release

| Input | Yard | Battlefield | Capture enclosure |
|---|---|---|---|
| WASD | Walk in eight directions | Walk between roads, barn and relay posts | Walk, including while carrying cable |
| Mouse | — | Aim freely at the pointer | Aim freely inside the enclosure, including while carrying cable |
| Left-click, hold to repeat | — | Fire the Fence Zapper toward the pointer | Fire toward the pointer while walking or wiring |
| Arrow keys | Alternate walking keys | Aim in eight directions, including while standing still | Aim independently while walking or carrying cable |
| Space, hold to repeat | — | Fire the Fence Zapper | Fire the same weapon |
| E | Use nearest prompted gate | Use the barn workshop, frontier post or cellar lever | Take a cable at a powered socket or release it toward the highlighted target |
| B | — | Preview a turret on powered ground or inspect and upgrade a nearby tower | — |
| Q | — | — | Cancel a carried plug and reel it back to its source |
| Esc | Back from a panel | Pause or return from panel | Pause the enclosure |

Relay shooting is available immediately. Buy the Field adapter at the home barn’s Upgrade Table to enable battlefield shooting on new runs. In both combat views, mouse movement or a left-click aims from Daisy toward the pointer. Update that direction as Daisy or the camera moves, even while the mouse sits still. A click shoots immediately when the weapon is ready. Holding the button repeats at the same rate as holding Space.

Pressing an arrow takes over aim until the mouse moves or clicks again. Two adjacent arrows aim diagonally. A small sight ahead of Daisy shows the current direction. Space fires along that sight. On keyboard, the initial sight points east on the battlefield and toward the first socket in a relay.

Use the active view's coordinates for the shot. In a relay, only clicks inside the enclosure can fire. Opening or closing a panel, entering or leaving a relay, or losing focus clears held fire and requires a fresh press.

When a panel is open, arrows navigate choices, Enter confirms and Esc backs out. The build list previews each tower's field of fire and price. Build and barn panels pause the field while choosing. On close, consume the confirming key and clear held inputs before play resumes. The pause panel offers Resume, Return to Home and Return to Yard. Return to Home places Daisy at the home barn’s Resume sign. Both exits save the battlefield or, during wiring, keep the checkpoint from relay entry.

## What must be legible during play

The battlefield HUD shows farm HP, wall HP when installed, Scrap, current lane and next wave. The overview strip keeps distant threats in view. Above the nearest usable object, show one E prompt naming the action and lane. Use B for construction even when Daisy is within reach of an interaction.

Inside a relay, replace build information with three hit pips, connected/total targets and cable status. Mark the moving point where two cables meet and show how many guards still support the hostile socket. On a lost contest, show the plug reeling back to the friendly source. Mirror damage, node activation, purchase failure and low farm HP with visual cues so muted play remains readable.
