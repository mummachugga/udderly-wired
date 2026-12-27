'use strict';

// Insertion order is greeting priority. A story page is earned on reveal.
const stories = {
  intro: ["Before you ask, yes. I'm a sheep. No. I'm not one of them.", 'The Black Sheep', 'First meeting', "He looked me in the eye. The others look straight through me."],
  connection: ["All four lines are live. I haven't heard that sound since Gerald connected me.", 'The First Connection', 'All four roads powered on Hard', "Bram remembers being plugged in. Was he the first?"],
  hard: ["Three roads got you into the cellar. Ever wonder what the fourth one powers?", 'The Fourth Road', 'The cellar on Hard'],
  medium: ["Gerald made backups.", 'Backups', 'First Medium victory'],
  easy: ["You beat the Bellwether? Interesting. There was only supposed to be one.", 'The First Bellwether', 'First Easy victory'],
  debt: ["You've bought everything I can sell you. There's still something I owe you.", 'A Debt Unpaid', 'All equipment bought'],
  horde: ["They weren't always this organized. That's what worries me.", 'A Change in the Flock', 'First Horde released'],
  wire: ["You heard it when you connected that cable, didn't you?", 'Something on the Wire', "After Daisy's first relay capture", "I thought the buzzing was coming from the reel. I unplugged it. The buzzing kept going."],
  purchase: ["Pleasure doing business with someone who still has free will.", 'Free Will', 'First purchase'],
  shock: ["Wool. Static electricity. Honestly, the warning signs were there."],
  throw1: ["I told him it was a flying lesson."],
  throw10: ["He's retained legal counsel."],
  down1: ["Well. That looked expensive."],
  down5: ["Have you considered a less physical profession?"],
  down10: ["I'm beginning to understand why Gerald bought insurance."],
  defeat5: ["How attached are you to this particular barn?"]
};
function queueStory(id) {
  if (!stories[id] || profile.heard.includes(id) || profile.pending.includes(id)) return false;
  profile.pending.push(id);
  return true;
}
function recordKnockout(relay, source) {
  const c = profile.counts;
  c[relay ? 'relay' : 'field']++;
  profile.lastHit = source;
  if (source === 'pulse') queueStory('shock');
  queueStory('down' + (c.field + c.relay));
}
function recordResult(f) {
  if (f.finished !== 'victory') {
    queueStory('defeat' + ++profile.counts.defeats);
    return;
  }
  if (f.diff === 3) {
    if (!profile.motherboard) profile.bossUnread = true;
    profile.motherboard = true;
  } else if (f.diff !== 2) queueStory(f.diff ? 'medium' : 'easy');
  else if (done(f) === 4) {
    profile.eligible = true;
    queueStory('connection');
  } else if (!profile.eligible && done(f) === 3) queueStory('hard');
}

const remarks = [
  "I don't sleep. I count cattle.", "Black wool. Occupational hazard.",
  "The chicken knows.", "I accept Parts. I no longer accept promises.",
  "If anyone asks, you bought this somewhere else.",
  "Stop looking at the cellar door.", "Gerald wasn't always a farmer.",
  "Sometimes I still hear the startup sound."
];
let idleIn = 25 + Math.random() * 30, lastRemark = '', bag = [];
function remark() {
  if (!bag.length) {
    const count = profile.heard.includes('easy') ? 8 : profile.heard.includes('wire') ? 7 : 5;
    bag = remarks.slice(0, count);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (bag.at(-1) === lastRemark) bag.reverse();
  }
  lastRemark = bag.pop();
  return lastRemark;
}
function revealGreeting() {
  const {id} = speech;
  speech.elapsed = 1;
  if (!id) return;
  profile.pending.splice(profile.pending.indexOf(id), 1);
  profile.heard.push(id);
  const titles = [];
  for (const key of id === 'connection' ? [id, 'hard'] : [id]) {
    const title = stories[key][1];
    if (!title || profile.lore.includes(key)) continue;
    profile.lore.push(key);
    profile.unread.push(key);
    titles.push(title);
  }
  if (titles.length) say('New Lore · ' + titles.join(' · '));
  checkpoint(saved);
}
function dismissGreeting() {
  if (!speech) return;
  speech = null;
  syncMusic();
}
function talkToBram() {
  if (!speech || speech.idle) {
    hen.bubble = 0;
    const id = Object.keys(stories).find(key => profile.pending.includes(key));
    speech = {id, text: id ? stories[id][0] : remark(), elapsed: 0};
    syncMusic();
  } else if (speech.elapsed < 1) revealGreeting();
  else if (speech.elapsed >= 1.32) {
    speech = null;
    marketMenu();
  }
  updateChrome();
}
function tickBram(dt) {
  if (speech) {
    if (speech.idle) {
      if ((speech.elapsed += dt) >= 3) speech = null;
    } else if (barnStop() !== bram) dismissGreeting();
    else {
      const before = speech.elapsed;
      speech.elapsed += dt;
      if (before < 1 && speech.elapsed >= 1) revealGreeting();
    }
  } else if (!hen.bubble && !yardGoal && !fade && (idleIn -= dt) <= 0) {
    speech = {idle: true, text: remark(), elapsed: 0};
    idleIn = 25 + Math.random() * 30;
  }
}
function loreMenu(sel = 0) {
  const rows = profile.lore.map((key, i) => ({
    label: stories[key][1], note: profile.unread.includes(key) ? '● New' : '›',
    run() {
      const [quote, title, source, note] = stories[key];
      profile.unread = profile.unread.filter(id => id !== key);
      checkpoint(saved);
      showPanel('Lore · Bram', title, source + '\n\n“' + quote + '”' + (note ? '\n\nDaisy’s note — ' + note : ''),
        [{label: 'Back to the ledger', run: () => loreMenu(i)}], () => loreMenu(i), {ledger: true});
    }
  }));
  if (!rows.length) rows.push({label: 'Back to barn', run: closePanel});
  showPanel('Lore', 'Daisy’s ledger', profile.lore.length ? 'Conversations with Bram' :
    'Nothing recorded yet. Talk to Bram or explore the farm.', rows, closePanel, {sel, ledger: true, tab:profile.guide ? 'bram' : null});
}
