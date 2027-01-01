'use strict';

let settings = {
    effects: 7,
    music: 5,
    mute: false
  },
  sessionOnly = false,
  memorySave = null;
const SAVE = 'udderly-wired.field.v2',
  PREFS = 'udderly-wired.sound.v1';
const victories = new Set();
const winKey = diff => 'udderly-wired.victory.v1.' + levels[diff].toLowerCase();
const bestTimes = new Map();
const bestKey = diff => 'udderly-wired.field-best.v1.' + levels[diff].toLowerCase();
function clockTime(seconds) {
  const total = Math.round(seconds);
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}
const unlocked = diff => diff === 3 ? owns(profile,'chaos') : diff === 0 || victories.has(diff - 1) || victories.has(diff);
const lockMessage = diff => 'Beat ' + levels[diff - 1] + ' to unlock ' + levels[diff] + '.';
function recordVictory(diff, seconds) {
  victories.add(diff);
  const best = Math.min(seconds, bestTimes.get(diff) ?? Infinity);
  bestTimes.set(diff, best);
  if (!sessionOnly) {
    try {
      localStorage.setItem(winKey(diff), '1');
      const stored = Number(localStorage.getItem(bestKey(diff)));
      const fastest = Number.isFinite(stored) && stored > 0 ? Math.min(best, stored) : best;
      bestTimes.set(diff, fastest);
      localStorage.setItem(bestKey(diff), String(fastest));
    } catch {
      sessionOnly = true;
    }
  }
}
try {
  localStorage.setItem('udderly-wired.probe', '1');
  localStorage.removeItem('udderly-wired.probe');
  levels.forEach((_, diff) => {
    if (localStorage.getItem(winKey(diff)) === '1') victories.add(diff);
    const best = Number(localStorage.getItem(bestKey(diff)));
    if (Number.isFinite(best) && best > 0) bestTimes.set(diff, best);
  });
} catch {
  sessionOnly = true;
}
try {
  const s = JSON.parse(localStorage.getItem(PREFS));
  if (s && Number.isInteger(s.music) && Number.isInteger(s.effects)) settings = {
    effects: clamp(s.effects, 0, 10),
    music: clamp(s.music, 0, 10),
    mute: s.mute === true
  };
} catch {}

function checkpoint(run = field) {
  // All saves during wiring resume at the entrance, including a battery
  // autosave. Keep the spent battery but roll back the abandoned Dash clock.
  if (arena && run === field) run = {...run, ...arena.entryDash};
  memorySave = JSON.stringify({
    version: 13,
    profile,
    field: run
  });
  if (!sessionOnly) {
    try {
      localStorage.setItem(SAVE, memorySave);
    } catch {
      sessionOnly = true;
    }
  }
}
const number = n => typeof n === 'number' && Number.isFinite(n),
  integer = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const point = p => p && number(p.x) && number(p.y),
  allNum = (o, keys) => o && keys.every(k => number(o[k]));
function validResearch(keys) {
  if (!Array.isArray(keys) || !keys.includes('blueprint0') || new Set(keys).size !== keys.length) return false;
  return keys.every(key => {
    const item = researchByKey.get(key);
    return item && (!item.requires || keys.includes(item.requires));
  });
}
function validProfile(p) {
  if (!integer(p?.parts, 0, 1e9) || !validResearch(p.learned) ||
      !['field','relay','defeats','throws'].every(k => integer(p.counts?.[k], 0, 1e9)) ||
      typeof p.eligible !== 'boolean') return false;
  if (!Array.isArray(p.introductions) || p.introductions.some(k => !Object.hasOwn(flockGuide,k)) ||
      !['guide','motherboard','bossUnread'].every(k => typeof p[k] === 'boolean') ||
      (owns(p,'chaos') && !p.eligible) || (p.bossUnread && !p.motherboard)) return false;
  return ['pending','heard','lore','unread'].every(k => Array.isArray(p[k]) &&
    new Set(p[k]).size === p[k].length && p[k].every(id => Object.hasOwn(stories, id))) &&
    p.unread.every(id => p.lore.includes(id)) && p.lore.every(id => stories[id][1]);
}
function validGear(f) {
  const c = f.chuck;
  return typeof f.batterySpent === 'boolean' && typeof f.chuckSpent === 'boolean' &&
    (!c || (f.chuckSpent && point(c) && point(c.from) && number(c.flight) && c.flight >= 0 && c.flight <= .45 &&
      number(c.remaining) && c.remaining >= -.8 && c.remaining <= 8)) &&
    integer(f.charges, 0, owns(f,'dash') ? stat(f,'double') : 0) &&
    allNum(f,['dashTime','dx','dy','recharge','boostCD']) && f.dashTime >= 0 && f.dashTime <= .25 &&
    f.recharge >= 0 && f.recharge <= 5 && f.boostCD >= 0 && f.boostCD <= 30 &&
    Array.isArray(f.drops) && f.drops.every(d => point(d) && integer(d.value,1,1e9) &&
      number(d.age) && d.age >= 0);
}
function validFences(f) {
  const limit = fenceLimit(f);
  if (!Array.isArray(f.fences) || f.fences.length > limit * f.held.length) return false;
  const occupied = f.held.map(() => new Set());
  for (const b of f.fences) {
    if (!b || !integer(b.lane, 0, f.held.length - 1) || !integer(b.depth, 1, f.held[b.lane]) ||
        !integer(b.hp, 1, fenceHP)) return false;
    const sites = occupied[b.lane];
    if (sites.size >= limit || sites.has(b.depth)) return false;
    sites.add(b.depth);
  }
  return true;
}
function validAssault(f, lane) {
  const marks = new Set();
  if (!number(f.lastHordeSpecial) || f.lastHordeSpecial < 0 || f.lastHordeSpecial > f.time) return false;
  if (!Array.isArray(f.hordes) || f.hordes.length !== hordeLimit(f) ||
      !integer(f.lastHorde,-1,f.held.length-1) || !integer(f.penalty,0,1e9)) return false;
  for (const h of f.hordes) {
    if (!h || !lane(h.lane) || !integer(h.depth,f.held[h.lane]+1,5) ||
        !number(h.remaining) || h.remaining <= 0 || h.remaining > hordeInterval[f.diff]) return false;
    const key = h.lane * 5 + h.depth;
    if (marks.has(key)) return false;
    marks.add(key);
  }
  const ev = f.event;
  if (ev && (f.diff !== 3 || !Object.hasOwn(countermeasures,ev.key) || !number(ev.remaining) ||
      !Array.isArray(ev.lanes) || !ev.lanes.every(lane) || typeof ev.active !== 'boolean')) return false;
  return Array.isArray(f.outages) && f.outages.every(o => o && lane(o.lane) &&
    integer(o.depth,1,f.held[o.lane]) && number(o.remaining) && o.remaining > 0 && o.remaining <= 25);
}
function validSpecial(f,e,lane) {
  if (e.fromHorde !== undefined && (typeof e.fromHorde !== 'boolean' || !validHordeKind(f.diff,e.kind))) return false;
  if (e.defended !== undefined && typeof e.defended !== 'boolean') return false;
  if (e.shield !== undefined && (e.kind !== 'motherboard' || !number(e.shield) || e.shield < 0 || e.shield > phaseShieldTime)) return false;
  if (e.cutting !== undefined && (e.kind !== 'saboteur' || !integer(e.cutting,1,f.held[e.lane]))) return false;
  if (e.rush && (!point(e.rush) || !number(e.rush.wind) || !Array.isArray(e.rush.struck))) return false;
  if (e.kind !== 'motherboard') return true;
  return f.diff === 3 && f.bossLane >= 0 && done(f) === 5 && integer(e.stage,0,2) &&
    allNum(e,['age','boost','halt','exposed','sweep','cycle','special']) &&
    Array.isArray(e.circuits) && e.circuits.every(lane) && Array.isArray(e.waves) &&
    e.waves.every(w => allNum(w,['x','distance']) && (w.kind === 'emp' || w.kind === 'pound' && number(w.gap)) && Array.isArray(w.hit)) &&
    (!e.strike || (Object.hasOwn(specialNames,e.strike.kind) && number(e.strike.remaining) &&
      (e.strike.kind !== 'pound' || number(e.strike.gap)) && Array.isArray(e.strike.targets) && e.strike.targets.every(point)));
}
function validField(f) {
  if (!f || !integer(f.diff, 0, 3) || !Array.isArray(f.held) || f.held.length !== f.diff + 2 || !f.held.every(d => integer(d, 0, 5))) return false;
  if (!validResearch(f.learned) || !validGear(f) || !validFences(f)) return false;
  if (!integer(f.scrap, 0, scrapCap) || !Array.isArray(f.bonusIds) || f.bonusIds.length !== f.held.length ||
      !f.bonusIds.every((id, lane) => id === null || (f.held[lane] === 5 && typeof id === 'string' &&
        /^turret-[1-9]\d*$/.test(id) && Number(id.slice(7)) <= f.serial && f.bonusIds.indexOf(id) === lane))) return false;
  if (!integer(f.hits, 0, stat(f,'cardio')) || !number(f.grace) || f.grace < 0 || f.grace > 3 ||
      typeof f.respawnAtBarn !== 'boolean' || (f.hits === 0) !== (f.stun > 0) ||
      (f.respawnAtBarn && !f.stun)) return false;
  if (!integer(f.parts, 0, 1e9) || !integer(f.laneKnockouts, 0, 1e9) || !integer(f.defenseKills, 0, 1e12)) return false;
  if (f.shots?.length && !zapper(f, false)) return false;
  const lane = l => integer(l, 0, f.diff + 1),
    list = (k, fn) => Array.isArray(f[k]) && f[k].every(o => o && fn(o));
  if (!point(f.player) || !allNum(f.player, ['ax', 'ay', 'cd']) || !allNum(f, ['farm', 'wall', 'scrap', 'stun', 'nextWave', 'time']) || f.farm < 0 || f.farm > 100 || f.wall < 0 || f.wall > 40 || f.scrap < 0 || f.stun < 0 || f.stun > 5 || !integer(f.heads, 1, 2) || !integer(f.wave, 1, 1e9) || !integer(f.serial, 0, 1e12) || !integer(f.bossLane, -1, f.diff + 1) || !['', 'defeat', 'victory'].includes(f.finished)) return false;
  const ids = new Set();
  if (f.time < 0 || !integer(f.seed, 0, 0xffffffff)) return false;
  if (!validAssault(f,lane)) return false;
  if (f.diff === 3 && f.bossLane >= 0 && !f.finished && !mainframe(f)) return false;
  return Array.isArray(f.headCD) && f.headCD.length === 2 && f.headCD.every(number) && list('towers', t => {
    if (!point(t) || t.x < 0 || t.x > worldWidth || t.y < 0 || t.y > fieldHeight(f) ||
        !lane(t.lane) || typeof t.id !== 'string' || !t.id || ids.has(t.id)) return false;
    ids.add(t.id);
    const bonusLane = f.bonusIds.indexOf(t.id);
    if (bonusLane !== -1 && (t.model !== 0 || t.lane !== bonusLane || !roadsAt(f, t).includes(bonusLane))) return false;
    return (t.boost === undefined || number(t.boost) && t.boost >= 0 && t.boost <= 7) && integer(t.model, 0, 2) && integer(t.tier, 1, 3) && f.learned.includes(researchPages[t.model + 1][t.tier - 1].key) &&
      allNum(t, ['hp', 'cd']) && t.hp > 0 && t.hp <= tierHP[t.model][t.tier-1] && (t.disabled === undefined || number(t.disabled));
  }) && list('enemies', e => point(e) && (!e.hypnotized || (!['boss','motherboard'].includes(e.kind) && f.chuck?.remaining > 0)) && lane(e.lane) && Object.hasOwn(sheepStats, e.kind) && allNum(e, ['hp', 'max', 'id', 'wait', 'slow', 'flash', 'open']) && e.max > 0 && validSpecial(f,e,lane) && ['walk', 'recover', 'swing'].includes(e.phase)) && list('pending', s => lane(s.lane) && Object.hasOwn(sheepStats, s.kind) && number(s.at) &&
    (s.count === undefined || integer(s.count, 1, 1e9)) &&
    (s.x === undefined || number(s.x) && s.x >= gateX && s.x <= worldWidth) &&
    (s.relay === undefined || (integer(s.relay, 1, 5) && s.relay > f.held[s.lane] && validHordeKind(f.diff,s.kind)))) && list('shots', s => point(s) && allNum(s, ['vx', 'vy', 'life'])) && list('bales', b => point(b) && number(b.wait)) && list('effects', e => point(e) && allNum(e, ['life', 'tx', 'ty']) && typeof e.kind === 'string');
}
let saveReason = '',
  saved = null;
function readSave() {
  saved = null;
  let raw = memorySave;
  if (!sessionOnly) {
    try {
      raw = localStorage.getItem(SAVE);
    } catch {
      sessionOnly = true;
    }
  }
  saveReason = 'No checkpoint yet';
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    const f = data.field;
    if (integer(data.version, 1, 8)) {
      // Preserve purchases in both the profile and the checkpoint's own loadout.
      for (const keys of [data.profile?.learned, f?.learned]) {
        if (Array.isArray(keys) && keys.includes('damage0') && !keys.includes('tier2-0')) keys.push('tier2-0');
      }
      if (f) {
        delete f.income;
        if (f.event?.key === 'shortage') f.event = null;
      }
    }
    if (integer(data.version, 4, 11)) {
      // Old Tier III bundled both perks. Convert the saved run independently
      // so later purchases in the barn cannot change a resumed loadout.
      for (const owner of [data.profile, f]) {
        if (!owner) continue;
        const extra = owns(owner, 'damage0');
        owner.learned = owner.learned.filter(key => key !== 'damage0');
        if (owns(owner, 'tier3-0')) {
          for (const key of ['piercing0','flywheel0']) if (!owns(owner, key)) owner.learned.push(key);
        } else if (extra && owner === data.profile && integer(owner.parts, 0, 1e9)) {
          // Refund the retired standalone Extra Damage purchase once, to the bank only.
          owner.parts = Math.min(1e9, owner.parts + 10);
        }
      }
    }
    if (integer(data.version, 5, 13)) {
      if (data.version < 8) data.profile = {...newProfile(), ...data.profile};
      if (!validProfile(data.profile)) throw Error();
      profile = data.profile;
      if (f === null) return;
    } else if (data.version === 4) {
      // Retired split weapon ranks do not participate in shared research.
      const retained = keys => keys.filter(key => !['lead','rewind','steady','reset'].includes(key));
      data.profile.learned = retained(data.profile.learned);
      if (f) f.learned = retained(f.learned);
      if (!integer(data.profile?.parts, 0, 1e9) || !validResearch(data.profile.learned)) throw Error();
      profile = {...newProfile(), ...data.profile};
      if (f === null) return;
    } else if (integer(data.version, 1, 3)) {
      f.legacy = true;
      f.parts = 0;
      f.learned = ['blueprint0', 'blueprint1', 'blueprint2'];
      for (const t of f.towers) t.tier = 1;
    } else throw Error();
    if (data.version < 5) Object.assign(f, startingGear(f));
    if (data.version < 13) {
      f.bonusIds = f.held.map(() => null);
      if (f.scrap > scrapCap) {
        f.drops.push({x: f.player.x, y: f.player.y, value: f.scrap - scrapCap, age: 0});
        f.scrap = scrapCap;
      }
    }
    if (data.version < 6) f.laneKnockouts = 0;
    if (data.version < 7) f.fences = [];
    if (data.version < 10) f.lastHordeSpecial = 0;
    if (data.version === 10) delete f.lastCapture;
    // Preserve the defeat payout already earned in saves predating kill tracking.
    if (f.defenseKills === undefined) f.defenseKills = Math.ceil(f.parts * defeatRetention);
    // Older fields only tracked relay stuns. A stunned Daisy recovers at the post.
    if (f.hits === undefined) {
      f.hits = f.stun > 0 ? 0 : stat(f,'cardio');
      f.grace = 0;
      f.respawnAtBarn = false;
    }
    if (data.version < 8) {
      profile.guide = true;
      f.hordes = f.horde ? [{...f.horde, depth:f.held[f.horde.lane]+1}] : [];
      f.lastHorde = f.horde?.lane ?? -1;
      delete f.horde;
      f.outages = [];
      f.penalty = 0;
      for (const t of f.towers) t.hp += tierHP[t.model][t.tier-1] - towers[t.model].hp;
      fillHordes(f);
    }
    if (data.version === 1) {
      // Give old checkpoints repeatable roads and keep their progress and equipment.
      f.seed = 4210;
      if (!validField(f)) throw Error();
      for (const e of f.enemies) e.y = routeY(f, e.lane, e.x);
      for (const t of f.towers) {
        if (t.x > postX(0)) t.y += routeY(f, t.lane, t.x) - roadY(t.lane);
      }
      const lane = clamp(Math.round((f.player.y - roadY(0)) / 145), 0, f.diff + 1);
      f.player.y = clamp(f.player.y + routeY(f, lane, f.player.x) - roadY(lane), 28, fieldHeight(f) - 20);
    }
    if (!validField(f)) throw Error();
    if (motherboardActive(f) && !f.finished) {
      // Pre-override boss saves may still have ordinary waves scheduled.
      // Only Emergency Deployment queues Flocklings away from a relay.
      f.event = null;
      f.penalty = 0;
      f.pending = mainframe(f).circuits.includes(1) ? [] :
        f.pending.filter(s => s.kind === 'flockling' && !s.relay);
    }
    if (data.version < 9 && f.towers.length) {
      // Old junctions used the nearest road even when another road supplied
      // the ground. Assign the available slots in build order and keep excess.
      const existing = f.towers;
      f.towers = [];
      for (const t of existing) {
        const site = turretSite(f, t, t.model);
        if (site?.depth) t.lane = site.lane;
        f.towers.push(t);
      }
    }
    if (data.field.finished) {
      if (f.finished === 'victory') recordVictory(f.diff, f.time);
      saveReason = 'Last run ended in ' + data.field.finished;
      return;
    }
    saved = data.field;
    saveReason = levels[saved.diff] + ' · ' + saved.held.reduce((a, b) => a + b, 0) + ' relays powered';
  } catch {
    saveReason = 'Checkpoint unreadable';
  }
}
