'use strict';

let terrainCache = null,
  terrainField = null;
function terrainColor(x) {
  const t = clamp(x / 780 - .28, 0, 1),
    u = clamp((x - 1050) / 570, 0, 1);
  return [0, 1, 2].map(i => Math.round(([137, 158, 84][i] * (1 - t) + [188, 155, 94][i] * t) * (1 - u) + [92, 96, 79][i] * u));
}
function fieldGround() {
  const f = field,
    r = seeded(4210 + f.diff),
    h = Math.max(H, fieldHeight(f));
  for (let x = 0; x < worldWidth; x += 8) rect(x, 0, 8, h, 'rgb(' + terrainColor(x).join(',') + ')');
  for (let i = 0; i < 4800; i++) {
    const x = r() * worldWidth,
      y = r() * h;
    rect(x, y, 2 + r() * 5, 2, r() < .48 ? '#442f2719' : '#ffffc51a');
    if (i % 17 === 0) tuft(x, y, r(), x < 720 ? undefined : x < 1390 ? ['#9e814e', '#b3995f', '#ceae73'] : ['#606054', '#747568', '#91917b']);
  }
  for (let l = 0; l < f.held.length; l++) {
    for (let d = 0; d < 6; d++) {
      const x = postX(d), y = routeY(f, l, x + 80);
      if (d < 3) fence(x + 48, y + 50, 102, d === 0);else {
        rect(x + 32, y + 49, 132, 5, '#40443f');
        rect(x + 32, y + 49, 132, 1, '#9a9a80');
        for (let j = 0; j < 5; j++) rect(x + 40 + j * 25, y + 46, 4, 10, '#63675f');
      }
    }
    for (let i = 0; i < 8; i++) {
      const x = 240 + r() * 470;
      flowers(x, routeY(f, l, x) + 43 + r() * 13, r());
    }
    for (let i = 0; i < 5; i++) bale(560 + i * 152, routeY(f, l, 560 + i * 152) + 61, .58);
    // Exposed irrigation becomes the cable conduit on the way into Dominion ground.
    for (let x = 854; x < 1620; x += 33) {
      const y = routeY(f, l, x);
      rect(x, y - 47, 34, 5, x > 1350 ? '#494b48' : '#948e73');
      rect(x, y - 47, 32, 1, x > 1350 ? '#767870' : '#bbb398');
      rect(x + 5, y - 49, 4, 9, '#747460');
    }
    for (let k = 0; k < 3; k++) {
      const x = 1000 + k * 90, y = routeY(f, l, x);
      line(x, y + 38, x + 12, y + 33, '#99835d', 2);
      line(x + 12, y + 33, x + 27, y + 36, '#99835d', 2);
    }
    for (let j = 0; j < 4; j++) {
      const x = 1590 + j * 85;
      server(x, routeY(f, l, x) + 59, .56);
    }
  }
  const surface = g.createLinearGradient(550, 0, 1550, 0);
  surface.addColorStop(0, '#c7b681');
  surface.addColorStop(1, '#827c69');
  for (const path of roads(f)) farmRoad(path, 37, '#938b6a');
  for (const path of roads(f)) farmRoad(path, 31, surface);
  for (let lane = 0; lane < f.held.length; lane++) {
    for (let i = 0; i < 300; i++) {
      const x = gateX + r() * (worldWidth - gateX);
      rect(x, routeY(f, lane, x) - 11 + r() * 22, 2 + r() * 4, 2, '#71624838');
    }
  }
  barn(59, gateY(f) + 6, .86);
  silo(77, gateY(f) - 14, .65);
  windmill(342, 69, .67);
  for (let x = 19; x < worldWidth; x += 53) {
    if (x > 1470) server(x, 33 + r() * 9, .68);else if (x < 880) tree(x, 24 + r() * 10, .43 + r() * .35);else if (x % 2) tuft(x, 22, 1);
  }
  for (let x = 10; x < worldWidth; x += 65) {
    if (x < 840) tree(x, h - 3, .62 + r() * .35);else if (x > 1450) server(x, h - 6, .65);
  }
}
function server(x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  rect(-12, -31, 26, 32, '#424944');
  rect(-10, -34, 21, 32, '#59605b');
  rect(-8, -31, 17, 25, '#353f3e');
  for (let j = 0; j < 4; j++) {
    rect(-7, -29 + j * 6, 14, 3, '#728078');
    rect(4, -29 + j * 6, 2, 2, j % 2 ? '#bdb779' : '#d48767');
  }
  g.restore();
}
function post(x, y, held, d) {
  rect(x - 8, y + 1, 20, 5, '#46513e55');
  rect(x - 3, y - 23, 7, 28, '#654e39');
  rect(x - 3, y - 21, 3, 23, '#b3915d');
  rect(x - 13, y - 36, 26, 20, '#38463b');
  rect(x - 11, y - 34, 22, 16, held ? '#579077' : '#a37d46');
  if (held) {
    for (const offset of turretLimit(d) === 2 ? [-5, 5] : [0]) {
      rect(x + offset - 3, y - 32, 2, 5, ivory);
      rect(x + offset + 1, y - 32, 2, 5, ivory);
      rect(x + offset - 4, y - 27, 8, 4, ivory);
      rect(x + offset - 1, y - 23, 2, 4, ivory);
    }
  } else {
    rect(x - 6, y - 29, 12, 3, '#f0d595');
    rect(x - 6, y - 24, 12, 2, '#f0d595');
  }
  label(String(d), x, y - 9, 9, '#f5dfae');
}
function towerDraw(t, learned) {
  const x = t.x,
    y = t.y;
  const advanced = t.tier >= 2, maxed = t.tier === 3;
  const kick = (t.flash || 0) / shotLife;
  oval(x, y + 3, 17, 5, '#22332066');
  rect(x - 12, y - 2, 24, 8, '#646754');
  rect(x - 14, y - 5, 27, 7, '#8b8d73');
  rect(x - 10, y - 16, 19, 14, t.model === 1 ? '#9e7945' : '#586b60');
  const pivot = towerPivot(t);
  g.save();
  g.translate(pivot.x, pivot.y);
  g.rotate(t.aim || 0);
  if (t.model === 0) {
    oval(0, 0, 10, 8, '#7a9274');
    if (advanced) {
      poly('#4a3528', [[-12,-16],[4,-16],[0,-3],[-8,-3]]);
      rect(-10, -14, 12, 5, '#ffcc61');
    }
    for (const upper of advanced ? [true, false] : [false]) {
      const recoil = !!t.second === upper ? kick : 0;
      const dx = -Math.round(recoil * 5), dy = seedOffset(t, upper);
      rect(dx - 2, dy - 3, 20, 6, '#34463f');
      rect(dx + 1, dy - 2, 14, 2, '#9cae92');
      rect(dx + 12, dy - 4, 6, 8, recoil ? '#fff5a4' : advanced ? '#db9842' : '#a8b4a0');
    }
    if (maxed) rect(-11, -14, 14, 3, ivory);
    if (advanced && learned.includes('flywheel0')) {
      oval(-9, 4, 10, 10, '#374438');
      ring(-9, 4, 9, '#f9bc5a', 3);
      for (let spoke = 0; spoke < 5; spoke++) {
        const a = (t.angle || 0) + spoke * Math.PI * 2 / 5;
        line(-9, 4, -9 + Math.cos(a) * 8, 4 + Math.sin(a) * 8, '#db8540', 2);
      }
      rect(-11, 2, 4, 4, ivory);
    }
  } else if (t.model === 1) {
    if (advanced) {
      rect(-16, -8, 12, 16, '#39413a');
      rect(-14, -5, 8, 10, '#94a191');
      line(-11, 0, 0, -8, '#cc9048', 4);
    }
    for (const dy of maxed ? [-9, 9] : [0]) {
      const end = 16 + kick * 7;
      line(-5, 0, end, dy, '#5e4d38', 6);
      line(-5, -1, end, dy - 1, '#e0ab5a', 2);
      if (advanced) rect(end - 4, dy - 9, 4, 18, '#42554a');
      if (t.cd < 1.45) bale(end, dy + 5, maxed ? .42 : advanced ? .68 : .48);
    }
    oval(-4, 0, 5, 5, '#5e4d38');
    rect(-6, -2, 4, 4, honey);
  } else {
    for (const dy of advanced ? [-9, 9] : [0]) {
      rect(-7, dy - 2, 22, 4, '#37473c');
      for (let i = 0; i < 4; i++) rect(9 - i * 5, dy - 7, 3, 14, kick ? '#e5ffff' : '#9dc4b5');
      rect(13, dy - 3, 6, 6, '#e7c979');
      if (kick) ring(16, dy, 8, '#aefbff', 2);
    }
    if (advanced && kick) line(16, -9, 16, 9, '#afffff', 2);
    if (maxed) {
      for (let j = 0; j < 3; j++) {
        rect(2 - 5 * j, -16, 4, 32, '#713b2c');
        rect(4 - 5 * j, -15, 2, 30, '#ffab59');
      }
      line(17, -9, 21, 0, '#afffff', 2);
      line(21, 0, 17, 9, '#afffff', 2);
    }
  }
  g.restore();
  health(x, y + 9, t.hp / tierHP[t.model][t.tier-1], 24);
  if (t.shocked > 0) {
    ring(x, y - 8, 19, '#efc1ff', 2);
    label('−' + shockDamage, x, y - 42 + t.shocked * 30, 14, '#ffe0ff');
  }
}
function shots(list) {
  for (const s of list) {
    line(s.x - s.vx * .025, s.y - s.vy * .025, s.x, s.y, '#466a68', 5);
    line(s.x - s.vx * .025, s.y - s.vy * .025, s.x, s.y, '#f9ea97', 2);
  }
}
function sight(p) {
  const x = p.x + p.ax * 31,
    y = p.y + p.ay * 31;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    line(x + dx * 4, y + dy * 4, x + dx * 7, y + dy * 7, '#35463c', 4);
    line(x + dx * 4, y + dy * 4, x + dx * 7, y + dy * 7, '#fff1bf', 2);
  }
}
// Blend a few scales of seeded noise, from broad banks of mist to fine wisps.
function fogTexture(seed, w, h) {
  const rand = seeded(seed);
  const texture = cacheDrawing(w, h, () => {
    g.imageSmoothingEnabled = true;
    for (const size of [64, 32, 16, 8, 4]) {
      const layer = cacheDrawing(Math.ceil(w / size), Math.ceil(h / size), () => {
        const pixels = g.createImageData(g.canvas.width, g.canvas.height);
        for (let j = 0; j < pixels.data.length; j += 4) {
          pixels.data[j] = rand() * 255;
          pixels.data[j + 3] = 255;
        }
        g.putImageData(pixels, 0, 0);
      });
      g.globalAlpha = size / 64;
      g.drawImage(layer, 0, 0, w, h);
    }
  });
  return texture.getContext('2d').getImageData(0, 0, w, h).data;
}
const fogOpacity = [.6, .8, 1, 1];
// Cache only the permanent sight provided by the barn and captured relays.
let fieldFog;
function fogOfWar(f) {
  const dark = eventActive(f,'blackout');
  const key = dark ? 'blackout' : f.held.join('|');
  if (fieldFog?.field === f && fieldFog.key === key) return fieldFog.canvas;
  const w = Math.ceil(worldWidth / 2), h = Math.ceil(Math.max(H, fieldHeight(f)) / 2);
  const texture = fieldFog?.field === f ? fieldFog.texture : fogTexture(f.seed, w, h);
  const light = cacheDrawing(w, h, () => {
    // Follow the same boundaries as building, including shared road segments.
    // Leave room for towers at the edge and light the cellar on completed roads.
    const margin = 10;
    for (let col = 0; col < w; col++) {
      const x = col * 2 + 1;
      const heights = f.held.map((_, lane) => routeY(f, lane, x));
      f.held.forEach((depth, lane) => {
        if (dark ? x > buildLimit(0) : depth < 5 && x > buildLimit(depth)) return;
        const [top, bottom] = buildBand(heights, lane);
        g.fillRect(col - margin, Math.floor(top / 2) - margin,
          1 + margin * 2, Math.ceil((bottom - top) / 2) + margin * 2);
      });
    }
  });
  let opacity;
  const canvas = cacheDrawing(w, h, () => {
    g.filter = 'blur(15px)';
    g.drawImage(light, 0, 0);
    const pixels = g.getImageData(0, 0, w, h), data = pixels.data;
    // Vary the soft edge with the clouds up to the difficulty's maximum opacity.
    const maxAlpha = 255 * fogOpacity[f.diff];
    for (let j = 0; j < data.length; j += 4) {
      const mist = Math.round((texture[j] - 128) / 9) * 3;
      const alpha = clamp(1 - data[j + 3] / (105 + mist * 2), 0, 1);
      data[j] = 36 + mist;
      data[j + 1] = 50 + mist;
      data[j + 2] = 57 + mist;
      data[j + 3] = maxAlpha * alpha * alpha * (3 - 2 * alpha);
    }
    opacity = data;
    g.putImageData(pixels, 0, 0);
  });
  fieldFog = {field: f, key, canvas, texture, opacity};
  return canvas;
}
// Work at the fog's half resolution, with one extra cell for odd camera offsets.
const fogView = document.createElement('canvas');
fogView.width = Math.ceil(W / 2) + 1;
fogView.height = Math.ceil(H / 2) + 1;
const glowRadius = 112;
const daisyGlow = cacheDrawing(glowRadius, glowRadius, () => {
  const r = glowRadius / 2;
  const glow = g.createRadialGradient(r, r, 0, r, r, r);
  glow.addColorStop(0, '#ffefaa');
  glow.addColorStop(.52, '#ffdf84');
  glow.addColorStop(.68, '#ffd374dc');
  glow.addColorStop(.86, '#ffcb673d');
  glow.addColorStop(1, '#ffcb6700');
  rect(0, 0, r * 2, r * 2, glow);
});
function revealRadius(f) {
  return glowRadius * (owns(f,'goggles') ? stat(f,'lens') : 1);
}
function visibleOnMap(f, e) {
  if (f.event?.active && f.event.key === 'silence') return false;
  if (f.diff < 2 || dist(e,f.player) <= revealRadius(f)) return true;
  const fog = fogOfWar(f);
  const pixel = Math.floor(e.y/2) * fog.width + Math.floor(e.x/2);
  return fieldFog.opacity[pixel*4+3] < 255;
}
function drawFog(f, c) {
  const radius = revealRadius(f);
  const ctx = fogView.getContext('2d');
  const x = Math.floor(c.x / 2), y = Math.floor(c.y / 2);
  const left = Math.round((f.player.x - radius) / 2) - x;
  const top = Math.round((f.player.y - radius) / 2) - y;
  // Start fresh so the trail closes behind Daisy. Tint only the mist, then
  // cut through it without affecting ground already lit by a relay.
  ctx.save();
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(fogOfWar(f), -x, -y);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = .5;
  ctx.drawImage(daisyGlow, left, top, radius, radius);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = .92;
  ctx.drawImage(daisyGlow, left, top, radius, radius);
  ctx.restore();
  g.drawImage(fogView, x * 2, y * 2, fogView.width * 2, fogView.height * 2);
}
let territoryOverlay;
function buildOverlay(f, next) {
  // Cache at the scenery's two-pixel resolution. The first pass marks the reward
  // for this relay; currently powered land always takes precedence over it.
  const key = [next?.lane, ...f.held, ...f.bonusIds, ...f.towers.map(t => t.id),
    ...f.outages.map(o => o.lane + '-' + o.depth)].join('|');
  if (territoryOverlay?.field === f && territoryOverlay.key === key) return territoryOverlay;
  const scale = 2, w = Math.ceil(worldWidth / scale), h = Math.ceil(fieldHeight(f) / scale);
  const cells = new Uint8Array(w * h);
  const free = f.held.map((held, lane) => Array.from({length: held + 1}, (_, depth) =>
    !outageAt(f, lane, depth) && ((depth > 0 && bonusReady(f, lane)) || hasSlot(turretSlots(f, lane, depth)))));
  for (let col = 0; col < w; col++) {
    const x = col * scale + 1;
    if (x < 30 || x > worldWidth - 25) continue;
    const heights = f.held.map((_, lane) => routeY(f, lane, x));
    function mark(top, bottom, value) {
      const start = Math.ceil((Math.max(28, top) - 1) / scale);
      const end = Math.floor((Math.min(fieldHeight(f) - 20, bottom) - 1) / scale);
      if (start <= end) cells.fill(value, col * h + start, col * h + end + 1);
    }
    const segment = supplyDepth(x);
    if (next && segment === f.held[next.lane] + 1) mark(...buildBand(heights, next.lane), 2);
    f.held.forEach((depth, lane) => {
      if (free[lane][segment]) mark(...buildBand(heights, lane), 1);
    });
  }
  // Only the blueprint for the next capture is visible over the fog.
  const layer = value => cacheDrawing(w, h, () => {
    const pixels = g.createImageData(w, h);
    const poweredFill = [50, 173, 108, 52], poweredEdge = [166, 249, 160, 235];
    const nextFill = [95, 158, 207, 18], nextEdge = [173, 225, 250, 220], hatch = [165, 223, 251, 107];
    for (let col = 1; col < w - 1; col++) {
      for (let row = 1; row < h - 1; row++) {
        const i = col * h + row;
        if (cells[i] !== value) continue;
        const edge = cells[i - 1] !== value || cells[i + 1] !== value ||
          cells[i - h] !== value || cells[i + h] !== value;
        let color = edge ? poweredEdge : poweredFill;
        if (value === 2) color = edge ? nextEdge : (col + row) % 8 === 0 ? hatch : nextFill;
        pixels.data.set(color, (row * w + col) * 4);
      }
    }
    g.putImageData(pixels, 0, 0);
    g.scale(1 / scale, 1 / scale);
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    g.fillRect(0, gateY(f) - 72, 115, 108);
    for (const [sites, clearance] of [[relayEquipment(f), relayClearance], [f.towers, turretSpacing]]) {
      for (const site of sites) {
        g.beginPath();
        g.arc(site.x, site.y, clearance, 0, 2 * Math.PI);
        g.fill();
      }
    }
  });
  territoryOverlay = {field: f, key, powered: layer(1), preview: next && layer(2)};
  return territoryOverlay;
}
function makeDemo(model, tier, learned) {
  const f = {learned, time: 0, effects: [], bales: [], enemies: [], shots: [],
    towers: [{model, tier, x: 120, y: 62, hp: tierHP[model][tier-1], cd: .25}]};
  routeCache.set(f, [[[0, 62], [400, 62]]]);
  for (let i = 0; i < 4; i++) {
    f.enemies.push({x: 190 + i * 36, y: 62, lane: 0, kind: 'runner', hp: 10000, slow: 0, flash: 0});
  }
  return f;
}
function drawDemo(f, ms) {
  const dt = Math.min((ms - (f.last ?? ms)) / 1000, .05);
  f.last = ms;
  f.time += dt;
  for (const e of f.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    e.slow = Math.max(0, e.slow - dt);
  }
  f.effects = f.effects.filter(e => (e.life -= dt) > 0);
  fieldTowers(f, dt);
  const context = g;
  g = $('demo').getContext('2d');
  g.save();
  g.translate(-72, 0);
  rect(72, 0, 280, 100, '#637947');
  rect(72, 47, 280, 30, '#987649');
  for (let i = 0; i < 18; i++) {
    rect(75 + i * 16, 50 + (i * 17) % 24, 7, 2, '#b38f55');
    rect(80 + i * 16, 80 + (i * 13) % 16, 4, 3, '#829352');
  }
  const t = f.towers[0];
  ring(t.x, t.y, towerSpec(f.learned, t.model, t.tier).range, '#ffe99199', 2);
  try {
    drawDefenses(f);
  } finally {
    g.restore();
    g = context;
  }
}
function drawFrontiers(f, next, c, warnings) {
  f.held.forEach((d, lane) => {
    if (d === 5) return;
    const x = postX(d + 1), y = routeY(f, lane, x);
    post(x, y - 18, false, d + 1);
    line(x + 3, y - 29, x - 22, y - 29, '#726b52', 3);
    const gathering = warnings.find(h => h.lane === lane && h.depth === d + 1);
    if (next?.lane !== lane && !gathering) return;
    const name = gathering ? hordeLabel(gathering) + ' · ' + Math.ceil(gathering.remaining) + 's' : roadName(lane) + ' ' + (d + 1);
    const size = touchUI ? 16 : 11;
    g.font = 'bold ' + size + 'px monospace';
    const width = g.measureText(name).width + 12;
    // Put the beacon's label beside it when the top HUD would cover it.
    const beside = y - c.y < (touchUI ? 84 : 145);
    let labelX = beside ? x + 24 + width / 2 : x;
    let labelY = beside ? y - 18 : y - 66;
    if (touchUI) {
      if (x < c.x || x > c.x + canvas.width || y - 18 < c.y) return;
      const margin = width / 2 + 4;
      if (beside && labelX + margin > c.x + canvas.width) labelX = x - 24 - width / 2;
      labelX = clamp(labelX, c.x + margin, c.x + canvas.width - margin);
      labelY = Math.max(c.y + 13, labelY);
    }
    rect(labelX - width / 2, labelY - (size + 5) / 2, width, size + 5, '#253834');
    label(name, labelX, labelY, size, gathering ? '#ffba90' : '#b6e6fb');
  });
}
function drawRelayFence(f, b) {
  const x = postX(b.depth), y = Math.round(routeY(f, b.lane, x));
  const damaged = b.hp <= fenceHP * .3;
  oval(x + 3, y + 4, 11, 19, '#22332055');
  for (const offset of [-10, -3]) {
    if (damaged && offset === -10) continue;
    line(x - 6, y - 15 + offset, x + 6, y + 18 + offset, '#503322', 7);
    line(x - 6, y - 16 + offset, x + 6, y + 17 + offset, '#d99a52', 4);
  }
  for (const i of [-1, 0, 1]) {
    const px = x + 6 * i, py = y + 16 * i;
    rect(px - 4, py - 16, 8, 20, '#49311f');
    rect(px - 3, py - 15, 5, 17, '#b4713c');
    rect(px - 3, py - 15, 6, 3, '#ffe0a1');
    rect(px - 3, py - 9, 6, 3, damaged ? '#ff805c' : '#88d2ba');
  }
  health(x, y + 24, b.hp / fenceHP, 30);
}
function drawField(hud = true) {
  const f = field,
    c = camera();
  if (terrainField !== f) {
    terrainCache = cacheDrawing(worldWidth, Math.max(H, fieldHeight(f)), fieldGround);
    terrainField = f;
  }
  g.save();
  g.translate(-Math.round(c.x), -Math.round(c.y));
  g.drawImage(terrainCache, 0, 0);
  const next = hud ? closest(f.player, fieldObjects(f).filter(o => o.type === 'post'), Infinity) : null;
  const overlay = hud && buildOverlay(f, next);
  const drawLayer = layer => g.drawImage(layer, 0, 0, layer.width * 2, layer.height * 2);
  if (overlay) drawLayer(overlay.powered);
  for (let lane = 0; lane < f.held.length; lane++) {
    const d = f.held[lane], frontier = postX(d);
    const cable = roads(f)[lane].filter(([x]) => x < frontier)
      .concat([[frontier, routeY(f, lane, frontier)]])
      .map(([x, y]) => [x, y - 33]);
    farmRoad(cable, 3, '#495d42');
    farmRoad(cable, 1, '#dcb969');
    for (let j = 1; j <= d; j++) {
      const px = postX(j), y = routeY(f, lane, px);
      post(px, y - 18, true, j);
      line(px + 3, y - 29, px + 1, y - 47, '#cbaa73', 3);
    }
    if (c.x + W > 1480) {
      const scanX = 1550 + (Math.sin(f.time * .9 + lane) * .5 + .5) * 260;
      const y = routeY(f, lane, worldWidth - 65);
      poly('#cfdeb51c', [[worldWidth - 65, y - 37], [scanX, y + 20], [scanX - 67, y + 20]]);
    }
    const lx = postX(5) + 95, y = routeY(f, lane, lx);
    server(lx + 32, y - 20, .9);
    rect(lx - 7, y - 24, 14, 8, '#4b514a');
    line(lx, y - 22, lx + 6, y - 37, '#4e5348', 4);
    rect(lx + 3, y - 42, 9, 7, d === 5 && done(f) >= needed(f) ? '#f2cb62' : '#b47164');
  }
  const gate = gateY(f);
  if (f.wall > 0) fence(82, gate + 3, 20, true);
  rect(68, gate - 32, 16, 10, '#647a69');
  for (let i = 0; i < f.heads; i++) {
    const pivot = sentryPivot(f, i);
    const tip = muzzle(pivot, f.headAim?.[i] || 0, 14);
    line(pivot.x, pivot.y, tip.x, tip.y, '#bdc7ad', 3);
  }
  drawDrops(f);
  for (const barrier of f.fences) drawRelayFence(f, barrier);
  drawDefenses(f);
  drawChuck(f);
  let preview;
  if (panel?.site) {
    const p = panel.site, model = panel.tower?.model ?? panel.rows[panel.sel].model;
    const tier = panel.target || 1, spec = towerSpec(f.learned, model, tier);
    preview = {...p, model, tier, cd: 0, hp: p.hp ?? spec.hp, range: spec.range};
    g.save();
    g.beginPath();
    g.arc(p.x, p.y, spec.range, 0, Math.PI * 2);
    g.fillStyle = '#e9d67a22';
    g.fill();
    g.clip();
    for (const path of roads(f)) farmRoad(path, 3, '#f7d56e');
    g.restore();
  }
  drawFog(f, c);
  if (overlay?.preview) drawLayer(overlay.preview);
  const warnings = hordeWarnings(f);
  drawFrontiers(f, next, c, warnings);
  drawRelayAlerts(f, warnings);
  drawDaisy(f);
  drawAbilityPreview(f);
  for (const e of f.effects) if (e.kind === 'credit') {
    const y = e.y-29-(.65-e.life)*38;
    label('+'+e.value,e.x+1,y+1,15,'#351c15');
    label('+'+e.value,e.x,y,15,'#ffdf69');
  }
  if (!f.stun && zapper(f, false)) sight(f.player);
  if (f.stun > 0) label('✦', f.player.x, f.player.y - 38, 19, '#fff1ac');
  if (preview) {
    ring(preview.x, preview.y, preview.range, '#f2d27a', 2);
    ring(preview.x, preview.y, 21, '#fff7b9', 2);
    towerDraw(preview, f.learned);
  }
  g.restore();
  if (hud) {
    if (mode !== 'arena' && !touchUI) {
      const x = 492;
      rect(x, 10, 164, 56, '#243228ee');
      drawHearts(f.hits, x, 27);
      if (f.stun) label((f.respawnAtBarn ? 'BARN IN ' : 'STUN · ') + f.stun.toFixed(1) + ' s', x + 82, 53, 13, '#ffd283');
      else {
        const rescue = nextRescue(f);
        label(rescue.status, x + 82, 53, 12, rescue.lethal ? '#ffa584' : '#b6e6fb');
      }
    }
    drawAlertStrip(f);
    if (touchUI) {
      g.save();
      g.translate(0, canvas.height - H);
      rect(0, H - overviewHeight, canvas.width, overviewHeight, '#19211c');
      drawOverview(f, wavePlan(f), canvas.width);
      g.restore();
      return;
    }
    const o = fieldObject(), tower = nearbyTower(f);
    const prompt = o ? 'E · ' + promptFor(o) : tower ? 'B · ' + towers[tower.model].name + ' ' + tierNames[tower.tier - 1] : '';
    if (!f.stun && prompt && !panel) plaque(prompt, f.player.x - c.x, clamp(f.player.y - c.y + 24, 78, H - 58));
    fieldHUD(f, next, warnings);
  }
}
function drawDefenses(f) {
  for (const t of f.towers) {
    towerDraw(t, f.learned);
    if (towerOffline(f,t)) {
      rect(t.x-12,t.y-27,24,26,'#241531ab');
      label('×',t.x,t.y-14,22,'#efbfff');
    } else if (t.boost) drawPower(t,f.time);
  }
  for (const b of f.bales) {
    ring(b.x, b.y, b.radius ?? 40, '#e4b459', 2);
    const u = b.wait / baleFlight;
    const x = b.from ? b.x + (b.from.x - b.x) * u : b.x;
    const y = b.from ? b.y + (b.from.y - b.y) * u - 160 * u * (1 - u) : b.y - b.wait * 55;
    bale(x, y, b.split ? .4 : b.radius === 55 ? .68 : .48);
  }
  for (const e of f.enemies) {
    if (e.kind === 'motherboard') { drawMotherboard(e); continue; }
    specialWarnings(e);
    sheep(e, f.time, !e.hypnotized || e.x > f.chuck.x);
    if (e.hypnotized) label('◎',e.x,e.y-30,17,'#fff87b');
    if (e.slow > 0) label('ϟ', e.x - 12, e.y - 20, 15, '#acffff');
    if (e.phase === 'swing') label('!', e.x, e.y - 29, 15, '#fff3ae');
  }
  shots(f.shots);
  for (const e of f.effects) {
    if (e.kind === 'credit') continue;
    if (e.kind === 'override') {
      drawOverride(e);
    } else if (e.kind === 'heal') {
      line(e.x,e.y-8,e.tx,e.ty-8,'#79ffb3',3);
      label('+',e.tx,e.ty-30,20,'#a6ffce');
    } else if (e.kind === 'emp') {
      ring(e.x,e.y,205*(1-e.life/.55),'#da9bff',6);
    } else if (e.kind === 'pulse') {
      const r = pulseRadius(e.life);
      ring(e.x, e.y, r, '#6f3fb8aa', 8);
      ring(e.x, e.y, r, '#f2ceff', 3);
    } else if (e.kind === 'impact') ring(e.x, e.y, 11 + (1 - e.life / .32) * 16, '#ffc578', 3);
    else line(e.x, e.y, e.tx, e.ty, e.kind === 'coil' ? '#b9eee2' : '#f5d081', e.kind === 'coil' ? 3 : 2);
  }
}
function waveRoster(plan, lane) {
  const counts = new Map();
  for (const s of plan) {
    if (s.lane === lane) counts.set(s.kind, (counts.get(s.kind) || 0) + (s.count ?? 1));
  }
  const names = {emp:'EMP Ewe', ram:'Battering Ram', vet:'vet', armored:flockGuide.armored[0]};
  return [...counts].map(([kind, n]) => n + ' ' + (names[kind] || kind) +
    (n === 1 || kind === 'armored' ? '' : 's')).join(', ');
}
function fieldHUD(f, next, warnings) {
  const plan = wavePlan(f),
    lanes = [...new Set(plan.map(p => p.lane))];
  rect(10, 10, 348, 33, '#243228ee');
  label('FARM ' + Math.ceil(f.farm) + '/100', 21, 27, 12, f.farm <= 25 ? '#ffa584' : ivory, 'left');
  label(f.wall ? 'WALL ' + Math.ceil(f.wall) : 'FENCES ' + f.fences.length, 121, 27, 12, '#c7d5b4', 'left');
  label('SCRAP ' + f.scrap + '/' + scrapCap, 195, 27, 11, f.scrap === scrapCap ? '#a6f9a0' : '#f4d17f', 'left');
  rect(360, 10, 130, 56, '#243228ee');
  label('PARTS ' + f.parts, 425, 27, 12, '#ffe6ac');
  const ready = f.player.cd > 0 ? f.player.cd.toFixed(1) + 's' : 'READY';
  label('LANE ZAP ' + (zapper(f, false) ? ready : 'LOCKED'), 425, 53, 11, '#b6e6fb');
  label(supplyDepth(f.player.x) === 0 ? 'BARN' : roadName(laneAt(f)).toUpperCase(), 296, 27, 11, '#b1c8ae', 'left');
  rect(10, 44, next ? 348 : 127, 22, '#243228ee');
  rect(20, 50, 11, 10, '#a6f9a0');
  rect(22, 52, 7, 6, '#498665');
  const site = turretSite(f, f.player);
  label(site ? 'Turrets ' + site.count + '/' + site.limit : 'Build ground', 37, 55, 11, ivory, 'left');
  if (next) {
    rect(133, 50, 12, 10, '#547789');
    line(134, 56, 139, 51, '#b6e6fb', 2);
    line(138, 59, 144, 53, '#b6e6fb', 2);
    const depth = f.held[next.lane] + 1;
    const slots = turretLimit(depth) + adapterModels(f, depth).length;
    label(roadName(next.lane) + ' ' + depth + ' · ' + relayPrice(depth) + ' Scrap · +' + slots +
      (slots === 1 ? ' slot' : ' slots'), 151, 55, 11, '#b6e6fb', 'left');
  }
  if (motherboardActive(f)) {
    rect(W - 332, 10, 322, 25, '#311f2aee');
    label(deploymentStatus(f), W - 171, 23, 12, '#97ffee');
    return drawOverview(f, plan, W);
  }
  const assault = f.wave % 5 === 0, panelHeight = 25 + lanes.length * 23;
  rect(W - 332, 10, 322, panelHeight, '#243228ee');
  const title = 'Wave ' + f.wave + (assault ? (f.diff >= 2 ? ' · Timed assault' : ' · Reinforcements') : '');
  label(title, W - 319, 23, 12, assault ? '#ffd08e' : ivory, 'left');
  label(Math.ceil(Math.max(0, f.nextWave)) + 's', W - 22, 23, 12, ivory, 'right');
  lanes.forEach((lane, i) => {
    const first = plan.find(s => s.lane === lane);
    const y = 46 + i * 23;
    sheep({kind: first.kind, x: W - 313, y: y + 4}, 0);
    const roster = waveOrigin(f, lane) + ' · ' + waveRoster(plan, lane);
    g.font = 'bold 10px monospace';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = '#d5dfbd';
    g.fillText(roster, W - 294, y, 272);
  });
  warnings.forEach((h,i) => {
    const {remaining, depth} = h;
    const top = 12 + panelHeight + i*21;
    rect(W - 332, top, 322, 20, '#382d27f5');
    label('◆ ' + hordeLabel(h) + ' · ' + relayPrice(depth) + ' Scrap +' + hordeBonus, W - 319, top + 10, 11, '#ffceab', 'left');
    label(Math.ceil(remaining) + 's', W - 22, top + 10, 12, remaining <= 10 ? '#ff9b79' : ivory, 'right');
  });
  drawOverview(f, plan, W);
}
function drawOverview(f, plan, viewWidth) {
  const left = touchUI ? 70 : 96,
    right = viewWidth - (touchUI ? 92 : 105),
    width = right - left;
  rect(10, H - 45, viewWidth - 20, 37, '#253128f5');
  label('BARN', touchUI ? 37 : 45, H - 27, touchUI ? 15 : 11, ivory);
  label('CELLAR', viewWidth - 55, H - 32, touchUI ? 13 : 10, ivory);
  label(done(f) + '/' + needed(f) + ' lanes', viewWidth - 55, H - 18, touchUI ? 13 : 10, '#edc975');
  const mapX = x => left + width * (x - gateX) / (worldWidth - gateX);
  const mapY = y => H - 38 + (y - roadY(0)) * 24 / (roadY(f.diff + 1) - roadY(0));
  f.held.forEach((d, i) => {
    const frontier = postX(d), path = roads(f)[i];
    const points = path.map(([x, y]) => [mapX(x), mapY(y)]);
    farmRoad(points, 2, '#68715c');
    const end = [mapX(frontier), mapY(routeY(f, i, frontier))];
    farmRoad(points.filter(([x]) => x < end[0]).concat([end]), 2, '#9db982');
    rect(end[0] - 2, end[1] - 2, 5, 5, '#e8d394');
    if (bonusReady(f, i)) {
      const x = end[0] - 10, y = end[1];
      rect(x - 4, y - 3, 9, 7, '#16332b');
      rect(x - 3, y, 7, 1, '#80ffab');
      rect(x, y - 2, 1, 5, '#80ffab');
    }
    // Show affected roads during the warning even if their regular wave is empty.
    if (f.event && !f.event.active && (f.event.key === 'stampede' || f.event.lanes.includes(i))) {
      rect(right - 4, mapY(routeY(f,i,worldWidth)) - 2, 5, 4, '#ff805c');
    }
    if (plan.some(p => p.lane === i)) {
      const spawnX = waveSpawnX(f, i), y = mapY(routeY(f, i, spawnX));
      const gathering = f.hordes.some(h => h.lane === i && spawnX === postX(h.depth));
      const x = mapX(spawnX) - (gathering ? 5 : 0);
      poly('#edbb69', [[x - 6, y], [x, y - 3], [x, y + 3]]);
    }
  });
  for (const b of f.fences) {
    const x = postX(b.depth), y = mapY(routeY(f, b.lane, x));
    rect(mapX(x) - 2, y - 3, 4, 7, '#352e27');
    rect(mapX(x) - 1, y - 2, 2, 5, b.hp <= fenceHP * .3 ? '#ff805c' : '#88f2de');
  }
  for (const e of f.enemies) {
    if (!visibleOnMap(f,e)) continue;
    if (e.kind === 'motherboard') {
      rect(mapX(e.x)-2,H-41,5,30,'#ff7154');
      continue;
    }
    const shocker = e.kind === 'shocker' || e.kind === 'emp';
    const spy = e.kind === 'saboteur';
    rect(mapX(e.x), mapY(e.y) - 2, e.kind === 'boss' || shocker || spy ? 6 : 3, 4,
      spy ? '#59c5ff' : shocker ? '#d7a1ff' : '#f39379');
  }
  if (f.outages.length || f.enemies.some(e => e.cutting)) {
    for (const p of relayAlerts(f)) {
      const x = postX(p.depth);
      label('✂',mapX(x),mapY(routeY(f,p.lane,x)),14,p.color);
    }
  }
  if (motherboardActive(f)) {
    for (const fx of f.effects) if (fx.kind === 'override') {
      ring(mapX(fx.x), mapY(fx.y), 2 + 6 * (1 - fx.life / overrideDuration), '#ffd386', 1.5);
    }
    for (const o of fieldObjects(f)) if (o.type === 'circuit') rect(mapX(o.x)-2,mapY(o.y)-2,5,5,'#65ffee');
  }
  for (const {lane,depth} of f.hordes) {
    const x = postX(depth);
    const px = mapX(x), py = mapY(routeY(f, lane, x));
    poly('#ffac80', [[px, py - 5], [px + 4, py], [px, py + 5], [px - 4, py]]);
  }
  rect(mapX(f.player.x) - 2, clamp(mapY(f.player.y), H - 41, H - 12) - 2, 4, 5, '#fff1c3');
}
