'use strict';

function wireCutters(x,y,open) {
  // Separate the silver blades from the fleece, even at phone scale.
  for (const side of [-1,1]) {
    const blade = y + side * (open ? 6 : 3);
    line(x-7,blade,x+7,y-side*4,'#293042',4.5);
  }
  for (const side of [-1,1]) {
    const blade = y + side * (open ? 6 : 3);
    line(x-7,blade,x,y,'#fff8e4',2);
    line(x+1,y,x+7,y-side*4,'#ff8a37',2.5);
  }
  rect(x-1,y-1,3,3,'#7d8691');
  rect(x,y-1,1,1,ivory);
}
function drawLoadout(e,time,bob,flip) {
  const dark = '#252633', gold = '#ffbf56';
  g.save();
  g.translate(e.x, e.y + bob);
  if (!flip) g.scale(-1,1);
  switch (e.kind) {
    case 'armored':
      for (let i = -1; i <= 1; i++) {
        const x = i*8, y = Math.abs(i)*3-18;
        rect(x,y,10,17,dark);
        rect(x+1,y+1,8,13,'#a5bac9');
        rect(x+1,y+1,8,3,'#c5d5cb');
        rect(x+3,y+10,2,2,gold);
      }
      rect(-19,-13,11,4,'#b1ccd0');
      rect(-18,-9,8,2,'#fa6841');
      break;
    case 'saboteur': {
      const step = e.cutting ? 0 : Math.round(Math.sin(time*13)*2);
      for (const side of [-1,1]) {
        rect(1+side*6,-2,3,5,'#8d9697');
        rect(side*(6+step),2,5,2,'#404654');
      }
      rect(-15,-8,10,4,'#414355');
      rect(-13,-7,3,2,'#ffed94');
      rect(-7,-7,1,2,'#ffed94');
      const hand = e.cutting ? -20 : 11;
      wireCutters(hand,-2,!!e.cutting && Math.sin(time*11)>0);
      if (Math.sin(time*5) > .6) {
        rect(hand-6,-8,1,6,'white');
        rect(hand-8,-6,5,1,'white');
      }
      break;
    }
    case 'vet':
      rect(-3,-15,15,14,dark);
      rect(-2,-14,13,11,'#c74346');
      rect(3,-13,3,9,'#fff5de');
      rect(0,-10,9,3,'#fff5de');
      rect(-12,-14,9,4,'#fffbde');
      rect(-9,-17,3,4,'#ee6d61');
      break;
    case 'emp':
      ring(3,-12,12,'#43275a',4);
      ring(3,-12,9,'#77ecff',2);
      for (const s of [-1,1]) {
        rect(1+s*9,-24,4,10,dark);
        rect(1+s*9,-26,4,5,'#e9a6ff');
      }
      break;
    case 'ram':
      rect(-23,-19,10,22,dark);
      rect(-23,-17,6,17,'#d4573b');
      for (const y of [-14,-6]) poly(gold,[[-29,y],[-22,y-3],[-22,y+3]]);
      ring(-8,-16,7,dark,6);
      ring(-8,-16,7,gold,3);
      rect(-9,-16,3,4,gold);
      break;
    case 'guard': rect(-8,-13,13,3,'#f09948'); break;
    case 'pursuer': rect(-10,-11,16,3,'#e85d47'); break;
  }
  g.restore();
}
function drawSheepPortrait(kind) {
  const ctx = g;
  g = $('field-portrait').getContext('2d');
  g.save();
  try {
    rect(0,0,350,88,'#223730');
    for (let i = 0; i < 350; i+=14) rect(i,0,1,88,'#30453c');
    for (let i = 0; i < 88; i+=14) rect(0,i,350,1,'#30453c');
    for (const x of [14,336]) for (const y of [13,75]) {
      rect(x-1,y,2,y < 44 ? 7 : -7,'#d9b975');
      rect(x,y, x < 175 ? 7 : -7,2,'#d9b975');
    }
    if (kind === 'motherboard') {
      g.translate(175,44);
      g.scale(.66,.66);
      machineHead(true);
    } else {
      g.translate(175,kind === 'ram' || kind === 'emp' ? 66 : 57);
      const scale = kind === 'ram' ? 2 : 2.5;
      g.scale(scale,scale);
      sheep({x:0,y:0,kind},0);
    }
  } finally {
    g.restore();
    g = ctx;
  }
}

// Articulated tread assemblies and armored server bays surround the sheep's head.
function machineHead(open) {
  for (const side of [-1,1]) {
    g.save();
    g.scale(1,side);
    poly('#211f29',[[-28,-19],[3,-62],[48,-58],[62,-28],[25,-9]]);
    ring(14,-35,21,'#a86135',13);
    ring(14,-35,21,'#edb052',7);
    rect(0,-42,20,12,'#edb052');
    rect(10,-40,10,6,'#ffdb84');
    poly('#d4dada',[[-46,-15],[-14,-41],[21,-19],[16,-2]]);
    g.restore();
  }
  rect(-56,-24,83,48,'#171e29');
  rect(-53,-20,76,40,'#b5bec5');
  rect(-64,-14,28,28,'#22232b');
  rect(-60,-11,13,21,'#846263');
  for (const side of [-1,1]) {
    rect(-58,side*5-2,6,4,'#291d2d');
    rect(-39,side*12-6,32,12,'#211629');
    rect(-35,side*12-3,23,6,'#ff493a');
    rect(-33,side*12-2,9,4,'#ffe4a9');
  }
  rect(-3,-18,35,36,'#202933');
  rect(2,-13,25,26,open ? '#ff7849' : '#946c5f');
  if (open) rect(7,-8,15,16,'#fff9b7');
  else for (let y=-10;y<14;y+=6) rect(2,y,25,3,'#342b3a');
}
function drawMotherboard(e) {
  g.save();
  g.translate(Math.round(e.x),Math.round(e.y));
  const open = bossOpen(e), armed = e.sweep < 1.2;
  const flash = e.lastSwing != null && e.age-e.lastSwing < .23;
  const accent = open ? '#ffe07a' : '#f1634c';
  if (armed || flash) {
    rect(-sweepReach,-350,sweepReach*2,700,flash ? '#ffec8a77' : '#fc4d3442');
    for (const s of [-1,1]) rect(s*sweepReach,-350,3,700,flash ? ivory : '#ffc27f');
  }
  rect(-21,-350,71,700,'#161c24');
  for (let i=-2;i<=2;i++) {
    const y = 144*i;
    g.save();
    g.translate(0,y);
    for (const s of [-1,1]) {
      const dy = 42*s;
      rect(26,dy-16,53,32,'#201d25');
      for (let j=0;j<5;j++) rect(27+j*10+Math.floor(e.x%10),dy-14,6,28,'#565453');
      const lift = flash ? -88 : armed ? -39 : -61 + Math.sin(e.age*5+i)*6;
      line(10,dy,lift,dy+s*9,'#181b23',15);
      line(9,dy,lift,dy+s*9,'#b3733e',8);
      rect(lift-5,dy+s*9-15,14,30,'#2b2632');
      for (let j=-1;j<=1;j++) rect(lift-8,dy+s*9+j*9-2,10,5,'#ffd877');
    }
    rect(-32,-59,84,118,'#26232e');
    rect(-28,-55,76,110,e.flash > 0 ? '#e2c49b' : '#727779');
    rect(-23,-51,66,102,'#373f4d');
    for (let j=-4;j<=4;j++) {
      rect(-19,j*10-3,58,7,'#141f24');
      rect(28,j*10-2,7,4,(j+i+Math.floor(e.age*4))%3 ? '#86d7a6' : accent);
    }
    if (i) {
      const offset = open ? 14 : 0;
      rect(-21,-26,44,52,'#211e30');
      rect(-17,-22,36,44,accent);
      rect(-12,-12,26,24,'#fff4ae');
      for (const s of [-1,1]) {
        rect(-20,s*(13+offset)-12,41,24,'#455760');
        rect(-18,s*(13+offset)-10,37,5,'#929d90');
        rect(-13,s*(13+offset),26,3,'#30313a');
      }
    }
    if (e.stage) for (let j=0;j<5;j++) {
      const t = (e.age*1.45+j*.2+i+5)%1;
      rect(43+t*54,24-t*59+Math.sin(j*12)*15,5,5,j%2 ? '#ffd777' : '#ff6d33');
      if (e.stage === 2) oval(55+t*57,-32-t*28,6+9*t,7+10*t,'#302b3399');
    }
    g.restore();
  }
  machineHead(open);
  if (e.shield) {
    rect(-40,-350,100,700,'#65e6ff40');
    for (const x of [-40,57]) rect(x,-350,3,700,'#9ffaff');
  }
  g.restore();
  for (const p of e.strike?.targets || []) {
    ring(p.x,p.y,32,'#ff7055',3);
    ring(p.x,p.y,Math.max(1,e.strike.remaining*19),'#fff39d',2);
    rect(p.x-18,p.y-1,36,2,'#ff8059');
    rect(p.x-1,p.y-18,2,36,'#ff8059');
  }
  if (e.strike?.kind === 'pound') {
    const start = Math.max(0, e.x - 560);
    rect(start,e.strike.gap-40,e.x-start,80,'#50f8b433');
    for (const y of [e.strike.gap-40,e.strike.gap+40]) line(start,y,e.x,y,'#8dffd1',2);
    label('SAFE GAP', e.x-165, e.strike.gap, 13, '#c1ffe3');
  }
  for (const wave of e.waves) {
    const x = wave.x-wave.distance;
    const pound = wave.kind === 'pound';
    const sections = pound ? [[0,wave.gap-40],[wave.gap+40,840]] : [[0,840]];
    for (const [top,bottom] of sections) {
      rect(x-7,top,14,bottom-top,pound ? '#f79c58aa' : '#ac81f5aa');
      rect(x-1,top,3,bottom-top,ivory);
    }
  }
}
function specialWarnings(e) {
  if (e.rush) {
    line(e.x,e.y,e.rush.x,e.rush.y,'#7d342f',6);
    line(e.x,e.y,e.rush.x,e.rush.y,'#ffd170',2);
    ring(e.rush.x,e.rush.y,16,'#ffdb86',2);
  } else if (e.charge) {
    ring(e.x,e.y,205,'#d19cff',3);
    ring(e.x,e.y,205*(1-e.charge/2.5),'#85edff',2);
    plaque('EMP ' + e.charge.toFixed(1),e.x,e.y-40,'#e4beff',worldWidth);
  } else if (e.kind === 'ram' && e.phase === 'recover' && e.cool > 0) {
    label('✦',e.x,e.y-37,16,'#ffde69');
  }
}
function drawOverride(fx) {
  const t = clamp(1 - fx.life / overrideDuration, 0, 1);
  const x = fx.x, y = fx.y - 10, radius = 8 + 42 * (1 - (1-t)**3);
  g.save();
  g.globalAlpha *= 1 - t*t;
  ring(x, y, radius, '#ff8553', 6 * (1-t) + 1);
  ring(x, y, radius * .84, '#fff1a0', 2);
  if (t < .32) oval(x, y, 19 - 55*t, 15 - 44*t, '#fff9d5');
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI * 2 / 9 + x, speed = 45 + (i % 3) * 18;
    const dx = Math.cos(a), dy = Math.sin(a);
    const px = x + dx * speed * t, py = y + dy * speed * t + 42*t*t - 26*t;
    if (i % 2) rect(px - 2, py - 2, 5, 5, ivory);
    else line(px, py, px + dx*9, py + dy*9, '#86fff4', 3);
  }
  g.restore();
}
function drawAlertStrip(f) {
  const boss = f.bossLane >= 0 && f.diff === 3 && mainframe(f);
  const width = touchUI ? canvas.width - 20 : 646;
  let top = touchUI ? 7 : 69;
  function strip(text, color, background) {
    rect(10,top,width,23,background);
    g.font = 'bold ' + (touchUI ? 15 : 12) + 'px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text,10+width/2,top+12,width-16);
    top += 25;
  }
  if (boss) {
    const attack = boss.strike ? specialNames[boss.strike.kind] + ' ' + boss.strike.remaining.toFixed(1) + 's' : boss.sweep < 1.2 ? 'SWEEP' :
      boss.halt ? 'HALTED' : boss.exposed ? 'PROCESSOR EXPOSED' : bossOpen(boss) ? 'VENTS OPEN' : 'ARMORED';
    const status = boss.shield ? 'SHIELD ' + boss.shield.toFixed(1) + 's' +
      (boss.strike || boss.sweep < 1.2 ? ' · ' + attack : '') : attack;
    strip(phaseNames[boss.stage] + ' · ' + Math.ceil(boss.hp) + '/' + boss.max + ' HP · ' + status, '#fff5d0','#311f2aee');
    rect(10,top-4,width*boss.hp/boss.max,3,boss.shield ? '#9ffaff' : bossOpen(boss) ? '#ffe071' : '#fa7560');
    if (boss.age < 2.2) strip('MOTHERBOARD ONLINE · FLOCK OVERRIDE · SELF-DESTRUCT', '#ffdf94','#411e26ed');
  }
  if (f.event) strip(eventText(f.event),'#ffdf94','#411e26ed');
  const alerts = relayAlerts(f);
  if (alerts.length) strip(alerts.map(p => p.text).join('   /   '),'#fff1bd','#752e21ef');
}
function drawRelayAlerts(f, warnings) {
  for (const h of warnings) if (h.depth > f.held[h.lane]+1) {
    const x = postX(h.depth), y = routeY(f,h.lane,x);
    post(x,y-18,false,h.depth);
    plaque(hordeLabel(h)+' · '+Math.ceil(h.remaining)+'s',x,y-66,'#ffba90',worldWidth);
  }
  for (const p of relayAlerts(f)) {
    const x = postX(p.depth), y = routeY(f,p.lane,x);
    ring(x,y-21,23,p.color,3);
    plaque(p.text,x,y-62,p.color,worldWidth);
    if (p.cut) wireCutters(x,y-25,true);
  }
  if (f.diff === 3 && f.bossLane >= 0) {
    for (const p of fieldObjects(f)) if (p.type === 'circuit') {
      ring(p.x,p.y,26,'#78fff1',3);
      plaque(circuitNames[p.lane],p.x,p.y-46,'#97ffee',worldWidth);
    }
  }
}
