'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game-harness');
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7, a + ' != ' + b);

test('first guarded post is playable with the starter gun, zero equipment and one tower', () => {
  const r = game();
  r('start();buildPanel();choose();enterRelay(0)');
  assert.equal(r('field.scrap'),30);
  assert.equal(r('zapper(field,false)'),null);
  assert.equal(r('profile.lore.length'),0);
  r(`for (const [u,v] of [...arena.edges]) {
    const a=arena;
    function stand(i){a.player.x=a.nodes[i].x; a.player.y=a.nodes[i].y;arenaUse()}
    stand(u);stand(v);
    if (a.guards.length) {
      frames(46);
      const guard=a.guards[0], p=a.player;
      const length=dist(guard,p);
      p.ax=(guard.x-p.x)/length;p.ay=(guard.y-p.y)/length;
      fire(a);frames(16);fire(a);frames(8);
      if (a.guards.length) throw Error('Starter shots missed');
    }
    for(let i=0;i<130&&arena&&!a.nodes[v].powered;i++) tick(DT);
  }`);
  assert.ok(r('!arena && field.held[0]===1 && field.parts===2 && field.scrap===21'));
  assert.ok(r("profile.pending.includes('wire') && !profile.lore.length"));
  r('frames(1800)');
  assert.equal(r('field.scrap'),21);
});

test('banked Parts unlock distinct lines in order, leave saved loadouts alone and carry to Hard', () => {
  const r = game();
  r("start();field.parts=7;field.defenseKills=4;finish('defeat');enterHomeBase()");
  assert.equal(r('profile.parts'),4);
  r('start();leaveLevel();enterHomeBase();marketMenu();choose();choose()');
  assert.equal(r('profile.parts'),0);
  r("profile.parts=100;researchPanel(0,1);choose()");
  assert.equal(r('profile.parts'),100);
  r("for(const index of [4,5,0,1,2,3]) {panel.sel=index;choose()}");
  assert.equal(r('profile.parts'),58);
  r('closePanel();reload()');
  assert.equal(r('zapper(field,false)'),null);
  r('start(2)');
  for (const relay of [true,false]) {
    const w = r('zapper(field,'+relay+')');
    assert.equal(w.damage,relay ? 6 : 5);
    near(w.period,(relay ? .24 : .9)/1.3);
    near(w.life*480,(relay ? 244.8 : 100)*1.3);
  }
  assert.equal(r('Math.ceil(8/zapper(field,true).damage)'),2);
  assert.equal(r('field.hits'),3);
});

test('tower, Daisy and sentry drops merge and credit exactly once, including across checkpoints', () => {
  const r = game();
  r(`start(); buildPanel();choose();
    let e=spawn(field,0,'runner',270);e.hp=3;
    frames(1);`);
  assert.equal(r('field.drops[0].value'),4);
  assert.equal(r('field.scrap'),30);
  r("for(let i=0;i<4;i++)spawn(field,0,'runner',271+i).hp=0; frames(1);checkpoint();reload()");
  assert.deepEqual(Array.from(r('field.drops'),d=>d.value),[20]);
  r('field.player.x=field.drops[0].x-33;field.player.y=field.drops[0].y;frames(3)');
  assert.ok(r('!field.drops[0].pulling'));
  r('field.player.x++;frames(1);checkpoint();reload();frames(5);checkpoint();reload();frames(2)');
  assert.equal(r('field.scrap'),50);
  assert.equal(r('field.drops.length'),0);
  r("spawn(field,0,'runner',160).hp=3;frames(1)");
  assert.equal(r('field.drops[0].value'),4);
  r(`gear('adapter','magnet','pull1','pull2');start();
    const target=spawn(field,0,'runner',field.player.x+90);target.hp=3;
    field.player.y=target.y;field.headCD[0]=2;fire(field);frames(40)`);
  assert.equal(r('field.scrap'),64);
  assert.equal(r('field.drops.length'),0);
});

test('magnet sweeps a junction without passive income and unclaimed Scrap is discarded', () => {
  for (const [keys,radius] of [['',32],["'magnet'",90],["'magnet','pull1'",130],["'magnet','pull1','pull2'",175]]) {
    const r = game();
    r(`gear(${keys});start(2);field.player.x=900;
      for (const d of [${radius},-${radius},${radius+30}]) dropScrap(field,{x:900,y:field.player.y+d});
      frames(60)`);
    assert.equal(r('field.scrap'),68);
    assert.equal(r('field.drops.length'),1);
    r("finish('defeat')");
    assert.ok(r('!field.drops.length && !profile.parts'));
  }
});

test('two long dashes recharge sequentially at 4 and 8 seconds across worlds, pulse cannot spend battery', () => {
  const r = game();
  r(`gear('dash','quick1','stride1','double1','battery'); start();
    field.hits=1;effect(field,'pulse',field.player.x,field.player.y);dash();frames(15)`);
  near(r('field.player.x'),145+87.5);
  assert.ok(r('field.hits===1 && !field.batterySpent'));
  r('dash();frames(15);enterRelay(0);arenaUse();frames(209)');
  assert.equal(r('field.charges'),0);
  r('frames(1)');
  assert.equal(r('field.charges'),1);
  r('frames(240)');
  assert.ok(r('field.charges===2 && !field.recharge'));
  r("keys.add('KeyD');dash();frames(15);dash();frames(15);frames(30)");
  assert.ok(r('arena.reel===0 && !arena.links.length && dist(arena.player,arena.nodes[0])<=reach+1e-8'));
  r('fire(arena)');
  assert.ok(r('arena.shots.length'));
});

test('battery saves active wiring once, rollback retains spent cell and normal recovery restores six hearts', () => {
  const r = game();
  r(`gear('monitor','cardio1','cardio2','battery','cell1','surge1');start();
    field.hits=1;enterRelay(0);arenaUse();Object.assign(arena.pursuer,{...arena.player,arrive:0});frames(1)`);
  assert.ok(r('arena.hits===2 && arena.grace===3 && arena.reel===0 && field.batterySpent && !profile.counts.relay'));
  r('reload();enterRelay(0);Object.assign(arena.pursuer,{...arena.player,arrive:0});frames(1)');
  assert.ok(r('!arena && field.stun===5 && profile.counts.relay===1'));
  r('frames(300);checkpoint();reload()');
  assert.ok(r('field.batterySpent && field.hits===6'));
  r("start();field.hits=1;Object.assign(field.player,spawn(field,0,'runner',600));frames(1);reload()");
  assert.ok(r('field.hits===2 && field.grace===3 && field.batterySpent && !profile.counts.field'));
});

test('old checkpoints keep their last barn wall and charge once per knockout across resumes', () => {
  const r = game();
  r(`start();const old=JSON.parse(memorySave);old.version=6;old.field.wall=40;delete old.field.fences;
     localStorage.setItem(SAVE,JSON.stringify(old));reload();field.nextWave=60`);
  assert.equal(r('field.fences.length'),0);
  assert.equal(r('field.wall'),40);
  for (const [i, cost] of [5,10,15,15].entries()) {
    const before = r('field.farm');
    assert.equal(r('nextRescue(field).cost'),cost);
    r("field.hits=1;field.grace=0;hitDaisy(field);frames(1);reload()");
    assert.equal(r('field.laneKnockouts'),i+1);
    assert.equal(r('field.stun'),5);
    r('frames(300)');
    assert.equal(r('field.farm'),before-cost);
    assert.equal(r('field.wall'),40);
  }
  r("breach(field,spawn(field,0,'runner',gateX))");
  assert.ok(r('field.wall===36 && field.farm===55'));
  r("field.wall=2;breach(field,field.enemies[0])");
  assert.ok(r('!field.wall && field.farm===53'));
});

test('one fence per lane by default, built and rebuilt only at a captured relay', () => {
  const r=game();
  r('start();barnPanel()');
  assert.deepEqual(Array.from(r('panel.rows'),row=>row.label),['Second silo head']);
  r('closePanel()');
  assert.ok(r("!fieldObjects(field).some(o=>o.type==='fence')"));
  r('enterRelay(0);resolveRelay(true);use()');
  assert.ok(r("panel.title==='Relay fence' && field.scrap===51 && !panel.rows[0].reason"));
  r('choose();reload()');
  assert.ok(r('field.scrap===16 && field.fences.length===1 && fenceAt(field,0,1).hp===40'));
  r('field.scrap=200;use()');
  assert.match(r('panel.rows[0].reason'),/One fence per relay/);
  r('choose();enterRelay(0);resolveRelay(true);use()');
  assert.match(r('panel.rows[0].reason'),/Fencer/);
  r('choose();enterRelay(1);resolveRelay(true);buildPanel();choose()');
  assert.ok(r('field.fences.length===2 && field.scrap===121 && fenceAt(field,1,1)'));
  r("strikeFence(field,spawn(field,1,'boss',postX(1)+15),fenceAt(field,1,1));use();choose()");
  assert.ok(r('field.fences.length===2 && fenceAt(field,1,1).hp===40 && field.scrap===86'));
});

test('Fencer unlocks three distinct sites per lane on new runs and never supplies free fences', () => {
  const r=game();
  r(`profile.parts=10;start();returnYard();
     const index=equipment.findIndex(g=>g.key==='fencer');marketMenu(index);choose();reload()`);
  assert.ok(r("profile.parts===0 && owns(profile,'fencer') && fenceLimit(field)===1"));
  r('equipmentMenu(index);choose()');
  assert.ok(r('panel.rows.length && panel.title==="Fencer"'));
  r('start(2)');
  for (let lane=0;lane<4;lane++) {
    r('field.scrap=scrapCap');
    for (let depth=1;depth<=4;depth++) {
      r('enterRelay('+lane+');resolveRelay(true);use()');
      const before=r('field.scrap');
      assert.equal(r('!!panel.rows[0].reason'),depth===4);
      r('choose()');
      assert.equal(r('field.scrap'),before-(depth===4?0:35));
      assert.equal(r('laneFenceCount(field,'+lane+')'),Math.min(depth,3));
      if (depth===1) {
        r('use()');
        assert.match(r('panel.rows[0].reason'),/One fence per relay/);
        r('choose()');
      }
    }
  }
  r('reload()');
  assert.ok(r('field.fences.length===12 && validField(field)'));
  r('start();field.scrap=25;enterRelay(0);resolveRelay(true);use()');
  assert.match(r('panel.rows[0].reason'),/19 more Scrap/);
  assert.ok(r('!field.fences.length && fenceLimit(field)===3'));
});

test('sheep attack their own lane fence, resume mid-swing and march onward after it falls', () => {
  const r=game();
  r(`start(1);enterRelay(0);resolveRelay(true);use();choose();
     field.player=barnSpawn(field);field.nextWave=90;
     const x=postX(1);
     spawn(field,0,'runner',x+24);spawn(field,1,'runner',x+24);spawn(field,0,'runner',x-1);
     frames(24);checkpoint();reload()`);
  assert.ok(r("field.enemies[0].phase==='swing' && field.enemies[1].phase==='walk' && field.enemies[2].phase==='walk'"));
  r('frames(30);checkpoint();reload()');
  assert.ok(r('field.fences[0].hp===36 && field.farm===100 && field.enemies[0].x>x && field.enemies[1].x<x'));
  r('field.fences[0].hp=4;frames(110)');
  assert.ok(r('!field.fences.length && field.enemies[0].x<x && field.farm===100'));
});

test('Breakers double their fence damage, Bellwethers break fences in one swing and neither hits the farm', () => {
  for (const [kind, hp] of [['breaker',22],['boss',0]]) {
    const r=game();
    r(`start();enterRelay(0);resolveRelay(true);use();choose();field.player=barnSpawn(field);
       spawn(field,0,'${kind}',postX(1)+17);frames(70)`);
    assert.equal(r('field.fences[0]?.hp ?? 0'),hp);
    assert.ok(r('field.farm===100 && field.enemies[0].phase==="recover"'));
  }
});

test('checkpoint validation rejects duplicate, over-limit, unpowered and damaged-beyond-repair fences', () => {
  const r=game();
  r('start();field.held[0]=2;fillHordes(field);field.fences=[{lane:0,depth:1,hp:40}]');
  assert.ok(r('validField(field)'));
  r('field.fences.push({lane:0,depth:2,hp:40})');
  assert.equal(r('validField(field)'),false);
  r("field.fences.pop();field.learned.push('fencer')");
  for(const extra of [{lane:0,depth:1,hp:40},{lane:1,depth:1,hp:40},
    {lane:0,depth:0,hp:40},{lane:0,depth:3,hp:40},{lane:0,depth:2,hp:0},{lane:0,depth:2,hp:41}]) {
    r('field.fences.push('+JSON.stringify(extra)+')');
    assert.equal(r('validField(field)'),false);
    r('field.fences.pop()');
  }
});

test('Bram and sequential Blueprint purchases cover the first one, two or three rescues of each new run', () => {
  const r = game();
  r(`profile.parts=33;
    const policy = equipment.findIndex(item=>item.key==='insurance');
    equipmentMenu(policy);choose()`);
  assert.deepEqual(Array.from(r('panel.rows'),row=>row.label),['Extended Coverage','Premium Coverage']);
  assert.ok(r('panel.rows[0].reason && panel.rows[1].reason'));
  r('marketMenu(policy);choose()');
  assert.equal(r('profile.parts'),25);
  assert.ok(r("owns(profile,'insurance') && !buy(researchByKey.get('coverage2'))"));
  for (let level=1;level<=3;level++) {
    if (level>1) {
      r('returnYard();equipmentMenu(policy);choose();panel.sel='+(level-2)+';choose();reload()');
      assert.equal(r('nextRescue(field).cost'),10);
    }
    r('start();field.nextWave=60');
    for (let free=level;free>0;free--) {
      assert.equal(r('nextRescue(field).free'),free);
      r('field.grace=0;field.hits=1;hitDaisy(field);frames(1);reload();frames(300)');
      assert.equal(r('field.farm'),100);
    }
    assert.equal(r('nextRescue(field).cost'),5);
    r('field.grace=0;field.hits=1;hitDaisy(field);frames(1);reload()');
    assert.ok(r('field.farm===95 && nextRescue(field).cost===10'));
  }
  assert.equal(r('profile.parts'),0);
});

test('battery protection and relay knockouts never use lane coverage', () => {
  const r = game();
  r(`gear('battery','insurance');start();field.hits=1;hitDaisy(field);frames(1);reload();
    field.grace=0;enterRelay(0);Object.assign(arena.pursuer,{...arena.player,arrive:0});frames(1)`);
  assert.ok(r('field.batterySpent && field.stun===5 && !field.respawnAtBarn && profile.counts.relay===1'));
  r('frames(300)');
  assert.ok(r('!field.laneKnockouts && nextRescue(field).free===1 && field.farm===100'));
});

test('a lethal rescue warns, ends the run and pays the normal defeat reward', () => {
  const r = game();
  r('start();field.farm=5;field.parts=5;field.defenseKills=3;field.wall=40;field.hits=1');
  assert.ok(r('nextRescue(field).lethal'));
  r("effect(field,'pulse',field.player.x,field.player.y);frames(1);readSave()");
  assert.ok(r("field.finished==='defeat' && !field.farm && field.wall===40 && !saved"));
  assert.ok(r('profile.parts===3 && profile.counts.defeats===1 && panel.body.includes("rescue")'));
});

test('old runs start with zero lane knockouts and malformed counters are rejected', () => {
  const r = game();
  r(`start();const data=JSON.parse(memorySave);data.version=5;delete data.field.laneKnockouts;
    localStorage.setItem(SAVE,JSON.stringify(data));reload()`);
  assert.equal(r('nextRescue(field).cost'),5);
  r('field.laneKnockouts=-1;checkpoint();readSave()');
  assert.equal(r('saved'),null);
});

test('Chuck cancels pulses and swings, reverses only the landing group, preserves lane and freeze state', () => {
  const r = game();
  r(`gear('chuck','loud1','loud2');start(1);
    field.player.x=800;field.player.y=190;ability('chuck');chuckAim={x:900,y:190};ability('chuck');
    frames(26);
    const s=spawn(field,0,'shocker',780), b=spawn(field,1,'breaker',840);
    b.phase='swing';b.target='barn';b.wait=.01;
    const hold=spawn(field,0,'runner',950),boss=spawn(field,1,'boss',890);
    march(field,s,DT);frames(1);`);
  assert.ok(r("!field.effects.some(e=>e.kind==='pulse') && s.hypnotized && b.phase==='walk' && !boss.hypnotized"));
  r("const late=spawn(field,1,'runner',920);frames(40)");
  assert.ok(r('!late.hypnotized && late.x<920 && boss.x<890 && hold.x===950'));
  r("const remaining=field.chuck.remaining;enterRelay(0);frames(40);leaveLevel();reload()");
  assert.ok(r('field.chuck.remaining===remaining && field.chuckSpent && field.enemies[0].hypnotized'));
  r(`for(let i=0;i<310;i++){
    tick(DT);
    for(const e of field.enemies.slice(0,2))
      if(Math.abs(routeY(field,e.lane,e.x)-e.y)>1e-6) throw Error('Left own road');
  }`);
  assert.deepEqual(Array.from(r('field.enemies.slice(0,3)'),e=>e.x),[900,900,950]);
  r("frames(135);ability('chuck')");
  assert.ok(r('!previewAbility && !field.enemies[0].hypnotized && field.enemies[0].x<900 && profile.counts.throws===1'));
});

test('Overclock snapshots working towers, leaves sentry alone and freezes during wiring and pause', () => {
  const r=game();
  r(`gear('overclock','circuit1','reserve1','rapid1');start();
    function boost(){ability('overclock');ability('overclock')}
    boost()`);
  assert.equal(r('field.boostCD'),0);
  r(`buildPanel();choose();const t=field.towers[0];t.cd=2;field.headCD[0]=2;
    field.towers.push({...t,x:t.x+211,id:'far'});boost();field.player.x+=440;
    dropScrap(field,{x:450,y:125});frames(60)`);
  near(r('field.boostCD'),23);
  near(r('t.boost'),6);
  near(r('t.cd'),.5);
  near(r('field.towers[1].cd'),1);
  near(r('field.headCD[0]'),1);
  r('pauseGame();frames(60);closePanel();enterRelay(0);frames(60);resolveRelay(true);reload()');
  near(r('field.boostCD'),23);
  near(r('field.drops[0].age'),1);
  near(r('field.towers[0].boost'),6);
});

test('Bram arrives after a win or a loss, never on a retreat or a resumed first run', () => {
  for (const result of ['victory', 'defeat']) {
    const r = game();
    r(`enterHomeBase();yard=barnApproach(bram);idleIn=0;frames(5);use()`);
    assert.ok(r('!activeBarnStations().includes(bram) && !barnStop() && !speech && !panel'));
    r('start();recordKnockout(false,"runner");returnYard();enterHomeBase(true);tickBram(60)');
    assert.ok(r('saved && !speech && !bramAvailable()'));
    r(`resumeCheckpoint();finish('${result}');returnYard();enterHomeBase();yard=barnApproach(bram);use()`);
    assert.ok(r("activeBarnStations().includes(bram) && barnStop()===bram && speech.id==='intro'"));
    r('dismissGreeting();start();returnYard();enterHomeBase()');
    assert.ok(r('saved && bramAvailable()'));
  }
});

test('Blueprints hides equipment sources and rank requirements until Bram arrives', () => {
  const r = game();
  r('enterHomeBase();equipmentMenu()');
  assert.ok(r("panel.rows.every(row => row.note==='???')"));
  for (let i = 0; i < r('equipment.length'); i++) {
    r(`equipmentMenu(${i});choose()`);
    assert.doesNotMatch(r('panel.body'), /Bram|market|first run|buy/i);
    assert.ok(r("panel.rows.every(row => row.note==='???' && (!row.item || row.reason==='Unlock method unknown.'))"));
  }
  r("closePanel();start();finish('defeat');enterHomeBase();equipmentMenu()");
  assert.equal(r("panel.rows.find(row => row.label==='Heart Monitor').note"), 'Visit Bram');
  assert.equal(r("panel.rows.find(row => row.label==='Bale Lobber Adapter').note"), 'Needs blueprint');
  r('choose()');
  assert.match(r('panel.body'), /Visit Bram/);
  assert.match(r('panel.rows[0].reason'), /Visit Bram/);
});

test('only buying the Heart Monitor reveals Bram’s suspicion and records Daisy’s conclusion once', () => {
  const r = game();
  r(`start();field.parts=7;finish('victory');enterHomeBase();hear();
    const monitor = equipment.find(item => item.key==='monitor');
    marketMenu();panel.sel=panel.rows.findIndex(row=>row.item===monitor);choose()`);
  assert.ok(r("!profile.heard.includes('monitor') && !profile.lore.includes('monitor') && profile.parts===7"));
  r('profile.parts++;marketMenu(panel.sel);choose()');
  assert.ok(r("panel.marketStory && panel.body.includes('I suspect the OCD') && !profile.parts"));
  r('choose()');
  assert.ok(r("panel.market && panel.rows[panel.sel].item===monitor && !buy(monitor)"));
  r("closePanel();readSave();loreMenu(profile.lore.indexOf('monitor'))");
  assert.ok(r("profile.unread.includes('monitor') && panel.rows[panel.sel].label==='One Second'"));
  r('choose()');
  assert.match(r('panel.body'), /Daisy’s note.*OCD overloaded Gerald’s heart monitor.*killed him/);
  r('closePanel();hear();readSave()');
  assert.ok(r("!profile.unread.includes('monitor') && profile.lore.filter(id=>id==='monitor').length===1"));
});

test('earlier Heart Monitor owners hear the clue on a visit and keep their checkpoint', () => {
  const r = game();
  r(`start();finish('defeat');enterHomeBase();hear();gear('monitor');start();returnYard();enterHomeBase();
    yard=barnApproach(bram);use()`);
  assert.ok(r("speech.id==='monitor' && !profile.lore.includes('monitor')"));
  r('dismissGreeting();hear();readSave()');
  assert.ok(r("saved && profile.unread.includes('monitor') && profile.heard.includes('monitor')"));
  r('use()');
  assert.notEqual(r('speech.id'), 'monitor');
});

test('greetings dismiss before reveal, require a fresh press, and archive without a purchase', () => {
  const r=game();
  r("start();finish('defeat');enterHomeBase();loreMenu()");
  assert.match(r('panel.body'),/^Nothing recorded/);
  r('closePanel();yard=barnApproach(bram);use();frames(20);yard.x+=90;frames(1)');
  assert.ok(r('!speech && !profile.lore.length'));
  r('yard=barnApproach(bram);use();use();use();frames(120)');
  assert.ok(r("!panel && profile.unread.includes('intro')"));
  r('use();backPanel();readSave();loreMenu();choose();backPanel();choose();closePanel();readSave()');
  assert.deepEqual(Array.from(r('profile.lore')),['intro']);
  assert.equal(r('profile.unread.length'),0);
  r("queueStory('wire');idleIn=0;frames(1)");
  assert.ok(r('speech.idle'));
  r("use();frames(65)");
  assert.ok(r("profile.unread.includes('wire') && !panel && !hen.bubble"));
});

test('simultaneous Shocker and fifth knockout milestones survive return home and subsequent visits', () => {
  const r=game();
  r(`recordVictory(0,100);enterHomeBase();hear();profile.counts.field=4;start();field.hits=1;
    effect(field,'pulse',field.player.x,field.player.y);frames(1);leaveLevel();enterHomeBase();hear()`);
  assert.ok(r("profile.lastHit==='pulse' && profile.heard.includes('shock') && profile.pending.includes('down5')"));
  r('hear();readSave()');
  assert.ok(r("profile.heard.includes('down5') && profile.counts.field===5 && !profile.counts.defeats"));
});

test('Hard requires three lanes for the boss, all four plus victory for a permanent 30-Part unlock', () => {
  for (const [held,win] of [[[5,5,5,4],true],[[5,5,5,5],false],[[5,5,5,5],true]]) {
    const r=game(), eligible=win && held[3]===5;
    r(`start(2);field.held=[${held}];startBoss(0)`);
    assert.equal(r('field.bossLane'),0);
    r(win ? "field.enemies[0].hp=0;frames(1)" : "field.farm=0;frames(1)");
    assert.equal(r('profile.eligible'),eligible);
    assert.equal(r("profile.pending.includes('hard')"),win && !eligible);
    assert.equal(r('victories.has(2)'),win);
    r("enterHomeBase();hear();hear();start();field.parts=100;finish('victory');enterHomeBase();marketMenu()");
    assert.equal(r("panel.rows.some(row=>row.item===chaos)"),eligible);
    if (eligible) {
      assert.ok(r("profile.lore.includes('hard') && profile.lore.includes('connection')"));
      r("panel.sel=panel.rows.length-1;choose()");
      assert.equal(r('panel.rows[panel.sel].note'),'Owned');
      assert.equal(r('profile.parts'),70);
      assert.ok(r("readSave();owns(profile,'chaos') && unlocked(3)"));
    }
  }
});

test('old weapon ranks are retired without disturbing compatible purchases or granting secret eligibility', () => {
  const r=game();
  r(`start(2);const old=['blueprint0','adapter','lead','rewind','steady','reset','tier2-0'];
    recordVictory(2,100);localStorage.setItem(SAVE,JSON.stringify({version:4,
      field:{...field,learned:old},profile:{parts:20,learned:old}}));reload()`);
  assert.equal(r('profile.parts'),20);
  assert.ok(r("owns(profile,'tier2-0') && owns(field,'tier2-0') && !profile.eligible && zapper(field,false).damage===3"));
  assert.equal(r("profile.learned.length"),3);
});

test('compare the fixed flock against newcomers, and longer cable reach against existing wiring', () => {
  const r=game();
  const comparison = r(`(() => {
    gear('chuck');start();
    field.chuck={x:900,y:190,remaining:8,flight:DT};
    const e=spawn(field,0,'runner',1150);
    advanceChuck(field,DT);
    const dynamic={...e};
    for(let i=0;i<470;i++) {
      march(field,e,DT);
      if(dist(dynamic,field.chuck)<=180) dynamic.hypnotized=true;
      march(field,dynamic,DT);
    }
    // Compare space for a lateral detour on the longest legal first-post wire.
    let longest=0;
    for(let seed=0;seed<100;seed++) {
      const {nodes,edges}=relayLayout(seed,0,1);
      for(const [a,b] of edges) longest=Math.max(longest,dist(nodes[a],nodes[b]));
    }
    const detour=length=>Math.sqrt(length**2-longest**2);
    return {fixed:e.x,newcomers:dynamic.x,normal:detour(reach),extended:detour(reach+30)};
  })()`);
  assert.ok(comparison.fixed < 900 && comparison.newcomers > 900);
  assert.ok(comparison.extended > 2*comparison.normal);
  assert.equal(r("reach===187 && !researchByKey.has('extender')"),true);
});

test('a distant scout must collect Scrap to afford post two after building a turret', () => {
  const r = game();
  r(`start();buildPanel();choose();enterRelay(0);resolveRelay(true);
    field.player.x=postX(2);field.player.y=routeY(field,0,postX(2))-18;frames(1800)`);
  assert.ok(r('field.drops.length>0 && field.farm===100 && field.scrap===21'));
  r('use()');
  assert.ok(r('!arena && notice.includes("14 more Scrap")'));
  r('for(let i=0;i<4;i++)dropScrap(field,field.player);frames(1);use()');
  assert.equal(r('arena.depth'),2);
});

test('the monitor grants four hearts and the base dash has one five-second charge', () => {
  const r=game();
  r(`gear('monitor','dash');start();keys.add('KeyS');frames(1);keys.clear();
    const startY=field.player.y;dash();frames(12)`);
  near(r('field.player.y-startY'),70);
  assert.ok(r('field.hits===4 && !field.dashTime && !field.charges'));
  r('frames(287)');
  assert.equal(r('field.charges'),0);
  r('frames(1)');
  assert.equal(r('field.charges'),1);
});

test('story events queue once across purchases, Horde releases, repeated throws and defeats', () => {
  const r=game();
  r(`gear('blueprint1','blueprint2');profile.parts=150;for(const item of equipment) buy(item);
     for(let i=0;i<10;i++){
       start();field.hordes[0].remaining=DT;tick(DT);
       ability('chuck');ability('chuck');finish('defeat');enterHomeBase()
     }`);
  assert.deepEqual(Array.from(r('profile.pending')).sort(),['debt','defeat5','horde','intro','purchase','throw1','throw10']);
  assert.ok(r('profile.counts.throws===10 && profile.counts.defeats===10 && !profile.counts.field'));
  r("for(let i=0;i<7;i++)hear();readSave()");
  assert.deepEqual(Array.from(r('profile.lore')).sort(),['debt','horde','intro','monitor','purchase']);
  assert.equal(r('profile.pending.length'),0);
});

test('hypnotized sheep at the gate cannot attack or harm Daisy and remain valid targets', () => {
  const r=game();
  r(`gear('chuck');start();buildPanel();choose();
    const e=spawn(field,0,'breaker',gateX);
    field.player.x=e.x;field.player.y=e.y;
    e.wait=DT;e.phase='swing';e.target='barn';
    field.chuckSpent=true;
    field.chuck={x:gateX,y:e.y,remaining:8,flight:DT,from:{x:100,y:100}};
    tick(DT)`);
  assert.ok(r('e.hypnotized && field.hits===3 && field.farm===100 && e.hp===50'));
  r('field.chuck.remaining=DT;tick(DT)');
  assert.ok(r("e.phase==='swing' && e.wait>.5 && field.hits===2 && field.farm===100"));
});
