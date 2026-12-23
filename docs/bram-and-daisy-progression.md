# Udderly Wired — Bram, Daisy's equipment and the Lore table

**Design brief for future implementation** · Home barn, lane defense and relay encounters

The home barn gives Daisy three places to return to between runs. **Bram** sells her equipment and knows more about the farm than he admits. **Blueprints** improves what she owns and handles all tower research. The **Lore table** lets players revisit the stories they discover, including conversations they might have rushed through on the way to a battle.

This document describes proposed changes to the game. Use the rules below as the design target. Prices, radii, durations and dialogue are first-pass tuning or draft copy unless identified as fixed. Distances use game-world units, independent of screen size.

## 1. Progression at a glance

| Bram's wares | Banked Parts | Where it works | What Blueprints improves |
|---|---:|---|---|
| Field Adapter Gun | 4 | Lanes and relays | Damage, range, fire rate |
| Dash | 6 | Lanes and relays | One cooldown reduction, distance and invulnerability, second charge |
| Scrap Magnet | 6 | Lanes | Pickup radius |
| Night Vision Goggles | 6 | Lanes | Visibility radius |
| Heart Monitor | 8 | Lanes and relays | Up to three extra hearts |
| Chuck | 10 | Lanes | Hypnosis radius only |
| Overclock | 12 | Lanes | Radius, duration, cooldown |
| Emergency Battery | 12 | Lanes and relays | Hearts restored, protection time |
| Udder Chaos | 30 | Battle Field difficulty selector | None |

**Parts** are permanent purchasing power. **Scrap** is collected and spent during the current run. Lore costs nothing. A direct Easy victory currently banks 11 Parts. A player who loses after clearing the first three posts of one lane banks 4. Keep a meaningful purchase within reach after either outcome.

- Start with three hearts, the Seed Spitter, a working relay zapper and ordinary Scrap pickup. The first guarded relay must be beatable before visiting Bram.
- Bram sells each unlock once. Show owned items and point to their Blueprint upgrades. Keep Udder Chaos hidden until earned.
- At Blueprints, group equipment by item. Unowned items can show a preview and a **Visit Bram** hint. Keep tower blueprints, tiers, range and damage at this table.
- Within a named upgrade line, buy ranks in order. Independent lines can be purchased in any order. Show the current value, next value and price before purchase.
- Spend banked Parts immediately. Equipment and research apply to the next new run across difficulties. Resuming a checkpoint keeps the original loadout. Make this clear in both shops.

## 2. Bram in the home barn

Place the black sheep in the upper-left corner, opposite the Battle Field chalkboard. Give him a lantern, a crate of salvaged components and a small sign reading **NO REFUNDS. NO QUESTIONS. NO SHEARING.** He occasionally glances at the barn door. Chuck still wanders freely.

Bram is the one sheep Daisy can talk to. The Ovine Computational Dominion (OCD) cannot control him. He is dry, watchful and sometimes unexpectedly kind. Let him dodge questions without lying. His merchandise and memories should gradually suggest how well he knew Farmer Gerald.

### A visit, from first greeting to purchase

1. Daisy approaches the spotlight and presses **E**, or the player clicks or taps Bram to walk over. Bram turns toward Daisy. A speech bubble appears over his head.
2. Reveal one line over roughly a second. Hold briefly, then show a blinking continue arrow. An early press can finish revealing the line. Require a fresh press after the pause to enter the shop. Holding the button must never open the shop or buy an item.
3. On that second interaction, open **Bram's Black Market**. Dim the barn. Show a close-up portrait of Bram on the left and the wares, prices, owned states and banked Parts on the right. Highlighting an item shows its effect, usable worlds and a short remark from Bram.
4. Require a deliberate purchase action. Back or Escape closes the shop. Walking away during the greeting dismisses it. A player can hear a story without buying anything.

On phones, provide a visible continue action and tappable rows. Keep the portrait and description visible when the list scrolls. A random idle remark should never intercept a tap intended for another station.

## 3. Scrap collection is a core mechanic

Every player collects kill rewards from the battlefield, beginning on the first run. The magnet makes collection easier. It is never required.

| Source | Rule |
|---|---|
| Starting supply | Keep 60 Scrap. A Seed Spitter and the first relay together cost 55. |
| Passive income | Keep 1 Scrap per live battlefield second, credited automatically. |
| Lane kills | Replace the automatic 2 Scrap award with a visible pickup worth 2 at the sheep's death position. Kills by Daisy, towers and barn defenses count equally. |
| Relay kills | No Scrap drops. Completing a relay still awards carried Parts. |
| End of run | Uncollected Scrap disappears. It never becomes banked Parts. |

Give the pickup a short metallic bounce and a glint against the road. When Daisy comes within **32 units**, pull it into her and show a small **+2**. No button press. Credit its value exactly once, on collection. A pile of five kills should still pay 10 even if represented by one sprite.

For the first playtest, keep drops until collected or the run ends. Merge nearby drops to limit clutter. Freeze them with the battlefield during relay attempts. Save uncollected piles in the checkpoint. Preserve the existing passive income so a player stranded away from a defended lane can afford to recover.

**Scrap Magnet** expands the pickup radius from 32 to 90. **Stronger Pull I** costs 4 Parts and extends it to 130. **Stronger Pull II** costs 8 and extends it to 175. Keep the value of each drop unchanged. Test whether the player can sweep a busy junction without having to trace every bend in the road.

## 4. Equipment and Blueprint upgrades

### Field Adapter Gun

The starter relay zapper is needed to defeat guards and earn the first Parts. Bram's adapter enables lane fire and opens a shared upgrade tree that improves both weapons. Daisy gains a visible improvised gun that tracks aim, flips with her facing and recoils with each shot. Preserve the ability to fire while carrying a plug.

Keep the two existing firing profiles as starting points. Lane shots deal 3 damage every 0.90 seconds with 100 reach. Relay shots deal 4 damage every 0.24 seconds with approximately 245 reach. Here, **speed** means fire rate. Projectile travel speed stays constant.

| Upgrade | Rank I | Rank II |
|---|---|---|
| High Voltage | 5 Parts · +1 damage | 10 Parts · +2 total damage |
| Extended Barrel | 4 Parts · +15% base range | 8 Parts · +30% total base range |
| Hair Trigger | 5 Parts · +15% base fire rate | 10 Parts · +30% total base fire rate |

Calculate the firing interval by dividing the base interval by the fire-rate multiplier. Check the number of shots required against actual enemies. An 8 HP relay guard still takes two hits at 4, 5 or 6 damage. Show the real damage values in the preview.

### Dash

Daisy lowers her horns, kicks up dust and dashes in her movement direction. If stationary, use her last facing direction. Give her distinct directional dash frames, including a readable side silhouette and a short afterimage. Use **Shift** on desktop and a dedicated touch button.

Start with **one charge**, **five seconds** to recharge, and a proposed **70 units over 0.20 seconds**. Daisy is invulnerable for the entire dash. Respect map boundaries and cable length. A dash with a plug must never disconnect it, stretch it beyond its limit or skip a required socket.

| Upgrade | Parts | Fixed behavior |
|---|---:|---|
| Quick Hooves | 5 | The only cooldown upgrade. Reduce recharge from 5 seconds to **4 seconds**. |
| Extended Stride | 7 | Travel 25% farther over 0.25 seconds. Invulnerability lasts through the longer dash. |
| Double Down | 12 | Store a second charge. Each activation spends one. |

**Four seconds is the minimum recharge interval.** Use one recharge timer, restoring one missing charge at a time. Spending the second charge leaves the running timer intact. With both upgrades and both charges spent immediately, the first returns at four seconds and the second at eight. Show one indicator per charge. Carry the timer and charges between lanes and relays.

### Heart Monitor

> “Gerald wore this once. Worked perfectly until it didn't.”

Buying the monitor opens heart research. Show **Unlocks heart upgrades at Blueprints** on the purchase screen so the player understands why the first purchase leaves Daisy at three hearts.

| Upgrade | Parts | Maximum hearts |
|---|---:|---:|
| Cardiovascular I | 5 | 4 |
| Cardiovascular II | 10 | 5 |
| Cardiovascular III | 15 | 6 |

Use one shared health pool in both worlds. Preserve current health when moving between them. A normal respawn or recovery restores the run's upgraded maximum. Allow space for six hearts on desktop and mobile.

### Chuck

> **Bram** — “He's agreed to this.”
>
> **Chuck** — “Cluck?”
>
> **Bram** — “Mostly.”

Chuck is the wandering barn chicken. Use the same appearance and cluck in the field. Once per run, Daisy can throw him toward her aim point in the lane world. Show a landing marker and radius preview before committing. Canceling the preview costs nothing. Once thrown, Chuck flaps and hypnotizes nearby sheep for a proposed **eight seconds**. He cannot die and scurries away afterward.

#### How sheep follow Chuck

1. On landing, mark every living non-boss sheep inside the radius. Measure distance to Chuck when he lands. For the first playtest, use that fixed group for the entire effect.
2. Each marked sheep keeps its original lane. If it has already marched past Chuck toward the barn, reverse its travel **along that lane** until its world X coordinate equals Chuck's. Use the lane's own Y coordinate there. Stop and face Chuck.
3. Sheep already aligned stop immediately. For a sheep that would have to advance toward the barn to align, the proposed rule is to hold it in place. Chuck should never bring danger closer to the farm.
4. While hypnotized, sheep cannot attack, deal contact damage, breach the barn, swing at towers or emit Shocker pulses. Cancel windups and suppress any still-expanding pulses from the affected Shockers. Other sheep continue fighting normally.
5. Daisy and her towers can still damage the hypnotized flock. The Bellwether is completely immune. When time expires, survivors resume their normal route from their current position and begin any new attack with its usual windup.

Suppose Chuck lands at X = 900 between two lanes. A sheep at X = 780 reverses through the bends of its own road to X = 900. A sheep on another road at X = 840 does the same. They finish directly above or below Chuck, each on its own trail. Neither cuts across the grass, changes lanes at a junction or runs straight at the chicken.

| Upgrade | Parts | Hypnosis radius |
|---|---:|---:|
| Base | Included | 180 |
| Loudmouth I | 6 | 230 |
| Loudmouth II | 10 | 280 |
| Loudmouth III | 15 | 340 |

**Radius is Chuck's only upgrade.** No extra throws, duration increases or boss effects. Pause his timer during relay encounters and preserve the spent throw through retries, knockouts and checkpoint resumes.

### Overclock

Daisy sends a burst of power to nearby working turrets. Show affected towers in the preview, then animate their coils and give them a brief electric glow. This gives Daisy a reason to rush to a threatened junction.

Start with **+50% fire rate** for **5 seconds**, within **160 units**, with a **30-second cooldown**. Apply it to the towers in range at activation. They keep the boost if Daisy moves. Leave projectile damage, tower range and the barn's own weapon unchanged. If there are no valid towers, keep the ability ready.

| Upgrade | Parts | Effect |
|---|---:|---|
| Wider Circuit | 5 | Radius increases to 210. |
| Reserve Capacitor | 8 | Duration increases to 7 seconds. |
| Rapid Reset | 10 | Cooldown falls to 24 seconds. |

### Night Vision Goggles

Passively expand the area Daisy reveals in the fog. Use the same visibility boundary on the main field and minimap. Leave the barn, captured relays and tower targeting rules alone. The goggles improve local scouting while preserving Hard's darkness beyond the lit area.

| Upgrade | Parts | Daisy's reveal radius relative to normal |
|---|---:|---:|
| Base | Included | 1.25× |
| Wide Lens I | 4 | 1.50× |
| Wide Lens II | 8 | 1.75× |

### Emergency Battery

Automatically intercept the first hit that would take Daisy's last heart in either world. Flash the battery, play a defibrillator sound and restore **one heart** with **two seconds of protection**. The current relay wiring or field battle continues uninterrupted. Display a spent battery for the rest of the run.

| Upgrade | Parts | Effect |
|---|---:|---|
| Extra Cell | 6 | Restore two hearts instead of one. |
| Surge Protection | 8 | Extend protection to three seconds. |

One battery use is shared across both worlds for the entire run. Retrying a relay or reloading a checkpoint must not replenish it. A hit blocked by Dash cannot consume the battery. A battery rescue does not count as a knockout.

## 5. The secret difficulty — Udder Chaos

**The player must defeat the Bellwether on Hard after fully capturing all four lanes in that same run.** All five relays on each road must be online, for 20 total. Check this on victory. An ordinary Hard victory still requires only three completed lanes to reach the cellar.

| Result | Bram's response |
|---|---|
| Win Hard with three lanes complete | Record a normal Hard victory. Keep the item hidden. Hint that a road was left unfinished. |
| Finish all four lanes but lose the farm | No secret unlock. Completing the roads alone is insufficient. |
| Win Hard with all four lanes complete | Permanently reveal the secret item and queue Bram's special greeting. |
| Buy the item for 30 Parts | Permanently add **Udder Chaos** to Battle Field. No Blueprint upgrades. |

The qualifying victory need not be repeated if Daisy cannot afford the purchase immediately. Never combine captures from separate runs. A previous Hard victory without evidence of all four lanes does not establish eligibility. The difficulty's actual waves, rules and ending are a separate design task. Do not sell access to an unplayable mode.

## 6. Bram's dialogue

### Choosing a greeting

Record milestones as they happen, even if Daisy is away from the barn. Count field and relay knockouts separately from farm defeats. Record the source of a lethal hit so a Shocker line can fire correctly. Use one greeting per interaction, with the introduction first, then major story discoveries, specific events, general milestones and finally a random remark.

Keep pending lines until heard. If a Shocker causes Daisy's fifth knockout, Bram can respond to the Shocker first and mention the fifth knockout on a later visit. Mark a line heard once its full text appears. Do not require a purchase. Avoid immediate repeats.

### Draft milestone lines

| Trigger | Bram says | Lore entry, if any |
|---|---|---|
| First conversation | “Before you ask, yes. I'm a sheep. No. I'm not one of them.” | The Black Sheep |
| First purchase | “Pleasure doing business with someone who still has free will.” | Free Will |
| First relay captured | “You heard it when you connected that cable, didn't you?” | Something on the Wire |
| First knockout | “Well. That looked expensive.” | — |
| Five knockouts | “Have you considered a less physical profession?” | — |
| Ten knockouts | “I'm beginning to understand why Gerald bought insurance.” | — |
| First knockout from a Shocker pulse | “Wool. Static electricity. Honestly, the warning signs were there.” | — |
| Five farm defeats | “How attached are you to this particular barn?” | — |
| First Horde released | “They weren't always this organized. That's what worries me.” | A Change in the Flock |
| First throw of Chuck | “I told him it was a flying lesson.” | — |
| Tenth throw of Chuck across runs | “He's retained legal counsel.” | — |
| First Easy victory | “You beat the Bellwether? Interesting. There was only supposed to be one.” | The First Bellwether |
| First Medium victory | “Gerald made backups.” | Backups |
| First three-lane Hard victory, if the secret is still hidden | “Three roads got you into the cellar. Ever wonder what the fourth one powers?” | The Fourth Road |
| Qualifying four-lane Hard victory | “All four lines are live. I haven't heard that sound since Gerald connected me.” | The First Connection |
| Highlight Udder Chaos | “You were never supposed to find this.” | — |
| Own every item | “You've bought everything I can sell you. There's still something I owe you.” | A Debt Unpaid |

If the first Hard victory qualifies immediately, skip the three-lane hint. Make **The Fourth Road** available through the qualifying conversation too, so a thorough player can complete the archive without deliberately winning with fewer lanes.

### Idle remarks

Let Bram speak occasionally **without the player interacting**. Try a random interval of 25–55 seconds of active barn time. Show a short bubble for about three seconds. Pause the timer while a menu, greeting, other speech bubble or transition is active. An interaction immediately takes priority. Idle remarks never open the store or consume queued milestones.

- “I don't sleep. I count cattle.”
- “Black wool. Occupational hazard.”
- “The chicken knows.”
- “Stop looking at the cellar door.”
- “I accept Parts. I no longer accept promises.”
- “Gerald wasn't always a farmer.”
- “Sometimes I still hear the startup sound.”
- “If anyone asks, you bought this somewhere else.”

Shuffle the pool and avoid consecutive repeats. Gate revealing remarks by story progress. Keep essential clues in deliberate conversations so players never need to wait in the barn for a random line.

## 7. The Lore table

Give the barn a dedicated, always-accessible **Lore** station. A small writing table with an open ledger, loose wire and Gerald's pencil would distinguish it from the engineering bench. Keep it clear of the doorway, Chuck's walking space and the other interaction zones.

**Start completely empty.** No locked row names, secret silhouettes, completion denominator or spoilers. The open ledger can say *“Nothing recorded yet. Talk to Bram or explore the farm.”* As discoveries accumulate, add visible pages to the book.

- A gameplay discovery queues the relevant conversation. A story entry tied to Bram is added when the player hears the full line. A standalone discovery, such as a cellar record, can add its own entry immediately.
- Briefly show **New Lore · [title]** and place a small unread marker on the table. Never interrupt combat to open it.
- Each entry has a title, source, original quote or document, and an optional short observation from Daisy. Separate what Daisy knows from what she suspects.
- Let players browse, reread and back out freely. Mark an entry read when opened. Use stable entry identifiers so repeat encounters never duplicate a page. Ordinary jokes can stay out of the ledger.
- Preserve entries and unread state across defeats, new runs, difficulty changes and checkpoint replacements. Rereading a page never triggers a second reward.

### Example unlocked page

> **Something on the Wire**
>
> *Bram · After Daisy's first relay capture*
>
> “You heard it when you connected that cable, didn't you?”
>
> *Daisy's note — I thought the buzzing was coming from the reel. I unplugged it. The buzzing kept going.*

### Story direction for the writer

The proposed mystery is that Bram was the first sheep Gerald connected to the machine. Early conversations establish his independence. Later ones reveal his knowledge of the network, the backups and his memory of the first connection. A future Udder Chaos discovery could identify **OVINE UNIT 000**. Keep that reveal out of the starting ledger and leave Bram's motives open.

## 8. Controls, saves and compatibility

- Keep existing movement, aim, fire, build and interaction controls. Suggested bindings are **Shift** for Dash, **C** to aim Chuck and **R** for Overclock. Give each unlocked active ability a distinct touch control. Hide lane-only actions in relays. Passive gear needs no buttons.
- Show available dash charges, remaining cooldowns, Chuck's availability and battery status. Ensure six hearts, the movement stick and fire control remain readable together on a phone.
- Store equipment ownership, research, milestone counts, pending conversations, heard dialogue, Lore entries and secret eligibility in the permanent profile. Store equipment at departure, combat timers, spent abilities and uncollected Scrap with the run.
- Preserve existing purchases. Map the old Field adapter to Bram's gun. For separate legacy weapon upgrades, either retain equivalent benefits or refund their original Parts once when replacing them with shared ranks. Never make an existing player buy the same unlock twice.
- Protect one-use effects against checkpoint exploits. A relay-entry rollback must preserve a spent battery. A resumed throw must preserve the remaining hypnosis time and affected sheep. Freeze lane-only timers while in relays and all gameplay timers while paused.

## 9. Playtest checklist

- [ ] A fresh player can shoot relay guards, clear the first post and collect Scrap without purchasing equipment. The Lore table is empty before the first discovery.
- [ ] A tower kill leaves 2 Scrap on the road. Walking over it pays once. A save and resume neither duplicates nor erases the reward. The magnet attracts the same value from farther away.
- [ ] Check first-tower timing, second-relay affordability and unattended lanes after switching to physical drops. Watch for players forced to abandon the front merely to collect old Scrap.
- [ ] Two upgraded dashes spent together recover at four and eight seconds. There is no three-second rank. Dashing into a Shocker ring consumes neither a heart nor the battery.
- [ ] Throw Chuck between two bending roads. Sheep reverse on their own trails, stop at the correct X, cease all attacks and remain valid tower targets. The Bellwether marches normally.
- [ ] Verify Overclock at a junction, goggles in Hard fog and battery recovery on the last heart inside a relay. Retry and resume without restoring a spent ability.
- [ ] Verify the Hard victory condition with three lanes, four lanes, a failed four-lane run and a later purchase after saving enough Parts.
- [ ] A Shocker knockout and a numerical milestone survive the same run. Hearing one leaves the other pending. A story page remains accessible after closing the shop without buying anything.
- [ ] Check greeting timing, speech bubble overlap, the shop portrait, six hearts and the Lore ledger with keyboard, mouse and mobile touch.

## 10. Decisions still open

The proposed prices and secondary stats need playtesting. In particular, test Chuck's fixed group against a version where newcomers inside the radius also become hypnotized. Keep the path, attack suppression and boss immunity rules in either version.

**Cable Extender** remains an optional relay-specific idea from the earlier discussion. Test it separately before adding it to Bram's stock. The current 187-unit cable limit helps define the wiring puzzles. A longer cable could remove the need to plan a route around guards.
