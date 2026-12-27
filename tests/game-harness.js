'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function game() {
  const storage = new Map();
  const element = {getContext() {}, querySelector: () => ({}), addEventListener() {}};
  const ctx = vm.createContext({
    document: {...element, getElementById: () => element}, window: element,
    localStorage: {
      getItem: key => storage.get(key), setItem: (key, value) => storage.set(key,value),
      removeItem: key => storage.delete(key)
    },
    moveStick: {x:0, y:0}, fireStick: {id:null}, touchUI: false, structuredClone,
    sfx() {}, playCluck() {}, resetTouch() {}, syncMusic() {}, updateChrome() {},
    music: null, requestAnimationFrame() {}, audioLevels() {}, Audio: class { addEventListener() {} }
  });
  const run = source => vm.runInContext(source,ctx);
  for (const name of ['core','research','story','abilities','player','field','assault','motherboard','guide','arena','building','save','menus','hen','controls','game']) {
    const filename = path.join(__dirname,'..','js',name+'.js');
    vm.runInContext(fs.readFileSync(filename,'utf8'),ctx,{filename});
  }
  run(`paintPanel = () => {};
    // Exercise combat without pausing for first encounters. Guide tests reset this list.
    profile.introductions = Object.keys(flockGuide);
    Math.random = seeded(123);
    function start(diff=0) {enterBattlefield(newField(diff),true)}
    function frames(n) {for(let i=0;i<n;i++) tick(DT)}
    function gear(...keys) {profile.learned.push(...keys)}
    function hear() {yard=barnApproach(bram);use();frames(85);use();closePanel()}
    function reload() {readSave();resumeCheckpoint()}`);
  return run;
}

module.exports = game;
