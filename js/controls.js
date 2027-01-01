'use strict';

function use() {
  if (panel) return;
  if (mode === 'yard') {
    if (nearTombstone()) return openMemorial();
    if (nearCoffeeTable()) return $('coffee-link').click();
    const gate = closest(yard, gates, 47);
    if (gate === gates[0] || gate === gates[1]) enterHomeBase(gate === gates[1]);
    if (gate === gates[2]) settingsPanel();
  } else if (mode === 'barn') {
    const stop = barnStop();
    if (stop === bram) return talkToBram();
    dismissGreeting();
    if (stop === ledger) loreMenu();
    else if (stop === barnDoor) returnYard();
    else if (stop === battleBoard) battleMenu();
    else if (stop === blueprints) blueprintMenu();
    else if (stop === gramophone) musicPlayer();
    else if (dist(yard, hen) <= 65) cluck();
  } else if (mode === 'arena') arenaUse();else if (mode === 'field' && field.stun <= 0) {
    const o = fieldObject();
    if (!o) return;
    if (o.type === 'catch') {
      wound(field, o.spy, o.spy.hp, 'daisy');
      sfx('lock');
      return say('Saboteur caught · Cable safe.');
    }
    if (o.type === 'repair') {
      field.outages = field.outages.filter(p => p.lane !== o.lane || p.depth !== o.depth);
      sfx('lock');
      checkpoint();
      return say(roadName(o.lane) + ' ' + o.depth + ' back online.');
    }
    if (o.type === 'circuit') return overload(field,o.lane);
    if (o.type === 'fence') return fencePanel(o);
    if (o.type === 'barn') return barnPanel();
    if (o.type === 'post') return enterRelay(o.lane);
    if (done(field) < needed(field) || field.bossLane >= 0) return say(promptFor(o));
    const unfinished = done(field) < field.held.length;
    const warning = unfinished ? 'One road remains unpowered. Once you throw the lever, you can no longer capture relays.\n\n' : '';
    const assault = field.diff === 3 ? 'The Motherboard will override the flock. All sheep self-destruct without dropping Scrap. Waves stop. Seal the Orchard hatches to cut off reinforcements.' :
      'The Bellwether will advance down ' + roadName(o.lane) + ' road. Runners will still threaten the other lanes.';
    showPanel('Cellar lever', 'Disconnect the cellar?', warning + assault, [{
      label: 'Throw the lever',
      run: () => {
        closePanel();
        startBoss(o.lane);
      }
    }, {
      label: unfinished ? 'Keep exploring' : 'Leave lever',
      run: closePanel
    }], closePanel);
  }
}

$('opening').addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  audioStart();
  startOpeningLoad();
});
$('opening-entry').addEventListener('click', e => {
  if (e.detail === 0) {
    audioStart();
    startOpeningLoad();
  }
});

$('back').onclick = backPanel;
$('credits-back').onclick = leaveCredits;
$('memorial-prev').onclick = () => turnMemorialPage(-1);
$('memorial-picture').onclick = $('memorial-next').onclick = () => turnMemorialPage(1);
$('memorial-exit').onclick = closePanel;
$('memorial').oncancel = closePanel;

const gameKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyR', 'KeyB', 'KeyE', 'KeyQ', 'Escape', 'Enter']);
window.addEventListener('keydown', e => {
  audioStart();
  if (mode === 'opening') {
    if (e.metaKey || e.ctrlKey || e.altKey || ['Tab','Shift','Control','Alt','Meta'].includes(e.key)) return;
    e.preventDefault();
    if (!e.repeat) startOpeningLoad();
    return;
  }
  if (!gameKeys.has(e.code) || e.altKey || e.metaKey || e.ctrlKey) return;
  if (panel?.type === 'Memorial') {
    // Let the focused dialog button handle Enter and Space natively.
    if (!e.repeat && !blocked.has(e.code) && ['Enter','Space'].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat || blocked.has(e.code)) return;
    if (e.code === 'Escape') closePanel();
    if (e.code === 'ArrowLeft') turnMemorialPage(-1);
    if (e.code === 'ArrowRight') turnMemorialPage(1);
    return;
  }
  if (e.target.closest?.('.tools, #coffee-link') && ['Enter', 'Space'].includes(e.code)) return;
  if (mode === 'credits') {
    if (['Enter', 'Escape', 'Space'].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat && !blocked.has(e.code)) leaveCredits();
    }
    return;
  }
  e.preventDefault();
  if (e.repeat || blocked.has(e.code)) return;
  keys.add(e.code);
  yardGoal = null;
  if (panel) {
    const p = panel;
    const code = p.type === 'Gramophone' ? ({KeyW: 'ArrowUp', KeyS: 'ArrowDown', Space: 'Enter'}[e.code] || e.code) : e.code;
    if (p.tab && (code === 'ArrowLeft' || code === 'ArrowRight')) {
      const tabs = loreTabs(), step = code === 'ArrowRight' ? 1 : -1;
      return openLoreTab(tabs[(tabs.indexOf(p.tab) + step + tabs.length) % tabs.length]);
    }
    if (code === 'Escape') backPanel();else if (code === 'Enter') choose();else if (code === 'ArrowDown' || code === 'ArrowUp') {
      p.pinned = false;
      p.sel = (p.sel + (code === 'ArrowUp' ? -1 : 1) + p.rows.length) % p.rows.length;
      paintPanel();
      updateChrome();
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') p.rows[p.sel].adjust?.(e.code === 'ArrowRight' ? 1 : -1);
    return;
  }
  if (mode === 'title') {
    if (e.code === 'Enter') {
      yard = {
        x: 495,
        y: 291
      };
      switchMode('yard');
      syncMusic();
    }
    return;
  }
  if (mode === 'barn' && speech && !speech.idle) {
    if (e.code === 'Escape') return dismissGreeting();
    if (e.code === 'Enter') return talkToBram();
  }
  if (mode === 'field' || mode === 'arena') {
    if (e.code.startsWith('Shift')) return dash();
    if (e.code === 'KeyC') return ability('chuck');
    if (e.code === 'KeyR') return ability('overclock');
    if (previewAbility) {
      if (['Escape','KeyQ'].includes(e.code)) { previewAbility = ''; return; }
      if (['Enter','Space'].includes(e.code)) return ability(previewAbility);
      if (['KeyB','KeyE'].includes(e.code)) previewAbility = '';
    }
  }
  if (mode === 'barn' && e.code === 'Escape') {
    returnYard();
    return;
  }
  if (e.code === 'Escape' && (mode === 'field' || mode === 'arena')) {
    pauseGame();
    return;
  }
  if (mode === 'field' && e.code === 'KeyB' && field.stun <= 0) {
    buildPanel();
    return;
  }
  if (e.code === 'KeyE') {
    use();
    return;
  }
  if (mode === 'arena' && e.code === 'KeyQ') {
    cancelCable();
    return;
  }
  if (mode === 'field' || mode === 'arena') {
    const state = mode === 'field' ? field : arena;
    if (e.code.startsWith('Arrow')) {
      chuckAim = null;
      aimInput = 'keys';
      aim(state.player);
    }
    if (e.code === 'Space') fire(state);
  }
});
window.addEventListener('keyup', e => {
  keys.delete(e.code);
  blocked.delete(e.code);
});
function pointerAt(e) {
  const b = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - b.left) * canvas.width / b.width + viewOrigin.x,
    y: (e.clientY - b.top) * canvas.height / b.height + viewOrigin.y
  };
}
canvas.addEventListener('pointermove', e => {
  if (fireStick.id !== null || (firePointer !== null || e.pointerType === 'touch') && e.pointerId !== firePointer) return;
  pointer = pointerAt(e);
  canvas.style.cursor = mode === 'yard' && !panel &&
    (atYardObject(pointer, coffeeTable) || atYardObject(pointer, tombstone)) ? 'pointer' : '';
  if (!panel && (mode === 'field' || mode === 'arena') && e.pointerType !== 'touch') aimInput = 'mouse';
});
// Open on a completed click or tap, never on walking past the table or starting a drag.
let coffeePress = false;
canvas.addEventListener('click', e => {
  if (coffeePress && mode === 'yard' && !panel && atYardObject(pointerAt(e), coffeeTable)) $('coffee-link').click();
  coffeePress = false;
});
canvas.addEventListener('pointerdown', e => {
  coffeePress = false;
  if (e.button !== 0 || panel || firePointer !== null || fireStick.id !== null) return;
  audioStart();
  document.activeElement?.blur?.();
  pointer = pointerAt(e);
  if (mode === 'barn') {
    const stop = activeBarnStations().find(s => Math.abs(pointer.x - s.x) <= s.width / 2 && pointer.y >= s.y - s.height && pointer.y <= s.y + 6);
    if (speech && !speech.idle && (stop === bram || pointer.x >= 110 && pointer.x <= 445 && pointer.y <= 105)) return talkToBram();
    dismissGreeting();
    if (!stop && Math.abs(pointer.x - hen.x) <= 25 && Math.abs(pointer.y - hen.y + 15) <= 23) {
      cluck();
      return;
    }
    yardGoal = stop ? {...barnApproach(stop), gate: true} : {
      x: clamp(pointer.x, 156, W - 156), y: clamp(pointer.y, barnDoor.y, 386)
    };
    return;
  }
  if (mode === 'title') {
    yard = {
      x: 495,
      y: 291
    };
    switchMode('yard');
    syncMusic();
    return;
  }
  if (mode === 'yard') {
    if (atYardObject(pointer, tombstone)) return yardGoal = memorialApproach;
    if (atYardObject(pointer, coffeeTable)) {
      coffeePress = true;
      yardGoal = null;
      return;
    }
    if (onYardRoad(pointer.y)) {
      if (pointer.x >= W - 100) return yardGoal = creditsPath;
      if (pointer.x <= 80) return yardGoal = {x: 0, y: 250};
    }
    const gate = gates.find(o => Math.abs(pointer.x - o.x) < 66 && pointer.y >= o.y - 94 && pointer.y <= o.y + 15);
    yardGoal = gate ? {
      x: gate.x,
      y: gate.y + 15,
      gate: true
    } : {
      x: clamp(pointer.x, 63, W - 63),
      y: clamp(pointer.y, 162, H - 29)
    };
    return;
  }
  if (mode === 'field' && (!touchUI || pointer.y < canvas.height - overviewHeight) || mode === 'arena' && inArena(pointer)) {
    if (previewAbility) {
      if (touchUI && previewAbility === 'chuck') {
        const c = camera();
        chuckAim = {x: clamp(pointer.x + c.x,0,worldWidth), y: clamp(pointer.y + c.y,0,fieldHeight(field))};
      } else {
        aimInput = 'mouse';
        ability(previewAbility);
      }
      return;
    }
    aimInput = 'mouse';
    firePointer = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);
    fire(mode === 'field' ? field : arena);
  }
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, e => {
  if (firePointer === e.pointerId) firePointer = null;
});
function focusLost() {
  openingLastFrame = null;
  if (needsFocus) return;
  needsFocus = true;
  $('credits-roll').style.animationPlayState = 'paused';
  clearInputs();
  blocked.clear();
  yardGoal = null;
  if (!panel && (mode === 'field' || mode === 'arena')) pauseGame();
  syncMusic();
  if (cluckSound) cluckSound.pause();
  if (audioCtx?.state === 'running') audioCtx.suspend().catch(() => {});
  audioActive = false;
}
function focusBack() {
  if (document.hidden) return;
  needsFocus = false;
  $('credits-roll').style.animationPlayState = 'running';
  clearInputs();
  blocked.clear();
  if (audioCtx) audioStart();
  syncMusic();
}
window.addEventListener('blur', focusLost);
window.addEventListener('focus', focusBack);
document.addEventListener('visibilitychange', () => document.hidden ? focusLost() : focusBack());
$('sound').onclick = () => {
  audioStart();
  settings.mute = !settings.mute;
  storePrefs();
  if (panel?.type === 'Yard settings') settingsPanel(panel.sel);
  $('sound').blur();
};
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();else await document.body.requestFullscreen();
  } catch {
    say('Fullscreen is unavailable in this window.');
  } finally {
    $('full').blur();
  }
};
