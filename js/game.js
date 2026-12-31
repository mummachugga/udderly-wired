'use strict';

function tick(dt) {
  if (panel || document.hidden) return;
  if (noticeTime > 0) noticeTime -= dt;
  if (mode === 'field') fieldTick(dt);else if (mode === 'arena') arenaTick(dt);else if (mode === 'yard' || mode === 'barn') {
    yardTime += dt;
    if (fade > 0) {
      fade += dt;
      if (fade >= .65) {
        fade = 0;
        if (yard.x > W / 2) startCredits();
        else switchMode('title');
      }
      return;
    }
    const previousX = yard.x, previousY = yard.y;
    if (yardGoal) {
      stepTo(yard, yardGoal.x, yardGoal.y, 172, dt);
      if (dist(yard, yardGoal) < 1) {
        const enter = yardGoal.gate;
        yardGoal = null;
        if (enter) {
          use();
          return;
        }
      }
    } else if (mode === 'barn') move(yard, 172, dt, 156, W - 156, barnDoor.y, 386, true);
    else move(yard, 172, dt, 0, W, 162, H - 29, true);
    const stride = Math.hypot(yard.x - previousX, yard.y - previousY);
    yardWalkDistance = stride ? yardWalkDistance + stride : 0;
    if (yard.x !== previousX) yardFacing = Math.sign(yard.x - previousX);
    if (mode === 'barn') {
      tickHen(dt);
      tickBram(dt);
      return;
    }
    if (!onYardRoad(yard.y)) yard.x = clamp(yard.x, 63, W - 63);
    if (yard.x < 15 || yard.x > W - 15) fade = .001;
    for (let i = 0; i < 3; i++) {
      const dest = dist(yard, gates[i]) < 47 ? 1 : 0;
      gateOpen[i] += clamp(dest - gateOpen[i], -dt * 4, dt * 4);
    }
  }
}

function draw() {
  if (mode === 'credits') return;
  g.imageSmoothingEnabled = false;
  if (mode === 'yard' || mode === 'title') {
    drawYard();
    if (mode === 'title') {
      rect(0, 0, W, H, '#172218df');
      if (profile.motherboard) {
        rect(0,0,W,H,'#74411155');
        drawTrophy(W/2,H/2-62);
      }
      label('Udderly Wired', W / 2, H / 2 - 20, 42, profile.motherboard ? '#ffcf52' : ivory, 'center', 'Georgia');
      label(touchUI ? 'Tap to return to the yard' : 'Press Enter to return to the yard', W / 2, H / 2 + 28, 15, '#d8cb9e');
    }
  } else if (mode === 'barn') drawHomeBase();
  else if (mode === 'arena') drawArena();else drawField();
}

function loop(ms) {
  if (mode === 'opening') {
    updateOpening(ms);
    requestAnimationFrame(loop);
    return;
  }
  if (!document.hidden && !needsFocus) {
    if (!last) last = ms;
    acc += Math.min(.15, (ms - last) / 1000);
    last = ms;
    while (acc >= DT) {
      acc -= DT;
      tick(DT);
    }
    draw();
    if (panel?.demo) drawDemo(panel.demo, ms);
    if (ms - chromeTimer > 100) {
      updateChrome();
      chromeTimer = ms;
    }
  } else {
    last = 0;
    acc = 0;
  }
  requestAnimationFrame(loop);
}

readSave();
if (profile.motherboard) $('opening').classList.add('golden');
music = new Audio();
music.preload = 'auto';
music.addEventListener('ended', () => {
  if (panel?.song) selectSong('');
  else syncMusic();
});
music.addEventListener('error', () => {
  if (panel?.song && music.error) selectSong('', panel.song);
  else if (track === 'warning' && music.error) syncMusic();
});
audioLevels();
updateChrome();
requestAnimationFrame(loop);
