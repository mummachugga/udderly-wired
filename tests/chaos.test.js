'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game-harness');

function chaosGame() {
  const r = game();
  r(`profile.eligible=true;profile.parts=30;buy(chaos);
    start(3);field.scrap=scrapCap;
    function capture(lane) {enterRelay(lane);resolveRelay(true)}
    function own(...held) {field.held=held;field.hordes=[];field.lastHorde=-1;fillHordes(field)}
    function tower(x,y,model=0,tier=1) {
      const t={x,y,id:'tower-'+(++field.serial),lane:laneAt(field,{x,y}),model,tier,hp:tierHP[model][tier-1],cd:0};
      field.towers.push(t);return t
    }
    function assault() {own(5,5,5,5,5);startBoss(0);return mainframe(field)}
  `);
  return r;
}

test('a secret purchase requires the qualifying victory and survives a fresh run', () => {
  const r=game();
  r('profile.parts=100;recordVictory(2,20);battleMenu()');
  assert.ok(r('!unlocked(3) && panel.rows.length===3 && !buy(chaos)'));
  r('profile.eligible=true;profile.parts=29');
  assert.ok(r('!buy(chaos)'));
  r('profile.parts=30;buy(chaos);readSave();battleMenu()');
  assert.ok(r("unlocked(3) && !profile.parts && !buy(chaos) && panel.rows[3].label==='Udder Chaos'"));
  r('panel.sel=3;choose();choose()');
  assert.ok(r('field.diff===3 && roads(field).length===5 && needed(field)===5 && field.scrap===60'));
});

test('the guide and first-contact warnings are independent, queued, paused and persistent', () => {
  const r=game();
  r('profile.introductions=[];loreMenu()');
  assert.equal(r('panel.tab'), 'how');
  r('start();returnYard();enterHomeBase();loreMenu()');
  assert.ok(r("panel.tab==='sheep' && panel.rows[0].label==='Runner'"));
  r('guideMenu();choose()');
  assert.ok(r("!profile.introductions.length && panel.title==='Runner'"));
  r(`start();field.pending=['runner','shocker'].map(kind=>({kind,lane:0,at:0}));frames(1);
    const now = field.time;frames(30)`);
  assert.ok(r("panel.type==='Warning: New Sheep Approaches' && panel.portraitKind==='runner' && field.time===now"));
  r('choose()');
  assert.equal(r('panel.portraitKind'),'shocker');
  r('backPanel();reload();frames(1)');
  assert.ok(r('!panel && field.time>now && profile.introductions.length===2'));
  r('enterRelay(0);frames(20)');
  assert.ok(r("panel.portraitKind==='pursuer' && !arena.time"));
  r(`choose(); const n=arena.nodes.findIndex(n=>n.guarded);arena.reel=n-1;
    Object.assign(arena.player,{x:arena.nodes[n].x,y:arena.nodes[n].y});arenaUse()`);
  assert.equal(r('panel.portraitKind'),'guard');
  r('choose();reload();enterRelay(0)');
  assert.ok(r("!panel && profile.introductions.includes('guard')"));
});

test('the Sheep ledger reveals entries when their difficulty unlocks, before first contact', () => {
  const r = game();
  const labels = () => Array.from(r('guideMenu();panel.rows'), row => row.label);
  const easy = ['Runner','Flockling','Shocker','Breaker Ram','Pursuer','Guard'];
  const medium = [...easy,'Armored Sheep','Saboteur'];
  const hard = [...medium,'Veterinarian'];
  const missing = 'Missing ???';
  r('profile.introductions=[];start();returnYard();enterHomeBase()');
  assert.deepEqual(labels(), [...easy,...Array(5).fill(missing)]);
  assert.ok(r('panel.rows.slice(6).every(row => row.locked && row.reason && !row.note && !row.run)'));
  r('panel.sel=6;choose()');
  assert.ok(r("panel.tab==='sheep' && panel.ledger && !panel.portraitKind && panel.body.includes('Unlock more difficulties')"));

  r('recordVictory(0,60)');
  assert.deepEqual(labels(), [...medium,missing,missing,missing]);
  assert.equal(r('panel.tab'), 'sheep');
  r('recordVictory(1,60)');
  assert.deepEqual(labels(), [...hard,missing,missing]);
  r('recordVictory(2,60);profile.eligible=true;profile.parts=30');
  assert.deepEqual(labels(), [...hard,missing,missing]);
  r('buy(chaos);readSave()');
  assert.deepEqual(labels(), [...hard,'Battering Ram','EMP Ewe']);
  r('panel.sel=10;choose()');
  assert.equal(r('panel.type'), 'Sheep · Udder Chaos · 3 roads');
  assert.ok(r("panel.portraitKind==='emp' && !profile.introductions.length"));
});

test('difficulty and captured roads control which sheep appear', () => {
  const r=chaosGame();
  r(`function kinds(diff,completed=0) {
    const f=newField(diff);f.held=f.held.map((_,i)=>i<completed?5:1);
    const found=new Set();
    for(f.wave=1;f.wave<=18;f.wave++)for(const entry of wavePlan(f))found.add(entry.kind);
    return [...found].sort().join(',');
  }`);
  const roster = ['runner','flockling','breaker','shocker'];
  for (const [diff,count,added] of [[0,0,[]],[1,0,['armored','saboteur']],[2,0,['vet']],
    [3,0,[]],[3,1,['ram']],[3,2,[]],[3,3,['emp']]]) {
    roster.push(...added);
    assert.equal(r('kinds('+diff+','+count+')'),roster.sort().join(','));
  }
});

test('Hordes rotate, double up and retain independent timers and partial releases', () => {
  const r=chaosGame();
  r('start(2);own(5,5,5,3)');
  assert.equal(r("field.hordes.map(h=>h.depth).join()"),'4,5');
  r('start(3);field.scrap=scrapCap;own(3,4,4,5,1);field.hordes[0].remaining=11;capture(2)');
  assert.ok(r('field.hordes.length===3 && field.hordes[0].remaining===11 && new Set(field.hordes.map(h=>h.lane)).size===3'));
  r(`own(3,4,5,5,5);field.hordes.find(h=>h.depth===4).remaining=4;
    field.hordes.find(h=>h.depth===5&&h.lane===0).remaining=9;
    capture(0);checkpoint();reload()`);
  assert.equal(r("field.hordes.map(h=>h.remaining).sort((a,b)=>a-b).join()"),'9,30');
  r(`own(2,5,5,5,5);field.hordes[2].remaining=DT;frames(1);checkpoint();reload()`);
  assert.ok(r('field.enemies[0].x>postX(5)-2 && field.pending.length===3 && field.pending.every(s=>s.relay===5)'));
  r('capture(0);capture(0);capture(0)');
  assert.ok(r('!field.hordes.length && !field.pending.length && field.enemies.length===1'));
});

test('the fourth road triggers exactly one coordinated attack, saved across the countdown', () => {
  const r=chaosGame();
  r('own(5,5,5,4,2);startBoss(1);capture(3);field.nextWave=40;frames(240);checkpoint();reload()');
  assert.ok(r("field.bossLane===-1 && field.counterattack && field.event.key==='stampede'"));
  r('frames(361)');
  assert.equal(r('new Set([...field.pending,...field.enemies].map(s=>s.lane)).size'),5);
  r('capture(4);checkpoint();reload()');
  assert.ok(r('!field.event && field.counterattack'));
});

test('the Saboteur bypasses sentries, towers, chains, bales, healing and contact damage', () => {
  const r=chaosGame();
  r(`const spy=spawn(field,0,'saboteur',161);
    field.heads=2;Object.assign(field.player,{x:spy.x,y:spy.y});
    tower(130,spy.y);tower(200,spy.y,2);tower(235,spy.y,1);
    const runner=spawn(field,0,'runner',193);runner.hp=100;
    field.bales.push({x:spy.x,y:spy.y,wait:0});
    frames(1)`);
  assert.ok(r('spy.hp===6 && !spy.slow && field.hits===3 && runner.hp<100'));
  r("spy.hp=3;spawn(field,0,'vet',199);frames(2)");
  assert.equal(r('spy.hp'),3);
  r('use();frames(1)');
  assert.ok(r("!panel && !field.enemies.includes(spy) && !owns(field,'adapter')"));
});

test('Daisy kills the spy with exactly two shots at each rank or one Catch over a fence', () => {
  for (const rank of [0,1,2]) {
    const r=chaosGame();
    r(`gear('adapter',...['voltage1','voltage2'].slice(0,${rank}));start(1);
      enterRelay(0);resolveRelay(true);use();choose();
      let spy=spawn(field,0,'saboteur',postX(1));frames(1);
      field.player.x=spy.x-50;field.player.y=spy.y;fire(field);frames(54)`);
    assert.equal(r('spy.hp'),3-rank);
    r('fire(field);frames(8)');
    assert.ok(r('!field.enemies.length && !field.outages.length'));
    r("spy=spawn(field,0,'saboteur',postX(1));field.player.x=spy.x;frames(1);use()");
    assert.ok(r('!spy.hp && !panel && field.fences.length===1'));
  }
});

test('cut power affects only the damaged segment, restores automatically or via one interaction', () => {
  const r=chaosGame();
  r(`own(3,1,0,0,0);
    const spy=spawn(field,0,'saboteur',postX(3));
    tower(postX(3)-65,routeY(field,0,postX(3)-65));
    tower(postX(2)-65,routeY(field,0,postX(2)-65));frames(120);checkpoint();reload();frames(360)`);
  assert.ok(r('field.outages.length===1 && field.held[0]===3 && towerOffline(field,field.towers[0]) && !towerOffline(field,field.towers[1])'));
  r('field.player.x=postX(3);field.player.y=routeY(field,0,postX(3));use()');
  assert.ok(r('!field.outages.length && !panel'));
  r('field.outages.push({lane:0,depth:3,remaining:DT});frames(1)');
  assert.ok(r('!towerOffline(field,field.towers[0])'));
});

test('tier changes keep prior damage and cooldown, and tier III defenses mitigate specific hazards', () => {
  const r=chaosGame();
  r(`gear('tier2-0','tier3-0');start();field.scrap=200;
    makeDemo=()=>({});buildPanel();choose();let t=field.towers[0];t.hp=20;t.cd=.45;buildPanel();choose()`);
  assert.ok(r('t.hp===32 && t.cd===.45 && t.tier===2'));
  r('buildPanel();choose();damageTower(field,t,20);checkpoint();reload()');
  assert.equal(r('field.towers[0].hp'),35);
  r('t=tower(500,200,1,3);disableTower(t,5)');
  assert.equal(r('t.disabled'),2.5);
  r("t=tower(550,200,2,3);effect(field,'pulse',550,200);advanceEffects(field,DT)");
  assert.equal(r('t.hp'),56);
});

test('version 7 saves migrate the active Horde, tier HP and guide without losing research', () => {
  const r=game();
  r(`gear('tier2-0');start(2);const old=JSON.parse(memorySave);
    old.version=7;old.field.horde={lane:2,remaining:12};delete old.field.hordes;
    old.field.towers=[{id:'a',x:170,y:350,lane:0,model:0,tier:2,hp:20,cd:.3}];
    for(const key of ['guide','introductions','motherboard','bossUnread'])delete old.profile[key];
    localStorage.setItem(SAVE,JSON.stringify(old));reload()`);
  assert.ok(r('field.hordes.length===2 && field.hordes[0].remaining===12 && field.towers[0].hp===32 && profile.guide'));
  r('field.hordes[1]={...field.hordes[0]}');
  assert.ok(r('!validField(field)'));
});

test('a final-post lockdown freezes the field and charges only on survival', () => {
  const r=chaosGame();
  r(`own(4,0,0,0,0);enterRelay(0);arena.nodes.forEach(n=>n.powered=true);
    const before=field.scrap;frames(1);frames(180)`);
  assert.ok(r('arena.lockdown>6 && arena.second.pursuer && field.time===0 && field.scrap===before'));
  r('arena.hits=1;arena.grace=0;Object.assign(arena.pursuer,arena.player,{arrive:0});frames(1)');
  assert.ok(r('!arena && field.stun===5 && field.penalty===1 && field.scrap===before'));
  r('frames(301);enterRelay(0);arena.nodes.forEach(n=>n.powered=true);arena.grace=12;frames(601)');
  assert.ok(r('!arena && field.scrap===before+16-65 && field.held[0]===5 && field.parts===2'));
});

test('the Motherboard crosses lanes, takes hits on its whole body and cannot be stalled', () => {
  const r=chaosGame();
  r(`const b=assault(); b.x=800;b.sweep=DT;
    const north=tower(799,roadY(0)),south=tower(799,roadY(4));
    const behind=tower(600,roadY(2));frames(1)`);
  assert.ok(r('north.hp===12 && south.hp===12 && behind.hp===32 && b.x<800 && b.hp<b.max && b.y===gateY(field)'));
  r(`b.hp=b.max*.7;frames(1);b.strike={kind:'missiles',targets:[{x:799,y:122}],remaining:.9};
    checkpoint();reload()`);
  assert.ok(r("mainframe(field).stage===1 && mainframe(field).strike.kind==='missiles'"));
  r(`for(let i=0;i<5;i++){
    const p=fieldObjects(field).find(o=>o.lane===i&&o.type==='circuit');
    field.player.x=p.x;field.player.y=p.y;use();
  }
  checkpoint();reload();const m=mainframe(field);m.hp=m.max*.35;const x=m.x;frames(60)`);
  assert.ok(r('m.circuits.length===5 && !m.strike && m.stage===2 && m.x===x && m.exposed>0 && !fieldObjects(field).some(o=>o.type==="circuit")'));
});

test('a Motherboard victory saves once before credits, then opens the full report', () => {
  const r = chaosGame();
  r('field.parts=17; assault().hp=0; frames(1)');
  assert.ok(r("mode==='credits' && !panel && !saved && profile.motherboard && victories.has(3)"));
  assert.equal(r('JSON.parse(localStorage.getItem(SAVE)).profile.parts'), 17);
  r('const wonAt=field.time; frames(1200); leaveCredits()');
  assert.ok(r("mode==='result' && field.time===wonAt && panel.title==='The last recording'"));
  assert.match(r('panel.body'), /17 banked/);
  r('backPanel()');
  assert.ok(r("mode==='yard' && profile.parts===17 && profile.motherboard && !saved"));
});

test('the east road replays credits without altering a checkpoint or the west exit', () => {
  const r = game();
  r("start(); field.parts=9; returnYard(); const checkpointData=localStorage.getItem(SAVE)");
  r("keys.add('KeyD'); frames(240)");
  assert.ok(r("mode==='yard' && yard.x===W-63 && !fade"));
  r('yard.y=250; frames(90)');
  assert.ok(r("mode==='credits' && !keys.size"));
  r('leaveCredits(); yardGoal=creditsPath; frames(240)');
  assert.equal(r('mode'), 'credits');
  r('leaveCredits()');
  assert.ok(r("mode==='yard' && !field && saved.parts===9 && localStorage.getItem(SAVE)===checkpointData"));
  r("yard.y=250; keys.add('ArrowLeft'); frames(240)");
  assert.equal(r('mode'), 'title');
});

test('boss page stays completely hidden on sight, defeat and a tied last tick', () => {
  for (const result of ['defeat','tie','win']) {
    const r=chaosGame();
    r("profile.introductions=[];assault();frames(1)");
    assert.ok(r('!profile.motherboard && !panel'));
    if (result!=='defeat') r('mainframe(field).hp=0');
    if (result!=='win') r('field.farm=0');
    r('frames(1)');
    assert.equal(r('mode'), result === 'win' ? 'credits' : 'result');
    r('enterHomeBase();guideMenu()');
    assert.equal(r('profile.bossUnread'),result==='win');
    assert.equal(r('panel.rows.some(o=>o.label==="The Motherboard")'),result==='win');
    if (result==='win') {
      r('panel.sel=panel.rows.length-1;choose();readSave()');
      assert.ok(r("!profile.bossUnread && profile.motherboard && panel.body.includes('1900 HP')"));
    }
  }
});

test('armor screens the pack, heals are selective and EMP charges can be interrupted', () => {
  const r=chaosGame();
  r(`let tank=spawn(field,0,'armored',900),runner=spawn(field,0,'runner',940);
    frames(160);wound(field,tank,1);wound(field,tank,11)`);
  assert.ok(r('runner.x>tank.x && tank.hp===34'));
  r("spawn(field,0,'vet',tank.x+90);frames(1)");
  assert.equal(r('tank.hp'),41);
  r(`const target=tower(1300,400);target.cd=10;
    let bomb=spawn(field,2,'emp',1350);frames(120);bomb.hp=0;frames(60)`);
  assert.ok(r('!target.disabled'));
  r("bomb=spawn(field,2,'emp',1350);frames(150)");
  assert.ok(r('target.disabled===5 && towerOffline(field,target)'));
});

test('a charge hits each crossed tower once and a fence stops the ram first', () => {
  for (const fenced of [true,false]) {
    const r=chaosGame();
    r(`own(1,0,0,0,0);
      const y=routeY(field,0,postX(1)), first=tower(467,y);tower(430,y);
      if (${fenced}) field.fences.push({lane:0,depth:1,hp:40});
      const ram=spawn(field,0,'ram',566);
      frames(40)`);
    assert.ok(r('ram.rush.wind>0 && first.hp===32'));
    r('checkpoint();reload();frames(62)');
    assert.ok(r("field.enemies[0].phase==='recover' && field.enemies[0].wait>1"));
    assert.equal(r('field.towers.map(t=>t.hp).join()'),fenced ? '32,32' : '8,8');
    if (fenced) assert.equal(r('field.fences[0].hp'),12);
  }
});

test('fifth-wave warnings and simultaneous Horde releases use live field time', () => {
  const r=chaosGame();
  r(`own(5,5,0,0,0);field.wave=5;field.nextWave=10;frames(1);
    const ev=field.event;enterRelay(3);frames(20)`);
  assert.ok(r('ev.remaining===10 && !ev.active'));
  r("resolveRelay(true);ev.key='escape';ev.remaining=DT;frames(1)");
  assert.ok(r('field.pending.length===9 && field.enemies.length===3 && field.hordes.length===3'));
  r(`field.event={key:'blackout',lanes:[],remaining:DT,active:false};
     const money=field.scrap;frames(80);checkpoint();reload()`);
  assert.ok(r("eventActive(field,'blackout') && field.scrap===money && !('shortage' in countermeasures)"));
  assert.ok(r('field.enemies.every(e=>e.fromHorde)'));
});

test('shocks and guards scale with difficulty without charging for a failed capture', () => {
  for (let diff=0;diff<=3;diff++) {
    const r=game();
    r(`start(${diff});field.scrap=80;field.held[0]=3;fillHordes(field);enterRelay(0);
      const a=arena;const i=a.nodes.findIndex(n=>n.guarded);
      const u=a.edges.find(edge=>edge[1]===i)[0];
      a.leads.push({from:u,to:i,t:.999,phase:'advance'});
      frames(1)`);
    assert.equal(r('a.pulses.length'),diff ? 1 : 0);
    r(`a.nextArc=DT;frames(1);
      const j=a.nodes.findIndex((n,k)=>n.guarded&&k!==i);
      summonRing(a,j);a.leads.push({from:0,to:j,t:.5,phase:'contest'});
      a.grace=5;frames(182)`);
    assert.equal(r('!!a.nodes[j].reinforced'),diff>=2);
    assert.equal(r('a.guards.length'),diff>=2 ? 5 : 4);
    assert.equal(r('!!a.second'),diff===3);
    assert.equal(r('!!a.arcIndex'),diff>=2);
    r('resolveRelay(false)');
    assert.ok(r('field.held[0]===3 && field.scrap===80 && field.stun===5'));
  }
});

test('boot overrides the flock simultaneously without payout, damage or a second reset on resume', () => {
  const r=chaosGame();
  r(`own(5,5,5,5,5);field.wave=50;field.nextWave=DT;field.penalty=3;
    field.event={key:'stampede',lanes:[],active:false,remaining:DT};
    field.pending=[...wavePlan(field),{kind:'flockling',lane:0,relay:5,at:DT}];
    field.farm=68;field.defenseKills=9;field.scrap=147;
    field.drops.push({x:718,y:210,value:4,age:1});
    const t=tower(634,210);t.hp=17;t.disabled=2;
    field.fences.push({lane:1,depth:2,hp:30});
    const kinds=['runner','shocker','breaker','saboteur','flockling','armored','vet','ram','emp'];
    const positions=kinds.map((kind,i)=>{
      const e=spawn(field,i%5,kind,620+i*100);
      e.defended=true;e.hypnotized=i===0;e.fromHorde=i===4;
      return [e.x,e.y];
    });
    effect(field,'pulse',632,210);
    const assets=()=>JSON.stringify([field.farm,field.scrap,field.defenseKills,field.towers,field.fences,field.drops,field.hits]);
    const before=assets();startBoss(2);`);
  assert.ok(r(`field.enemies.length===1 && mainframe(field).hp===1900 && assets()===before &&
    field.effects.length===positions.length && field.effects.every((fx,i)=>fx.kind==='override' &&
      fx.life===overrideDuration && fx.x===positions[i][0] && fx.y===positions[i][1])`));
  assert.ok(r('!field.event && !field.penalty && !field.pending.length && !field.hordes.length && !wavePlan(field).length'));
  r('reload();startBoss(2)');
  assert.ok(r('assets()===before && field.effects.length===positions.length && mainframe(field).age===0'));
  r('frames(120)');
  assert.ok(r(`field.effects.length===0 && field.towers[0].hp===17 && field.farm===68 &&
    field.scrap===147 && field.defenseKills===9 && field.drops.length===1 && field.enemies.length===1 &&
    field.wave===50 && field.nextWave===DT && !field.event && !field.pending.length`));
});

test('Orchard shuts down Emergency Deployment during warning, in the queue and for future strikes', () => {
  for (const fired of [false,true]) {
    const r=chaosGame();
    r(`const boss=assault();boss.stage=1;boss.hp=900;boss.cycle=3;
      planStrike(field,boss)`);
    assert.equal(r('boss.strike.kind'),'flock');
    if (fired) r('fireStrike(field,boss)');
    r('overload(field,1);reload()');
    assert.ok(r('!mainframe(field).strike && !field.pending.length && deploymentStatus(field).includes("Hatches shut")'));
    assert.ok(r(`Array.from({length:12},()=>{planStrike(field,mainframe(field));return mainframe(field).strike.kind})
      .every(kind=>kind!=='flock')`));
    r('field.wave=5;field.nextWave=DT;frames(900)');
    assert.ok(r('field.enemies.length===1 && field.wave===5 && !field.event && !field.pending.length'));
  }
});

test('old Motherboard saves discard scheduled waves without replaying the override', () => {
  const r=chaosGame();
  r(`const boss=assault();boss.age=14;boss.hp=850;
    field.event={key:'takeover',lanes:[0,1],active:false,remaining:DT};
    field.pending=[{kind:'runner',lane:1,at:DT,count:4}];
    spawn(field,0,'flockling',1200);checkpoint();reload();frames(2)`);
  assert.ok(r('mainframe(field).age>14 && mainframe(field).hp===850 && !field.event && !field.pending.length && field.enemies.length===2'));
});

test('Bellwether fights retain their active sheep, queued enemies and normal waves', () => {
  const r=game();
  r(`start(2);field.held.fill(5);fillHordes(field);
     const sheep=spawn(field,1,'runner',900);
     field.pending.push({kind:'armored',lane:2,at:DT});field.nextWave=DT;
     startBoss(0);frames(1)`);
  assert.ok(r(`field.enemies.includes(sheep) && field.enemies.some(e=>e.kind==='armored') &&
    field.enemies.some(e=>e.kind==='boss') && field.wave===2 && field.pending.length>=3`));
});

test('boss special attacks, a safe gap and all five reinforcement roads survive the save format', () => {
  const r=chaosGame();
  r(`const boss=assault();boss.x=1400;
    const t=tower(1340,208);field.player.x=1360;field.player.y=440;
    planStrike(field,boss);field.player.y=boss.strike.gap;
    fireStrike(field,boss);checkpoint();reload();frames(20)`);
  assert.ok(r('field.hits===3 && mainframe(field).waves.length===1'));
  r(`const b=mainframe(field);
    b.strike={kind:'emp',targets:[]};fireStrike(field,b);frames(16)`);
  assert.ok(r('field.towers[0].disabled>3'));
  r("b.strike={kind:'flock',targets:[]};fireStrike(field,b);checkpoint();reload();frames(1)");
  assert.equal(r("new Set(field.enemies.filter(e=>e.kind==='flockling').map(e=>e.lane)).size"),5);
});
