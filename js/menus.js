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
  if (p?.type === 'Memorial') return paintMemorial();
  if ($('memorial').open) $('memorial').close();
  $('overlay').hidden = !p;
  if (!p) return;
  $('overlay').classList.toggle('build', !!p.site);
  $('overlay').classList.toggle('left', !!p.site && p.site.x - camera().x > canvas.width * (touchUI ? .5 : .55));
  $('overlay').classList.toggle('research', p.page !== undefined || !!p.market);
  $('overlay').classList.toggle('market', !!p.market);
  $('overlay').classList.toggle('ledger', !!p.ledger);
  $('overlay').classList.toggle('paused', p.type === 'Paused');
  $('overlay').classList.toggle('gramophone', p.type === 'Gramophone');
  $('overlay').classList.toggle('battle-board', p.type === 'Home barn');
  $('ledger-tabs').hidden = !p.tab;
  if (p.tab) {
    const labels = {bram:'Bram', sheep:profile.bossUnread ? 'Sheep ●' : 'Sheep', how:'How To'};
    $('ledger-tabs').replaceChildren(...loreTabs().map(tab => {
      const button = document.createElement('button');
      button.id = 'tab-' + tab;
      button.textContent = labels[tab];
      button.onclick = () => openLoreTab(tab);
      button.setAttribute('aria-pressed', String(p.tab === tab));
      return button;
    }));
  }
  $('field-portrait').hidden = !p.portraitKind;
  if (p.portraitKind) drawSheepPortrait(p.portraitKind);
  $('panelType').textContent = p.type;
  $('panelTitle').textContent = p.title;
  $('panelText').textContent = p.body;
  if (touchUI && p.type === 'Build turret') {
    const spec = towerSpec(field.learned, p.rows[p.sel].model, 1);
    $('panelText').textContent = p.rows[p.sel].reason || (p.rows[p.sel].bonusLane !== undefined ?
      'Free Tier I · Uses no slot. One per completed road.' :
      spec.attack + ' Range ' + spec.range + ' · ' + spec.damage + ' damage · ' + field.scrap + ' Scrap available.');
  }
  $('confirm').hidden = !p.market && p.page === undefined && !(touchUI && p.type === 'Build turret');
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
      if (p.pinned || e.pointerType === 'touch' || touchUI && !$('confirm').hidden || panel !== p || i === p.sel || (!e.movementX && !e.movementY)) return;
      p.sel = i;
      describeResearch();
      for (const [idx, el] of [...$('choices').children].entries()) el.classList.toggle('sel', idx === i);
    };
    b.onclick = e => {
      p.sel = i;
      if (!$('confirm').hidden) {
        p.pinned = true;
        for (const [idx, el] of [...$('choices').children].entries()) el.classList.toggle('sel', idx === i);
        describeResearch();
        if (p.type === 'Build turret') paintPanel();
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
  if (selected && !p.portraitKind && (!touchUI || p.market || p.page !== undefined)) selected.scrollIntoView({block: 'nearest'});
}
function choose() {
  const r = panel.rows[panel.sel];
  if (r.reason) {
    sfx('reject');
    if (panel.market || panel.page !== undefined || panel.tower) return;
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
  if (mode === 'arena') field.dashTime = 0;
  if (field && !field.finished) checkpoint();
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
  if (!profile.guide) saveOnEntry = true;
  profile.guide = true;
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
  const hint = profile.learned.includes('adapter') ? 'Your Field Adapter enables short-range lane shots.' :
    bramAvailable() ? 'Shoot inside relays. Buy the Field Adapter Gun from Bram for lane fire.' :
    'Shoot inside relays. Use turrets to defend the roads.';
  const buildHint = touchUI ? ' Drag Move to walk. Tap Build on green ground to place a Seed Spitter.' : ' Press B on powered ground to build a Seed Spitter.';
  const economy = 'Walk over drops for ' + killScrap + ' Scrap per kill or ' + hordeScrap + ' per Horde sheep. Capture a ◆ relay in time for +' + hordeBonus + ' Scrap.';
  const relayHint = 'Relays start at 25 Scrap. The barn has 4 turret outlets. Most posts have 1. Gerald wired 2 motors each at the sorting gate (3) and cellar dock (5), so both have 2 outlets. Relay 3 earns a bonus Part and pushes waves back.';
  const roadHint = [
    'Two roads meet at the barn gate. Hordes gain a special every 2 minutes from 2:00.',
    'Three roads cross. Hordes gain a special at 2:00 and every 90 seconds after.',
    'Four roads, two Horde clocks. From 2:00, one Horde per 30 seconds can send specials. All four slots turn special by 5:00.',
    'Five roads. Finish two to face three Hordes at once. From 2:00 every Horde gains a special each minute. Watch for OCD countermeasures.'
  ][diff];
  const objective = 'Rewire all five relays on ' + needed({diff}) + ' ' + (diff ? 'lanes' : 'lane') +
    ' to unlock the cellar lever.';
  showPanel('Pre-level', 'The flock is coming', [
    'Since Gerald died, his cellar computer has taken control of the flock.',
    roadHint + buildHint, hint, economy, relayHint, objective,
    'If the farm falls, keep half your Parts rounded up. Each lane sheep Daisy or a turret helped defeat secures one Part toward that limit.'
  ].join(' '), [{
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
  const rows = levels.slice(0, owns(profile, 'chaos') ? 4 : 3).map((label, diff) => ({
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
  const songs = Object.entries(musicTracks).filter(([song]) => song !== 'motherboard' || unlocked(3));
  const rows = songs.map(([song, {title}]) => {
    if (song === 'chaos' && !unlocked(3)) {
      const reason = profile.eligible
        ? 'Buy ' + chaos.name + ' for ' + chaos.cost + ' Parts at Bram’s Black Market.'
        : bramAvailable() ? 'Win Hard with all 20 relays powered, then visit Bram’s Black Market.' :
          'Win Hard with all 20 relays powered.';
      return {label: '???', locked: true, reason};
    }
    return {label: title, song, run: () => selectSong(panel.song === song ? '' : song)};
  });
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
const purchaseHint = 'Applies to new runs on every difficulty. Resume keeps your original loadout.';
function buy(item) {
  if ((item === chaos && !profile.eligible) || owns(profile,item.key) || profile.parts < item.cost ||
      (item.requires && !owns(profile,item.requires))) return false;
  profile.parts -= item.cost;
  profile.learned.push(item.key);
  if (item.key === 'monitor') archiveStory('monitor');
  if (equipment.includes(item)) queueStory('purchase');
  if (equipment.every(gear => owns(profile,gear.key))) queueStory('debt');
  checkpoint(saved);
  sfx('buy');
  return true;
}
function priceRow(item, refresh, market = false) {
  const known = owns(profile,item.key), missing = item.requires && !owns(profile,item.requires);
  const reason = item === chaos && !profile.eligible ? 'Win Hard with all four roads powered.' :
    known ? market ? (item.ranks.length ? 'Owned · Upgrade at Blueprints.' : 'Owned · No further upgrades.') : 'Already learned.' :
    missing ? equipment.some(gear => gear.key === item.requires) ? 'Visit Bram to buy this equipment.' :
      'Requires ' + researchByKey.get(item.requires).name + '.' :
    profile.parts < item.cost ? 'Need ' + (item.cost - profile.parts) + ' more Parts.' : '';
  return {label: item.name, item, reason,
    note: known ? market ? 'Owned' : 'Learned' : item.cost + ' Parts',
    run() {
      if (!buy(item)) return;
      if (item.key === 'monitor') {
        const [quote, title] = stories.monitor;
        showPanel('Bram · Heart Monitor', title, '“' + quote + '”\n\nNew Lore · ' + title,
          [{label: 'Back to the market', run: refresh}], refresh, {marketStory: true});
      } else refresh();
    }};
}
function marketMenu(sel = 0) {
  const stock = equipment.filter(item => !item.requires || owns(profile,item.requires));
  if (profile.eligible) stock.push(chaos);
  showPanel('Bram · ' + profile.parts + ' Parts banked', "Bram's Black Market", purchaseHint,
    stock.map((item, i) => priceRow(item, () => marketMenu(i), true)), closePanel, {sel, market: true});
}
function blueprintMenu(sel = 0) {
  const names = ['Daisy’s equipment', ...towers.map(t => t.name)];
  showPanel('Blueprints · ' + profile.parts + ' Parts banked', 'Farm research', purchaseHint, names.map((name, page) => {
    const items = researchPages[page];
    const count = items.filter(item => owns(profile,item.key)).length;
    return {label: name, note: count || !page ? count + '/' + items.length + (page ? ' learned' : ' owned') : 'Blueprint · ' + items[0].cost + ' Parts',
      run: () => page ? researchPanel(page) : equipmentMenu()};
  }), closePanel, {sel});
}
function equipmentSource(item) {
  if (!bramAvailable()) return '???';
  return item.requires && !owns(profile,item.requires) ? 'Needs blueprint' : 'Visit Bram';
}
function equipmentMenu(sel = 0) {
  showPanel('Blueprints · ' + profile.parts + ' Parts banked', 'Daisy’s equipment', purchaseHint,
    equipment.map((item,i) => ({
      label: item.name,
      note: !owns(profile,item.key) ? equipmentSource(item) : !item.ranks.length ? 'Owned' :
        item.ranks.filter(r => owns(profile,r.key)).length + '/' + item.ranks.length + ' learned',
      run: () => item.ranks.length ? researchPanel(0, 0, i) :
        showPanel('Daisy’s equipment', item.name, item.detail, [{
          label: 'Back to equipment', note: owns(profile,item.key) ? 'Fully equipped' : equipmentSource(item),
          run: () => equipmentMenu(i)
        }], () => equipmentMenu(i))
    })), () => blueprintMenu(), {sel});
}
function researchPanel(page, sel = 0, index = 0) {
  const gear = equipment[index];
  const items = page ? researchPages[page] : gear.ranks;
  const preview = !page && !owns(profile,gear.key);
  const unknown = preview && !bramAvailable();
  const rows = items.map((item, i) => unknown ?
    {label: item.name, item, note: '???', reason: 'Unlock method unknown.'} :
    priceRow(item, () => researchPanel(page, i, index)));
  showPanel('Blueprints · ' + profile.parts + ' Parts banked', page ? towers[page - 1].name : gear.name,
    !preview ? purchaseHint : unknown ? 'Preview only' : 'Preview only · Visit Bram to buy the ' + gear.name + '.',
    rows, () => page ? blueprintMenu(page) : equipmentMenu(index), {page, sel});
}
function describeResearch() {
  const {page, sel, rows, market} = panel;
  $('sample').hidden = !market && page === undefined && !panel.tower;
  $('portrait').hidden = !market;
  if (panel.tower) $('demo').hidden = false;
  if (!market && page === undefined) return;
  const {item, reason} = rows[sel];
  $('demo').hidden = !page;
  let detail = item.detail;
  if (market) {
    const worlds = item === chaos ? 'Battle Field' : item.both ? 'Lanes + relays' : 'Lanes';
    detail = worlds + ' · ' + detail + '\n' + item.remark;
    drawPortrait();
  } else if (page) {
    const model = page - 1, tier = item.tier || item.previewTier || 1;
    if (model && item.tier === 1 && bramAvailable() && !owns(profile,'socket' + model)) detail += ' Unlocks a ' + adapterCost + '-Part adapter at Bram’s shop.';
    // Locked previews include their prerequisites without granting them to the player.
    const learned = [...profile.learned];
    for (let key = item.key; key && !learned.includes(key); key = researchByKey.get(key).requires) learned.push(key);
    const spec = towerSpec(learned, model, tier);
    const currentTier = item.tier && !owns(profile,item.key) ? Math.max(1,tier-1) : tier;
    const current = towerSpec(profile.learned, model, currentTier);
    const change = (a,b) => a === b ? b : a + ' → ' + b;
    const damage = model === 0 && tier >= 2 ? spec.damage + ' × 2' : change(current.damage,spec.damage);
    detail += '\nRange ' + change(current.range,spec.range) + ' · ' + damage + ' damage · ' + change(current.hp,spec.hp) + ' HP';
    if (model === 0 && tier >= 2) detail += '\nAgainst armor · ' + spec.armorHit + ' per kernel';
    if (item.tier === 3) detail += '\n' + tierDefense[model];
    panel.demo = makeDemo(model, tier, learned);
    if (item.key === 'piercing0') panel.demo.enemies[0].kind = 'armored';
  } else {
    const gear = equipment.find(g => g.ranks.includes(item));
    const current = owns(profile,gear.key) ? 'Current · ' + item.format(stat(profile,item.id)) :
      (bramAvailable() ? 'After purchase · ' : 'Base · ') + item.format(stats.get(item.id)[0]);
    detail = current + '\n' + item.name + ' · ' + detail;
    if (item.id === 'voltage') detail += '\nAn 8 HP guard still takes two shots.';
  }
  $('sample').scrollTop = 0;
  $('detail').textContent = detail + '\n' + (reason || 'Buy for ' + item.cost + ' Parts.');
  $('confirm').disabled = !!reason;
  $('confirm').textContent = reason ? rows[sel].note : 'Buy · ' + item.cost + ' Parts';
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
    message = motherboardActive(field) ? deploymentStatus(field) :
      'Wave ' + field.wave + ' · ' + levels[field.diff] + '\n' + roster.join('\n');
  }
  message += '\nParts banked if the farm falls now · ' + defeatPayout(field) + ' of ' + field.parts;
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
  switchMode('result');
  const won = field.finished === 'victory';
  const next = field.diff < 2 && levels[field.diff + 1];
  const report = won ? (field.diff === 3 ?
    'The last drive stops spinning. Under the fan noise, Daisy hears Gerald’s voice. “That’s the last one, girl. Let them out.” All five gates swing open. Bram steps into the sun.\nThe Motherboard is recorded in Lore. A gold trophy awaits in the barn.' :
    'The Bellwether goes quiet. One sheep breaks formation to graze. Then the rest follow. ' +
    (next ? next + ' is open in the home barn.' : profile.eligible ? 'Hard cleared. Visit Bram’s Black Market.' : 'Hard cleared.')) + ' Field time ' + clockTime(field.time) +
    ' · ' + levels[field.diff] + ' personal best ' + clockTime(bestTimes.get(field.diff)) + '.' : '';
  const balance = field.parts + ' Parts carried · ' + field.deposit + ' banked · ' + (field.parts - field.deposit) + ' lost. Home balance · ' + profile.parts + ' Parts.';
  const defeat = (field.rescueDefeat ? 'Daisy’s rescue used the last of the farm’s HP.' : 'Gerald’s cellar keeps humming.') +
    ' You can keep ' + defeatPercent + ' of carried Parts, rounded up. Daisy and your turrets helped defeat ' +
    field.defenseKills + ' lane sheep, securing one Part each toward that limit.';
  showPanel('Run complete', won ? field.diff === 3 ? 'The last recording' : 'The flock is free' : 'The barn has fallen', (won ? report : defeat) + '\n' + balance, [{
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
  field.drops = [];
  recordResult(field);
  field.deposit = result === 'victory' ? field.parts : defeatPayout(field);
  profile.parts += field.deposit;
  if (result === 'victory') recordVictory(field.diff, field.time);
  checkpoint();
  saved = null;
  if (result === 'victory' && field.diff === 3) return startCredits();
  resultMenu();
}
function startCredits() {
  switchMode('credits');
  syncMusic();
}
function leaveCredits() {
  if (field?.finished) resultMenu();
  else returnYard();
}
