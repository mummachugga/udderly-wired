'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function barnGame() {
  const element = {addEventListener() {}, getContext() {}, querySelector: () => ({})};
  const game = vm.createContext({
    document: {...element, getElementById: () => element}, window: element,
    structuredClone, touchUI: false, resetTouch() {}, updateChrome() {}, syncMusic() {}, sfx() {}, playCluck() {}
  });
  for (const name of ['core', 'research', 'story', 'abilities', 'player', 'field','assault','motherboard','guide', 'save', 'menus', 'hen', 'controls']) {
    const filename = path.join(__dirname, '..', 'js', name + '.js');
    vm.runInContext(fs.readFileSync(filename, 'utf8'), game, {filename});
  }
  game.paintPanel = () => {};
  return code => vm.runInContext(code, game);
}

test('the coffee table uses the credits link only when Daisy interacts nearby in the yard', () => {
  const run = barnGame();
  run(`let visits = 0;
    document.getElementById = id => id === 'coffee-link' ? {click: () => visits++} : null;
    switchMode('yard'); use();
    yard = {x:coffeeTable.x, y:coffeeTable.y + 6};`);
  assert.equal(run('visits'), 0);
  run('use()');
  assert.equal(run('visits'), 1);
  assert.ok(run("mode === 'yard' && !panel"));
  run("panel = {}; use(); panel = null; switchMode('barn'); use()");
  assert.equal(run('visits'), 1);
});

test('the hen wanders, stops, pecks and calls while staying on the barn floor', () => {
  const run = barnGame();
  run('enterHomeBase(); Math.random = seeded(147)');
  const seen = run(`(() => {
    const states = new Set();
    for (let i = 0; i < 60 * 300; i++) {
      tickHen(DT);
      if (!henFloor(hen.x, hen.y)) throw Error('Hen walked off the floor');
      if (hen.target) states.add(hen.facing);
      else if (hen.bubble) states.add('cluck');
      else if (hen.wait < hen.pecks * peckTime) states.add('peck');
      else states.add('idle');
    }
    return states;
  })()`);
  assert.deepEqual(new Set(seen), new Set([-1, 1, 'idle', 'peck', 'cluck']));
});

test('the hen responds up close without taking priority over a barn station', () => {
  const run = barnGame();
  run('enterHomeBase(); use()');
  assert.equal(run('hen.bubble'), 0);
  run('yard = {x: hen.x + 45, y: hen.y}; use()');
  assert.ok(run('hen.bubble > 0 && !panel'));
  run('tickHen(1); use()');
  assert.equal(run('hen.voice'), 1);
  run('yard = barnApproach(battleBoard); hen.x = yard.x; hen.y = yard.y; use()');
  assert.equal(run('panel.type'), 'Home barn');
});

test('the Battle Field board is the only run station and respects difficulty locks', () => {
  const run = barnGame();
  run('enterHomeBase()');
  assert.equal(run('barnStop()'), null);
  assert.deepEqual(Array.from(run('barnStations'), s => s.name), ['Battle Field', 'Bram', 'Gramophone', 'Blueprints', 'Lore', 'Yard']);
  assert.ok(run('barnStations.every(s => { yard = barnApproach(s); return barnStop() === s; })'));
  run('yard = barnApproach(battleBoard); use()');
  assert.deepEqual(Array.from(run('panel.rows'), r => r.label), ['Easy', 'Medium', 'Hard']);
  run('panel.sel = 1; choose()');
  assert.equal(run('panel.body'), 'Beat Easy to unlock Medium.');
  run('panel.sel = 0; choose(); choose()');
  assert.equal(run('field.diff'), 0);
  run("finish('victory'); choose()");
  assert.equal(run('barnStop().name'), 'Blueprints');
  assert.match(run('panel.type'), /^Blueprints/);
  run('closePanel(); yard = barnApproach(battleBoard); use()');
  assert.deepEqual(Array.from(run('panel.rows'), r => r.locked), [false, false, true]);
});

test('backing out of a new run keeps the checkpoint available at Battle Field', () => {
  const run = barnGame();
  run('enterBattlefield(newField(0)); field.parts = 9; leaveLevel(); enterHomeBase(true); use()');
  assert.equal(run('panel.rows[0].label'), 'Resume');
  run('panel.sel = 1; choose()');
  assert.equal(run('panel.title'), 'Resume or start over?');
  run('panel.sel = 1; choose()');
  assert.equal(run('panel.rows[0].label'), 'Enter the field');
  run('backPanel(); backPanel()');
  assert.equal(run('panel.rows[panel.sel].label'), 'Easy');
  run('panel.sel = 0; choose()');
  assert.equal(run('field.parts'), 9);
});
