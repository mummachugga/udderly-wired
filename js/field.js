'use strict';

const worldWidth = 1950,
  roadY = i => 122 + i * 145,
  postX = d => 205 + d * 305,
  roadName = i => ['North', 'Orchard', 'Mill', 'South', 'Creek'][i];
const gateX = 94,
  fieldHeight = f => roadY(f.diff + 1) + 115,
  gateY = f => (roadY(0) + roadY(f.diff + 1)) / 2;
const routeCache = new WeakMap();
function roads(f) {
  if (routeCache.has(f)) return routeCache.get(f);
  const rand = seeded(f.seed), center = gateY(f);
  const order = f.held.map((_, i) => i);
  const routes = order.map(() => [[gateX, center]]);
  const bend = (x, heights) => routes.forEach((path, lane) => path.push([x, heights[lane]]));
  const common = (x, y) => bend(x, routes.map(() => y));
  const crossingDepth = 2 + Math.floor(rand() * 2);
  const firstPair = rand() < .5 ? 0 : 1;
  const mergeDepth = 2 + Math.floor(rand() * 3);
  common(225 + rand() * 100, center);
  for (let depth = 1; depth <= 5; depth++) {
    if (f.diff === 1 && (depth === crossingDepth || depth === crossingDepth + 1)) {
      const pair = depth === crossingDepth ? firstPair : 1 - firstPair;
      [order[pair], order[pair + 1]] = [order[pair + 1], order[pair]];
    }
    if (f.diff === 2 && depth === mergeDepth) {
      const start = postX(depth - 1), junction = center + (rand() - .5) * 105;
      common(start + 100 + rand() * 44, junction);
      common(start + 180 + rand() * 43, junction);
    }
    bend(postX(depth), order.map(slot => roadY(slot) + Math.round((rand() - .5) * 52)));
  }
  bend(worldWidth, order.map(roadY));
  routeCache.set(f, routes);
  return routes;
}
function routeY(f, lane, x) {
  const path = roads(f)[lane];
  for (let j = 1; j < path.length; j++) {
    const [bx, by] = path[j];
    if (x <= bx) {
      const [ax, ay] = path[j - 1];
      return ay + (by - ay) * clamp((x - ax) / (bx - ax), 0, 1);
    }
  }
  return path[path.length - 1][1];
}
function laneAt(f, p = f.player) {
  let lane = 0, nearest = Infinity;
  f.held.forEach((_, i) => {
    const delta = Math.abs(p.y - routeY(f, i, p.x));
    if (delta < nearest) {
      lane = i;
      nearest = delta;
    }
  });
  return lane;
}
const done = f => f.held.filter(d => d === 5).length,
  needed = f => f.diff === 3 ? 5 : f.diff + 1;
const canCaptureRelay = (f, lane) => f.bossLane < 0 && f.held[lane] < 5;
const fenceCost = 35, fenceHP = 40;
const fenceLimit = f => owns(f, 'fencer') ? 3 : 1;
const laneFenceCount = (f, lane) => f.fences.filter(b => b.lane === lane).length;
const fenceAt = (f, lane, depth) => f.fences.find(b => b.lane === lane && b.depth === depth);

function camera() {
  const width = mode === 'field' ? canvas.width : W;
  const height = touchUI && mode === 'field' ? canvas.height - overviewHeight : H;
  return {
    x: clamp(field.player.x - width / 2, 0, worldWidth - width),
    y: clamp(field.player.y - height / 2, 0, Math.max(0, fieldHeight(field) - height))
  };
}

function fieldObjects(f) {
  const items = [{x: 74, y: gateY(f), type: 'barn'}];
  f.held.forEach((d, lane) => {
    for (let depth = 1; depth <= d; depth++) {
      const x = postX(depth);
      const type = outageAt(f,lane,depth) ? 'repair' : circuitAt(f,lane,depth) ? 'circuit' : 'fence';
      items.push({type, lane, depth, x, y: routeY(f, lane, x) - 18});
    }
    if (canCaptureRelay(f, lane)) items.push({
      type: 'post',
      lane,
      x: postX(d + 1),
      y: routeY(f, lane, postX(d + 1)) - 18
    });else if (d === 5) items.push({
      type: 'lever',
      lane,
      x: postX(5) + 95,
      y: routeY(f, lane, postX(5) + 95) - 18
    });
  });
  return items;
}

function fieldObject() {
  const spy = closest(field.player, field.enemies.filter(e => e.kind === 'saboteur' && e.hp > 0), 39);
  if (spy) return {type:'catch', lane:spy.lane, spy};
  return closest(field.player, fieldObjects(field), 39);
}
const barnSpawn = f => freshPlayer(145, gateY(f) + 38);
function newField(diff) {
  const f = {
    diff,
    parts: 0,
    defenseKills: 0,
    learned: [...profile.learned],
    seed: Math.floor(Math.random() * 0x100000000),
    player: barnSpawn({diff}),
    hits: stat(profile,'cardio'),
    ...startingGear(profile),
    grace: 0,
    respawnAtBarn: false,
    laneKnockouts: 0,
    held: Array(diff + 2).fill(0),
    // Keep the redeemed turret's ID even after it is destroyed.
    bonusIds: Array(diff + 2).fill(null),
    farm: 100,
    fences: [],
    // Older checkpoints may still have a standing barn wall.
    wall: 0,
    heads: 1,
    headCD: [0, 0],
    scrap: 60,
    stun: 0,
    time: 0,
    wave: 1,
    nextWave: 8,
    enemies: [],
    pending: [],
    hordes: [], lastHorde: -1, lastHordeSpecial: 0,
    outages: [], penalty: 0, event: null,
    shots: [],
    towers: [],
    bales: [],
    effects: [],
    bossLane: -1,
    finished: '',
    serial: 0
  };
  fillHordes(f);
  return f;
}
const sheepStats = {
  runner: [12, 62, 4, 4],
  flockling: [8, 69, 2, 2],
  breaker: [56, 39, 9, 0],
  shocker: [40, 48, 5, 5],
  armored: [44, 35, 7, 4],
  saboteur: [6, 66, 0, 0],
  vet: [24, 54, 3, 3],
  ram: [86, 44, 14, 0],
  emp: [52, 48, 6, 6],
  motherboard: [1900, 24, 20, 0],
  boss: [270, 33, 13, 0]
};
// The ring reaches past the first turret to catch close-packed defenses.
const shockTrigger = 110, shockRadius = 145, shockDuration = .55, shockDamage = 8;
const shockWave = wave => wave % 5 === 3 || wave % 5 === 0;
function waveSpawnRelay(f, lane) {
  for (let depth = f.held[lane] + 1; depth <= 5; depth++) {
    if (bonusRelay(depth)) return depth;
  }
  return null;
}
function waveSpawnX(f, lane) {
  const depth = waveSpawnRelay(f, lane);
  return depth === null ? worldWidth - 48 : postX(depth);
}
function waveOrigin(f, lane) {
  return roadName(lane) + ' ' + (waveSpawnRelay(f, lane) ?? 'end');
}
function spawn(f, lane, kind, x = waveSpawnX(f, lane)) {
  const [hp] = sheepStats[kind];
  const e = {
    id: ++f.serial,
    lane,
    kind,
    x,
    y: routeY(f, lane, x),
    hp,
    max: hp,
    wait: 0,
    slow: 0,
    flash: 0,
    phase: 'walk',
    target: '',
    open: 0
  };
  f.enemies.push(e);
  return e;
}
function wavePlan(f) {
  if (motherboardActive(f)) return [];
  const lane = (f.wave - 1) % (f.diff + 2),
    a = [{
      lane,
      kind: 'runner',
      at: 0
    }];
  if (f.wave > 1) a.push({
    lane,
    kind: 'runner',
    at: 1.3
  });
  if (f.wave > 2) for (let i = 0; i < 3; i++) a.push({
    lane,
    kind: 'flockling',
    at: 2.5 + i * .34
  });
  const assault = f.wave % 5 === 0;
  if (shockWave(f.wave)) a.push({lane, kind: 'shocker', at: 1.9});
  // Medium moves the first Breaker from wave 4 to wave 2 to make room for armor.
  const firstBreaker = f.diff === 1 ? 2 : 4;
  if (assault || f.wave === firstBreaker || (f.wave >= 6 && f.wave % 2 === 0)) a.unshift({
    lane,
    kind: 'breaker',
    at: 0
  });
  if (f.wave >= (f.diff >= 2 ? 3 : 6) || f.bossLane >= 0) a.push({
    lane: (lane + 1) % (f.diff + 2),
    kind: 'runner',
    at: 1
  });
  const tier = Math.floor(f.wave / 5);
  if (tier > 0) {
    const flank = f.diff === 0 ? lane : (lane + 1) % f.held.length;
    const pack = {lane: flank, kind: 'runner', at: 2, count: tier + (assault ? 2 : 0)};
    if (assault && f.diff >= 2) {
      // Keep the origins used for timing, even if a relay changes during the delay.
      const breaker = a.find(s => s.kind === 'breaker');
      breaker.x = waveSpawnX(f, lane);
      pack.x = waveSpawnX(f, flank);
      const gap = marchTime(f, lane, 'breaker') - marchTime(f, flank, 'runner');
      pack.at = Math.max(0, gap);
      breaker.at = Math.max(0, -gap);
    }
    a.push(pack);
  }
  extraWave(f, lane, a);
  return a;
}
function marchTime(f, lane, kind) {
  const spawnX = waveSpawnX(f, lane);
  const path = roads(f)[lane];
  let distance = 0;
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1];
    const end = Math.min(path[i][0], spawnX);
    distance += Math.hypot(end - x, routeY(f, lane, end) - y);
    if (end === spawnX) break;
  }
  return distance / sheepStats[kind][1];
}
const shotLife = .19, sentryPeriod = 1.15, baleFlight = .7;
// Space the two impacts in road distance. An x offset alone can put both
// patches outside the blast radius on steep merges.
function baleImpact(f, target, aim, offset) {
  if (!offset) return aim;
  if (target.kind === 'motherboard') return {x: clamp(aim.x + offset, gateX, worldWidth), y: aim.y};
  const moving = target.phase === 'walk' && !target.hypnotized && !target.rush && !target.charge &&
    !blockingFence(f, target) && !meleeTower(f, target);
  const lead = moving ? Math.min(36, sheepStats[target.kind][1] * baleFlight * (target.slow ? .52 : 1)) : 0;
  const path = roads(f)[target.lane], point = {...aim};
  const step = offset > lead ? 1 : -1;
  let remaining = Math.abs(offset - lead);
  for (let i = step > 0 ? 0 : path.length - 1; path[i] && remaining > 0; i += step) {
    const [x, y] = path[i];
    if ((x - point.x) * step <= 0) continue;
    const distance = Math.hypot(x - point.x, y - point.y);
    stepTo(point, x, y, remaining, 1);
    remaining -= distance;
  }
  return point;
}
function effect(f, kind, x, y, tx = x, ty = y) {
  const e = {
    kind,
    x,
    y,
    tx,
    ty,
    life: kind === 'pulse' ? shockDuration : kind === 'impact' ? .32 : shotLife
  };
  f.effects.push(e);
  return e;
}
function pulseRadius(life) {
  return shockRadius * clamp(1 - life / shockDuration, 0, 1);
}
function advanceEffects(f, dt, previousPlayer = f.player) {
  f.effects = f.effects.filter(e => {
    const before = e.life;
    e.life -= dt;
    if (e.kind === 'pulse') {
      // Only the moving front hits. A released pulse outlives its Shocker.
      const inner = pulseRadius(before), outer = pulseRadius(e.life);
      // Check both positions so walking into the front can't skip over it.
      if ((!inner || dist(previousPlayer, e) > inner) && dist(f.player, e) <= outer) hitDaisy(f, 'pulse');
      let hit = false;
      for (const t of f.towers) {
        const d = dist(t, e);
        if (t.hp <= 0 || (inner > 0 && d <= inner) || d > outer) continue;
        t.hp -= t.model === 2 && t.tier === 3 ? shockDamage / 2 : shockDamage;
        t.shocked = .35;
        if (t.hp <= 0) say('Shocker destroyed a ' + towers[t.model].name + ' on ' + roadName(t.lane) + ' road.');
        hit = true;
      }
      if (hit) sfx('hit');
    }
    return e.life > 0;
  });
}
function wound(f, e, damage, source = 'tower', armorHit) {
  if (e.hp <= 0 || e.shield || (e.kind === 'saboteur' && source !== 'daisy')) return;
  if (e.kind === 'armored') damage = armorHit ?? Math.max(1, damage - 2);
  if (e.kind === 'boss' && e.open <= 0) damage *= .28;
  if (e.kind === 'motherboard') damageMotherboard(e, damage);
  else e.hp -= damage;
  // Credit assists too, even if the silo or recoil lands the finishing blow.
  if (source !== 'silo') e.defended = true;
  e.flash = .12;
}
function nearFarm(f) {
  return f.enemies.filter(e => e.hp > 0 && !e.shield && e.kind !== 'saboteur' && e.x < 256).sort((a, b) => a.x - b.x);
}
// Use the same screen-space pivot for aiming, drawing and launching shots.
const towerPivot = t => ({x: t.x, y: t.y - 17});
const sentryPivot = (f, i) => ({x: 78, y: gateY(f) - 29 + i * 5});
const seedOffset = (t, upper) => t.tier === 1 ? 0 : upper ? -5 : 5;
function aimAt(pivot, target, angle, cooldown, dt) {
  const goal = Math.atan2(target.y - pivot.y, target.x - pivot.x);
  // Traverse the shorter arc between shots, but never delay a ready shot.
  if (!cooldown || angle == null) return goal;
  const delta = goal - angle;
  return angle + clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -dt * 10, dt * 10);
}
function muzzle(pivot, angle, reach, offset = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return {x: pivot.x + reach * c - offset * s, y: pivot.y + reach * s + offset * c};
}
function defenses(f, dt) {
  const near = nearFarm(f);
  f.headAim ??= [];
  let previous = null;
  for (let i = 0; i < f.heads; i++) {
    f.headCD[i] = Math.max(0, f.headCD[i] - dt);
    const e = near.find(e => e !== previous && e.hp > 0) || near.find(e => e.hp > 0);
    if (e) {
      previous = e;
      const pivot = sentryPivot(f, i);
      if (f.headCD[i] <= sentryPeriod - shotLife) {
        f.headAim[i] = aimAt(pivot, {x: e.x, y: e.y - 5}, f.headAim[i], f.headCD[i], dt);
      }
      if (!f.headCD[i]) {
        const tip = muzzle(pivot, f.headAim[i], 14);
        wound(f, e, 3, 'silo');
        effect(f, 'sentry', tip.x, tip.y, e.x, e.y - 5);
        f.headCD[i] = sentryPeriod;
      }
    }
  }
  fieldTowers(f, dt);
}
function fieldTowers(f, dt) {
  for (const t of f.towers) {
    const boosted = Math.min(dt, t.boost || 0);
    t.cd = Math.max(0, t.cd - dt - boosted * .5);
    if (boosted) t.boost -= boosted;
    if (t.shocked > 0) t.shocked -= dt;
    t.flash = Math.max(0, (t.flash || 0) - dt);
    if (t.disabled > 0) t.disabled = Math.max(0, t.disabled - dt);
    if (towerOffline(f,t)) continue;
    const spec = towerSpec(f.learned, t.model, t.tier);
    let target = null;
    for (const e of f.enemies) {
      if (e.hp <= 0 || e.shield || e.kind === 'saboteur' || (target && e.x >= target.x)) continue;
      if (dist(t, targetPoint(t,e)) <= spec.range) target = e;
    }
    if (spec.flywheel) {
      t.spin = clamp((t.spin || 0) + dt * (target ? .4 : -.8), 0, 1);
      t.angle = ((t.angle || 0) + t.spin * dt * 11) % (Math.PI * 2);
    }
    // Hold the firing pose through the flash, unless another shot is ready.
    if (t.cd && t.flash) continue;
    if (!target) {
      if (!t.cd) t.second = false;
      continue;
    }
    const pivot = towerPivot(t);
    const aim = {x: target.x, y: targetPoint(t,target).y - (t.model === 1 ? 0 : 5)};
    t.aim = aimAt(pivot, aim, t.aim, t.cd, dt);
    if (t.cd) continue;
    t.cd = spec.period;
    t.flash = shotLife;
    if (t.model === 0) {
      if (t.tier >= 2) {
        t.second = !t.second;
        const spin = spec.flywheel ? t.spin : 0;
        t.cd = t.second ? .16 : spec.period - (spec.period - .22) * spin;
      }
      const tip = muzzle(pivot, t.aim, 13, seedOffset(t, t.second));
      wound(f, target, spec.damage, 'tower', spec.armorHit);
      effect(f, 'seed', tip.x, tip.y, aim.x, aim.y);
    } else if (t.model === 1) {
      for (const offset of t.tier === 3 ? [-16, 16] : [0]) {
        const {x, y} = baleImpact(f, target, aim, offset);
        const from = muzzle(pivot, t.aim, 16, Math.sign(offset) * 9);
        f.bales.push({x, y, from, wait: baleFlight, damage: spec.damage, radius: spec.radius, split: t.tier === 3});
      }
    } else {
      let source = muzzle(pivot, t.aim, t.tier === 3 ? 21 : 16);
      const hit = new Set();
      while (target && hit.size < (t.tier === 1 ? 3 : 4)) {
        hit.add(target);
        wound(f, target, spec.damage);
        if (target.kind !== 'motherboard') target.slow = Math.max(target.slow, t.tier === 3 ? 1.7 : 1.1);
        const prev = target;
        const end = targetPoint(source,prev);
        effect(f, 'coil', source.x, source.y, end.x, end.y - 5);
        source = {x: end.x, y: end.y - 5};
        target = f.enemies.find(o => o.hp > 0 && !o.shield && o.kind !== 'saboteur' && !hit.has(o) && dist(end, targetPoint(end,o)) < 67);
      }
    }
  }
  f.bales = f.bales.filter(b => {
    b.wait -= dt;
    if (b.wait > 0) return true;
    for (const e of f.enemies) if (dist(b, targetPoint(b,e)) < (b.radius ?? 40)) wound(f, e, b.damage ?? 11);
    effect(f, 'impact', b.x, b.y);
    return false;
  });
}
function breach(f, e) {
  const spec = sheepStats[e.kind],
    wallHit = Math.min(f.wall, spec[2]);
  f.wall -= wallHit;
  f.farm = Math.max(0, f.farm - (spec[2] - wallHit));
  e.hp -= spec[3];
  effect(f, 'impact', e.x - 9, e.y);
  sfx(wallHit > 0 && !f.wall ? 'crack' : 'hit');
}
function strikeFence(f, e, barrier) {
  const x = postX(barrier.depth);
  const damage = e.kind === 'boss' ? fenceHP : sheepStats[e.kind][2] * (['breaker','ram'].includes(e.kind) ? 2 : 1);
  barrier.hp -= damage;
  effect(f, 'impact', x, routeY(f, barrier.lane, x));
  if (barrier.hp > 0) return sfx('hit');
  f.fences.splice(f.fences.indexOf(barrier), 1);
  sfx('crack');
  say(roadName(barrier.lane) + ' relay ' + barrier.depth + ' fence destroyed.');
}
const heavySheep = e => e.kind === 'breaker' || e.kind === 'ram' || e.kind === 'boss';
function meleeTower(f, e) {
  return heavySheep(e) && f.towers.find(t => t.hp > 0 && dist(t, e) < (e.kind === 'boss' ? 48 : 34));
}
function blockingFence(f, e) {
  // A newly built fence cannot catch sheep already past it.
  return e.kind !== 'saboteur' && f.fences.find(b => {
    const x = postX(b.depth);
    return b.lane === e.lane && e.x >= x && e.x <= x + 18 &&
      Math.hypot(e.x - x, e.y - routeY(f, b.lane, x)) <= 18;
  });
}
function march(f, e, dt) {
  e.flash = Math.max(0, e.flash - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.open = Math.max(0, e.open - dt);
  if (e.hp <= 0) return;
  if (e.kind === 'motherboard') return advanceMotherboard(f,e,dt);
  if (e.hypnotized) return followChuck(f, e, dt);
  if (e.kind === 'saboteur' && cutCable(f,e,dt)) return;
  if (e.kind === 'vet' || e.kind === 'emp') {
    if (supportFlock(f,e,dt)) return;
  }
  if (e.kind === 'ram') {
    e.cool = Math.max(0,(e.cool || 0) - dt);
    if (!e.cool && ramCharge(f,e,dt)) return;
  }
  if (e.kind === 'shocker') {
    e.pulseCD = Math.max(0, (e.pulseCD || 0) - dt);
    if (!e.pulseCD && ((f.hits && dist(f.player, e) <= shockTrigger) ||
        f.towers.some(t => t.hp > 0 && dist(t, e) <= shockTrigger))) {
      effect(f, 'pulse', e.x, e.y).source = e.id;
      e.pulseCD = e.surge || eventActive(f,'surge') ? 1.1 : 2.25;
      sfx('shock');
    }
  }
  const heavy = heavySheep(e),
    speed = sheepStats[e.kind][1] * (e.slow ? .52 : 1) * (eventActive(f,'speed') && e.kind !== 'boss' ? 1.3 : 1);
  if (e.phase === 'recover') {
    e.wait -= dt;
    if (e.wait <= 0) e.phase = 'walk';
    return;
  }
  const barrier = blockingFence(f, e);
  const target = !barrier && meleeTower(f, e);
  if (barrier || target || e.x <= gateX) {
    const id = barrier ? 'fence-' + barrier.depth : target?.id || 'barn';
    if (e.phase !== 'swing' || e.target !== id) {
      e.phase = 'swing';
      e.target = id;
      e.wait = e.kind === 'boss' ? 1.1 : .55;
    }
    e.wait -= dt;
    if (e.wait <= 0) {
      if (barrier) strikeFence(f, e, barrier);
      else if (target) {
        damageTower(f,target,sheepStats[e.kind][2]);
        sfx('hit');
      } else breach(f, e);
      e.phase = 'recover';
      e.wait = heavy ? .8 : .32;
      if (!heavy && !barrier) e.x += 19;
      if (e.kind === 'boss') e.open = 1.55;
    }
    return;
  }
  e.phase = 'walk';
  // Spend movement in world distance, including steep branches and bends.
  let travel = speed * dt;
  if (['runner','flockling','vet'].includes(e.kind)) travel = shieldedTravel(f,e,travel);
  const path = roads(f)[e.lane];
  for (let j = path.length - 2; j >= 0 && travel > 0; j--) {
    const [x, y] = path[j];
    if (x >= e.x) continue;
    const distance = Math.hypot(e.x - x, e.y - y);
    const step = Math.min(1, travel / distance);
    e.x += (x - e.x) * step;
    e.y += (y - e.y) * step;
    travel -= distance;
  }
  // The Bellwether vents periodically on its approach as well as after a swing.
  if (e.kind === 'boss' && Math.floor(f.time / 4) % 2 === 0) e.open = Math.max(e.open, .1);
}
function nextRescue(f) {
  const coverage = owns(f, 'insurance') ? stat(f, 'coverage') : 0;
  const free = Math.max(0, coverage - f.laneKnockouts);
  const paid = Math.max(0, f.laneKnockouts - coverage);
  const cost = free ? 0 : Math.min(15, 5 * (paid + 1));
  const lethal = cost >= f.farm;
  const status = free ? free + (free === 1 ? ' free rescue' : ' free rescues') :
    lethal ? 'Next KO ends run' : 'Next KO −' + cost + ' farm HP';
  return {free, cost, lethal, status};
}
function laneKnockout(f) {
  previewAbility = '';
  f.stun = 5;
  f.respawnAtBarn = true;
  const {free, cost} = nextRescue(f);
  f.laneKnockouts++;
  // A rescue draws directly from the farm, even behind an intact wall.
  if (f.farm <= 0) return;
  f.farm = Math.max(0, f.farm - cost);
  if (!f.farm) {
    f.rescueDefeat = true;
    return;
  }
  const bill = free === 1 ? 'Last free rescue used.' : free ? 'Insurance covered the rescue.' : 'Rescue cost ' + cost + ' farm HP.';
  say(bill + ' Daisy returns to the barn in five seconds.');
}
function fieldTick(dt) {
  const f = field;
  f.time += dt;
  f.boostCD = f.boostCD <= dt + 1e-8 ? 0 : f.boostCD - dt;
  advanceChuck(f, dt);
  const previousPlayer = {x: f.player.x, y: f.player.y};
  if (f.stun > 0) {
    f.stun -= dt;
    if (f.stun < 1e-8) {
      f.stun = 0;
      if (f.respawnAtBarn) f.player = barnSpawn(f);
      f.respawnAtBarn = false;
      f.hits = stat(f,'cardio');
      f.grace = hitGrace;
    }
  } else {
    f.grace = Math.max(0, f.grace - dt);
    move(f.player, 179, dt, 30, worldWidth - 25, 28, fieldHeight(f) - 20);
    aimAndFire(f, dt);
  }
  f.outages = f.outages.filter(o => (o.remaining -= dt) > 0);
  if (!motherboardActive(f)) {
    advanceEvent(f,dt);
    f.nextWave -= dt;
    if (f.nextWave <= 0) {
      if (f.wave === 3) say('Shocker incoming! Its electric rings hit Daisy and nearby turrets.');
      f.pending.push(...wavePlan(f));
      f.penalty = 0;
      f.wave++;
      f.nextWave = Math.max(f.diff === 3 ? 11 : 8, 17 - f.diff * 1.2 - Math.min(5, f.wave * .22));
    }
    advanceHordes(f, dt);
  }
  // Emergency Deployment uses the same queue on the tick after it fires.
  f.pending = f.pending.filter(s => {
    s.at -= dt;
    if (s.at > 0) return true;
    const e = spawn(f, s.lane, s.kind, s.relay ? postX(s.relay) : s.x);
    if (s.relay) e.fromHorde = true;
    if (s.surge) e.surge = true;
    if (s.count > 1) {
      s.count--;
      s.at += .55;
      return true;
    }
    return false;
  });
  if (profile.guide && warnAboutSheep(f.enemies)) return;
  bolts(f, f.enemies, dt, e => wound(f, e, zapper(f, false).damage, 'daisy'));
  defenses(f, dt);
  for (const e of f.enemies) {
    march(f, e, dt);
    if (e.kind !== 'saboteur' && !e.hypnotized && e.hp > 0 && dist(targetPoint(f.player,e), f.player) < (e.kind === 'boss' ? 28 : 18)) hitDaisy(f);
  }
  advanceEffects(f, dt, previousPlayer);
  if (!f.hits && !f.stun) laneKnockout(f);
  f.towers = f.towers.filter(t => t.hp > 0);
  let bossDead = false;
  f.enemies = f.enemies.filter(e => {
    if (e.escaped) return false;
    if (e.hp > 0) return true;
    if (e.defended) f.defenseKills++;
    dropScrap(f, e);
    if (e.kind === 'boss' || e.kind === 'motherboard') bossDead = true;
    return false;
  });
  advanceDash(f, dt);
  collectScrap(f, dt);
  if (f.saveAfterTick) {
    delete f.saveAfterTick;
    if (f.farm > 0 && !bossDead) checkpoint();
  }
  if (f.farm <= 0 || bossDead) finish(f.farm <= 0 ? 'defeat' : 'victory');
}
function startBoss(lane) {
  if (field.bossLane >= 0 || field.held[lane] !== 5 || done(field) < needed(field)) return;
  if (field.diff === 3) {
    startMotherboard(field, lane);
    checkpoint();
    return;
  }
  field.bossLane = lane;
  field.hordes = [];
  spawn(field, lane, 'boss');
  for (let i = 0; i < field.held.length; i++) if (i !== lane) field.pending.push({
    kind: 'runner',
    lane: i,
    at: 2 + i
  });
  checkpoint();
  say('Bellwether approaching ' + roadName(lane) + '. Its open vanes take extra damage.');
}
