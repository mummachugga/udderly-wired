'use strict';

// A Horde belongs to a particular post, even when a nearer one comes online.
const hordeInterval = [60, 45, 30, 30];
const markedRelay = (f, lane, depth) => f.hordes.some(h => h.lane === lane && h.depth === depth);
function validHordeKind(diff, kind) {
  return ['flockling','breaker','shocker'].includes(kind) ||
    (diff >= 1 && (kind === 'armored' || kind === 'saboteur')) ||
    (diff >= 2 && kind === 'vet');
}
// Each step lasts two countdowns. Use battlefield time at release, allowing
// for 60 Hz rounding at the exact stage and cooldown boundaries.
function hordeRoster(f, mark, at, lastSpecial = f.lastHordeSpecial) {
  const time = at + 1e-7;
  const roster = ['flockling','flockling','flockling','flockling'];
  if (time < 120 || (f.diff === 2 && time - lastSpecial < 30)) return roster;
  const stage = 1 + Math.floor((time - 120) / (2 * hordeInterval[f.diff]));
  roster[0] = 'breaker';
  // Easy doubles up on Breakers until 6:00, then resumes the mixed order.
  if (stage >= 2) roster[1] = f.diff === 0 && stage === 2 ? 'breaker' : 'shocker';
  if (stage >= 3) roster[2] = f.diff === 0 ? 'breaker' : 'armored';
  if (stage >= 4) {
    // A Saboteur needs a captured cable. On Hard and Chaos alternate
    // support by post so simultaneous groups can have different jobs.
    const cuts = f.held[mark.lane] > 0 && (f.diff === 1 || (mark.lane + mark.depth) % 2 === 0);
    if (f.diff === 0) roster[3] = 'shocker';
    else if (cuts) roster[3] = 'saboteur';
    else roster[3] = f.diff === 1 ? 'breaker' : 'vet';
  }
  return roster;
}
function hordeWarnings(f) {
  const escape = f.event?.key === 'escape' && !f.event.active ? f.event.remaining : Infinity;
  const warnings = f.hordes.map(h => ({...h, remaining: Math.min(h.remaining, escape)}));
  // Project the shared cooldown without consuming it. Ties use release order,
  // while the HUD keeps each mark in its original row.
  let lastSpecial = f.lastHordeSpecial;
  for (const h of [...warnings].sort((a, b) => a.remaining - b.remaining)) {
    const at = f.time + h.remaining;
    h.roster = hordeRoster(f, h, at, lastSpecial);
    if (h.roster[0] !== 'flockling') lastSpecial = at;
  }
  return warnings;
}
function hordeLabel(h) {
  const count = h.roster.filter(kind => kind !== 'flockling').length;
  const suffix = count === 1 ? ' · Breaker' : count ? ' · ' + count + ' specials' : '';
  return roadName(h.lane) + ' ' + h.depth + suffix;
}
function hordeLimit(f) {
  if (f.bossLane >= 0) return 0;
  const clocks = f.diff < 2 ? 1 : f.diff === 3 && done(f) >= 2 ? 3 : 2;
  return Math.min(clocks, f.held.reduce((sum, n) => sum + 5 - n, 0));
}
function fillHordes(f) {
  f.hordes = f.hordes.filter(h => f.held[h.lane] < h.depth);
  const limit = hordeLimit(f);
  while (f.hordes.length < limit) {
    let next, fewest = Infinity;
    for (let step = 1; step <= f.held.length; step++) {
      const lane = (f.lastHorde + step) % f.held.length;
      const marks = f.hordes.filter(h => h.lane === lane);
      if (marks.length >= fewest || marks.length + f.held[lane] >= 5) continue;
      let depth = f.held[lane] + 1;
      while (marks.some(h => h.depth === depth)) depth++;
      next = {lane, depth, remaining: hordeInterval[f.diff]};
      fewest = marks.length;
    }
    f.lastHorde = next.lane;
    f.hordes.push(next);
  }
}
function advanceHordes(f, dt, releaseAll = false) {
  const expired = f.hordes.filter(h => releaseAll || (h.remaining -= dt) <= 1e-8);
  if (!expired.length) return;
  const released = [];
  for (const h of expired) {
    const roster = hordeRoster(f, h, f.time);
    if (roster[0] !== 'flockling') f.lastHordeSpecial = f.time;
    released.push(hordeLabel({...h, roster}));
    roster.forEach((kind, i) => {
      f.pending.push({lane: h.lane, relay: h.depth, kind, at: i * .48});
    });
  }
  f.hordes = f.hordes.filter(h => !expired.includes(h));
  fillHordes(f);
  if (queueStory('horde')) f.saveAfterTick = true;
  say('Horde released · ' + released.join(' / '));
}

const countermeasures = {
  blackout: ['Blackout', 20, 'Relay lights off'],
  stampede: ['Operation Stampede', 0, 'All five roads'],
  surge: ['Power Surge', 10, 'Faster Shocker pulses'],
  takeover: ['Hostile Takeover', 0, 'Two Saboteurs'],
  speed: ['Maximum Overdrive', 20, 'Flock speed +30%'],
  escape: ['The Great Escape', 0, 'All Hordes release'],
  silence: ['Radio Silence', 15, 'Enemy tracking offline']
};
const eventActive = (f, key) => f.event?.key === key && f.event.active;
function planEvent(f, forced = false) {
  const roads = f.held.flatMap((depth, i) => depth ? [i] : []);
  const keys = Object.keys(countermeasures).filter(k => k === 'escape' ? f.hordes.length :
    k === 'takeover' ? roads.length >= 2 : true);
  const key = forced ? 'stampede' : keys[Math.floor(seeded(f.seed ^ Math.imul(f.wave, 31271))() * keys.length)];
  const lanes = key === 'takeover' ? [roads[f.wave % roads.length], roads[(f.wave + 1) % roads.length]] : [];
  f.event = {key, lanes, active: false, remaining: forced ? 10 : f.nextWave};
  if (forced) f.counterattack = true;
  say('OCD countermeasure · ' + countermeasures[key][0] + ' in 10s');
}
function advanceEvent(f, dt) {
  if (f.diff !== 3) return;
  if (f.event && (f.event.remaining -= dt) <= 1e-8) {
    const event = f.event;
    f.event = null;
    if (!event.active) {
      if (event.key === 'escape') advanceHordes(f, 0, true);
      if (event.key === 'takeover') {
        for (const lane of event.lanes) f.pending.push({lane, kind:'saboteur', at:0});
      }
      if (event.key === 'stampede') {
        const times = f.held.map((_, i) => marchTime(f, i, 'runner'));
        times.forEach((time, lane) => f.pending.push({
          lane, kind:'runner', x:waveSpawnX(f,lane), at: Math.max(...times) - time, count: 3
        }));
      }
      const duration = countermeasures[event.key][1];
      if (duration) f.event = {...event, active: true, remaining: duration};
      say(countermeasures[event.key][0] + ' · ' + countermeasures[event.key][2]);
    }
  }
  if (f.wave % 5 === 0 && f.nextWave <= 10 && f.eventWave !== f.wave) {
    f.eventWave = f.wave;
    if (!f.event) planEvent(f);
  }
}
function extraWave(f, lane, plan) {
  const wave = f.wave;
  const add = (kind, at, road = lane) => plan.push({lane: road, kind, at});
  if (f.diff >= 1) {
    if (f.diff === 1 && wave <= 4) {
      // Introduce armor on a separate road before it shields the pack on wave 6.
      if (wave === 4) add('armored', 0, (lane + 2) % f.held.length);
    } else if (wave % 4 === 2) {
      // Give the armor a head start on the first runners.
      for (const s of plan) if (s.lane === lane && s.kind === 'runner') s.at += 1.5;
      add('armored', 0);
    }
    if (wave % 4 === 0) {
      const roads = f.held.flatMap((n, i) => n ? [i] : []);
      if (roads.length) add('saboteur', 3, roads[(wave / 4 - 1) % roads.length]);
    }
  }
  if (f.diff >= 2 && wave >= 5 && wave % 4 === 1) add('vet', 4);
  if (f.diff !== 3) return;
  if (f.event?.key === 'surge') {
    for (const s of plan) if (s.kind === 'shocker') s.surge = true;
  }
  if (f.penalty) plan.push({kind: 'breaker', lane, at: 2, count: f.penalty});
  if (done(f) >= 1 && wave % 3 === 0) add('ram', 4.5);
  if (done(f) >= 3 && wave % 3 === 1) add('emp', 3.5);
}

function shieldedTravel(f, e, travel) {
  // A pack follows the tank until it falls. Stop short of the gate so
  // a recoiling tank cannot block the whole road behind it forever.
  for (const tank of f.enemies) {
    if (tank.kind !== 'armored' || tank.lane !== e.lane || tank.hp <= 0 ||
        tank.hypnotized || tank.x <= gateX + 24 || tank.x > e.x) continue;
    travel = Math.min(travel, Math.max(0, e.x - tank.x - 22));
  }
  return travel;
}
function outageAt(f, lane, depth) {
  return f.outages?.find(o => o.lane === lane && o.depth === depth);
}
function towerOffline(f, t) {
  return t.disabled > 0 || !!supplyOutage(f, t);
}
function supplyOutage(f, p) {
  if (!f.outages?.length || p.x <= buildLimit(0)) return null;
  const depth = supplyDepth(p.x);
  const heights = f.held.map((_, lane) => routeY(f, lane, p.x));
  let first = null;
  for (let lane = 0; lane < f.held.length; lane++) {
    if (f.held[lane] < depth) continue;
    const [top, bottom] = buildBand(heights, lane);
    if (p.y < top || p.y > bottom) continue;
    const cut = outageAt(f, lane, depth);
    if (!cut) return null; // Another road still supplies this junction.
    if (!first || cut.remaining < first.remaining) first = cut;
  }
  return first;
}
function cutCable(f, e, dt) {
  if (!e.cutting) {
    for (let d = f.held[e.lane]; d > 0; d--) {
      if (e.x < postX(d) || e.x > postX(d) + 12 || outageAt(f, e.lane, d) ||
          f.enemies.some(o => o.lane === e.lane && o.cutting === d)) continue;
      e.cutting = d;
      e.wait = 8;
      say('Wire cutters · ' + roadName(e.lane) + ' ' + d + ' · 8s to catch the Saboteur!');
      break;
    }
  }
  if (!e.cutting) {
    if (e.x <= gateX) e.escaped = true;
    return !!e.escaped;
  }
  if ((e.wait -= dt) <= 1e-8) {
    f.outages.push({lane: e.lane, depth: e.cutting, remaining: 25});
    e.escaped = true;
    say(roadName(e.lane) + ' ' + e.cutting + ' offline for 25s. Reconnect at the post.');
  }
  return true;
}
function damageTower(f, t, damage) {
  const armor = t.model === 0 && t.tier === 3 ? 3 : 0;
  t.hp -= Math.max(1, damage - armor);
  effect(f, 'impact', t.x, t.y);
}
function disableTower(t, seconds) {
  const factor = t.model === 1 && t.tier === 3 ? .5 : 1;
  t.disabled = Math.max(t.disabled || 0, seconds * factor);
}
function supportFlock(f, e, dt) {
  e.cool = Math.max(0, (e.cool || 0) - dt);
  if (e.cool) return false;
  if (e.kind === 'vet') {
    const patient = closest(e, f.enemies.filter(o => o.hp > 0 && o.hp < o.max &&
      !['vet','saboteur','boss','motherboard'].includes(o.kind)), 155);
    if (patient) {
      patient.hp = Math.min(patient.hp + 7, patient.max);
      effect(f, 'heal', e.x, e.y, patient.x, patient.y).life = .44;
      e.cool = 1.6;
    }
  } else if (e.kind === 'emp') {
    if (!e.charge && f.towers.some(t => dist(e,t) < 165)) e.charge = 2.5;
    if (!e.charge) return false;
    if ((e.charge -= dt) <= 1e-8) {
      for (const t of f.towers) if (dist(e,t) <= 205) disableTower(t, 5);
      effect(f,'emp',e.x,e.y).life = .55;
      e.charge = 0;
      e.cool = 8;
      sfx('shock');
    }
    return true;
  }
  return false;
}
function ramCharge(f, e, dt) {
  if (e.phase !== 'walk') return false;
  if (!e.rush) {
    // Aim through a cluster so the charge can trample more than one tower.
    let t;
    for (const target of f.towers) {
      if (target.hp > 0 && target.x < (t?.x ?? e.x) && dist(target,e) <= 148) t = target;
    }
    if (!t) return false;
    e.rush = {x:t.x, y:t.y, wind:1.25, struck:[]};
  }
  const p = e.rush;
  if ((p.wind -= dt) > 0) return true;
  stepTo(e, p.x, p.y, 385, dt);
  const fence = f.fences.find(b => Math.hypot(e.x - postX(b.depth),
    e.y - routeY(f,b.lane,postX(b.depth))) <= 22);
  if (fence) strikeFence(f,e,fence);
  else for (const t of f.towers) if (dist(e,t) < 20 && !p.struck.includes(t.id)) {
    damageTower(f,t,24);
    p.struck.push(t.id);
  }
  if (fence || dist(e,p) < 1) {
    delete e.rush;
    e.phase = 'recover';
    e.wait = 2.4;
    e.cool = 6;
    sfx('hit');
  }
  return true;
}
