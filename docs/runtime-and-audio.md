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

Use one versioned local save when browser storage permits it. Record a battlefield checkpoint at run start, before entering a relay, on each resolved relay outcome and when returning to the yard from the field. Store lane ownership, towers and HP, economy, farm and wall HP, barn upgrades, enemies, pending spawns, shots, timers, Daisy and any remaining stun. Save after capture ownership and reward have both been applied. Mark defeat or victory as a finished run.

Returning to the yard from an unfinished arena discards that attempt and keeps the pre-entry checkpoint. Explicitly label this choice. Load Game resumes the saved field. Closing the tab can lose play since the last checkpoint. Validate saved state before enabling the gate. If local storage is unavailable for a file opened from disk, keep the checkpoint in memory and show “Progress lasts for this session.” The game loop must still work.

## Sound

Create the Web Audio context on the first user keypress. Generate each effect from a short oscillator or filtered noise burst with a gain envelope. Give the firing bolt a dry electrical snap, the cable lock a relay click, the rejecting socket a descending buzz and the broken wall a splintering crack. Limit simultaneous repeated shots so the player can still hear a breach or a third hit. Route these voices through one effects gain control.

Music is supplied by the creator. The initial file can ship with its music slot empty and play all effects normally. To add a chosen recording, embed its bytes in the HTML and play it through a separate music gain control. Keep music silent when the slot is empty. The release has no external audio-file dependency.

Candidate recordings already present under `loop-troop/audio/music/` include `main_theme_with_moo.mp3`, `main_theme_without_intro.mp3` and `homebase_theme_jazz.mp3`. Track selection and placement are left to the creator.
