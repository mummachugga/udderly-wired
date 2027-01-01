'use strict';

const buildLimit = depth => postX(depth) + 65;
const supplyDepth = x => Math.max(0, Math.ceil((x - buildLimit(0)) / (postX(1) - postX(0))));
function turretLimit(depth) {
  return depth === 0 ? 4 : depth === 3 || depth === 5 ? 2 : 1;
}
function adapterModels(f, depth) {
  return depth < 2 || depth > 5 ? [] : specialistModels.filter(model => owns(f, 'socket' + model));
}
const bonusReady = (f, lane) => f.held[lane] === 5 && f.bonusIds[lane] === null;
const bonusTower = (f, t) => f.bonusIds[t.lane] === t.id;
function turretSlots(f, lane, depth) {
  const general = turretLimit(depth), adapters = adapterModels(f, depth);
  const local = f.towers.filter(t => t.hp > 0 && supplyDepth(t.x) === depth &&
    (!depth || (t.lane === lane && !bonusTower(f, t))));
  // Assign one of each matching model to its adapter first, regardless of build
  // order. Destruction and old, over-capacity checkpoints need no slot IDs.
  const empty = adapters.filter(model => !local.some(t => t.model === model));
  const limit = general + adapters.length, count = local.length;
  return {lane, depth, count, limit, general, empty, freeGeneral: limit - count - empty.length};
}
function hasSlot(site, model) {
  if (site.freeGeneral !== 0) return site.freeGeneral > 0;
  return model === undefined ? site.empty.length > 0 : site.empty.includes(model);
}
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
        const y = routeY(f, lane, x);
        sites.push({x, y: y - 18});
        if (d <= 5) sites.push({x, y});
      }
    }
    equipmentCache.set(f, sites);
  }
  return equipmentCache.get(f);
}
function inBuildBand(heights, lane, y) {
  const [top, bottom] = buildBand(heights, lane);
  return y >= top && y <= bottom;
}
function roadsAt(f, p) {
  const depth = supplyDepth(p.x);
  if (depth < 1 || depth > 5) return [];
  const heights = f.held.map((_, i) => routeY(f, i, p.x));
  return heights.map((_, lane) => lane).filter(lane => inBuildBand(heights, lane, p.y));
}
function bonusLanes(f, p) {
  const depth = supplyDepth(p.x);
  return roadsAt(f, p).filter(lane => bonusReady(f, lane) && !outageAt(f, lane, depth));
}
// Ordinary builds automatically use the nearest powered road with room.
// At a junction the player chooses which road's bonus to redeem.
function turretSite(f, p, model) {
  const depth = supplyDepth(p.x);
  const heights = f.held.map((_, i) => routeY(f, i, p.x));
  const lanes = heights.map((_, lane) => lane).filter(lane => {
    if (f.held[lane] < depth || outageAt(f, lane, depth)) return false;
    return inBuildBand(heights, lane, p.y);
  });
  if (!lanes.length) return null;
  lanes.sort((a, b) => Math.abs(p.y - heights[a]) - Math.abs(p.y - heights[b]));
  const sites = lanes.map(lane => turretSlots(f, lane, depth));
  const site = sites.find(s => hasSlot(s, model)) ?? sites[0];
  site.name = depth ? roadName(site.lane) + ' ' + depth : 'Barn';
  return site;
}
function placementIssue(f, p, site = turretSite(f, p), model) {
  if (!site) {
    const cut = supplyOutage(f, p);
    if (cut) return 'Power offline. Reconnect ' + roadName(cut.lane) + ' ' + cut.depth +
      ' or wait ' + Math.ceil(cut.remaining) + 's to build.';
    const lane = laneAt(f, p), depth = f.held[lane];
    if (p.x > buildLimit(depth) && depth < 5) {
      if (!canCaptureRelay(f, lane)) return 'Relay captures are locked. Build inside the green boundary.';
      return 'Capture ' + roadName(lane) + ' relay ' + (depth + 1) + ' to extend build ground along this road.';
    }
    return 'Outside build ground. Move inside the green boundary.';
  }
  if (!hasSlot(site)) return site.name + ' full · ' + site.count + '/' + site.limit +
    ' turrets. Build in another area' + (f.bossLane < 0 && done(f) < f.held.length ? ' or capture a relay.' : '.');
  if (!hasSlot(site, model)) return 'General slots full. Available here · ' +
    site.empty.map(i => towers[i].name).join(' or ') + '.';
  return clearanceIssue(f, p);
}
function clearanceIssue(f, p) {
  if (p.x < 115 && Math.abs(p.y - gateY(f) + 18) < 54) return 'Leave room for the barn gate.';
  if (relayEquipment(f).some(site => dist(site, p) < relayClearance)) return 'Leave room around the relay equipment.';
  if (f.towers.some(t => dist(t, p) < turretSpacing)) return 'Move a few steps away from the other turret.';
  return '';
}
function bonusHint(f) {
  if (bonusLanes(f, f.player).length && !clearanceIssue(f, f.player))
    return (touchUI ? 'Tap Build' : 'B · Build') + ' for a free Seed Spitter here.';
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
    'Learn ' + spec.name + ' ' + research.name + ' in Blueprints.' :
    f.scrap < cost ? 'Need ' + (cost - f.scrap) + ' more Scrap.' : '';
  showPanel('Upgrade turret · ' + f.scrap + ' Scrap', spec.name + ' ' + tierNames[tier - 1] +
    (bonusTower(f, tower) ? ' · ' + roadName(tower.lane) + ' bonus' : ''),
    tower.hp + '/' + tierHP[model][tier-1] + ' HP' + (tier < 3 ? ' → ' + spec.hp + ' max HP' : '') + ' · ' + spec.attack + ' Range ' + spec.range + ' · ' +
    (model === 0 ? spec.damage + ' per kernel, ' + spec.armorHit + ' vs armor.' + (spec.flywheel ? ' Flywheel active.' : '') : spec.damage + ' damage.') + ' ' + reason, [{
      label: tier === 3 ? 'Fully upgraded' : 'Upgrade to Tier ' + tierNames[tier],
      note: cost ? cost + ' Scrap' : '', locked, reason,
      run: () => {
        f.scrap -= cost;
        tower.hp += spec.hp - tierHP[model][tier - 1];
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
  const area = turretSite(f, p);
  const bonuses = bonusLanes(f, p);
  const issue = bonuses.length ? clearanceIssue(f, p) : placementIssue(f, p, area);
  if (issue) {
    const site = fieldObject();
    if (site?.type === 'fence' && !placeOnly) return fencePanel(site);
    say(issue);
    return;
  }
  function place(model, bonusLane) {
    if (field !== f || f.player.x !== p.x || f.player.y !== p.y) return;
    const spec = towerSpec(f.learned, model, 1);
    let lane = bonusLane;
    if (bonusLane === undefined) {
      const site = turretSite(f, p, model);
      if (placementIssue(f, p, site, model) || f.scrap < spec.cost) return;
      lane = site.lane;
      f.scrap -= spec.cost;
    } else if (!bonusLanes(f, p).includes(bonusLane) || clearanceIssue(f, p)) return;
    const id = 'turret-' + ++f.serial;
    if (bonusLane !== undefined) f.bonusIds[lane] = id;
    f.towers.push({...p, id, lane, model, tier: 1, cd: 0, hp: spec.hp});
    closePanel();
    sfx('buy');
    say(spec.name + ' ready.');
  }
  const models = towers.map((_, i) => i).filter(i => f.learned.includes('blueprint' + i));
  const rows = models.map(model => {
    const spec = towerSpec(f.learned, model, 1);
    const target = turretSite(f, p, model);
    const blocked = placementIssue(f, p, target, model);
    const owner = target.lane !== area.lane ? roadName(target.lane) + ' · ' : '';
    return {
      model,
      label: spec.name,
      note: blocked ? 'No slot' : owner + (target.empty.includes(model) ? 'Adapter · ' : '') + spec.cost + ' Scrap',
      reason: blocked || (f.scrap < spec.cost ? 'Need ' + (spec.cost - f.scrap) + ' more Scrap for the ' + spec.name + '.' : ''),
      run: () => place(model)
    };
  });
  const freeRows = bonuses.map(lane => ({
    model: 0, bonusLane: lane, label: 'Free Seed Spitter', note: roadName(lane) + ' bonus',
    run: () => place(0, lane)
  }));
  // Short touch screens show only the first few choices and confirm separately.
  // On desktop keep the paid shortcuts in their usual order.
  if (touchUI) rows.unshift(...freeRows);
  else rows.push(...freeRows);
  const adapters = adapterModels(f, area.depth);
  const hint = adapters.length ? area.general + ' general' + adapters.map(i => i === 1 ? ' + 1 Lobber' : ' + 1 Coil').join('') :
    'Highlighted roads are in range.';
  showPanel('Build turret', area.name + ' · ' + area.count + '/' + area.limit + ' turrets',
    (bonuses.length ? 'Free Seed Spitter uses no slot' : hint) + ' · ' + f.scrap + ' Scrap', rows, closePanel, {
      site: p, sel: Math.max(0, rows.findIndex(row => !row.reason))
    });
}
function fencePanel({lane, depth}) {
  const f = field;
  const current = fenceAt(f, lane, depth), count = laneFenceCount(f, lane), limit = fenceLimit(f);
  const name = roadName(lane) + ' relay ' + depth;
  const reason = current ? 'One fence per relay. Rebuild here if it breaks.' :
    count >= limit ? (limit === 1 ? 'Lane full. Fencer raises the limit to three.' : 'This lane already has three fences.') :
    f.scrap < fenceCost ? 'Need ' + (fenceCost - f.scrap) + ' more Scrap.' : '';
  const capacity = count + '/' + limit + ' fences on this road. ';
  const unlock = f.held[lane] < limit && canCaptureRelay(f, lane) ? 'Each new relay opens another site. ' : '';
  showPanel(name + ' · ' + f.scrap + ' Scrap', 'Relay fence',
    capacity + unlock + (reason ||
      'Block sheep here with a ' + fenceHP + ' HP fence. Breakers hit twice as hard. The Bellwether breaks it in one blow.'), [{
    label: current ? 'Fence standing' : 'Build fence',
    note: current ? current.hp + '/' + fenceHP + ' HP' : fenceCost + ' Scrap',
    reason,
    run: () => {
      const site = fieldObject();
      if (reason || site?.type !== 'fence' || site.lane !== lane || site.depth !== depth ||
          fenceAt(f, lane, depth) || laneFenceCount(f, lane) >= limit || f.scrap < fenceCost) return;
      f.scrap -= fenceCost;
      f.fences.push({lane, depth, hp: fenceHP});
      checkpoint();
      closePanel();
      sfx('buy');
      say(name + ' fenced · ' + fenceHP + ' HP');
    }
  }, {label: 'Leave', run: closePanel}], closePanel, {sel: reason ? 1 : 0});
}
function barnPanel() {
  const f = field;
  showPanel('Barn equipment', 'Silo workshop', 'The sentry covers every road. Build fences at captured relays. Balance ' + f.scrap + ' Scrap.', [{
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
