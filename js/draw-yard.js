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
  drawCoffeeTable();
  drawTombstone();
}
let yardCache;

function drawTombstone() {
  g.save();
  g.translate(tombstone.x, tombstone.y);
  oval(4, 0, 55, 9, '#39472c77');
  // Stepped granite arch and a sunlit bevel.
  for (const [inset, color] of [[0,'#39413f'],[3,'#858b89'],[7,'#e9e3cc'],[10,'#c4c6b8']]) {
    for (const [half, top] of [[42,-65],[36,-74],[28,-82],[17,-88]]) {
      rect(-half + inset, top + inset, 2 * (half - inset), -top - inset - 8, color);
    }
  }
  rect(-47, -12, 94, 13, '#39413f');
  rect(-44, -10, 88, 7, '#848b83');
  rect(-44, -10, 88, 3, '#e2ddc4');
  // Scratch the letters by hand, mirroring both R's and the L.
  const letters = {
    R: 'M0 12L0 0Q13 0 7 5L1 6L8 12', I: 'M1 0H7M4 0V12M1 12H7',
    P: 'M0 12L0 0Q15 1 6 6L0 6', G: 'M8 2Q0 -4 0 6Q0 14 8 11V7H5',
    E: 'M8 0H0L1 12H8M1 6H6', A: 'M0 12L4 0L8 12M2 8H6',
    L: 'M0 0L1 12H8', D: 'M0 12V0Q8 1 8 6Q8 12 0 12'
  };
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#303938';
  g.lineWidth = 2.4;
  function carve(word, y, scale) {
    g.save();
    g.translate(0, y);
    g.scale(scale, scale);
    [...word].forEach((letter, i) => {
      g.save();
      g.translate((i - (word.length - 1) / 2) * 12, i % 2);
      g.rotate([-.09,.05,-.04,.12,-.08,.04][i]);
      if (letter === 'R' || letter === 'L') g.scale(-1, 1);
      g.translate(-4, 0);
      g.stroke(new Path2D(letters[letter]));
      g.restore();
    });
    g.restore();
  }
  carve('RIP', -63, 1.55);
  carve('GERALD', -34, 1);
  for (const x of [-46, 37, 46]) tuft(x, 2, 1);
  // The daisy left beside Gerald's boots.
  line(-8, -5, 16, 2, '#4d633b', 3);
  sprite(['  ww  ','w ww w','wwyyww','wwyyww','w ww w','  ww  '],
    {w:'#fff9e4',y:'#f5ad35'}, -10, 1);
  g.restore();
}

function drawCoffeeTable() {
  const {x, y, width, height} = coffeeTable;
  g.save();
  g.translate(x, y);
  oval(3, -1, 82, 7, '#48573366');
  for (const side of [-1, 1]) {
    const post = side * 62;
    rect(post - 4, -63, 9, 63, '#503b2a');
    rect(post - 2, -60, 4, 59, '#b9824f');
  }
  // Painted board and brass tacks, like the gate signs.
  rect(-width / 2, -height, width, 60, '#46362a');
  rect(-83, -111, 166, 54, '#344d40');
  rect(-83, -111, 166, 3, '#dfbd7d');
  rect(-83, -60, 166, 3, '#af814b');
  for (const dx of [-80, 77]) {
    rect(dx, -105, 3, 3, honey);
    rect(dx, -66, 3, 3, honey);
  }
  label('Enjoyed the game?', 0, -99, 15, ivory, 'center', 'Georgia');
  label('You can buy me a', 0, -83, 13, ivory, 'center', 'Georgia');
  label('coffee on Ko-fi ↗', 0, -68, 14, '#ffda85', 'center', 'Georgia');

  // Gingham cloth with a little wooden plaque hung over the front.
  rect(-74, -33, 148, 24, '#563927');
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 24; i++) {
      rect(-72 + i * 6, -32 + j * 6, 6, 6, ['#fff0cb', '#e79678', '#b14439'][(i % 2) + (j % 2)]);
    }
  }
  rect(-72, -26, 144, 12, '#7a251833');
  rect(-69, -23, 138, 21, '#523722');
  rect(-67, -21, 134, 17, '#f1cc85');
  label("Milk's on the house!", 0, -12, 12, '#55301f', 'center', 'Georgia');

  // Enamel mug and a banded milk churn.
  sprite(['.kkkkkkkkkk...', '.kcccccccck...', '.kwwwwwwwwkkk.', '.kwrrwrrwwkwk.',
          '.kwrrrrrwwkwk.', '.kwwrrrwwwkkk.', '.kwwwrwwssk...', '..kssssssk....', '...kkkkkk.....'],
    {k:'#492f24', c:'#784329', w:'#fff4d4', r:'#ce493d', s:'#ddc699'}, -34, -29);
  sprite(['....kkkkk....', '...kssshhk...', '....kwhhk....', '..kkkssskkk..', '.kswhhhhhhsk.',
          '.kkkkkkkkkkk.', '.kswwssssshk.', '.kswwssssshk.', '.kswwssssshk.', '.kshhhhhhhhk.', '.kkkkkkkkkkk.'],
    {k:'#3f4d47', w:'#f3f2d3', s:'#bccfc2', h:'#849f98'}, 34, -29);
  g.restore();
}

function drawCoffeeSteam() {
  const {x, y} = coffeeTable;
  const t = reduceMotion.matches ? 0 : yardTime;
  for (let i = 0; i < 2; i++) {
    const rise = (t * 9 + i * 7) % 14;
    rect(x - 38 + i * 6 + Math.sin(rise * .55) * 2, y - 49 - rise, 2, 4, '#fff8dbcc');
  }
}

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
function drawRoadSigns() {
  for (const east of [false, true]) {
    g.save();
    if (east) {
      g.translate(W, 0);
      g.scale(-1, 1);
    }
    const end = east ? 97 : 73, post = (end + 13) / 2;
    rect(post, 271, 6, 18, '#624b33');
    rect(post + 1, 272, 2, 16, '#ad8457');
    poly('#51402e', [[15,263],[27,251],[end,251],[end,275],[27,275]]);
    poly('#81603f', [[19,263],[28,254],[end-3,254],[end-3,272],[28,272]]);
    rect(29, 254, end - 32, 2, '#c99c62');
    rect(29, 270, end - 32, 2, '#695037');
    g.restore();
  }
  // A fixed pixel alphabet keeps the lettering sharp at the sign's small size.
  sprite(['### # # ### ###', '#   # #  #   # ', '##   #   #   # ',
          '#   # #  #   # ', '### # # ###  # '], {'#':'#fff0c6'}, 48, 268, 2);
  sprite(['### ##  ### ##  ### ### ###', '#   # # #   # #  #   #  #  ',
          '#   ##  ##  # #  #   #  ###', '#   # # #   # #  #   #    #',
          '### # # ### ##  ###  #  ###'], {'#':'#fff0c6'}, W - 60, 268, 2);
}
function drawYard() {
  if (!yardCache) yardCache = cacheDrawing(W, H, yardGround);
  g.drawImage(yardCache, 0, 0);
  gates.forEach((_, i) => gateDraw(i));
  drawCoffeeSteam();
  cow(yard, yardFacing, 1.5, false, Math.floor(yardWalkDistance / 15) % 4);
  fence(-2, H - 7, W + 4);
  const gate = closest(yard, gates, 47);
  const coffee = nearCoffeeTable();
  const memorial = nearTombstone();
  if (!gate && !coffee && !memorial) label('DAISY', yard.x, yard.y + 20, 10, '#3c492f');
  if (memorial && !touchUI) plaque('E · Daisy’s story', tombstone.x, tombstone.y - tombstone.height - 14);
  if (coffee && !touchUI) plaque('E · Open Ko-fi ↗', coffeeTable.x, Math.min(yard.y - 52, coffeeTable.y - coffeeTable.height - 16));
  if (gate && !touchUI) plaque('E · ' + gate.name, yard.x, yard.y + 24);
  drawRoadSigns();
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
function drawBlueprints({x, y, name}) {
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
}
function drawBattleBoard({x, y, name, height}) {
  g.save();
  g.translate(x, y - height);
  oval(2, height, 87, 8, '#321f16aa');
  for (const dx of [-73, 61]) {
    rect(dx, 90, 12, 32, '#432619');
    rect(dx + 2, 94, 6, 26, '#96502c');
    rect(dx + 2, 101, 2, 18, '#d38f4d');
  }
  rect(-92, 0, 184, 100, '#392117');
  rect(-89, 3, 178, 94, '#aa6235');
  rect(-89, 3, 178, 3, '#eeb86b');
  rect(-83, 9, 166, 82, '#13211f');
  rect(-81, 11, 162, 79, '#203f38');
  for (const dx of [-87, 84]) {
    rect(dx, 8, 3, 3, honey);
    rect(dx, 84, 3, 3, honey);
  }
  // Chalk tray with two sticks and a felt eraser.
  rect(-92, 91, 184, 4, '#e4a05b');
  rect(37, 84, 27, 7, '#372424');
  rect(37, 84, 27, 3, '#c5804e');
  rect(-60, 87, 15, 4, ivory);
  rect(-42, 87, 9, 4, '#ffd26e');

  const chalk = '#f3f4dc', gold = '#ffdb7a';
  label(name, 0, 26, 21, chalk, 'center', 'Georgia');
  g.lineCap = 'round';
  line(-59, 39, 57, 38, chalk, 1);
  // Two formations and three routes to break through the defense.
  for (const dx of [-54, -25, 2, 26, 55]) ring(dx, 77, 4, chalk, 2);
  for (const [u, v] of [[-39, 55], [-10, 60], [15, 49], [32, 50], [62, 58]]) {
    line(u - 3, v - 3, u + 3, v + 3, gold);
    line(u - 3, v + 3, u + 3, v - 3, gold);
  }
  line(-54, 68, -54, 57, chalk);
  line(-54, 57, -65, 48, chalk);
  line(-65, 48, -64, 55, chalk);
  line(-65, 48, -58, 47, chalk);
  line(-25, 68, -25, 48, chalk);
  line(-25, 48, -30, 54, chalk);
  line(-25, 48, -20, 54, chalk);
  g.setLineDash([4, 4]);
  g.strokeStyle = chalk;
  g.beginPath();
  g.moveTo(2, 68);
  g.bezierCurveTo(2, 45, 46, 80, 49, 46);
  g.stroke();
  g.setLineDash([]);
  line(49, 46, 43, 51, chalk);
  line(49, 46, 52, 53, chalk);
  g.restore();
}
function drawBarnStation(stop) {
  if (stop === bram) drawBram(stop);
  else if (stop === ledger) drawLedger(stop);
  else if (stop === battleBoard) drawBattleBoard(stop);
  else if (stop === gramophone) drawGramophone(stop);
  else if (stop === blueprints) drawBlueprints(stop);
  else if (stop === barnDoor) plaque('↑ Yard', stop.x, stop.y - 42);
}
function drawSpotlight(stop) {
  const {x, y, width, height} = stop;
  const radius = width / 2 + 36, top = -height - 115;
  g.save();
  g.translate(x, y);
  const beam = g.createLinearGradient(0, top, 0, 0);
  beam.addColorStop(0, '#ffedaa00');
  beam.addColorStop(.5, '#ffe99a55');
  beam.addColorStop(1, '#ffe89422');
  poly(beam, [[-22, top], [22, top], [radius, 0], [-radius, 0]]);
  g.scale(radius, 38);
  const pool = g.createRadialGradient(0, 0, 0, 0, 0, 1.1);
  pool.addColorStop(0, '#fff6bbbc');
  pool.addColorStop(.76, '#ffe4837a');
  pool.addColorStop(1, '#ffd27000');
  oval(0, 0, 1.1, 1.1, pool);
  g.restore();
}
function drawHomeBase() {
  const barnArt = $('home-barn'), stop = barnStop();
  g.drawImage(barnArt, 0, 0, W, H);
  drawBarnFence(barnArt);
  rect(0, 0, W, H, '#100e2458');
  for (const station of activeBarnStations()) if (station !== stop) drawBarnStation(station);
  if (stop) {
    rect(0, 0, W, H, '#100e2450');
    drawSpotlight(stop);
    drawBarnStation(stop);
  }
  if (profile.motherboard) drawTrophy(398,177);
  if (hen.y <= yard.y) drawHen();
  cow(yard, yardFacing, 1.5, false, Math.floor(yardWalkDistance / 15) % 4);
  if (hen.y > yard.y) drawHen();
  if (speech) drawBramSpeech(); else drawCluck();
  if (stop && !touchUI) {
    const action = stop === bram && speech && !speech.idle ? 'Continue' : stop === barnDoor ? 'Return to yard' : stop === gramophone ? 'Music Player' :
      stop === blueprints ? 'Blueprints · ' + profile.parts + ' Parts' : stop.name;
    plaque('E · ' + action, yard.x, Math.max(stop.y, yard.y) + 22);
  }
}
function drawTrophy(x,y) {
  g.save();
  g.translate(x,y);
  rect(-28,0,56,6,'#572d20');
  rect(-26,0,52,2,'#cb9155');
  rect(-15,-10,30,10,'#3f2523');
  rect(-11,-8,22,6,'#ffd067');
  rect(-4,-22,8,12,'#e09136');
  for (const s of [-1,1]) ring(s*13,-31,8,'#fcb346',4);
  poly('#d88431',[[-15,-40],[15,-40],[10,-24],[3,-18],[-3,-18],[-10,-24]]);
  rect(-16,-42,32,5,'#ffdc62');
  rect(-10,-37,5,11,'#fff2ae');
  label('★',1,-30,12,'#fff6c8');
  g.restore();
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

// Bram's gold ear tag and rust scarf are visible at both scales.
const bramFace = [
  '         kkkk  kkkk         ',
  '      kkkhhhskkhhsskk       ',
  '     khhsssssbbssbbbsk      ',
  '   kkhsssssbbbbbbbbsbbkk    ',
  '  khhssbbbbbkkkbbbbbbbbbk   ',
  '  khssbbbkkkssskkbbkkbbbk   ',
  ' kkssbbbkhssbbbbbkksbkbbkk  ',
  'kbbkkbbkhsbbbkbbbbbkkbbkbkk ',
  'ksssbkkssbbkkkbbkkbbbbksssbk',
  ' kmbsskkbbktttkktkkbbkssmmk ',
  '  kmmmkbkktttttttttkkbmmmk  ',
  '   kkkkktkkkktttkkkktkkkk   ',
  '    kykktwwyktdtwwyktk      ',
  '    kykktkykttdtkkkttk      ',
  '     k ktttttddtttttdk      ',
  '       kdtddmmmmdtdddk      ',
  '        kddmlllmmdddk       ',
  '         kmmkmmkmmkk        ',
  '         kdmmmmmmmdk        ',
  '       krrkddkkdddkrk       ',
  '      kroorrkkkkkrork       ',
  '     krrrrooooorrrrdkk      ',
  '    khsbkrrrrrrroddbbbk     ',
  '   khssbbkkkyykkorbbbbbk    ',
  '   kssbbbbkywwykrrkbbbbk    ',
  '   kbbbbbbkyyyykrrkbbbbk    ',
  '    kbbbbbbkkkkbrrkbbbk     ',
  '     kkkbbbbbbbbkbkkkk      '
];
const wool = {k:'#140f20', b:'#262439', s:'#403b54', h:'#666179', t:'#614653', d:'#402c3c',
  m:'#ab7066', l:'#da9682', w:'#fff5ce', y:'#ffc458', r:'#a33128', o:'#ec6b33'};

function drawCreditCast() {
  const cast = $('credits-cast');
  const showBram = bramAvailable();
  cast.nextElementSibling.lastElementChild.textContent = showBram ? 'Bram' : '???';
  const portraits = cacheDrawing(540, 104, () => {
    cow({x: 96, y: 89}, 1, 3);
    g.save();
    g.translate(270, 93);
    g.scale(2, 2);
    drawHen({...hen, x: 0, y: 0, facing: 1, target: null, pecks: 0, bubble: 0});
    g.restore();
    if (showBram) sprite(bramFace, wool, 450, 95, 3, true);
    else label('?', 450, 55, 66, honey, 'center', 'Georgia');
  });
  portraits.setAttribute('aria-hidden', 'true');
  cast.replaceChildren(portraits);
}
function lantern(x,y) {
  const light = g.createRadialGradient(x,y,2,x,y,42);
  light.addColorStop(0,'#ffbc4177');
  light.addColorStop(1,'#f8962c00');
  oval(x,y,42,42,light);
  ring(x,y-13,5,'#372434',3);
  rect(x-8,y-11,16,23,'#382234');
  rect(x-6,y-7,12,15,'#f7942d');
  rect(x-3,y-6,6,13,'#fff1a0');
  rect(x-9,y+9,18,2,honey);
}
function drawPortrait() {
  const prev = g;
  g = $('portrait').getContext('2d');
  rect(0,0,280,112,'#392130');
  for (let x = 0; x < 280; x += 23) {
    rect(x,0,20,112,'#543036');
    rect(x,0,2,112,'#633438');
    rect(x+12,19+x%34,1,31,'#442639');
  }
  for (let i = 0; i < 4; i++) oval(140,73,108-i*15,92-i*13,'#ff934724');
  line(42,0,42,37,'#241c26',4);
  lantern(42,51);
  sprite(bramFace,wool,140,120,4);
  for (const [x,y] of [[227,65],[207,32],[253,77],[234,17]]) {
    rect(x-3,y,7,1,honey);
    rect(x,y-3,1,7,honey);
  }
  g = prev;
}
function drawBram({x,y}) {
  oval(x,y,82,9,'#31183199');
  const watch = barnStop() === bram || speech && !speech.idle;
  const right = watch ? yard.x >= x : yardTime % 11 < 2;
  for (const dx of [-16,9]) rect(x+dx,y-16,8,16,'#241b29');
  sprite(bramFace,wool,x,y-7,2,!right);
  if (!speech) {
    rect(x-84,y-106,168,38,'#351826');
    rect(x-81,y-103,162,32,'#633828');
    label('NO REFUNDS. NO QUESTIONS.',x,y-94,10,'#f9d28d');
    label('NO SHEARING.',x,y-80,11,'#ffd59b');
  }
  line(x-56,y-68,x-56,y-44,'#40202c',3);
  lantern(x-56,y-30);
  for (const dx of [33,47,61]) {
    rect(x+dx,y-37,8,22,'#2b2733');
    for (let i=0; i<3; i++) rect(x+dx-2,y-36+i*5,12,3,i===1 ? '#96d0c9' : '#c48549');
  }
  rect(x+25,y-24,52,25,'#412228');
  for (let i=0; i<3; i++) rect(x+27,y-22+i*7,48,6,'#ac6537');
  line(x+28,y-2,x+74,y-21,'#df9652',4);
  plaque('Bram',x,y-3,honey);
}
function drawLedger({x,y}) {
  oval(x,y,62,7,'#30182699');
  for (const dx of [-48,40]) rect(x+dx,y-25,9,27,'#442327');
  rect(x-56,y-39,112,26,'#472028');
  rect(x-53,y-35,106,19,'#97542f');
  rect(x-58,y-42,116,6,'#edac5b');
  ring(x-40,y-47,8,'#7fd4bd',3);
  line(x-41,y-40,x-23,y-45,'#365547',2);
  for (const side of [-1,1]) {
    g.save();
    g.translate(x,y-40);
    g.scale(side,1);
    for (let j=Math.min(4,profile.lore.length); j>=0; j--)
      poly(j ? '#b78a54' : '#ffebb1',[[0,0],[26+j,-3+j],[24,-22],[0,-18]]);
    for (let i=0; i<Math.min(4,profile.lore.length); i++) line(5,-5-i*3,20,-7-i*3,'#8e6849',1);
    g.restore();
  }
  line(x+34,y-42,x+47,y-62,'#ffbf36',4);
  rect(x+45,y-64,5,4,'#f38474');
  label('Lore',x,y-25,16,ivory,'center','Georgia');
  if (profile.unread.length || profile.bossUnread) {
    oval(x+56,y-57,10,10,'#ffcb53');
    label('!',x+56,y-56,15,'#492328');
  }
}
function drawBramSpeech() {
  const lines = [''];
  for (const word of speech.text.split(' ')) {
    if (lines.at(-1).length + word.length > 35) lines.push('');
    lines[lines.length-1] += word + ' ';
  }
  const bottom = 106, top = bottom - 22 - 18*lines.length;
  poly('#fff1cf',[[245,bottom-5],[267,bottom-5],[252,bottom+11]]);
  rect(109,top-3,336,bottom-top+6,'#281929');
  rect(112,top,330,bottom-top,'#fff1cf');
  let letters = speech.idle ? Infinity : Math.floor(speech.elapsed * speech.text.length);
  lines.forEach((s,i) => {
    label(s.slice(0,Math.max(0,letters)),126,top+17+18*i,14,'#341929','left');
    letters -= s.length;
  });
  if (!speech.idle && speech.elapsed >= 1.32 && Math.floor((speech.elapsed-1.32)*3)%2 === 0) label('▼',428,bottom-11,14,'#a33b22');
}
