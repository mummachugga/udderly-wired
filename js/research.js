'use strict';

const specialistCost = 35;
const towers = [{
  name: 'Seed Spitter',
  cost: 30,
  range: 145,
  period: .54,
  hp: 32
}, {
  name: 'Bale Lobber',
  cost: specialistCost,
  range: 202,
  period: 2.1,
  hp: 36
}, {
  name: 'Fence Coil',
  cost: specialistCost,
  range: 115,
  period: 1.15,
  hp: 28
}];
const partsPerRelay = 2, bonusInterval = 3, defeatRetention = .5;
const defeatPercent = Math.round(defeatRetention * 100) + '%';
const defeatPayout = f => Math.min(f.defenseKills, Math.ceil(f.parts * defeatRetention));
const bonusRelay = depth => depth % bonusInterval === 0;
const relayReward = depth => partsPerRelay + Number(bonusRelay(depth));
const tierNames = ['I', 'II', 'III'];
const upgradeCosts = [25, 40];
const towerPlans = [
  {costs: upgradeCosts, attacks: ['Single kernels target the leader.', 'Twin chutes fire two kernels for 4 damage per burst.', 'Heavier kernels deal 6 damage per burst.']},
  {costs: upgradeCosts, attacks: ['Delayed impacts splash a marked area.', 'Bound bales widen the splash radius from 40 to 55.', 'Twin bales lead moving sheep. Each keeps the 55 splash radius. Sheep in the overlap take both hits.']},
  {costs: upgradeCosts, attacks: ['Slowing arcs hit up to three sheep.', 'Twin masts chain through four sheep.', 'Copper windings extend the slow from 1.1 to 1.7 seconds.']}
];
const specialistModels = [1, 2], adapterCost = 6;
// Ranks share a prerequisite only within their own line. The same table drives
// the stat previews, the price of each rank and the combat values.
const equipment = [
  {key: 'adapter', name: 'Field Adapter Gun', cost: 4, both: true,
    detail: 'Shoot in lanes. Research improves both guns. Lane 3 damage / 0.90s / 100 reach. Relay 4 / 0.24s / 245.',
    remark: "“Gerald called it a fencing tool. Stand clear.”",
    lines: [
      ['voltage', 'High Voltage', [5,10], [3,4,5], n => n + ' lane · ' + (n + 1) + ' relay damage'],
      ['barrel', 'Extended Barrel', [4,8], [1,1.15,1.30], n => Math.round(100*n) + ' lane · ' + Math.round(244.8*n) + ' relay reach'],
      ['trigger', 'Hair Trigger', [5,10], [1,1.15,1.30], n => (.9/n).toFixed(3) + 's lane · ' + (.24/n).toFixed(3) + 's relay interval']
    ]},
  {key: 'dash', name: 'Dash', cost: 6, both: true,
    detail: 'Dash 70 units with 0.20s of protection. One charge every 5s.',
    remark: "“You could replace Dasher the Reindeer some day.”",
    lines: [
      ['quick','Quick Hooves',[5],[5,4], n => n + 's recharge'],
      ['stride','Extended Stride',[7],[.2,.25], n => (350*n) + ' units · ' + n + 's protected'],
      ['double','Double Down',[12],[1,2], n => n + (n === 1 ? ' charge' : ' charges')]
    ]},
  {key: 'magnet', name: 'Scrap Magnet', cost: 6,
    detail: 'Collect Scrap from 90 units away instead of 32.',
    remark: "“Trash seems to find its way to you.”",
    lines: [['pull','Stronger Pull',[4,8],[90,130,175], n => n + ' pickup radius']]},
  {key: 'goggles', name: 'Night Vision Goggles', cost: 6,
    detail: 'See 25% farther through fog, including on the minimap.',
    remark: "“Some things look better in the dark.”",
    lines: [['lens','Wide Lens',[4,8],[1.25,1.5,1.75], n => n + '× visibility']]},
  {key: 'monitor', name: 'Heart Monitor', cost: 8, both: true,
    detail: 'Start with four hearts. Research two more at Blueprints.',
    remark: "“Gerald wore this once. Worked perfectly until it didn’t.”",
    lines: [['cardio','Cardiovascular',[10,15],[4,5,6], n => n + ' hearts']]},
  {key: 'chuck', name: 'Chuck', cost: 10,
    detail: 'Throw once per run. Hypnotize ordinary sheep within 180 units for 8s.',
    remark: "Bram: “He’s agreed to this.”\nChuck: “Cluck?”\nBram: “Mostly.”",
    lines: [['loud','Loudmouth',[6,10],[180,230,340], n => n + ' hypnosis radius']]},
  {key: 'overclock', name: 'Overclock', cost: 12,
    detail: 'Nearby towers fire 50% faster. Radius 160 · 5s boost · 30s cooldown.',
    remark: "“Don’t mistake this for a normal clock, it can’t tell time.”",
    lines: [
      ['circuit','Wider Circuit',[5],[160,210], n => n + ' radius'],
      ['reserve','Reserve Capacitor',[8],[5,7], n => n + 's boost'],
      ['rapid','Rapid Reset',[10],[30,24], n => n + 's cooldown']
    ]},
  {key: 'battery', name: 'Emergency Battery', cost: 12, both: true,
    detail: 'Survive one lethal hit per run. Restore one heart with 2s protection.',
    remark: "“Make sure the battery is in the right way.”",
    lines: [
      ['cell','Extra Cell',[6],[1,2], n => n + (n === 1 ? ' heart restored' : ' hearts restored')],
      ['surge','Surge Protection',[8],[2,3], n => n + 's protection']
    ]},
  {key: 'insurance', name: 'Bovine Life Insurance', cost: 8,
    detail: 'Cover the first lane rescue each run. Later rescues cost 5, 10, then 15 farm HP each.',
    remark: "“Too bad Gerald didn’t have this.”",
    lines: [
      ['coverage', ['Extended Coverage', 'Premium Coverage'], [10,15], [1,2,3],
        n => n + (n === 1 ? ' free rescue' : ' free rescues') + ' per run']
    ]},
  {key: 'fencer', name: 'Fencer', cost: 10,
    detail: 'Raise the fence limit from 1 to 3 per lane. Each fence needs its own captured relay and 35 Scrap.',
    remark: '“Good fences make excellent delays.”',
    lines: []},
  ...specialistModels.map(model => ({
    key: 'socket' + model, name: towers[model].name + ' Adapter', cost: adapterCost,
    requires: 'blueprint' + model, lines: [],
    detail: 'Adds one ' + towers[model].name + ' slot at relays 2–5 on every road. Build for ' + towers[model].cost + ' Scrap.',
    remark: model === 1 ? '“Gerald’s feed motor can fling a bale halfway across the pasture.”' :
      '“I found the electric fence plug with my nose.”'
  }))
];
const chaos = {key: 'chaos', name: 'Udder Chaos', cost: 30, ranks: [], detail: 'Unlock five roads and the mystery track on the Gramophone. Capture all 25 relays to reach the cellar.', remark: "“You were never supposed to find this.”"};
const stats = new Map();
for (const item of equipment) {
  item.ranks = item.lines.flatMap(([id, name, costs, values, format]) => {
    stats.set(id, values);
    return costs.map((cost, i) => ({
      key: id + (i + 1), requires: i ? id + i : item.key, cost, id,
      name: Array.isArray(name) ? name[i] : name + (costs.length > 1 ? ' ' + tierNames[i] : ''),
      detail: format(values[i]) + ' → ' + format(values[i + 1]), format
    }));
  });
}
const owns = (f, key) => f.learned.includes(key);
function stat(f, id) {
  if (id === 'cardio' && !owns(f,'monitor')) return 3;
  const values = stats.get(id);
  for (let i = values.length - 1; i > 0; i--) if (owns(f, id + i)) return values[i];
  return values[0];
}
const researchPages = [
  equipment,
  ...towerPlans.map((plan, model) => {
    const blueprint = 'blueprint' + model;
    return [
      {key: blueprint, name: 'Blueprint', cost: model ? 6 : 0, tier: 1, detail: plan.attacks[0] + ' Build for ' + towers[model].cost + ' Scrap.'},
      ...plan.costs.map((cost, i) => ({
        key: 'tier' + (i + 2) + '-' + model, name: 'Tier ' + tierNames[i + 1], tier: i + 2,
        requires: i ? 'tier2-' + model : blueprint,
        cost: i ? (model === 0 ? 15 : 10) : 6,
        detail: plan.attacks[i + 1] + ' Upgrade for ' + cost + ' Scrap.' +
          (i === 0 ? ' Research adds 5 range to every tier of this turret.' : '')
      })),
      ...(model === 0 ? [
        {key: 'piercing0', name: 'Armor Piercing Rounds', requires: 'tier3-0', cost: 4, previewTier: 3,
          detail: 'Tier II and III kernels deal 2 damage each to Armored Sheep. Tier I still deals 1.'},
        {key: 'flywheel0', name: 'Flywheel', requires: 'piercing0', cost: 6, previewTier: 3,
          detail: 'Tier II and III fire faster as they track targets. The pause between bursts drops from 0.54s to 0.22s over 2.5s.'}
      ] : [
        {key: 'damage' + model, name: 'Extra damage', requires: blueprint, cost: 7,
          detail: '+1 damage per ' + (model === 1 ? 'impact' : 'sheep struck') + ' at every tier.'}
      ])
    ];
  })
];
const researchByKey = new Map([chaos, ...researchPages.flat(), ...equipment.flatMap(item => item.ranks)].map(item => [item.key, item]));
function newProfile() {
  return {parts: 0, learned: ['blueprint0'], counts: {field: 0, relay: 0, defeats: 0, throws: 0},
    pending: ['intro'], heard: [], lore: [], unread: [], eligible: false, guide: false, introductions: [], motherboard: false, bossUnread: false};
}
let profile = newProfile();
const tierHP = [[towers[0].hp,44,64], [towers[1].hp,50,72], [towers[2].hp,40,60]];
const tierDefense = ['−3 physical damage', 'Half EMP downtime', 'Half Shocker damage'];
function towerSpec(learned, model, tier) {
  const base = towers[model];
  const burst = model === 0 && tier >= 2;
  const damage = model === 0 ? (tier === 2 ? 2 : 3) :
    (model === 1 ? (tier === 3 ? 8 : 11) : 4) + Number(learned.includes('damage' + model));
  return {
    ...base,
    hp: tierHP[model][tier - 1],
    range: base.range + (learned.includes('tier2-' + model) ? 5 : 0),
    damage,
    armorHit: model === 0 ? (burst && learned.includes('piercing0') ? 2 : 1) : undefined,
    flywheel: burst && learned.includes('flywheel0'),
    radius: tier >= 2 ? 55 : 40,
    attack: towerPlans[model].attacks[tier - 1] + (tier === 3 ? ' ' + tierDefense[model] + '.' : '')
  };
}
function zapper(f, relay) {
  if (!relay && !f.legacy && !owns(f, 'adapter')) return null;
  const inside = relay || f.legacy;
  return {
    damage: stat(f, 'voltage') + Number(!!inside),
    period: (inside ? .24 : .9) / stat(f, 'trigger'),
    life: (inside ? .51 : 100 / 480) * stat(f, 'barrel')
  };
}
