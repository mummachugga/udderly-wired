'use strict';

const dashColors = {k:'#21172a', w:'#fff2cf', s:'#cabaac', p:'#df8377', h:'#ffd870', b:'#493747'};
const dashSide = [
  '   kkkkkkkkkkk         h ',
  '  kwwwwwbbwwwwkkk   kkhh ',
  'kkwwbbbwwbwwwbbwwkkkhhh  ',
  ' kwwbbbbwwwwwbbbwwwwwwkk ',
  'kkwswwwwwwwwwbbwwwkwwwwk ',
  '  kssssssswwwwwwwwwwppppk',
  ' kkbbkkkkkssssskkwpppkppk',
  'ksskk     kkbbkk kpppppk ',
  'kk          ksskk kkkkk  ',
  '             kkkk        '
];
const dashFront = [
  '    kkkkkkk    ', '  kkwwbbbwwkk  ', ' kwwwwwbbwwwk  ', ' kwwbbwwwbwwk  ',
  'kkwwwwwwwwwwwkk', 'kbkwwwwbbwwwkbk', ' hkwwwbbwwwkkh ', ' hhkkwwwwwkkhh ',
  '  hhwkwwwkwhh  ', '  khwwwwwwwhk  ', '  kbkpppppkbk  ', '  kskpkpkpksk  ',
  '  kk kpppk kk  ', '      kkk      '
];
const dashBack = [
  '   h       h   ', '   hhkkkkkhh   ', ' kkkhwwwwwhkkk ', ' kbwwwbbbwwwbk ',
  '  kwwwwbbwwwk  ', ' kwwbbwwwwwwwk ', ' kwwbbwwbbbwwk ', ' kwwwwwkwbbwwk ',
  ' kswwwskwwwwsk ', '  kssskbssssk  ', '  kbkkkbkkkbk  ', '  ksk  b  ksk  ',
  '  kk  kbk  kk  ', '      kkk      '
];
function drawDaisy(state) {
  const p = state.player, f = field;
  if (f.dashTime && state === (arena || f)) {
    const side = Math.abs(f.dx) >= Math.abs(f.dy);
    const pose = side ? dashSide : f.dy > 0 ? dashFront : dashBack;
    g.save();
    for (const step of [2,1,0]) {
      g.globalAlpha = [1,.42,.22][step];
      sprite(pose, dashColors, p.x - step*f.dx*13, p.y + 4 - step*f.dy*13, 2, f.dx < 0);
    }
    for (let j=0; j<6; j++) {
      const d = (j * 9 + state.time*220) % 48 + 7;
      rect(p.x - f.dx*d + Math.sin(j*5)*9, p.y - f.dy*d - j*2, 5, 3, '#ffdfa6bb');
    }
    g.restore();
    return;
  }
  if (state.rescueFlash > 0) {
    ring(p.x,p.y-10,25+(1-state.rescueFlash)*20,'#a8fff9',4);
    rect(p.x-13,p.y-50,26,14,ivory);
    rect(p.x+13,p.y-46,3,6,ivory);
    rect(p.x-11,p.y-48,22,10,'#20b496');
    sprite(lightningPixels,{y:'#ffff96'},p.x,p.y-36);
  }
  if (state.grace > 0 && Math.floor(state.grace*10)%2 && !state.rescueFlash) return;
  cow(p,p.ax);
  if (!owns(f,'adapter') || f.stun) return;
  const recoil = Math.max(0,1-(zapper(f,state === arena).period-p.cd)/.12);
  g.save();
  g.translate(p.x,p.y-6);
  g.rotate(Math.atan2(p.ay,p.ax));
  if (p.ax < 0) g.scale(1,-1);
  g.translate(5-recoil*5,0);
  rect(0,-4,21,9,'#22202b');
  rect(2,-2,16,5,'#81959b');
  rect(1,3,5,5,'#713f24');
  for (const x of [5,9,13]) rect(x,-5,2,10,'#ffb64e');
  rect(19,-2,3,5,'#89f8ff');
  if (recoil > .5) oval(25,0,5,3,'#fffdc8');
  g.restore();
}
function drawDrops(f) {
  for (const d of f.drops) {
    const bounce = Math.max(0,1-d.age*2) * Math.abs(Math.sin(d.age*14)) * 15;
    const x = d.x, y = d.y-bounce;
    oval(x,d.y+3,8,3,'#35203188');
    if (d.value > 2) ring(x+3,y-6,5,'#df8031',4);
    ring(x,y-3,5,'#55331f',6);
    ring(x,y-3,5,'#ffbc52',4);
    line(x-4,y-6,x,y-8,ivory);
    const size = 5 * Math.max(0,Math.sin(d.age*5));
    line(x+5-size,y-9,x+5+size,y-9,'#fff8bf');
    line(x+5,y-9-size,x+5,y-9+size,'#fff8bf');
  }
}
function drawChuck(f) {
  const c = f.chuck;
  if (!c) return;
  const u = c.flight/.45, run = Math.max(0,-c.remaining);
  const x = c.x + (c.from.x-c.x)*u + run*150;
  const y = c.y + (c.from.y-c.y)*u - u*(1-u)*230;
  if (!u && !run) {
    const r = stat(f,'loud');
    ring(x,y,r,'#ffd18777',2);
    ring(x,y,r*(f.time%1),'#fff9c455',2);
  }
  g.save();
  g.globalAlpha = 1-run/.8;
  drawHen({x,y,facing: run || c.x >= c.from.x ? 1 : -1, target:true, stride:f.time*110, bubble:0});
  const wing = Math.sin(f.time*35)*9;
  poly('#fff8da',[[x+5,y-15],[x-16,y-20+wing],[x-10,y-10+wing],[x,y-9]]);
  g.restore();
}
function drawPower(t,time) {
  const x = t.x, y = t.y-18;
  ring(x,y,20+2*Math.sin(time*14),'#77ffff77',5);
  for (let i=0; i<3; i++) {
    const a = time*6+i*2.1;
    sprite(lightningPixels,{y:'#9afaff'},x+18*Math.cos(a),y+12*Math.sin(a),1.5);
  }
}
function drawAbilityPreview(f) {
  if (!previewAbility) return;
  const chuck = previewAbility === 'chuck', p = chuck ? chuckTarget() : f.player;
  const r = stat(f,chuck ? 'loud' : 'circuit');
  const color = chuck ? '#ffda75' : '#80ffff';
  oval(p.x,p.y,r,r,color+'15');
  ring(p.x,p.y,r,color,2);
  if (chuck) {
    ring(p.x,p.y,11,color,2);
    line(p.x-17,p.y,p.x+17,p.y,color);
    line(p.x,p.y-17,p.x,p.y+17,color);
  } else for (const t of boostTargets(f)) ring(t.x,t.y-12,24,color,3);
}
