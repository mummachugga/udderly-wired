# Implementation plan

The central playtest is whether Daisy can leave a working defense, rewire a relay and return to the same fight. Use these checks when changing the game or preparing a release.

## Release checks

1. **Start offline.** Copy `index.html` and the `js/`, `assets/` and `music/` folders together. Open the page from disk. Start the ten-second opening with a click, then repeat with the keyboard. Check the logo, two different puns and the transition to the yard.
2. **Enter the field.** On a fresh save, use **New Game** to reach the home barn. Check that the spotlight follows the **E** prompt. Open **Battle Field** and confirm that only Easy is open. Start a run and check for two roads, 100 farm HP and 60 Scrap. Press **B** to preview and place a Seed Spitter. Try firing before buying the Field adapter and check for the unlock hint.
3. **Hold the gate.** Check that a tower near the junction can reach both roads. Buy a wall at the barn. Watch a runner lose HP on impact, then check that a Breaker can hit a tower or the wall without taking recoil damage. The silo sentry should keep firing after the wall falls.
4. **Wire a relay.** Take a lane hit and enter with two hearts. Watch the frozen field and wave timer behind the enclosure. Carry a plug, shoot, release it and let a guarded link fail. Retry the link and clear the guard. Finish the first post and verify the remaining hearts, 25 Scrap charge, 2 Parts reward and larger build area. Lose the last heart inside another relay and check for a five-second stun at the post with no charge. Lose the last heart to a Shocker ring in the field and check for a return to the barn after five seconds.
5. **Check wave timing.** Watch the first runner leave North 3 at the gold arrow. Capture North 3 and check that new North sheep start at the far end while Orchard sheep still start at Orchard 3. Capture the diamond-marked relay before its horde arrives. Let the next countdown expire and watch where the flocklings spawn. Compare the fifth wave with the sixth to check the extra runners and the continuing reinforcement group.
6. **Resume and research.** Leave the field, reload and resume. Check the roads, towers and carried Parts. Leave during wiring and confirm that Resume restores the field at relay entry. After banking Parts, buy the Field adapter and confirm that lane fire works on a new run.
7. **Finish a run.** Check that the cellar unlocks after one complete lane on Easy, two on Medium and three on Hard. Defeat the Bellwether and verify the next difficulty unlock and personal best. Check a defeat with an odd number of Parts and verify that the retained half rounds up. Reload to check that the payout occurs only once.
8. **Check the published build.** Open the game under its project URL. Verify that scripts, the logo and music load. Test mute, keyboard navigation and focus loss during both combat modes. A missing recording should leave the game playable.
9. **Play by touch.** Try a 320 × 568 phone in both orientations. Tap through the signs, build a tower, wire a relay and shoot while moving. Lift each thumb separately and check that the other control stays active. Rotate, pause and switch apps while holding a stick. Check that Daisy stops and firing waits for fresh input. Verify that the minimap, build preview, prices, research details and menu buttons remain reachable, then resume a checkpoint without a keyboard.

## Playtest questions

- Can players track a hidden sheep on the minimap, see it enter Daisy's glow and watch it disappear as she moves away? Check that fog returns after leaving a failed relay and stays clear around a captured relay, including after resuming a checkpoint.
- Before entering a relay, can players identify which road is safest to leave and explain the approaching threat?
- With sound muted, can players tell which cable is winning and how shooting a guard changes the contest?
- At the last relay, does the challenge come from choosing a route, avoiding guards or aiming while moving? Compare standing shots with moving shots before changing enemy speed.
