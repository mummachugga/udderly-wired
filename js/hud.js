'use strict';

function promptFor(o) {
  if (!o) return '';
  if (o.type === 'catch') return 'Catch Saboteur';
  if (o.type === 'repair') return 'Reconnect ' + roadName(o.lane) + ' ' + o.depth;
  if (o.type === 'circuit') return 'Overload · ' + circuitNames[o.lane];
  if (o.type === 'barn') return 'Barn workshop';
  const lane = roadName(o.lane);
  if (o.type === 'fence') {
    const b = fenceAt(field, o.lane, o.depth);
    const count = laneFenceCount(field, o.lane), limit = fenceLimit(field);
    const action = b ? 'Fence · ' + b.hp + '/' + fenceHP + ' HP' :
      count >= limit ? 'Fence limit reached' : 'Build fence · ' + fenceCost + ' Scrap';
    return action + ' · ' + lane + ' ' + o.depth;
  }
  if (o.type === 'post') {
    const depth = field.held[o.lane] + 1;
    const reward = bonusRelay(depth) ? partsPerRelay + ' + 1 bonus' : partsPerRelay;
    return 'Rewire ' + lane + ' ' + depth + ' · ' + relayPrice(depth) + ' Scrap · ' + reward + ' Parts' +
      (markedRelay(field, o.lane, depth) ? ' · +' + hordeBonus + ' Scrap for stopping Horde' : '');
  }
  return field.bossLane >= 0 ? field.diff === 3 ? 'Final assault' : 'Bellwether active' : done(field) < needed(field) ? 'Cellar locked · ' + done(field) + '/' + needed(field) + ' lanes' : 'Disconnect cellar · ' + lane;
}

function relayAlerts(f) {
  const warnings = [];
  for (const e of f.enemies) if (e.hp > 0 && e.cutting) {
    warnings.push({lane:e.lane, depth:e.cutting, cut:true, color:'#ffae82',
      text:'✂ ' + roadName(e.lane) + ' ' + e.cutting + ' · ' + Math.ceil(e.wait) + 's'});
  }
  for (const o of f.outages) warnings.push({...o, color:'#ffce6e',
    text:roadName(o.lane) + ' ' + o.depth + ' offline · ' + Math.ceil(o.remaining) + 's'});
  return warnings;
}
function eventText(ev) {
  const [name,,hint] = countermeasures[ev.key];
  const where = ev.lanes.length ? ev.lanes.map(roadName).join(' + ') : hint;
  return name + (ev.active ? ' · ' : ' in ') + Math.ceil(ev.remaining) + 's · ' + where;
}
function setText(id, s) {
  if ($(id).textContent !== s) $(id).textContent = s;
}
function updateChrome() {
  if (mode === 'opening') return;
  if (mode === 'credits') {
    if (touchUI) touchScene();
    setText('guide', touchUI ? 'Scroll to read the credits.' :
      'Press Enter or Esc to ' + (field?.finished ? 'view the field report.' : 'return to the yard.'));
    if (chromeMode === 'credits') return;
    chromeMode = 'credits';
    $('credits').hidden = false;
    $('credits-scroll').scrollTop = 0;
    $('controls').replaceChildren();
    drawCreditCast();
    setText('location', 'Credits');
    setText('status', 'Rigg-Li Hatchery');
    setText('credits-back', field?.finished ? 'Field report' : 'Staging yard');
    setText('guideTitle', 'Controls');
    return;
  }
  if (chromeMode === 'credits') $('credits').hidden = true;
  const name = {
    yard: 'Staging yard',
    barn: 'Home barn',
    field: 'Battlefield',
    arena: 'Relay enclosure',
    title: 'Farm gate',
    result: 'Run complete'
  }[mode];
  setText('location', name);
  const status = mode === 'barn' ? profile.parts + ' Parts banked · ' + victories.size + (owns(profile,'chaos') ? '/4 cleared' : '/3 cleared') : mode === 'yard' ? saved ? 'Checkpoint · ' + levels[saved.diff] : saveReason : mode === 'title' ? 'Resting' : levels[field.diff] + ' · ' + field.held.length + ' lanes';
  setText('status', sessionOnly ? status + ' · Progress lasts for this session.' : status);
  let guide = '',
    tag = 'Yard guide';
  if (mode === 'yard') {
    const gate = closest(yard, gates, 47);
    guide = gate ? gate === gates[1] ? 'Press E to enter the home barn. ' + saveReason + '.' : 'Press E to open ' + gate.name + '.' : 'Walk up to a gate and press E, or click its sign.';
    if (nearCoffeeTable()) guide = 'Press E to buy me a coffee on Ko-fi (opens in a new tab).';
    if (nearTombstone()) guide = 'Press E at Gerald’s grave to read Daisy’s story.';
  } else if (mode === 'barn') {
    tag = 'Barn guide';
    const stop = barnStop();
    if (stop === barnDoor) guide = 'Press E to return to the staging yard.';
    else if (stop === battleBoard) guide = saved ? 'Press E to resume your checkpoint or choose a difficulty.' : 'Press E to choose a difficulty.';
    else if (stop === blueprints) guide = 'E · Spend banked Parts on Daisy and tower research.';
    else if (stop === bram) guide = speech && !speech.idle ? 'E · Continue     Esc · Leave conversation' : 'E · Talk to Bram and browse equipment.';
    else if (stop === ledger) guide = 'E · Read Daisy’s ledger.';
    else if (stop === gramophone) guide = 'Press E to listen to the soundtrack.';
    else guide = bramAvailable() ? 'Talk to Bram, visit Lore or choose a station. Press E in the spotlight or click to walk over.' :
      'Visit Battle Field to start a run. Press E in the spotlight or click to walk over.';
  } else if (mode === 'field') {
    tag = 'Field guide';
    const f = field,
      o = fieldObject(), bonus = !touchUI && bonusHint(f);
    if (f.respawnAtBarn) guide = 'Daisy returns to the barn in ' + f.stun.toFixed(1) + ' seconds.';
    else if (f.stun > 0) guide = 'Overloaded · ' + f.stun.toFixed(1) + ' seconds until Daisy can act.';
    else if (o) guide = 'E · ' + promptFor(o);
    else if (nearbyTower(f)) guide = 'B · Inspect or upgrade this tower.';
    else if (bonus) guide = bonus;
    else if (f.bossLane >= 0 && f.diff === 3) guide = 'Overload the glowing posts. Each road can disrupt one system.';
    else if (f.bossLane >= 0) guide = 'Protect the barn. The Bellwether takes extra damage when its vanes open.';
    else guide = placementIssue(f, f.player) || 'B · Build here. Rewire relays to the east to clear fog. Track sheep on the minimap.';
  } else if (mode === 'arena') {
    tag = 'Wiring guide';
    const a = arena,
      contest = a.leads.find(c => c.phase === 'contest');
    guide = a.lockdown ? 'Stay alive until the lockdown ends.' : contest ? a.guards.some(e => e.node === contest.to) ? 'Shoot the guards around socket ' + contest.to + ' to push the hostile cable back.' : 'Guards cleared. The friendly plug is latching.' : a.reel >= 0 ? 'Carry the plug to a bracketed socket. Press E to release, or Q to reel it in.' : 'Take a plug from the reel or a powered socket with E.';
  } else if (mode === 'title') {
    tag = 'Farm gate';
    guide = 'Press Enter to return to the yard.';
  } else {
    tag = 'Field report';
    guide = field.finished === 'victory' ? 'Server link disconnected.' : 'The farm has fallen.';
  }
  if (previewAbility) guide = (previewAbility === 'chuck' ? 'Aim with mouse or arrows · C to throw Chuck' : boostTargets(field).length + ' working turrets · R to boost') + ' · Esc to cancel';
  if (touchUI) guide = touchGuide(guide);
  if (!touchUI && (mode === 'field' || mode === 'arena')) {
    const gear = ['dash','chuck','overclock'].filter(k => owns(field,k) && (mode === 'field' || k === 'dash'))
      .map(k => ({dash:'Shift ', chuck:'C ', overclock:'R '}[k]) + abilityLabel(field,k));
    if (owns(field,'battery')) gear.push(batteryStatus(field));
    if (gear.length) setText('status', [status, ...gear, sessionOnly ? 'Session only' : ''].filter(Boolean).join(' · '));
  }
  if (panel?.type === 'Gramophone') guide = 'Choose a song to play it. Choose it again to stop.';
  if (panel?.type === 'Build turret') {
    const spec = towerSpec(field.learned, panel.rows[panel.sel].model, 1);
    guide = spec.attack + ' Range ' + spec.range + ' · ' + spec.damage + ' damage · ' +
      (panel.rows[panel.sel].bonusLane !== undefined ? 'Free · Uses no slot.' : spec.cost + ' Scrap.');
  }
  setText('guideTitle', tag);
  const showNotice = !panel && !previewAbility && noticeTime > 0;
  const talking = touchUI && speech && !speech.idle;
  setText('guide', showNotice ? (talking ? guide + ' · ' : '') + notice : guide);
  const help = panel ? 'panel' : mode;
  if (chromeMode === help) return;
  chromeMode = help;
  const bindings = help === 'panel' ? [['↑ ↓', 'Select'], ['Enter', 'Confirm'], ['Esc', 'Back']] : help === 'barn' ? [['WASD / Arrows', 'Move'], ['E', 'Interact'], ['Esc', 'Return to yard']] : help === 'yard' ? [['W A S D', 'Move'], ['↑ ↓ ← →', 'Move'], ['E', 'Interact']] : help === 'title' ? [['Enter', 'Return to yard']] : [
    ['W A S D', 'Move'],
    ...(help === 'arena' || zapper(field, false) ? [['Mouse / Arrows', 'Aim'], ['Click / Space', 'Fire']] : []),
    ['E', 'Interact'], help === 'arena' ? ['Q', 'Reel in'] : ['B', 'Build / upgrade'], ['Esc', 'Pause']
  ];
  $('controls').replaceChildren(...bindings.map(([key, action]) => {
    const b = document.createElement('span');
    b.className = 'binding';
    const k = document.createElement('kbd');
    k.textContent = key;
    b.append(k, document.createTextNode(action));
    return b;
  }));
}
