'use strict';

// node tests/playtest.js [difficulty 0..3|all] [loadout|matrix] [strategy] [seed]
// Optional headless balance sweep. Uses private storage and the normal 60 Hz tick.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const files = ['core','research','story','abilities','player','field','assault','motherboard',
  'guide','arena','building','save','menus','hen','controls','draw-field','game'];
const gameCode = files.map(n => fs.readFileSync(path.join(__dirname,'../js',n+'.js'),'utf8')).join('\n');
function compile(extension = '', prepare = source => source) {
  return vm.compileFunction(prepare(gameCode) + '\n' + extension + '\nreturn (' + pilot.toString() + ')(options);',
  ['options','document','window','localStorage','Math','Audio','moveStick','fireStick','touchUI',
    'music','sfx','playCluck','resetTouch','syncMusic','updateChrome','requestAnimationFrame','audioLevels','cacheDrawing']);
}
const play = compile();
function run(options, store = new Map(), simulate = play) {
  const noop = () => {};
  const element = {width:990, height:450, getContext:noop, addEventListener:noop, querySelector:()=>({})};
  const doc = {...element, getElementById:()=>element, createElement:()=>element};
  const storage = {getItem:k=>store.get(k), setItem:(k,v)=>store.set(k,v), removeItem:k=>store.delete(k)};
  return simulate(options,doc,element,storage,Object.create(Math),class {addEventListener(){}},
    {x:0,y:0},{id:null},false,null,noop,noop,noop,noop,noop,noop,noop,noop);
}

module.exports = {compile,run};

function pilot({diff,loadout,strategy,seed,campaign,capacity}) {
  paintPanel = () => {};
  const items = [...researchByKey.keys()].filter(k => !['chaos','blueprint0'].includes(k));
  if (loadout === 'list') return ['vanilla', ...items, 'max'];
  function pick(i) {
    if (!panel?.rows[i] || panel.rows[i].reason) throw Error(panel?.title + ' ' + i + ' ' + panel?.rows[i]?.reason);
    panel.sel = i;
    choose();
  }
  function learn(k) {
    if (owns(profile,k)) return;
    const item = researchByKey.get(k);
    if (!item) throw Error('Unknown upgrade ' + k);
    if (item.requires) learn(item.requires);
    const index = equipment.findIndex(e => e.ranks.includes(item));
    if (equipment.includes(item) || item === chaos) marketMenu();
    else if (index >= 0) researchPanel(0,0,index);
    else researchPanel(researchPages.findIndex(items => items.includes(item)));
    pick(panel.rows.findIndex(r=>r.item === item));
    if (!owns(profile,k)) throw Error('Purchase failed ' + k);
    closePanel();
  }
  // The matrix pre-funds only profile progression. The campaign starts empty.
  if (!campaign) {
    profile.parts = 1000;
    profile.eligible = diff === 3;
    if (diff) victories.add(diff-1);
  }
  const balance = profile.parts;
  if (diff === 3) learn('chaos');
  if (loadout !== 'vanilla') (loadout === 'max' ? items : loadout.split('+')).forEach(learn);
  Math.random = seeded(seed);
  battleMenu();
  pick(diff);
  pick(0);
  const f = field, mid = gateY(f);
  const log = {diff,loadout,strategy,seed,map:f.seed,partsSpent:balance-profile.parts,glow:revealRadius(f),
    built:0,upgrades:0,fences:0,shots:0,dashes:0,boosts:0,cuts:0,pulses:0,relayFrames:0};
  const traced = process.env.TRACE ? (...args)=>console.error(Math.round(f.time),f.farm,f.scrap,...args) : ()=>{};
  function aimFor(p,e,dx=0,dy=0) {
    aimInput = 'stick';
    fireStick.x = e.x-p.x+dx;
    fireStick.y = e.y-p.y+dy;
    fireStick.id = 1;
  }
  function walk(p,to) {
    const n = Math.max(3,dist(p,to));
    moveStick.x = (to.x-p.x)/n;
    moveStick.y = (to.y-p.y)/n;
  }
  function step() {
    while (panel?.portraitKind) pick(0);
    if (panel) throw Error(panel.title);
    if (arena) log.relayFrames++;
    const cd = f.player.cd, cuts = f.outages.length, now = f.time;
    tick(DT);
    if (f.player.cd > cd) log.shots++;
    if (f.outages.length > cuts) log.cuts++;
    if (f.time!==now) {
      for (const e of f.effects) if (e.kind==='pulse' && e.life===shockDuration-DT) log.pulses++;
    }
    moveStick.x = moveStick.y = 0;
    fireStick.id = null;
    while (panel?.portraitKind) pick(0);
  }
  // Release near the edge of the socket, retreat from the guard ring and
  // shoot the closest active threat. Wait out discharges before moving on.
  function wire() {
    const a = arena, p = a.player;
    const edge = a.edges.find(([,v])=>!a.nodes[v].powered);
    const lead = a.leads.find(c=>c.phase!=='retract');
    const threats = [...a.guards,a.pursuer,a.second?.pursuer].filter(e=>e && e.arrive<=0);
    const nearest = closest(p,threats,Infinity);
    if (nearest) {
      const d = dist(p,nearest);
      const ahead = nearest.kind==='guard' && field.diff>0 && a.depth>1 && !nearest.wind ? d/480*.7 : 0;
      aimFor(p,nearest,-Math.sin(nearest.angle||0)*(nearest.radius||0)*ahead,
        Math.cos(nearest.angle||0)*(nearest.radius||0)*ahead);
    }
    const danger = nearest && dist(p,nearest)<65;
    if (lead && a.nodes[lead.to].guarded || a.pulses.length || !edge || danger) {
      const center = lead ? a.nodes[lead.to] : a.pulses[0] || nearest || p;
      const away = danger ? nearest : center;
      if (danger || dist(p,center)<143 && (lead || a.pulses.length)) {
        let best = -Infinity, goal;
        for(let i=0;i<16;i++) {
          const x=clamp(p.x+Math.cos(i*Math.PI/8)*50,18,542);
          const y=clamp(p.y+Math.sin(i*Math.PI/8)*50,20,324);
          const pt={x,y};
          const score=dist(pt,away)+.5*dist(pt,center)-.15*dist(pt,{x:280,y:173});
          if(score>best) {best=score;goal=pt;}
        }
        walk(p,goal);
      }
    } else if (!lead) {
      const i = a.reel<0 ? edge[0] : edge[1];
      if (usableNode(a)===i) use();
      else walk(p,a.nodes[i]);
    }
    step();
  }
  function build(model) {
    buildPanel();
    if (panel?.tower) pick(1);
    pick(panel.rows.findIndex(r=>r.model===model));
    log.built++;
  }
  if (capacity) return capacityPilot(capacity,{f,mid,log,traced,pick,walk,aimFor,build,step,wire});
  const rush = strategy==='rush', march = strategy==='march';
  const ambush = strategy.startsWith('ambush');
  const late = strategy.includes('late');
  const laneCount = strategy==='clear' ? f.held.length : needed(f);
  const model = owns(f,'blueprint1') ? 1 : owns(f,'blueprint2') ? 2 : 0;
  const slots = [];
  for (const dy of [52,88]) for (const x of [190,155,225,120,260,85]) {
    for (const sign of [1,-1]) {
      const spot = {x,y:mid+sign*dy};
      if (!placementIssue(f,spot)) slots.push(spot);
    }
  }
  const target = rush ? 2 : Math.min(turretLimit(0), Number(strategy.match(/\d+/)?.[0] || turretLimit(0)));
  const reserve = laneCount*(225+(march?150:0)) + (owns(f,'fencer')?105:0) + (ambush?laneCount*turretLimit(5)*30:0);
  const line = [];
  if (ambush) for (let row=0; row<20; row++) {
    for (const x of row%2?[1788,1753]:[1753,1788]) line.push({x,y:80+row*34});
  }
  let banking=strategy!=='parts', edgeSite=null, targetDrop=null, nextReport=30;
  function defend() {
    const p=f.player;
    const missing = slots.find(s=>!f.towers.some(t=>dist(t,s)<5));
    const nextModel = model && f.towers.filter(t=>t.model===model).length<3 && f.towers.length>=(late?9:2) ? model : 0;
    const t = f.towers.find(t=>t.tier<3 && owns(f,'tier'+(t.tier+1)+'-'+t.model));
    if (t && f.towers.length>=target && f.scrap>=towerPlans[t.model].costs[t.tier-1]) {
      if(dist(p,t)>2) walk(p,t);
      else {buildPanel();pick(0); log.upgrades++;}
    } else if (missing && f.towers.length<target && f.scrap>=towers[nextModel].cost) {
      if (dist(p,missing)>1) walk(p,missing);
      else build(nextModel);
    } else if (f.towers.length>=target && (rush || !t && f.scrap>=reserve)) {
      banking=false;
      log.depart=Math.round(f.time);
      log.atGate=f.towers.length;
      log.bankHP=f.farm;
      log.bank=f.scrap;
      traced('depart',log);
    } else {
      // Collect after a pack passes. Stay out of the lane when another is close.
      const unsafe = f.enemies.some(e=>e.x<445 && e.kind!=='saboteur');
      if(!targetDrop || !f.drops.includes(targetDrop) || targetDrop.pulling)
        targetDrop=closest(p,f.drops.filter(d=>!d.pulling && d.x<475),Infinity);
      walk(p,!unsafe && targetDrop ? targetDrop : {x:175,y:mid+95});
    }
  }
  function advance() {
    const p=f.player;
    // For a deliberate loss, spend on the cheapest available post each time.
    const lane=strategy==='parts' ? f.held.indexOf(Math.min(...f.held)) : Math.min(done(f),laneCount-1);
    if (line.length && done(f)===laneCount && f.scrap>=30) {
      const site=line[0];
      if (placementIssue(f,site)) line.shift();
      else if (dist(p,site)>1) walk(p,site);
      else {
        if (!placementIssue(f,p)) build(0);
        line.shift();
      }
      return;
    }
    if (edgeSite) {
      if (dist(p,edgeSite)>1) walk(p,edgeSite);
      else {
        if (f.scrap>=30 && !placementIssue(f,p)) build(0);
        edgeSite=null;
      }
      return;
    }
    const dest = fieldObjects(f).find(o=>o.lane===lane && ['post','lever'].includes(o.type));
    if (dest.type==='post' && f.scrap<relayPrice(f.held[lane]+1)) {
      const drop = closest(p, f.drops.filter(d=>!d.pulling),Infinity);
      walk(p,drop || {x:175,y:mid+95});
      return;
    }
    if (dist(p,dest)<34) {
      use();
      if (panel?.type==='Cellar lever') {
        pick(0);
        log.lever=f.time;
        log.front=f.towers.filter(t=>t.x>1700).length;
        log.aliveAtLever=f.towers.length;
        traced('boss',f.held,f.towers.length);
      }
      return;
    }
    const goal = Math.abs(dest.x-p.x)>90 ? {x:dest.x,y:dest.y-44} : dest;
    walk(p,goal);
    if(f.charges && dist(p,goal)>115 && !f.dashTime) {dash();log.dashes++;}
  }
  let lastCount=0;
  for(let frame=0;frame<60*4800 && f.time<1800 && !f.finished;frame++) {
    if (arena) {
      wire();
      if (!arena) {
        traced('relay',f.held,f.hits);
        const count=f.held.reduce((a,b)=>a+b,0);
        if (count>lastCount) {
          lastCount=count;
          const site=fieldObject();
          if(owns(f,'fencer') && site?.type==='fence' && site.lane===0 && site.depth<=3 && f.scrap>=35) {
            use();pick(0);log.fences++;
          }
          if(march) edgeSite={x:f.player.x+40,y:f.player.y-35};
        }
      }
      continue;
    }
    if (f.time>=nextReport) {
      traced('towers',f.towers.length,'wave',f.wave,'ko',f.laneKnockouts,'held',f.held);
      if (!validField(f)) throw Error('Invalid checkpoint at '+f.time);
      nextReport+=30;
    }
    if (!f.stun) {
      const p=f.player, e=closest(p,f.enemies,Math.min(revealRadius(f),140));
      if(e && owns(f,'adapter')) aimFor(p,e);
      if(e?.kind==='saboteur' && dist(p,e)<39) use();
      if(owns(f,'overclock') && !f.boostCD && (f.enemies.some(o=>o.x<320) || mainframe(f)) && boostTargets(f).length) {
        ability('overclock');ability('overclock');log.boosts++;
      }
      if(owns(f,'chuck') && !f.chuckSpent && (!late || f.time>180) && f.enemies.filter(o=>o.x<420).length>=4) {
        ability('chuck');aimInput='mouse';pointer={x:335,y:mid-camera().y};ability('chuck');
      }
      if (banking) defend();
      else if (f.bossLane<0) advance();
      else if (ambush && mainframe(f)) {
        const boss=mainframe(f);
        if(fieldObject()?.type==='circuit') {use();log.circuits=boss.circuits.slice();}
        const circuit=fieldObjects(f).filter(o=>o.type==='circuit').at(-1);
        if(circuit) walk(p,circuit);
        if(frame%60===0) traced('processor',boss.x,boss.hp,boss.circuits);
      }
      else walk(p,{x:135,y:mid+100});
    }
    step();
  }
  if(log.lever) {
    log.bossSeconds=+(f.time-log.lever).toFixed(2);
    log.lever=Math.round(log.lever);
  }
  return {...log,result:f.finished||'timeout',hp:f.farm,wave:f.wave-1,time:Math.round(f.time),
    relays:f.held.join(''),laneKO:f.laneKnockouts,relayKO:profile.counts.relay,towers:f.towers.length,
    battery:f.batterySpent,chuck:f.chuckSpent,parts:f.deposit,scrap:f.scrap,
    ...(campaign ? {balance:profile.parts,learned:f.learned} : {})};
}

if (require.main===module) {
  const [d='all',name='vanilla',strategy='bank',seeds='123']=process.argv.slice(2);
  if (d==='campaign') {
    const store = new Map();
    const choices = name==='vanilla' ? Array(4).fill(name) : name.split(',');
    if (choices.length!==4) throw Error('Specify purchases for each of the four levels');
    for (const [diff,loadout] of choices.entries()) {
      const result=run({diff,loadout,strategy:['bank','bank','clear','ambush'][diff],seed:+seeds,campaign:true},store);
      console.log(JSON.stringify(result));
      if (result.result!=='victory') break;
    }
    return;
  }
  for (const seed of seeds.split(',').map(Number)) for(const diff of d==='all'?[0,1,2,3]:[+d])
    for(const loadout of name==='matrix'?run({loadout:'list'}):name.split(','))
      console.log(JSON.stringify(run({diff,loadout,strategy,seed})));
}
