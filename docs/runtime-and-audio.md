# Runtime and audio

Ship `index.html` with `js/`, `assets/` and `music/`. The HTML contains the CSS and embedded images. All file paths are relative to the page so the game runs from disk and under a GitHub Pages project URL.

## Script order

The classic scripts in [index.html](../index.html) use `defer` to run in document order after the page is parsed. They share one global scope. Keep [core.js](../js/core.js) first for shared state and helpers, and [game.js](../js/game.js) last to restore the checkpoint, initialize audio and start the animation loop.

| Area | Files in [js/](../js/) |
|---|---|
| Opening, input and menus | `opening.js`, `controls.js`, `menus.js`, `hud.js`, `touch.js`, `story.js` |
| Movement, lane defense and relay capture | `player.js`, `field.js`, `arena.js`, `abilities.js` |
| Tower placement, upgrades and research | `building.js`, `research.js` |
| Canvas artwork and scenes | `drawing.js`, `draw-gear.js`, `hen.js`, `draw-yard.js`, `draw-field.js`, `draw-arena.js` |
| Checkpoints, preferences and sound | `save.js`, `audio.js` |

## Clocks and state ownership

The opening starts on player input. Its ten-second timer waits for the title art and logo to finish loading and pauses while the window is hidden or unfocused. If the logo fails to load, the studio name appears in its place.

After the opening, one animation loop advances the active scene in steps of 1/60 second. The field clock tracks the time used for personal bests. It includes field stuns and excludes wiring, menus and pauses.

| Active mode | What advances |
|---|---|
| Staging Yard and home barn | Daisy’s movement, interaction prompts and yard gate animation |
| Battlefield | Daisy, waves, towers, projectiles, income, wall/farm damage and stun |
| Relay enclosure | Movement, wiring, guards, pursuer, hits and relay projectiles |
| Open panel or result | Menu input and presentation, including tower previews |

Entering a relay keeps the live battlefield in memory. The renderer draws the frozen field behind the enclosure. Success or failure applies one outcome and discards the arena. Losing focus clears held inputs and pauses an active fight. The loop discards inactive time so sheep cannot jump ahead when focus returns.

## Checkpoints

The browser stores one versioned checkpoint with the player’s banked Parts and research. A run includes the road seed, powered posts, tower positions and tiers, departure research, carried Parts, Scrap, farm and wall HP, barn upgrades, enemies, pending spawns, shots, timers and Daisy’s state. Difficulty wins, best times and sound preferences use separate storage entries.

The game saves at run start, before relay entry, after success or failure and when returning home or to the yard from the field. Purchases, conversations and ledger reads update the profile without changing a parked run’s equipment. The run tracks drops, cooldowns, the active flock and spent abilities. Chuck saves on throw and landing. A battery rescue in a relay updates the saved field immediately so discarding the attempt cannot recharge it. Victory and defeat save the final deposit and mark the run finished.

Leaving during wiring discards the attempt and preserves the pre-entry checkpoint. **Load Game** opens the home barn. The **Battle Field** board offers **Resume** only for a valid, unfinished checkpoint. Closing the tab can lose play since the last save. If storage is unavailable, the game keeps progress in memory and displays “Progress lasts for this session.”

## Sound

The first keypress or pointer interaction starts Web Audio for effects. Each effect uses an oscillator with a short pitch sweep and volume envelope. A shared gain control sets effects volume. Zaps are limited to one sound every 90 milliseconds.

The `musicTracks` table in [audio.js](../js/audio.js) maps each scene to a recording in `music/`. The browser's audio player handles music playback and volume. The opening theme starts on load when the browser permits autoplay and on first input otherwise.

| Game state | Recording |
|---|---|
| Initial game load | `main_theme_with_moo.mp3`, played once |
| Yard and resting screen after the opening track ends, or after returning from the barn or a run | `main_theme_without_intro.mp3`, looped |
| Home barn, Blueprints and pre-level briefing | `homebase_theme_jazz.mp3`, looped |
| Easy battlefield and relay enclosures | `easy.mp3`, looped |
| Medium battlefield and relay enclosures | `mid.mp3`, looped |
| Hard battlefield and relay enclosures | `hard.mp3`, looped |
| Victory | `level_complete.mp3`, played once |
| Defeat | Music stops |

Mute, loss of focus and the pause menu suspend music. If a recording is missing, the game remains playable.
