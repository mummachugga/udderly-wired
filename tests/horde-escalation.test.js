'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const game = require('./game-harness');

test('four sheep at every release, adding one special at each exact battlefield threshold', () => {
  const r=game();
  for (const [diff,gap] of [120,90,60,60].entries()) {
    for (let stage=1;stage<=4;stage++) {
      const at=120+(stage-1)*gap;
      for (const early of [1,0]) {
        r(`start(${diff});field.time=${at}-(1+${early})*DT;field.hordes[0].remaining=DT`);
        const forecast=r('hordeWarnings(field)[0].roster.join()');
        r('frames(1)');
        assert.equal(r('field.pending.length+field.enemies.length'),4);
        assert.ok(r("field.enemies[0].fromHorde && field.pending.every(s=>s.relay===1)"));
        assert.equal(r('[...field.enemies,...field.pending].map(e=>e.kind).join()'),forecast);
        assert.equal(forecast.split(',').filter(k=>k!=='flockling').length,stage-early);
      }
    }
  }
});

test('Easy forecasts two Breakers from 4:00 and the first Horde Shocker at 6:00 across reloads', () => {
  const r=game();
  for (const [at,expected] of [
    ['240-DT','breaker,flockling,flockling,flockling'],
    ['240','breaker,breaker,flockling,flockling'],
    ['360-DT','breaker,breaker,flockling,flockling'],
    ['360','breaker,shocker,breaker,flockling']
  ]) {
    r(`start();field.time=${at}-DT;field.hordes[0].remaining=DT;checkpoint();reload()`);
    assert.equal(r('hordeWarnings(field)[0].roster.join()'),expected);
    if (expected.startsWith('breaker,breaker')) {
      assert.equal(r('hordeLabel(hordeWarnings(field)[0])'),'North 1 · 2 specials');
    }
    r('frames(1);checkpoint();reload()');
    assert.equal(r('[...field.enemies,...field.pending].map(e=>e.kind).join()'),expected);
  }
  r('start();field.wave=3');
  assert.ok(r("wavePlan(field).some(s=>s.kind==='shocker')"));
});

test('Easy preserves a Shocker already queued by a pre-change 4:00 release', () => {
  const r=game();
  r(`start();field.time=240;advanceHordes(field,0,true);
    field.pending[1].kind='shocker';checkpoint();reload();frames(35)`);
  assert.ok(r("field.enemies.some(e=>e.kind==='shocker' && e.fromHorde)"));
  assert.equal(r('hordeWarnings(field)[0].roster.join()'),'breaker,breaker,flockling,flockling');
});

test('Easy keeps its mixed pairs even after a capture and does not advance during wiring', () => {
  const r=game();
  r(`start();field.time=475;field.hordes[0].remaining=5;
    const warning=()=>hordeWarnings(field)[0];
    enterRelay(1);frames(20)`);
  assert.equal(r('field.time'),475);
  r('resolveRelay(true);reload()');
  assert.ok(r('field.hordes[0].remaining===5 && field.scrap===35'));
  assert.equal(r('hordeLabel(warning())'),'North 1 · 4 specials');
  assert.equal(r('warning().roster.join()'),'breaker,shocker,breaker,shocker');
  r('field.time=480-DT;field.hordes[0].remaining=DT;frames(1);checkpoint();reload()');
  assert.equal(r("field.pending.map(s=>s.kind).join()"),'shocker,breaker,shocker');
  assert.equal(r("hordeRoster(field,field.hordes[0],5000).join()"),'breaker,shocker,breaker,shocker');
});

test('Hard shares a rolling 30 seconds between escalating releases, including across saves', () => {
  const r=game();
  r(`start(2);field.time=300-DT;field.hordes.forEach(h=>h.remaining=DT);
    const forecast=()=>hordeWarnings(field).map(h=>h.roster[0]).join()`);
  assert.equal(r('forecast()'),'breaker,flockling');
  assert.equal(r('field.lastHordeSpecial'),0);
  r('frames(1);checkpoint();reload()');
  assert.equal(r("field.enemies.map(e=>e.kind).join()"),'breaker,flockling');
  assert.equal(r("field.pending.map(s=>s.kind).join()"),'shocker,armored,vet,flockling,flockling,flockling');
  assert.ok(r('field.lastHordeSpecial===field.time'));
  r('field.hordes[0].remaining=30-DT');
  assert.equal(r('forecast()'),'flockling,breaker');
  r('field.time+=30-2*DT;field.hordes[0].remaining=DT;field.hordes[1].remaining=2*DT;frames(2)');
  assert.equal(r("field.enemies.slice(-2).map(e=>e.kind).join()"),'flockling,breaker');
});

test('Hard forecasts follow release order and stopping the first mark frees the special for another', () => {
  const r=game();
  r(`start(2);field.time=250;
    field.hordes[0].remaining=18;field.hordes[1].remaining=3;
    const forecast=()=>hordeWarnings(field).map(h=>h.roster[0]).join()`);
  assert.equal(r('forecast()'),'flockling,breaker');
  assert.ok(r('field.hordes[0].remaining===18 && field.hordes[1].remaining===3'));
  r('enterRelay(1);resolveRelay(true)');
  assert.equal(r('forecast()'),'breaker,flockling');
  assert.ok(r('field.scrap===51 && field.lastHordeSpecial===0 && field.hordes[0].remaining===18'));
});

test('The Great Escape uses the forced release time and can send twelve Chaos specials at once', () => {
  const r=game();
  r(`start(3);field.held=[5,5,1,1,0];fillHordes(field);field.time=295;
    field.event={key:'escape',lanes:[],remaining:DT,active:false};
    field.lastHordeSpecial=294;checkpoint();reload()`);
  assert.ok(r('hordeWarnings(field).every(h=>h.remaining===DT && h.roster[3]==="flockling")'));
  r('field.time=300-DT');
  assert.ok(r('hordeWarnings(field).every(h=>!h.roster.includes("flockling"))'));
  const expected=r('hordeWarnings(field).flatMap(h=>h.roster).sort().join()');
  r('frames(1);checkpoint();reload()');
  assert.equal(r('field.pending.length'),9);
  assert.equal(r('field.enemies.length'),3);
  r('frames(90);checkpoint();reload()');
  assert.equal(r('field.enemies.map(e=>e.kind).sort().join()'),expected);
  assert.ok(r('field.enemies.every(e=>e.fromHorde)'));
  assert.ok(r('field.enemies.some(e=>e.kind==="saboteur") && field.enemies.some(e=>e.kind==="vet")'));
});

test('Medium sends a Saboteur only with a cable to cut and all four kills still drop 8 Scrap', () => {
  const r=game();
  r(`start(1);field.time=390;field.hordes[0].remaining=DT`);
  assert.equal(r('hordeWarnings(field)[0].roster.join()'),'breaker,shocker,armored,breaker');
  r(`field.held[0]=1;field.hordes[0].depth=2;frames(1);checkpoint();reload();
    frames(90);checkpoint();reload()`);
  assert.equal(r('field.enemies.map(e=>e.kind).join()'),'breaker,shocker,armored,saboteur');
  r('field.enemies.forEach(e=>e.hp=0);frames(1)');
  assert.equal(r('field.drops.reduce((n,d)=>n+d.value,0)'),8);
  r("spawn(field,0,'armored',postX(2)).hp=0;frames(1)");
  assert.equal(r('field.drops.reduce((n,d)=>n+d.value,0)'),12);
});

test('older saves keep queued sheep, use the new schedule next and reject invalid Horde types', () => {
  const r=game();
  r(`start(2);field.time=310;checkpoint();
    const old=JSON.parse(memorySave);old.version=10;
    old.field.lastCapture=307;old.field.lastHordeSpecial=300;
    old.field.pending=Array.from({length:5},(_,i)=>({kind:'flockling',lane:0,relay:1,at:.48*(i+1)}));
    localStorage.setItem(SAVE,JSON.stringify(old));reload()`);
  assert.ok(r('field.pending.length===5 && field.lastHordeSpecial===300 && !("lastCapture" in field)'));
  r(`old.version=9;delete old.field.lastHordeSpecial;delete old.field.lastCapture;
    localStorage.setItem(SAVE,JSON.stringify(old));reload()`);
  assert.ok(r('field.lastHordeSpecial===0 && hordeWarnings(field)[0].roster[3]==="vet"'));
  assert.ok(r('!validField({...field,lastHordeSpecial:311}) && !validField({...field,lastHordeSpecial:-1})'));
  for(const [diff,kind] of [[0,'armored'],[0,'saboteur'],[1,'vet'],[2,'ram'],[3,'motherboard']]) {
    r(`start(${diff});advanceHordes(field,0,true);field.pending[0].kind='${kind}'`);
    assert.ok(r('!validField(field)'));
    r(`field.pending=[];spawn(field,1,'${kind}').fromHorde=true`);
    assert.ok(r('!validField(field)'));
  }
});
