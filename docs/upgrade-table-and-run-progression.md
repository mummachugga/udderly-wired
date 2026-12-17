# The Upgrade Table and run progression

Daisy starts with a Seed Spitter blueprint and a working relay zapper. In the field, she can place a tower to defend the barn while she walks east. Inside a relay, she can fire while carrying a plug. Captures earn Parts for permanent upgrades.

The balance goal is a first Easy victory with the starting equipment and one completed lane. The [playtest checks](#playtest-and-acceptance-checks) explore when players find it worthwhile to take a detour for more Parts.

## What a capture is worth

**Scrap** pays for this run’s towers, field upgrades, barn defenses, and relay captures. Daisy starts with 60. A Seed Spitter costs 30 and the first relay costs 25, leaving 5 after both. **Parts** buy permanent research at the home barn. The field HUD shows carried Parts beside Scrap, and the Upgrade Table shows the banked balance.

| Event | Parts payout |
|---|---|
| Complete a relay | Add 2 carried Parts when the final socket latches. Each relay pays once per run. |
| Complete every third relay on the same lane | Add 1 extra Part. Each current lane has five relays, so the third pays 3 and the others pay 2 each. |
| Defeat the Bellwether | Bank all carried Parts. |
| Farm falls | Bank 50% of carried Parts, rounded up. Previously banked Parts and purchased research are safe. |
| Lose a relay attempt | Gain no Parts. Keep all earlier captures, carried Parts and Scrap. Daisy is stunned for five seconds. |
| Return home or to the yard and resume | Carried Parts stay with the checkpoint. Starting a replacement run forfeits them. The confirmation shows how many are at stake. |

Each lane tracks completed posts separately. For example, North 1, Orchard 1 and North 2 earn 6 Parts together. North 3 adds 3 for a total of 9. Victory banks 9 and defeat banks 5. The third post’s prompt reads **Rewire North 3 · 45 Scrap · 2 + 1 bonus Parts**.

A direct Easy victory earns 11 Parts from five posts. Taking three posts on the second lane brings that to 18. The player can weigh those 7 extra Parts against the Scrap cost and the risk of losing the farm while still in the field. The cellar still opens after one completed lane on Easy, two on Medium, and three on Hard.

## Daisy’s two weapon paths

Relay and lane shots have separate research paths. Both use the same aiming controls and hit the first target in the bolt’s path. The display shows whether the active weapon is locked, ready or cooling down.

| Weapon | Fresh save | Upgrade Table purchases, in order |
|---|---|---|
| Relay Fence Zapper | Available immediately. Deals 4 damage every 0.24 seconds. | **Steadier coil · 4 Parts** gives 10% more bolt reach. **Fast reset · 8 Parts** reduces the shot interval to 0.21 seconds. |
| Lane Fence Zapper | Locked until Daisy buys the Field adapter and starts a new run. | **Field adapter · 4 Parts** enables a bolt dealing 3 damage every 0.90 seconds with 100 units of reach. **Long lead · 6 Parts** extends reach to 115. **Rewound coil · 8 Parts** raises damage to 4. |

On a new run with only the Field adapter, a single shot can stop a runner with 3 HP left. A full-health runner takes four hits, about 2.7 seconds from the first hit. With Rewound coil, three hits suffice. When lane fire is locked, the first attempt to shoot gives a hint about the Field adapter.

## What the barn sells

Enter the home barn through **New Game** or **Load Game**. Click the **Upgrade Table** or press **E** beside it. Choose Daisy or a tower to see prices, prerequisites and effects. Purchases spend banked Parts immediately and carry across difficulties. They apply to the next new run. A resumed run keeps its original equipment.

Each tower page has five entries. Its **blueprint** unlocks the model. **Tier II** and **Tier III** unlock individual field upgrades, in order. **Longer reach** and **Extra damage** apply to every tier and can be bought in either order once the blueprint is known.

| Tower | Blueprint | Tier II / III research | Base improvements |
|---|---|---|---|
| Seed Spitter | Known on a fresh save | 4 / 10 Parts | +5 range for 4 Parts. +1 damage per kernel for 7 Parts. |
| Bale Lobber | 6 Parts | 6 / 10 Parts | +5 range for 4 Parts. +1 damage per impact for 7 Parts. |
| Fence Coil | 6 Parts | 6 / 10 Parts | +5 initial targeting range for 4 Parts. +1 damage per sheep struck for 7 Parts. |

A Tier I Seed Spitter has 145 range and deals 3 damage per kernel. Extra damage brings the hit count against a full-health runner down from four to three. Tier II research lets Daisy spend Scrap on a two-kernel burst at a particular tower. The table previews the firing pattern, damage and range.

## What Daisy builds in the field

Press **B** on powered ground to build a Tier I tower. Near a tower, **B** opens its upgrade panel instead. Check the next tier’s firing pattern, range, price and research requirements, or choose **Build nearby** to place a separate tower at Daisy’s feet. Both panels pause the field.

| Tower and Scrap price to build | Tier I appearance and attack | Tier II field upgrade | Tier III field upgrade |
|---|---|---|---|
| Seed Spitter · 30 | A single chute snaps forward for each kernel. | **25 Scrap.** Twin chutes alternate a two-kernel burst. Each kernel can acquire the leading sheep. | **40 Scrap.** A side-mounted flywheel visibly spins up during sustained fire and shortens the delay between bursts. It coasts down when targets leave. |
| Bale Lobber · 45 | A bale lands after 0.7 seconds for 11 damage in a radius of 40. | **35 Scrap.** A bound bale widens the radius to 55. | **50 Scrap.** Twin bales land on adjacent patches. Each deals 8 damage in a radius of 40. An enemy in the overlap can take both hits. |
| Fence Coil · 50 | An arc hits up to three sheep and slows them for 1.1 seconds. | **35 Scrap.** Twin masts chain through up to four sheep. | **50 Scrap.** Copper windings extend the slow to 1.7 seconds. |

Researching Seed Spitter III and Bale Lobber II lets Daisy upgrade a Spitter twice and a Lobber once. Each purchase affects only the selected tower. It keeps its position, current HP, and firing cooldown. A wreck loses its field upgrades. A replacement begins at Tier I and benefits from that run’s research. The barn wall and second silo head stay on the field barn’s Scrap menu.

The Upgrade Table and field upgrade panel use the same tower artwork and attack logic as the battlefield. The build preview highlights the sections of road within range.

## Save and result behavior

- The profile stores banked Parts and research. The checkpoint stores carried Parts, lane ownership, research at departure and each placed tower’s tier. Difficulty unlocks and personal bests persist separately.
- A successful relay saves the Scrap charge, relay ownership and Parts reward together. Starting an attempt earns nothing. Victory and defeat save the bank deposit and finished run together so reloading cannot pay twice.
- The result screen lists Parts carried, banked and lost, plus the new bank balance. **Visit Upgrade Table** opens research directly.
- Checkpoints from versions 1–3 keep the original firing rules and all three blueprints for that run. Existing towers resume at Tier I and carried Parts start at zero. Further captures earn Parts. The next new run uses the current research system.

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
