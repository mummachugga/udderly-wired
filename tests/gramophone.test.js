'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('the gramophone plays every local track once and hands playback back to the barn', () => {
  const root = path.join(__dirname, '..');
  class Audio extends EventTarget {
    pause() { this.paused = true; }
    async play() { this.paused = false; }
    removeAttribute() { this.src = ''; }
    load() {}
  }
  const choices = {parentElement: {}};
  const element = {querySelector: () => ({}), setAttribute() {}, hasAttribute: () => true};
  const game = vm.createContext({
    Audio, document: {}, $: id => id === 'choices' ? choices : element,
    mode: 'barn', panel: null, field: null, levels: [], settings: {music: 5},
    clearInputs() {}, readSave() {}, requestAnimationFrame() {}, setText() {}, updateChrome() {}
  });
  for (const name of ['audio', 'menus', 'game']) {
    const filename = path.join(root, 'js', name + '.js');
    vm.runInContext(fs.readFileSync(filename, 'utf8'), game, {filename});
  }
  game.paintPanel = () => { choices.children = game.panel?.rows.map(() => element); };
  const music = vm.runInContext('music', game);
  const barn = music.src;
  assert.ok(music.loop);
  game.musicPlayer();
  assert.ok(music.paused);
  const songs = game.panel.rows.filter(row => row.song);
  const files = songs.map(row => {
    row.run();
    assert.equal(music.paused, false);
    assert.equal(music.loop, false);
    assert.equal(game.panel.song, row.song);
    return path.basename(music.src);
  });
  assert.deepEqual(Array.from(files).sort(), fs.readdirSync(path.join(root, 'music')).filter(f => f.endsWith('.mp3')).sort());
  music.dispatchEvent(new Event('ended'));
  assert.ok(music.paused && !game.panel.song);
  songs[0].run();
  songs[0].run();
  assert.ok(music.paused && !game.panel.song);
  music.error = {};
  songs[1].run();
  music.dispatchEvent(new Event('error'));
  assert.match(game.panel.body, /unavailable/);
  music.error = null;
  songs.find(row => row.song === 'jazz').run();
  game.backPanel();
  assert.equal(music.src, barn);
  assert.ok(music.loop && !music.paused);
});
