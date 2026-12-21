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
const levels = ['Easy', 'Medium', 'Hard'],
  depths = ['Pasture', 'Dry pasture', 'Desert', 'Dominion fringe', 'Cellar perimeter'];
let barnStations = [];
const resumeSign = {name: 'Resume', x: 207, y: 268};
const upgradeTable = {name: 'Upgrade Table', x: 718, y: 368};
const gramophone = {name: 'Gramophone', x: W - upgradeTable.x, y: upgradeTable.y};
const barnDoor = {x: W / 2, y: 154};
const barnStop = () => dist(yard, barnDoor) <= 48 ? barnDoor : closest(yard, barnStations, 48);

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
