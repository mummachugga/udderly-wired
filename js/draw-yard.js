'use strict';

function yardGround() {
  const rand = seeded(1599);
  rect(0, 0, W, H, '#91a75e');
  // Layer the distant farm above the northern fence.
  rect(0, 0, W, 80, '#adc4ab');
  rect(0, 0, W, 20, '#a2bdb0');
  rect(0, 43, W, 37, '#c7cdb0');
  oval(800, 25, 17, 17, '#efe1a9');
  for (const [x, y, w] of [[110, 14, 45], [329, 27, 69], [604, 11, 37], [853, 19, 55]]) {
    rect(x, y, w, 3, '#d5d9c1');
    rect(x + 9, y - 3, w * .55, 3, '#d5d9c1');
  }
  for (let k = 0; k < 3; k++) {
    const top = Array.from({
      length: 26
    }, (_, j) => [j * 42 - 15, 35 + k * 14 + Math.sin(j * .72 + k * 2) * 10 + rand() * 9]);
    poly(['#93aa91', '#809779', '#748a62'][k], [[-20, 100], ...top, [1020, 100]]);
  }
  for (let i = 0; i < 80; i++) conifer(rand() * W, 63 + rand() * 11, .28 + rand() * .35, '#657f64');
  for (let j = 0; j < 5; j++) {
    const x = j * 240 - 150;
    poly(j % 2 ? '#b3ac6d' : '#9ba870', [[x, 74], [x + 165, 65], [x + 262, 82], [x + 96, 95]]);
  }
  barn(83, 83, .7);
  silo(131, 83, .83);
  windmill(847, 87, .95);
  barn(905, 88, .48);
  for (let i = 0; i < 27; i++) tree(i * 39 - 10, 104 + rand() * 12, .35 + rand() * .26, i % 2);
  poly('#83964f', [[0, 98], [W, 102], [W, 123], [0, 141]]);
  for (let i = 0; i < 70; i++) {
    const x = rand() * W,
      y = 115 + rand() * 345;
    oval(x, y, 12 + rand() * 29, 3 + rand() * 5, rand() < .55 ? '#899e54' : '#9aae64');
  }
  const paths = [{
    p: [[-30, 251], [98, 239], [220, 242], [300, 250], [491, 250], [646, 247], [735, 237], [872, 254], [1010, 255]],
    w: 55
  }, ...gates.map(o => ({
    p: [[o.x, 146], [o.x - 3, 196], [o.x + 5, 241]],
    w: 62
  })), {
    p: [[491, 235], [487, 281], [454, 318], [425, 345], [398, 381], [377, 417], [365, 465]],
    w: 72
  }];
  for (const {
    p,
    w
  } of paths) farmRoad(p, w + 8, '#899955');
  for (const {
    p,
    w
  } of paths) farmRoad(p, w + 3, '#b4a46c');
  for (const {
    p,
    w
  } of paths) farmRoad(p, w, '#c7b781');
  for (let i = 0; i < 4800; i++) {
    const x = rand() * W,
      y = 104 + rand() * 346;
    const pixel = g.getImageData(Math.min(W - 1, Math.floor(x)), Math.min(H - 1, Math.floor(y)), 1, 1).data;
    if (pixel[0] > 175 && pixel[2] < 150) {
      rect(x, y, 2 + Math.floor(rand() * 3) * 2, 2, rand() < .5 ? '#b7a674' : '#d4c492');
    } else if (pixel[1] > pixel[0] && pixel[0] > 112) {
      if (i % 11 === 0) tuft(x, y, rand());else rect(x, y, 2 + Math.floor(rand() * 3) * 2, 2, rand() < .5 ? '#879f55' : '#a0b36a');
    }
  }
  fence(14, 147, 192);
  fence(338, 147, 91);
  fence(560, 147, 90);
  fence(780, 147, 192);
  for (let i = 0; i < 13; i++) {
    const x = i * 72 + 12;
    if (gates.every(o => Math.abs(o.x - x) > 78)) flowers(x, 152, rand());
  }
  for (let i = 0; i < 43; i++) {
    const x = rand() * W,
      y = 275 + rand() * 166;
    if (Math.abs(x - (490 - (y - 270) * .74)) > 65) flowers(x, y, rand());
  }
  // Drainage pond, crop rows and the bale stack flank the yard.
  for (let k = 0; k < 5; k++) {
    const y = 325 + 15 * k;
    farmRoad([[701, y], [757, y - 12], [812, y - 13]], 7, '#807549');
    for (let i = 0; i < 14; i++) {
      const x = 702 + i * 8;
      tuft(x, y - 1 - Math.min(i * 1.2, 13), 1, ['#586b39', '#789444', '#c1c373']);
    }
  }
  const water = [[865, 190], [883, 177], [935, 175], [959, 185], [968, 201], [949, 211], [892, 212], [870, 204]];
  poly('#748c58', water);
  g.save();
  g.translate(5, 6);
  g.translate(912, 191);
  g.scale(.85, .70);
  g.translate(-912, -191);
  poly('#6e9c94', water);
  rect(904, 185, 29, 2, '#b6c8ae');
  rect(884, 199, 20, 2, '#a6beaa');
  g.restore();
  for (let i = 0; i < 7; i++) bale(83 + i % 3 * 30, 318 + Math.floor(i / 3) * 15, 1);
  bale(115, 324, 1);
  bale(105, 309, .96);
  for (const [x, y, s] of [[1, 161, 1.2], [37, 156, .79], [970, 160, 1.12], [998, 193, 1.25], [12, 337, .98], [14, 409, 1.3], [49, 429, 1.04], [955, 340, 1.14], [984, 359, 1.24], [918, 411, .84], [982, 440, 1.3], [19, 470, 1.4], [75, 471, 1.01], [870, 475, 1.04]]) tree(x, y, s, 1);
  // Telegraph wires dip between weathered timber poles.
  for (const [x, y] of [[163, 185], [825, 178]]) {
    rect(x + 4, y - 4, 14, 4, '#657343');
    rect(x - 2, y - 64, 6, 65, '#715c3d');
    rect(x - 2, y - 62, 2, 60, '#b39a67');
    rect(x - 11, y - 60, 25, 4, '#796245');
    for (const dx of [-8, 10]) {
      rect(x + dx, y - 65, 4, 7, '#607a6e');
      rect(x + dx, y - 65, 4, 2, '#c2c7a9');
    }
  }
  for (let k = 0; k < 2; k++) {
    g.strokeStyle = '#525c45';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-5, 92 + k * 4);
    g.quadraticCurveTo(83, 129 + k * 4, 157 + k * 15, 121);
    g.moveTo(835 + k * 5, 114);
    g.quadraticCurveTo(908, 123 + k * 4, 1000, 89 + k * 4);
    g.stroke();
  }
}
let yardCache;

function gateIcon(i, x, y) {
  const c = ['#e6a368', '#b1cac0', '#e6c979'][i];
  if (i === 0) {
    poly('#d3825e', [[x - 13, y - 1], [x - 8, y - 10], [x, y - 15], [x + 9, y - 10], [x + 14, y - 1]]);
    rect(x - 10, y - 2, 21, 14, c);
    rect(x - 5, y + 2, 10, 10, '#654f38');
    line(x - 4, y + 3, x + 4, y + 11, '#e7ce96', 2);
    line(x + 4, y + 3, x - 4, y + 11, '#e7ce96', 2);
    rect(x - 2, y - 7, 4, 4, '#865e43');
  } else if (i === 1) {
    rect(x - 11, y - 12, 22, 25, c);
    rect(x - 6, y - 12, 12, 8, '#526a66');
    rect(x + 1, y - 11, 3, 5, '#dbe0bd');
    rect(x - 7, y + 2, 14, 9, '#e4dcaf');
    rect(x - 4, y + 5, 8, 2, '#899883');
  } else {
    for (let j = 0; j < 8; j++) {
      g.save();
      g.translate(x, y);
      g.rotate(j * Math.PI / 4);
      rect(-3, -13, 6, 7, c);
      g.restore();
    }
    oval(x, y, 10, 10, c);
    oval(x, y, 4, 4, '#544e39');
  }
}
function gateDraw(i) {
  const o = gates[i],
    x = o.x,
    y = o.y,
    open = gateOpen[i];
  oval(x + 7, y + 6, 61, 7, '#5b654538');
  for (const dx of [-51, 45]) {
    rect(x + dx, y - 75, 9, 79, '#5c4b35');
    rect(x + dx + 2, y - 70, 4, 72, '#a78151');
    rect(x + dx + 1, y - 72, 8, 5, '#c29d66');
  }
  const half = 40 * (1 - open * .85);
  for (const side of [-1, 1]) {
    const end = x + side * 44,
      tip = end - side * half;
    line(end, y - 22, tip, y - 22 + open * 12, '#675738', 5);
    line(end, y - 9, tip, y - 9 + open * 12, '#a57b4c', 5);
    line(end, y - 8, tip, y - 22 + open * 12, '#d0a66d', 4);
    rect(end - 2, y - 25, 5, 25, '#b88f59');
  }
  const tint = ['#805137', '#435749', '#6b603c'][i];
  rect(x - 62, y - 87, 129, 49, '#46523555');
  rect(x - 65, y - 91, 130, 50, '#463e30');
  rect(x - 62, y - 88, 124, 43, tint);
  rect(x - 62, y - 88, 124, 3, '#dfbd7d');
  rect(x - 62, y - 46, 124, 3, '#af8c58');
  for (const dx of [-57, 55]) {
    rect(x + dx, y - 83, 3, 3, '#ddc494');
    rect(x + dx, y - 51, 3, 3, '#d9bd8c');
  }
  gateIcon(i, x - 40, y - 66);
  label(o.name, x + 12, y - 66, 15, '#fff0ce', 'center', 'Georgia');
  rect(x - 4, y - 38, 8, 4, '#e6bf60');
}
function drawExitSign() {
  rect(43, 271, 6, 18, '#624b33');
  rect(44, 272, 2, 16, '#ad8457');
  poly('#51402e', [[15,263],[27,251],[73,251],[73,275],[27,275]]);
  poly('#81603f', [[19,263],[28,254],[70,254],[70,272],[28,272]]);
  rect(29, 254, 41, 2, '#c99c62');
  rect(29, 270, 41, 2, '#695037');
  // A fixed pixel alphabet keeps the lettering sharp at the sign's small size.
  sprite(['### # # ### ###', '#   # #  #   # ', '##   #   #   # ',
          '#   # #  #   # ', '### # # ###  # '], {'#':'#fff0c6'}, 48, 268, 2);
}
function drawYard() {
  if (!yardCache) yardCache = cacheDrawing(W, H, yardGround);
  g.drawImage(yardCache, 0, 0);
  gates.forEach((_, i) => gateDraw(i));
  cow(yard, yardFacing, 1.5, false, Math.floor(yardWalkDistance / 15) % 4);
  fence(-2, H - 7, W + 4);
  if (!closest(yard, gates, 47)) {
    label('DAISY', yard.x, yard.y + 20, 10, '#3c492f');
  }
  const gate = closest(yard, gates, 47);
  if (gate && !touchUI) plaque('E · ' + gate.name, yard.x, yard.y + 24);
  drawExitSign();
  if (fade) rect(0, 0, W, H, 'rgba(18,25,22,' + Math.min(1, fade / .65) + ')');
}
function drawGramophone({x, y, name}) {
  oval(x, y, 79, 7, '#321f16aa');
  for (const dx of [-63, 51]) rect(x + dx, y - 14, 12, 16, '#482919');
  rect(x - 72, y - 37, 144, 33, '#382015');
  rect(x - 69, y - 34, 138, 27, '#97502c');
  rect(x - 64, y - 33, 128, 25, '#572e20');
  label(name, x, y - 20, 18, ivory, 'center', 'Georgia');
  rect(x - 76, y - 43, 152, 8, '#502919');
  rect(x - 74, y - 42, 148, 4, '#d28b49');
  // Vinyl, spindle and a brass horn with a flared bell.
  oval(x + 15, y - 44, 34, 5, '#201d22');
  oval(x + 15, y - 45, 10, 2, '#dd7353');
  rect(x + 14, y - 49, 2, 5, ivory);
  g.save();
  g.translate(x, y);
  poly('#492619', [[-41,-84],[-9,-70],[6,-68],[6,-48],[-6,-48],[-6,-57],[-19,-57],[-35,-49]]);
  poly('#e59a34', [[-40,-82],[-10,-68],[4,-66],[4,-49],[-4,-49],[-4,-59],[-20,-59],[-34,-51]]);
  line(-27, -72, 1, -65, '#ffdf79', 3);
  line(1, -65, 1, -51, '#ffcc5c', 3);
  g.translate(-36, -67);
  g.rotate(-.57);
  oval(0, 0, 17, 23, '#492619');
  oval(0, 0, 15, 21, '#ffe183');
  oval(0, 0, 12, 18, '#bc6522');
  oval(3, 3, 9, 13, '#88401d');
  oval(6, 5, 5, 8, '#46241b');
  g.restore();
  sprite(['  ####','  #  #','  #  #','  # ##','### ##','###   '], {'#': ivory}, x + 37, y - 59, 3);
}
function drawStation(station) {
  const {x, y, diff, name} = station;
  if (station === gramophone) return drawGramophone(station);
  if (station === upgradeTable) {
    oval(x, y, 83, 8, '#321f16aa');
    for (const dx of [-70, 58]) rect(x + dx, y - 30, 12, 33, '#55331f');
    rect(x - 80, y - 51, 160, 38, '#3c2a1b');
    rect(x - 77, y - 48, 154, 32, '#a06433');
    rect(x - 74, y - 45, 148, 26, '#263e3d');
    label(name, x, y - 32, 18, '#ffe7a7', 'center', 'Georgia');
    rect(x - 82, y - 56, 164, 6, '#db9952');
    for (const dx of [-55, -30, 51]) {
      rect(x + dx - 5, y - 69, 10, 13, '#43544c');
      for (let i = 0; i < 3; i++) rect(x + dx - 7, y - 67 + i * 4, 14, 2, honey);
    }
    rect(x - 8, y - 64, 38, 8, '#7ba4a5');
    rect(x - 4, y - 62, 21, 2, ivory);
    return;
  }
  const resume = station === resumeSign;
  const open = resume || unlocked(diff), cleared = victories.has(diff);
  const top = y - 84, left = x - 86;
  const trim = open ? '#edc87a' : '#ae9170';
  oval(x + 5, y + 3, 84, 7, '#331e1377');
  for (const dx of [-61, 54]) {
    rect(x + dx, top + 47, 10, 36, '#53331e');
    rect(x + dx + 2, top + 50, 3, 31, '#ae7840');
  }
  rect(left, top, 172, 65, '#3e2719');
  rect(left + 2, top + 2, 168, 60, trim);
  rect(left + 5, top + 5, 162, 54, resume ? '#394b55' : open ? '#344c3c' : '#493d35');
  for (const dx of [-76, 74]) rect(x + dx, top + 10, 3, 3, trim);
  label(name, x, top + 24, 24, '#fff0d1', 'center', 'Georgia');
  if (!open) {
    // Brass padlock beside the prerequisite.
    g.strokeStyle = trim;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x - 47, top + 44, 3, Math.PI, 0);
    g.stroke();
    rect(x - 52, top + 44, 10, 7, trim);
    label('Beat ' + levels[diff - 1], x + 9, top + 47, 12, '#f1d8b6');
  } else if (resume) {
    label(levels[saved.diff] + ' checkpoint', x, top + 47, 12, '#e7e4cb');
  } else {
    label(cleared ? '✓ Cleared' : (diff + 2) + ' lanes', x, top + 47, 12, '#d6e9bf');
  }
}
function drawHomeBase() {
  const barnArt = $('home-barn');
  g.drawImage(barnArt, 0, 0, W, H);
  plaque('↑ Yard', barnDoor.x, barnDoor.y - 42);
  const drawDaisy = () => cow(yard, yardFacing, 1.5, false, Math.floor(yardWalkDistance / 15) % 4);
  if (yard.y < barnStations[0].y) drawDaisy();
  barnStations.forEach(drawStation);
  if (yard.y >= barnStations[0].y) drawDaisy();
  drawBarnFence(barnArt);
  const stop = barnStop();
  if (stop && !touchUI) {
    let prompt;
    if (stop === barnDoor) prompt = 'E · Return to yard';
    else if (stop === resumeSign) prompt = 'E · Resume checkpoint';
    else if (stop === upgradeTable) prompt = 'E · Upgrade Table · ' + profile.parts + ' Parts';
    else if (stop === gramophone) prompt = 'E · Music Player';
    else prompt = unlocked(stop.diff) ? 'E · Play ' + stop.name : 'Locked · Beat ' + levels[stop.diff - 1];
    plaque(prompt, yard.x, yard.y + 22);
  }
}
function drawBarnFence(art) {
  // Extend the painted front rail between the two existing end posts.
  // Source rectangles use the same 990 × 450 coordinates as the map.
  const sx = art.naturalWidth / W, sy = art.naturalHeight / H;
  function timber(x, y, w, h, destX, destWidth = w) {
    g.drawImage(art, x * sx, y * sy, w * sx, h * sy, destX, y, destWidth, h);
  }
  for (const left of [306, 433, 560]) timber(705, 383, 109, 47, left, 127);
  for (const center of [433, 560]) timber(685, 374, 20, 57, center - 10);
}
