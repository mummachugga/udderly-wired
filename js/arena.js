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

const relayLayouts = [{
  points: [[70, 168], [215, 168], [365, 105], [464, 222]],
  edges: [[0, 1], [1, 2], [2, 3]],
  guarded: [2]
}, {
  points: [[60, 176], [212, 176], [308, 67], [324, 267], [466, 211]],
  edges: [[0, 1], [1, 2], [1, 3], [3, 4]],
  guarded: [3]
}, {
  points: [[54, 178], [197, 175], [309, 72], [307, 265], [465, 75], [463, 255]],
  edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5]],
  guarded: [2, 5]
}, {
  points: [[55, 173], [199, 168], [280, 66], [280, 273], [422, 63], [426, 271], [506, 171]],
  edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6]],
  guarded: [1, 5]
}, {
  points: [[53, 174], [179, 171], [257, 68], [256, 270], [394, 66], [393, 272], [491, 169], [361, 167]],
  edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6], [4, 7], [5, 7], [7, 6]],
  guarded: [2, 3]
}];
function createArena(lane, depth) {
  const layout = relayLayouts[depth - 1],
    nodes = layout.points.map(([x, y], i) => ({
      x,
      y,
      powered: i === 0,
      guarded: layout.guarded.includes(i),
      triggered: false
    }));
  const a = {
    lane,
    depth,
    player: freshPlayer(nodes[0].x, nodes[0].y + 23),
    nodes,
    edges: layout.edges,
    reel: -1,
    links: [],
    leads: [],
    shots: [],
    guards: [],
    hits: 3,
    grace: 0,
    time: 0,
    pursuer: null,
    respawn: 0
  };
  const p = a.player,
    n = nodes[1],
    d = dist(p, n);
  p.ax = (n.x - p.x) / d;
  p.ay = (n.y - p.y) / d;
  newPursuer(a);
  return a;
}
function newPursuer(a) {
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
  const far = corners.sort((u, v) => dist(v, a.player) - dist(u, a.player))[0];
  a.pursuer = {
    ...far,
    kind: 'pursuer',
    hp: 8,
    arrive: 1
  };
}
const reach = 187;
function reachable(a, from) {
  return a.edges.filter(e => e.includes(from)).map(([u, v]) => u === from ? v : u).filter(i => !a.nodes[i].powered && !a.leads.some(c => c.to === i && c.phase !== 'retract') && dist(a.nodes[from], a.nodes[i]) <= reach);
}
function usableNode(a) {
  const ids = a.reel < 0 ? a.nodes.map((n, i) => n.powered && reachable(a, i).length ? i : -1).filter(i => i >= 0) : reachable(a, a.reel);
  return ids.filter(i => dist(a.player, a.nodes[i]) < 36).sort((u, v) => dist(a.player, a.nodes[u]) - dist(a.player, a.nodes[v]))[0] ?? -1;
}
const relayPrice = depth => 25 + (depth - 1) * 10;
function enterRelay(lane) {
  const depth = field.held[lane] + 1, price = relayPrice(depth);
  if (field.scrap < price) {
    say('Need ' + (price - field.scrap) + ' more Scrap to capture ' + roadName(lane) + ' relay ' + depth + '.');
    return;
  }
  checkpoint();
  arena = createArena(lane, depth);
  aimInput = 'keys';
  switchMode('arena');
}
function summonRing(a, i) {
  const n = a.nodes[i];
  if (!n.guarded || n.triggered) return;
  n.triggered = true;
  for (let j = 0; j < a.depth; j++) {
    const start = Math.atan2(a.player.y - n.y, a.player.x - n.x) + Math.PI;
    const angle = start + j * 2 * Math.PI / a.depth;
    const radius = Math.max(38, dist(a.player, n) + 23),
      x = n.x + Math.cos(angle) * radius,
      y = n.y + Math.sin(angle) * radius;
    a.guards.push({
      x,
      y,
      homeX: x,
      homeY: y,
      node: i,
      kind: 'guard',
      hp: 8,
      arrive: 1,
      wind: 0,
      lunge: 0,
      cool: 1,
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
  const stoppedHorde = success && field.horde?.lane === lane;
  if (success) {
    field.held[lane] = depth;
    field.pending = field.pending.filter(s => s.lane !== lane || s.relay !== depth);
    if (stoppedHorde) field.horde = nextHorde(field, lane);
    field.scrap -= relayPrice(depth);
    field.parts += relayReward(depth);
    sfx('lock');
  } else {
    field.stun = 5;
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
  say(success ? roadName(lane) + ' relay online. ' + (stoppedHorde ? 'Horde prevented. ' : '') + relayPrice(depth) + ' Scrap spent · +' + relayReward(depth) + ' Parts.' : 'Circuit overload. Scrap kept. Daisy is stunned for five seconds.');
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
  const enemies = [...a.guards, ...(a.pursuer ? [a.pursuer] : [])];
  bolts(a, enemies, dt, e => {
    e.hp -= 4;
    if (e.hp <= 0 && e.kind === 'guard') {
      for (const c of a.leads) if (c.to === e.node && c.phase === 'contest') c.t = Math.min(.91, c.t + .14);
      sfx('lock');
    }
  });
  a.guards = a.guards.filter(e => e.hp > 0);
  if (a.pursuer?.hp <= 0) {
    a.pursuer = null;
    a.respawn = 6;
  }
  if (a.pursuer) {
    const e = a.pursuer;
    if (e.arrive > 0) e.arrive -= dt;else stepTo(e, p.x, p.y, 35 + a.depth * 2, dt);
  } else if ((a.respawn -= dt) <= 0) newPursuer(a);
  for (const e of a.guards) {
    if (e.arrive > 0) {
      e.arrive -= dt;
      continue;
    }
    e.cool -= dt;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) e.lunge = .22;
    } else if (e.lunge > 0) {
      e.lunge -= dt;
      e.x = clamp(e.x + e.dx * dt * 126, 12, box.w - 12);
      e.y = clamp(e.y + e.dy * dt * 126, 15, box.h - 12);
    } else {
      stepTo(e, e.homeX, e.homeY, 48, dt);
      const d = dist(e, p);
      if (e.cool <= 0 && d < 56) {
        e.dx = (p.x - e.x) / (d || 1);
        e.dy = (p.y - e.y) / (d || 1);
        e.wind = .45;
        e.cool = 2.2;
      }
    }
  }
  if (!a.grace && [...a.guards, a.pursuer].some(e => e && e.arrive <= 0 && dist(e, p) < 18)) {
    a.hits--;
    a.grace = 1.6;
    sfx('hit');
    if (!a.hits) {
      resolveRelay(false);
      return;
    }
  }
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
      a.links.push([c.from, c.to]);
      sfx('lock');
      return false;
    }
    return true;
  });
  if (a.nodes.every(n => n.powered)) resolveRelay(true);
}
