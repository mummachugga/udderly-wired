# Implementation plan

Work in `udderly-wired`. The first slice is complete when Daisy can leave a working defense, risk a relay capture and return to find the lane exactly where she left it. Validate that exchange before filling out the map.

| Milestone | Build | Playable acceptance check |
|---|---|---|
| 1. Walk out of the yard | One self-contained HTML file, top-down Daisy, yard gates, proximity prompts and a one-lane field with mouse and keyboard shooting. | Open the file offline. Walk to New Game. Strafe with WASD while holding left-click on a roadside post and verify that shots track the pointer as the camera follows. Aim with arrows, fire with Space and return to the yard by keyboard. |
| 2. Hold the first lane | Farm HP, starter gun, build pads, Scrap, runners, tower-breaking rams, wall and permanent barn upgrade. | Build a roadside tower and watch a ram break it. Let a runner through at full farm HP. Verify one damage event, continued play, retained land and an operating barn gun. Buy and test the wall. |
| 3. Take the first relay | One frontier post, three target nodes, loose cable, a pursuing sheep and one guarded socket. Success, knockout and retry. | Enter with a sheep and a shot moving on the lane. While carrying a cable, click a pursuer off to one side and check the bolt travels toward it. Verify field positions, HP, Scrap and wave time stay frozen until the outcome. Win and build on the new strip. On a fresh attempt, take three hits, wait five live battlefield seconds and verify a clean retry. |
| 4. Cross the farm | Difficulty layouts, five relay depths per lane, three terrain bands, full tower roster, wave warnings and the cellar encounter. | Finish a run on each layout. Advance one lane ahead of another and verify only its pads unlock. At the deepest relay, connect seven targets and clear a five-sheep guard ring. |
| 5. Finish the single-file release | Complete the yard gates, save/load, generated effects, volume controls, optional embedded music slot and focus handling. | Copy only the HTML to an empty folder and open it offline. Complete a keyboard-only run with music absent. Check reload, defeat, victory, retry, mute and tab switching in both live modes. |

## First playtest decisions

- Can a player recognize the safest lane to leave? Have them name the approaching threat before opening a relay. If they cannot, improve the lane warning before changing wave strength.
- Can they tell *why* a cable bounced? Watch the first guarded connection with sound muted. The socket, sheep ring and loose plug should tell them what to do next.
- Is the far relay challenging because of routing and pressure, or because it is hard to aim while moving? Check the same encounter with a stationary and a moving Daisy before tuning sheep speed.

## Source references

Paths below are relative to the named source checkout. They are references for development, separate from the release file.

| Checkout | Starting points | Design carried forward |
|---|---|---|
| `loop-troop` | `Levels/StagingYard/staging_yard.tscn`, `Player/MenuPlayer/player.gd`, `Levels/StagingYard/Interactables/` | Walk to a gate, see an interaction prompt, enter. The same ground movement makes the relay arena familiar. |
| `loop-troop` | `udderly_wired_lore.md`, `Player/cable_laying_component.gd`, `Nodes/`, `audio/music/` | Daisy, Gerald, the farm factions, physical cable endpoints and candidate supplied tracks. This version opens with Gerald's death and the computer taking control of the flock. |
| `expansive-tower-defense-game/prototype` | `DESIGN.md`, `js/data.js`, `js/game.js` | A builder present on the battlefield, linked frontier sites, fixed roads and a placement trade-off between coverage and exposure. Here each leak damages the farm and each new site is won inside a wiring encounter. |
