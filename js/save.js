'use strict';

let settings = {
    effects: 7,
    music: 5,
    mute: false
  },
  sessionOnly = false,
  memorySave = null;
const SAVE = 'udderly-wired.field.v1',
  PREFS = 'udderly-wired.sound.v1';
const victories = new Set();
const winKey = diff => 'udderly-wired.victory.v1.' + levels[diff].toLowerCase();
const bestTimes = new Map();
const bestKey = diff => 'udderly-wired.field-best.v1.' + levels[diff].toLowerCase();
function clockTime(seconds) {
  const total = Math.round(seconds);
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}
const unlocked = diff => diff === 0 || victories.has(diff - 1) || victories.has(diff);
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
  memorySave = JSON.stringify({
    version: 7,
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
    Array.isArray(f.drops) && f.drops.every(d => point(d) && integer(d.value,2,1e9) &&
      d.value % 2 === 0 && number(d.age) && d.age >= 0);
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
function validField(f) {
  if (!f || !integer(f.diff, 0, 2) || !Array.isArray(f.held) || f.held.length !== f.diff + 2 || !f.held.every(d => integer(d, 0, 5))) return false;
  if (!validResearch(f.learned) || !validGear(f) || !validFences(f)) return false;
  if (!integer(f.hits, 0, stat(f,'cardio')) || !number(f.grace) || f.grace < 0 || f.grace > 3 ||
      typeof f.respawnAtBarn !== 'boolean' || (f.hits === 0) !== (f.stun > 0) ||
      (f.respawnAtBarn && !f.stun)) return false;
  if (!integer(f.parts, 0, 1e9) || !integer(f.laneKnockouts, 0, 1e9)) return false;
  if (f.shots?.length && !zapper(f, false)) return false;
  const lane = l => integer(l, 0, f.diff + 1),
    list = (k, fn) => Array.isArray(f[k]) && f[k].every(o => o && fn(o));
  if (!point(f.player) || !allNum(f.player, ['ax', 'ay', 'cd']) || !allNum(f, ['farm', 'wall', 'scrap', 'stun', 'nextWave', 'time', 'income']) || f.farm < 0 || f.farm > 100 || f.wall < 0 || f.wall > 40 || f.scrap < 0 || f.stun < 0 || f.stun > 5 || !integer(f.heads, 1, 2) || !integer(f.wave, 1, 1e9) || !integer(f.serial, 0, 1e12) || !integer(f.bossLane, -1, f.diff + 1) || !['', 'defeat', 'victory'].includes(f.finished)) return false;
  const ids = new Set();
  if (f.time < 0 || !integer(f.seed, 0, 0xffffffff)) return false;
  if (f.bossLane >= 0 || f.held.every(d => d === 5)) {
    if (f.horde !== null) return false;
  } else if (!f.horde || !lane(f.horde.lane) || f.held[f.horde.lane] === 5 ||
      !number(f.horde.remaining) || f.horde.remaining <= 0 || f.horde.remaining > hordeInterval[f.diff]) return false;
  return Array.isArray(f.headCD) && f.headCD.length === 2 && f.headCD.every(number) && list('towers', t => {
    if (!point(t) || t.x < 0 || t.x > worldWidth || t.y < 0 || t.y > fieldHeight(f) ||
        !lane(t.lane) || typeof t.id !== 'string' || !t.id || ids.has(t.id)) return false;
    ids.add(t.id);
    return (t.boost === undefined || number(t.boost) && t.boost >= 0 && t.boost <= 7) && integer(t.model, 0, 2) && integer(t.tier, 1, 3) && f.learned.includes(researchPages[t.model + 1][t.tier - 1].key) &&
      allNum(t, ['hp', 'cd']) && t.hp > 0 && t.hp <= towers[t.model].hp;
  }) && list('enemies', e => point(e) && (!e.hypnotized || (e.kind !== 'boss' && f.chuck?.remaining > 0)) && lane(e.lane) && Object.hasOwn(sheepStats, e.kind) && allNum(e, ['hp', 'max', 'id', 'wait', 'slow', 'flash', 'open']) && e.max > 0 && ['walk', 'recover', 'swing'].includes(e.phase)) && list('pending', s => lane(s.lane) && Object.hasOwn(sheepStats, s.kind) && number(s.at) &&
    (s.count === undefined || integer(s.count, 1, 1e9)) &&
    (s.relay === undefined || (integer(s.relay, 1, 5) && s.relay === f.held[s.lane] + 1 && s.kind === 'flockling'))) && list('shots', s => point(s) && allNum(s, ['vx', 'vy', 'life'])) && list('bales', b => point(b) && number(b.wait)) && list('effects', e => point(e) && allNum(e, ['life', 'tx', 'ty']) && typeof e.kind === 'string');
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
    if (integer(data.version, 5, 7)) {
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
    if (data.version < 6) f.laneKnockouts = 0;
    if (data.version < 7) f.fences = [];
    // Older fields only tracked relay stuns. A stunned Daisy recovers at the post.
    if (f.hits === undefined) {
      f.hits = f.stun > 0 ? 0 : stat(f,'cardio');
      f.grace = 0;
      f.respawnAtBarn = false;
    }
    if (data.version === 1 || data.version === 2) f.horde = nextHorde(f);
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
