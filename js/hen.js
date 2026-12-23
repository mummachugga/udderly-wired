'use strict';

const hen = {
  x: 394, y: 232, facing: 1, target: null, speed: 0, stride: 0,
  wait: .95, pecks: 2, callIn: 2.8, bubble: 0, voice: -1
};
const henCalls = ['Cluck?', 'A-coodle-doo!', 'Chaw chee chaw!', 'Coo coo ca-cha!', 'Ka-kaw!', 'Cluck.'];
const peckTime = .34;

function cluck() {
  if (speech || hen.bubble > .55) return;
  hen.target = null;
  hen.pecks = 0;
  hen.wait = 1.55;
  hen.bubble = 1.4;
  hen.voice = (hen.voice + 1) % henCalls.length;
  hen.callIn = 12 + Math.random() * 12;
  playCluck();
}

function henFloor(x, y) {
  return x >= 196 && x <= W - 196 && y >= 188 && y <= 370 &&
    barnStations.every(s => Math.abs(x - s.x) > s.width / 2 + 24 ||
      y < s.y - s.height - 6 || y > s.y + 36);
}

function chooseHenWalk() {
  for (let attempt = 0; attempt < 12; attempt++) {
    const angle = Math.random() * 2 * Math.PI;
    const distance = 48 + Math.random() * 100;
    const x = hen.x + Math.cos(angle) * distance;
    const y = hen.y + Math.sin(angle) * distance * .67;
    if (!henFloor(x, y) || dist({x, y}, yard) < 44) continue;
    hen.target = {x, y};
    hen.facing = Math.sign(x - hen.x);
    hen.speed = 48 + Math.random() * 32;
    hen.stride = 0;
    return;
  }
  hen.wait = .4;
}

function tickHen(dt) {
  hen.callIn -= dt;
  hen.bubble = Math.max(0, hen.bubble - dt);
  if (hen.target) {
    // Even with a clear destination a diagonal step can cut a table corner.
    const {x, y} = hen;
    const distance = dist(hen, hen.target);
    stepTo(hen, hen.target.x, hen.target.y, hen.speed, dt);
    hen.stride += Math.min(distance, hen.speed * dt);
    if (!henFloor(hen.x, hen.y)) {
      hen.x = x;
      hen.y = y;
    } else if (distance > hen.speed * dt) return;
    hen.target = null;
    hen.pecks = Math.random() < .65 ? 1 + Math.floor(Math.random() * 3) : 0;
    hen.wait = .6 + Math.random() * 1.4 + hen.pecks * peckTime;
  } else {
    hen.wait -= dt;
    if (hen.callIn <= 0) cluck();
    else if (hen.wait <= 0) chooseHenWalk();
  }
}

const henColors = {
  k: '#482826', w: '#fff9e3', c: '#f3d6a2', s: '#c88c58',
  r: '#ee4533', d: '#ad2531', y: '#ffba32', e: '#21191d'
};
const henBody = [
  ' kk            ', 'kwck  kkkkkk   ', 'kwwkkkwwwwwwkk ',
  ' kwwwwwwwwwwwck', 'kkcwwwwwwwwwwck', 'kwwkccwwwcwwwck',
  ' kcckcccswwwcck', '  kccssswwwccsk', '   ksccccccssk ', '    ksssssskk  ', '     kkkkkk    '
];
const henHead = [
  '  k k    ', ' krkrk   ', ' krrrdk  ', '  kkkk   ', ' kwwwwk  ',
  ' kwwwek  ', ' kwwwwkyk', ' kcwwkyyk', ' kcckrkk ', '  k krk  ', '     k   '
];

function drawHen(bird = hen) {
  const {x, y, facing, target, stride, wait, pecks, bubble} = bird;
  const phase = stride * Math.PI / 9;
  const step = target ? Math.sin(phase) : 0;
  const dip = !target && wait < pecks * peckTime ?
    Math.sin(Math.PI * (wait % peckTime) / peckTime) ** 2 : 0;
  oval(x, y + 1, 16, 4, '#351b1a70');
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(facing, 1);
  for (const leg of [-1, 1]) {
    const foot = Math.round(leg * (3 + 5 * step));
    const lift = target && leg * Math.cos(phase) > .2 ? 2 : 0;
    line(leg * 3, -8, foot, -lift, '#ed9427', 2);
    rect(foot - 1, -lift - 1, 4, 2, '#ffbf39');
  }
  const bob = Math.round(2 * Math.abs(step));
  sprite(henBody, henColors, -2, -4 - bob);
  g.translate(9 + Math.round(2 * step) + 7 * dip, -21 - bob + 13 * dip - (bubble > 1.1 ? 2 : 0));
  g.rotate(dip * .95);
  sprite(henHead, henColors, 0, 10);
  g.restore();
}

function drawCluck() {
  if (!hen.bubble) return;
  const words = henCalls[hen.voice], x = hen.x + hen.facing * 10, y = hen.y - 57;
  g.font = 'bold 14px monospace';
  const half = Math.ceil(g.measureText(words).width / 2) + 10;
  for (const inset of [0, 2]) {
    const color = inset ? '#fff6dc' : '#422321';
    rect(x - half + inset, y - 10 + inset, 2 * (half - inset), 20 - inset * 2, color);
    rect(x - half + 3 + inset, y - 13 + inset, 2 * (half - 3 - inset), 26 - inset * 2, color);
    poly(color, [[x - 7 + inset, y + 10], [x + 6 - inset, y + 10], [x, y + 21 - inset * 2]]);
  }
  label(words, x, y, 14, '#422321');
}
