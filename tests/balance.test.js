'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game-harness');

function builder(diff=0) {
  const r = game();
  r(`gear('blueprint1','blueprint2','tier2-0');start(${diff});field.scrap=3000;
    function build(x,y,model=0) {
      Object.assign(field.player,{x,y});
      buildPanel(true);
      if (!panel) return false;
      panel.sel=panel.rows.findIndex(row=>row.model===model);
      const before=field.towers.length;
      choose();
      if (panel) closePanel();
      return field.towers.length===before+1;
    }
    const mid=gateY(field);
    function makeDemo() {return null}`);
  return r;
}

test('four barn slots are shared across models, can be upgraded and reopen after destruction', () => {
  const r=builder();
  r(`for (const [i,x] of [125,165,205,245].entries()) build(x,mid+60,i%3);
     const balance=field.scrap`);
  assert.ok(r('field.towers.length===4 && !build(175,mid-60) && field.scrap===balance'));
  assert.match(r('notice'),/Barn full · 4\/4/);
  r('Object.assign(field.player,{x:125,y:mid+60});buildPanel();choose()');
  assert.ok(r('field.towers[0].tier===2 && turretSlots(field,1,0).count===4'));
  r('field.towers[0].hp=0;frames(1);checkpoint();reload()');
  assert.ok(r('build(175,mid-60) && !build(225,mid-60) && field.towers.length===4'));
});

test('each captured road has 1/1/2/1/2 slots and no pooling between segments', () => {
  const r=builder();
  r(`field.held.fill(5);fillHordes(field);
    function place(lane,depth,offset) {
      const x=postX(depth)-offset;
      return build(x,routeY(field,lane,x),lane);
    }`);
  for (let lane=0;lane<2;lane++) for (let d=1;d<=5;d++) {
    assert.ok(r('place('+lane+','+d+',70)'));
    assert.equal(r('place('+lane+','+d+',110)'),d===3 || d===5);
    assert.equal(r('place('+lane+','+d+',150)'),false);
  }
  r('checkpoint();reload()');
  assert.ok(r('field.towers.length===14 && build(160,mid+60)'));
  assert.ok(r('supplyDepth(270)===0 && supplyDepth(271)===1 && supplyDepth(575)===1 && supplyDepth(576)===2'));
});

test('a junction assigns one available owner, retains slots during outages and rechecks confirmation', () => {
  const r=builder(2);
  r(`field.held[0]=field.held[1]=2;fillHordes(field);
    const y=routeY(field,0,680);
    field.outages=[{lane:0,depth:2,remaining:25}]`);
  assert.ok(r('y===routeY(field,1,680) && build(680,y-90) && !build(680,y-45)'));
  assert.ok(r('!build(680,y) && field.towers.every(t=>t.lane===1)'));
  r('field.outages=[];checkpoint();reload()');
  r(`Object.assign(field.player,{x:680,y:y+45});buildPanel(true);
    const confirm=panel.rows[0].run;closePanel();build(680,y+90);
    const balance=field.scrap;confirm()`);
  assert.ok(r('field.towers.at(-1).lane===0 && field.scrap===balance && field.towers.length===2 && !build(680,y+45)'));
});

test('Bram offers each 12-Part adapter independently after its blueprint, for new runs only', () => {
  for (const model of [1,2]) {
    const r=game();
    r(`const id=${model}, item=researchByKey.get('socket'+id);
      profile.parts=18;marketMenu();
      function listed(){return panel.rows.findIndex(row=>row.item===item)}`);
    assert.ok(r('listed()===-1 && !buy(item) && profile.parts===18'));
    r(`closePanel();buy(researchByKey.get('blueprint'+id));start();leaveLevel();enterHomeBase();
      profile.parts=11;marketMenu()`);
    assert.ok(r("listed()>=0 && panel.rows[listed()].reason.includes('1 more') && !buy(item)"));
    assert.ok(r("!panel.rows.some(row=>row.item.key==='socket'+(3-id))"));
    r('profile.parts=12;marketMenu();panel.sel=listed();choose();closePanel();reload()');
    assert.ok(r('profile.parts===0 && owns(profile,item.key) && !owns(field,item.key)'));
    assert.ok(r("profile.parts=12;!buy(item) && !validResearch(['blueprint0',item.key])"));
    r('start()');
    assert.ok(r('adapterModels(field,2).join()===String(id)'));
  }
});

test('adapter slots are model-specific, reusable and uniform on every difficulty', () => {
  for (let diff=0;diff<=3;diff++) {
    const r=builder(diff);
    r(`field.learned.push('socket1','socket2');field.held[0]=5;fillHordes(field);
      function place(d,i,m) {
        const x=postX(d)-60-i*40;
        return build(x,routeY(field,0,x),m);
      }`);
    assert.equal(r('[0,1,2,3,4,5].map(d=>turretSlots(field,0,d).limit).join()'),'4,1,3,4,3,4');
    assert.ok(r('place(1,0,1) && !place(1,1,2)'));
    assert.ok(r('place(2,0,1) && place(2,1,0) && !place(2,2,1) && !place(2,2,0) && place(2,2,2)'));
    assert.ok(r('place(3,0,0) && place(3,1,0) && !place(3,2,0) && place(3,2,2) && place(3,3,1)'));
    assert.ok(r('place(4,0,2) && place(4,1,2) && !place(4,2,2) && place(4,2,1)'));
    r('field.towers[1].hp=0;frames(1);checkpoint();reload()');
    assert.ok(r('!place(2,0,0) && place(2,0,1) && !place(2,3,2)'));
  }
});

test('shared ground chooses a powered owner with room for the selected model', () => {
  const r=builder(2);
  r(`field.learned.push('socket1');field.held[0]=field.held[1]=2;fillHordes(field);
     const y=routeY(field,0,680)`);
  assert.ok(r('build(680,y-90,0) && build(680,y-45,0) && build(680,y,1)'));
  assert.equal(r('field.towers.map(t=>t.lane).join()'),'0,1,0');
  assert.ok(r('!build(680,y+45,2) && build(680,y+45,1) && field.towers.at(-1).lane===1'));
});

test('only successful captures of live Horde marks pay 16 once, after the full price', () => {
  const r=game();
  r('start();field.scrap=24;enterRelay(0)');
  assert.ok(r('!arena && field.scrap===24'));
  r('field.scrap=60;enterRelay(0);resolveRelay(false)');
  assert.ok(r('field.scrap===60 && markedRelay(field,0,1)'));
  r('frames(301);enterRelay(1);resolveRelay(true)');
  assert.equal(r('field.scrap'),35);
  r('enterRelay(0);resolveRelay(true)');
  assert.match(r('notice'),/Horde stopped \+16 Scrap/);
  r('reload();checkpoint();reload()');
  assert.ok(r('field.scrap===26 && !markedRelay(field,0,1)'));
  r('start();field.hordes[0].remaining=DT;frames(1);enterRelay(0);resolveRelay(true)');
  assert.equal(r('field.scrap'),35);
});

test('Horde identity survives pending and active checkpoints, with mixed piles collected once', () => {
  const r=game();
  r(`start();field.hordes[0].remaining=DT;frames(1);checkpoint();reload();
    frames(32);checkpoint();reload()`);
  assert.ok(r('field.enemies.length===2 && field.enemies.every(e=>e.fromHorde)'));
  r(`spawn(field,0,'flockling',500);spawn(field,0,'shocker',500);
     for (const e of field.enemies) Object.assign(e,{x:500,y:120,hp:0});
     frames(1);checkpoint();reload()`);
  assert.ok(r('field.drops.length===1 && field.drops[0].value===12 && field.scrap===60'));
  r('field.player.x=500;field.player.y=120;frames(2);checkpoint();reload();frames(1)');
  assert.ok(r('field.drops.length===0 && field.scrap===72'));
});

test('Blueprints require Tier II, Extra Damage and Armor Piercing Rounds in order for 4 + 10 + 10 Parts', () => {
  const r=game();
  r(`profile.parts=24;researchPanel(1);
    function row(key){return panel.rows.find(row=>row.item.key===key)}
    function purchase(key){panel.sel=panel.rows.indexOf(row(key));choose()}`);
  assert.match(r("row('damage0').reason"),/Tier II/);
  assert.match(r("row('piercing0').reason"),/Extra Damage/);
  r("purchase('damage0');purchase('piercing0')");
  assert.equal(r('profile.parts'),24);
  r("purchase('tier2-0');purchase('damage0');purchase('damage0')");
  assert.equal(r('profile.parts'),10);
  r("purchase('piercing0');readSave()");
  assert.ok(r("profile.parts===0 && owns(profile,'piercing0') && validProfile(profile)"));
  assert.ok(r("[1,2].every(i=>researchByKey.get('damage'+i).cost===7 && researchByKey.get('damage'+i).requires==='blueprint'+i)"));
});

test('Seed Spitter Extra Damage against armor requires piercing at all three tiers', () => {
  const r=game();
  r(`gear('tier2-0','tier3-0');
    function hit(kind,tier) {
      start(1);buildPanel();choose();
      field.towers[0].tier=tier;
      const e=spawn(field,0,kind,210);
      fieldTowers(field,DT);
      return e.max-e.hp;
    }`);
  for(const [add,runner,armored] of [['',3,1],['damage0',4,1],['piercing0',4,2]]) {
    if(add) r("gear('"+add+"')");
    for(let tier=1;tier<=3;tier++) {
      assert.equal(r("hit('runner',"+tier+")"),runner);
      assert.equal(r("hit('armored',"+tier+")"),armored);
    }
  }
});

test('legacy saves keep purchases and over-limit defenses, retire income and migrate once', () => {
  const r=builder();
  r(`build(145,mid+60);
    const old=JSON.parse(memorySave);old.version=8;old.field=structuredClone(field);
    for (const owner of [old.profile,old.field]) owner.learned=['blueprint0','damage0'];
    old.field.income=.99;old.field.event={key:'shortage',active:true,lanes:[],remaining:20};
    for(let i=0;i<4;i++) old.field.towers.push({...old.field.towers[0],id:'old'+i,x:185+i*20});
    localStorage.setItem(SAVE,JSON.stringify(old));reload()`);
  assert.ok(r("field.towers.length===5 && !build(200,mid-60) && !field.event && !('income' in field)"));
  assert.ok(r("[profile,field].every(o=>owns(o,'tier2-0') && owns(o,'damage0') && !owns(o,'piercing0'))"));
  r('checkpoint();reload()');
  assert.ok(r('JSON.parse(memorySave).version===11 && field.towers.length===5 && validResearch(field.learned)'));
});
