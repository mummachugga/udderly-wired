# Runtime and audio

Ship `index.html` with `js/`, `assets/logo.png` and `music/`. The HTML contains the CSS and embedded images. All file paths are relative to the page so the game runs from disk and under a GitHub Pages project URL.

## Script order

The classic scripts in [index.html](../index.html) use `defer` to run in document order after the page is parsed. They share one global scope. Keep [core.js](../js/core.js) first for shared state and helpers, and [game.js](../js/game.js) last to restore the checkpoint, initialize audio and start the animation loop.

| Area | Files in [js/](../js/) |
|---|---|
| Opening, input and menus | `opening.js`, `controls.js`, `menus.js`, `hud.js` |
| Movement, lane defense and relay capture | `player.js`, `field.js`, `arena.js` |
| Tower placement, upgrades and research | `building.js`, `research.js` |
| Canvas artwork and scenes | `drawing.js`, `draw-yard.js`, `draw-field.js`, `draw-arena.js` |
| Checkpoints, preferences and sound | `save.js`, `audio.js` |

## Clocks and state ownership

Use one input router and one animation loop. A top-level mode chooses which simulation receives each fixed update. Drawing the dimmed battlefield behind the enclosure reads the frozen world. The simulation owns countdowns, including wave spawns, projectiles, income, cooldowns, grace periods and stun.

| Active mode | What advances |
|---|---|
| Staging Yard | Yard movement, proximity and gate animation |
| Battlefield | Daisy, waves, towers, projectiles, income, wall/farm damage and stun |
| Capture | Arena movement, cable, guards, pursuer, hits and arena effects |
| Panel, pause, hidden window or result | Only presentation and menu input |

Opening a relay allocates temporary arena state and keeps the live battlefield in memory. On return, apply one outcome and discard the arena. Reset the frame-time accumulator when changing modes, restoring focus or resuming. Discard elapsed inactive time so sheep cannot jump ahead after a long capture. Give pause/resume precedence over firing and interactions.

## Checkpoints

Use one versioned local save when browser storage permits it. Record a battlefield checkpoint at run start, before entering a relay, on each resolved relay outcome and when returning to the yard from the field. Store lane ownership, towers and HP, economy, farm and wall HP, barn upgrades, enemies, pending spawns, shots, timers, Daisy and any remaining stun. Save after lane ownership and the Scrap charge have both been applied. Mark defeat or victory as a finished run.

Returning to the yard from an unfinished arena discards that attempt and keeps the pre-entry checkpoint. Explicitly label this choice. Load Game opens the home barn. Validate the checkpoint before showing its Resume sign. Closing the tab can lose play since the last checkpoint. If local storage is unavailable for a file opened from disk, keep the checkpoint in memory and show “Progress lasts for this session.” The game loop must still work.

## Sound

Create the Web Audio context on the first user keypress. Generate each effect from a short oscillator or filtered noise burst with a gain envelope. Give the firing bolt a dry electrical snap, the cable lock a relay click, the rejecting socket a descending buzz and the broken wall a splintering crack. Limit simultaneous repeated shots so the player can still hear a breach or a third hit. Route these voices through one effects gain control.

The `musicTracks` table in [audio.js](../js/audio.js) maps each scene to a recording in `music/`. The browser's audio player handles music playback and volume. The opening theme starts on load when the browser permits autoplay and on first input otherwise.

| Game state | Recording |
|---|---|
| Initial game load | `main_theme_with_moo.mp3`, played once |
| Yard after the opening recording ends, after closing New Game or Load Game, or after returning from a level | `main_theme_without_intro.mp3`, looped |
| New Game selection and pre-level briefing, including Load Game | `homebase_theme_jazz.mp3` |
| Easy battlefield and relay enclosures | `easy.mp3`, looped |
| Medium battlefield and relay enclosures | `mid.mp3`, looped |
| Hard battlefield and relay enclosures | `hard.mp3`, looped |
| Victory | `level_complete.mp3`, played once |

All effects are generated. If a recording is missing, the game remains playable.
