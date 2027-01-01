'use strict';

const phone = matchMedia('(pointer: coarse), (max-width: 700px), (max-height: 500px) and (max-width: 1000px)');
let touchUI = phone.matches;
const viewOrigin = {x: 0, y: 0};
const shell = $('game-shell'), screenArea = canvas.parentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
shell.classList.toggle('still-credits', reduceMotion.matches);
reduceMotion.addEventListener('change', e => shell.classList.toggle('still-credits', e.matches));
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
actionButton('dash', dash);
actionButton('chuck', () => ability('chuck'));
actionButton('overclock', () => ability('overclock'));
actionButton('use', () => previewAbility ? ability(previewAbility) : use());
actionButton('secondary', () => {
  if (previewAbility) previewAbility = '';
  else if (mode === 'arena') cancelCable();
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
  const stops = mode === 'yard' ? [...gates, creditsPath, tombstone, coffeeTable] : mode === 'barn' ? activeBarnStations() : [];
  $('destinations').replaceChildren(...stops.map(stop => {
    const button = document.createElement('button');
    button.textContent = stop.name;
    if (stop === coffeeTable) button.title = $('coffee-link').title;
    if (stop === bram) button.id = 'visit-bram';
    button.onclick = () => {
      if (panel) return;
      if (stop === coffeeTable) return $('coffee-link').click();
      if (stop === creditsPath) return yardGoal = creditsPath;
      if (stop === tombstone) return yardGoal = memorialApproach;
      if (speech && !speech.idle && stop === bram) return talkToBram();
      dismissGreeting();
      const target = mode === 'barn' ? barnApproach(stop) : {x: stop.x, y: stop.y + 12};
      yardGoal = {...target, gate: true};
    };
    return button;
  }));
  resizeView();
}

function touchGuide(guide) {
  touchScene();
  if (mode === 'yard') return 'Tap a sign or button. Ko-fi opens in a new tab.';
  if (mode === 'barn') {
    const talking = speech && !speech.idle;
    if (bramAvailable()) setText('visit-bram', !talking ? 'Bram' : speech.elapsed < 1 ? 'Show line' : speech.elapsed < 1.32 ? '…' : 'Continue ▸');
    return talking ? speech.text.slice(0, Math.floor(speech.text.length * speech.elapsed)) : 'Tap a station or its button to walk there.';
  }
  if (mode === 'title') return 'Tap to return to the yard.';
  const primary = $('use'), secondary = $('secondary');
  if (mode === 'field' || mode === 'arena') {
    const f = field, hp = (arena || f).hits, max = stat(f,'cardio');
    setText('hearts', '♥'.repeat(hp) + '♡'.repeat(max - hp));
    $('hearts').setAttribute('aria-label', hp + ' of ' + max + ' hearts');
    setText('battery', batteryStatus(f));
    const rescue = mode === 'field' ? nextRescue(f) : null;
    setText('rescue', rescue?.status ?? '');
    $('rescue').classList.toggle('lethal', !!rescue?.lethal);
    for (const key of ['dash','chuck','overclock']) {
      const button = $(key);
      button.hidden = !owns(f,key) || mode === 'arena' && key !== 'dash';
      if (button.hidden) continue;
      button.disabled = !!f.stun || (key === 'dash' ? !f.charges || !!f.dashTime : key === 'chuck' ? f.chuckSpent : !!f.boostCD);
      setText(key, abilityLabel(f,key));
    }
  }
  if (mode === 'field') {
    const f = field, o = fieldObject();
    const defenses = f.wall ? 'Wall ' + Math.ceil(f.wall) : 'Fences ' + f.fences.length;
    setText('resources', 'Farm ' + Math.ceil(f.farm) + ' · ' + defenses + ' · Scrap ' + f.scrap + '/' + scrapCap + ' · Parts ' + f.parts);
    const clocks = hordeWarnings(f).map(h => '◆ ' + hordeLabel(h) + ' ' + Math.ceil(h.remaining) + 's');
    const wave = motherboardActive(f) ? deploymentStatus(f) :
      (shockWave(f.wave) ? '⚡ ' : '') + 'Wave ' + f.wave + ' in ' + Math.ceil(Math.max(0, f.nextWave)) + 's';
    setText('threat', [wave,...clocks].join(' · ') + (clocks.length ? ' · Stop +' + hordeBonus : ''));
    primary.disabled = !o || f.stun > 0;
    secondary.disabled = f.stun > 0;
    setText('use', !o ? 'Use' : o.type === 'catch' ? 'Catch' : o.type === 'repair' ? 'Reconnect' : o.type === 'circuit' ? 'Overload' : o.type === 'barn' ? 'Workshop' : o.type === 'fence' ? 'Fence' :
      o.type === 'post' ? 'Rewire\n' + relayPrice(f.held[o.lane] + 1) + ' Scrap' : 'Lever');
    setText('secondary', nearbyTower(f) ? 'Inspect' : 'Build');
    const locked = !zapper(f, false);
    $('fire-pad').classList.toggle('locked', locked);
    setText('fire-label', locked ? 'Locked' : 'Fire');
    if (previewAbility) {
      primary.disabled = false;
      setText('use', previewAbility === 'chuck' ? 'Throw' : 'Boost');
      setText('secondary','Cancel');
      const count = boostTargets(f).length;
      return previewAbility === 'chuck' ? 'Tap the field to aim, then Throw.' : count + (count === 1 ? ' turret' : ' turrets') + ' in range. Tap Boost to activate.';
    }
    if (f.stun > 0) return guide;
    if (o) return promptFor(o);
    if (nearbyTower(f)) return 'Tap Inspect to upgrade or build nearby.';
    const bonus = bonusHint(f);
    if (bonus) return bonus;
    if (f.bossLane < 0) {
      const area = turretSite(f, f.player);
      return placementIssue(f, f.player, area) || area.name + ' · ' + area.count + '/' + area.limit + ' turrets. Tap Build on green ground.';
    }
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
    const state = a.lockdown ? 'Lockdown ' + a.lockdown.toFixed(1) + 's' : carrying ? 'Carrying' : contest ? 'Contested' : a.leads.some(c => c.phase === 'advance') ? 'Connecting' : a.leads.length ? 'Reeling in' : 'Ready';
    setText('resources', roadName(a.lane) + ' ' + a.depth + '  ·  ' + a.links.length + '/' + (a.nodes.length - 1) + ' wired');
    setText('threat', state + '  ·  Zapper ' + (a.player.cd > 0 ? a.player.cd.toFixed(1) + 's' : 'ready'));
    if (contest || a.lockdown) return guide;
    return carrying ? 'Carry the plug to a marked socket and tap Release.' : 'Take a plug at a lit socket. Drag Fire to aim and shoot.';
  }
  return guide;
}
