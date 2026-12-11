# Single-file runtime and audio

The release artifact is `udderly-wired/index.html`. Inline the CSS, JavaScript, balance tables, arena layouts and any embedded media. Render scenery, Daisy, sheep, towers and wires with Canvas 2D shapes or inline sprite data. Use system fonts. Opening a copied file from disk with the network disconnected must be sufficient to play.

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

The release embeds five creator-supplied recordings from `loop-troop/audio/music/`. Music has its own volume control. The opening theme starts on load when the browser permits autoplay and on first input otherwise.

| Game state | Recording |
|---|---|
| Initial game load | `main_theme_with_moo.mp3`, played once |
| Yard after the opening recording ends, after closing New Game or Load Game, or after returning from a level | `main_theme_without_intro.mp3`, looped |
| New Game selection and pre-level briefing, including Load Game | `homebase_theme_jazz.mp3` |
| Battlefield and relay enclosures | `level_tracks/tutorial_0.mp3` |
| Victory | `level_tracks/level_complete.mp3`, played once |

All effects are generated. Removing a recording from the embedded music bank leaves its state silent and the game playable.
