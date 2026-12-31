'use strict';

const musicTracks = {
  opening: {title: 'Main Theme · With Moo', src: './music/main_theme_with_moo.mp3'},
  menu: {title: 'Main Theme · No Intro', src: './music/main_theme_without_intro.mp3'},
  jazz: {title: 'Home Barn Jazz', src: './music/homebase_theme_jazz.mp3'},
  bram: {title: 'Black Sheep Swing', src: './music/bram.mp3'},
  easy: {title: 'Easy', src: './music/easy.mp3'},
  medium: {title: 'Medium', src: './music/mid.mp3'},
  hard: {title: 'Hard', src: './music/hard.mp3'},
  chaos: {title: 'Udder Chaos', src: './music/udder_chaos.mp3'},
  motherboard: {title: 'The Motherboard', src: './music/secret_boss.mp3'},
  victory: {title: 'Level Complete', src: './music/level_complete.mp3'},
  credits: {title: 'Credits', src: './music/credits.mp3'}
};
let audioCtx,
  fxGain,
  music,
  bramMusic,
  cluckSound,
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
function syncMusic(cue) {
  if (cluckSound && (!['barn','field'].includes(mode) || panel || document.hidden || settings.mute)) cluckSound.pause();
  if (!music) return;
  let next = field?.diff === 3 ? 'chaos' : levels[field?.diff]?.toLowerCase() ?? 'easy';
  const player = panel?.type === 'Gramophone';
  if (player) next = panel.song;
  else if (mode === 'credits') next = 'credits';
  else if (mode === 'barn' || panel?.type === 'Pre-level') next = 'jazz';
  else if (mode === 'result') next = field.finished === 'victory' ? 'victory' : '';
  else if (mode === 'field' && motherboardActive(field)) {
    // Only a fresh spawn requests the alarm. A checkpoint goes straight to battle music.
    const warning = cue === 'warning' || (track === 'warning' && !music.ended && !music.error);
    next = warning && settings.effects && !settings.mute ? 'warning' : 'motherboard';
  }
  else if (['opening', 'yard', 'title'].includes(mode)) {
    const firstTrack = track === null;
    const introStillPlaying = track === 'opening' && !music.ended && !music.error;
    next = firstTrack || introStillPlaying ? 'opening' : 'menu';
  }
  if (next !== track) {
    track = next;
    music.pause();
    if (next === 'warning') {
      music.src = './assets/motherboard_warning.wav';
    } else if (musicTracks[next]) {
      music.src = musicTracks[next].src;
    } else {
      music.removeAttribute('src');
      music.load();
    }
  }
  // Closing the player on Home Barn Jazz keeps the song and restores its loop.
  music.loop = !player && !['opening', 'victory', 'warning'].includes(next);
  music.volume = settings.mute ? 0 : next === 'warning' ? settings.effects * .045 : settings.music * .065;

  // Leave the barn recording loaded at its exact playhead during Bram's visit.
  const visiting = mode === 'barn' && (panel?.market || panel?.marketStory || (!panel && speech && !speech.idle));
  if (visiting && !bramMusic) {
    bramMusic = new Audio(musicTracks.bram.src);
    bramMusic.loop = true;
    bramMusic.addEventListener('error', syncMusic);
  } else if (!visiting && bramMusic) {
    bramMusic.pause();
    bramMusic = null;
  }
  const active = bramMusic && !bramMusic.error ? bramMusic : music;
  if (active !== music) {
    music.pause();
    active.volume = music.volume;
  }
  // Let the yard music fall silent at Gerald's empty boots.
  const mourning = panel?.type === 'Memorial' && panel.pane >= 4;
  if (!next || document.hidden || needsFocus || settings.mute || panel?.type === 'Paused' || mourning) active.pause();
  else if (active.paused && !(active.ended && !active.loop)) {
    active.play().catch(error => {
      if (error.name !== 'AbortError' && panel?.song === next) selectSong('', next);
    });
  }
}
function audioLevels() {
  if (fxGain) fxGain.gain.value = settings.mute ? 0 : settings.effects * .045;
  if (cluckSound) cluckSound.volume = settings.mute ? 0 : settings.effects * .045;
  $('sound').querySelector('span').textContent = settings.mute ? 'Muted' : 'Sound on';
  $('sound').setAttribute('aria-pressed', String(!settings.mute));
  if (panel?.song) updateSongStatus();
  syncMusic();
}
function playCluck() {
  if (settings.mute || !settings.effects) return;
  if (!cluckSound) {
    cluckSound = new Audio('./assets/hen.wav');
    cluckSound.preservesPitch = false;
  }
  cluckSound.volume = settings.effects * .045;
  cluckSound.playbackRate = .9 + Math.random() * .25;
  cluckSound.currentTime = 0;
  cluckSound.play().catch(() => {});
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
  // Charge, discharge and a short monitor beep.
  if (kind === 'rescue') {
    tone(t, 210, 1380, .32, 'sine');
    tone(t + .32, 820, 45, .12, 'sawtooth');
    tone(t + .51, 940, 940, .13, 'sine');
    return;
  }
  const sounds = {
    dash: [190, 42, .16, 'triangle'],
    scrap: [1400, 2100, .075, 'sine'],
    zap: [280, 60, .07, 'sawtooth'],
    lock: [560, 930, .15, 'square'],
    reject: [230, 55, .3, 'sawtooth'],
    crack: [115, 28, .23, 'sawtooth'],
    hit: [170, 64, .12, 'triangle'],
    shock: [780, 85, .28, 'sawtooth'],
    buy: [340, 640, .12, 'sine']
  };
  tone(t, ...(sounds[kind] || sounds.hit));
}
function tone(t, a, b, d, type) {
  const o = audioCtx.createOscillator(),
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
