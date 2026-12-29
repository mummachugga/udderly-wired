'use strict';

// node tests/playability-probes.js
// Isolated fixtures for the playtest report. Print observations so balance changes
// do not turn playtest findings into requirements for the regression suite.
const game = require('./game-harness');

function inspect(label, source) {
  console.log(label, game()(source));
}

inspect('Bale Lobber damage from one volley on an open road', `
  gear('blueprint1','tier2-1','tier3-1');
  const rows={};
  for(const kind of ['runner','flockling','shocker','armored','breaker']) {
    rows[kind]=[1,2,3].map(tier=>{
      start(1);
      const t={x:240,y:gateY(field)+52,id:'t',model:1,lane:0,tier,hp:tierHP[1][tier-1],cd:0};
      field.towers.push(t);
      const e=spawn(field,0,kind,320);
      for(let i=0;i<42;i++){
        fieldTowers(field,DT);
        march(field,e,DT);
      }
      return e.max-e.hp;
    });
  }
  rows`);

inspect('Abandon a relay after taking damage and waiting for Dash', `
  gear('dash');start(2);
  const post=fieldObjects(field).find(o=>o.type==='post');
  Object.assign(field.player,{x:post.x-37,y:post.y});
  keys.add('KeyD');dash();frames(12);keys.clear();
  const entry=[field.time,field.hits,field.charges,field.recharge];
  use();frames(492);
  const attempt=[field.time,arena.hits,field.charges];
  pauseGame();panel.sel=1;choose();battleMenu();choose();
  ({entry,attempt,resume:[field.time,field.hits,field.charges]})`);

inspect('Boss checkpoint on a browser reload immediately after lever confirmation', `
  [0,1,2,3].map(diff=>{
    start(diff);
    field.held.fill(5);fillHordes(field);
    const lever=fieldObjects(field).find(o=>o.type==='lever');
    Object.assign(field.player,{x:lever.x,y:lever.y});
    checkpoint();use();choose();
    const before=field.bossLane;
    reload();
    return [before,field.bossLane];
  })`);

inspect('Hard wave 5, take flank post 3 during its scheduled delay', `
  function timing(capture) {
    Math.random=seeded(123);start(2);
    const f=field;
    f.held[1]=2;f.hordes=[];fillHordes(f);
    f.wave=5;f.nextWave=DT;
    // Retain only the Breaker and first delayed runner for this timing probe.
    f.hordes.forEach(h=>h.remaining=100);
    const delay=wavePlan(f).find(s=>s.count).at;
    frames(1);f.nextWave=100;
    const breaker=f.enemies.find(e=>e.kind==='breaker');
    if(capture) {enterRelay(1);resolveRelay(true);}
    f.pending=f.pending.filter(s=>s.count);f.pending[0].count=1;
    f.enemies=[breaker];
    f.hordes.forEach(h=>h.remaining=100);
    let flank,mainAt,flankAt;
    while(f.time<55 && !f.finished) {
      frames(1);
      if(!flank && f.time>=delay) flank=f.enemies.find(e=>e.lane===1 && e.x>1100);
      if(!mainAt && breaker.x<=gateX) mainAt=f.time;
      if(!flankAt && flank && flank.x<=gateX) flankAt=f.time;
      if(mainAt && flankAt) return {delay,breaker:mainAt,firstFlank:flankAt};
    }
    throw Error('Incomplete assault');
  }
  [timing(false),timing(true)]`);

inspect('Medium, new tower on the segment just cut by a Saboteur', `
  start(1);field.held[0]=1;fillHordes(field);
  spawn(field,0,'saboteur',postX(1));
  frames(480);
  const p=field.player;
  p.x=postX(1)-65;p.y=routeY(field,0,p.x);
  const issue=placementIssue(field,p), before=field.scrap;
  buildPanel();const warning=panel ? panel.rows[0].reason : notice;
  if(panel) choose();
  ({issue,warning,spent:before-field.scrap,built:field.towers.length,seconds:field.outages[0].remaining})`);

inspect('Stationary Hard Breaker attacking a Lobber on the North merge', `
  gear('blueprint1','tier2-1','tier3-1');
  [1,2,3].map(tier=>{
    Math.random=seeded(123);start(2);
    field.held[0]=1;fillHordes(field);
    const x=570,y=routeY(field,0,x);
    const t={x,y,id:'t',model:1,lane:0,tier,hp:tierHP[1][tier-1],cd:0};
    const issue=placementIssue(field,t);
    field.towers.push(t);
    const e=spawn(field,0,'breaker',x+6);
    const startX=e.x;
    frames(1);
    const distances=field.bales.map(b=>dist(e,b));
    frames(42);
    return {tier,issue,distances,travel:e.x-startX,damage:e.max-e.hp};
  })`);
