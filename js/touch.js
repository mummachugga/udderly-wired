'use strict';

const phone = matchMedia('(pointer: coarse), (max-width: 700px), (max-height: 500px) and (max-width: 1000px)');
let touchUI = phone.matches;
const viewOrigin = {x: 0, y: 0};
const shell = $('game-shell'), screenArea = canvas.parentElement;
const overviewHeight = 45;
$('full').disabled = !document.fullscreenEnabled;

function makeStick(id, shooting) {
  const pad = $(id), knob = pad.firstElementChild;
  const stick = {id: null, x: 0, y: 0, reset};
  let cx, cy, radius;
  function reset() {
    stick.id = null;
    stick.x = stick.y = 0;
    knob.style.transform = '';
    pad.classList.remove('active');
  }
  function drag(e) {
    if (e.pointerId !== stick.id) return;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    const scale = d < 5 ? 0 : 1 / Math.max(d, radius);
    stick.x = dx * scale;
    stick.y = dy * scale;
    knob.style.transform = 'translate(' + stick.x * radius + 'px,' + stick.y * radius + 'px)';
    if (shooting) aimInput = 'stick';
  }
  pad.addEventListener('pointerdown', e => {
    if (panel || e.button !== 0 || stick.id !== null || shooting && firePointer !== null) return;
    e.preventDefault();
    audioStart();
    const bounds = pad.getBoundingClientRect();
    cx = bounds.left + bounds.width / 2;
    cy = bounds.top + bounds.height / 2;
    radius = bounds.width * .28;
    stick.id = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    pad.classList.add('active');
    drag(e);
    if (shooting) fire(mode === 'field' ? field : arena);
  });
  pad.addEventListener('pointermove', drag);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pad.addEventListener(event, e => {
      if (stick.id === e.pointerId) reset();
    });
  }
  return stick;
}
const moveStick = makeStick('move-pad', false), fireStick = makeStick('fire-pad', true);

function resetTouch() {
  moveStick.reset();
  fireStick.reset();
  firePointer = null;
}

// Secondary touches don't generate clicks on every browser.
function actionButton(id, action) {
  const button = $(id);
  function press() {
    if (panel || button.disabled || (mode !== 'field' && mode !== 'arena')) return;
    action();
    updateChrome();
  }
  button.onpointerdown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    press();
  };
  button.onclick = e => {
    if (!e.detail) press();
  };
}
actionButton('pause', pauseGame);
actionButton('use', use);
actionButton('secondary', () => {
  if (mode === 'arena') cancelCable();
  else if (field.stun <= 0) buildPanel();
});

function resizeView() {
  let width = W, height = H;
  viewOrigin.x = viewOrigin.y = 0;
  if (touchUI && mode === 'arena') {
    width = box.w + 16;
    height = box.h + 16;
    viewOrigin.x = box.x - 8;
    viewOrigin.y = box.y - 8;
  } else if (touchUI && mode === 'field') {
    // On short landscape screens zoom in, keeping room below the roads for the map.
    height = clamp(Math.round(screenArea.clientHeight * 1.55), 344, H + overviewHeight);
    width = clamp(Math.round(height * screenArea.clientWidth / (screenArea.clientHeight || 1)), 480, W);
  }
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    canvas.style.setProperty('--aspect', width / height);
  }
  canvas.getContext('2d').setTransform(1, 0, 0, 1, -viewOrigin.x, -viewOrigin.y);
}
new ResizeObserver(() => {
  if (touchUI) resizeView();
}).observe(screenArea);

function setTouchUI(enabled) {
  touchUI = enabled;
  document.body.classList.toggle('touch', enabled);
  // The phone dialog needs the whole viewport, including space outside the canvas.
  (enabled ? shell : screenArea).append($('overlay'));
  canvas.setAttribute('aria-label', enabled ? 'Udderly Wired. Tap signs to travel. Drag Move and Fire in combat.' :
    'Udderly Wired game field. Walk with WASD. Press E near a gate to interact.');
  shell.dataset.scene = '';
  if (openingElapsed === null) setText('opening-entry', enabled ? 'Tap to play' : 'Click or press a key to enter the game');
  setText('back', enabled ? 'Back' : 'Esc Back');
  resetTouch();
  updateChrome();
  resizeView();
  if (panel) paintPanel();
}
setTouchUI(touchUI);
phone.addEventListener('change', () => setTouchUI(phone.matches));
window.addEventListener('pointerdown', e => {
  if (!touchUI && e.pointerType === 'touch') setTouchUI(true);
}, true);
window.addEventListener('resize', resetTouch);

function touchScene() {
  if (shell.dataset.scene === mode) return;
  shell.dataset.scene = mode;
  shell.classList.toggle('combat', mode === 'arena' || mode === 'field');
  const stops = mode === 'yard' ? gates : mode === 'barn' ? [...barnStations, barnDoor] : [];
  $('destinations').replaceChildren(...stops.map(stop => {
    const button = document.createElement('button');
    button.textContent = stop.name || 'Yard';
    if (stop.diff !== undefined && !unlocked(stop.diff)) button.className = 'locked';
    button.onclick = () => {
      if (!panel) yardGoal = {x: stop.x, y: stop.y + 12, gate: true};
    };
    return button;
  }));
  resizeView();
}

function touchGuide(guide) {
  touchScene();
  if (mode === 'yard') return 'Tap a sign or a button to walk there.';
  if (mode === 'barn') {
    const stop = barnStop();
    if (stop?.diff !== undefined) return guide;
    return 'Tap a difficulty, the Gramophone or the Upgrade Table.';
  }
  if (mode === 'title') return 'Tap to return to the yard.';
  const primary = $('use'), secondary = $('secondary');
  if (mode === 'field') {
    const f = field, o = fieldObject(), h = f.horde;
    setText('resources', 'Farm ' + Math.ceil(f.farm) + ' · Wall ' + Math.ceil(f.wall) + ' · Scrap ' + f.scrap + ' · Parts ' + f.parts);
    setText('threat', (shockWave(f.wave) ? '⚡ ' : '') + 'Wave ' + f.wave + ' in ' + Math.ceil(Math.max(0, f.nextWave)) + 's' +
      (h ? '  ·  Horde ' + roadName(h.lane) + ' ' + (f.held[h.lane] + 1) + ' in ' + Math.ceil(h.remaining) + 's' : f.bossLane >= 0 ? '  ·  Bellwether' : ''));
    primary.disabled = !o || f.stun > 0;
    secondary.disabled = f.stun > 0;
    setText('use', !o ? 'Use' : o.type === 'barn' ? 'Workshop' : o.type === 'post' ? 'Rewire\n' + relayPrice(f.held[o.lane] + 1) + ' Scrap' : 'Lever');
    setText('secondary', nearbyTower(f) ? 'Inspect' : 'Build');
    const locked = !zapper(f, false);
    $('fire-pad').classList.toggle('locked', locked);
    setText('fire-label', locked ? 'Locked' : 'Fire');
    if (f.stun > 0) return guide;
    if (o) return promptFor(o);
    if (nearbyTower(f)) return 'Tap Inspect to upgrade or build nearby.';
    if (f.bossLane < 0) return placementIssue(f, f.player) || 'Drag Move to walk. Build inside the green line. Follow a road east to a relay.';
  }
  if (mode === 'arena') {
    const a = arena, carrying = a.reel >= 0;
    primary.disabled = usableNode(a) < 0;
    secondary.disabled = !carrying;
    setText('use', carrying ? 'Release' : 'Take plug');
    setText('secondary', 'Reel in');
    $('fire-pad').classList.remove('locked');
    setText('fire-label', 'Fire');
    const contest = a.leads.some(c => c.phase === 'contest');
    const state = carrying ? 'Carrying' : contest ? 'Contested' : a.leads.some(c => c.phase === 'advance') ? 'Connecting' : a.leads.length ? 'Reeling in' : 'Ready';
    setText('hearts', '♥'.repeat(a.hits) + '♡'.repeat(3 - a.hits));
    $('hearts').setAttribute('aria-label', a.hits + ' of 3 hearts');
    setText('resources', roadName(a.lane) + ' ' + a.depth + '  ·  ' + a.links.length + '/' + (a.nodes.length - 1) + ' wired');
    setText('threat', state + '  ·  Zapper ' + (a.player.cd > 0 ? a.player.cd.toFixed(1) + 's' : 'ready'));
    if (contest) return guide;
    return carrying ? 'Carry the plug to a marked socket and tap Release.' : 'Take a plug at a lit socket. Drag Fire to aim and shoot.';
  }
  return guide;
}
