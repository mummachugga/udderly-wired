'use strict';

// Run only inside the headless game. No changes to the shipped rules or saves.
// node tests/capacity.js 0,1,2 vanilla fork-end,fork-end-thin 4:2 123,456
// Use the current game rules by omitting the optional economy and schedule arguments.
const {compile,run} = require('./playtest');
const [levels='0,1,2', kits='vanilla', plans='fork-end', limits='4:2', maps='123', variants='', schedules=''] = process.argv.slice(2);
// Replace the first Flockling at release time. Optional global cooldown in
// field seconds prevents simultaneous marks from stacking special enemies.
// A trailing @N delays the final stage until N field seconds after any capture.
// Example: 'plain,120:breaker,120:runner+180:shocker~60'
const mixes=schedules.split(',').map(name=>{
  if (!name || name==='plain') return {name,stages:[]};
  if (!/^\d+:(runner|breaker|shocker|armored)(\+\d+:(runner|breaker|shocker|armored))*(~\d+)?(@\d+)?$/.test(name))
    throw Error('Unknown Horde schedule '+name);
  const [schedule,grace='0']=name.split('@');
  const [steps,delay='0']=schedule.split('~');
  const stages=steps.split('+').map(step=>{
    const [time,kind]=step.split(':');
    return {time:Number(time),kind};
  }).sort((a,b)=>b.time-a.time);
  return {name,stages,delay:Number(delay),grace:Number(grace)};
});
// Percent damage / passive income / Scrap per kill / lifetime / optional reward for stopping a Horde.
const rules=(variants || (schedules ? '0/0/4+4+2+2/0/16' : '')).split(',').map(v=>{
  if (!v) return null;
  if (!/^\d+([.]\d+)?\/[01]\/[1-9]\d*((\+[1-9]\d*){3})?\/\d+(\/\d+)?$/.test(v))
    throw Error('Expected e.g. 12.5/0/2/30 or 0/0/3+4+1+2/0/16');
  const [pulse,passive,,life,reward=0]=v.split('/').map(Number);
  const [normal,special=normal,horde=normal,hordeSpecial=normal]=v.split('/')[2].split('+').map(Number);
  if(pulse>100) throw Error('Horde damage exceeds 100%');
  return {variant:v,pulse,passive,normal,special,horde,hordeSpecial,life,reward};
});
// Only experimental odd payouts need a different checkpoint validator.
const simulate=compile(capacityPilot.toString(),source=>{
  if (!rules.some(r=>r && [r.normal,r.special,r.horde,r.hordeSpecial].some(v=>v%2))) return source;
  const evenPile=/integer\(d.value,2,1e9\) &&\s*d.value % 2 === 0/;
  if(!evenPile.test(source)) throw Error('Update Scrap playtest hooks');
  return source.replace(evenPile,'integer(d.value,1,1e9)');
});
if (!levels.split(',').every(d=>/^[0-3]$/.test(d))) throw Error('Use difficulty numbers 0 to 3');
if (!maps.split(',').every(s=>/^\d+$/.test(s) && Number.isSafeInteger(+s))) throw Error('Use integer seeds');
if (!limits.split(',').every(p=>/^[1-9]\d*:[1-9]\d*$/.test(p))) throw Error('Use base:relay pairs');
for (const strategy of plans.split(',')) {
  const [plan,...flags]=strategy.split('-');
  if (!['gate','one','fork','spread'].includes(plan) ||
      flags.some(k=>!['end','thin','line','paced','silo','early','rush','hunt','roam','reverse','delay','back','alltiers','tierfirst'].includes(k)))
    throw Error('Unknown strategy '+strategy);
}
for (const diff of levels.split(',').map(Number))
  for (const loadout of kits.split(','))
    for (const strategy of plans.split(','))
      for (const pair of limits.split(',')) {
        const [base,relay]=pair.split(':').map(Number);
        for (const seed of maps.split(',').map(Number)) for (const experiment of rules) for (const mix of mixes) {
          const capacity={base,relay,experiment,mix};
          console.log(JSON.stringify(run({diff,loadout,strategy,seed,capacity},new Map(),simulate)));
        }
      }

function capacityPilot({base,relay,experiment,mix},{f,mid,log,traced,pick,walk,aimFor,build,step,wire}) {
  const {diff,strategy}=log, [plan,...mods]=strategy.split('-');
  const lanes=f.held.length, need=needed(f);
  const flags=new Set(mods);
  const byGate=plan==='gate', spread=plan==='spread';
  const branches=byGate ? 0 : plan==='one' ? 1 : lanes;
  const endTowers=flags.has('end') ? relay : 0;
  const price=towers[0].cost;
  const slow=flags.has('delay');
  const slots=[], occupied=new Map(), used=new Set();
  const isHome=t=>supplyDepth(t.x)===0;
  const sector=(lane,depth)=>depth ? lane+'_'+depth : 'barn';
  const cap=d=>!d ? base : d===1 && flags.has('thin') ? 1 : relay;
  if ([0,1,2,3,4,5].some(d=>cap(d)!==turretLimit(d))) turretLimit=cap;
  const owner=new Map();
  // Local bindings in one isolated game instance. Apply damage once per
  // released Horde, including both clocks when Hard releases two at once.
  if (experiment) {
    const {variant,pulse,passive,life}=experiment;
    Object.assign(log,{variant,releases:0,stopped:0,pulseKills:0,rebuilds:0,
      kills:{normal:0,special:0,horde:0,hordeSpecial:0},
      dropped:0,expired:0,collected:0,returns:0,firstMinute:0});
    const advance=advanceHordes, dropItem=dropScrap, collectItems=collectScrap, tickField=step;
    if (mix.name) {
      Object.assign(log,{mix:mix.name,changed:0});
      // Explicit schedules replace the live schedule in this isolated game.
      // "plain" reproduces the old all-Flockling control.
      const allowed=validHordeKind;
      validHordeKind=(diff,kind)=>allowed(diff,kind) || ['runner','armored'].includes(kind);
      let lastCapture=0;
      hordeRoster=(field,mark,at,previous=field.lastHordeSpecial)=>{
        // Preserve the original group sizes for historical comparisons.
        const roster=Array(Math.min(6,4+field.diff)).fill('flockling');
        if (previous && at-previous+1e-7<mix.delay) return roster;
        const stage=mix.stages.find((s,i)=>at+1e-7>=s.time &&
          (i>0 || !lastCapture || at-lastCapture+1e-7>=mix.grace));
        if (stage) roster[0]=stage.kind;
        return roster;
      };
      const resolve=resolveRelay;
      resolveRelay=success=>{
        if(success) lastCapture=f.time;
        return resolve(success);
      };
    }
    advanceHordes=(field,dt,all=false)=>{
      const before=field.hordes;
      const start=field.pending.length;
      advance(field,dt,all);
      if (before===field.hordes) return;
      if(mix.name) for (let i=start;i<field.pending.length;i++) {
        const member=field.pending[i];
        if (!member.relay || member.kind==='flockling') continue;
        log.changed++;
        traced('Horde',member.lane,member.relay,member.kind);
      }
      for (const mark of before) if (!field.hordes.includes(mark)) {
        log.releases++;
        for (const t of field.towers) {
          t.hp-=tierHP[t.model][t.tier-1]*pulse/100;
          if (t.hp<=0) log.pulseKills++;
        }
        field.towers=field.towers.filter(t=>t.hp>0);
      }
    };
    dropScrap=(field,e)=>{
      const basic=e.kind==='runner' || e.kind==='flockling';
      const group=e.fromHorde ? (basic?'horde':'hordeSpecial') : (basic?'normal':'special');
      const value=experiment[group];
      const pile=closest(e,field.drops.filter(d=>!d.pulling),18);
      dropItem(field,e);
      (pile || field.drops.at(-1)).value+=value-(e.fromHorde?hordeScrap:killScrap);
      log.kills[group]++;
      log.dropped+=value;
    };
    collectScrap=(field,dt)=>{
      const start=field.scrap;
      collectItems(field,dt);
      log.collected+=field.scrap-start;
      if(field.time<=60) log.firstMinute=log.collected;
      if(life) field.drops=field.drops.filter(d=>{
        if(d.pulling || d.age<life) return true;
        log.expired+=d.value;
        return false;
      });
    };
    let away=false, income=0;
    step=()=>{
      const before=f.time;
      tickField();
      if(passive && f.time>before && (income+=DT)>=1-1e-10) {income-=1;f.scrap++;}
      if(f.player.x>=postX(1)-40) away=true;
      if(away && f.player.x<360) {log.returns++;away=false;}
    };
  }
  // Each turret spends one local slot as long as it stands. At a shared
  // junction the pilot chooses one of the live, captured posts on that band.
  function check(p,lane,depth) {
    if (supplyDepth(p.x)!==depth || placementIssue(f,p)) return false;
    if (!depth) return true;
    if (f.held[lane]<depth || outageAt(f,lane,depth)) return false;
    const [top,bottom]=buildBand(f.held.map((_,i)=>routeY(f,i,p.x)),lane);
    return p.y>=top && p.y<=bottom;
  }
  function add(lane,depth,x,y) {
    const k=sector(lane,depth);
    const target=depth>=2 && depth<=4 && flags.has('line') ? 1 : cap(depth);
    if (slots.filter(s=>s.key===k).length>=target) return;
    if (y<29 || y>fieldHeight(f)-21 || !check({x,y},lane,depth)) return;
    if (slots.some(s=>dist(s,{x,y})<34)) return;
    slots.push({lane,depth,x,y,key:k});
  }
  const xs=flags.has('back')?[157,122,192,227,87,262]:[209,174,244,139,104,69];
  for(const offset of [53,89]) for(const x of xs)
    for(const sign of [1,-1]) add(0,0,x,mid+sign*offset);
  if(slots.length!==base) throw Error('Missing gate site');
  function open(lane,depth) {
    const sign=lane<(lanes-1)/2?-1:1;
    const x0=depth===1 && !spread ? 281 : postX(depth)-70;
    for(const dx of [0,36,72,108,144,180,216,252]) {
      const x=x0+dx;
      for(const dy of [53,-53,89,-89,0,35,-35]) {
        add(lane,depth,x,routeY(f,lane,x)+sign*dy);
      }
    }
    traced('posts',f.held,'sites',slots.length);
  }
  function place(s) {
    const p=f.player;
    if (dist(p,s)>.8) return walk(p,s);
    if (!check(p,s.lane,s.depth)) {
      if (dist(p,s)>.01) return walk(p,s);
      throw Error('Bad placement '+JSON.stringify(s));
    }
    const count=f.towers.filter(t=>owner.get(t.id)===s.key).length;
    if (count>=cap(s.depth)) throw Error('Capacity exceeded at '+s.key);
    build(0);
    if (experiment && occupied.has(s)) log.rebuilds++;
    const t=f.towers.at(-1);
    owner.set(t.id,s.key);
    occupied.set(s,t);
    used.add(s.key);
    if(s.depth) log.forward++;
    log.peak=Math.max(log.peak,f.towers.length);
    traced('built',s.key,Math.round(t.x),Math.round(t.y));
  }
  const home={x:185,y:mid+98};
  let drop=null;
  function collect() {
    const p=f.player;
    if (!drop || !f.drops.includes(drop) || drop.pulling)
      drop=closest(p,f.drops.filter(d=>!d.pulling && (d.x<615 || flags.has('roam'))),Infinity);
    const risky=drop && f.enemies.some(e=>e.kind!=='saboteur' && e.x<drop.x+106 && dist(e,drop)<114);
    walk(p,drop && !risky ? drop : home);
  }
  const order=f.held.map((_,i)=>i);
  if (flags.has('reverse')) order.reverse();
  let final=false, nextAt=0, action, report=15, mistake=false;
  Object.assign(log,{base,firstRelay:cap(1),relay,forward:0,peak:0});
  function chooseTask() {
    if ((flags.has('early') || flags.has('rush')) && !lastTotal &&
        f.towers.length>=(flags.has('rush') ? 1 : 2) && f.scrap>=relayPrice(1))
      return {type:'post',site:fieldObjects(f).find(o=>o.lane===order[0] && o.type==='post')};
    // Follow the most urgent affordable mark. Keep two turrets online,
    // then prefer an imminent deadline over adding another turret.
    if (flags.has('hunt') && !final && f.bossLane<0 && f.towers.length>=2) {
      const marks=f.hordes.filter(h=>h.depth===f.held[h.lane]+1)
        .sort((a,b)=>a.remaining-b.remaining || a.depth-b.depth);
      for(const h of marks) {
        if (h.remaining>12 && f.towers.length<base) continue;
        const finish=h.depth===5 && done(f)===need-1;
        if (f.scrap<relayPrice(h.depth)+(finish ? endTowers*price : 0)) continue;
        if (finish) {
          final=true;
          order[need-1]=h.lane;
          Object.assign(log,{depart:Math.round(f.time),bank:f.scrap,bankHP:f.farm});
        }
        return {type:'post',site:fieldObjects(f).find(o=>o.lane===h.lane && o.type==='post')};
      }
    }
    const repair=fieldObjects(f).find(o=>o.type==='repair' && o.depth===1 &&
      occupied.size && f.towers.some(t=>owner.get(t.id)===sector(o.lane,1)));
    if (repair && !final) return {type:'repair',site:repair};
    const available=slots.filter(s=>(!final || (f.bossLane<0 ? s.depth===5 ||
      (s.depth>1 && !occupied.has(s)) : s.depth<=1)) &&
      !f.towers.includes(occupied.get(s)) && !outageAt(f,s.lane,s.depth));
    const missing=available.find(s=>!s.depth) || available[0];
    if(missing && f.scrap>=price) return {type:'build',site:missing};
    const upgrade=(!final || f.bossLane>=0) && f.towers.find(t=>t.tier<3 && owns(f,'tier'+(t.tier+1)+'-0') &&
      (isHome(t) || flags.has('alltiers')));
    if (!missing && upgrade && f.scrap>=towerPlans[0].costs[upgrade.tier-1])
      return {type:'upgrade',site:upgrade};
    if(f.bossLane>=0) return null;
    if(flags.has('hunt') && !final) return null;
    const fresh=order.slice(0,branches).find(i=>!f.held[i]);
    if(fresh!==undefined) {
      if (!missing && f.scrap>=relayPrice(1) && (!flags.has('tierfirst') || !upgrade))
        return {type:'post',site:fieldObjects(f).find(o=>o.lane===fresh && o.type==='post')};
      return null;
    }
    if (!final) {
      if (missing || upgrade) return null;
      if (flags.has('silo') && f.heads===1) return f.scrap>=60 ? {type:'silo',site:{x:74,y:mid}} : null;
      if (flags.has('paced') && done(f)<need) {
        const lane=order[done(f)], next=f.held[lane]+1;
        const budget=relayPrice(next)+(next===5 && done(f)===need-1 ? endTowers*price :
          flags.has('line') && lane===order[need-1] && next>=2 && next<=4 ? price : 0);
        if (f.scrap<budget) return null;
        if (lane!==order[need-1] || next<5)
          return {type:'post',site:fieldObjects(f).find(o=>o.lane===lane && o.type==='post')};
      }
      let remaining=0;
      for(const lane of order.slice(0,need))
        for(let d=f.held[lane]+1;d<=5;d++) remaining+=relayPrice(d);
      const lineCost=flags.has('line')?3*price:0;
      if (!flags.has('paced') && f.scrap<remaining+endTowers*price+lineCost) return null;
      final=true;
      Object.assign(log,{depart:Math.round(f.time),bank:f.scrap,bankHP:f.farm,atGate:f.towers.filter(isHome).length,standing:f.towers.length});
      traced('go',f.held,f.towers.length);
    }
    const lane=order[Math.min(done(f),need-1)];
    const site=fieldObjects(f).find(o=>o.lane===lane && ['post','lever'].includes(o.type));
    return {type:site.type,site};
  }

  function execute(task) {
    const {type,site:s}=task,p=f.player;
    if(type==='build') {
      if(outageAt(f,s.lane,s.depth)) return true;
      place(s);
      return f.towers.includes(occupied.get(s));
    }
    if(type==='upgrade') {
      if(!f.towers.includes(s)) return true;
      if(dist(p,s)>2) return walk(p,s);
      buildPanel();pick(0);log.upgrades++;return true;
    }
    if(dist(p,s)>32) {
      const goal=final && Math.abs(p.x-s.x)>90 ? {x:s.x,y:s.y-44} : s;
      walk(p,goal);
      if (f.charges && dist(p,goal)>120 && !f.dashTime) {dash();log.dashes++;}
      return false;
    }
    const obj=fieldObject();
    if(obj?.type==='catch') {use();return false;}
    if(type==='repair' && obj?.type!=='repair') return true;
    if(type==='post' && f.scrap<relayPrice(f.held[s.lane]+1)) return false;
    use();
    if(type==='silo') pick(0);
    if(type==='lever') {
      pick(0);log.lever=Math.round(f.time);log.atLever=f.towers.length;log.leverHP=f.farm;
      traced('lever',f.held,f.towers.length);
    }
    return true;
  }
  let lastTotal=0;
  for(let frame=0;frame<60*2400 && !f.finished && f.time<1100;frame++) {
    if(arena) {
      const {lane,depth}=arena;
      const marked=experiment && f.hordes.some(h=>h.lane===lane && h.depth===depth);
      wire();
      if (!arena) {
        if(f.held[lane]===depth) {
          lastTotal++;
          if(marked) {
            log.stopped++;
            f.scrap+=experiment.reward-hordeBonus;
          }
          if(!log.first) log.first=Math.round(f.time);
          if(depth===1 && !final || depth===5 && done(f)===need && endTowers ||
             flags.has('line') && depth>=2 && depth<=4 && lane===order[need-1]) open(lane,depth);
        }
        action=null;
      }
      continue;
    }
    if (f.time>=report) {
      traced('wave',f.wave,'towers',f.towers.length,'held',f.held,'task',action?.type);
      if(!validField(f)) throw Error('Invalid field');
      report+=15;
    }
    const p=f.player;
    if(!f.stun) {
      const e=closest(p,f.enemies,revealRadius(f));
      if(e && owns(f,'adapter')) aimFor(p,e);
      if(e?.kind==='saboteur' && dist(p,e)<39) use();
      if(slow && !mistake && f.time>60) {nextAt=f.time+10;mistake=true;}
      if(f.time>=nextAt) {
        if(!action && frame%4===0) action=chooseTask();
        if(action) {
          if(execute(action)) { action=null;nextAt=f.time+.15; }
        } else collect();
      }
    }
    step();
  }
  if (f.towers.some(t=>!owner.has(t.id))) throw Error('Untracked tower');
  return {...log,result:f.finished||'timeout',time:Math.round(f.time),hp:f.farm,wave:f.wave-1,
    held:f.held.join(''),captures:lastTotal,parts:f.deposit,ko:f.laneKnockouts,relayKO:profile.counts.relay,
    areas:used.size,towers:f.towers.length,scrap:f.scrap};
}
