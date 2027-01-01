'use strict';

function loreTabs() {
  const tabs = [];
  if (bramAvailable()) tabs.push('bram');
  if (profile.guide) tabs.push('sheep');
  tabs.push('how');
  return tabs;
}
function openLoreTab(tab) {
  if (tab === 'bram') loreMenu();
  else if (tab === 'sheep') guideMenu();
  else howToMenu();
}
function howToMenu(sel = 0) {
  const pages = [
    ['Capturing relays', 'Power a road',
      'Follow a road east to its next post. Press E or tap Rewire. The five posts cost 25, 35, 45, 55 and 65 Scrap. You only pay when you succeed.\n\n' +
      'The field pauses while you wire. Take a plug from the reel or a powered socket with E or Take plug. Carry it to a bracketed socket and use E or Release. Shoot the guards so the cable can latch. Use Q or Reel in to try another socket.\n\n' +
      'Power every socket and survive any lockdown. Each capture extends your build ground. Finish any extra roads before throwing the cellar lever.'],
    ['Building turrets', '4/1/1/2/1/2',
      'The barn has 4 slots shared by all roads. Beyond it, each road gets 1 / 1 / 2 / 1 / 2 slots. Relays 1, 2 and 4 have one each. Relays 3 and 5 have two each. Slots stay in their own section.\n\n' +
      'Stand inside the green boundary of a powered section. Leave space around posts and turrets. Press B or tap Build to place a turret at your feet. Near a turret, use Inspect and choose Build nearby.\n\n' +
      'At a junction, a regular turret uses the nearest powered road with a suitable slot. Destroyed turrets free their slots. Upgrading uses no extra slot.'],
    ['Free Seed Spitter', 'Finish a road',
      'Capture relay 5 to earn one free Tier I Seed Spitter for that road. A green + on the minimap marks an unused reward.\n\n' +
      'Choose Free Seed Spitter in Build on any powered section of that road, even a full one. At a junction, choose the road by name. The barn is always limited to four.\n\n' +
      'Save it for later in this run or place it now. Normal research and upgrade costs apply. If it breaks, the bonus is spent.'],
    ['Scrap and upgrades', 'Carry up to ' + scrapCap,
      'Start with 60 Scrap. Pick up 4 per regular sheep or 2 per Horde sheep. Capture a marked relay in time for 16 extra Scrap.\n\n' +
      'Daisy can carry ' + scrapCap + ' Scrap at once. Excess stays on the ground. Spend Scrap to make room, then walk back over the pile.\n\n' +
      'Research tiers in Blueprints before a run. Stand near a turret and press B or tap Inspect. Tier II costs 25 Scrap and Tier III costs another 40.'],
    ['Hits and knockouts', 'Hearts and farm HP',
      'Daisy starts with three hearts shared between roads and relays. A hit costs a heart and gives a short grace period. Lose your last heart and the battle keeps going while you recover for five seconds.\n\n' +
      'On a road, you return to the barn with full hearts. Paid rescues cost 5 farm HP, then 10, then 15 each. At zero farm HP the run ends.\n\n' +
      'Inside a relay, you wake up at the post with full hearts. You keep your Scrap, lose no farm HP and must wire that relay again.']
  ];
  const rows = pages.map(([label, note, body], i) => ({
    label, note, run() {
      const back = () => howToMenu(i);
      showPanel('Lore · How To', label, body, [{label:'Back to How To', run:back}], back, {ledger:true});
    }
  }));
  showPanel('Lore', 'Daisy’s ledger', 'Choose a topic to read.', rows, closePanel, {sel, ledger:true, tab:'how'});
}

// The guide is available from the first run. Only an acknowledged warning
// counts as an introduction, even if the player has already read the entry.
const flockGuide = {
  runner: ['Runner', 0, 'Charges the barn. A fast shot on the last bend can catch it between strikes.'],
  flockling: ['Flockling', 0, 'A Horde sends four sheep. From 2:00, one becomes a Breaker. Every two countdowns another slot turns special. Stop the orange diamond for 16 Scrap before all four turn special.'],
  shocker: ['Shocker', 0, 'On Easy, Shockers join regular waves from wave 3 and Hordes from 6:00. Spread out your towers. The purple ring costs a heart and deals 8 damage to each turret it crosses.'],
  breaker: ['Breaker Ram', 0, 'It stops to smash nearby turrets. Give it a fence to chew through first. Each strike costs the fence 18 HP.'],
  pursuer: ['Pursuer', 0, 'It follows you around the relay. Shooting it buys a few seconds to wire the next socket.', {location:'Relays', stats:'8–12 HP · Returns after 3.5–5.5s'}],
  guard: ['Guard', 0, 'Step out of the orange line before it lunges. Shoot the guards to push your cable through.', {location:'Relays', stats:'8 HP · 1 heart per hit'}],
  armored: ['Armored Sheep', 1, 'Armor absorbs 2 damage per hit. A basic Bale Lobber deals 9 damage to each sheep in the blast. Seed Spitters deal 1 per kernel. Armor Piercing Rounds raise that to 2 at Tiers II and III.'],
  saboteur: ['Saboteur', 1, 'Look for blue wool and wire cutters. Turrets can’t see this sneak. Shoot it twice or walk right up and catch it. It can’t hurt you, but it can cut a relay cable in eight seconds.', {stats:'6 HP · No contact damage · Reconnect at the post or wait 25s'}],
  vet: ['Veterinarian', 2, 'It heals an injured sheep for 7 HP every 1.6 seconds. Slip past the front line and shoot the medic.'],
  ram: ['Battering Ram', 3, 'Follow the charge line. A fence stops the ram. Hit it during the 2.4 seconds it spends stunned.', {location:'1 road'}],
  emp: ['EMP Ewe', 3, 'Take it down before the charge fills or every turret in the ring goes silent for five seconds.', {location:'3 roads'}]
};
function warnAboutSheep(enemies) {
  const e = enemies.find(o => o.hp > 0 && flockGuide[o.kind] && !profile.introductions.includes(o.kind));
  if (!e) return false;
  const [name, , tip] = flockGuide[e.kind];
  function acknowledge() {
    profile.introductions.push(e.kind);
    checkpoint();
    if (!warnAboutSheep(enemies)) closePanel();
  }
  showPanel('Warning: New Sheep Approaches', name, tip, [
    {label: 'Got it', note: 'Continue', run:acknowledge}
  ], acknowledge, {portraitKind:e.kind});
  return true;
}
function guideMenu(sel = 0) {
  const kinds = Object.keys(flockGuide);
  if (profile.motherboard) kinds.push('motherboard');
  const rows = kinds.map((kind,i) => {
    const boss = kind === 'motherboard';
    const [name, diff, tip, {location, stats} = {}] = boss ? ['The Motherboard', 3] : flockGuide[kind];
    if (!boss && !unlocked(diff)) {
      return {label:'Missing ???', locked:true, reason:'Unlock more difficulties to reveal missing sheep.'};
    }
    const first = location ? levels[diff] + ' · ' + location : levels[diff];
    const back = () => guideMenu(i);
    return {label:name, note:boss && profile.bossUnread ? '● New' : first, run() {
      if (boss && profile.bossUnread) {
        profile.bossUnread = false;
        checkpoint(saved);
      }
      const [hp, speed, hit] = sheepStats[kind] || [];
      const details = boss ? bossRecord() : (stats || hp + ' HP · ' + speed + ' speed · ' + hit + ' farm damage') + '\n' + tip;
      showPanel('Sheep · ' + first, name, details,
        [{label:'Back to the flock', run:back}], back, {ledger:true,portraitKind:kind});
    }};
  });
  showPanel('Lore', 'Daisy’s ledger', 'Sheep of RiggLi Field Farm', rows, closePanel,
    {sel, ledger:true, tab:'sheep'});
}
function bossRecord() {
  return sheepStats.motherboard[0] + ' HP · Speed 24 / 32.4 / 48 · 20 damage per sweep or barn strike\n\n' +
    'Boot Sequence · All connected sheep self-destruct without dropping Scrap. Waves and Hordes stop. Only Emergency Deployment can send more sheep.\n\n' +
    'Takes 42% damage behind armor. The vents open for three seconds every eight. ' +
    'Sweeps every 3.2s. Dodge Ground Pound through the green gap and watch for a three-second Overclock (+40% speed and attack rate).\n\n' +
    'At 70% and 35% HP a shield blocks damage for ' + phaseShieldTime + 's. Processor exposure pauses while shielded.\n\n' +
    'System Overload · At 70% HP the sweep interval drops to 2.6s. Hatches release five sheep. System Shock silences towers for 4s. Missiles mark three sites for 14 damage each.\n\n' +
    'Critical Failure · At 35% HP the vents stay open. Sweeps every 1.9s.\n\n' +
    'Overload each road once. North cuts missiles, Orchard seals hatches, Mill stops the march for 6s, South blocks EMP and Creek exposes the processor for 160% damage for 10s.';
}
