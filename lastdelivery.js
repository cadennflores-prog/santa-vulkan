/* lastdelivery.js - "Santa's Last Delivery": a first-person 3D shooter mode.
   A masked gang wants the last presents. Beat every wave, then reach the final house. */
const GUNS = [
  { name: 'Candy Rifle', dmg: 22, rate: .12, mag: 30, extra: Infinity, load: 1.2, spread: .014, shots: 1, auto: true, kick: .011, snd: 'rifle' },
  { name: 'Snow Shotgun', dmg: 15, rate: .75, mag: 6, extra: 24, load: 1.6, spread: .06, shots: 8, kick: .05, snd: 'shotgun' },
  { name: 'Ornament Launcher', dmg: 120, rate: .85, mag: 3, extra: 6, load: 1.9, spread: 0, shots: 1, boom: 5.2, kick: .06, snd: 'launch' }
];
// hp, speed, size, points, and how each kind of thief fights
const THIEVES = {
  runner: { hp: 45, sp: 5.3, s: 1, pts: 50, coat: 0x2f8f57, hat: 0xc8202c, melee: 12 },
  shooter: { hp: 70, sp: 3.3, s: 1, pts: 75, coat: 0x2b3350, hat: 0x1c1a22, range: 24, every: 1.7, shots: 1, dmg: 9, cone: .035 },
  heavy: { hp: 230, sp: 2.1, s: 1.28, pts: 150, coat: 0xe07a24, hat: 0x5b3a30, range: 17, every: 2.4, shots: 5, dmg: 7, cone: .11 },
  boss: { hp: 1500, sp: 2.5, s: 2, pts: 1000, coat: 0x5a1f7a, hat: 0xf2b632, range: 30, every: 1.5, shots: 7, dmg: 8, cone: .13, bombs: true }
};
const WAVES = [{ shooter: 3, runner: 2 }, { shooter: 5, runner: 4 }, { shooter: 5, runner: 5, heavy: 1 }, { shooter: 7, runner: 5, heavy: 2 }, { shooter: 7, runner: 8, heavy: 3 }, { boss: 1, shooter: 5, runner: 5 }];
const EDGE = 38;

function modelThief(g, k, kind) {
  g.cyl(0, .72, 0, .36, .33, .72, 10, k.coat).ball(0, 1.42, 0, .34, k.coat, 0, 1.05, .5, .85, 10);
  if (kind === 'runner' || kind === 'shooter') [.82, 1.02, 1.22].forEach(y => g.cyl(0, y, 0, .37, .365, .09, 10, C.white));
  if (kind === 'heavy') g.box(0, .8, .3, .5, .6, .14, C.black).box(0, .8, -.32, .5, .6, .14, C.black).box(0, 1.1, .39, .4, .08, .02, C.gold, .6);
  if (kind === 'boss') g.box(0, .95, .33, .24, .5, .06, C.white).box(0, .9, .37, .09, .5, .04, C.red).cyl(0, .68, 0, .39, .39, .1, 10, C.black).box(0, .68, .38, .2, .13, .06, C.gold, .4);
  g.cyl(0, .68, 0, .37, .37, .08, 10, C.black);
  g.ball(0, 1.75, 0, .27, C.skin, 0, 1, 1.05, 1, 11).cyl(0, 1.73, 0, .278, .278, .14, 12, C.black);
  [-.1, .1].forEach(x => g.ball(x, 1.8, .255, .05, C.white, .5, 1, 1, .6, 6).ball(x, 1.8, .285, .022, C.black, 0, 1, 1, .6, 5));
  g.box(0, 1.6, .25, .15, .03, .03, 0x7a3b2c);
  if (kind === 'boss') g.cyl(0, 1.9, 0, .44, .44, .05, 14, C.black).cyl(0, 1.94, 0, .28, .3, .42, 14, C.black).cyl(0, 1.97, 0, .295, .295, .1, 14, k.hat, .3);
  else g.ball(0, 1.84, -.01, .285, k.hat, 0, 1, .95, 1, 10, 0, .5).cyl(0, 1.83, 0, .295, .295, .09, 11, k.hat);
}
function modelGun(g, i) { // barrel points along +z
  if (i === 0) {
    for (let k = 0; k < 9; k++) g.at(0, .05, .12 + k * .075, 0, 1, g => g.cyl(0, 0, 0, .035, .035, .076, 8, k % 2 ? C.white : C.red, .12), 1.5708);
    g.box(0, -.03, 0, .09, .15, .36, C.red).box(0, .115, .02, .03, .04, .22, C.gold, .3).box(0, -.2, .1, .06, .2, .09, C.white).box(0, -.19, -.1, .06, .18, .08, C.dkwood).box(0, -.06, -.28, .07, .15, .24, C.dkwood);
  } else if (i === 1) {
    [-.034, .034].forEach(x => g.at(x, .06, .1, 0, 1, g => g.cyl(0, 0, 0, .033, .036, .66, 8, 0x9fc4ea), 1.5708)); g.box(0, -.04, 0, .11, .15, .3, 0x5f8fc4).box(0, -.04, .38, .13, .08, .22, C.wood).box(0, -.19, -.1, .07, .18, .08, C.dkwood).box(0, -.08, -.3, .08, .17, .28, C.wood).box(0, .1, .72, .02, .03, .02, C.gold, 1);
  } else {
    g.at(0, .04, .02, 0, 1, g => g.cyl(0, 0, 0, .085, .1, .6, 12, C.dkgreen).cyl(0, .58, 0, .12, .12, .06, 12, C.gold, .3).cyl(0, .06, 0, .115, .115, .06, 12, C.gold, .3), 1.5708); g.ball(0, .04, .62, .07, C.red, .4, 1, 1, 1, 8).box(0, -.19, -.06, .07, .2, .09, C.dkwood).box(0, -.04, -.22, .1, .13, .3, C.dkgreen);
  }
  // Santa's mittens and sleeves
  g.ball(0, -.12, -.08, .075, C.dkgreen, 0, 1, 1, 1.2, 8).bar([0, -.15, -.12], [-.1, -.32, -.5], .13, C.red).ball(-.02, -.05, .32, .075, C.dkgreen, 0, 1, .9, 1.2, 8).bar([.0, -.09, .28], [.2, -.34, -.1], .13, C.red);
}

const Last = {
  built: false, sens: 1, calm: 0,
  build() {
    if (this.built) return; this.built = true; this.boxes = [];
    const land = new Geo(), g = new Geo(), r = rng(2412), solid = (x, z, w, d, h) => this.boxes.push([x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2]);
    // snowy ground in little tiles, with a cleared road up the middle
    const E = EDGE + 26, st = 3, H = (x, z) => { const o = Math.max(Math.abs(x), Math.abs(z)) - EDGE - 2; return o > 0 ? Math.min(7, o * .4) + noise([x, 0, z], .15) * 1.2 : 0; };
    for (let x = -E; x < E; x += st) for (let z = -E; z < E; z += st) {
      const k = noise([x, 0, z], .13) * .5 + .5, road = Math.abs(x) < 4 && Math.abs(z) < 33 || Math.abs(z + 4) < 3 && Math.abs(x) < 33, col = V.lerp(rgb(road ? 0xb9c6da : 0xe9f1ff), rgb(road ? 0xa7b5cc : 0xc7d8f2), k);
      const p = [[x, H(x, z), z], [x + st, H(x + st, z), z], [x + st, H(x + st, z + st), z + st], [x, H(x, z + st), z + st]]; land.quad(p[0], p[1], p[2], p[3], [x, -99, z], col);
    }
    const house = (x, z, turn, style, col, s = 1.25) => { g.at(x, 0, z, turn, s, g => modelHouse(g, style, col)); const q = Math.abs(Math.sin(turn)) > .5; solid(x, z, (q ? 5.4 : 6.8) * s, (q ? 6.8 : 5.4) * s, 9); };
    const Q = Math.PI / 2; house(-21, -17, Q, 'cabin', 0x99402f); house(-21, 7, Q, 'chalet', 0); house(-21, 27, Q, 'cabin', 0x8c5a35); house(21, -17, -Q, 'chalet', 0); house(21, 7, -Q, 'cabin', 0x4f6f8c); house(21, 27, -Q, 'chalet', 0); house(0, -33, 0, 'chalet', 0, 1.35);
    pine(g, 0, 2, 2.7, true, true); g.cyl(0, 0, 2, 3, 2.8, .5, 14, C.stone); solid(0, 2, 5, 5, 10);
    // things to hide behind
    this.cover = [[-9, 14, 0], [9, 15, 0], [-10, -8, 1], [10, -8, 1], [0, -14, 0], [0, 15.5, 0], [-12, 21, 1], [12, 20, 1], [-7, -21, 0], [8, -21, 0]];
    for (const [x, z, t] of this.cover) { const w = t ? 1.2 : 4.4, d = t ? 4.4 : 1.2; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) g.box(x + (t ? 0 : (i - 2) * .88), j * .56, z + (t ? (i - 2) * .88 : 0), t ? 1.2 - j * .2 : .85, .55, t ? .85 : 1.2 - j * .2, (i + j) % 2 ? 0xdbe8fb : 0xc6d8f0); solid(x, z, w, d, 1.12); }
    [[-13, 0], [13, 0], [-14, -27], [14, -28], [-9, 30], [10, 31]].forEach(([x, z], i) => { g.at(x, 0, z, 0, 2.3, g => modelGift(g, i)); g.at(x + .1, 1.45, z, .5, 1.3, g => modelGift(g, i + 2)); solid(x, z, 1.95, 1.95, 2.3); });
    [[-6, -8], [6, -8], [-6, 9], [6, 9], [-6, 25], [6, 25], [-6, -26], [6, -26]].forEach(([x, z]) => { lamp(g, x, z); solid(x, z, .3, .3, 3); }); this.lampP = [[-6, 2.7, -8], [6, 2.7, -8], [-6, 2.7, 9], [6, 2.7, 9], [-6, 2.7, 25], [6, 2.7, 25], [-6, 2.7, -26], [6, 2.7, -26]];
    snowman(g, -13, 11, 1); snowman(g, 14, -2.8, -1); solid(-13, 11, 1, 1, 2.3); solid(14, -2.8, 1, 1, 2.3);
    // the sleigh, stuck in a snow bank
    g.at(3.5, .1, 33, 2.6, 1, g => { modelSleigh(g); }, .08, .16); solid(3.5, 33, 3.4, 3.8, 2); g.ball(3.5, 0, 34.5, 2.2, C.snow, 0, 1.4, .5, 1, 9);
    // fence and forest all round
    for (let i = -EDGE; i < EDGE; i += 2) [[i + 1, -EDGE - .6, 0], [i + 1, EDGE + .6, 0], [-EDGE - .6, i + 1, 1], [EDGE + .6, i + 1, 1]].forEach(([x, z, t]) => { g.box(x, .4, z, t ? .1 : 2, .16, t ? 2 : .1, C.wood).box(x, .95, z, t ? .1 : 2, .16, t ? 2 : .1, C.wood).box(x, 0, z, .22, 1.35, .22, C.dkwood); });
    for (let i = 0; i < 90; i++) { const a = r() * 6.283, q = EDGE + 5 + r() * 15, x = clamp(Math.cos(a) * q * 1.4, -q, q), z = clamp(Math.sin(a) * q * 1.4, -q, q); g.at(0, H(x, z) - .2, 0, 0, 1, g => pine(g, x, z, 1.3 + r() * 1.1, true, r() < .08)); }
    this.map = [...g.split(18), ...land.split(32).map(m => { m.late = true; return m; })];
    const mk = f => { const q = new Geo(); f(q); return q.mesh(); };
    this.models = {}; for (const [k, t] of Object.entries(THIEVES)) this.models[k] = { body: mk(g => modelThief(g, t, k)), arm: mk(g => g.ball(0, -.22, 0, .12, t.coat, 0, 1, 2.3, 1, 8).ball(0, -.55, 0, .1, C.black, 0, 1, 1, 1, 7)), leg: mk(g => g.cyl(0, -.62, 0, .12, .15, .66, 8, 0x2a2f42).box(0, -.72, .07, .22, .14, .38, C.black)) };
    this.eGun = mk(g => g.box(0, -.05, .1, .08, .12, .5, C.black).box(0, -.2, -.05, .07, .18, .09, C.dkwood).cyl(0, 0, 0, .001, .001, .001, 3, C.black).box(0, 0, .4, .05, .05, .3, 0x565c6c)); this.bat = mk(g => g.at(0, 0, 0, 0, 1, g => g.cyl(0, 0, 0, .04, .09, 1.05, 8, 0xc98f55), 1.2));
    this.guns = GUNS.map((_, i) => mk(g => modelGun(g, i))); this.ball = mk(g => g.ball(0, 0, 0, .2, C.red, .8, 1, 1, 1, 9).cyl(0, .17, 0, .06, .06, .07, 6, C.gold, .5)); this.coal = mk(g => g.ball(0, 0, 0, .34, 0x2a2430, 0, 1, .9, 1, 5).ball(0, .1, 0, .2, 0xff6a22, 1.6, 1, .9, 1, 5)); this.ammo = mk(g => g.box(0, 0, 0, .7, .4, .5, C.dkgreen).box(0, .4, 0, .74, .08, .54, C.gold, .4).box(0, .12, .26, .4, .16, .02, C.white, .3));
    // grid used by the thieves to find their way
    const N = this.N = EDGE * 2; this.wall = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (this.hits(i - EDGE + .5, j - EDGE + .5, .55)) this.wall[j * N + i] = 1; this.flow = new Int16Array(N * N);
  },
  hits(x, z, r) { return this.boxes.some(b => x > b[0] - r && x < b[3] + r && z > b[2] - r && z < b[5] + r); },
  push(o, r) {
    for (const b of this.boxes) { if (o.y > b[4] - .05) continue; const cx = clamp(o.x, b[0], b[3]), cz = clamp(o.z, b[2], b[5]), dx = o.x - cx, dz = o.z - cz, l = Math.hypot(dx, dz); if (l >= r) continue; if (l > .0001) { o.x = cx + dx / l * r; o.z = cz + dz / l * r; } else { const q = [o.x - b[0], b[3] - o.x, o.z - b[2], b[5] - o.z], m = q.indexOf(Math.min(...q)); if (m === 0) o.x = b[0] - r; else if (m === 1) o.x = b[3] + r; else if (m === 2) o.z = b[2] - r; else o.z = b[5] + r; } }
    o.x = clamp(o.x, -EDGE + r, EDGE - r); o.z = clamp(o.z, -EDGE + r, EDGE - r);
  },
  // how far a straight line travels before it meets a wall or the ground
  ray(o, d, max) {
    let best = max; if (d[1] < -.0001) best = Math.min(best, -o[1] / d[1]);
    for (const b of this.boxes) { let a = 0, c = best; for (let k = 0; k < 3 && a <= c; k++) { if (Math.abs(d[k]) < 1e-6) { if (o[k] < b[k] || o[k] > b[k + 3]) c = -1; continue; } let p = (b[k] - o[k]) / d[k], q = (b[k + 3] - o[k]) / d[k]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); c = Math.min(c, q); } if (a <= c && a < best) best = a; }
    return best;
  },
  sees(a, b) { const d = V.sub(b, a), l = V.len(d); return this.ray(a, V.mul(d, 1 / l), l) >= l - .05; },
  ballHit(o, d, c, r) { const q = V.sub(c, o), t = V.dot(q, d); if (t < 0) return -1; const m = V.dot(q, q) - t * t; return m < r * r ? t - Math.sqrt(r * r - m) : -1; },

  begin() {
    this.build(); Object.assign(this, { p: { x: 0, y: 0, z: 27, vx: 0, vz: 0, vy: 0, yaw: Math.PI, pitch: 0, hp: 100, step: 0 }, foes: [], shots: [], drops: [], parts: [], wave: -1, queue: [], rest: 3.5, gun: 0, cool: 0, loading: 0, kick: 0, flash: 0, score: 0, kos: 0, heads: 0, time: 0, hurt: 0, shake: 0, won: false, fire: false, look: [0, 0], flowT: 0, spawnT: 0, hit: 0 });
    Blood.clear(); this.calm = performance.now() + 250; // ignore the mouse for a moment so the view does not jump
    this.mags = GUNS.map(g => g.mag); this.extra = GUNS.map(g => g.extra);
    Game.mode = 'last'; Game.paused = false; document.body.classList.add('last'); UI.show(null); UI.prompt(''); Snd.play('bells'); Snd.wind(0); Snd.fxp('hoho'); this.lock();
    UI.toast('The Naughty List gang wants the last presents!');
  },
  leave() { document.body.classList.remove('last'); this.fire = false; if (document.pointerLockElement) document.exitPointerLock(); },
  lock() { if (document.body.classList.contains('touch')) return; try { const q = $('view').requestPointerLock(); if (q && q.catch) q.catch(() => { }); } catch (e) { } },
  wire() {
    const v = $('view'), on = () => Game.mode === 'last' && !Game.paused; let had = false, last = null;
    addEventListener('mousemove', e => { if (on() && !document.body.classList.contains('touch') && performance.now() > this.calm && Math.abs(e.movementX) < 260 && Math.abs(e.movementY) < 260) { this.look[0] += e.movementX; this.look[1] += e.movementY; } });
    addEventListener('mousedown', e => { if (!on() || e.target !== v || document.body.classList.contains('touch')) return; if (!document.pointerLockElement) this.lock(); if (e.button === 0) { this.fire = true; this.tap = true; } });
    addEventListener('mouseup', () => { if (!document.body.classList.contains('touch')) this.fire = false; });
    addEventListener('wheel', e => { if (on()) this.swap((this.gun + (e.deltaY > 0 ? 1 : 2)) % 3); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.calm = performance.now() + 120; this.look = [0, 0]; if (document.pointerLockElement) had = true; else if (had) { had = false; if (on()) Game.pause(); } });
    // touch: drag anywhere on the picture, or on the Fire button, to aim
    const drag = el => { let id = null; el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !on()) return; id = e.pointerId; last = last || {}; last[id] = [e.clientX, e.clientY]; el.setPointerCapture(id); if (el === $('tFire')) { this.fire = true; this.tap = true; } }); el.addEventListener('pointermove', e => { if (e.pointerId !== id || !last[id]) return; const q = last[id]; this.look[0] += (e.clientX - q[0]) * 2.6; this.look[1] += (e.clientY - q[1]) * 2.6; last[id] = [e.clientX, e.clientY]; }); const up = e => { if (e.pointerId === id) { id = null; if (el === $('tFire')) this.fire = false; } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); };
    drag(v); drag($('tFire')); $('tGun').addEventListener('click', () => { if (on()) this.swap((this.gun + 1) % 3); });
  },
  swap(i) { if (i === this.gun) return; this.gun = i; this.loading = 0; this.cool = .3; this.drawn = .3; Snd.fxp('reload'); },
  reload() { const g = GUNS[this.gun]; if (this.loading > 0 || this.mags[this.gun] >= g.mag) return; if (!this.extra[this.gun]) { return; } this.loading = g.load; Snd.fxp('reload'); },
  puff(p, n, cols, sp, s, l) { for (let i = 0; i < n && this.parts.length < 700; i++) this.parts.push({ p: p.slice(), v: [(Math.random() - .5) * sp, Math.random() * sp * .6, (Math.random() - .5) * sp], c: cols[i % cols.length], s: s * (.6 + Math.random() * .7), l: l * (.5 + Math.random() * .5), m: l, g: 7 }); },
  eye() { const p = this.p; return [p.x, p.y + 1.7 + Math.sin(p.step * 2) * .035, p.z]; },
  aim() { const p = this.p; return [Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), Math.cos(p.yaw) * Math.cos(p.pitch)]; },
  shoot() {
    const g = GUNS[this.gun]; if (this.cool > 0 || this.loading > 0) return;
    if (this.mags[this.gun] <= 0) { if (this.extra[this.gun]) this.reload(); else { Snd.fxp('no'); this.cool = .4; UI.toast('Out of ammo! Press 1 for the Candy Rifle'); } return; }
    this.mags[this.gun]--; this.cool = g.rate; this.flash = .05; this.kick = Math.min(1, this.kick + (g.auto ? .35 : 1)); this.p.pitch = Math.min(1.4, this.p.pitch + g.kick); Snd.fxp(g.snd);
    const o = this.eye(), f = this.aim(), rt = V.norm(V.cross(f, [0, 1, 0])), up = V.cross(rt, f), mz = V.add(V.mad(o, f, 1.1), V.add(V.mul(rt, .27), V.mul(up, -.2)));
    if (g.boom) { this.shots.push({ p: V.mad(o, f, .8), v: V.add(V.mul(f, 27), [0, 3, 0]), mine: true, boom: g.boom, dmg: g.dmg, l: 3, g: 12 }); return; }
    for (let i = 0; i < g.shots; i++) {
      const d = V.norm(V.add(f, V.add(V.mul(rt, (Math.random() - .5) * 2 * g.spread), V.mul(up, (Math.random() - .5) * 2 * g.spread)))); let t = this.ray(o, d, 90), who = null, head = false;
      for (const e of this.foes) { if (e.out) continue; const s = e.t.s; for (const [y, r, h] of [[1.78, .31, 1], [1.3, .42], [.9, .42], [.4, .34]]) { const q = this.ballHit(o, d, [e.x, y * s, e.z], r * s); if (q >= 0 && q < t) { t = q; who = e; head = !!h; } } }
      const hit = V.mad(o, d, t), n = g.shots > 1 ? 5 : 9; for (let k = 1; k < n; k++) this.parts.push({ p: V.lerp(mz, hit, k / n * Math.min(1, 26 / t)), v: [0, 0, 0], c: g.shots > 1 ? [.5, .8, 1] : k % 2 ? [1, .25, .25] : [1, .9, .9], s: .13, l: .09, m: .09, g: 0 });
      if (who) { Blood.spray(hit, d, g.shots > 1 ? 2 : head ? 9 : 5, head ? 5 : 3.8); this.damage(who, g.dmg * (head ? 2 : 1) * (g.shots > 1 ? clamp(1.35 - t / 22, .25, 1) : 1), head); this.puff(hit, 4, [[.8, .9, 1], [1, 1, 1]], 4, .22, .4); } else if (t < 89) this.puff(hit, 3, [[.7, .8, 1]], 3, .16, .35);
    }
  },
  damage(e, n, head) {
    if (e.out) return; e.hp -= n; e.flash = .1; this.hit = .14; this.hitHead = head; Snd.fxp('hit'); if (e.hp > 0) return;
    e.out = .001; this.kos++; if (head) this.heads++; this.score += e.t.pts + (head ? 25 : 0); if (Blood.on) { Blood.spray([e.x, 1.2 * e.t.s, e.z], [0, 0, 0], 20 * e.t.s | 0, 5.5); Blood.splat(e.x - Math.sin(e.a) * .9 * e.t.s, e.z - Math.cos(e.a) * .9 * e.t.s, .95 * e.t.s, .9); this.puff([e.x, .6, e.z], 10, [[.7, .8, 1]], 6, .3, .8); } else this.puff([e.x, 1.2 * e.t.s, e.z], 26, FAIRY.map(rgb), 9, .34, 1.1); Snd.fxp('star');
    const r = Math.random(); if (e.kind === 'heavy' || e.kind === 'boss' || r < .42) this.drops.push({ x: e.x, z: e.z, kind: e.kind === 'heavy' || r < .22 ? 'ammo' : 'cookie', t: 0 });
  },
  boom(p, r, dmg, mine) {
    Snd.fxp('boom'); this.puff(p, 60, [[1, .6, .2], [1, .85, .4], [.8, .9, 1], [1, .25, .2]], 16, .6, .9); this.blast = { p, t: .25 }; const me = this.p, md = Math.hypot(me.x - p[0], me.z - p[2]); this.shake = Math.max(this.shake, clamp(1 - md / 20, 0, 1));
    if (mine) for (const e of this.foes) { const d = Math.hypot(e.x - p[0], e.z - p[2]); if (d < r + .4 * e.t.s) this.damage(e, dmg * clamp(1.25 - d / r, .3, 1)); } else if (md < r) this.ouch(dmg * clamp(1.2 - md / r, .3, 1), p[0], p[2]);
  },
  ouch(n, x, z) { if (this.p.hp <= 0 || this.won) return; this.p.hp -= n; this.hurt = 1; Blood.spray([this.p.x, this.p.y + 1, this.p.z], [0, 0, 0], 5, 3); this.shake = Math.max(this.shake, .35); Snd.fxp('hurt'); if (this.p.hp <= 0) { this.p.hp = 0; this.done(false); } },
  spawn(kind) {
    const S = [[-32, -33], [32, -33], [-33, -4], [33, -4], [-32, 17], [32, 17], [-11, -34], [11, -34], [-33, 34], [33, 34], [-13, -14], [13, -14]].filter(s => Math.hypot(s[0] - this.p.x, s[1] - this.p.z) > 17), far = S.filter(s => !this.sees([s[0], 1.7, s[1]], this.eye())), L = far.length ? far : S, s = kind === 'boss' ? (this.p.z < -8 ? [0, 22] : [0, -24]) : L[Math.random() * L.length | 0], t = THIEVES[kind];
    this.foes.push({ kind, t, hp: t.hp, x: s[0] + Math.random() - .5, y: 0, z: s[1] + Math.random() - .5, a: 0, ph: Math.random() * 6, v: 0, cool: 1 + Math.random(), wind: 0, side: Math.random() < .5 ? 1 : -1, sideT: 0, out: 0, flash: 0 }); this.puff([s[0], .5, s[1]], 14, [[.7, .85, 1]], 6, .4, .7);
  },
  findWay() { // flood out from Santa so every thief knows which way is closer
    const N = this.N, F = this.flow.fill(-1), i0 = clamp(this.p.x + EDGE | 0, 0, N - 1), j0 = clamp(this.p.z + EDGE | 0, 0, N - 1), q = [j0 * N + i0]; F[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { const c = q[h], i = c % N, j = c / N | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b, n = z * N + x; if (x >= 0 && z >= 0 && x < N && z < N && F[n] < 0 && !this.wall[n]) { F[n] = F[c] + 1; q.push(n); } } }
  },
  wayFrom(e) {
    const N = this.N, i = clamp(e.x + EDGE | 0, 0, N - 1), j = clamp(e.z + EDGE | 0, 0, N - 1); let b = this.flow[j * N + i], t = null; if (b < 0) b = 9999;
    for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const x = i + a, z = j + c; if (!a && !c || x < 0 || z < 0 || x >= N || z >= N) continue; const f = this.flow[z * N + x]; if (f < 0 || f >= b || a && c && (this.wall[j * N + x] || this.wall[z * N + i])) continue; b = f; t = [x - EDGE + .5, z - EDGE + .5]; }
    return t || [this.p.x, this.p.z];
  },

  update(dt) {
    const p = this.p, k = Input.k; this.time += dt; const S = .0022 * this.sens; p.yaw -= clamp(this.look[0], -400, 400) * S; p.pitch = clamp(p.pitch - clamp(this.look[1], -400, 400) * S, -1.4, 1.4); this.look = [0, 0];
    // walking and jumping
    const [ax, ay] = Input.axis(), m = Math.max(1, Math.hypot(ax, ay)), sp = k.ShiftLeft && ay > 0 ? 9.4 : 6.4, s = Math.sin(p.yaw), c = Math.cos(p.yaw), wx = (s * ay - c * ax) / m * sp, wz = (c * ay + s * ax) / m * sp, q = Math.min(1, dt * 11); p.vx += (wx - p.vx) * q; p.vz += (wz - p.vz) * q; p.x += p.vx * dt; p.z += p.vz * dt; this.push(p, .45);
    let fl = 0; for (const b of this.boxes) if (p.x > b[0] - .3 && p.x < b[3] + .3 && p.z > b[2] - .3 && p.z < b[5] + .3 && p.y > b[4] - .3) fl = Math.max(fl, b[4]);
    p.vy -= 19 * dt; p.y += p.vy * dt; const land = p.y <= fl; if (land) { p.y = fl; p.vy = 0; if (Input.pressed('Space')) { p.vy = 7.4; } } const mv = Math.hypot(p.vx, p.vz); if (land && mv > 1) { const o = p.step; p.step += mv * dt * .8; if (Math.floor(o / Math.PI) !== Math.floor(p.step / Math.PI)) Snd.fxp('step'); }
    // guns
    ['Digit1', 'Digit2', 'Digit3'].forEach((d, i) => { if (Input.pressed(d)) this.swap(i); }); this.cool -= dt; this.flash -= dt; this.hit -= dt; this.kick *= Math.exp(-dt * 11); this.shake *= Math.exp(-dt * 5); this.hurt = Math.max(0, this.hurt - dt * 1.8); this.drawn = Math.max(0, (this.drawn || 0) - dt); if (this.blast && (this.blast.t -= dt) < 0) this.blast = null;
    if (this.loading > 0 && (this.loading -= dt) <= 0) { const g = GUNS[this.gun], n = Math.min(g.mag - this.mags[this.gun], this.extra[this.gun]); this.mags[this.gun] += n; this.extra[this.gun] -= n; }
    if (Input.pressed('KeyR')) this.reload(); if (this.fire && GUNS[this.gun].auto || this.tap) this.shoot(); this.tap = false;
    // waves
    const alive = this.foes.filter(e => !e.out).length;
    if (!this.won) {
      if (this.rest > 0) { if ((this.rest -= dt) <= 0) { this.wave++; const w = WAVES[this.wave]; this.queue = []; for (const [n, x] of Object.entries(w)) for (let i = 0; i < x; i++) this.queue.push(n); this.queue.sort((a, b) => (a === 'boss' ? -1 : b === 'boss' ? 1 : Math.random() - .5)); UI.toast(w.boss ? 'Final wave: The Coal Boss!' : 'Wave ' + (this.wave + 1) + ' of ' + WAVES.length); Snd.fxp('jingle'); } }
      else if (this.queue.length) { if ((this.spawnT -= dt) < 0 && alive < 5 + this.wave) { this.spawn(this.queue.shift()); this.spawnT = 1.1; } }
      else if (!alive) { this.score += 200; if (this.wave === WAVES.length - 1) { this.won = true; UI.toast('They ran away! Take the present to the golden house'); Snd.fxp('win'); } else { this.rest = 5; p.hp = Math.min(100, p.hp + 20); this.extra[1] += 6; this.extra[2] += 1; UI.toast('Wave clear! +20 health'); Snd.fxp('place'); } }
    }
    // thieves
    if ((this.flowT -= dt) < 0) { this.flowT = .35; this.findWay(); } const eye = this.eye();
    for (const e of this.foes) {
      if (e.out) { e.out += dt; continue; } const t = e.t, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1, from = [e.x, 1.4 * t.s, e.z], see = d < 40 && this.sees(from, [eye[0], eye[1] - .3, eye[2]]); e.flash -= dt; e.cool -= dt; let mx = 0, mz = 0, face = Math.atan2(dx, dz);
      if (t.melee) { if (d > 1.35) { const w = see ? [p.x, p.z] : this.wayFrom(e), l = Math.hypot(w[0] - e.x, w[1] - e.z) || 1; mx = (w[0] - e.x) / l; mz = (w[1] - e.z) / l; } if (d < 1.9 && Math.abs(p.y) < 1.6 && e.cool <= 0) { e.cool = 1; e.wind = .3; this.ouch(t.melee); } e.wind = Math.max(0, e.wind - dt); }
      else {
        if (see && d < t.range) { if ((e.sideT -= dt) < 0) { e.sideT = 1 + Math.random() * 1.6; e.side = [-1, 1, 0][Math.random() * 3 | 0]; } mx = -dz / d * e.side * .6; mz = dx / d * e.side * .6; if (d < 6) { mx -= dx / d * .6; mz -= dz / d * .6; }
          if (e.cool <= 0 && !e.wind) e.wind = .45; if (e.wind > 0 && (e.wind -= dt) <= 0) { e.wind = 0; e.cool = t.every * (.8 + Math.random() * .5); Snd.fxp('eshot'); const o = V.add(from, [Math.sin(e.a) * .7 * t.s, 0, Math.cos(e.a) * .7 * t.s]);
            if (t.bombs && Math.random() < .4) { const T = clamp(d / 15, .6, 1.8); this.shots.push({ p: [e.x, 3.6, e.z], v: [dx / T, (0 - 3.6 + 6 * T * T) / T, dz / T], boom: 4, dmg: 26, l: 4, g: 12 }); }
            else for (let i = 0; i < t.shots; i++) { const w = V.norm(V.sub([eye[0], eye[1] - .35, eye[2]], o)), v = V.norm(V.add(w, [(Math.random() - .5) * 2 * t.cone, (Math.random() - .5) * t.cone, (Math.random() - .5) * 2 * t.cone])); this.shots.push({ p: o.slice(), v: V.mul(v, 21), dmg: t.dmg, l: 2.4, g: 0 }); } } }
        else { e.wind = 0; const w = this.wayFrom(e), l = Math.hypot(w[0] - e.x, w[1] - e.z) || 1; mx = (w[0] - e.x) / l; mz = (w[1] - e.z) / l; face = Math.atan2(mx, mz); }
      }
      for (const o of this.foes) if (o !== e && !o.out) { const a = e.x - o.x, b = e.z - o.z, l = Math.hypot(a, b); if (l < 1.3 && l > .01) { mx += a / l * .7; mz += b / l * .7; } }
      e.x += mx * t.sp * dt; e.z += mz * t.sp * dt; this.push(e, .45); e.v = Math.min(1, Math.hypot(mx, mz)); e.ph += dt * t.sp * 2.3 * e.v; const da = ((face - e.a + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; e.a += da * Math.min(1, dt * 9);
    }
    this.foes = this.foes.filter(e => e.out < 1.1);
    // flying shots
    for (const b of this.shots) {
      const o = b.p; b.v[1] -= b.g * dt; b.l -= dt; const n = V.mad(o, b.v, dt), d = V.sub(n, o), l = V.len(d), u = V.mul(d, 1 / (l || 1)), w = this.ray(o, u, l + .001) < l; let bang = w || b.l <= 0;
      if (b.mine) { for (const e of this.foes) if (!e.out && Math.hypot(e.x - n[0], e.z - n[2]) < .7 * e.t.s && n[1] < 2.1 * e.t.s) bang = true; }
      else if (Math.hypot(p.x - n[0], p.z - n[2]) < .5 && n[1] > p.y && n[1] < p.y + 1.95) { b.l = 0; if (b.boom) bang = true; else this.ouch(b.dmg); }
      if (bang && b.boom) this.boom([o[0], Math.max(.3, o[1]), o[2]], b.boom, b.dmg, b.mine); else if (w) this.puff(o, 3, [[1, .5, .2]], 3, .15, .3); if (bang) b.l = 0; b.p = n;
    }
    this.shots = this.shots.filter(b => b.l > 0);
    for (const d of this.drops) { d.t += dt; if (Math.hypot(d.x - p.x, d.z - p.z) < 1.5) { if (d.kind === 'cookie') { if (p.hp >= 100) continue; p.hp = Math.min(100, p.hp + 25); Snd.fxp('munch'); UI.toast('Cookies! +25 health'); } else { this.extra[1] += 8; this.extra[2] += 2; Snd.fxp('reload'); UI.toast('More ammo!'); } d.t = 99; } } this.drops = this.drops.filter(d => d.t < 40);
    for (const a of this.parts) { a.l -= dt; a.v[1] -= a.g * dt; a.p = V.mad(a.p, a.v, dt); if (a.p[1] < .05 && a.g) { a.p[1] = .05; a.v = [a.v[0] * .5, 0, a.v[2] * .5]; } } this.parts = this.parts.filter(a => a.l > 0);
    Blood.update(dt);
    // the very last delivery
    if (this.won && Math.hypot(p.x, p.z + 28.4) < 3.6) { UI.prompt('Leave the last present'); if (Input.pressed('KeyE')) this.done(true); } else UI.prompt('');
    this.hud();
  },
  done(ok) {
    if (Game.mode !== 'last') return; Game.mode = 'lastend'; UI.prompt(''); this.leave(); if (ok) { this.score += 1000 + Math.round(this.p.hp) * 5; Snd.fxp('win'); Snd.fxp('hoho'); } else Snd.fxp('caught');
    let best = 0; try { best = +localStorage.getItem('santa-last-best') || 0; if (this.score > best) localStorage.setItem('santa-last-best', this.score); } catch (e) { }
    const T = Math.round(this.time), stars = ok ? (this.p.hp >= 50 ? 3 : 2) : this.wave >= 3 ? 1 : 0;
    Game.results(ok ? 'Last delivery done!' : 'They got the presents', ok ? 'The final present is at the door. Christmas is saved.' : 'You made it to wave ' + (this.wave + 1) + ' of ' + WAVES.length + '. Try again!', stars, [['Score', this.score], ['Best score', Math.max(best, this.score)], ['Thieves knocked out', this.kos], ['Headshots', this.heads], ['Time', (T / 60 | 0) + ':' + String(T % 60).padStart(2, '0')]]);
  },
  hud() {
    const p = this.p, g = GUNS[this.gun], left = this.queue.length + this.foes.filter(e => !e.out).length; $('hpBar').style.width = p.hp + '%'; UI.set('hpN', Math.ceil(p.hp)); $('hp').classList.toggle('hot', p.hp < 35); UI.set('gunN', g.name); UI.set('ammoN', this.loading > 0 ? 'Reloading' : this.mags[this.gun] + ' / ' + (this.extra[this.gun] === Infinity ? '∞' : this.extra[this.gun])); [...$('slots').children].forEach((e, i) => e.classList.toggle('on', i === this.gun));
    UI.set('waveN', this.won ? 'Go to the golden house' : this.wave < 0 || this.rest > 0 ? 'Next wave in ' + Math.max(1, Math.ceil(this.rest)) : 'Wave ' + (this.wave + 1) + ' of ' + WAVES.length); UI.set('waveL', this.won ? Math.round(Math.hypot(p.x, p.z + 28.4)) + ' m' : left ? left + ' thieves left' : 'Get ready'); UI.set('lScore', this.score.toLocaleString('en-US'));
    const B = this.foes.find(e => e.kind === 'boss' && !e.out); $('boss').hidden = !B; if (B) $('bossBar').style.width = B.hp / B.t.hp * 100 + '%';
    $('cross').classList.toggle('hit', this.hit > 0); $('cross').classList.toggle('head', this.hit > 0 && !!this.hitHead); $('ouch').style.opacity = Math.max(this.hurt * .9, p.hp < 35 ? .35 : 0);
  },
  draw(t) {
    const p = this.p, end = Game.mode === 'lastend', sh = this.shake * .09; let e = this.eye(), f = this.aim(); if (end) { const a = t * .12; e = [Math.sin(a) * 27, 12, -4 + Math.cos(a) * 27]; f = V.norm(V.sub([0, 3, -4], e)); } else f = V.norm(V.add(f, [Math.sin(t * 61) * sh, Math.sin(t * 53) * sh, Math.sin(t * 47) * sh]));
    const env = { t, fov: 1.12 * (innerWidth < innerHeight ? 1.15 : 1), up: [0, 1, 0], eye: e, look: V.add(e, f), sun: V.norm([.45, .75, .4]), sunC: [.95, 1.12, 1.55], sky: [.3, .42, .78], gnd: [.13, .15, .3], fog: [.05, .1, .25], fogK: .00016, exp: 1.12, lights: [], shC: [p.x + f[0] * 14, 0, p.z + f[2] * 14], shR: 32, hor: [.05, .115, .3], top: [.006, .013, .05], aur: .8, dawn: 0 };
    for (const m of this.map) R3.draw(m, null, !m.late);
    Blood.draw();
    if (this.blast) env.lights.push({ p: V.add(this.blast.p, [0, 1, 0]), c: [6, 3, 1], r: 16 }); if (this.flash > 0) env.lights.push({ p: V.mad(e, f, 1.4), c: [2.4, 1.5, .7], r: 9 });
    this.lampP.map(l => [Math.hypot(l[0] - p.x, l[2] - p.z), l]).sort((a, b) => a[0] - b[0]).forEach(([, l], i) => { R3.pt(l, [1, .62, .25], 2.4, .5); if (i < 4) env.lights.push({ p: l, c: [1.9, 1.15, .5], r: 11 }); }); R3.pt([0, 12.2, 2], [1, .8, .35], 6, .5); env.lights.push({ p: [0, 5, 7], c: [1.2, .8, .4], r: 12 });
    for (const q of this.foes) {
      const s = q.t.s, D = this.models[q.kind], fall = q.out ? smooth(q.out / .4) * 1.5 : 0; if (q.out > .85) continue; const m = M.trs(q.x, (q.out ? .15 * fall : 0) + Math.abs(Math.sin(q.ph)) * .05 * q.v, q.z, q.a, s, -fall), sw = Math.sin(q.ph) * .7 * q.v, at = (mesh, x, y, z, a, b = 0) => { const w = M.mul(m, M.trs(x, y, z, 0, 1, a, b)); R3.draw(mesh, w); return w; };
      R3.draw(D.body, m); at(D.leg, -.17, .74, 0, sw); at(D.leg, .17, .74, 0, -sw);
      if (q.t.melee) { at(D.arm, .42, 1.38, 0, sw); const w = at(D.arm, -.42, 1.38, 0, q.wind > 0 ? -.6 : -2.1 + sw * .3); R3.draw(this.bat, M.mul(w, M.trs(0, -.55, 0, 0, 1, .4))); } else { at(D.arm, .4, 1.36, 0, -1.25, -.35); at(D.arm, -.4, 1.36, 0, -1.35, .1); at(this.eGun, -.34, 1.3, .55, 0); if (q.wind > 0) R3.pt(M.pt(m, [-.34, 1.32, 1.3]), [1, .35, .15], .7 * s * (1 - q.wind), 1); }
      if (q.flash > 0) R3.pt([q.x, 1.2 * s, q.z], [1, 1, 1], 1.5 * s, .5);
    }
    for (const b of this.shots) { if (b.boom) { R3.draw(b.mine ? this.ball : this.coal, M.trs(b.p[0], b.p[1], b.p[2], t * 7, b.mine ? Math.min(1, .3 + (3 - b.l) * 4) : 1, t * 5)); R3.pt(b.p, b.mine ? [1, .2, .2] : [1, .45, .1], 1.4, .5); } else { R3.pt(b.p, [1, .5, .12], .5, 1); R3.pt(V.mad(b.p, b.v, -.02), [1, .3, .05], .32, .7); } }
    for (const d of this.drops) { const y = .45 + Math.sin(t * 3 + d.x) * .1; R3.draw(d.kind === 'cookie' ? Actors.cookies : this.ammo, M.trs(d.x, y, d.z, t * 1.5, d.kind === 'cookie' ? 1.3 : 1)); R3.pt([d.x, y + .2, d.z], d.kind === 'cookie' ? [1, .8, .4] : [.3, 1, .5], 2, .35); }
    if (this.won) { R3.glow(World.beam, M.trs(0, 0, -28.3, t * .3, 1.4), [1.2, 1.2, 1.2]); if (end) R3.draw(Actors.gifts[0], M.trs(0, 0, -28.3, .3, 1.3)); }
    for (const a of this.parts) { const k = clamp(a.l / a.m, 0, 1); R3.pt(a.p, a.c, a.s * (.5 + k * .5), k); }
    const B = 44, w = v => ((v % B) + B) % B; for (const s of Game.flakes) R3.pt([e[0] - 22 + w(s[0] + Math.sin(t + s[2]) * .5 - e[0]), e[1] - 22 + w(s[1] - t * 2.6 * s[3] - e[1]), e[2] - 22 + w(s[2] - e[2])], [.75, .85, 1], .1 * s[3], .6);
    if (!end) { // the gun in Santa's hands
      const z = f, x = V.norm(V.cross([0, 1, 0], z)), y = V.cross(z, x), L = this.loading > 0 ? Math.sin(clamp(this.loading / GUNS[this.gun].load, 0, 1) * Math.PI) : 0, bob = Math.min(1, Math.hypot(p.vx, p.vz) / 6), nar = innerWidth < innerHeight ? .6 : 1, m = M.mul(M.basis(x, y, z, e), M.trs(-.3 * nar + Math.sin(p.step) * .012 * bob, -.25 - L * .18 - (this.drawn || 0) * .8 + Math.abs(Math.cos(p.step)) * .012 * bob, .78 - this.kick * .1, .05, .78, L * .55 - this.kick * .12));
      R3.draw(this.guns[this.gun], m, false); if (this.flash > 0) R3.pt(M.pt(m, [0, .05, .9]), this.gun === 1 ? [.6, .85, 1] : [1, .7, .3], .55, 1);
    }
    R3.render(env);
  }
};
