'use strict';

const $ = id => document.getElementById(id);
const canvas = $('game'),
  W = 990,
  H = 450,
  DT = 1 / 60;
let g = canvas.getContext('2d');
const clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const keys = new Set(),
  blocked = new Set();
let mode = 'opening',
  panel = null,
  field = null,
  arena = null,
  acc = 0,
  last = 0,
  firePointer = null,
  aimInput = 'keys',
  pointer = null;
let yard = {
    x: 495,
    y: 291
  },
  yardTime = 0,
  gateOpen = [0, 0, 0],
  fade = 0,
  notice = '',
  noticeTime = 0;

let yardFacing = 1, yardWalkDistance = 0;

const creditsPath = {name: 'Credits', x: W, y: 250};
const coffeeTable = {name: 'Buy me a coffee on Ko-fi ↗', x: 254, y: 412, width: 172, height: 114};
const tombstone = {name: 'Daisy’s story', x: 863, y: 392, width: 94, height: 88};
const memorialApproach = {x: tombstone.x - 70, y: tombstone.y + 8, gate: true};
function atYardObject(p, {x, y, width, height}, margin = 0) {
  return Math.abs(p.x - x) <= width / 2 + margin && p.y >= y - height - margin && p.y <= y + margin;
}
const nearCoffeeTable = () => atYardObject(yard, coffeeTable, 25);
const nearTombstone = () => atYardObject(yard, tombstone, 30);
const onYardRoad = y => y >= 205 && y <= 282;
const gates = [{
  x: 274,
  y: 184,
  name: 'New Game'
}, {
  x: 495,
  y: 184,
  name: 'Load Game'
}, {
  x: 716,
  y: 184,
  name: 'Settings'
}];
const levels = ['Easy', 'Medium', 'Hard', 'Udder Chaos'],
  depths = ['Pasture', 'Dry pasture', 'Desert', 'Dominion fringe', 'Cellar perimeter'];
const battleBoard = {name: 'Battle Field', x: 734, y: 204, width: 184, height: 122};
const blueprints = {name: 'Blueprints', x: 718, y: 346, width: 164, height: 70};
const gramophone = {name: 'Gramophone', x: W - blueprints.x, y: blueprints.y, width: 156, height: 88};
const barnDoor = {name: 'Yard', x: W / 2, y: 154, width: 90, height: 96};
const bram = {name: 'Bram', x: 256, y: 191, width: 170, height: 105};
const ledger = {name: 'Lore', x: 535, y: 283, width: 112, height: 63};
const barnStations = [battleBoard, bram, gramophone, blueprints, ledger, barnDoor];
const startingStations = barnStations.filter(stop => stop !== bram);
const activeBarnStations = () => bramAvailable() ? barnStations : startingStations;
let speech = null, previewAbility = '', chuckAim = null;
const barnStop = () => closest(yard, activeBarnStations(), 48);
const barnApproach = stop => ({x: stop.x, y: stop.y + 39});

let chromeMode = '',
  yardGoal = null,
  chromeTimer = 0,
  needsFocus = false;

function clearInputs() {
  for (const k of keys) blocked.add(k);
  keys.clear();
  resetTouch();
  acc = 0;
  last = 0;
}
function switchMode(next) {
  clearInputs();
  yardGoal = null;
  speech = null;
  previewAbility = '';
  mode = next;
  notice = '';
  noticeTime = 0;
  updateChrome();
}
function say(s) {
  notice = s;
  noticeTime = 3;
  updateChrome();
}

function seeded(seed) {
  let n = seed | 0;
  return () => {
    n = Math.imul(n, 1664525) + 1013904223 | 0;
    return (n >>> 0) / 4294967296;
  };
}

function closest(p, items, r) {
  let best = null;
  for (const o of items) {
    const n = dist(p, o);
    if (n <= r) {
      best = o;
      r = n;
    }
  }
  return best;
}

function stepTo(p, x, y, speed, dt) {
  const dx = x - p.x,
    dy = y - p.y,
    n = Math.hypot(dx, dy);
  if (n) {
    const k = Math.min(1, speed * dt / n);
    p.x += dx * k;
    p.y += dy * k;
  }
}
