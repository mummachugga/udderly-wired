'use strict';

// Run with node --test tests/gameplay.test.js. Load the same scripts as index.html.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const game = vm.createContext({
  document: {getElementById: () => ({getContext() {}})},
  sfx() {}, resetTouch() {}, updateChrome() {},
  moveStick: {x: 0, y: 0}, fireStick: {id: null}
});
for (const name of ['core', 'research', 'story', 'abilities', 'player', 'field','assault','motherboard','guide', 'arena', 'building', 'save']) {
  const filename = path.join(__dirname, '..', 'js', name + '.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), game, {filename});
}
const {reach, DT, dist, shockRadius, shockDamage} = vm.runInContext('({reach, DT, dist, shockRadius, shockDamage})', game);

test('every socket has one reachable source with a lower number', () => {
  for (let depth = 1; depth <= 5; depth++) {
    const guarded = new Set();
    for (let seed = 0; seed < 500; seed++) {
      for (let lane = 0; lane < 4; lane++) {
        const a = game.relayLayout(seed, lane, depth);
        const {nodes, edges} = a;
        assert.equal(nodes.length, depth + 3);
        assert.equal(edges.length, nodes.length - 1);
        assert.equal(nodes[0].guarded, false);
        assert.equal(nodes.filter(n => n.guarded).length, depth <= 2 ? 1 : 2);
        const seen = new Set([0]);
        for (const [u, v] of edges) {
          assert.ok(seen.has(u) && !seen.has(v) && u < v);
          assert.ok(dist(nodes[u], nodes[v]) <= reach);
          assert.ok(game.reachable({...a, leads: []}, u).includes(v));
          if (nodes[v].guarded) guarded.add(v);
          seen.add(v);
        }
      }
    }
    assert.equal(guarded.size, depth + 2);
    const original = game.relayLayout(1, 0, depth);
    assert.deepEqual(original, game.relayLayout(1, 0, depth));
    assert.notDeepEqual(original.nodes, game.relayLayout(2, 0, depth).nodes);
    assert.notDeepEqual(original.nodes, game.relayLayout(1, 1, depth).nodes);
  }
});

test('wiring all branches accounts for every cable and completes each depth', () => {
  const f = vm.runInContext('field = newField(0)', game);
  f.scrap = 300;
  for (let depth = 1; depth <= 5; depth++) {
    game.enterRelay(0);
    const a = vm.runInContext('arena', game);
    for (const [u, v] of a.edges) {
      const use = i => {
        a.player.x = a.nodes[i].x;
        a.player.y = a.nodes[i].y;
        game.arenaUse();
      };
      use(u);
      assert.equal(a.reel, u);
      use(v);
      assert.equal(a.guards.length, a.nodes[v].guarded ? depth : 0);
      for (let i = 0; i < 120 && !a.nodes[v].powered; i++) {
        a.grace = 1; // Isolate wiring without carrying an invalid timer into the checkpoint.
        if (i === 45) for (const guard of a.guards) guard.hp = 0;
        game.arenaTick(DT);
      }
      assert.ok(a.nodes[v].powered);
    }
    assert.deepEqual(a.links, a.edges);
    assert.equal(f.held[0], depth);
    assert.ok(game.validField(f));
  }
  assert.equal(f.scrap, 300 - 225 + 16); // Only the first North relay was marked.
});

test('standing still costs a heart, sidestepping the warning avoids the lunge', () => {
  for (const dodge of [false, true]) {
    vm.runInContext('field = newField(0)', game);
    game.enterRelay(0);
    const a = vm.runInContext('arena', game);
    const socket = a.nodes.findIndex(n => n.guarded);
    a.player.x = a.nodes[socket].x;
    a.player.y = a.nodes[socket].y;
    game.summonRing(a, socket);
    for (let i = 0; i < 90; i++) game.arenaTick(DT);
    assert.ok(a.guards[0].wind > 0);
    game.moveStick.y = dodge ? 1 : 0;
    for (let i = 0; i < 36; i++) game.arenaTick(DT);
    game.moveStick.y = 0;
    assert.equal(a.hits, dodge ? 3 : 2);
  }
});

test('lane sheep hurt Daisy on contact and keep marching without targeting her', () => {
  for (const kind of ['runner', 'flockling', 'breaker', 'shocker', 'boss']) {
    const f = vm.runInContext('field = newField(0)', game);
    const e = game.spawn(f, 0, kind, 600);
    Object.assign(f.player, {x: e.x, y: e.y});
    game.spawn(f, 0, 'runner', 600);
    for (let i = 0; i < 30; i++) game.fieldTick(DT);
    assert.equal(f.hits, 2, kind);
    assert.equal(e.phase, 'walk');
    assert.equal(e.target, '');
    assert.ok(e.x < 600);
    assert.ok(Math.abs(e.y - game.routeY(f, e.lane, e.x)) < 1e-8);
    assert.equal(f.farm, 100);
  }
});

test('hearts and hit protection carry into a relay, out on success and through a checkpoint', () => {
  const f = vm.runInContext('field = newField(0)', game);
  const e = game.spawn(f, 0, 'runner', 600);
  Object.assign(f.player, {x: e.x, y: e.y});
  game.fieldTick(DT);
  game.enterRelay(0);
  const a = vm.runInContext('arena', game);
  assert.equal(a.hits, 2);
  assert.equal(a.grace, f.grace);
  Object.assign(a.pursuer, {x: a.player.x, y: a.player.y, arrive: 0});
  game.arenaTick(DT);
  assert.equal(a.hits, 2);
  for (let i = 0; i < 100; i++) game.arenaTick(DT);
  assert.equal(a.hits, 1);
  assert.equal(f.hits, 2);
  game.resolveRelay(true);
  assert.equal(f.hits, 1);
  assert.equal(f.grace, a.grace);
  game.readSave();
  const saved = vm.runInContext('saved', game);
  assert.equal(saved.hits, 1);
  assert.equal(saved.grace, a.grace);
  game.enterRelay(1);
  assert.equal(vm.runInContext('arena.hits', game), 1);
});

test('losing the last heart in a relay stuns Daisy at the post for five live seconds', () => {
  const f = vm.runInContext('field = newField(0)', game);
  f.hits = 1;
  game.enterRelay(0);
  const a = vm.runInContext('arena', game);
  Object.assign(a.pursuer, {x: a.player.x, y: a.player.y, arrive: 0});
  game.arenaTick(DT);
  assert.equal(vm.runInContext('mode', game), 'field');
  assert.equal(f.stun, 5);
  assert.equal(f.hits, 0);
  assert.equal(f.scrap, 60);
  assert.equal(f.held[0], 0);
  const post = game.fieldObjects(f).find(o => o.lane === 0);
  const e = game.spawn(f, 0, 'shocker', post.x);
  game.effect(f, 'pulse', post.x, post.y);
  for (let i = 0; i < 299; i++) game.fieldTick(DT);
  assert.ok(f.stun > 0 && e.x < post.x);
  assert.equal(f.hits, 0);
  game.fieldTick(DT);
  assert.equal(f.stun, 0);
  assert.equal(f.hits, 3);
  assert.equal(f.player.x, post.x);
  assert.equal(f.player.y, post.y);
  game.enterRelay(0);
  assert.equal(vm.runInContext('arena.hits', game), 3);
});

test('a lane knockout waits five live seconds before returning Daisy to her starting point', () => {
  const f = vm.runInContext('field = newField(2)', game);
  const start = {...f.player};
  const e = game.spawn(f, 2, 'runner', 850);
  Object.assign(f.player, {x: e.x, y: e.y});
  f.hits = 1;
  f.learned.push('adapter');
  game.fieldTick(DT);
  assert.equal(f.stun, 5);
  assert.equal(f.hits, 0);
  game.fire(f);
  assert.equal(f.shots.length, 0);
  game.moveStick.x = 1;
  try {
    for (let i = 0; i < 120; i++) game.fieldTick(DT);
    game.checkpoint();
    game.readSave();
    const resumed = vm.runInContext('field = saved', game);
    for (let i = 0; i < 179; i++) game.fieldTick(DT);
    assert.equal(resumed.player.x, 850);
    assert.equal(resumed.hits, 0);
    assert.ok(resumed.enemies[0].x < e.x);
    game.fieldTick(DT);
    assert.deepEqual({...resumed.player}, start);
    assert.equal(resumed.hits, 3);
    assert.equal(resumed.stun, 0);
    assert.equal(resumed.scrap, 60);
    game.fieldTick(DT);
    assert.ok(resumed.player.x > start.x);
  } finally {
    game.moveStick.x = 0;
  }
});

test('a Shocker pulses near Daisy without turrets and only hits when the ring crosses her', () => {
  const f = vm.runInContext('field = newField(0)', game);
  const e = game.spawn(f, 0, 'shocker', 600);
  Object.assign(f.player, {x: e.x, y: e.y + 90});
  game.fieldTick(DT);
  assert.equal(f.effects[0].kind, 'pulse');
  assert.equal(f.hits, 3);
  f.enemies = [];
  for (let i = 0; i < 19; i++) game.fieldTick(DT);
  assert.equal(f.hits, 3);
  game.moveStick.y = -1;
  game.fieldTick(DT);
  game.moveStick.y = 0;
  assert.equal(f.hits, 2);
  for (let i = 0; i < 120; i++) game.fieldTick(DT);
  assert.equal(f.hits, 2);
});

test('older checkpoints get full health or finish their existing stun at the post', () => {
  for (const stun of [0, 2]) {
    const f = game.newField(0);
    f.player.x = 510;
    f.stun = stun;
    delete f.hits;
    delete f.grace;
    delete f.respawnAtBarn;
    game.checkpoint(f);
    game.readSave();
    const resumed = vm.runInContext('field = saved', game);
    assert.equal(resumed.hits, stun ? 0 : 3);
    for (let i = 0; i < 120; i++) game.fieldTick(DT);
    assert.equal(resumed.hits, 3);
    assert.equal(resumed.player.x, 510);
  }
});

test('Shockers join the preview, wreck vulnerable turrets and spare distant ones', () => {
  const f = vm.runInContext('field = newField(0)', game);
  for (let wave = 1; wave <= 10; wave++) {
    f.wave = wave;
    assert.equal(game.wavePlan(f).some(s => s.kind === 'shocker'), [3, 5, 8, 10].includes(wave));
  }
  const e = game.spawn(f, 0, 'shocker', 600);
  f.towers = [95, 130, 190].map(d => ({
    model: 0, tier: 1, lane: 0, x: e.x + d, y: e.y, hp: shockDamage, cd: 1
  }));
  for (let i = 0; i < 45; i++) game.fieldTick(DT);
  assert.equal(f.towers.length, 1);
  assert.equal(f.towers[0].x, 790);
  assert.equal(f.towers[0].hp, shockDamage);
  assert.equal(f.farm, 100);
});

test('Shocker hits on crossing, once per turret, even across a checkpoint', () => {
  const f = game.newField(0);
  const e = game.spawn(f, 0, 'shocker', 600);
  f.towers = [0, 45, shockRadius, shockRadius + 1].map((d, i) => ({
    id: 't' + i, model: 0, tier: 1, lane: 0, x: e.x + d, y: e.y, hp: 32, cd: 0
  }));
  game.march(f, e, DT);
  game.march(f, e, DT);
  assert.equal(f.effects.length, 1);
  game.advanceEffects(f, .2);
  const hp = state => Array.from(state.towers, t => t.hp);
  const hit = 32 - shockDamage;
  assert.deepEqual(hp(f), [hit, hit, 32, 32]);
  game.checkpoint(f);
  game.readSave();
  const saved = vm.runInContext('saved', game);
  assert.equal(saved.enemies[0].pulseCD, e.pulseCD);
  saved.enemies = [];
  for (let i = 0; i < 60; i++) game.advanceEffects(saved, DT);
  assert.deepEqual(hp(saved), [hit, hit, hit, 32]);
  assert.equal(saved.effects.length, 0);
});

test('capturing a bonus relay pushes back only new sheep on that lane', () => {
  const f = vm.runInContext('field = newField(0)', game);
  const {postX, worldWidth} = vm.runInContext('({postX, worldWidth})', game);
  f.nextWave = DT;
  game.fieldTick(DT);
  const first = f.enemies[0];
  assert.ok(first.x <= postX(3) && first.x > postX(3) - 2);
  const before = first.x;
  f.held[0] = 2;
  f.pending.push({lane: 0, kind: 'runner', at: DT});
  game.enterRelay(0);
  game.resolveRelay(true);
  assert.equal(first.x, before);
  game.fieldTick(DT);
  assert.ok(f.enemies[1].x > worldWidth - 50);
  assert.equal(game.spawn(f, 1, 'runner').x, postX(3));
});

test('Medium introduces the Breaker on wave 2 and splits armor from the pack on wave 4', () => {
  const f = game.newField(1);
  f.wave = 2;
  assert.deepEqual(Array.from(game.wavePlan(f), s => [s.kind, s.lane, s.at]), [
    ['breaker', 1, 0], ['runner', 1, 0], ['runner', 1, 1.3]
  ]);
  f.wave = 4;
  const plan = game.wavePlan(f);
  assert.deepEqual(Array.from(plan, s => [s.kind, s.lane]), [
    ['runner', 0], ['runner', 0], ['flockling', 0], ['flockling', 0], ['flockling', 0], ['armored', 2]
  ]);
  f.held[1] = 1;
  assert.deepEqual(Array.from(game.wavePlan(f).filter(s => s.kind === 'saboteur'), s => [s.lane, s.at]), [[1, 3]]);
  f.wave = 6;
  const main = game.wavePlan(f).filter(s => s.lane === 2);
  assert.ok(main.some(s => s.kind === 'breaker'));
  assert.ok(main.some(s => s.kind === 'armored' && s.at === 0));
  assert.deepEqual(Array.from(main.filter(s => s.kind === 'runner'), s => s.at), [1.5, 2.8]);
});

test('Easy, Hard and Chaos keep their original wave 2 and wave 4 formations', () => {
  for (const diff of [0, 2, 3]) {
    const f = game.newField(diff);
    f.wave = 2;
    assert.deepEqual(Array.from(game.wavePlan(f), s => s.kind),
      diff === 0 ? ['runner', 'runner'] : ['runner', 'runner', 'armored']);
    f.wave = 4;
    const plan = game.wavePlan(f);
    assert.ok(plan.some(s => s.kind === 'breaker'));
    assert.ok(!plan.some(s => s.kind === 'armored'));
  }
});

test('Hard assaults synchronize the Breaker and flank across different spawn distances', () => {
  for (const held of [[3, 0], [0, 3]]) {
    const f = game.newField(2);
    f.seed = 4210;
    f.wave = 5;
    f.held[0] = held[0];
    f.held[1] = held[1];
    const plan = game.wavePlan(f);
    const arrival = s => s.at + game.marchTime(f, s.lane, s.kind);
    const breaker = plan.find(s => s.kind === 'breaker');
    const flank = plan.find(s => s.count);
    assert.equal(Math.min(breaker.at, flank.at), 0);
    assert.ok(Math.abs(arrival(breaker) - arrival(flank)) < DT);
  }
});

test('the wave forecast uses the field guide name for one or more Armored Sheep', () => {
  const view = vm.createContext({
    document: {createElement: () => ({})}, cacheDrawing() {},
    ...vm.runInContext('({W, H, flockGuide})', game)
  });
  const filename = path.join(__dirname, '..', 'js', 'draw-field.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), view, {filename});
  const f = game.newField(1);
  f.wave = 4;
  assert.equal(view.waveRoster(game.wavePlan(f), 2), '1 Armored Sheep');
  assert.equal(view.waveRoster([{lane: 2, kind: 'armored', count: 2}], 2), '2 Armored Sheep');
});

test('Medium minimap arrows and wave labels match the next runner on each road', () => {
  const arrows = [];
  const view = vm.createContext({
    document: {createElement: () => ({})}, ivory: '', cacheDrawing() {},
    rect() {}, label() {}, farmRoad() {},
    poly(color, points) { if (color === '#edbb69') arrows.push(points[1][0]); },
    ...vm.runInContext('({W, H, clamp, postX, gateX, worldWidth, roadY, roads, routeY, done, needed, waveSpawnX, motherboardActive, bonusReady})', game)
  });
  const filename = path.join(__dirname, '..', 'js', 'draw-field.js');
  vm.runInContext(fs.readFileSync(filename, 'utf8'), view, {filename});
  const f = vm.runInContext('field = newField(1)', game);
  f.seed = 4210;
  for (const [lane, depth, name] of [[0, 0, 'North 3'], [0, 3, 'North end'], [1, 0, 'Orchard 3']]) {
    f.held[lane] = depth;
    f.wave = lane + 1;
    f.nextWave = DT;
    f.pending = [];
    const plan = game.wavePlan(f);
    assert.equal(game.waveOrigin(f, lane), name);
    game.fieldTick(DT);
    const runner = f.enemies.at(-1);
    assert.equal(runner.lane, lane);
    for (const [touch, width, left, right] of [[false, 990, 96, 885], [true, 540, 70, 448]]) {
      arrows.length = 0;
      view.touchUI = touch;
      view.drawOverview(f, plan, width);
      const x = left + (right - left) * (runner.x - view.gateX) / (view.worldWidth - view.gateX);
      assert.equal(arrows.length, 1);
      assert.ok(Math.abs(arrows[0] - x) < 1);
    }
  }
});
