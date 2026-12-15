// The differences: each entry names a spot in the scene, a fair click radius and
// the prop change that makes the right-hand picture different there.

export function buildSet(level, scene) {
  const p = scene.pos;
  const byId = {
    sail: { x: p.sail.x + 30, y: p.sail.y + 4, r: 40, apply: (s) => { s.sail = 'plain'; } },
    hull: { x: p.hull.x, y: p.hull.y, r: 38, apply: (s) => { s.boatHull = '#2e8b8b'; } },
    fruit: { x: p.fruit.x, y: p.fruit.y - 6, r: 38, apply: (s) => { s.fruit = 'green'; } },
    catHat: { x: p.catHat.x, y: p.catHat.y - 12, r: 34, apply: (s) => { s.catHat = 'bow'; } },
    moon: { x: p.moon.x, y: p.moon.y, r: 36, apply: (s) => { s.moon = 'crescent'; } },
    boatLantern: { x: p.boatLantern.x, y: p.boatLantern.y + 8, r: 30, apply: (s) => { s.boatLantern = '#2ec4b6'; } },
    awning: { x: p.awning.x, y: p.awning.y + 10, r: 42, apply: (s) => { s.awningMode[1] = 'solid'; } },
    sign: { x: p.sign.x, y: p.sign.y - 5, r: 36, apply: (s) => { s.signGlyph = 'moon'; } },
    lamp: { x: p.lamp.x, y: p.lamp.y - 8, r: 34, apply: (s) => { s.lampOn = false; } },
    window: { x: p.window.x + 17, y: p.window.y + 21, r: 34, apply: (s, lit) => { s.windowLitOverride = lit ? 0 : 1; } },
    bulb: { x: p.bulb.x, y: p.bulb.y, r: 30, apply: (s) => { s.bulbsOff = 10; } },
    flag: { x: p.flag.x, y: p.flag.y + 12, r: 32, apply: (s) => { s.flagColor = '#39d0d8'; } },
    extraDuck: { x: p.ducks.x, y: p.ducks.y, r: 36, apply: (s) => { s.ducks = 3; } },
    flower: { x: p.flower.x, y: 384, r: 32, apply: (s) => { s.flowerColor = '#ffb703'; } },
    rope: { x: p.rope.x, y: p.rope.y, r: 34, apply: (s) => { s.ropeVisible = false; } },
    crates: { x: p.crates.x + 28, y: p.crates.y - 48, r: 40, apply: (s) => { s.crates = 2; } },
    cloud: { x: p.cloud.x, y: p.cloud.y, r: 44, apply: (s) => { s.cloudShift = 46; } },
  };
  const order = {
    1: ['sail', 'fruit', 'catHat', 'moon', 'hull'],
    2: ['awning', 'sign', 'lamp', 'boatLantern', 'sail', 'window', 'extraDuck'],
    3: ['bulb', 'flag', 'flower', 'rope', 'cloud', 'crates', 'window', 'boatLantern', 'moon'],
  }[level];
  const lit = scene.windowsLit[1][3];
  return order.map((id) => {
    const d = byId[id];
    return { id, x: d.x, y: d.y, r: d.r, apply: (s) => d.apply(s, lit) };
  });
}

export function changedProps(scene, differences) {
  const props = JSON.parse(JSON.stringify(scene.baseProps));
  for (const d of differences) d.apply(props);
  return props;
}
