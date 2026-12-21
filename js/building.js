'use strict';

const buildLimit = depth => postX(depth) + 65;
// Divide the ground halfway between distinct roads. Coincident roads share ground.
function buildBand(heights, lane) {
  const y = heights[lane];
  let top = y - 110, bottom = y + 110;
  for (const other of heights) {
    if (other < y) top = Math.max(top, (y + other) / 2);
    if (other > y) bottom = Math.min(bottom, (y + other) / 2);
  }
  return [top, bottom];
}
const relayClearance = 28, turretSpacing = 32;
const equipmentCache = new WeakMap();
function relayEquipment(f) {
  if (!equipmentCache.has(f)) {
    const sites = [];
    for (let lane = 0; lane < f.held.length; lane++) {
      for (let d = 1; d <= 6; d++) {
        const x = d === 6 ? postX(5) + 95 : postX(d);
        sites.push({x, y: routeY(f, lane, x) - 18});
      }
    }
    equipmentCache.set(f, sites);
  }
  return equipmentCache.get(f);
}
function placementIssue(f, p) {
  const heights = f.held.map((_, i) => routeY(f, i, p.x));
  const powered = f.held.some((depth, lane) => {
    const [top, bottom] = buildBand(heights, lane);
    return p.x <= buildLimit(depth) && p.y >= top && p.y <= bottom;
  });
  if (!powered) {
    const lane = laneAt(f, p), depth = f.held[lane];
    if (p.x > buildLimit(depth) && depth < 5)
      return 'Capture ' + roadName(lane) + ' relay ' + (depth + 1) + ' to extend build ground along this road.';
    return 'Outside build ground. Move inside the green boundary.';
  }
  if (p.x < 115 && Math.abs(p.y - gateY(f) + 18) < 54) return 'Leave room for the barn gate.';
  if (relayEquipment(f).some(site => dist(site, p) < relayClearance)) return 'Leave room around the relay equipment.';
  if (f.towers.some(t => dist(t, p) < turretSpacing)) return 'Move a few steps away from the other turret.';
  return '';
}
const nearbyTower = f => closest(f.player, f.towers, 46);
function upgradePanel(tower) {
  const f = field, {model, tier} = tower;
  const plan = towerPlans[model];
  const target = Math.min(3, tier + 1);
  const spec = towerSpec(f.learned, model, target);
  const cost = plan.costs[tier - 1];
  const research = researchPages[model + 1][tier];
  const locked = tier < 3 && !f.learned.includes(research.key);
  const reason = tier === 3 ? 'Maximum tier reached.' : locked ?
    'Learn ' + spec.name + ' ' + research.name + ' at the Upgrade Table.' :
    f.scrap < cost ? 'Need ' + (cost - f.scrap) + ' more Scrap.' : '';
  showPanel('Upgrade turret · ' + f.scrap + ' Scrap', spec.name + ' ' + tierNames[tier - 1],
    tower.hp + '/' + spec.hp + ' HP · ' + spec.attack + ' Range ' + spec.range + ' · ' + spec.damage + ' damage. ' + reason, [{
      label: tier === 3 ? 'Fully upgraded' : 'Upgrade to Tier ' + tierNames[tier],
      note: cost ? cost + ' Scrap' : '', locked, reason,
      run: () => {
        f.scrap -= cost;
        tower.tier = target;
        closePanel();
        sfx('buy');
        say(spec.name + ' ' + tierNames[target - 1] + ' ready.');
      }
    }, {
      label: 'Build nearby', note: 'At Daisy’s feet',
      run: () => {
        closePanel();
        buildPanel(true);
      }
    }], closePanel, {site: tower, tower, target, demo: makeDemo(model, target, f.learned)});
}
function buildPanel(placeOnly = false) {
  const f = field, p = {x: f.player.x, y: f.player.y};
  const tower = nearbyTower(f);
  if (tower && !placeOnly) return upgradePanel(tower);
  const issue = placementIssue(f, p);
  if (issue) {
    say(issue);
    return;
  }
  const models = towers.map((_, i) => i).filter(i => f.learned.includes('blueprint' + i));
  showPanel('Build turret', 'Build here', 'Highlighted roads are in range. Balance ' + f.scrap + ' Scrap.', models.map(model => {
    const spec = towerSpec(f.learned, model, 1);
    return {
      model,
      label: spec.name,
      note: spec.cost + ' Scrap',
      reason: f.scrap < spec.cost ? 'Need ' + (spec.cost - f.scrap) + ' more Scrap for the ' + spec.name + '.' : '',
      run: () => {
        if (placementIssue(f, p) || f.scrap < spec.cost) return;
        f.scrap -= spec.cost;
        f.towers.push({
          ...p,
          id: 'turret-' + ++f.serial,
          lane: laneAt(f, p),
          model,
          tier: 1,
          cd: 0,
          hp: spec.hp
        });
        closePanel();
        sfx('buy');
        say(spec.name + ' ready.');
      }
    };
  }), closePanel, {
    site: p
  });
}
function barnPanel() {
  const f = field;
  showPanel('Barn equipment', 'Silo workshop', 'The permanent sentry covers every approach. Balance ' + f.scrap + ' Scrap.', [{
    label: 'Barn wall',
    note: f.wall > 0 ? 'Installed' : '45 Scrap',
    reason: f.wall > 0 ? 'Wall still standing · ' + f.wall + ' HP' : f.scrap < 45 ? 'Need ' + (45 - f.scrap) + ' more Scrap.' : '',
    run: () => {
      f.scrap -= 45;
      f.wall = 40;
      closePanel();
      sfx('buy');
      say('Shared barn wall installed · 40 HP');
    }
  }, {
    label: 'Second silo head',
    note: f.heads === 2 ? 'Installed' : '60 Scrap',
    reason: f.heads === 2 ? 'Both sentry heads are installed.' : f.scrap < 60 ? 'Need ' + (60 - f.scrap) + ' more Scrap.' : '',
    run: () => {
      f.scrap -= 60;
      f.heads = 2;
      closePanel();
      sfx('buy');
      say('Second silo head online.');
    }
  }], closePanel);
}
