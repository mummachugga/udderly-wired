'use strict';

function cable(a, b, t, color) {
  line(a.x, a.y, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, '#3e4035', 6);
  line(a.x, a.y, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, color, 3);
}
function relayStatus(a, status) {
  const y = box.y - 24;
  rect(box.x - 5, y - 16, box.w + 10, 32, '#19291f');
  rect(box.x - 5, y + 14, box.w + 10, 2, '#718060');
  drawHearts(a.hits, box.x - 5, y);
  label(roadName(a.lane).toUpperCase() + ' / ' + depths[a.depth - 1].toUpperCase(), box.x + 159, y, 12, ivory, 'left');
  label(a.links.length + '/' + (a.nodes.length - 1) + ' WIRED', box.x + 395, y, 12, '#c8df8a');
  label(status, box.x + box.w - 10, y, 12, '#ffcf83', 'right');
}
function drawArena() {
  if (!touchUI) drawField();
  rect(0, 0, W, H, touchUI ? '#19211c' : '#1019129c');
  const a = arena;
  rect(box.x - 5, box.y - 6, box.w + 10, box.h + 11, '#222d24');
  rect(box.x - 2, box.y - 2, box.w + 4, box.h + 4, '#bdba8c');
  g.save();
  g.translate(box.x, box.y);
  g.beginPath();
  g.rect(0, 0, box.w, box.h);
  g.clip();
  const grad = g.createLinearGradient(0, 0, 0, box.h);
  grad.addColorStop(0, '#68794f');
  grad.addColorStop(1, '#85945b');
  g.fillStyle = grad;
  g.fillRect(0, 0, box.w, box.h);
  const r = seeded(650 + a.depth);
  for (let i = 0; i < 180; i++) {
    const x = r() * box.w,
      y = r() * box.h;
    rect(x, y, 3 + r() * 5, 2, '#a1ae7366');
    if (i % 8 === 0) tuft(x, y, r());
  }
  fence(4, 20, box.w - 8, true);
  for (const [u, v] of a.edges) {
    if (a.nodes[v].powered) continue;
    g.setLineDash([3, 7]);
    line(a.nodes[u].x, a.nodes[u].y, a.nodes[v].x, a.nodes[v].y, '#b1b28a', 1);
    g.setLineDash([]);
  }
  if (a.reel >= 0) {
    const n = a.nodes[a.reel];
    g.setLineDash([6, 5]);
    ring(n.x, n.y, reach, '#f7dd8c', 2);
    g.setLineDash([]);
    cable(n, a.player, 1, dist(n, a.player) > reach - 3 ? '#ffac71' : '#efd183');
  }
  for (const [u, v] of a.links) cable(a.nodes[u], a.nodes[v], 1, '#aee0aa');
  if (a.arc) {
    const u = a.nodes[a.arc.from], v = a.nodes[a.arc.to], live = a.arc.time <= .75;
    if (!live) g.setLineDash([6,4]);
    line(u.x,u.y,v.x,v.y, live ? '#c13370' : '#ffbf47',live ? 10 : 6);
    line(u.x,u.y,v.x,v.y, live ? '#fff4de' : '#61343b',2);
    g.setLineDash([]);
    plaque(live ? 'LIVE' : '⚡ ' + (a.arc.time-.75).toFixed(1), (u.x+v.x)/2, (u.y+v.y)/2-18);
  }
  for (const p of a.pulses) {
    if (p.age < 0) {
      ring(p.x,p.y,18+Math.sin(a.time*20)*3,'#ffcc66',4);
      ring(p.x,p.y,108,'#ffdb7d99',2);
    } else {
      ring(p.x,p.y,p.age*135,'#933875',8);
      ring(p.x,p.y,p.age*135,'#fff5ad',3);
    }
  }
  for (const c of a.leads) {
    const u = a.nodes[c.from],
      v = c.end || a.nodes[c.to],
      t = c.t;
    cable(u, v, t, '#f7dc80');
    if (c.phase === 'contest') {
      cable(v, u, 1 - t, '#de826c');
      ring(u.x + (v.x - u.x) * t, u.y + (v.y - u.y) * t, 7 + Math.sin(a.time * 9) * 2, '#fff1b7', 2);
    } else oval(u.x + (v.x - u.x) * t, u.y + (v.y - u.y) * t, 4, 4, '#fff1b7');
  }
  const available = a.reel >= 0 ? reachable(a, a.reel) : [];
  a.nodes.forEach((n, i) => {
    const x = n.x,
      y = n.y;
    oval(x + 2, y + 3, 16, 8, '#41553777');
    rect(x - 12, y - 12, 24, 19, '#39483d');
    rect(x - 10, y - 14, 20, 16, n.powered ? '#739a75' : '#92927a');
    rect(x - 7, y - 12, 14, 10, '#39463c');
    if (n.powered) {
      rect(x - 5, y - 12, 3, 5, '#e9e4ab');
      rect(x + 2, y - 12, 3, 5, '#e9e4ab');
      rect(x - 5, y - 7, 10, 3, '#dddfa5');
    } else {
      rect(x - 5, y - 9, 10, 2, '#d6b77f');
      rect(x - 5, y - 5, 10, 2, '#d6b77f');
    }
    if (available.includes(i)) for (const side of [-1, 1]) {
      rect(x + side * 18, y - 16, 2, 23, '#f9d278');
      rect(x + (side < 0 ? -18 : 14), y - 16, 6, 2, '#f9d278');
    }
    label(i === 0 ? 'REEL' : String(i), x, y + 15, touchUI ? 16 : 10, '#f2e9c4');
    if (n.triggered && !n.powered) {
      const count = a.guards.filter(e => e.node === i).length;
      label(count + (count === 1 ? ' guard' : ' guards'), x, y + 30, touchUI ? 14 : 10, '#ffe1ad');
    }
  });
  for (const e of a.guards) {
    sheep(e, a.time, e.x > a.nodes[e.node].x);
    if (e.wind > 0) {
      const length = guardSpeed(a) * lungeTime;
      line(e.x, e.y, e.x + e.dx * length, e.y + e.dy * length, '#ffb181', 3);
      ring(e.x, e.y, 14, '#ffb181', 2);
    }
  }
  if (a.pursuer) sheep(a.pursuer, a.time, a.pursuer.x > a.player.x);
  if (a.second?.pursuer) sheep(a.second.pursuer, a.time, a.second.pursuer.x > a.player.x);
  shots(a.shots);
  drawDaisy(a);
  sight(a.player);
  const use = usableNode(a);
  if (!touchUI && use >= 0) plaque(a.reel < 0 ? 'E · Take plug' : 'E · Release', clamp(a.player.x, 59, box.w - 60), clamp(a.player.y + 33, 34, box.h - 18));
  if (a.lockdown > 0) plaque('LOCKDOWN · Survive ' + a.lockdown.toFixed(1) + 's',box.w/2,19,'#ffd66d');
  g.restore();
  if (touchUI) return;
  const active = a.leads.find(c => c.phase !== 'retract'),
    cStatus = a.lockdown > 0 ? 'LOCKDOWN' : a.reel >= 0 ? 'CARRYING' : active?.phase === 'contest' ? 'CONTESTED' : active ? 'CONNECTING' : a.leads.length ? 'REELING IN' : 'READY';
  relayStatus(a, cStatus);
  plaque('RELAY ZAP · ' + (a.player.cd > 0 ? a.player.cd.toFixed(1) + 's' : 'READY'), W / 2, H - 23, '#b6e6fb');
}
