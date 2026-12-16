'use strict';

const openingPrompts = [
  'MOO-WING THE LAWN',
  'MOO-VING HAY BALES',
  'INITIALIZING HERD-WARE',
  'BEEF-ERING',
  'UPLOADING MOO-DULES',
  'COW-CULATING CABLES'
];
const openingDuration = 10_000;
let openingElapsed = null, openingLastFrame = null;
const openingLogo = $('opening-logo');
const openingSlides = [openingLogo.alt]; // Fall back to the studio name if the image fails to load.

function startOpeningLoad() {
  if (mode !== 'opening' || openingElapsed !== null) return;
  const pool = [...openingPrompts];
  for (let i = 0; i < 2; i++) {
    const pick = Math.floor(Math.random() * pool.length);
    openingSlides.push(pool.splice(pick, 1)[0] + '…');
  }
  openingSlides.push('UDDER CHAOS IMMINENT');
  $('opening-entry').disabled = true;
  openingElapsed = 0;
  showOpeningSlide();
}
function showOpeningSlide() {
  const slideDuration = openingDuration / openingSlides.length;
  const index = Math.floor(openingElapsed / slideDuration);
  const showLogo = index === 0 && openingLogo.naturalWidth > 0;
  if (openingLogo.hidden === showLogo) {
    openingLogo.hidden = !showLogo;
    $('opening-stage').hidden = showLogo;
  }
  if (showLogo) return;
  const entry = $('opening-entry');
  const line = openingSlides[index];
  if (entry.textContent !== line) entry.textContent = line;
  const beforeSwap = index < openingSlides.length - 1 && openingElapsed % slideDuration >= slideDuration - 250;
  entry.classList.toggle('blink', beforeSwap);
}
function updateOpening(ms) {
  if (openingElapsed === null) return;
  if (document.hidden || needsFocus || !openingLogo.complete || !$('opening-art').complete || !$('opening-art').naturalWidth) {
    openingLastFrame = null;
    return;
  }
  if (openingLastFrame !== null) openingElapsed += ms - openingLastFrame;
  openingLastFrame = ms;
  if (openingElapsed < openingDuration) return showOpeningSlide();
  $('opening').hidden = true;
  const shell = $('game-shell');
  shell.hidden = false;
  shell.classList.add('entering');
  switchMode('yard');
  draw();
}
