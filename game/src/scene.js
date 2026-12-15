// Lantern Harbor scene: one deterministic harbour drawing shared by both panels.
// buildScene lays out every element from a seed; drawScene renders it from a props
// object, so the changed panel is the same drawing with a few props altered.

export const PANEL_W = 720;
export const PANEL_H = 540;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTES = [
  { skyTop: '#57a8e8', skyBot: '#bfe6f7', hill: '#7fb069', water: '#2e7fa8', waterDeep: '#1d5f86', street: '#c9a876', glow: false, stars: false },
  { skyTop: '#f2a65a', skyBot: '#f7d08a', hill: '#8a6d4b', water: '#3b7f9e', waterDeep: '#275d7a', street: '#b98d5f', glow: true, stars: false },
  { skyTop: '#131a3a', skyBot: '#31407a', hill: '#232c52', water: '#1c4a6b', waterDeep: '#12344f', street: '#4a4a63', glow: true, stars: true },
];
const BUILDING_COLORS = ['#f4e3c1', '#f2b8a0', '#a8d5ba', '#f7d794', '#f5a3a3', '#b8c7e8'];
const AWNING_PAIRS = [['#d94f4f', '#fff3e0'], ['#2e8b8b', '#eaffea'], ['#e07b39', '#fff0d6'], ['#5b7fd4', '#eef2ff']];

export function buildScene(seed, level) {
  const rand = mulberry32(seed * 7919 + level * 104729);
  const palette = PALETTES[level - 1];
  const bounds = [[16, 178], [186, 348], [356, 528], [536, 704]];
  const buildings = bounds.map(([x0, x1], i) => ({
    x: x0, w: x1 - x0, top: 150 + Math.floor(rand() * 55),
    color: BUILDING_COLORS[Math.floor(rand() * BUILDING_COLORS.length)],
    roof: ['#b55242', '#7a4a8c', '#3f7d6b', '#c47b2d'][i],
  }));
  const windowsLit = buildings.map(() => Array.from({ length: 6 }, () => rand() > 0.45));
  const bulbs = [];
  const strands = [[20, 66, 250, 118, 470, 58], [120, 40, 380, 96, 700, 44], [30, 118, 240, 160, 460, 112]];
  const bulbColors = ['#ffd166', '#ff8fa3', '#8be0a4', '#7ec8ff', '#ffb26b'];
  strands.forEach(([x0, y0, cx, cy, x1, y1], s) => {
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9;
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      bulbs.push({ x, y: y + 7, color: bulbColors[(i + s) % bulbColors.length], strand: s, index: i });
    }
  });
  const pos = {
    moon: { x: 646, y: 64 }, cloud: { x: 300, y: 74 },
    sign: { x: 366, y: 252 }, awning: { x: 262, y: 316 },
    window: { x: buildings[1].x + 96, y: buildings[1].top + 96 },
    lamp: { x: 112, y: 296 }, fruit: { x: 84, y: 372 },
    sail: { x: 196, y: 440 }, hull: { x: 178, y: 492 }, boatLantern: { x: 268, y: 462 },
    catHat: { x: 632, y: 356 }, crates: { x: 624, y: 404 }, flower: { x: 158, y: 392 },
    rope: { x: 352, y: 416 }, ducks: { x: 398, y: 508 },
    bulb: bulbs[10], flag: { x: 330, y: 214 },
  };
  const baseProps = {
    moon: 'full', cloudShift: 0, bulbsOff: -1,
    signGlyph: 'star', awningMode: ['stripes', 'stripes', 'stripes', 'stripes'],
    windowLitOverride: -1, lampOn: true, fruit: 'red',
    catHat: 'cap', crates: 3, flowerColor: '#ff5d8f', ropeVisible: true,
    sail: 'stripes', boatHull: '#a63d2f', boatLantern: '#ff5252', ducks: 2,
    flagColorIndex: 4, flagColor: '#ffd166',
  };
  return {
    level, palette, buildings, windowsLit, bulbs, pos, baseProps,
    clouds: [{ x: 120, y: 84, s: 1 }, { x: 300, y: 70, s: 1.25 }, { x: 500, y: 96, s: 0.85 }],
    stars: Array.from({ length: 46 }, () => ({ x: rand() * PANEL_W, y: rand() * 210, r: 1 + rand() * 1.6 })),
    cobbles: Array.from({ length: 60 }, () => ({ x: 10 + rand() * 700, y: 404 + rand() * 26, r: 2 + rand() * 3 })),
    waves: Array.from({ length: 26 }, () => ({ x: rand() * PANEL_W, y: 452 + rand() * 76, w: 14 + rand() * 22 })),
    duckPos: [{ x: 300, y: 506 }, { x: 352, y: 522 }, { x: 398, y: 508 }],
    flagColorsSeed: ['#d94f4f', '#ffb26b', '#8be0a4', '#7ec8ff', '#ffd166', '#ff8fa3', '#c3a6ff', '#ffe066'],
  };
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}
function drawMoonGlyph(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath(); ctx.arc(x + r * 0.55, y - r * 0.25, r * 0.82, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}
function drawCloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ellipse(ctx, x, y, 42 * s, 17 * s); ellipse(ctx, x - 28 * s, y + 4 * s, 26 * s, 13 * s); ellipse(ctx, x + 30 * s, y + 4 * s, 30 * s, 14 * s);
}
function drawCat(ctx, x, y, hat) {
  ctx.fillStyle = '#3a3238';
  ellipse(ctx, x, y + 16, 20, 15); // body
  ctx.beginPath(); ctx.moveTo(x + 16, y + 22); ctx.quadraticCurveTo(x + 38, y + 16, x + 34, y - 6); ctx.lineTo(x + 27, y + 18); ctx.closePath(); ctx.fill(); // tail
  ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill(); // head
  ctx.beginPath(); ctx.moveTo(x - 13, y - 9); ctx.lineTo(x - 9, y - 22); ctx.lineTo(x - 2, y - 12); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 13, y - 9); ctx.lineTo(x + 9, y - 22); ctx.lineTo(x + 2, y - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9e8';
  ctx.beginPath(); ctx.moveTo(x - 9, y - 14); ctx.lineTo(x - 8, y - 19); ctx.lineTo(x - 5, y - 13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8be0a4';
  ctx.beginPath(); ctx.arc(x - 5, y - 1, 2.2, 0, Math.PI * 2); ctx.arc(x + 5, y - 1, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd9e8'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 3); ctx.lineTo(x - 7, y + 4); ctx.moveTo(x + 14, y + 3); ctx.lineTo(x + 7, y + 4);
  ctx.stroke();
  if (hat === 'cap') {
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(x, y - 10, 13, Math.PI, 0); ctx.fill();
    roundRect(ctx, x - 4, y - 12, 24, 6, 3); ctx.fill();
  } else if (hat === 'bow') {
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x - 14, y - 22); ctx.lineTo(x - 12, y - 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 14, y - 22); ctx.lineTo(x + 12, y - 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 14, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}
function drawDuck(ctx, x, y, flip) {
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, x, y, 17, 11);
  ctx.beginPath(); ctx.arc(x + flip * 12, y - 9, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath(); ctx.moveTo(x + flip * 18, y - 11); ctx.lineTo(x + flip * 27, y - 8); ctx.lineTo(x + flip * 18, y - 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(x + flip * 14, y - 11, 1.8, 0, Math.PI * 2); ctx.fill();
}

export function drawScene(ctx, scene, props) {
  const { palette, buildings, windowsLit, bulbs, pos, clouds, stars, cobbles, waves, duckPos, flagColorsSeed } = scene;
  const sky = ctx.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, palette.skyTop); sky.addColorStop(1, palette.skyBot);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_W, 340);
  if (palette.stars) { ctx.fillStyle = '#ffffff'; for (const s of stars) { ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); } }
  // moon / crescent
  ctx.save();
  if (props.moon === 'full') { ctx.fillStyle = '#fff6cf'; ctx.beginPath(); ctx.arc(pos.moon.x, pos.moon.y, 25, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.fillStyle = '#fff6cf'; drawMoonGlyph(ctx, pos.moon.x, pos.moon.y, 25); }
  ctx.restore();
  clouds.forEach((c, i) => drawCloud(ctx, c.x + (i === 1 ? props.cloudShift : 0), c.y, c.s, palette.stars ? 'rgba(200,210,240,0.5)' : 'rgba(255,255,255,0.85)'));
  // hills
  ctx.fillStyle = palette.hill;
  ctx.beginPath(); ctx.moveTo(0, 300);
  for (let x = 0; x <= PANEL_W; x += 60) ctx.lineTo(x, 268 + Math.sin(x * 0.02 + scene.level) * 16);
  ctx.lineTo(PANEL_W, 340); ctx.lineTo(0, 340); ctx.closePath(); ctx.fill();
  // string lights
  ctx.strokeStyle = 'rgba(40,34,30,0.65)'; ctx.lineWidth = 2;
  for (const [x0, y0, cx, cy, x1, y1] of [[20, 66, 250, 118, 470, 58], [120, 40, 380, 96, 700, 44], [30, 118, 240, 160, 460, 112]]) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
  }
  bulbs.forEach((b, i) => {
    const off = props.bulbsOff === i;
    ctx.fillStyle = off ? '#8d8d8d' : b.color;
    ctx.beginPath(); ctx.arc(b.x, b.y, off ? 4 : 6.5, 0, Math.PI * 2); ctx.fill();
    if (palette.glow && !off) { ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(b.x, b.y, 13, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  });
  // buildings
  buildings.forEach((b, bi) => {
    ctx.fillStyle = b.color; ctx.fillRect(b.x, b.top, b.w, 402 - b.top);
    ctx.fillStyle = b.roof;
    ctx.beginPath(); ctx.moveTo(b.x - 8, b.top); ctx.lineTo(b.x + b.w / 2, b.top - 34); ctx.lineTo(b.x + b.w + 8, b.top); ctx.closePath(); ctx.fill();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const wx = b.x + 22 + c * (b.w / 2 - 6), wy = b.top + 26 + r * 52;
      let lit = windowsLit[bi][r * 2 + c];
      if (bi === 1 && r === 1 && c === 1 && props.windowLitOverride >= 0) lit = props.windowLitOverride === 1;
      ctx.fillStyle = lit ? (palette.glow ? '#ffd166' : '#cfe9ff') : '#31405c';
      roundRect(ctx, wx, wy, 34, 42, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(60,44,30,0.8)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx + 17, wy); ctx.lineTo(wx + 17, wy + 42); ctx.stroke();
    }
    // awning over ground floor
    const ay = 318, [ca, cb] = AWNING_PAIRS[bi];
    const solid = props.awningMode[bi] === 'solid';
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = solid ? ca : (i % 2 ? cb : ca);
      ctx.beginPath();
      const ax = b.x + 14 + i * ((b.w - 28) / 6);
      ctx.moveTo(ax, ay); ctx.lineTo(ax + (b.w - 28) / 6, ay); ctx.lineTo(ax + (b.w - 28) / 6 + 7, ay + 20); ctx.lineTo(ax + 7, ay + 20); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5b4636'; ctx.fillRect(b.x + b.w / 2 - 15, 352, 30, 50);
  });
  // hanging sign between building 2 and 3
  ctx.strokeStyle = '#4a3525'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(pos.sign.x - 26, pos.sign.y - 34); ctx.lineTo(pos.sign.x + 26, pos.sign.y - 34); ctx.stroke();
  ctx.fillStyle = '#7a4a21'; roundRect(ctx, pos.sign.x - 26, pos.sign.y - 34, 52, 58, 6); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  if (props.signGlyph === 'star') drawStar(ctx, pos.sign.x, pos.sign.y - 5, 15);
  else drawMoonGlyph(ctx, pos.sign.x, pos.sign.y - 5, 14);
  // bunting flags between lamp tops
  ctx.strokeStyle = 'rgba(50,40,34,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(150, 196); ctx.quadraticCurveTo(360, 252, 560, 202); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    const x = (1 - t) * (1 - t) * 150 + 2 * (1 - t) * t * 360 + t * t * 560;
    const y = (1 - t) * (1 - t) * 196 + 2 * (1 - t) * t * 252 + t * t * 202;
    ctx.fillStyle = i === props.flagColorIndex ? props.flagColor : flagColorsSeed[i];
    ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.lineTo(x, y + 26); ctx.closePath(); ctx.fill();
  }
  // street lamps
  for (const lx of [112, 596]) {
    ctx.fillStyle = '#2f2a33'; ctx.fillRect(lx - 3, 296, 6, 108);
    const on = lx === 112 ? props.lampOn : true;
    ctx.fillStyle = on ? '#ffe29a' : '#9a958c';
    ctx.beginPath(); ctx.arc(lx, 288, 11, 0, Math.PI * 2); ctx.fill();
    if (palette.glow && on) { ctx.globalAlpha = 0.32; ctx.beginPath(); ctx.arc(lx, 288, 26, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.strokeStyle = '#2f2a33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(lx, 288, 13, Math.PI, 0); ctx.stroke();
  }
  // street + cobbles
  ctx.fillStyle = palette.street; ctx.fillRect(0, 402, PANEL_W, 34);
  ctx.fillStyle = 'rgba(90,70,50,0.45)';
  for (const c of cobbles) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill(); }
  // fruit cart (left foreground)
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(38, 378, 104, 34);
  ctx.fillStyle = '#6e4525'; ctx.fillRect(30, 368, 120, 12);
  ctx.fillStyle = '#4a3525'; ctx.beginPath(); ctx.arc(56, 416, 10, 0, Math.PI * 2); ctx.arc(124, 416, 10, 0, Math.PI * 2); ctx.fill();
  const fruitColor = props.fruit === 'red' ? '#e63946' : '#7bc950';
  for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) {
    ctx.fillStyle = fruitColor;
    ctx.beginPath(); ctx.arc(52 + c * 21, 372 - r * 13, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e7d32'; ctx.fillRect(50 + c * 21, 360 - r * 13, 4, 6);
  }
  // flower pot beside cart
  ctx.fillStyle = '#b55242';
  ctx.beginPath(); ctx.moveTo(pos.flower.x - 14, 396); ctx.lineTo(pos.flower.x + 14, 396); ctx.lineTo(pos.flower.x + 9, 418); ctx.lineTo(pos.flower.x - 9, 418); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 3;
  for (const dx of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(pos.flower.x, 398); ctx.lineTo(pos.flower.x + dx, 382); ctx.stroke(); }
  ctx.fillStyle = props.flowerColor;
  for (const dx of [-9, 0, 9]) { ctx.beginPath(); ctx.arc(pos.flower.x + dx, 378, 7, 0, Math.PI * 2); ctx.fill(); }
  // rope coil on dock
  if (props.ropeVisible) {
    ctx.strokeStyle = '#c9a876'; ctx.lineWidth = 5;
    for (const r of [16, 10, 5]) { ctx.beginPath(); ctx.arc(pos.rope.x, pos.rope.y, r, 0, Math.PI * 2); ctx.stroke(); }
  }
  // crates with cat (right foreground)
  ctx.fillStyle = '#a9783f';
  ctx.fillRect(592, 420, 64, 40); ctx.fillRect(600, 386, 52, 36);
  if (props.crates >= 3) ctx.fillRect(584, 356, 56, 34);
  ctx.strokeStyle = '#7a5527'; ctx.lineWidth = 3; ctx.strokeRect(592, 420, 64, 40); ctx.strokeRect(600, 386, 52, 36);
  if (props.crates >= 3) ctx.strokeRect(584, 356, 56, 34);
  drawCat(ctx, 632, props.crates >= 3 ? 344 : 374, props.catHat);
  // canal water
  const water = ctx.createLinearGradient(0, 436, 0, PANEL_H);
  water.addColorStop(0, palette.water); water.addColorStop(1, palette.waterDeep);
  ctx.fillStyle = water; ctx.fillRect(0, 436, PANEL_W, PANEL_H - 436);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  for (const w of waves) { ctx.beginPath(); ctx.arc(w.x, w.y, w.w / 2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  // boat 2 (right, fixed)
  ctx.fillStyle = '#2e8b8b';
  ctx.beginPath(); ctx.moveTo(448, 492); ctx.lineTo(586, 492); ctx.lineTo(562, 520); ctx.lineTo(474, 520); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a3525'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(516, 492); ctx.lineTo(516, 424); ctx.stroke();
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath(); ctx.moveTo(520, 430); ctx.lineTo(520, 486); ctx.lineTo(566, 486); ctx.closePath(); ctx.fill();
  // boat 1 (left, mutable sail/hull/lantern)
  ctx.fillStyle = props.boatHull;
  ctx.beginPath(); ctx.moveTo(96, 488); ctx.lineTo(272, 488); ctx.lineTo(244, 520); ctx.lineTo(126, 520); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a3525'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(184, 488); ctx.lineTo(184, 404); ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.moveTo(188, 410); ctx.lineTo(188, 482); ctx.lineTo(252, 482); ctx.closePath(); ctx.clip();
  if (props.sail === 'stripes') {
    const bandCols = ['#fff3e0', '#e63946', '#fff3e0', '#e63946', '#fff3e0'];
    bandCols.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(184, 406 + i * 16, 74, 16); });
  } else { ctx.fillStyle = '#fff3e0'; ctx.fillRect(184, 406, 74, 80); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,60,40,0.7)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(188, 410); ctx.lineTo(188, 482); ctx.lineTo(252, 482); ctx.closePath(); ctx.stroke();
  // hanging lantern on boat 1 stern
  ctx.strokeStyle = '#3a2c22'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(258, 470); ctx.lineTo(268, 452); ctx.stroke();
  ctx.fillStyle = props.boatLantern;
  ellipse(ctx, pos.boatLantern.x, pos.boatLantern.y + 8, 9, 12);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(pos.boatLantern.x - 4, pos.boatLantern.y - 6, 8, 4);
  // ducks
  for (let i = 0; i < props.ducks; i++) drawDuck(ctx, duckPos[i].x, duckPos[i].y, i % 2 ? -1 : 1);
}
