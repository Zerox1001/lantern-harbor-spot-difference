// Lantern Harbor: game state, input (mouse, touch and keyboard), HUD and shot modes.
// Two panels show the same harbour; the right one carries the differences.

import { PANEL_W, PANEL_H, buildScene, drawScene } from './scene.js';
import { buildSet, changedProps } from './diffs.js';
import { playFind, playWrong, playHint, playWin, playClick, setMuted, isMuted } from './audio.js';

const LEVEL_NAMES = ['Day Harbor', 'Sunset Market', 'Lantern Night'];
const LEVEL_SECONDS = [150, 150, 180];
const FRIENDLY = {
  sail: 'the striped sail', hull: 'the boat hull', fruit: 'the fruit cart', catHat: "the cat's hat",
  moon: 'the moon', boatLantern: 'the boat lantern', awning: 'the striped awning', sign: 'the hanging sign',
  lamp: 'the street lamp', window: 'a lit window', bulb: 'a string-light bulb', flag: 'a bunting flag',
  extraDuck: 'a third duck', flower: 'the flower pot', rope: 'the rope coil', crates: 'the crate stack', cloud: 'a cloud',
};

const leftCanvas = document.getElementById('left');
const rightCanvas = document.getElementById('right');
const leftCtx = leftCanvas.getContext('2d');
const rightCtx = rightCanvas.getContext('2d');
const el = (id) => document.getElementById(id);
const hudRemaining = el('remaining'), hudPips = el('pips'), hudScore = el('score'),
  hudMistakes = el('mistakes'), hudTimer = el('timer'), hudTimerBar = el('timer-fill'),
  hudHints = el('hints'), hudLevel = el('level-name'), toast = el('toast'), status = el('status');
const overlay = el('overlay'), overlayTitle = el('overlay-title'), overlayText = el('overlay-text'), overlayButton = el('overlay-button');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const shotSeed = Number(params.get('seed') || 1);

const game = {
  level: 1, seed: shotSeed, state: 'title', scene: null, diffs: [], changed: null,
  found: new Set(), foundAt: new Map(), score: 0, mistakes: 0, hints: 3,
  timeLeft: LEVEL_SECONDS[0], startedAt: 0, paused: false,
  reticle: { x: 200, y: 270 }, focusSide: 0, hoverSide: -1,
  wrongFlashes: [], particles: [], hintTarget: null, hintStartedAt: 0,
  hintStatic: false, completeAt: 0, muted: false,
};

function announce(text) { status.textContent = text; }
function showToast(text) {
  toast.textContent = text;
  toast.classList.remove('show');
  void toast.offsetWidth;
  toast.classList.add('show');
}

function loadSet(level) {
  game.level = level;
  game.seed = shotSeed + level - 1;
  game.scene = buildScene(game.seed, level);
  game.diffs = buildSet(level, game.scene);
  game.changed = changedProps(game.scene, game.diffs);
  game.found = new Set();
  game.foundAt = new Map();
  game.mistakes = 0;
  game.hints = 3;
  game.timeLeft = LEVEL_SECONDS[level - 1];
  game.wrongFlashes = [];
  game.particles = [];
  game.hintTarget = null;
  game.paused = false;
  game.reticle = { x: 200, y: 270 };
  game.focusSide = 0;
  hudLevel.textContent = `Set ${level} · ${LEVEL_NAMES[level - 1]}`;
  updateHud();
}

function updateHud() {
  const left = game.diffs.length - game.found.size;
  hudRemaining.textContent = `${left} difference${left === 1 ? '' : 's'} left`;
  hudPips.innerHTML = game.diffs.map((d, i) =>
    `<span class="pip${game.found.has(d.id) ? ' found' : ''}" title="${FRIENDLY[d.id] || d.id}"></span>`).join('');
  hudScore.textContent = String(game.score);
  hudMistakes.textContent = String(game.mistakes);
  hudHints.textContent = `${game.hints} hint${game.hints === 1 ? '' : 's'} left`;
  const secs = Math.max(0, Math.ceil(game.timeLeft));
  hudTimer.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  hudTimerBar.style.width = `${(game.timeLeft / LEVEL_SECONDS[game.level - 1]) * 100}%`;
  hudTimer.classList.toggle('low', game.timeLeft <= 20 && game.state === 'playing');
}

function showOverlay(title, text, buttonLabel) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlayButton.textContent = buttonLabel;
  overlay.classList.remove('hidden');
}
function hideOverlay() { overlay.classList.add('hidden'); }

function burst(x, y, colors, n = 16, power = 2.4) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = (0.4 + Math.random() * 0.6) * power;
    game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.8, life: 1, col: colors[i % colors.length], r: 2 + Math.random() * 3 });
  }
}

function markFound(diff, silent = false) {
  if (game.found.has(diff.id)) return;
  game.found.add(diff.id);
  game.foundAt.set(diff.id, performance.now());
  if (!silent) burst(diff.x, diff.y, ['#ffd166', '#ff8fa3', '#8be0a4', '#7ec8ff'], 18, 2.6);
  if (!silent) {
    game.score += 100;
    playFind();
    showToast(`Nice — you found ${FRIENDLY[diff.id] || 'a difference'}!`);
    announce(`Found ${FRIENDLY[diff.id] || 'a difference'}. ${game.diffs.length - game.found.size} left.`);
  }
  updateHud();
  if (game.found.size === game.diffs.length && game.state === 'playing') {
    game.state = 'setComplete';
    game.completeAt = performance.now();
    const bonus = Math.max(0, Math.ceil(game.timeLeft)) * 5;
    game.score += bonus;
    playWin();
    burst(PANEL_W / 2, 180, ['#ffd166', '#ff5252', '#2ec4b6', '#7ec8ff', '#ff8fa3'], 70, 4.2);
    setTimeout(() => {
      if (game.suppressCompleteOverlay) return;
      if (game.level < 3) showOverlay('Harbor cleared!', `Set ${game.level} complete · time bonus +${bonus} · mistakes ${game.mistakes}`, `Next: ${LEVEL_NAMES[game.level]}`);
      else showOverlay('Lantern Night cleared!', `All three harbours searched · final score ${game.score} · mistakes ${game.mistakes}`, 'Play again');
      updateHud();
    }, 750);
  }
}

function tryMarkAt(x, y) {
  if (game.state !== 'playing' || game.paused) return;
  let best = null, bestScore = Infinity;
  for (const d of game.diffs) {
    if (game.found.has(d.id)) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    const radius = Math.max(d.r, 36);
    if (dist <= radius && dist < bestScore) { best = d; bestScore = dist; }
  }
  if (best) {
    markFound(best);
  } else {
    game.mistakes++;
    game.score = Math.max(0, game.score - 15);
    game.timeLeft = Math.max(0, game.timeLeft - 2);
    game.wrongFlashes.push({ x, y, at: performance.now() });
    playWrong();
    showToast('Not there — keep looking!');
    announce('Not a difference. Two seconds lost.');
    updateHud();
  }
}

function useHint() {
  if (game.state !== 'playing' || game.paused || game.hints <= 0) return;
  const unfound = game.diffs.filter((d) => !game.found.has(d.id));
  if (!unfound.length) return;
  game.hints--;
  game.score = Math.max(0, game.score - 30);
  game.hintTarget = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintStartedAt = performance.now();
  game.hintStatic = false;
  playHint();
  showToast('A warm glow hangs near one difference…');
  announce('Hint: a warm glow marks the area of one difference.');
  updateHud();
}

function startPlaying() {
  hideOverlay();
  game.state = 'playing';
  game.startedAt = performance.now();
  playClick();
  announce('Find the differences. Click either picture, or use arrow keys and Space.');
}

overlayButton.addEventListener('click', () => {
  playClick();
  if (game.state === 'title') { startPlaying(); return; }
  if (game.state === 'failed') { loadSet(game.level); startPlaying(); return; }
  if (game.state === 'setComplete') {
    if (game.level < 3) { loadSet(game.level + 1); startPlaying(); }
    else { game.score = 0; loadSet(1); startPlaying(); }
  }
});

function pointerPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * PANEL_W,
    y: ((event.clientY - rect.top) / rect.height) * PANEL_H,
  };
}
[[leftCanvas, 0], [rightCanvas, 1]].forEach(([canvas, side]) => {
  canvas.addEventListener('pointerdown', (event) => {
    ensureAudioFromGesture();
    const p = pointerPos(canvas, event);
    game.reticle = p; game.focusSide = side;
    tryMarkAt(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    game.reticle = pointerPos(canvas, event);
    game.focusSide = side;
    game.hoverSide = side;
  });
  canvas.addEventListener('pointerleave', () => { if (game.hoverSide === side) game.hoverSide = -1; });
});
function ensureAudioFromGesture() { /* first pointer event creates/resumes the AudioContext inside the sound helpers */ }

document.addEventListener('keydown', (event) => {
  const k = event.key;
  const step = event.shiftKey ? 38 : 16;
  let handled = true;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') game.reticle.x -= step;
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') game.reticle.x += step;
  else if (k === 'ArrowUp' || k === 'w' || k === 'W') game.reticle.y -= step;
  else if (k === 'ArrowDown' || k === 's' || k === 'S') game.reticle.y += step;
  else if (k === 'Tab' || k === 'q' || k === 'Q') game.focusSide = game.focusSide ? 0 : 1;
  else if (k === ' ' || k === 'Enter') {
    ensureAudioFromGesture();
    if (game.state === 'title' || game.state === 'setComplete' || game.state === 'failed') overlayButton.click();
    else tryMarkAt(game.reticle.x, game.reticle.y);
  }
  else if (k === 'h' || k === 'H') useHint();
  else if (k === 'm' || k === 'M') toggleMute();
  else if (k === 'r' || k === 'R') { if (game.state === 'playing') { loadSet(game.level); showToast('Set restarted.'); } }
  else if (k === 'p' || k === 'P' || k === 'Escape') {
    if (game.state === 'playing') {
      game.paused = !game.paused;
      showToast(game.paused ? 'Paused — press P to resume.' : 'Resumed.');
      announce(game.paused ? 'Paused.' : 'Resumed.');
    }
  }
  else handled = false;
  if (handled) {
    event.preventDefault();
    game.reticle.x = Math.max(0, Math.min(PANEL_W, game.reticle.x));
    game.reticle.y = Math.max(0, Math.min(PANEL_H, game.reticle.y));
  }
});

function toggleMute() {
  game.muted = !game.muted;
  setMuted(game.muted);
  el('mute-button').textContent = game.muted ? 'Sound: off' : 'Sound: on';
  showToast(game.muted ? 'Sound off.' : 'Sound on.');
}
el('hint-button').addEventListener('click', () => { ensureAudioFromGesture(); useHint(); });
el('mute-button').addEventListener('click', toggleMute);
el('restart-button').addEventListener('click', () => { if (game.state === 'playing') { loadSet(game.level); showToast('Set restarted.'); } });

function drawMarkers(ctx, now) {
  for (const d of game.diffs) {
    if (!game.found.has(d.id)) continue;
    const age = now - (game.foundAt.get(d.id) || now);
    const expand = age < 700 ? (age / 700) * 26 : 0;
    ctx.save();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6;
    ctx.globalAlpha = age < 700 ? 1 - (age / 700) * 0.55 : 1;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.62 + expand * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.62 + expand * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(d.x - 14, d.y + 1); ctx.lineTo(d.x - 4, d.y + 11); ctx.lineTo(d.x + 16, d.y - 12);
    ctx.stroke();
    ctx.restore();
  }
  // hint glow: a warm ring that settles around one unfound difference, then fades
  if (game.hintTarget && game.state === 'playing') {
    const age = game.hintStatic ? 1200 : now - game.hintStartedAt;
    if (age < 2600) {
      const t = Math.min(1, age / 1600);
      const radius = (1 - t) * 84 + t * (game.hintTarget.r + 16);
      const alpha = age > 2100 ? 1 - (age - 2100) / 500 : 0.9;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 5; ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.arc(game.hintTarget.x, game.hintTarget.y, radius, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = Math.max(0, alpha) * 0.25;
      ctx.fillStyle = '#ffb703';
      ctx.beginPath(); ctx.arc(game.hintTarget.x, game.hintTarget.y, radius, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  // wrong-click flashes
  game.wrongFlashes = game.wrongFlashes.filter((w) => now - w.at < 450);
  for (const w of game.wrongFlashes) {
    const a = 1 - (now - w.at) / 450;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ff5252'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w.x - 12, w.y - 12); ctx.lineTo(w.x + 12, w.y + 12);
    ctx.moveTo(w.x + 12, w.y - 12); ctx.lineTo(w.x - 12, w.y + 12);
    ctx.stroke(); ctx.restore();
  }
  // particles
  game.particles = game.particles.filter((pt) => pt.life > 0);
  for (const pt of game.particles) {
    ctx.save(); ctx.globalAlpha = Math.max(0, pt.life); ctx.fillStyle = pt.col;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
}

function drawReticle(ctx, side, now) {
  if (game.state !== 'playing' || game.focusSide !== side) return;
  const { x, y } = game.reticle;
  const pulse = 1 + Math.sin(now / 220) * 0.08;
  ctx.save();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, 17 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.beginPath(); ctx.moveTo(x + dx * 21 * pulse, y + dy * 21 * pulse); ctx.lineTo(x + dx * 30 * pulse, y + dy * 30 * pulse); ctx.stroke();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, game.lastFrame ? (now - game.lastFrame) / 1000 : 0);
  game.lastFrame = now;
  if (game.state === 'playing' && !game.paused && !shotMode) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      game.state = 'failed';
      playWrong();
      showOverlay("Time's up!", `The harbour keeps its secrets — ${game.diffs.length - game.found.size} still hidden. Try this set again.`, 'Retry set');
    }
    updateHud();
  }
  for (const pt of game.particles) {
    pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.09; pt.vx *= 0.985; pt.life -= dt * 1.4;
  }
  drawScene(leftCtx, game.scene, game.scene.baseProps);
  drawScene(rightCtx, game.scene, game.changed);
  drawMarkers(leftCtx, now);
  drawMarkers(rightCtx, now);
  drawReticle(leftCtx, 0, now);
  drawReticle(rightCtx, 1, now);
}

function setupShotMode() {
  const level = Math.max(1, Math.min(3, Number(params.get('level') || 1)));
  loadSet(level);
  if (shotMode === 'start') {
    game.state = 'title';
    showOverlay('Lantern Harbor', 'Spot every difference between the two pictures. Click a change, or use arrow keys + Space. H is a hint, if you need one.', 'Start hunting');
  } else if (shotMode === 'play' || shotMode === 'hint') {
    game.state = 'playing';
    hideOverlay();
    markFound(game.diffs[0], true);
    markFound(game.diffs[1], true);
    game.score = 200;
    game.mistakes = 1;
    game.timeLeft = 63;
    game.reticle = { x: 360, y: 422 };
    game.focusSide = 0;
    if (shotMode === 'hint') {
      game.hintTarget = game.diffs[2];
      game.hintStatic = true;
      game.hints = 2;
    }
    updateHud();
  } else if (shotMode === 'end') {
    game.state = 'playing';
    hideOverlay();
    game.suppressCompleteOverlay = true;
    game.timeLeft = 42;
    for (const d of game.diffs) markFound(d, true);
    game.score = 1120;
    game.mistakes = 2;
    game.state = 'setComplete';
    updateHud();
  } else {
    game.state = 'title';
    showOverlay('Lantern Harbor', 'Spot every difference between the two pictures. Click a change, or use arrow keys + Space. H is a hint, if you need one.', 'Start hunting');
  }
}

loadSet(1);
setupShotMode();
requestAnimationFrame(frame);
