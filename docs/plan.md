# Implementation plan

Work in `udderly-wired`. The first slice is complete when Daisy can leave a working defense, risk a relay capture and return to find the lane exactly where she left it. Validate that exchange before filling out the map.

| Milestone | Build | Playable acceptance check |
|---|---|---|
| 1. Walk out of the yard | One self-contained HTML file, top-down Daisy, yard gates, proximity prompts and a one-lane field with mouse and keyboard shooting. | Open the file offline. Walk to New Game. Strafe with WASD while holding left-click on a roadside post and verify that shots track the pointer as the camera follows. Aim with arrows, fire with Space and return to the yard by keyboard. |
| 2. Hold the first lane | Farm HP, starter gun, free turret placement, Scrap, runners, tower-breaking rams, wall and permanent barn upgrade. | Isolate a runner at the wall. Verify that both HP bars drop on each impact until the runner dies. Repeat with a Breaker, check zero recoil and let it break through to the barn. Verify the sentry keeps firing and held relays remain powered. |
| 3. Take the first relay | One frontier post, three sockets, a pursuer, autonomous cables and one guarded contest. | Enter with a sheep and a shot moving on the lane. Fire while carrying a plug. Release it, let the enemy cable win, then retry and shoot the guard. Watch the cable latch on its own. Verify the TD field stayed frozen and the new strip unlocks. On a fresh attempt, take three hits and verify the five-second stun and full arena reset. |
| 4. Cross the farm | Difficulty layouts, five relay depths per lane, three terrain bands, full tower roster, wave warnings and the cellar encounter. | On Easy, Medium and Hard, verify the lever stays locked one completed lane below the threshold and unlocks at 1, 2 and 3 respectively. A partial lane contributes zero. Check build access along captured roads, the seven-socket relay with five guards at a defended socket, and boss victory on each layout. |
| 5. Finish the offline release | Complete the yard gates, save/load, generated effects, volume controls, MP3 playback and focus handling. | Copy the HTML and adjacent `music/` folder and open the game offline. Check each track, then complete a keyboard-only run with music absent. Check reload, defeat, victory, retry, mute and tab switching in both live modes. |

## First playtest decisions

- Can a player recognize the safest lane to leave? Have them name the approaching threat before opening a relay. If they cannot, improve the lane warning before changing wave strength.
- Can players tell which cable is winning with sound muted? Watch whether they notice the meeting point creeping toward the source, shoot a guard and see the cable gain ground.
- Is the far relay challenging because of routing and pressure, or because it is hard to aim while moving? Check the same encounter with a stationary and a moving Daisy before tuning sheep speed.

## Source references

Paths below are relative to the named source checkout. They are references for development, separate from the release file.

| Checkout | Starting points | Design carried forward |
|---|---|---|
| `loop-troop` | `Levels/StagingYard/staging_yard.tscn`, `Player/MenuPlayer/player.gd`, `Levels/StagingYard/Interactables/` | Walk to a gate, see an interaction prompt, enter. The same ground movement makes the relay arena familiar. |
| `loop-troop` | `udderly_wired_lore.md`, `Player/cable_laying_component.gd`, `Nodes/`, `audio/music/` | Daisy, Gerald, the farm factions, physical cable endpoints and candidate supplied tracks. This version opens with Gerald's death and the computer taking control of the flock. |
| `expansive-tower-defense-game/prototype` | `DESIGN.md`, `js/data.js`, `js/game.js` | A builder present on the battlefield, linked frontier sites, fixed roads and a placement trade-off between coverage and exposure. Here each leak damages the farm and each new site is won inside a wiring encounter. |
