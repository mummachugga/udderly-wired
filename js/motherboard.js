'use strict';

// One health pool and a continuous collision surface across all five roads.
const chassisHalfHeight = 350;
const sweepReach = 95;
const circuitNames = ['Missiles off', 'Hatches shut', 'Halt march', 'EMP off', 'Expose processor'];
const phaseNames = ['Boot Sequence', 'System Overload', 'Critical Failure'];
const specialNames = {pound:'Ground Pound', boost:'Overclock', emp:'System Shock',
  missiles:'Target Acquired', flock:'Emergency Deployment'};
const mainframe = f => f.enemies.find(e => e.kind === 'motherboard');
const motherboardActive = f => f.diff === 3 && f.bossLane >= 0;
const overrideDuration = .65;
function deploymentStatus(f) {
  return mainframe(f)?.circuits.includes(1) ? 'Hatches shut · Reinforcements offline' :
    'Waves offline · Seal Orchard hatches';
}
const phaseThresholds = [.7, .35], phaseShieldTime = 3;
const bossPhase = e => e.hp <= phaseThresholds[1] * e.max ? 2 : e.hp <= phaseThresholds[0] * e.max ? 1 : 0;
const bossOpen = e => !e.shield && (e.exposed > 0 || bossPhase(e) === 2 || e.age % 8 >= 5);
function damageMotherboard(e, damage) {
  const next = phaseThresholds[bossPhase(e)];
  e.hp -= damage * (e.exposed > 0 ? 1.6 : bossOpen(e) ? 1 : .42);
  // Protect the new phase immediately, even from later shots in this volley.
  if (next && e.hp <= next * e.max) {
    e.hp = next * e.max;
    e.shield = phaseShieldTime;
  }
}
function targetPoint(p, e) {
  if (e.kind !== 'motherboard') return e;
  return {x:e.x, y:clamp(p.y,e.y - chassisHalfHeight,e.y + chassisHalfHeight)};
}
function startMotherboard(f, lane) {
  // The boot override bypasses combat deaths, including Scrap and assist credit.
  f.pending = [];
  f.hordes = [];
  f.event = null;
  f.penalty = 0;
  f.effects = f.effects.filter(fx => !['pulse','emp','heal'].includes(fx.kind));
  for (const sheep of f.enemies) {
    effect(f, 'override', sheep.x, sheep.y).life = overrideDuration;
  }
  f.enemies = [];
  const e = spawn(f, lane, 'motherboard', worldWidth - 48);
  Object.assign(e, {y:gateY(f), age:0, stage:0, boost:0, halt:0, exposed:0, shield:0,
    sweep:2.8, special:5, cycle:0, circuits:[], waves:[], strike:null});
  f.bossLane = lane;
  syncMusic('warning');
}
function circuitAt(f, lane, depth) {
  const boss = f.diff === 3 && f.bossLane >= 0 && mainframe(f);
  // The closest post ahead of the machine lights up as it moves west.
  return boss && !boss.circuits.includes(lane) &&
    depth === clamp(Math.floor((boss.x - sweepReach - postX(0)) / (postX(1) - postX(0))), 1, 5);
}
function overload(f, lane) {
  const e = mainframe(f);
  if (!e || e.circuits.includes(lane)) return;
  e.circuits.push(lane);
  const disable = ['missiles','flock',null,'emp',null][lane];
  if (disable && e.strike?.kind === disable) e.strike = null;
  if (lane === 1) f.pending = [];
  if (lane === 2) e.halt = 6;
  if (lane === 4) e.exposed = 10;
  sfx('shock');
  say(roadName(lane) + ' · ' + circuitNames[lane]);
  checkpoint();
}
function planStrike(f, e) {
  const choices = ['pound','boost'];
  if (e.stage) {
    if (!e.circuits.includes(3)) choices.push('emp');
    if (!e.circuits.includes(1)) choices.push('flock');
    if (!e.circuits.includes(0) && f.towers.length) choices.push('missiles');
  }
  const kind = choices[e.cycle++ % choices.length];
  const targets = kind !== 'missiles' ? [] : [...f.towers].sort((a,b) =>
    Math.abs(a.x - e.x) - Math.abs(b.x - e.x)).slice(0,3).map(t => ({x:t.x,y:t.y}));
  e.strike = {kind, targets, remaining:1.6};
  if (kind === 'pound') {
    const y = f.player.y;
    e.strike.gap = y + (y < e.y ? 88 : -88);
  }
}
function fireStrike(f, e) {
  const {kind, targets} = e.strike;
  if (kind === 'missiles') {
    for (const p of targets) {
      effect(f,'impact',p.x,p.y);
      for (const t of f.towers) if (dist(t,p) <= 32) damageTower(f,t,14);
      if (dist(f.player,p) <= 32) hitDaisy(f);
    }
  } else if (kind === 'flock') {
    if (!e.circuits.includes(1)) f.held.forEach((_, lane) => f.pending.push({
      lane, kind:'flockling', x:Math.max(gateX,e.x - 45), at:0
    }));
  } else if (kind === 'boost') e.boost = 3;
  else e.waves.push({kind, x:e.x, gap:e.strike.gap, distance:0, hit:[]});
  e.strike = null;
  e.special = [5,3.5,2][e.stage];
  sfx(kind === 'emp' ? 'shock' : 'hit');
}
function advanceMotherboard(f, e, dt) {
  e.age += dt;
  const stage = bossPhase(e);
  if (stage !== e.stage) {
    e.stage = stage;
    if (stage === 1) e.cycle = 2;
    say(stage === 2 ? 'ERROR · BOVINE RESISTANCE EXCEEDS PROJECTED PARAMETERS. RAMMING SPEED.' :
      'System Overload · Armor falling away!');
  }
  for (const k of ['boost','halt','exposed']) {
    if (k === 'exposed' && e.shield) continue;
    e[k] = Math.max(0,e[k] - dt);
  }
  if (e.shield) e.shield = e.shield <= dt + 1e-8 ? 0 : e.shield - dt;
  const rate = e.boost ? 1.4 : 1;
  if (e.strike) {
    if ((e.strike.remaining -= dt) <= 0) fireStrike(f,e);
  } else if ((e.special -= dt * rate) <= 0) planStrike(f,e);
  for (const w of e.waves) {
    w.distance += dt * 235;
    const x = w.x - w.distance;
    if (w.kind === 'pound') {
      if (!w.hit.length && Math.abs(f.player.y - w.gap) > 40 && Math.abs(f.player.x - x) <= 10) {
        hitDaisy(f);
        w.hit.push('player');
      }
    } else for (const t of f.towers) if (Math.abs(t.x - x) <= 10 && !w.hit.includes(t.id)) {
      disableTower(t,4);
      w.hit.push(t.id);
    }
  }
  e.waves = e.waves.filter(w => w.distance < 470 && w.x > w.distance);
  if ((e.sweep -= dt * rate) <= 0) {
    for (const t of f.towers) if (Math.abs(t.x-e.x) <= sweepReach && Math.abs(t.y-e.y) <= chassisHalfHeight) {
      damageTower(f,t,20);
    }
    for (const b of [...f.fences]) if (Math.abs(postX(b.depth)-e.x) <= sweepReach) strikeFence(f,e,b);
    if (e.x <= gateX) breach(f,e);
    e.sweep = [3.2,2.6,1.9][stage];
    e.lastSwing = e.age;
    sfx('hit');
  }
  if (!e.halt) e.x = Math.max(gateX,e.x - sheepStats[e.kind][1] * [1,1.35,2][stage] * rate * dt);
}
