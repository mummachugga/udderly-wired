'use strict';

// The guide is available from the first run. Only an acknowledged warning
// counts as an introduction, even if the player has already read the entry.
const flockGuide = {
  runner: ['Runner', 'Easy', 'Charges the barn. A fast shot on the last bend can catch it between strikes.'],
  flockling: ['Flockling', 'Easy', 'They travel in packs. Hold them at a fence and drop a bale in the middle.'],
  shocker: ['Shocker', 'Easy', 'Watch the purple ring. It costs a heart and hits every turret it crosses for 8 damage. Spread your towers out.'],
  breaker: ['Breaker Ram', 'Easy', 'It stops to smash nearby turrets. Give it a fence to chew through first. Each strike costs the fence 18 HP.'],
  pursuer: ['Pursuer', 'Easy · Relays', 'It follows you around the relay. Shooting it buys a few seconds to wire the next socket.', '8–12 HP · Returns after 3.5–5.5s'],
  guard: ['Guard', 'Easy · Relays', 'Step out of the orange line before it lunges. Shoot the guards to push your cable through.', '8 HP · 1 heart per hit'],
  armored: ['Armored Sheep', 'Medium', 'Two points of armor blunt each hit. A Bale Lobber can punch through and hit the sheep hiding behind it.'],
  saboteur: ['Saboteur', 'Medium', 'Look for blue wool and wire cutters. Turrets can’t see this sneak. Shoot it twice or walk right up and catch it. It can’t hurt you, but it can cut a relay cable in eight seconds.', '6 HP · No contact damage · Reconnect at the post or wait 25s'],
  vet: ['Veterinarian', 'Hard', 'It heals an injured sheep for 7 HP every 1.6 seconds. Slip past the front line and shoot the medic.'],
  ram: ['Battering Ram', 'Udder Chaos · 1 road', 'Follow the charge line. A fence stops the ram. Hit it during the 2.4 seconds it spends stunned.'],
  emp: ['EMP Ewe', 'Udder Chaos · 3 roads', 'Take it down before the charge fills or every turret in the ring goes silent for five seconds.']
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
    const [name, first, tip, stats] = boss ? ['The Motherboard', 'Udder Chaos'] : flockGuide[kind];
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
    'Boot Sequence · Takes 42% damage behind armor. The vents open for three seconds every eight. ' +
    'Sweeps every 3.2s. Dodge Ground Pound through the green gap and watch for a three-second Overclock (+40% speed and attack rate).\n\n' +
    'System Overload · At 70% HP the sweep interval drops to 2.6s. Hatches release five sheep. System Shock silences towers for 4s. Missiles mark three sites for 14 damage each.\n\n' +
    'Critical Failure · At 35% HP the vents stay open. Sweeps every 1.9s.\n\n' +
    'Overload each road once. North cuts missiles, Orchard seals hatches, Mill stops the march for 6s, South blocks EMP and Creek exposes the processor for 160% damage for 10s.';
}
