'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function barnAudio() {
  class Audio extends EventTarget {
    constructor(src = '') { super(); this.src = src; }
    set src(value) { this.source = value; this.currentTime = 0; this.paused = true; }
    get src() { return this.source; }
    pause() { this.paused = true; }
    async play() { this.paused = false; }
    removeAttribute() { this.src = ''; }
    load() {}
  }
  const choices = {parentElement: {}};
  const element = {querySelector: () => ({}), setAttribute() {}, hasAttribute: () => true};
  const game = vm.createContext({
    Audio, document: {}, $: id => id === 'choices' ? choices : element,
    mode: 'barn', panel: null, field: null, arena: null, levels: ['Easy', 'Medium', 'Hard', 'Udder Chaos'], needsFocus: false,
    speech: null, hen: {}, say() {}, bram: {}, barnStop: () => game.bram,
    clearInputs() {}, requestAnimationFrame() {}, setText() {}, updateChrome() {}
  });
  for (const name of ['research', 'story', 'save', 'audio', 'menus', 'game']) {
    const filename = path.join(root, 'js', name + '.js');
    vm.runInContext(fs.readFileSync(filename, 'utf8'), game, {filename});
  }
  game.paintPanel = () => { choices.children = game.panel?.rows.map(() => element); };
  game.settings = vm.runInContext('settings', game);
  vm.runInContext('profile.counts.defeats = 1', game);
  return {game, music: vm.runInContext('music', game), theme: () => vm.runInContext('bramMusic', game)};
}

test('Bram keeps one theme through the greeting and shop, then resumes the paused barn song', () => {
  const {game, music, theme} = barnAudio();
  music.currentTime = 17.25;
  game.talkToBram();
  const song = theme();
  assert.equal(song.src, './music/bram.mp3');
  assert.ok(music.paused && song.loop && !song.paused);
  song.currentTime = 2;
  game.tickBram(1);
  game.tickBram(.5);
  game.talkToBram();
  assert.ok(game.panel.market && music.paused);
  assert.equal(theme(), song);
  assert.equal(song.currentTime, 2);
  game.settings.mute = true;
  game.audioLevels();
  assert.ok(music.paused && song.paused);
  game.settings.mute = false;
  game.audioLevels();
  assert.ok(music.paused && !song.paused);
  assert.equal(song.volume, music.volume);
  game.backPanel();
  assert.ok(song.paused && !music.paused);
  assert.equal(music.currentTime, 17.25);
});

test('idle remarks leave jazz alone and walking away from Bram restores it', () => {
  const {game, music, theme} = barnAudio();
  music.currentTime = 8;
  game.speech = {idle: true, elapsed: 0};
  game.syncMusic();
  assert.ok(!theme() && !music.paused);
  game.talkToBram();
  const song = theme();
  game.barnStop = () => null;
  game.tickBram(.1);
  assert.ok(song.paused && !music.paused);
  assert.equal(music.currentTime, 8);
});

test('credits music respects mute and hands off to the yard or victory report', () => {
  const {game, music} = barnAudio();
  game.mode = 'credits';
  game.syncMusic();
  assert.equal(music.src, './music/credits.mp3');
  assert.ok(music.loop && !music.paused);
  game.settings.mute = true;
  game.audioLevels();
  assert.ok(music.paused);
  game.settings.mute = false;
  game.mode = 'yard';
  game.audioLevels();
  assert.equal(music.src, './music/main_theme_without_intro.mp3');
  game.field = {diff: 3, finished: 'victory'};
  game.mode = 'credits';
  game.syncMusic();
  assert.equal(music.src, './music/credits.mp3');
  game.mode = 'result';
  game.syncMusic();
  assert.equal(music.src, './music/level_complete.mp3');
  assert.ok(!music.loop && !music.paused);
});

test('Hard and Udder Chaos have distinct looping music that continues into relays', () => {
  const {game, music} = barnAudio();
  game.mode = 'field';
  game.field = {diff: 2};
  game.syncMusic();
  assert.equal(music.src, './music/hard.mp3');
  game.field = {diff: 3};
  game.syncMusic();
  assert.equal(music.src, './music/udder_chaos.mp3');
  assert.ok(music.loop && !music.paused);
  music.currentTime = 11;
  game.mode = 'arena';
  game.syncMusic();
  assert.equal(music.currentTime, 11);
});

test('the mystery track gives a clue without interrupting playback and unlocks with Bram’s purchase', () => {
  const {game, music} = barnAudio();
  game.musicPlayer();
  const slot = game.panel.rows.findIndex(row => row.song === 'hard') + 1;
  const mystery = game.panel.rows[slot];
  assert.equal(mystery.label, '???');
  assert.ok(mystery.locked && !mystery.song && !mystery.run);
  game.panel.rows[slot - 1].run();
  game.panel.sel = slot;
  game.choose();
  assert.match(game.panel.body, /Hard.*20 relays.*Bram/);
  assert.doesNotMatch(game.panel.body, /Udder Chaos/);
  assert.equal(music.src, './music/hard.mp3');
  assert.ok(!music.paused);
  game.backPanel();
  vm.runInContext('profile.eligible = true; profile.parts = chaos.cost', game);
  game.musicPlayer();
  game.panel.sel = slot;
  game.choose();
  assert.match(game.panel.body, /Udder Chaos.*30 Parts.*Bram/);
  assert.ok(music.paused);
  game.backPanel();
  game.marketMenu();
  game.panel.sel = game.panel.rows.findIndex(row => row.item.key === 'chaos');
  game.choose();
  game.backPanel();
  vm.runInContext('profile = newProfile(); readSave()', game);
  game.musicPlayer();
  assert.equal(game.panel.rows[slot].label, 'Udder Chaos');
  game.panel.sel = slot;
  game.choose();
  assert.equal(music.src, './music/udder_chaos.mp3');
  assert.ok(!music.loop && !music.paused);
});

test('the unlocked gramophone plays every local track once and hands playback back to the barn', () => {
  const {game, music} = barnAudio();
  vm.runInContext("profile.eligible = true; profile.learned.push('chaos')", game);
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
