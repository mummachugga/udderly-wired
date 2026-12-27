'use strict';

const hitGrace = 1.6;
function hitDaisy(state, source = 'contact') {
  if (!state.hits || state.grace > 0 || field.dashTime) return;
  if (state.hits === 1 && owns(field,'battery') && !field.batterySpent) {
    field.batterySpent = true;
    state.hits = stat(field,'cell');
    state.grace = stat(field,'surge');
    state.rescueFlash = .6;
    sfx('rescue');
    // Keep the relay entrance position and health on rollback, but spend the cell now.
    if (state === arena) checkpoint();
    else field.saveAfterTick = true;
    return;
  }
  state.hits--;
  state.grace = state.hits ? hitGrace : 0;
  if (!state.hits) {
    recordKnockout(state === arena, source);
    if (state === field) field.saveAfterTick = true;
  }
  sfx('hit');
}

const freshPlayer = (x, y, ax = 1, ay = 0) => ({
  x,
  y,
  ax,
  ay,
  cd: 0
});

function movement(arrows = false) {
  let x = +keys.has('KeyD') - +keys.has('KeyA'),
    y = +keys.has('KeyS') - +keys.has('KeyW');
  if (arrows) {
    x += +keys.has('ArrowRight') - +keys.has('ArrowLeft');
    y += +keys.has('ArrowDown') - +keys.has('ArrowUp');
  }
  x += moveStick.x;
  y += moveStick.y;
  return {x, y};
}
function move(p, speed, dt, x1, x2, y1, y2, arrows = false) {
  let {x,y} = movement(arrows);
  if (!arrows && field.dashTime) {
    x = field.dx;
    y = field.dy;
    speed = 350;
    dt = Math.min(dt, field.dashTime);
  }
  const length = Math.hypot(x,y);
  const n = Math.max(1,length);
  if (!arrows && length) {
    p.faceX = x / length;
    p.faceY = y / length;
  }
  if (x || y) {
    p.x = clamp(p.x + x / n * speed * dt, x1, x2);
    p.y = clamp(p.y + y / n * speed * dt, y1, y2);
  }
}

function aim(p) {
  let dx, dy;
  if (aimInput === 'stick') {
    dx = fireStick.x;
    dy = fireStick.y;
  } else if (aimInput === 'mouse' && pointer) {
    const offset = mode === 'field' ? camera() : {
      x: -box.x,
      y: -box.y
    };
    dx = pointer.x + offset.x - p.x;
    dy = pointer.y + offset.y - p.y;
  } else {
    dx = +keys.has('ArrowRight') - +keys.has('ArrowLeft');
    dy = +keys.has('ArrowDown') - +keys.has('ArrowUp');
  }
  const n = Math.hypot(dx, dy);
  if (n) {
    p.ax = dx / n;
    p.ay = dy / n;
  }
}
function fire(state, overflow = 0) {
  const p = state.player;
  if (previewAbility || p.cd > 0 || state === field && field.stun > 0) return;
  const weapon = zapper(field, state === arena);
  if (!weapon) {
    if (!field.fireHint) say('Lane fire needs the Field Adapter Gun from Bram. ' + (touchUI ? 'Tap Build to place a turret.' : 'Press B to build.'));
    field.fireHint = true;
    return;
  }
  aim(p);
  p.cd = weapon.period - overflow;
  state.shots.push({
    x: p.x,
    y: p.y,
    vx: p.ax * 480,
    vy: p.ay * 480,
    life: weapon.life
  });
  sfx('zap');
}
function aimAndFire(state, dt) {
  state.rescueFlash = Math.max(0, (state.rescueFlash || 0) - dt);
  // Carry the fractional frame into repeated shots so upgrades retain their rate.
  const cd = state.player.cd;
  const overflow = cd > 0 ? Math.max(0, dt - cd) : 0;
  state.player.cd = cd <= dt + 1e-8 ? 0 : cd - dt;
  aim(state.player);
  if (keys.has('Space') || fireStick.id !== null || firePointer !== null && (mode === 'field' || inArena(pointer))) fire(state, overflow);
}
function bolts(state, targets, dt, onHit) {
  state.shots = state.shots.filter(s => {
    const travel = Math.min(s.life, dt);
    const dx = s.vx * travel,
      dy = s.vy * travel;
    let first = null,
      near = 2;
    for (const t of targets) {
      if (t.hp <= 0 || t.arrive > 0) continue;
      const point = targetPoint(s,t);
      const u = clamp(((point.x - s.x) * dx + (point.y - s.y) * dy) / (dx * dx + dy * dy), 0, 1);
      if (u < near && Math.hypot(s.x + dx * u - point.x, s.y + dy * u - point.y) < (t.kind === 'boss' ? 23 : 13)) {
        first = t;
        near = u;
      }
    }
    s.x += dx;
    s.y += dy;
    s.life -= dt;
    if (first) {
      onHit(first);
      return false;
    }
    return s.life > 0;
  });
}
