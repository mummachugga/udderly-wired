# The Upgrade Table and run progression

Daisy’s first trip into the field should teach two skills. On the road, she places a Seed Spitter where it can cover the barn while she walks away. Inside a relay, she carries cable with one hand and shoots the sheep contesting the connection with the other. Captures earn Parts that she can bring home. At the barn’s Upgrade Table, the player decides whether Daisy needs a weapon for the road, a better relay tool, or stronger defenses.

This is the proposed design for the full progression system. Prices, weapon values, the three-relay bonus interval, and the defeat payout are playtest settings. The balance target is a first-run Easy victory with the starting equipment and one completed lane. Additional captures should earn enough to make a detour tempting even when the cellar lever is already available.

## What a capture is worth

**Scrap** pays for this run’s towers, field upgrades, barn defenses, and relay captures. Daisy starts with 60. A Seed Spitter costs 30 and the first relay costs 25, leaving 5 after both. **Parts** buy permanent research at the home barn. The field HUD shows carried Parts beside Scrap, and the Upgrade Table shows the banked balance.

| Event | Proposed Parts payout |
|---|---|
| Complete a relay | Add 2 carried Parts when the final socket latches. Each relay pays once per run. |
| Complete every third relay on the same lane | Add 1 extra Part. Each current lane has five relays, so the third pays 3 and the others pay 2 each. |
| Defeat the Bellwether | Bank all carried Parts. |
| Farm falls | Bank 50% of carried Parts, rounded up. Previously banked Parts and purchased research are safe. Tune the retained percentage independently of capture rewards. |
| Lose a relay attempt | Apply the existing five-second field stun. Earlier captures and carried Parts survive. |
| Return to yard and resume | Keep the carried amount in the checkpoint. Choosing to replace that run forfeits its carried Parts. Show the amount in the existing replacement confirmation. |

Count completed relay **posts** separately for each lane. Wiring sockets inside a post advances that encounter. For example, North 1, Orchard 1, and North 2 earn 6 Parts in total. North 3 then adds 3, bringing Daisy to 9. Victory would bank 9 and defeat would bank 5. Preview both currencies on the post prompt, for example **Rewire North 3 · 45 Scrap · earns 2 + 1 Parts**.

A direct Easy victory earns 11 Parts from five posts. Taking three posts on the second lane brings that to 18. The player can weigh those 7 extra Parts against the Scrap cost and the risk of losing the farm while still in the field. The cellar still opens after one completed lane on Easy, two on Medium, and three on Hard.

## Daisy’s two weapon paths

The current Fence Zapper deals 4 damage every 0.24 seconds in both worlds. Three hits can remove a full-health 12-HP runner in about half a second from the first hit. Give the two worlds their own weapon settings. Keep the existing mouse and keyboard aiming, held fire, and ability to shoot while carrying cable.

| Weapon | Fresh save | Upgrade Table purchases, in order |
|---|---|---|
| Relay Fence Zapper | Available at its current strength and reach so the first guarded socket can be cleared immediately. | **Steadier coil · 4 Parts** gives 10% more bolt reach. **Fast reset · 8 Parts** reduces the shot interval from 0.24 to 0.21 seconds. |
| Lane Fence Zapper | Locked. The first field briefing points Daisy to **B** for a Seed Spitter and explains that the zapper works inside relays. | **Field adapter · 4 Parts** enables a single-target bolt dealing 3 damage every 0.90 seconds with 100 world units of reach. **Long lead · 6 Parts** extends reach to 115. **Rewound coil · 8 Parts** raises damage to 4. |

The field adapter should let Daisy rescue a runner with 3 HP left. At full health that same runner needs four hits over 2.7 seconds from the first hit, enough time for other sheep to pass. Check the fully researched weapon against a pack as well. In the relay, verify that extra reach still leaves Daisy a reason to move when a pursuer closes in. Show the active weapon and its ready state in each world. When field fire is locked, the first fire input gives a short hint naming the Field adapter.

## What the barn sells

Place the **Upgrade Table** in the home barn reached from New Game or Load Game, within walking distance of the difficulty signs. Approach and press **E**, or click the table. Offer a Daisy page and a page for each tower. Each purchase shows its Parts price, prerequisites, and the value or firing behavior it changes. Buying research spends banked Parts immediately and carries across difficulties. A new departure takes the current research into the field. Resuming a parked run uses the equipment it started with.

Each tower page offers three distinct purchases. A **blueprint** adds a model to the build menu. **Field tier research** teaches Daisy how to upgrade an individual tower with Scrap. A **base improvement** applies to every tier of that model from the start of a run. Owning the blueprint opens both research paths. Tier III requires Tier II. Each base improvement can be bought once, in either order, independently of tier research.

| Tower | Blueprint | Tier II / III research | Base improvements |
|---|---|---|---|
| Seed Spitter | Known on a fresh save | 4 / 10 Parts | +5 range for 4 Parts. +1 damage per kernel for 7 Parts. |
| Bale Lobber | 6 Parts | 6 / 10 Parts | +5 range for 4 Parts. +1 damage per impact for 7 Parts. |
| Fence Coil | 6 Parts | 6 / 10 Parts | +5 initial targeting range for 4 Parts. +1 damage per sheep struck for 7 Parts. |

For example, the current Seed Spitter has 145 range and deals 3 damage. Buying the damage improvement changes a fresh Tier I Spitter from four hits to three against a runner. Buying Tier II research instead gives Daisy the option to spend Scrap for a burst on a particularly busy road. Show these outcomes at the table alongside a firing preview so the choice is legible before purchase.

## What Daisy builds in the field

Every placement starts at Tier I. Press **B** on open powered ground to build. Within reach of a placed tower, **B** opens its field upgrade panel and highlights the selected tower. Include **Build nearby** to keep tight placements possible. Preview the proposed tier, firing pattern, range, and Scrap price before confirmation. If the tier is research-locked, name the required table purchase. Field build and upgrade panels pause the simulation.

| Tower and Scrap price to build | Tier I appearance and attack | Tier II field upgrade | Tier III field upgrade |
|---|---|---|---|
| Seed Spitter · 30 | A single chute snaps forward for each kernel. | **25 Scrap.** Twin chutes alternate a two-kernel burst. Each kernel can acquire the leading sheep. | **40 Scrap.** A side-mounted flywheel visibly spins up during sustained fire and shortens the delay between bursts. It coasts down when targets leave. |
| Bale Lobber · 45 | A wooden throwing arm lobs one bale at a marked patch of road. | **35 Scrap.** A counterweight and a wider sling throw a bound bale. Its binding bursts on impact, widening the splash circle. | **50 Scrap.** A forked cradle drops two smaller bales on adjacent patches along the target’s road. Mark both impacts during flight. Tune overlapping damage against a lone Breaker. |
| Fence Coil · 50 | A single mast sends a slowing arc through up to three nearby sheep. | **35 Scrap.** A second insulator mast allows the arc to reach a fourth sheep. Both masts flash as the chain fires. | **50 Scrap.** A broad copper winding links the masts. Its discharge extends the slow on sheep reached by the chain, with a visible spark that lasts for the slow’s duration. |

Researching Seed Spitter III and Bale Lobber II lets Daisy upgrade a Spitter twice and a Lobber once. Each purchase affects only the selected tower. It keeps its position, current HP, and firing cooldown. A wreck loses its field upgrades. A replacement begins at Tier I and benefits from that run’s research. The barn wall and second silo head stay on the field barn’s Scrap menu.

At normal camera scale, players should be able to pick out tiers from the silhouette with the game paused, then recognize the new behavior with sound muted. Use the same tower art, firing animation, and range calculation in the table preview, field panel, and battlefield. Keep footprints stable so a larger flywheel or sling fits a site the player already chose.

## Save and result behavior

- Store banked Parts and research with the player profile alongside difficulty unlocks. Store carried Parts, lane ownership, research at departure, and each placed tower’s tier in the run checkpoint.
- Commit the Scrap charge, relay ownership, and Parts payout together. Opening an unfinished relay or restoring its entry checkpoint awards nothing. On victory or farm defeat, write the bank deposit and the run’s finished state together so reopening the result cannot pay twice.
- The result screen shows Parts carried, Parts brought home, Parts lost, and the new bank balance. Give the player a direct route to the home barn.
- For a pre-progression save, preserve difficulty unlocks and best times. Let an existing active run finish with its original firing rules, build roster, and placed towers. Start its Parts counter at zero and award Parts on future captures. The next new run starts with the progression rules. Keep the game’s existing session-only fallback when browser storage is unavailable.

## Playtest and acceptance checks

| Play situation | What to verify |
|---|---|
| Fresh save, direct Easy route | Build a Spitter, win the first guarded relay, and defeat the Bellwether using only starting equipment and one lane. Watch what the player chooses to do between building and reaching the relay. |
| First purchases | A loss after three captures on one lane banks 4 of 7 Parts. The player can afford the lane adapter, Spitter II research, or a relay reach upgrade. Ask which purchase they want and what they expect it to change. |
| Lane choice | Compare a direct run with a detour to the third relay on another lane. Watch whether players notice the bonus before committing, and whether they still choose the cellar when the farm is under pressure. |
| Tower specialization | Start with Spitter III, Lobber II, and the Spitter damage improvement. Build two Spitters. Upgrade one twice and the Lobber once. Check the costs, distinct silhouettes, unchanged tier of the second Spitter, and the damage improvement on both. |
| Weapon balance | Try the wounded-runner rescue, a fresh pack with the fully researched lane gun, and a guarded socket with the base relay gun. Tune the lane shot if holding fire lets Daisy routinely abandon tower placement. |
| Checkpoint and loss | Retry a failed relay, reload a successful third capture, park and resume, replace a run, and reopen a defeat result. Verify carried and banked balances in each case, including an odd payout and a zero-capture loss. |

When tuning the defeat payout, count how many captures it takes a new player to afford their first purchase. For the third-post bonus, watch whether players change lanes to collect it. For the lane weapon, count how many full-health runners Daisy can handle alone before the barn takes a hit.
