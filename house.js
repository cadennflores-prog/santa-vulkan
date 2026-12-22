/* house.js - the inside of a house: rooms, furniture, sneaking, and putting presents under the tree. */
const ROOMS = [
  { fire: -4, tree: [5.4, -3.2], walk: [[6.4, 1.6], [-6.3, 1.6]], items: [['sofa', 0, -.6, 0], ['table', -6, 3.6, 0], ['shelf', .6, -4.9, 0], ['chair', 4.6, 3.8, 2], ['lampstand', 6.9, 4.4, 0], ['dog', -2.4, 3.9, 1]], rug: [0, 1.6, 5, 2.6] },
  { fire: 4.4, tree: [-5.6, -3.2], walk: [[-3, -3.4], [-3, 3.4], [6.4, 3.4]], items: [['wall', -.6, -2.6, 0, .35, 5.8], ['sofa', 3.6, .3, 0], ['table', -6.2, 3.6, 0], ['shelf', 1.2, -4.9, 0], ['lampstand', 6.9, -4.4, 0], ['dog', 1.2, -1.6, 0]], rug: [3.6, 2.4, 4.6, 2.4] },
  { fire: 0, tree: [-5.6, 3], walk: [[7, -3], [7, 4], [1.2, 4], [.2, 1]], items: [['dining', 4, .6, 0], ['sofa', -5, -1.6, 3], ['shelf', 4.4, -4.9, 0], ['lampstand', -6.9, -4.6, 0], ['chair', -2.2, 4.3, 2]], rug: [-3, .6, 3.6, 3.4] },
  { fire: -5, tree: [5.6, 3.4], walk: [[2.8, 3.4], [2.8, -2.7], [-1.6, -2.7]], items: [['wall', 1, 2.3, 0, .35, 6.4], ['bed', 5.9, -3.2, 0], ['sofa', -2.8, 1, 0], ['table', -6, 3.8, 0], ['lampstand', -.2, 4.6, 0], ['dog', -6.2, 1, 1]], rug: [-3, 2.9, 4.6, 2.2] }
];
const DECOR = {
  cabin: [0xb5794c, 0x9a5a34, 0xa92a2e], chalet: [0xe6d3b0, 0x8a5633, 0x2b6a4b], japan: [0xefe3c8, 0xc9b27c, 0xb13a34],
  stucco: [0xf2a98c, 0xc96f4a, 0x2476b8], adobe: [0xe8c792, 0xb87f4d, 0x1f8792], beach: [0x9fd6d2, 0xc79b69, 0xe8693f], igloo: [0xa9c8ea, 0x7ea6d4, 0x2f62b5]
};
const PAPER = [0xc8202c, 0xf6f8ff, 0x1f7a45, 0xf2b632];

// furniture: each returns its footprint [width, depth, is it tall enough to hide behind?]
const FURN = {
  sofa: (g, c) => { g.box(0, .15, 0, 3, .45, 1.2, c).box(0, .15, -.55, 3, 1.15, .35, c).box(-1.45, .15, 0, .35, .8, 1.3, c).box(1.45, .15, 0, .35, .8, 1.3, c).box(-.62, .6, .08, 1.15, .18, .95, C.white).box(.62, .6, .08, 1.15, .18, .95, C.white); g.at(-.95, .8, -.1, .4, 1, g => g.box(0, 0, 0, .6, .5, .2, C.gold)); return [3.3, 1.5]; },
  chair: (g, c) => { g.box(0, .15, 0, 1.4, .5, 1.2, c).box(0, .15, -.55, 1.4, 1.35, .3, c).box(-.7, .15, 0, .28, .8, 1.2, c).box(.7, .15, 0, .28, .8, 1.2, c); return [1.7, 1.4]; },
  table: g => { g.cyl(0, 0, 0, .12, .12, .95, 8, C.dkwood).cyl(0, 0, 0, .5, .3, .1, 10, C.dkwood).cyl(0, .95, 0, .85, .85, .1, 16, C.wood).cyl(0, 1.05, 0, .62, .62, .02, 16, C.red); return [1.5, 1.5]; },
  dining: g => { g.box(0, .95, 0, 3, .12, 1.7, C.wood); [-1.3, 1.3].forEach(x => [-.7, .7].forEach(z => g.box(x, 0, z, .14, .95, .14, C.dkwood))); g.box(0, 1.07, 0, 3.02, .02, .5, C.red); [-.9, .9].forEach(x => { [-1, 1].forEach(s => { g.box(x, .5, s * 1.15, .6, .08, .55, C.wood).box(x, 0, s * 1.15, .5, .5, .45, C.dkwood).box(x, .55, s * 1.4, .6, .8, .08, C.wood); }); }); [-.35, .35].forEach(x => g.cyl(x, 1.08, 0, .06, .05, .4, 6, C.white).ball(x, 1.56, 0, .07, C.warm, 5, .7, 1.4, .7, 6)); return [3.1, 3]; },
  shelf: g => { g.box(0, 0, 0, 2.6, 3.2, .7, C.dkwood); const r = rng(5); for (let s = 0; s < 4; s++) { g.box(0, .12 + s * .77, .3, 2.4, .66, .12, 0x2e1b12); let x = -1.1; while (x < 1.05) { const w = .1 + r() * .1, h = .4 + r() * .2; g.box(x + w / 2, .14 + s * .77, .33, w - .02, h, .2, [C.red, C.green, 0x2a62c9, C.gold, 0x8a3fc0, 0xe0d5c0][r() * 6 | 0]); x += w; } } return [2.6, .9, 1]; },
  lampstand: g => { g.cyl(0, 0, 0, .3, .3, .06, 10, C.black).cyl(0, 0, 0, .04, .04, 1.9, 6, C.black).cyl(0, 1.75, 0, .42, .26, .55, 10, 0xffd9a0, 1.3); return [.6, .6]; },
  bed: (g, c) => { g.box(0, 0, 0, 2.1, .5, 3, C.wood).box(0, .5, .1, 1.95, .25, 2.8, C.white).box(0, .55, .55, 2.05, .32, 1.95, c).box(0, 0, -1.5, 2.2, 1.6, .16, C.dkwood).box(0, .75, -1, 1.3, .2, .6, C.white); g.ball(0, 1, -.95, .27, C.skin, 0, 1, 1, 1, 9).ball(0, 1.05, -1.1, .29, 0x6b3b1f, 0, 1, 1, 1, 9).ball(0, .85, .2, .45, c, 0, 1, .8, 2, 9); return [2.2, 3.1]; },
  dog: g => { const b = 0xb8814f; g.cyl(0, 0, 0, .85, .85, .14, 14, 0x2a62c9).ball(0, .32, 0, .42, b, 0, 1.35, .7, .95, 10).ball(.6, .34, .2, .25, b, 0, 1.1, .85, 1, 9).ball(.85, .28, .25, .1, C.black, 0, 1, 1, 1, 6).ball(.52, .4, .42, .12, C.dkwood, 0, .8, .6, 1.5, 6).ball(-.62, .3, .25, .1, b, 0, 1, 1, 2.6, 6); return [1.5, 1.2]; },
  wall: (g, c, w, d, wc) => { g.box(0, 0, 0, w, 2.7, d, wc).box(0, 2.7, 0, w + .12, .14, d + .12, C.white).box(0, 0, 0, w + .1, .3, d + .1, C.white); lightsRow(g, [w / 2 + .1, 2.6, -d / 2], [w / 2 + .1, 2.6, d / 2], 12); return [w, d, 1]; }
};

const House = {
  enter(h) {
    if (this.mesh) this.mesh.free();
    const R = this.room = ROOMS[h.id % 4], D = DECOR[h.style], r = rng(h.seed), g = new Geo(); this.h = h; this.boxes = []; this.toys = []; this.pets = []; this.lights = [];
    // shell
    for (let i = 0; i < 16; i++) g.box(-7.5 + i, -.2, 0, .98, .2, 11, i % 2 ? D[1] : rgb(D[1]).map(v => v * .8));
    g.box(0, -.6, 0, 16.6, .42, 11.6, C.dkwood);
    g.box(0, 0, -5.65, 16.6, 5, .3, D[0]).box(-8.15, 0, 0, .3, 5, 11.6, D[0]).box(8.15, 0, 0, .3, 5, 11.6, D[0]);
    g.box(0, 0, -5.46, 16, .35, .1, C.white).box(-7.96, 0, 0, .1, .35, 11, C.white).box(7.96, 0, 0, .1, .35, 11, C.white).box(0, 5, -5.65, 16.7, .18, .42, C.snow).box(-8.15, 5, 0, .42, .18, 11.7, C.snow).box(8.15, 5, 0, .42, .18, 11.7, C.snow);
    for (let i = 0; i < 11; i++) g.box(-7.4 + i * 1.48, 1.5, -5.47, .5, 3.2, .03, rgb(D[0]).map(v => v * .86));
    // garland of coloured bunting along the back wall
    lightsRow(g, [-7.8, 4.7, -5.4], [7.8, 4.7, -5.4], 34); for (let i = 0; i < 60; i++) { const t = i / 59; g.ball(-7.8 + t * 15.6, 4.72 - Math.sin(t * Math.PI * 3) ** 2 * .16, -5.42, .13, C.green, 0, 1.3, .8, .8, 5); }
    [-1, 1].forEach(s => { g.at(s * 7.97, 1.9, .2, -s * 1.5708, 1, g => { g.box(0, -.1, 0, 2.2, 1.9, .1, C.white).box(0, 0, .04, 1.9, 1.7, .05, 0x27457f, .8).box(0, 0, .07, .08, 1.7, .05, C.white).box(0, .8, .07, 1.9, .08, .05, C.white).box(-1.2, -.3, .08, .5, 2.3, .12, D[2]).box(1.2, -.3, .08, .5, 2.3, .12, D[2]); }); });
    // rug
    const q = R.rug; g.box(q[0], 0, q[1], q[2], .03, q[3], D[2]).box(q[0], .01, q[1], q[2] - .4, .03, q[3] - .4, C.white).box(q[0], .02, q[1], q[2] - .7, .03, q[3] - .7, D[2]);
    // fireplace with stockings
    g.at(R.fire, 0, -5, 0, 1, g => {
      const s = h.style === 'igloo' ? 0x8fb4dc : 0x8b4a3c; g.box(-1.25, 0, 0, .7, 2.1, 1, s).box(1.25, 0, 0, .7, 2.1, 1, s).box(0, 1.6, 0, 3.2, .5, 1, s).box(0, 0, -.4, 2, 1.7, .1, 0x17100e).box(0, 2.1, .06, 3.6, .2, 1.25, C.dkwood).box(0, 2.3, -.1, 2.3, 2.75, .8, s).box(0, 0, .75, 2.6, .06, .6, C.stone);
      [-.3, .3].forEach(z => g.bar([-.6, .15, z * .4], [.6, .2, -z * .4], .2, C.dkwood));
      [-1.1, -.4, .4, 1.1].forEach((x, i) => { const c = [C.red, C.green, 0x2a62c9, C.red][i]; g.box(x, 1.45, .62, .26, .5, .16, c).box(x + .08, 1.33, .66, .42, .2, .18, c).box(x, 1.88, .62, .32, .14, .2, C.white); });
      [-1.4, 1.4].forEach(x => g.cyl(x, 2.3, .15, .07, .06, .35, 6, C.white).ball(x, 2.74, .15, .07, C.warm, 5, .7, 1.4, .7, 6)); star(g, 0, 3.6, .36, .42);
    });
    this.lights.push({ p: [R.fire, .9, -4], c: [3.2, 1.45, .45], r: 9.5, f: 1 });
    this.box(R.fire, -5.1, 3.3, 1.1);
    // the Christmas tree
    const [tx, tz] = R.tree; pine(g, tx, tz, 1.12, false, true); g.cyl(tx, .01, tz, 1.25, 1.25, .04, 16, C.red);
    for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 1 + (i % 11) * .24, rr = 1.35 - (y - 1) * .43; g.ball(tx + Math.cos(a) * rr, y, tz + Math.sin(a) * rr, .13, PAPER[i % 4], .25, 1, 1, 1, 6); }
    this.lights.push({ p: [tx, 2.4, tz + 1.4], c: [1.9, 1.35, .8], r: 8 }); this.box(tx, tz, 1.5, 1.5);
    // furniture
    this.cookie = null;
    for (const [t, x, z, turn, w, d] of R.items) {
      let f; g.at(x, 0, z, turn * Math.PI / 2, 1, g => { f = FURN[t](g, D[2], w, d, D[0]); }); this.box(x, z, turn % 2 ? f[1] : f[0], turn % 2 ? f[0] : f[1], f[2]);
      if (t === 'dog') this.pets.push([x, z]); if (t === 'lampstand') this.lights.push({ p: [x, 2.2, z], c: [1.7, 1.15, .6], r: 7 });
      if (t === 'table') this.cookie = { x, z, y: 1.08, eaten: false }; if (t === 'dining') this.cookie = { x: x - 1, z: z + .1, y: 1.09, eaten: false };
    }
    this.mesh = g.mesh();
    // where each present goes: a ring around the tree on the side facing the room
    this.spots = []; const face = Math.atan2(-tz * .8, -tx); for (let i = 0; i < h.need; i++) { const a = face + (i - (h.need - 1) / 2) * .85; this.spots.push({ x: tx + Math.cos(a) * 1.55, z: tz + Math.sin(a) * 1.55, full: false, t: 0, kind: (h.id * 3 + i) % 6 }); }
    // squeaky ducks on the floor, more of them later in the night
    const ducks = 3 + Math.min(4, Game.s.done.length / 4 | 0);
    for (let i = 0; i < 300 && this.toys.length < ducks; i++) { const x = (r() - .5) * 14, z = (r() - .5) * 9; if (this.blocked(x, z, .55) || Math.hypot(x - R.fire, z + 4) < 2.6 || this.spots.some(p => Math.hypot(p.x - x, p.z - z) < 1.5) || this.toys.some(t => Math.hypot(t.x - x, t.z - z) < 1.6)) continue; this.toys.push({ x, z, a: r() * 6, vx: 0, vz: 0, cool: 0 }); }
    // someone who got up for a glass of water
    this.kid = Game.s.done.length >= 3 ? { x: R.walk[0][0], z: R.walk[0][1], i: 1, dir: 1, a: 0, wait: 2, t: 0 } : null;
    this.s = { x: R.fire, z: -3.7, a: 0, v: 0, ph: 0, placing: 0 }; this.noise = 0; this.peak = 0; this.time = 0; this.left = h.need; this.fly = [];
  },
  box(x, z, w, d, tall) { this.boxes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, tall]); },
  blocked(x, z, r) { if (Math.abs(x) > 8 - r || Math.abs(z) > 5.4 - r) return true; return this.boxes.some(b => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r); },
  canSee(a, b) { for (let i = 1; i < 14; i++) { const x = a.x + (b.x - a.x) * i / 14, z = a.z + (b.z - a.z) * i / 14; if (this.boxes.some(q => q[4] && x > q[0] && x < q[2] && z > q[1] && z < q[3])) return false; } return true; },
  update(dt) {
    const s = this.s, [ax, ay] = Input.axis(), mag = Math.min(1, Math.hypot(ax, ay)), sneak = Input.k.ShiftLeft, top = sneak ? 2.1 : 4.3; this.time += dt;
    if (s.placing > 0) s.placing -= dt;
    const want = s.placing > 0 ? 0 : mag * top; s.v += (want - s.v) * Math.min(1, dt * 12);
    if (mag > .1) { const t = Math.atan2(ax, -ay); let d = ((t - s.a + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; s.a += d * Math.min(1, dt * 14); }
    s.x += Math.sin(s.a) * s.v * dt; s.z += Math.cos(s.a) * s.v * dt; const r = .42;
    for (const b of this.boxes) { const cx = clamp(s.x, b[0], b[2]), cz = clamp(s.z, b[1], b[3]), dx = s.x - cx, dz = s.z - cz, l = Math.hypot(dx, dz); if (l < r) { if (l > .0001) { s.x = cx + dx / l * r; s.z = cz + dz / l * r; } else { const o = [s.x - b[0], b[2] - s.x, s.z - b[1], b[3] - s.z], m = o.indexOf(Math.min(...o)); if (m === 0) s.x = b[0] - r; else if (m === 1) s.x = b[2] + r; else if (m === 2) s.z = b[1] - r; else s.z = b[3] + r; } } }
    s.x = clamp(s.x, -7.55, 7.55); s.z = clamp(s.z, -5, 5.1);
    const p0 = s.ph; s.ph += s.v * dt * 2.6; if (Math.floor(s.ph / Math.PI) !== Math.floor(p0 / Math.PI) && !sneak) Snd.fxp('step');
    // noise
    let loud = 0; if (s.v > 2.8) loud += 5; if (this.pets.some(p => Math.hypot(p[0] - s.x, p[1] - s.z) < 2.3) && s.v > 2.4) loud += 22;
    for (const t of this.toys) {
      t.cool -= dt; t.x += t.vx * dt; t.z += t.vz * dt; t.vx *= 1 - 3 * dt; t.vz *= 1 - 3 * dt; t.x = clamp(t.x, -7.6, 7.6); t.z = clamp(t.z, -5, 5.1);
      const dx = t.x - s.x, dz = t.z - s.z, d = Math.hypot(dx, dz); if (d < .62 && t.cool <= 0) { t.cool = 1; t.vx = dx / d * 4; t.vz = dz / d * 4; this.noise += sneak ? 14 : 27; Snd.fxp('squeak'); UI.toast(sneak ? 'Squeak!' : 'SQUEAK! Watch out for the ducks'); }
    }
    const k = this.kid; this.seen = false;
    if (k) {
      const W = this.room.walk, T = W[k.i]; k.t += dt; if (k.wait > 0) { k.wait -= dt; k.look = Math.sin(k.t * 1.6) * .7; }
      else { k.look = 0; const dx = T[0] - k.x, dz = T[1] - k.z, d = Math.hypot(dx, dz); if (d < .1) { k.wait = 1.6; if (k.i + k.dir < 0 || k.i + k.dir >= W.length) k.dir *= -1; k.i += k.dir; } else { const sp = 1.35, t = Math.atan2(dx, dz); k.x += dx / d * sp * dt; k.z += dz / d * sp * dt; let e = ((t - k.a + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; k.a += e * Math.min(1, dt * 5); } }
      const dx = s.x - k.x, dz = s.z - k.z, d = Math.hypot(dx, dz), a = Math.abs(((Math.atan2(dx, dz) - k.a - k.look + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI);
      if (this.time > 1.5 && d < 4.6 && a < .52 && this.canSee(k, s)) { this.seen = true; loud += 48; } if (d < .9) loud += 30;
    }
    this.noise = clamp(this.noise + (loud ? loud * dt : -(sneak ? 14 : 10) * dt), 0, 100); this.peak = Math.max(this.peak, this.noise);
    // actions
    let hint = '', act = null; const near = (x, z, q) => Math.hypot(x - s.x, z - s.z) < q;
    if (this.left > 0) { let b = null, bd = 1.7; for (const p of this.spots) if (!p.full) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; b = p; } } if (b) { hint = 'Put a present under the tree'; act = () => { b.full = true; b.t = 0; b.from = [s.x, 1.2, s.z]; this.left--; s.placing = .45; s.a = Math.atan2(b.x - s.x, b.z - s.z); Snd.fxp('place'); if (!this.left) { UI.toast('All done! Back up the chimney'); } }; } }
    if (!act && this.cookie && !this.cookie.eaten && near(this.cookie.x, this.cookie.z, 2)) { hint = 'Eat the cookies'; act = () => { this.cookie.eaten = true; Snd.fxp('munch'); Game.s.score += 50; Game.magic = 100; Game.s.cookies++; UI.toast('Yum! +50 and full magic'); }; }
    const home = near(this.room.fire, -4.1, 1.5); if (!home) s.out = true; if (!act && home && (s.out || !this.left)) { if (!this.left) { hint = 'Up the chimney!'; act = () => Game.leaveHouse(true); } else { hint = 'Leave without finishing'; act = () => Game.leaveHouse(false); } }
    UI.prompt(hint); if (act && Input.pressed('KeyE')) act();
    for (const p of this.spots) if (p.full) p.t = Math.min(1, p.t + dt * 2.2);
    if (this.noise >= 100) Game.caught();
  },
  draw(t, env) {
    const s = this.s, sneak = Input.k.ShiftLeft; R3.draw(this.mesh);
    // Santa
    const bob = Math.abs(Math.sin(s.ph)) * .06 * Math.min(1, s.v), B = M.trs(s.x, bob - (sneak ? .12 : 0), s.z, s.a, .95, sneak ? .16 : 0); Actors.santa(B, s.ph, Math.min(1, s.v / 3), this.left > 0);
    // presents already placed, with a little hop
    for (const p of this.spots) {
      if (p.full) { const k = p.t, x = p.from[0] + (p.x - p.from[0]) * k, z = p.from[2] + (p.z - p.from[2]) * k; R3.draw(Actors.gifts[p.kind], M.trs(x, 1.2 * (1 - k) + Math.sin(k * Math.PI) * 1.3 + .04, z, k * 6 + p.x, .85)); if (k < 1) R3.pt([x, 1.5, z], [1, .8, .3], .9, .6); }
      else { const q = .8 + Math.sin(t * 4) * .2; R3.glow(Actors.ring, M.trs(p.x, .06, p.z, t, .62), V.mul([1, .7, .2], q * (this.h.style === 'igloo' ? .55 : 1))); R3.pt([p.x, .5 + Math.sin(t * 3 + p.x) * .15, p.z], [1, .75, .3], .5, .7); }
    }
    if (this.cookie && !this.cookie.eaten) { R3.draw(Actors.cookies, M.trs(this.cookie.x, this.cookie.y, this.cookie.z)); R3.pt([this.cookie.x, this.cookie.y + .5, this.cookie.z], [1, .8, .5], 1.1, .35 + Math.sin(t * 4) * .1); }
    for (const d of this.toys) R3.draw(Actors.duck, M.trs(d.x, .02 + Math.max(0, d.cool - .7) * .8, d.z, d.a + d.cool * 5));
    const k = this.kid; if (k) {
      const w = k.wait > 0 ? 0 : 1, m = M.trs(k.x, Math.abs(Math.sin(k.t * 6)) * .05 * w, k.z, k.a + (k.look || 0), 1, 0, Math.sin(k.t * 6) * .05 * w);
      R3.draw(this.h.style === 'igloo' ? Actors.penguin : Actors.kid, m); R3.glow(Actors.cone, M.trs(k.x, .07, k.z, k.a + (k.look || 0)), V.mul(this.seen ? [1.3, .2, .12] : [.6, .52, .28], this.h.style === 'igloo' ? .5 : 1));
      const a = k.a + (k.look || 0); env.lights.push({ p: [k.x + Math.sin(a) * 1.3, 1.2, k.z + Math.cos(a) * 1.3], c: V.mul([1.5, 1.25, .7], this.h.style === 'igloo' ? .4 : 1), r: 5 });
    }
    // fire
    for (let i = 0; i < 16; i++) { const q = (t * .9 + i * .137) % 1, x = this.room.fire + Math.sin(i * 7.3 + t) * .5 * (1 - q); R3.pt([x, .25 + q * 1.1, -4.95 + Math.cos(i * 3.1) * .15], [1, .5 - q * .25, .1], .75 * (1 - q) + .12, .7); }
    for (const l of this.lights) { const f = l.f ? .85 + Math.sin(t * 11) * .08 + Math.sin(t * 17.3) * .07 : 1; env.lights.push({ p: l.p, c: V.mul(l.c, f), r: l.r }); }
    R3.pt([this.room.tree[0], 4.2, this.room.tree[1]], [1, .8, .3], 2.2, .5);
    for (const p of this.pets) for (let i = 0; i < 3; i++) { const q = (t * .4 + i / 3) % 1; R3.pt([p[0] + .5 + q * .5, .8 + q * 1.2, p[1]], [.6, .8, 1], .18 + q * .15, (1 - q) * .8); }
  }
};

/* Actors: moving things that are built once and drawn every frame */
const Actors = {
  build() {
    const mk = f => { const g = new Geo(); f(g); return g.mesh(); };
    this.body = mk(modelSantaBody); this.arm = mk(modelArm); this.leg = mk(modelLeg); this.sack = mk(modelSack); this.sleigh = mk(modelSleigh); this.bag = mk(modelSleighBag); this.deer = mk(modelDeer); this.deerLeg = mk(modelDeerLeg);
    this.nose = mk(g => g.ball(0, 2.04, 1.47, .11, 0xff2a1a, 5, 1, 1, 1, 8)); this.nose2 = mk(g => g.ball(0, 2.04, 1.47, .07, C.black, 0, 1, 1, 1, 6));
    this.reins = mk(g => [-.75, .75].forEach(x => { g.bar([x * .5, 1.35, 1], [x, 1.5, 3.4], .05, C.red); g.bar([x, 1.5, 3.4], [x, 1.5, 7.2], .05, C.red); }));
    this.gifts = GIFTS.map((_, i) => mk(g => modelGift(g, i))); this.penguin = mk(penguin);
    this.cookies = mk(g => { g.cyl(-.15, 0, 0, .32, .4, .05, 14, C.white); [[-.28, .1], [-.02, .08], [-.15, -.14]].forEach(([x, z]) => g.cyl(x, .05, z, .15, .15, .06, 9, 0xc98842).ball(x + .04, .11, z, .035, C.dkwood, 0, 1, 1, 1, 5).ball(x - .05, .11, z + .04, .035, C.dkwood, 0, 1, 1, 1, 5)); g.cyl(.4, 0, .05, .13, .15, .36, 10, 0xf4f8ff); });
    this.duck = mk(g => g.ball(0, .17, 0, .2, 0xffcf2e, .15, 1, .8, 1.2, 9).ball(0, .4, .12, .13, 0xffcf2e, .15, 1, 1, 1, 8).ball(0, .37, .27, .07, 0xf07a1c, 0, 1.2, .5, 1, 6).ball(-.06, .44, .22, .025, C.black, 0, 1, 1, 1, 5).ball(.06, .44, .22, .025, C.black, 0, 1, 1, 1, 5));
    this.kid = mk(g => { const p = 0x3f7fd0; g.cyl(-.13, 0, 0, .1, .12, .45, 7, p).cyl(.13, 0, 0, .1, .12, .45, 7, p).ball(-.13, .05, .06, .13, C.white, 0, 1, .7, 1.4, 6).ball(.13, .05, .06, .13, C.white, 0, 1, .7, 1.4, 6); g.cyl(0, .4, 0, .3, .2, .6, 9, p); [.55, .7, .85].forEach(y => g.cyl(0, y, 0, .29 - y * .06, .28 - y * .06, .05, 9, C.white)); g.ball(0, 1.22, 0, .3, C.skin, 0, 1, 1, 1, 11).ball(0, 1.32, -.05, .31, 0x6b3b1f, 0, 1.02, .9, 1, 10).ball(-.1, 1.22, .28, .035, C.black, 0, 1, 1, 1, 5).ball(.1, 1.22, .28, .035, C.black, 0, 1, 1, 1, 5); g.bar([-.22, .9, 0], [-.15, .75, .42], .13, p).bar([.22, .9, 0], [.15, .75, .42], .13, p); g.at(.15, .74, .45, 0, 1, g => g.cyl(0, 0, 0, .06, .1, .24, 8, C.gold, .4).cyl(0, .24, 0, .09, .09, .02, 8, C.warm, 5), 1.57); });
    const flat = (g, a, b, c, ea, eb, ec) => [[a, ea], [b, eb], [c, ec]].forEach(([p, e]) => g.v.push(p[0], 0, p[1], 0, 1, 0, 1, 1, 1, e));
    const g = new Geo(); for (let i = 0; i < 12; i++) { const a = -.52 + i / 12 * 1.04, b = a + 1.04 / 12; flat(g, [0, 0], [Math.sin(a) * 4.6, Math.cos(a) * 4.6], [Math.sin(b) * 4.6, Math.cos(b) * 4.6], .8, .12, .12); } this.cone = g.mesh();
    const r = new Geo(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.28319, b = (i + 1) / 28 * 6.28319, q = (t, k) => [Math.cos(t) * k, Math.sin(t) * k]; flat(r, q(a, 1), q(b, 1), q(b, .78), 1, 1, 1); flat(r, q(a, 1), q(b, .78), q(a, .78), 1, 1, 1); flat(r, [0, 0], q(a, .8), q(b, .8), .05, .3, .3); } this.ring = r.mesh();
  },
  santa(m, ph, k, sack, wave) {
    R3.draw(this.body, m); const sw = Math.sin(ph) * .75 * k; const at = (mesh, x, y, z, rx, rz = 0) => R3.draw(mesh, M.mul(m, M.trs(x, y, z, 0, 1, rx, rz)));
    at(this.leg, -.2, .6, 0, -sw); at(this.leg, .2, .6, 0, sw); at(this.arm, -.5, 1.32, 0, sw, -.25); if (wave) at(this.arm, .5, 1.32, 0, 0, 2.5 + Math.sin(wave * 6) * .3); else at(this.arm, .5, 1.32, 0, sack ? -.7 : -sw, .25);
    if (sack) at(this.sack, .1, 1.15, -.62, .15);
  },
  // the whole flying team. gallop is how fast the legs go
  team(m, t, gallop, hasGifts, wave) {
    R3.draw(this.sleigh, m); if (hasGifts) R3.draw(this.bag, m); R3.draw(this.reins, m); const S = M.mul(m, M.trs(0, .62, -.35, 0, .92)); R3.draw(this.body, S);
    [-1, 1].forEach(s => { const w = wave && s > 0; R3.draw(this.arm, M.mul(S, M.trs(s * .5, 1.32, .05, 0, 1, w ? 0 : -1.15, w ? 2.5 + Math.sin(t * 6) * .3 : 0))); });
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? .75 : -.75, z = 3.4 + (i >> 1) * 3.2, p = t * 9 + i * 1.3, D = M.mul(m, M.trs(x, .12 + Math.sin(p) * .13 * gallop, z, 0, .95, Math.cos(p) * .06 * gallop)); R3.draw(this.deer, D); R3.draw(i === 3 ? this.nose : this.nose2, D);
      [[-.18, .48], [.18, .48], [-.18, -.48], [.18, -.48]].forEach(([a, b], j) => R3.draw(this.deerLeg, M.mul(D, M.trs(a, 1.12, b, 0, 1, Math.sin(p + (b > 0 ? 0 : 2) + j * .4) * .75 * gallop))));
      if (i === 3) this.nosePos = M.pt(D, [0, 2.04, 1.55]);
    }
  }
};
