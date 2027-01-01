'use strict';

const box = {
  x: 215,
  y: 57,
  w: 560,
  h: 346
};
function inArena(p) {
  return p && p.x >= box.x && p.y >= box.y && p.x <= box.x + box.w && p.y <= box.y + box.h;
}

const reach = 187;
function relayLayout(seed, lane, depth) {
  // The checkpoint's field seed reproduces each road's wiring on retries.
  const rand = seeded(seed ^ Math.imul(lane * 5 + depth, 0x9e3779b1));
  const between = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const targets = depth + 2, columns = depth <= 2 ? 3 : 4;
  const nodes = [{x: 64, y: between(144, 202), powered: true, guarded: false}];
  const edges = [];
  let previous = [0], branches = targets - columns;
  for (let col = 1; col <= columns; col++) {
    const split = rand() < branches / (columns - col + 1);
    if (split) branches--;
    const current = [];
    for (let row = 0; row < (split ? 2 : 1); row++) {
      // One parent in the preceding column. Preserve top/bottom order across forks.
      const from = previous.length === 1 ? previous[0] : previous[split ? row : between(0, 1)];
      const parent = nodes[from];
      const jitter = columns === 3 ? 8 : 12;
      const x = 64 + col * (columns === 3 ? 136 : 104) + between(-jitter, jitter);
      const dy = Math.floor(Math.sqrt((reach - 4) ** 2 - (x - parent.x) ** 2));
      const [low, high] = split ? (row ? [222, 269] : [77, 124]) :
        branches ? [144, 202] : [77, 269];
      const y = between(Math.max(low, parent.y - dy), Math.min(high, parent.y + dy));
      edges.push([from, nodes.length]);
      current.push(nodes.length);
      nodes.push({x, y, powered: false, guarded: false, triggered: false});
    }
    previous = current;
  }
  const candidates = nodes.slice(1);
  for (let i = 0; i < (depth < 3 ? 1 : 2); i++) {
    const [guarded] = candidates.splice(between(0, candidates.length - 1), 1);
    guarded.guarded = true;
  }
  return {nodes, edges};
}
function createArena(lane, depth) {
  const {nodes, edges} = relayLayout(field.seed, lane, depth);
  const a = {
    lane,
    depth,
    player: freshPlayer(nodes[0].x, nodes[0].y + 23),
    entryDash: {charges: field.charges, recharge: field.recharge, dashTime: 0},
    nodes,
    edges,
    reel: -1,
    links: [],
    leads: [],
    shots: [],
    guards: [],
    hits: field.hits,
    grace: field.grace,
    time: 0,
    pursuer: null,
    respawn: 0,
    second: field.diff === 3 && depth >= 3 ? {respawn: 2.5} : null,
    pulses: [], nextArc: 3.5, arcIndex: 0, lockdown: 0
  };
  const p = a.player,
    n = nodes[1],
    d = dist(p, n);
  p.ax = (n.x - p.x) / d;
  p.ay = (n.y - p.y) / d;
  newPursuer(a);
  return a;
}
function newPursuer(a, slot = a) {
  const corners = [{
    x: 35,
    y: 35
  }, {
    x: box.w - 35,
    y: 35
  }, {
    x: 35,
    y: box.h - 35
  }, {
    x: box.w - 35,
    y: box.h - 35
  }];
  const far = corners.sort((u, v) => dist(v, a.player) - dist(u, a.player))[slot !== a && a.pursuer ? 1 : 0];
  const hp = a.depth >= 3 ? 12 : 8;
  slot.pursuer = {
    ...far,
    kind: 'pursuer',
    hp,
    max: hp,
    arrive: 1
  };
}
function reachable(a, from) {
  return a.edges.filter(([u]) => u === from).map(([, v]) => v)
    .filter(i => !a.nodes[i].powered && !a.leads.some(c => c.to === i && c.phase !== 'retract') && dist(a.nodes[from], a.nodes[i]) <= reach);
}
function usableNode(a) {
  const ids = a.reel < 0 ? a.nodes.map((n, i) => n.powered && reachable(a, i).length ? i : -1).filter(i => i >= 0) : reachable(a, a.reel);
  return ids.filter(i => dist(a.player, a.nodes[i]) < 36).sort((u, v) => dist(a.player, a.nodes[u]) - dist(a.player, a.nodes[v]))[0] ?? -1;
}
const relayPrice = depth => 25 + (depth - 1) * 10;
function enterRelay(lane) {
  if (field.stun > 0 || !canCaptureRelay(field, lane)) return;
  const depth = field.held[lane] + 1, price = relayPrice(depth);
  if (field.scrap < price) {
    say('Need ' + (price - field.scrap) + ' more Scrap to capture ' + roadName(lane) + ' relay ' + depth + '.');
    return;
  }
  field.dashTime = 0;
  checkpoint();
  arena = createArena(lane, depth);
  aimInput = 'keys';
  switchMode('arena');
  if (profile.guide) warnAboutSheep([arena.pursuer]);
}
const guardSpeed = a => 175 + 20 * a.depth;
const lungeTime = .26;
function summonRing(a, i, reinforcement = false) {
  const n = a.nodes[i];
  if (!n.guarded || (!reinforcement && n.triggered)) return;
  n.triggered = true;
  for (let j = 0; j < (reinforcement ? 1 : a.depth); j++) {
    const start = Math.atan2(a.player.y - n.y, a.player.x - n.x) + Math.PI;
    const angle = start + j * 2 * Math.PI / a.depth;
    const radius = Math.max(38, dist(a.player, n) + 23),
      x = n.x + Math.cos(angle) * radius,
      y = n.y + Math.sin(angle) * radius;
    a.guards.push({
      x,
      y,
      angle, radius,
      homeX: x,
      homeY: y,
      node: i,
      kind: 'guard',
      hp: 8,
      max: 8,
      arrive: .75,
      wind: 0,
      lunge: 0,
      cool: .6 - .06 * a.depth,
      dx: 0,
      dy: 0
    });
  }
}
function arenaUse() {
  const a = arena,
    i = usableNode(a);
  if (i < 0) return;
  if (a.reel < 0) {
    a.reel = i;
    sfx('buy');
    return;
  }
  a.leads.push({
    from: a.reel,
    to: i,
    t: .06,
    phase: 'advance'
  });
  summonRing(a, i);
  a.reel = -1;
  if (profile.guide) warnAboutSheep(a.guards);
  sfx('lock');
}
function cancelCable() {
  const a = arena;
  if (a.reel < 0) return;
  a.leads.push({
    from: a.reel,
    to: -1,
    end: {
      x: a.player.x,
      y: a.player.y
    },
    t: 1,
    phase: 'retract'
  });
  a.reel = -1;
  sfx('reject');
}
function resolveRelay(success) {
  const {
    lane,
    depth
  } = arena;
  const stoppedHorde = success && markedRelay(field, lane, depth);
  field.dashTime = 0;
  field.hits = success ? arena.hits : 0;
  field.grace = success ? arena.grace : 0;
  if (success) {
    queueStory('wire');
    field.held[lane] = depth;
    field.pending = field.pending.filter(s => s.lane !== lane || s.relay !== depth);
    fillHordes(field);
    if (field.diff === 3 && depth === 5 && done(field) === 4 && !field.counterattack) planEvent(field,true);
    field.scrap -= relayPrice(depth);
    if (stoppedHorde) field.scrap = Math.min(scrapCap, field.scrap + hordeBonus);
    field.parts += relayReward(depth);
    sfx('lock');
  } else {
    field.stun = 5;
    if (field.diff === 3) field.penalty++;
    sfx('reject');
  }
  field.player.x = postX(depth);
  field.player.y = routeY(field, lane, field.player.x) - 18;
  field.player.ax = 1;
  field.player.ay = 0;
  arena = null;
  aimInput = 'keys';
  checkpoint();
  switchMode('field');
  say(success ? roadName(lane) + ' ' + depth + ' online · ' + (stoppedHorde ? 'Horde stopped +' + hordeBonus + ' Scrap · ' : '') +
    '−' + relayPrice(depth) + ' Scrap · +' + relayReward(depth) + ' Parts.' +
    (depth === 5 ? ' Free Seed Spitter! Use Build on this road.' : '') :
    'Circuit overload. Scrap kept. Daisy is stunned for five seconds.');
}

function advancePursuer(a, slot, dt) {
  if (slot.pursuer?.hp <= 0) {
    slot.pursuer = null;
    slot.respawn = 6 - .5 * a.depth;
  }
  const e = slot.pursuer;
  if (!e) {
    if ((slot.respawn -= dt) <= 0) newPursuer(a, slot);
  } else if (e.arrive > 0) e.arrive -= dt;
  else stepTo(e, a.player.x, a.player.y, 57 + a.depth * 11, dt);
}
function relayHazards(a, dt) {
  if (field.diff >= 2 && a.depth >= 3 && a.links.length) {
    // Only one finite cable can be live. Its ends can always be walked around.
    if (a.arc) {
      a.arc.time -= dt;
      if (a.arc.time <= 0) a.arc = null;
      else if (a.arc.time <= .75) {
        const u = a.nodes[a.arc.from], v = a.nodes[a.arc.to], p = a.player;
        const dx = v.x-u.x, dy = v.y-u.y;
        const t = clamp(((p.x-u.x)*dx + (p.y-u.y)*dy)/(dx*dx + dy*dy),0,1);
        if (Math.hypot(p.x-u.x-t*dx,p.y-u.y-t*dy) < 10) hitDaisy(a,'relay');
      }
    } else if ((a.nextArc -= dt) <= 0) {
      const [from,to] = a.links[a.arcIndex++ % a.links.length];
      a.arc = {from,to,time:2};
      a.nextArc = 2.5;
    }
  }
  a.pulses = a.pulses.filter(p => {
    p.age += dt;
    if (p.age < 0) return true;
    if (!p.hit && Math.abs(dist(p,a.player)-p.age*135) <= 9) {
      hitDaisy(a,'relay');
      p.hit = true;
    }
    return p.age < .8;
  });
}
function arenaTick(dt) {
  const a = arena,
    p = a.player;
  a.time += dt;
  a.grace = Math.max(0, a.grace - dt);
  move(p, 157, dt, 13, box.w - 13, 17, box.h - 13);
  if (a.reel >= 0) {
    const n = a.nodes[a.reel],
      d = dist(n, p);
    if (d > reach) {
      p.x = n.x + (p.x - n.x) * reach / d;
      p.y = n.y + (p.y - n.y) * reach / d;
    }
  }
  aimAndFire(a, dt);
  const enemies = [...a.guards, a.pursuer, a.second?.pursuer].filter(Boolean);
  bolts(a, enemies, dt, e => {
    e.hp -= zapper(field, true).damage;
    if (e.hp <= 0 && e.kind === 'guard') {
      for (const c of a.leads) if (c.to === e.node && c.phase === 'contest') c.t = Math.min(.91, c.t + .14);
      sfx('lock');
    }
  });
  a.guards = a.guards.filter(e => e.hp > 0);
  advancePursuer(a,a,dt);
  if (a.second) advancePursuer(a,a.second,dt);
  relayHazards(a,dt);
  for (const e of a.guards) {
    if (e.arrive > 0) {
      e.arrive -= dt;
      continue;
    }
    e.cool -= dt;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) e.lunge = lungeTime;
    } else if (e.lunge > 0) {
      const step = guardSpeed(a) * Math.min(e.lunge, dt);
      e.lunge -= dt;
      e.x = clamp(e.x + e.dx * step, 12, box.w - 12);
      e.y = clamp(e.y + e.dy * step, 15, box.h - 12);
    } else {
      if (field.diff >= 1 && a.depth >= 2) {
        e.angle += dt * .7;
        const home = a.nodes[e.node];
        e.homeX = home.x + e.radius * Math.cos(e.angle);
        e.homeY = home.y + e.radius * Math.sin(e.angle);
      }
      stepTo(e, e.homeX, e.homeY, 60 + 6 * a.depth, dt);
      const d = dist(e, p);
      if (e.cool <= 0 && d < 66 + 5 * a.depth) {
        e.dx = (p.x - e.x) / (d || 1);
        e.dy = (p.y - e.y) / (d || 1);
        e.wind = .48 - .03 * a.depth;
        e.cool = 2.15 - .12 * a.depth;
      }
    }
  }
  if (!a.grace && [...a.guards, a.pursuer, a.second?.pursuer].some(e => e && e.arrive <= 0 && dist(e, p) < 18)) {
    hitDaisy(a, 'relay');
  }
  if (!a.hits) return resolveRelay(false);
  advanceDash(field, dt);
  a.leads = a.leads.filter(c => {
    if (c.phase === 'retract') {
      c.t -= dt * 1.35;
      return c.t > 0;
    }
    const n = a.nodes[c.to],
      guards = a.guards.filter(e => e.node === c.to).length;
    if (c.phase === 'advance') {
      c.t += dt * .92;
      if (c.t >= .5 && n.guarded && guards) {
        c.t = .5;
        c.phase = 'contest';
      }
    } else {
      if (guards && field.diff >= 2 && a.depth >= 4 && !n.reinforced) {
        n.contested = (n.contested || 0) + dt;
        if (n.contested >= 3) {
          n.reinforced = true;
          summonRing(a, c.to, true);
        }
      }
      c.t += dt * (guards ? -(.056 + guards * .008) : .50);
      if (c.t <= 0) {
        c.t = .09;
        c.phase = 'retract';
        sfx('reject');
        say('Link rejected. Recover the plug and try again.');
      }
    }
    if (c.t >= 1) {
      n.powered = true;
      if (field.diff >= 1 && a.depth >= 4 && n.guarded) {
        a.pulses.push({x:n.x,y:n.y,age:-1});
      }
      a.links.push([c.from, c.to]);
      sfx('lock');
      return false;
    }
    return true;
  });
  if (!a.nodes.every(n => n.powered)) return;
  if (field.diff === 3 && a.depth === 5) {
    if (!a.lockdown) a.lockdown = 10;
    else a.lockdown -= dt;
    if (a.lockdown > 1e-8) return;
  }
  // A final guarded socket still gets its discharge before the post powers up.
  if (!a.pulses.length) resolveRelay(true);
}
