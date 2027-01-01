'use strict';

function startingGear(f) {
  return {
    drops: [], batterySpent: false, chuckSpent: false, chuck: null,
    charges: owns(f, 'dash') ? stat(f, 'double') : 0,
    recharge: 0, dashTime: 0, dx: 0, dy: 0, boostCD: 0
  };
}
function dash() {
  const f = field, p = (arena || f).player;
  if (!f.charges || f.dashTime || f.stun || panel) return;
  const {x, y} = movement();
  const length = Math.hypot(x,y);
  f.dx = length ? x / length : p.faceX ?? p.ax;
  f.dy = length ? y / length : p.faceY ?? p.ay;
  f.charges--;
  if (!f.recharge) f.recharge = stat(f,'quick');
  f.dashTime = stat(f,'stride');
  sfx('dash');
}
function advanceDash(f, dt) {
  f.dashTime = Math.max(0, f.dashTime - dt);
  if (f.dashTime < 1e-8) f.dashTime = 0;
  if (!f.recharge) return;
  f.recharge -= dt;
  if (f.recharge < 1e-8) {
    f.charges++;
    f.recharge = f.charges < stat(f,'double') ? stat(f,'quick') : 0;
  }
}
const scrapCap = 750, killScrap = 4, hordeScrap = 2, hordeBonus = 16;
function dropScrap(f, e) {
  const value = e.fromHorde ? hordeScrap : killScrap;
  const pile = closest(e, f.drops.filter(d => !d.pulling), 18);
  if (pile) {
    pile.value += value;
    pile.age = 0;
  } else f.drops.push({x: e.x, y: e.y, value, age: 0});
}
function collectScrap(f, dt) {
  const radius = owns(f,'magnet') ? stat(f,'pull') : 32;
  f.drops = f.drops.filter(d => {
    d.age += dt;
    if (f.scrap >= scrapCap) {
      d.pulling = false;
      return true;
    }
    if (!f.hits) return true;
    if (dist(d, f.player) <= radius) d.pulling = true;
    if (!d.pulling) return true;
    stepTo(d, f.player.x, f.player.y, 540, dt);
    if (dist(d, f.player) > 1) return true;
    const value = Math.min(d.value, scrapCap - f.scrap);
    f.scrap += value;
    d.value -= value;
    d.pulling = false;
    f.effects.push({kind: 'credit', value, life: .65, x: d.x, y: d.y, tx: d.x, ty: d.y});
    sfx('scrap');
    return d.value > 0;
  });
}
function chuckTarget() {
  const p = field.player;
  if (chuckAim) return chuckAim;
  if (aimInput === 'mouse' && pointer) {
    const c = camera();
    return {x: clamp(pointer.x + c.x, 0, worldWidth), y: clamp(pointer.y + c.y, 0, fieldHeight(field))};
  }
  return {x: clamp(p.x + p.ax * 140, 0, worldWidth), y: clamp(p.y + p.ay * 140, 0, fieldHeight(field))};
}
function boostTargets(f) {
  return f.towers.filter(t => t.hp > 0 && !towerOffline(f,t) && dist(t, f.player) <= stat(f,'circuit'));
}
function ability(key) {
  const f = field;
  if (panel || mode !== 'field' || f.stun || !owns(f,key)) return;
  if (key === 'chuck' ? f.chuckSpent : f.boostCD) return;
  if (previewAbility !== key) {
    previewAbility = key;
    chuckAim = null;
    if (touchUI) aimInput = 'keys';
    noticeTime = 0;
    return;
  }
  previewAbility = '';
  if (key === 'chuck') {
    f.chuckSpent = true;
    f.chuck = {...chuckTarget(), from: {x: f.player.x, y: f.player.y}, flight: .45, remaining: 8};
    queueStory('throw' + ++profile.counts.throws);
    checkpoint();
    playCluck();
  } else {
    const targets = boostTargets(f);
    if (!targets.length) return say('No working turrets in range. Overclock is ready.');
    for (const t of targets) t.boost = stat(f,'reserve');
    f.boostCD = stat(f,'rapid');
    sfx('lock');
  }
}
function advanceChuck(f, dt) {
  const c = f.chuck;
  if (!c) return;
  if (c.flight > 0) {
    c.flight -= dt;
    if (c.flight > 1e-8) return;
    c.flight = 0;
    const marked = new Set();
    for (const e of f.enemies) {
      if (e.hp <= 0 || ['boss','motherboard'].includes(e.kind) || dist(c,e) > stat(f,'loud')) continue;
      marked.add(e.id);
      e.hypnotized = true;
      e.phase = 'walk';
      e.target = '';
      if (!e.cutting) e.wait = 0;
      delete e.rush;
      delete e.charge;
    }
    f.effects = f.effects.filter(e => e.kind !== 'pulse' || !marked.has(e.source));
    playCluck();
    f.saveAfterTick = true;
  } else {
    const active = c.remaining > 0;
    c.remaining -= dt;
    if (active && c.remaining <= 1e-8) {
      c.remaining = 0;
      for (const e of f.enemies) delete e.hypnotized;
    }
    if (c.remaining <= -.8) f.chuck = null;
  }
}
// Spend the distance budget on successive segments of this sheep's own road.
function followChuck(f, e, dt) {
  const goal = f.chuck.x;
  if (e.cutting || goal <= e.x) return;
  let travel = sheepStats[e.kind][1] * (e.slow ? .52 : 1) * dt;
  for (const [bend] of roads(f)[e.lane]) {
    if (bend <= e.x) continue;
    const x = Math.min(goal, bend), y = routeY(f, e.lane, x);
    const distance = Math.hypot(e.x - x, e.y - y);
    if (travel < distance) return stepTo(e, x, y, travel, 1);
    e.x = x;
    e.y = y;
    travel -= distance;
    if (x === goal) return;
  }
}

function abilityLabel(f,key) {
  if (key === 'dash') return 'Dash ' + '●'.repeat(f.charges) + '○'.repeat(stat(f,'double') - f.charges) +
    (f.recharge ? ' ' + f.recharge.toFixed(1) + 's' : '');
  if (key === 'chuck') return f.chuckSpent ? 'Chuck · ' + (f.chuck?.remaining > 0 ? Math.ceil(f.chuck.remaining) + 's' : 'Spent') :
    previewAbility === key ? 'Throw' : 'Chuck';
  return previewAbility === key ? 'Boost' : 'Overclock' + (f.boostCD ? ' ' + Math.ceil(f.boostCD) + 's' : '');
}
function batteryStatus(f) {
  return !owns(f,'battery') ? '' : 'Battery · ' + ((arena || f).rescueFlash > 0 ? 'RESCUE!' : f.batterySpent ? 'Spent' : 'Ready');
}
