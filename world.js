/* world.js - the little round planet: seven places, twenty houses, trees and landmarks. */
const PLANET_R = 110;
const latlon = (la, lo) => { la *= Math.PI / 180; lo *= Math.PI / 180; return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]; };

/* Each house: [name, metres east, metres north, wall colour, presents wanted] */
const REGIONS = [
  { id: 'pole', name: 'North Pole', c: latlon(90, 0), r: .3, g: [0xe8f1ff, 0xcfe0fa], houses: [] },
  { id: 'na', name: 'North America', c: latlon(40, -100), r: .43, g: [0xe4edff, 0xc3d9e8], style: 'cabin', houses: [['Maple Cabin', -17, 4, 0x8c5a35, 2], ['Moose Lodge', 12, 15, 0x99402f, 2], ['Pinecone House', 9, -18, 0x9b6a3c, 3]] },
  { id: 'eu', name: 'Europe', c: latlon(46, 12), r: .37, g: [0xe6eeff, 0xbfd6cf], style: 'chalet', houses: [['Alpine Chalet', -16, 9, 0, 3], ['Clocktower Cottage', 15, 6, 0, 2], ['Gingerbread Row', -5, -17, 0, 3]] },
  { id: 'as', name: 'Asia', c: latlon(33, 112), r: .45, g: [0xcfe0c8, 0x8fb583], style: 'japan', houses: [['Blossom House', -18, -4, 0xb8332c, 2], ['Lantern House', 10, 17, 0x9c2f2f, 3], ['Bamboo Villa', 15, -14, 0x6e3b2a, 2]] },
  { id: 'sa', name: 'South America', c: latlon(-14, -58), r: .4, g: [0x3f9b4e, 0x2d7d45], style: 'stucco', houses: [['Casa Rosa', -15, 8, 0xf07f8f, 2], ['Casa Azul', 14, 10, 0x4f9fe0, 3], ['Casa Mango', 2, -18, 0xf6a93c, 2]] },
  { id: 'af', name: 'Africa', c: latlon(2, 24), r: .4, g: [0xe2b868, 0xcf9c4e], style: 'adobe', houses: [['Oasis House', -17, -6, 0xe0b479, 2], ['Desert Palace', 14, -13, 0xd9a066, 3], ['Baobab Home', 6, 19, 0xe8c08a, 2]] },
  { id: 'au', name: 'Australia', c: latlon(-30, 138), r: .38, g: [0xcf6a3a, 0xb8562f], style: 'beach', houses: [['Surf Shack', -15, -9, 0x49b6b0, 2], ['Koala Bungalow', 15, -7, 0xf4d06a, 2], ['Reef House', 3, 18, 0x7fb8e8, 3]] },
  { id: 'an', name: 'Antarctica', c: latlon(-90, 0), r: .32, g: [0xe6f1ff, 0xc4dcf6], style: 'igloo', houses: [['Penguin Igloo', -13, 5, 0, 2], ['Frosty Igloo', 13, -5, 0, 3]] }
];

// a "north" that never breaks, even right on the poles
const northAt = d => V.flat(Math.abs(d[1]) > .97 ? [0, 0, -Math.sign(d[1])] : [0, 1, 0], d);
const eastAt = d => V.cross(northAt(d), d);
const moveOn = (d, e, n) => V.norm(V.add(V.mul(d, PLANET_R), V.add(V.mul(eastAt(d), e), V.mul(northAt(d), n))));
const surfDist = (a, b) => Math.acos(clamp(V.dot(a, b), -1, 1)) * PLANET_R;

function landAt(d) {
  let best = -9, reg = null; const w = noise(d, 3.2) * .09 + noise(d, 8) * .035;
  for (const r of REGIONS) { const m = r.r + w - Math.acos(clamp(V.dot(d, r.c), -1, 1)); if (m > best) { best = m; reg = r; } }
  return [best, reg];
}
function groundH(d) { const [m] = landAt(d); return m <= 0 ? 0 : 1.7 * smooth(m / .045) + .8 * noise(d, 9) * smooth((m - .05) / .1); }
// matrix that stands something upright on the planet
function standOn(d, turn = 0, lift = 0) {
  const n = northAt(d), z = V.rot(n, d, turn), x = V.cross(d, z);
  return M.basis(x, d, z, V.mul(d, PLANET_R + groundH(d) + lift));
}

const World = {
  houses: [], bumps: [], lamps: [], chunks: [], stars: [], globe: [],
  build() {
    this.buildPlanet();
    REGIONS.forEach((r, ri) => this.buildRegion(r, ri));
    // floating magic stars
    const rnd = rng(77); let sg = new Geo(); star(sg, 0, 0, 0, 1, 2.4); this.starMesh = sg.mesh();
    for (let i = 0; i < 46; i++) { const y = 1 - 2 * (i + .5) / 46, a = i * 2.39996, r = Math.sqrt(1 - y * y); this.stars.push({ d: V.norm([Math.cos(a) * r, y, Math.sin(a) * r]), h: 7 + rnd() * 7, off: 0 }); }
    // column of light over houses that still need presents
    const b = new Geo(), N = 14, c = [1, .72, .28]; for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) {
      const q = j => [Math.cos(j / N * 6.28319), Math.sin(j / N * 6.28319)], A = q(i), B = q(i + 1), r = 1.1 - k * .55;
      const vtx = (p, y, e) => b.v.push(p[0] * r, y, p[1] * r, 0, 1, 0, ...c, e);
      vtx(A, 0, .3); vtx(B, 0, .3); vtx(B, 46, 0); vtx(A, 0, .3); vtx(B, 46, 0); vtx(A, 46, 0);
    } this.beam = b.mesh();
    for (let i = 0; i < 900; i++) { const y = 1 - 2 * (i + .5) / 900, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = [Math.cos(a) * r, y, Math.sin(a) * r], [m, g] = landAt(d); this.globe.push([d, m > 0 ? '#' + g.g[0].toString(16).padStart(6, '0') : '#2c5a94', m > 0]); }
  },
  buildPlanet() {
    const t = (1 + Math.sqrt(5)) / 2, P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.norm);
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const n = 56, out = new Float32Array(20 * n * n * 30); let o = 0;
    const sea = rgb(0x1c5a96), deep = rgb(0x123e78), sand = rgb(0xe8d3a0), ice = rgb(0xdbeaff);
    const put = (a, b, c) => {
      const nn = V.norm(V.cross(V.sub(b[0], a[0]), V.sub(c[0], a[0]))), mid = V.norm(V.add(V.add(a[1], b[1]), c[1])), m = Math.max(a[2], b[2], c[2]), g = (a[3] || b[3] || c[3]);
      const cold = Math.abs(mid[1]) > .72, k = noise(mid, 14) * .5 + .5; let col;
      if (m <= 0) col = cold && noise(mid, 12) > .28 ? ice : V.lerp(deep, sea, clamp(1 + m * 5 + k * .3, 0, 1));
      else if (m < .035 && !cold && g.id !== 'na' && g.id !== 'eu') col = sand;
      else col = V.lerp(rgb(g.g[0]), rgb(g.g[1]), smooth(k * 1.5 - .3));
      for (const v of [a, b, c]) { out.set(v[0], o); out.set(nn, o + 3); out.set(col, o + 6); o += 10; }
    };
    for (const f of F) {
      const [A, B, D] = f.map(i => P[i]), rows = [];
      for (let i = 0; i <= n; i++) { const row = []; for (let j = 0; j <= n - i; j++) { const d = V.norm(V.add(V.add(V.mul(A, n - i - j), V.mul(B, i)), V.mul(D, j))), [m, g] = landAt(d); row.push([V.mul(d, PLANET_R + (m <= 0 ? noise(d, 22) * .22 - .1 : groundH(d))), d, m, g]); } rows.push(row); }
      for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { put(rows[i][j], rows[i + 1][j], rows[i][j + 1]); if (j < n - i - 1) put(rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]); }
    }
    this.planet = splitMesh(out, 45); this.planet.forEach(m => { m.late = true; });
  },
  buildRegion(r, ri) {
    const g = new Geo(), rnd = rng(100 + ri * 17), solid = []; // solid: [dir, radius]
    const put = (e, n, turn, fn) => { const d = moveOn(r.c, e, n); g.push(standOn(d, turn, -.12)); fn(g); g.pop(); return d; };
    const big = (e, n, turn, rad, h, fn) => { const d = put(e, n, turn, fn); solid.push([d, rad]); this.bumps.push([d, rad, h]); return d; };
    const lampAt = (e, n) => { const d = put(e, n, 0, g => lamp(g, 0, 0)); solid.push([d, 1.5]); this.lamps.push({ d, p: V.mul(d, PLANET_R + groundH(d) + 2.7), c: [1, .62, .25], s: 2.6 }); };
    r.houses.forEach((h, i) => {
      const turn = Math.atan2(h[1], -h[2]) + (rnd() - .5) * .5; let top = 5;
      const d = big(h[1], h[2], turn, 4.5, 8, g => { top = modelHouse(g, r.style, h[3]); });
      const base = PLANET_R + groundH(d);
      this.houses.push({ id: this.houses.length, name: h[0], region: r, style: r.style, wall: h[3], need: h[4], d, m: standOn(d, turn, top - 1), glowP: V.mul(d, base + 2), done: false, seed: 11 + this.houses.length * 31 });
      lampAt(h[1] * .62 + 3, h[2] * .62);
    });
    if (r.id === 'pole') {
      big(0, 9, Math.PI, 7, 9, g => { // the workshop
        g.at(0, 0, 0, 0, 1.35, g => modelHouse(g, 'cabin', 0xb0382e)); g.box(-8, 0, 0, 7, 3.4, 5.4, 0x2a7a50).roof(-8, 3.4, 0, 7.8, 2.4, 6.6, C.snow); [-10, -8, -6].forEach(x => win(g, x, 1.1, 2.75)); lightsRow(g, [-11.8, 3.4, 3.35], [-4.2, 3.4, 3.35], 18);
        g.box(-8, 4.7, 2.2, 5, 1.1, .2, C.red).box(-8, 4.85, 2.32, 4.6, .8, .06, C.gold, .7);
      });
      put(-8, -3, 0, g => { for (let i = 0; i < 9; i++) g.cyl(0, i * .62, 0, .34, .34, .63, 10, i % 2 ? C.white : C.red, .15); g.ball(0, 6, 0, .75, C.gold, .7, 1, 1, 1, 12); });
      put(11, -2, -.6, g => { for (let i = 0; i < 11; i++) g.at((i % 4 - 1.5) * 1.05, i < 4 ? 0 : i < 8 ? .66 : 1.32, (i % 3) * .5, i, 1, g => modelGift(g, i)); });
      for (let i = 0; i < 8; i++) put(i % 2 ? 4.5 : -4.5, -9 - (i >> 1) * 4, i % 2 ? 0 : Math.PI, g => candyCane(g, 0, 0, .8));
      snowmanAt(-12, -7); this.lamps.push({ d: r.c, p: V.mul(moveOn(r.c, -8, -3), PLANET_R + 8), c: [1, .75, .3], s: 7 });
    }
    function snowmanAt(e, n) { solid.push([put(e, n, rnd() * 6, g => snowman(g, 0, 0, 0)), 1.5]); }
    if (r.id === 'na') { big(0, 1, 0, 2, 13, g => pine(g, 0, 0, 3.1, true, true)); this.lamps.push({ d: r.c, p: V.mul(moveOn(r.c, 0, 1), PLANET_R + 13.8), c: [1, .8, .35], s: 7 }); snowmanAt(-8, -9); snowmanAt(17, 2); }
    if (r.id === 'eu') {
      big(1, 1, .5, 2.5, 18, g => { g.box(0, 0, 0, 3.4, 12, 3.4, 0xd9c49a); [0, 1, 2, 3].forEach(k => g.at(0, 9.7, 0, k * 1.5708, 1, g => { g.at(0, 0, 1.75, 0, 1, g => g.cyl(0, 0, 0, 1.3, 1.3, .14, 18, 0xfff2cf, 1.3), 1.5708); g.box(0, 0, 1.92, .13, .95, .05, C.black).box(.3, -.06, 1.92, .7, .13, .05, C.black).box(0, 3.2 - 9.7 + 1, 1.7, .8, 2, .1, C.warm, 1.2).box(0, -3, 1.7, .7, 1.4, .1, C.warm, 1.2); })); g.box(0, 12, 0, 4, .5, 4, 0x8f7a55).cyl(0, 12.5, 0, 2.6, 0, 5.6, 4, 0x35614f, 0, .7854).ball(0, 18.2, 0, .3, C.gold, 1.5); });
      for (let i = 0; i < 4; i++) put(-7 + i * 4.6, -8, 0, g => { g.box(0, 0, 0, 2.6, 1, 1.4, C.wood); for (let k = 0; k < 5; k++) g.box(-1.2 + k * .6, 2.3, .2, .6, .12, 2.2, k % 2 ? C.white : [C.red, C.green][i % 2]); [-1.2, 1.2].forEach(x => g.box(x, 0, .9, .1, 2.35, .1, C.wood).box(x, 0, -.8, .1, 2.35, .1, C.wood)); lightsRow(g, [-1.4, 2.3, 1.35], [1.4, 2.3, 1.35], 8); }); snowmanAt(9, 14);
    }
    if (r.id === 'as') {
      big(-1, 3, .4, 4, 17, g => { g.box(0, 0, 0, 8, .7, 8, C.stone); for (let i = 0; i < 5; i++) { const w = 5.4 - i * .8, y = .7 + i * 2.9; g.box(0, y, 0, w, 2, w, 0xc23a30); [0, 1, 2, 3].forEach(k => g.at(0, y, 0, k * 1.5708, 1, g => g.box(0, .4, w / 2, w * .5, 1.1, .08, C.warm, 1.6))); g.cyl(0, y + 1.9, 0, w * 1.02, w * .5, 1, 4, 0x2f3b52, 0, .7854); [0, 1, 2, 3].forEach(k => { const a = k * 1.5708 + .7854; g.ball(Math.cos(a) * w, y + 1.7, Math.sin(a) * w, .17, 0xff5136, 2, 1, 1.2, 1, 6); }); } g.cyl(0, 16.1, 0, .22, .05, 2.6, 6, C.gold, .6); });
      put(-2, -9, 0, g => { [-2.2, 2.2].forEach(x => g.cyl(x, 0, 0, .27, .22, 4.6, 8, 0xe0432c)); g.box(0, 3.5, 0, 5, .3, .3, 0xe0432c).box(0, 4.5, 0, 6.4, .42, .5, 0xe0432c).box(0, 4.9, 0, 6.8, .16, .65, C.black); });
    }
    if (r.id === 'sa') { big(-1, -1, 0, 5, 13, g => { g.ball(0, 0, 0, 5, 0x5d6b58, 0, 1, 2.3, 1, 10, 0, .5).ball(4.6, 0, 2, 3, 0x4f6350, 0, 1, 1.8, 1, 9, 0, .5); g.ball(0, 11.6, 0, .3, C.red, 5, 1, 1, 1, 6); }); for (let i = 0; i < 5; i++) put(6 + i * 2.4, -7 - i % 2 * 2.2, i, g => { g.cyl(0, 0, 0, .06, .06, 2, 5, C.white).cyl(0, 1.8, 0, 1.3, 0, .6, 8, [C.red, C.gold, 0x4aa8ff][i % 3]); }); }
    if (r.id === 'af') { [[0, 3, 6.4, 8.6], [10, 5, 4.2, 5.6], [-7, 12, 3.2, 4.2]].forEach(([e, n, w, h]) => big(e, n, .3, w * .8, h, g => { for (let i = 0; i < 9; i++) g.box(0, i * h / 9, 0, w * 1.5 * (1 - i / 9), h / 9 + .02, w * 1.5 * (1 - i / 9), i % 2 ? 0xe0b76c : 0xd0a458); star(g, 0, h + .5, 0, .6); })); put(-6, -15, 0, g => g.cyl(0, .06, 0, 3.4, 3.4, .1, 14, 0x2f8fb8, .1)); }
    if (r.id === 'au') { big(0, 1, .6, 6.5, 6, g => { g.ball(0, -.4, 0, 6, 0xb3472a, 0, 1.35, .85, .8, 11, 0, .55).ball(5, -.4, 1, 3.5, 0xa23d24, 0, 1.2, .8, 1, 9, 0, .55); }); big(20, 10, 0, 2, 11, g => { for (let i = 0; i < 6; i++) g.cyl(0, i * 1.5, 0, 1.5 - i * .1, 1.4 - i * .1, 1.5, 12, i % 2 ? C.red : C.white); g.cyl(0, 9, 0, 1.2, 1.2, .2, 12, C.black).cyl(0, 9.2, 0, .7, .7, 1.2, 10, C.warm, 4).cyl(0, 10.4, 0, 1, 0, .9, 12, C.red); }); const L = moveOn(r.c, 20, 10); this.lamps.push({ d: L, p: V.mul(L, PLANET_R + 11.6), c: [1, .85, .5], s: 9 }); }
    if (r.id === 'an') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; solid.push([put(Math.cos(a) * 22, Math.sin(a) * 22, a, g => g.cyl(0, 0, 0, 1.8, 0, 5 + rnd() * 5, 5, 0x9fd0f5, .12).cyl(1.6, 0, .5, 1, 0, 3, 5, 0xb9defa, .12)), 2.5]); } for (let i = 0; i < 12; i++) put((rnd() - .5) * 18, 9 + rnd() * 8 * (i % 2 ? 1 : -3), rnd() * 6, g => g.at(0, 0, 0, 0, .8, penguin)); big(0, 0, 0, 2, 8, g => pine(g, 0, 0, 1.9, true, true)); }
    // scatter plants wherever there is room
    const plant = { pole: [16, .1], na: [46, .5], eu: [34, .5], as: [40, .3], sa: [44, .3], af: [26, .2], au: [26, .3], an: [0, 0] }[r.id];
    for (let i = 0, tries = 0; i < plant[0] && tries < 600; tries++) {
      const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r.r * PLANET_R, e = Math.cos(a) * q, n = Math.sin(a) * q, d = moveOn(r.c, e, n), s = .8 + rnd() * .7;
      if (landAt(d)[0] < .04 || solid.some(o => surfDist(o[0], d) < o[1] + 2.2)) continue;
      if (r.id === 'pole' && (n < 4 && Math.hypot(e, n + 20) < 36 && e > -26 || Math.abs(e) < 6)) continue; // keep the runway clear
      i++; solid.push([d, 1]); const k = rnd();
      put(e, n, rnd() * 6, g => {
        if (r.id === 'pole' || r.id === 'na') k < .88 ? pine(g, 0, 0, s, true, r.id === 'pole' && k < .3) : rock(g, 0, 0, s * .8, C.stone);
        else if (r.id === 'eu') k < .7 ? pine(g, 0, 0, s * .95, true, k < .1) : bushTree(g, 0, 0, s, 0xe9f1ff, 0xd4e3f5);
        else if (r.id === 'as') k < .55 ? bushTree(g, 0, 0, s, 0xf59ac0, 0xffbcd8, 0x5b3a30) : k < .85 ? [0, 1, 2, 3].forEach(b => g.cyl(b * .5 - .7, 0, b % 2 * .5, .1, .08, 3 + b * .5, 6, 0x7fae4a).ball(b * .5 - .7, 3.2 + b * .5, b % 2 * .5, .45, 0x6b9c3c, 0, 1, .7, 1, 6)) : rock(g, 0, 0, s * .8, C.stone);
        else if (r.id === 'sa') k < .5 ? palm(g, 0, 0, s) : bushTree(g, 0, 0, s * 1.15, 0x2c8a46, 0x3ca355);
        else if (r.id === 'af') k < .45 ? acacia(g, 0, 0, s * 1.2) : k < .8 ? palm(g, 0, 0, s) : rock(g, 0, 0, s, 0xb98650);
        else if (r.id === 'au') k < .35 ? palm(g, 0, 0, s) : k < .75 ? bushTree(g, 0, 0, s, 0x7f9a55, 0x93ab66, 0xd8cdbb) : rock(g, 0, 0, s, 0xa23d24);
      });
    }
    this.chunks.push(...g.split(26));
  },
  // lowest height the sleigh may fly at here: the ground, or the roof of whatever is below
  floorAt(d) { let h = groundH(d); for (const b of this.bumps) if (V.dot(d, b[0]) > .97) { const s = surfDist(d, b[0]); h = Math.max(h, groundH(b[0]) + b[2] * smooth(1 - (s - b[1]) / 6)); } return h + .1; },
  draw(eye) {
    const up = V.norm(eye), horizon = Math.acos(clamp(PLANET_R / V.len(eye), -1, 1)) + .22;
    // skip everything hidden behind the curve of the planet
    const near = m => { const l = V.len(m.c); return Math.acos(clamp(V.dot(up, m.c) / l, -1, 1)) < horizon + Math.asin(Math.min(1, m.r / l)); };
    for (const m of this.planet) if (near(m)) R3.draw(m, null, false);
    for (const m of this.chunks) if (near(m)) R3.draw(m);
    for (const l of this.lamps) if (V.dot(up, l.d) > .55) R3.pt(l.p, l.c, l.s, .55);
  }
};
