'use strict';

const worldWidth = 1950,
  roadY = i => 122 + i * 145,
  postX = d => 205 + d * 305,
  roadName = i => ['North', 'Orchard', 'Mill', 'South'][i];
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
  needed = f => f.diff + 1;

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
    if (d < 5) items.push({
      type: 'post',
      lane,
      x: postX(d + 1),
      y: routeY(f, lane, postX(d + 1)) - 18
    });else items.push({
      type: 'lever',
      lane,
      x: postX(5) + 95,
      y: routeY(f, lane, postX(5) + 95) - 18
    });
  });
  return items;
}

function fieldObject() {
  return closest(field.player, fieldObjects(field), 39);
}
const hordeInterval = [60, 45, 30];
function nextHorde(f, afterLane = -1) {
  if (f.bossLane >= 0) return null;
  for (let step = 1; step <= f.held.length; step++) {
    const lane = (afterLane + step) % f.held.length;
    if (f.held[lane] < 5) return {lane, remaining: hordeInterval[f.diff]};
  }
  return null;
}
function newField(diff) {
  const f = {
    diff,
    parts: 0,
    learned: [...profile.learned],
    seed: Math.floor(Math.random() * 0x100000000),
    player: freshPlayer(145, gateY({diff}) + 38),
    held: Array(diff + 2).fill(0),
    farm: 100,
    wall: 0,
    heads: 1,
    headCD: [0, 0],
    scrap: 60,
    income: 0,
    stun: 0,
    time: 0,
    wave: 1,
    nextWave: 8,
    enemies: [],
    pending: [],
    shots: [],
    towers: [],
    bales: [],
    effects: [],
    bossLane: -1,
    finished: '',
    serial: 0
  };
  f.horde = nextHorde(f);
  return f;
}
const sheepStats = {
  runner: [12, 62, 4, 4],
  flockling: [8, 69, 2, 2],
  breaker: [56, 39, 9, 0],
  boss: [270, 33, 13, 0]
};
function spawn(f, lane, kind, x = worldWidth - 48) {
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
  if (assault || (f.wave >= 4 && f.wave % 2 === 0)) a.unshift({
    lane,
    kind: 'breaker',
    at: 0
  });
  if (f.wave >= (f.diff === 2 ? 3 : 6) || f.bossLane >= 0) a.push({
    lane: (lane + 1) % (f.diff + 2),
    kind: 'runner',
    at: 1
  });
  const tier = Math.floor(f.wave / 5);
  if (tier > 0) {
    const flank = f.diff === 0 ? lane : (lane + 1) % f.held.length;
    let at = 2;
    if (assault && f.diff === 2) {
      // Delay the faster flank so its first runner meets the Breaker at the gate.
      at = Math.max(0, marchTime(f, lane, 'breaker') - marchTime(f, flank, 'runner'));
    }
    a.push({lane: flank, kind: 'runner', at, count: tier + (assault ? 2 : 0)});
  }
  return a;
}
function marchTime(f, lane, kind) {
  const spawnX = worldWidth - 48;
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
function effect(f, kind, x, y, tx = x, ty = y) {
  f.effects.push({
    kind,
    x,
    y,
    tx,
    ty,
    life: kind === 'impact' ? .32 : .19
  });
}
function wound(f, e, damage) {
  if (e.kind === 'boss' && e.open <= 0) damage *= .28;
  e.hp -= damage;
  e.flash = .12;
}
function nearFarm(f) {
  return f.enemies.filter(e => e.hp > 0 && e.x < 256).sort((a, b) => a.x - b.x);
}
function defenses(f, dt) {
  const near = nearFarm(f);
  let previous = null;
  for (let i = 0; i < f.heads; i++) {
    f.headCD[i] = Math.max(0, f.headCD[i] - dt);
    const e = near.find(e => e !== previous && e.hp > 0) || near.find(e => e.hp > 0);
    if (e) {
      previous = e;
      if (!f.headCD[i]) {
        wound(f, e, 3);
        effect(f, 'sentry', 78, gateY(f) - 28, e.x, e.y);
        f.headCD[i] = 1.15;
      }
    }
  }
  fieldTowers(f, dt);
}
function fieldTowers(f, dt) {
  for (const t of f.towers) {
    t.cd = Math.max(0, t.cd - dt);
    t.flash = Math.max(0, (t.flash || 0) - dt);
    const flywheel = t.model === 0 && t.tier === 3;
    if (t.cd && !flywheel) continue;
    const spec = towerSpec(f.learned, t.model, t.tier);
    let target = null;
    for (const e of f.enemies) {
      if (e.hp > 0 && (!target || e.x < target.x) && dist(t, e) <= spec.range) target = e;
    }
    if (flywheel) {
      t.spin = clamp((t.spin || 0) + dt * (target ? .4 : -.8), 0, 1);
      t.angle = ((t.angle || 0) + t.spin * dt * 11) % (Math.PI * 2);
    }
    if (t.cd) continue;
    if (!target) {
      t.second = false;
      continue;
    }
    t.cd = spec.period;
    t.flash = .15;
    if (t.model === 0) {
      if (t.tier >= 2) {
        t.second = !t.second;
        t.cd = t.second ? .16 : .64 - (t.spin || 0) * .2;
      }
      wound(f, target, spec.damage);
      effect(f, 'seed', t.x + 13, t.y - (t.second ? 15 : 7), target.x, target.y);
    } else if (t.model === 1) {
      for (const offset of t.tier === 3 ? [-24, 24] : [0]) {
        const x = clamp(target.x + offset, gateX, worldWidth);
        const y = offset ? routeY(f, target.lane, x) : target.y;
        f.bales.push({x, y, wait: .7, damage: spec.damage, radius: spec.radius, split: t.tier === 3});
      }
    } else {
      let prev = t;
      const hit = new Set();
      while (target && hit.size < (t.tier === 1 ? 3 : 4)) {
        hit.add(target);
        wound(f, target, spec.damage);
        target.slow = Math.max(target.slow, t.tier === 3 ? 1.7 : 1.1);
        effect(f, 'coil', prev.x, prev.y, target.x, target.y);
        prev = target;
        target = f.enemies.find(o => o.hp > 0 && !hit.has(o) && dist(prev, o) < 67);
      }
    }
  }
  f.bales = f.bales.filter(b => {
    b.wait -= dt;
    if (b.wait > 0) return true;
    for (const e of f.enemies) if (dist(b, e) < (b.radius ?? 40)) wound(f, e, b.damage ?? 11);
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
function march(f, e, dt) {
  e.flash = Math.max(0, e.flash - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.open = Math.max(0, e.open - dt);
  if (e.hp <= 0) return;
  const heavy = e.kind === 'breaker' || e.kind === 'boss',
    speed = sheepStats[e.kind][1] * (e.slow ? .52 : 1);
  if (e.phase === 'recover') {
    e.wait -= dt;
    if (e.wait <= 0) e.phase = 'walk';
    return;
  }
  const target = heavy ? f.towers.find(t => t.hp > 0 && dist(t, e) < (e.kind === 'boss' ? 48 : 34)) : null;
  if (target || e.x <= gateX) {
    if (e.phase !== 'swing' || e.target !== (target?.id || 'barn')) {
      e.phase = 'swing';
      e.target = target?.id || 'barn';
      e.wait = e.kind === 'boss' ? 1.1 : .55;
    }
    e.wait -= dt;
    if (e.wait <= 0) {
      if (target) {
        target.hp -= sheepStats[e.kind][2];
        effect(f, 'impact', target.x, target.y);
        sfx('hit');
      } else breach(f, e);
      e.phase = 'recover';
      e.wait = heavy ? .8 : .32;
      if (!heavy) e.x += 19;
      if (e.kind === 'boss') e.open = 1.55;
    }
    return;
  }
  e.phase = 'walk';
  // Spend movement in world distance, including steep branches and bends.
  let travel = speed * dt;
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
function fieldTick(dt) {
  const f = field;
  f.time += dt;
  const stunned = f.stun > 0;
  f.stun = Math.max(0, f.stun - dt);
  if (f.stun < 1e-8) f.stun = 0;
  if (!stunned) {
    move(f.player, 179, dt, 30, worldWidth - 25, 28, fieldHeight(f) - 20);
    aimAndFire(f, dt);
  }
  f.income += dt;
  if (f.income + 1e-10 >= 1) {
    f.income = Math.max(0, f.income - 1);
    f.scrap++;
  }
  f.nextWave -= dt;
  if (f.nextWave <= 0) {
    f.pending.push(...wavePlan(f));
    f.wave++;
    f.nextWave = Math.max(8, 17 - f.diff * 1.2 - Math.min(5, f.wave * .22));
  }
  if (f.horde) {
    f.horde.remaining -= dt;
    if (f.horde.remaining <= 1e-8) {
      const lane = f.horde.lane, relay = f.held[lane] + 1;
      for (let i = 0; i < 4 + f.diff; i++) {
        f.pending.push({lane, relay, kind: 'flockling', at: i * .48});
      }
      f.horde = nextHorde(f, lane);
      say('Horde released at ' + roadName(lane) + ' relay ' + relay + '!');
    }
  }
  f.pending = f.pending.filter(s => {
    s.at -= dt;
    if (s.at > 0) return true;
    spawn(f, s.lane, s.kind, s.relay ? postX(s.relay) : undefined);
    if (s.count > 1) {
      s.count--;
      s.at += .55;
      return true;
    }
    return false;
  });
  bolts(f, f.enemies, dt, e => wound(f, e, zapper(f, false).damage));
  defenses(f, dt);
  for (const e of f.enemies) march(f, e, dt);
  f.towers = f.towers.filter(t => t.hp > 0);
  let bossDead = false;
  f.enemies = f.enemies.filter(e => {
    if (e.hp > 0) return true;
    f.scrap += 2;
    if (e.kind === 'boss') bossDead = true;
    return false;
  });
  f.effects = f.effects.filter(e => (e.life -= dt) > 0);
  if (f.farm <= 0 || bossDead) finish(f.farm <= 0 ? 'defeat' : 'victory');
}
function startBoss(lane) {
  if (field.bossLane >= 0 || field.held[lane] !== 5 || done(field) < needed(field)) return;
  field.bossLane = lane;
  field.horde = null;
  spawn(field, lane, 'boss');
  for (let i = 0; i < field.held.length; i++) if (i !== lane) field.pending.push({
    kind: 'runner',
    lane: i,
    at: 2 + i
  });
  say('Bellwether approaching ' + roadName(lane) + '. Its open vanes take extra damage.');
}
