'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game-harness');

test('both tier III bales reach a stopped Breaker on a steep merge and lead a moving tank', () => {
  const r = game();
  r(`gear('blueprint1','tier2-1','tier3-1');start(2);
    function lobber(x) {
      field.towers.push({x,y:routeY(field,0,x),model:1,lane:0,tier:3,hp:72,cd:0,id:'lobber'});
    }
    field.held[0]=1;fillHordes(field);
    lobber(570);const ram=spawn(field,0,'breaker',576);frames(1)`);
  assert.ok(r('field.bales.length===2 && field.bales.every(b=>Math.abs(dist(b,ram)-16)<1e-6 && b.radius===55 && b.damage===8)'));
  r('frames(42)');
  assert.ok(r('ram.x===576 && ram.hp===ram.max-16'));
  r("start(1);lobber(240);const tank=spawn(field,0,'armored',320);frames(43)");
  assert.equal(r('tank.max-tank.hp'),12);
});

test('Tier III Lobber circles overlap across the pack and hit once at the edges', () => {
  const r=game();
  r(`gear('blueprint1','tier2-1','tier3-1');start(2);
    const y=gateY(field);
    field.towers.push({x:160,y:y+50,model:1,lane:0,tier:3,hp:72,cd:0,id:'lobber'});
    const pack=[0,38,40,70,72].map(dx=>spawn(field,0,'breaker',150+dx));
    for(const e of pack)e.phase='recover';
    fieldTowers(field,DT)`);
  assert.equal(r('field.bales.map(b=>b.x).join()'),'134,166');
  r('for(let i=0;i<42;i++)fieldTowers(field,DT)');
  assert.equal(r('pack.map(e=>e.max-e.hp).join()'),'16,16,8,8,0');
});

test('a cut blocks purchases without charging Scrap and a powered junction still works', () => {
  const r = game();
  r(`start(2);field.held[0]=2;field.held[1]=2;fillHordes(field);
    const p=field.player;
    p.x=465;p.y=routeY(field,0,p.x);
    field.outages=[{lane:0,depth:1,remaining:25}];buildPanel()`);
  assert.ok(r('!panel && notice.includes("North 1") && notice.includes("25s") && field.scrap===60'));
  r(`p.x=680;p.y=routeY(field,0,p.x);
    field.outages=[{lane:0,depth:2,remaining:20}]`);
  assert.equal(r('placementIssue(field,p)'), '');
  r('field.outages.push({lane:1,depth:2,remaining:DT});buildPanel()');
  assert.ok(r('!panel && field.scrap===60 && towerOffline(field,p)'));
  r('frames(1);buildPanel();choose()');
  assert.ok(r('field.scrap===30 && !towerOffline(field,field.towers[0])'));
});

test('timed assaults and Stampedes keep scheduled origins through capture and resume', () => {
  for (const diff of [2,3]) {
    const r = game();
    r(`start(${diff});field.wave=5;field.nextWave=DT;
      const flank=field.wave%field.held.length;
      field.held[flank]=2;fillHordes(field);
      frames(1);enterRelay(flank);resolveRelay(true);reload()`);
    assert.ok(r('waveSpawnX(field,flank)>postX(3) && field.pending.some(s=>s.count && s.lane===flank && s.x===postX(3))'));
    if (diff===3) {
      r("field.pending=[];planEvent(field,true);advanceEvent(field,10)");
      assert.ok(r('field.pending.length===5 && field.pending.every(s=>s.x===waveSpawnX(field,s.lane))'));
    }
  }
});

test('discarded relay rolls Dash back to entry, including battery autosaves and both exits', () => {
  for (const exit of [0,1,2]) {
    const r = game();
    r(`gear('dash','double1','battery');start();dash();frames(12);field.hits=1;
      const remaining=field.recharge;enterRelay(0);frames(300);hitDaisy(arena)`);
    assert.ok(r('field.charges===2 && field.batterySpent'));
    if (exit) r(`pauseGame();panel.sel=${exit};choose()`);
    r('reload()');
    assert.ok(r('field.batterySpent && field.charges===1 && field.recharge===remaining && !field.dashTime'));
    r('enterRelay(0);frames(300);resolveRelay(true);reload()');
    assert.ok(r('field.charges===2 && field.recharge===0'));
  }
});

test('the lever warns about an unfinished road and keeps captures open until confirmed', () => {
  for (let diff=0;diff<=2;diff++) {
    const r=game();
    r(`start(${diff});field.scrap=200;field.held.fill(5);field.held[0]=4;fillHordes(field);
      const lever=fieldObjects(field).find(o=>o.type==='lever');
      const post=fieldObjects(field).find(o=>o.type==='post');
      function visit(o) {Object.assign(field.player,{x:o.x,y:o.y});use()}
      visit(lever)`);
    assert.match(r('panel.body'),/One road remains unpowered.*no longer capture relays/);
    assert.match(r('panel.body'),/Bellwether/);
    assert.equal(r('panel.rows[1].label'),'Keep exploring');
    r('panel.sel=1;choose();visit(post)');
    assert.ok(r("mode==='arena' && field.bossLane===-1"));
    r('resolveRelay(true);visit(lever)');
    assert.doesNotMatch(r('panel.body'),/unpowered|no longer capture/);
  }
});

test('throwing the lever locks unfinished posts through reload but allows repairs and fences', () => {
  for (let diff=0;diff<=2;diff++) {
    const r=game();
    r(`start(${diff});field.scrap=200;field.held.fill(5);field.held[1]=4;fillHordes(field);
      const post=fieldObjects(field).find(o=>o.type==='post');
      function visit(o) {Object.assign(field.player,{x:o.x,y:o.y});use()}
      visit(fieldObjects(field).find(o=>o.type==='lever'));choose()`);
    for (const reload of [false,true]) {
      if (reload) r('reload()');
      assert.ok(r("field.bossLane===0 && !fieldObjects(field).some(o=>o.type==='post' || (o.type==='lever' && o.lane===1))"));
      r('visit(post);enterRelay(1)');
      assert.ok(r("mode==='field' && !arena && field.held[1]===4"));
      assert.match(r('placementIssue(field,field.player)'),/Relay captures are locked/);
    }
    r(`field.outages.push({lane:1,depth:4,remaining:25});
      visit(fieldObjects(field).find(o=>o.type==='repair'));use();choose()`);
    assert.ok(r('!field.outages.length && fenceAt(field,1,4)'));
  }
});

test('reloading immediately after pulling the lever keeps one boss and its reinforcements', () => {
  for (let diff=0;diff<=3;diff++) {
    const r=game();
    r(`start(${diff});field.held.fill(5);fillHordes(field);
      const lever=fieldObjects(field).find(o=>o.type==='lever');
      Object.assign(field.player,{x:lever.x,y:lever.y});use()`);
    assert.doesNotMatch(r('panel.body'),/unpowered|no longer capture/);
    assert.match(r('panel.body'),diff===3 ? /Motherboard/ : /Bellwether/);
    r('choose();reload();startBoss(0)');
    assert.ok(r('field.bossLane===0 && field.enemies.length===1 && !field.hordes.length'));
    assert.equal(r('field.pending.length'),diff===3 ? 0 : diff+1);
  }
});

test('a burst cannot skip Motherboard phases, surviving shields pause exposure and persist', () => {
  const r=game();
  r(`start(3);field.held.fill(5);fillHordes(field);startBoss(0);overload(field,4);
    function burst() { for(let i=0;i<100;i++) wound(field,mainframe(field),50); }`);
  for (const stage of [1,2]) {
    r('burst();frames(1);checkpoint();reload()');
    assert.equal(r('mainframe(field).stage'),stage);
    assert.equal(r('mainframe(field).hp'),r('mainframe(field).max')*(stage===1 ? .7 : .35));
    assert.ok(r('!bossOpen(mainframe(field)) && mainframe(field).shield>0'));
    const hp = r('mainframe(field).hp'), exposed = r('mainframe(field).exposed');
    r('burst();frames(178)');
    assert.equal(r('mainframe(field).hp'),hp);
    assert.equal(r('mainframe(field).exposed'),exposed);
    r('frames(1)');
    assert.ok(r('!mainframe(field).shield && bossOpen(mainframe(field))'));
  }
  r('burst();frames(1)');
  assert.equal(r('field.finished'),'victory');
});

test('defeat requires defensive participation, credits assists once and leaves victory intact', () => {
  const r = game();
  r(`start();field.parts=8;spawn(field,0,'runner',110).hp=3;frames(1);finish('defeat')`);
  assert.equal(r('profile.parts'),0);
  r(`start();field.parts=8;const runner=spawn(field,0,'runner',110);
    wound(field,runner,5);wound(field,runner,4);checkpoint();reload();frames(1);
    const spy=spawn(field,0,'saboteur',field.player.x);field.player.y=spy.y;use();frames(1);
    checkpoint();reload();finish('defeat')`);
  assert.equal(r('field.deposit'),2);
  r("start();field.parts=8;finish('victory')");
  assert.equal(r('field.deposit'),8);
});

test('existing saves retain earned defeat credit, invalid counters are rejected', () => {
  const r = game();
  r(`start();field.parts=7;delete field.defenseKills;checkpoint();reload()`);
  assert.equal(r('field.defenseKills'),4);
  assert.ok(r('!validField({...field,defenseKills:-1})'));
});
