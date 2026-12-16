'use strict';

const musicTracks = {
  opening: './music/main_theme_with_moo.mp3',
  menu: './music/main_theme_without_intro.mp3',
  jazz: './music/homebase_theme_jazz.mp3',
  easy: './music/easy.mp3',
  medium: './music/mid.mp3',
  hard: './music/hard.mp3',
  victory: './music/level_complete.mp3'
};
let audioCtx,
  fxGain,
  music,
  track = null,
  audioActive = false,
  shotSound = -10;

function audioStart() {
  if (audioActive && audioCtx?.state === 'running') return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      fxGain = audioCtx.createGain();
      fxGain.connect(audioCtx.destination);
      audioLevels();
    }
    audioActive = true;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  } catch {}
  syncMusic();
}
function syncMusic() {
  if (!music) return;
  let next = levels[field?.diff]?.toLowerCase() ?? 'easy';
  if (mode === 'barn' || panel?.type === 'Pre-level') next = 'jazz';
  else if (mode === 'result') next = field.finished === 'victory' ? 'victory' : '';
  else if (['opening', 'yard', 'title'].includes(mode)) {
    const firstTrack = track === null;
    const introStillPlaying = track === 'opening' && !music.ended && !music.error;
    next = firstTrack || introStillPlaying ? 'opening' : 'menu';
  }
  if (next !== track) {
    track = next;
    music.pause();
    if (musicTracks[next]) {
      music.src = musicTracks[next];
      music.loop = next !== 'opening' && next !== 'victory';
    } else music.removeAttribute('src');
  }
  if (!music.hasAttribute('src') || document.hidden || settings.mute || panel?.type === 'Paused') music.pause();else if (music.paused && !(next === 'victory' && music.ended)) music.play().catch(() => {});
}
function audioLevels() {
  if (fxGain) fxGain.gain.value = settings.mute ? 0 : settings.effects * .045;
  // Keep local MP3s on the media element so opening index.html from disk works.
  if (music) music.volume = settings.mute ? 0 : settings.music * .065;
  $('sound').querySelector('span').textContent = settings.mute ? 'Muted' : 'Sound on';
  $('sound').setAttribute('aria-pressed', String(!settings.mute));
  syncMusic();
}
function storePrefs() {
  audioLevels();
  try {
    localStorage.setItem(PREFS, JSON.stringify(settings));
  } catch {}
}
function sfx(kind) {
  if (!audioCtx || settings.mute) return;
  const t = audioCtx.currentTime;
  if (kind === 'zap' && t - shotSound < .09) return;
  if (kind === 'zap') shotSound = t;
  const sounds = {
    zap: [280, 60, .07, 'sawtooth'],
    lock: [560, 930, .15, 'square'],
    reject: [230, 55, .3, 'sawtooth'],
    crack: [115, 28, .23, 'sawtooth'],
    hit: [170, 64, .12, 'triangle'],
    buy: [340, 640, .12, 'sine']
  };
  const [a, b, d, type] = sounds[kind] || sounds.hit,
    o = audioCtx.createOscillator(),
    v = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + d);
  v.gain.setValueAtTime(.0001, t);
  v.gain.exponentialRampToValueAtTime(.28, t + .006);
  v.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(v);
  v.connect(fxGain);
  o.start(t);
  o.stop(t + d + .01);
  o.onended = () => {
    o.disconnect();
    v.disconnect();
  };
}
