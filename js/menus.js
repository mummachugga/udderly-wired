'use strict';

function showPanel(type, title, body, rows, back = null, opts = {}) {
  clearInputs();
  if (panel?.title !== title) $('overlay').querySelector('.modal').scrollTop = 0;
  panel = {
    type,
    title,
    body,
    rows,
    back,
    sel: 0,
    ...opts
  };
  paintPanel();
  syncMusic();
  updateChrome();
}

function paintPanel() {
  const p = panel;
  $('overlay').hidden = !p;
  if (!p) return;
  $('overlay').classList.toggle('build', !!p.site);
  $('overlay').classList.toggle('left', !!p.site && p.site.x - camera().x > canvas.width * (touchUI ? .5 : .55));
  $('overlay').classList.toggle('research', p.page !== undefined);
  $('overlay').classList.toggle('paused', p.type === 'Paused');
  $('overlay').classList.toggle('gramophone', p.type === 'Gramophone');
  $('overlay').classList.toggle('battle-board', p.type === 'Home barn');
  $('panelType').textContent = p.type;
  $('panelTitle').textContent = p.title;
  $('panelText').textContent = p.body;
  if (touchUI && p.type === 'Build turret') {
    const spec = towerSpec(field.learned, p.rows[p.sel].model, 1);
    $('panelText').textContent = p.rows[p.sel].reason || spec.attack + ' Range ' + spec.range + ' · ' + spec.damage + ' damage · ' + field.scrap + ' Scrap available.';
  }
  $('confirm').hidden = !touchUI || (p.page === undefined && p.type !== 'Build turret');
  if (!$('confirm').hidden) {
    $('confirm').disabled = !!p.rows[p.sel].reason;
    $('confirm').textContent = p.page === undefined ? 'Build' : 'Buy';
    $('confirm').onclick = choose;
  }
  $('choices').replaceChildren();
  p.rows.forEach((r, i) => {
    const b = document.createElement('button');
    b.className = 'choice' + (p.sel === i ? ' sel' : '') + (r.reason ? ' dim' : '');
    b.textContent = r.label;
    b.setAttribute('aria-disabled', String(!!r.reason));
    const side = document.createElement('span');
    if (r.song) {
      b.setAttribute('aria-pressed', String(r.song === p.song));
      side.setAttribute('aria-hidden', 'true');
    }
    if (r.locked) {
      side.className = 'locked';
      side.innerHTML = '<svg aria-hidden="true" width="14" height="16" viewBox="0 0 14 16" fill="currentColor"><path fill-rule="evenodd" d="M2 6V2h2V0h6v2h2v4h2v10H0V6zm2 0h6V2H4zm2 3v4h2V9z"/></svg>Locked';
      b.title = r.reason;
    } else side.textContent = r.note || '';
    b.append(side);
    if (r.adjust) side.className = 'volume';
    b.onpointermove = e => {
      if (e.pointerType === 'touch' || !$('confirm').hidden || panel !== p || i === p.sel || (!e.movementX && !e.movementY)) return;
      p.sel = i;
      describeResearch();
      for (const [idx, el] of [...$('choices').children].entries()) el.classList.toggle('sel', idx === i);
    };
    b.onclick = e => {
      p.sel = i;
      if (!$('confirm').hidden) {
        paintPanel();
        updateChrome();
      } else if (r.adjust && side.contains(e.target)) {
        const box = side.getBoundingClientRect();
        r.adjust(e.clientX < box.left + box.width / 2 ? -1 : 1);
      } else if (!touchUI || !r.adjust) choose();
    };
    $('choices').append(b);
  });
  describeResearch();
  const selected = $('choices').children[p.sel];
  if (!touchUI && selected) selected.scrollIntoView({block: 'nearest'});
}
function choose() {
  const r = panel.rows[panel.sel];
  if (r.reason) {
    sfx('reject');
    if (panel.page !== undefined || panel.tower) return;
    panel.body = r.reason;
    paintPanel();
  } else r.run();
}
function closePanel() {
  clearInputs();
  panel = null;
  paintPanel();
  syncMusic();
  updateChrome();
}
function backPanel() {
  const back = panel.back;
  if (back) back();else closePanel();
}
function leaveLevel() {
  if (mode === 'field' && !field.finished) checkpoint();
  field = null;
  arena = null;
}
function returnYard() {
  leaveLevel();
  yard = {
    x: 495,
    y: 291
  };
  readSave();
  switchMode('yard');
  closePanel();
}
function enterBattlefield(nextField, saveOnEntry = false) {
  field = nextField;
  if (saveOnEntry) checkpoint();
  arena = null;
  aimInput = 'keys';
  switchMode('field');
  closePanel();
}
function resumeCheckpoint() {
  enterBattlefield(structuredClone(saved));
}
function briefing(diff, back) {
  const hint = profile.learned.includes('adapter') ? 'Your Field adapter enables short-range lane shots.' : 'Shoot inside relays. Unlock lane fire in Blueprints at the home barn.';
  const buildHint = touchUI ? ' Drag Move to walk. Tap Build on green ground to place a Seed Spitter.' : ' Press B on powered ground to build a Seed Spitter.';
  const relayHint = 'Relays start at 25 Scrap. Capture relay ' + bonusInterval + ' for a bonus Part and a longer march for sheep on that road. Capture the relay marked with a diamond to stop a horde.';
  showPanel('Pre-level', 'The flock is coming', 'Since Gerald died, his cellar computer has taken control of the flock. ' + ['Two roads meet at the barn gate.', 'Three roads cross on their way to the barn gate.', 'Four roads merge, split, and meet again at the barn gate.'][diff] + buildHint + ' ' + hint + ' ' + relayHint + ' Rewire all five relays on ' + needed({
    diff
  }) + ' ' + (diff === 0 ? 'lane' : 'lanes') + ' to unlock the cellar lever.', [{
    label: 'Enter the field',
    note: levels[diff] + ' · ' + (diff + 2) + ' lanes',
    run: () => enterBattlefield(newField(diff), true)
  }], back);
}
function enterHomeBase(fromLoadGate = false) {
  readSave();
  yard = fromLoadGate && saved ? barnApproach(battleBoard) : {x: W / 2, y: 356};
  yardWalkDistance = 0;
  switchMode('barn');
  closePanel();
  if (fromLoadGate && !saved) say(saveReason + '. Visit Battle Field to start a run.');
}
function battleMenu(sel = 0) {
  const rows = levels.map((label, diff) => ({
    label,
    note: (victories.has(diff) ? '✓ Cleared · ' : '') + (diff + 2) + ' lanes',
    locked: !unlocked(diff),
    reason: unlocked(diff) ? '' : lockMessage(diff),
    run: () => selectDifficulty(diff)
  }));
  if (saved) rows.unshift({label: 'Resume', note: saveReason, run: resumeCheckpoint});
  showPanel('Home barn', battleBoard.name, saved ? 'Resume your checkpoint or choose a difficulty.' : 'Choose a difficulty.',
    rows, closePanel, {sel});
}
function selectDifficulty(diff) {
  if (!saved) return briefing(diff, () => battleMenu(diff));
  showPanel('Pre-level', 'Resume or start over?', saveReason + '. Starting a new run replaces your checkpoint and forfeits ' + saved.parts + ' carried Parts when you enter the field.', [{
    label: 'Resume checkpoint',
    note: levels[saved.diff],
    run: resumeCheckpoint
  }, {
    label: 'Start new run',
    note: levels[diff],
    run: () => briefing(diff, () => selectDifficulty(diff))
  }], () => battleMenu(diff + 1));
}
function musicPlayer() {
  const rows = Object.entries(musicTracks).map(([song, {title}]) => ({
    label: title, song, run: () => selectSong(panel.song === song ? '' : song)
  }));
  rows.push({label: 'Back to barn', note: '‹', run: closePanel});
  if (!$('sleeve').hasAttribute('src')) $('sleeve').src = $('opening-art').src;
  showPanel('Gramophone', 'Music Player', 'Choose a song', rows, closePanel, {song: ''});
  $('choices').parentElement.scrollTop = 0;
}
function selectSong(song, unavailable) {
  panel.song = song;
  panel.rows.forEach((row, i) => {
    if (row.song) $('choices').children[i].setAttribute('aria-pressed', String(row.song === song));
  });
  updateSongStatus(unavailable);
  syncMusic();
}
function updateSongStatus(unavailable) {
  const song = panel.song;
  const state = settings.mute || !settings.music ? 'Muted' : 'Playing';
  panel.body = unavailable ? musicTracks[unavailable].title + ' is unavailable' :
    song ? state + ' · ' + musicTracks[song].title : 'Choose a song';
  setText('panelText', panel.body);
}
function blueprintMenu(sel = 0) {
  const names = ['Daisy', ...towers.map(t => t.name)];
  const message = saved ? 'New research applies to your next run. Resume keeps your departure equipment.' :
    'Capture relays for Parts. Every third post on a lane pays a bonus. Bring home all on victory or ' + defeatPercent + ' on defeat.';
  showPanel('Blueprints · ' + profile.parts + ' Parts banked', 'Farm research', message, names.map((name, page) => {
    const items = researchPages[page];
    const count = items.filter(item => profile.learned.includes(item.key)).length;
    return {label: name, note: count || !page ? count + '/' + items.length + ' learned' : 'Blueprint · ' + items[0].cost + ' Parts',
      run: () => researchPanel(page)};
  }), closePanel, {sel});
}
function researchPanel(page, sel = 0) {
  const rows = researchPages[page].map((item, index) => {
    const known = profile.learned.includes(item.key);
    const missing = item.requires && !profile.learned.includes(item.requires);
    const reason = known ? 'Already learned.' : missing ? 'Requires ' + researchByKey.get(item.requires).name + '.' :
      profile.parts < item.cost ? 'Need ' + (item.cost - profile.parts) + ' more Parts.' : '';
    return {
      label: item.name, note: known ? 'Learned' : item.cost + ' Parts', locked: !known && missing, reason,
      run: () => {
        profile.parts -= item.cost;
        profile.learned.push(item.key);
        checkpoint(saved);
        sfx('buy');
        researchPanel(page, index);
      }
    };
  });
  showPanel('Blueprints · ' + profile.parts + ' Parts banked', page ? towers[page - 1].name : 'Daisy’s Fence Zapper',
    page ? 'Learn tiers here. Spend Scrap on each placed tower.' : 'The relay zapper works from the start. The Field adapter enables lane fire.',
    rows, () => blueprintMenu(page), {page, sel});
}
function describeResearch() {
  const {page, sel, rows} = panel;
  $('sample').hidden = page === undefined && !panel.tower;
  if (panel.tower) $('demo').hidden = false;
  if (page === undefined) return;
  const item = researchPages[page][sel];
  const model = page - 1;
  $('demo').hidden = !page;
  let detail = item.detail;
  if (page) {
    const tier = item.tier || 1;
    const learned = [...profile.learned, item.key];
    const spec = towerSpec(learned, model, tier);
    detail += '\nRange ' + spec.range + ' · ' + spec.damage + ' damage';
    panel.demo = makeDemo(model, tier, learned);
  }
  $('detail').textContent = detail + '\n' + (rows[sel].reason || 'Buy for ' + item.cost + ' Parts.');
}
function settingsPanel(sel = 0) {
  const adjust = (key, step) => {
    settings[key] = clamp(settings[key] + step, 0, 10);
    storePrefs();
    settingsPanel(key === 'effects' ? 0 : 1);
    if (key === 'effects') sfx('lock');
  };
  showPanel('Yard settings', 'Sound settings', touchUI ? 'Tap the arrows to adjust volume.' : 'Use ← and → to adjust volume. Enter confirms. Esc returns to the gate.', [...['effects', 'music'].map((key, i) => ({
    label: i ? 'Music volume' : 'Effects volume',
    note: '◀  ' + settings[key] * 10 + '%  ▶',
    run: closePanel,
    adjust: n => adjust(key, n)
  })), {
    label: 'Mute all audio',
    note: settings.mute ? 'On' : 'Off',
    run: () => {
      settings.mute = !settings.mute;
      storePrefs();
      settingsPanel(2);
    }
  }, {
    label: 'Back to yard',
    run: closePanel
  }], closePanel, {
    sel
  });
}

function pauseGame() {
  const relay = mode === 'arena';
  const note = relay ? 'Discard attempt' : 'Save checkpoint';
  let message = relay ? 'Leaving for home or the yard discards this wiring attempt. Resume from the home barn at the relay entrance.' :
    'Returning home or to the yard saves the battlefield. Choose Resume at the Battle Field board to continue here.';
  if (touchUI && !relay) {
    const plan = wavePlan(field);
    const lanes = [...new Set(plan.map(p => p.lane))];
    const roster = lanes.map(lane => waveOrigin(field, lane) + ' · ' + waveRoster(plan, lane));
    message = 'Wave ' + field.wave + ' · ' + levels[field.diff] + '\n' + roster.join('\n');
  }
  showPanel('Paused', relay ? 'Relay paused' : 'Field paused', message, [{
    label: 'Resume',
    run: closePanel
  }, {
    label: 'Return to Home',
    note,
    run: () => {
      leaveLevel();
      enterHomeBase(true);
    }
  }, {
    label: 'Return to Yard',
    note,
    run: returnYard
  }], closePanel);
}
function resultMenu() {
  const won = field.finished === 'victory';
  const next = levels[field.diff + 1];
  const report = won ? 'The Bellwether goes quiet. One sheep breaks formation to graze. Then the rest follow. ' +
    (next ? next + ' is open in the home barn.' : 'Hard cleared.') + ' Field time ' + clockTime(field.time) +
    ' · ' + levels[field.diff] + ' personal best ' + clockTime(bestTimes.get(field.diff)) + '.' : '';
  const balance = field.parts + ' Parts carried · ' + field.deposit + ' banked · ' + (field.parts - field.deposit) + ' lost. Home balance · ' + profile.parts + ' Parts.';
  const defeat = 'Gerald’s cellar keeps humming. You keep ' + defeatPercent + ' of carried Parts, rounded up.';
  showPanel('Run complete', won ? 'The flock is free' : 'The barn has fallen', (won ? report : defeat) + '\n' + balance, [{
    label: 'Visit Blueprints',
    run: () => {
      enterHomeBase();
      yard = barnApproach(blueprints);
      blueprintMenu();
    }
  }, {
    label: 'Home barn',
    run: enterHomeBase
  }, {
    label: 'Return to Yard',
    run: returnYard
  }], returnYard);
}
function finish(result) {
  if (field.finished) return;
  field.finished = result;
  field.deposit = result === 'victory' ? field.parts : Math.ceil(field.parts * defeatRetention);
  profile.parts += field.deposit;
  if (result === 'victory') recordVictory(field.diff, field.time);
  checkpoint();
  saved = null;
  switchMode('result');
  resultMenu();
  syncMusic();
}
