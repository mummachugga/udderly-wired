'use strict';

const towers = [{
  name: 'Seed Spitter',
  cost: 30,
  range: 145,
  period: .54,
  hp: 32
}, {
  name: 'Bale Lobber',
  cost: 45,
  range: 202,
  period: 2.1,
  hp: 36
}, {
  name: 'Fence Coil',
  cost: 50,
  range: 103,
  period: 1.15,
  hp: 28
}];
const partsPerRelay = 2, bonusInterval = 3, defeatRetention = .5;
const defeatPercent = Math.round(defeatRetention * 100) + '%';
const bonusRelay = depth => depth % bonusInterval === 0;
const relayReward = depth => partsPerRelay + Number(bonusRelay(depth));
const tierNames = ['I', 'II', 'III'];
const towerPlans = [
  {costs: [25, 40], attacks: ['Single kernels target the leader.', 'Twin chutes fire two kernels per burst.', 'A spinning flywheel accelerates sustained bursts.']},
  {costs: [35, 50], attacks: ['Delayed impacts splash a marked area.', 'Bound bales widen the splash radius from 40 to 55.', 'Twin bales hit adjacent patches along the road.']},
  {costs: [35, 50], attacks: ['Slowing arcs hit up to three sheep.', 'Twin masts chain through four sheep.', 'Copper windings extend the slow from 1.1 to 1.7 seconds.']}
];
const researchPages = [
  [
    {key: 'adapter', name: 'Field adapter', cost: 4, detail: 'Unlock lane shots · 3 damage every 0.90s · range 100.'},
    {key: 'lead', name: 'Long lead', cost: 6, requires: 'adapter', detail: 'Lane shot range increases from 100 to 115.'},
    {key: 'rewind', name: 'Rewound coil', cost: 8, requires: 'lead', detail: 'Lane shots deal 4 damage instead of 3.'},
    {key: 'steady', name: 'Steadier coil', cost: 4, detail: 'Relay shots travel 10% farther.'},
    {key: 'reset', name: 'Fast reset', cost: 8, requires: 'steady', detail: 'Relay firing interval drops from 0.24s to 0.21s.'}
  ],
  ...towerPlans.map((plan, model) => {
    const blueprint = 'blueprint' + model;
    return [
      {key: blueprint, name: 'Blueprint', cost: model ? 6 : 0, tier: 1, detail: plan.attacks[0] + ' Build for ' + towers[model].cost + ' Scrap.'},
      ...plan.costs.map((cost, i) => ({
        key: 'tier' + (i + 2) + '-' + model, name: 'Tier ' + tierNames[i + 1], tier: i + 2,
        requires: i ? 'tier2-' + model : blueprint, cost: i ? 10 : model ? 6 : 4,
        detail: plan.attacks[i + 1] + ' Upgrade for ' + cost + ' Scrap.'
      })),
      {key: 'range' + model, name: 'Longer reach', requires: blueprint, cost: 4, detail: '+5 targeting range at every tier.'},
      {key: 'damage' + model, name: 'Extra damage', requires: blueprint, cost: 7, detail: '+1 damage per ' + ['kernel', 'impact', 'sheep struck'][model] + ' at every tier.'}
    ];
  })
];
const researchByKey = new Map(researchPages.flat().map(item => [item.key, item]));
let profile = {parts: 0, learned: ['blueprint0']};
function towerSpec(learned, model, tier) {
  const base = towers[model];
  return {
    ...base,
    range: base.range + (learned.includes('range' + model) ? 5 : 0),
    damage: [3, tier === 3 ? 8 : 11, 4][model] + Number(learned.includes('damage' + model)),
    radius: tier === 2 ? 55 : 40,
    attack: towerPlans[model].attacks[tier - 1]
  };
}
function zapper(f, relay) {
  const learned = f.learned;
  if (relay || f.legacy) return {
    damage: 4, period: learned.includes('reset') ? .21 : .24,
    life: .51 * (learned.includes('steady') ? 1.1 : 1)
  };
  if (!learned.includes('adapter')) return null;
  return {damage: learned.includes('rewind') ? 4 : 3, period: .9, life: (learned.includes('lead') ? 115 : 100) / 480};
}
