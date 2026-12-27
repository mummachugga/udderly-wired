'use strict';

// All scenery is drawn on a two-pixel grid and cached independently of moving actors.
const ink = '#293628',
  wood = '#715334',
  honey = '#e6bc70',
  ivory = '#fff0c8';
function rect(x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}
function poly(c, pts) {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath();
  g.fill();
}
function line(x, y, u, v, c, w = 2) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.stroke();
}
function oval(x, y, rx, ry, c) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}
function ring(x, y, r, c, w = 1) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}
function label(s, x, y, size = 12, c = ivory, align = 'center', font = 'monospace') {
  g.font = 'bold ' + size + 'px ' + font;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText(s, Math.round(x), Math.round(y));
}
function plaque(s, x, y, fg = ivory, width = W) {
  g.font = 'bold 12px monospace';
  const w = g.measureText(s).width + 18;
  x = clamp(x, w / 2 + 4, width - w / 2 - 4);
  rect(x - w / 2, y - 11, w, 22, '#243228');
  rect(x - w / 2 + 2, y + 9, w - 4, 2, '#718060');
  label(s, x, y, 12, fg);
}
function sprite(rows, colors, x, y, scale = 2, flip = false) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(flip ? -scale : scale, scale);
  const ox = -Math.floor(rows[0].length / 2),
    oy = -rows.length;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = colors[row[i]];
      if (color) rect(ox + i, oy + j, 1, 1, color);
    }
  });
  g.restore();
}
const heartPixels = [
  ' oo   oo ', 'ohhrohrro', 'ohrrrrrro', 'orrrrrrro',
  ' odrrrdo ', '  odrdo  ', '   odo   ', '    o    '
];
function drawHearts(hits, x, y) {
  const maxHearts = stat(field,'cardio');
  label('DAISY', x + 26, y, 12);
  for (let i = 0; i < maxHearts; i++) {
    const colors = i < hits ? {o: '#ffb6a3', h: '#fff2ca', r: '#f44956', d: '#ba2842'} : {o: '#a38b81'};
    sprite(heartPixels, colors, x + 62 + i * (maxHearts > 4 ? 17 : 25), y + 8, maxHearts > 4 ? 1.7 : 2.4);
  }
}
// DaisyMk1's idle pose and four-frame walk share the same foot anchor.
function cow(p, face = 1, scale = 1, blink = false, frame = 0) {
  if (blink) return;
  const sheet = $('daisy-frames');
  oval(p.x, p.y + 3, 19 * scale, 4 * scale, '#2a342a55');
  g.save();
  g.translate(Math.round(p.x), Math.round(p.y + 5));
  if (face < 0) g.scale(-1, 1);
  g.drawImage(sheet, frame * 56, 0, 56, 32, -32 * scale, -32 * scale, 56 * scale, 32 * scale);
  g.restore();
}
const sheepPixels = ['      kk       ', '     khhk   kk ', '   kwwwwwkkkhk ', '  kwWWWWwwkkk  ', ' kWWwwWWwwkbbk ', ' kwwWWWWwwkbRbk', '  kwwwwwkkkbbk ', '   kkbkk kkk   ', '    kbk  kbk   '];
// Bram alone has black wool. The Saboteur crouches under a little eye mask.
const spyPixels = [
  '    kkk  kk      ',
  '  kkWWWkkWWkk kk ',
  ' kWWWWWWWWWWWkhk ',
  'kwWWWwWWWWWWWwwk ',
  'kwWWWWWWwwWkbbbkk',
  ' kwwWWWWWWwkbbrbk',
  '  kwwwwwkkkwbbbkk',
  '   kkkkk   kkkk  '
];
const lightningPixels = ['   yy', '  yy ', ' yy  ', 'yyyyy', '  yy ', ' yy  ', 'yy   '];
function sheep(e, time, flip = true) {
  const size = e.kind === 'boss' ? 3.4 : e.kind === 'flockling' ? 1.35 : ['ram','breaker','armored'].includes(e.kind) ? 2.45 : 1.8;
  oval(e.x, e.y + 3, 8 * size, 2.6 * size, '#27332955');
  if (e.arrive > 0) {
    ring(e.x, e.y, 12 + e.arrive * 9, '#f6c860', 2);
    return;
  }
  const bob = e.phase === 'swing' ? Math.round(Math.sin(time * 35) * 2) : Math.round(Math.sin(time * 9 + e.x * .12));
  const heavy = e.kind === 'breaker' || e.kind === 'boss';
  const shocker = e.kind === 'shocker' || e.kind === 'emp', spy = e.kind === 'saboteur';
  sprite(spy ? spyPixels : sheepPixels, {
    k: shocker ? '#332652' : '#313933',
    h: heavy ? '#d09550' : '#8b7261',
    w: e.flash > 0 ? '#fff7d5' : spy ? '#237ede' : shocker ? '#9164d6' : heavy ? '#89918a' : '#c9c5aa',
    W: e.flash > 0 ? '#fff' : spy ? '#59c5ff' : shocker ? '#ceaeff' : heavy ? '#abb3a2' : '#eee9cd',
    b: spy ? '#aab2ae' : '#494449',
    r: '#f89874',
    R: '#ff876e'
  }, e.x, e.y + (spy ? 1 : 4) + bob, size, flip);
  if (shocker) {
    rect(e.x - 3, e.y - 15 + bob, 14, 15, '#4d367e');
    sprite(lightningPixels, {y: e.pulseCD > 0 ? '#cbbaff' : '#ffea71'}, e.x + 3, e.y - 1 + bob);
  }
  if (heavy) {
    rect(e.x - 8, e.y - 9 * size, 16, 4, '#44484b');
    rect(e.x - 3, e.y - 9 * size - 5, 5, 5, e.open > 0 ? '#ffcc61' : '#d97164');
  }
  if (e.kind === 'boss') {
    for (let j = -1; j <= 1; j++) {
      line(e.x + j * 8, e.y - 21, e.x + j * (e.open > 0 ? 16 : 9), e.y - 37, '#484855', 4);
      rect(e.x + j * (e.open > 0 ? 16 : 9) - 2, e.y - 39, 5, 4, e.open > 0 ? '#ffda6d' : '#c86763');
    }
  }
  if (flockGuide[e.kind] && !['runner','flockling','breaker','shocker'].includes(e.kind)) drawLoadout(e,time,bob,flip);
  if (e.max && e.hp < e.max) health(e.x, e.y - size * 11 - 4, e.hp / e.max, 25);
}
function health(x, y, p, w) {
  rect(x - w / 2, y, w, 4, '#352e27');
  rect(x - w / 2 + 1, y + 1, Math.max(0, (w - 2) * p), 2, p > .3 ? '#c8df8a' : '#ef8161');
}
function fence(x, y, len, light = false) {
  const shade = light ? '#95856a' : '#815a38',
    top = light ? '#ddd2ab' : '#e0bd79',
    face = light ? '#b9af8c' : '#ad8048';
  rect(x + 4, y + 2, len, 4, '#36432444');
  for (const off of [-17, -8]) {
    rect(x, y + off, len, 4, shade);
    rect(x, y + off, len, 2, top);
  }
  const n = Math.max(1, Math.ceil(len / 39));
  for (let i = 0; i <= n; i++) {
    const u = x + Math.round(i * len / n);
    rect(u - 2, y - 23, 6, 25, shade);
    rect(u - 2, y - 23, 3, 22, face);
    rect(u - 1, y - 25, 4, 3, top);
    rect(u, y - 15, 2, 2, '#65503c');
  }
}
function tuft(x, y, r, pal) {
  const a = pal || ['#576f38', '#7f9345', '#b1bc61'];
  rect(x, y, 8, 2, a[0]);
  rect(x + 2, y - 3, 2, 4, a[1]);
  rect(x + 5, y - 5, 2, 5, a[1]);
  if (r > .5) rect(x + 6, y - 5, 2, 2, a[2]);
}
function tree(x, y, s = 1, shade = 0) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.scale(s, s);
  const cols = shade ? ['#354c37', '#496442', '#65834d', '#829650', '#a4aa62'] : ['#364b32', '#50653a', '#6d8244', '#8f9c50', '#abb663'];
  oval(9, 1, 28, 7, '#37482c44');
  rect(-4, -25, 9, 28, '#584731');
  rect(-2, -22, 4, 24, '#957246');
  rect(-7, 1, 15, 3, '#685133');
  const silhouette = [[-25, -17], [-30, -17], [-30, -27], [-25, -27], [-25, -37], [-19, -37], [-19, -45], [-12, -45], [-12, -52], [-1, -52], [-1, -56], [12, -56], [12, -51], [21, -51], [21, -44], [26, -44], [26, -36], [31, -36], [31, -22], [25, -22], [25, -15], [15, -15], [15, -11], [-8, -11], [-8, -14], [-25, -14]];
  poly(cols[0], silhouette);
  g.save();
  g.translate(-2, -4);
  g.scale(.89, .9);
  poly(cols[1], silhouette);
  g.restore();
  [[-17, -37, 16, 14], [-6, -48, 19, 23], [9, -41, 13, 18], [-23, -27, 12, 9], [-8, -31, 18, 9], [14, -33, 11, 7]].forEach(([u, v, w, h], i) => {
    rect(u, v, w, h, cols[2]);
    rect(u + 3, v - 3, w - 6, 5, cols[3]);
    if (i % 2 === 0) rect(u + 2, v, 5, 3, cols[4]);
  });
  g.restore();
}
function conifer(x, y, s, c) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  rect(-2, -10, 4, 11, '#64563e');
  poly(c, [[0, -38], [-7, -24], [-4, -24], [-12, -14], [-8, -14], [-16, -5], [15, -5], [8, -14], [12, -14], [5, -24], [8, -24]]);
  g.restore();
}
function bale(x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(4, 2, 20, 5, '#514a2f55');
  rect(-15, -16, 30, 17, '#816337');
  rect(-17, -14, 30, 13, '#cd9c4f');
  rect(-14, -19, 28, 6, '#edc779');
  rect(-16, -14, 28, 3, '#ddb464');
  for (let j = 0; j < 3; j++) rect(-13 + j * 7, -7 + j % 2, 5, 2, '#b08240');
  for (const j of [-8, 5]) {
    rect(j, -18, 3, 18, '#91713c');
    rect(j, -18, 3, 4, '#b59957');
  }
  g.restore();
}
function silo(x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(6, 1, 19, 4, '#59603e66');
  rect(-14, -39, 28, 40, '#89998a');
  rect(-10, -39, 5, 38, '#b7bba3');
  rect(7, -39, 5, 38, '#758579');
  for (let i = -35; i < 0; i += 8) rect(-14, i, 28, 2, '#748478');
  poly('#63776f', [[-17, -39], [-14, -44], [-5, -53], [5, -53], [14, -44], [17, -39]]);
  line(-13, -42, 0, -52, '#c8c9a8', 2);
  rect(-17, -40, 34, 3, '#52665b');
  g.restore();
}
function barn(x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(7, 2, 48, 9, '#49543655');
  poly('#854d38', [[-43, -38], [-21, -54], [35, -39], [43, -27], [43, 0], [-43, 0]]);
  rect(-39, -35, 66, 35, '#b76549');
  for (let i = -37; i < 25; i += 7) rect(i, -34, 2, 32, '#a55b41');
  poly('#7b513c', [[-48, -35], [-37, -55], [-17, -66], [20, -66], [42, -49], [48, -30], [26, -34], [-17, -56], [-39, -32]]);
  poly('#b97c53', [[-48, -36], [-38, -56], [-17, -67], [19, -67], [4, -56], [-15, -55], [-36, -33]]);
  line(-47, -35, -37, -55, '#e1b676', 3);
  line(-37, -55, -17, -66, '#e1b676', 3);
  line(-17, -66, 20, -66, '#e1b676', 3);
  rect(-27, -26, 29, 26, '#664438');
  rect(-25, -24, 25, 24, '#985340');
  for (const i of [-27, -14, 0]) rect(i, -26, 3, 26, '#e1c69a');
  rect(-27, -27, 30, 3, '#efdab0');
  line(-24, -22, -1, -2, '#dfc69b', 3);
  line(-2, -22, -24, -2, '#dfc69b', 3);
  rect(8, -24, 12, 12, '#e2c49b');
  rect(10, -22, 8, 8, '#47574f');
  rect(13, -22, 2, 8, '#c3b797');
  rect(-6, -45, 9, 7, '#503d31');
  g.restore();
}
function windmill(x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  line(-9, 0, 0, -48, '#776444', 3);
  line(9, 0, 0, -48, '#776444', 3);
  line(-6, -9, 6, -22, '#927550', 2);
  line(-5, -23, 7, -10, '#927550', 2);
  for (let i = 0; i < 8; i++) {
    g.save();
    g.translate(0, -47);
    g.rotate(i * Math.PI / 4);
    poly('#bbc4ac', [[2, -2], [18, -8], [19, -2], [5, 1]]);
    line(4, -1, 18, -3, '#778c83', 1);
    g.restore();
  }
  rect(-3, -50, 6, 6, '#70634c');
  g.restore();
}
function flowers(x, y, r) {
  for (let j = 0; j < 3; j++) {
    const u = x + j * 7 % 12,
      v = y - j % 2 * 4;
    rect(u, v, 2, 5, '#687c3e');
    rect(u - 2, v - 2, 5, 3, r > .47 ? '#e5cf8b' : '#e2dbc3');
    rect(u, v - 2, 2, 2, '#e4af52');
  }
}
function farmRoad(path, width, color) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  path.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.stroke();
  g.lineCap = 'butt';
}

function cacheDrawing(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const prev = g;
  g = c.getContext('2d', {
    willReadFrequently: true
  });
  g.imageSmoothingEnabled = false;
  try {
    fn();
  } finally {
    g = prev;
  }
  return c;
}
