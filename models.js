/* models.js - everything you see is modelled here from simple shapes. Models face +z, y is up. */
const C = { red: 0xc8202c, dkred: 0x8e1420, white: 0xf6f8ff, snow: 0xe9f1ff, skin: 0xf2b790, black: 0x1c1a22, gold: 0xf2b632, green: 0x1f7a45, dkgreen: 0x14573a, wood: 0x7a4a2a, dkwood: 0x4b2c1b, brown: 0x8a5a34, warm: 0xffc25e, stone: 0x8b8f9c };
const FAIRY = [0xff3b3b, 0xffc93b, 0x3bff7c, 0x4aa8ff, 0xff6bd6];
const GIFTS = [[0xc8202c, 0xf2d15c], [0x1f7a45, 0xf6f8ff], [0x2a62c9, 0xf2d15c], [0x8a3fc0, 0xffa7dc], [0xf08a24, 0xf6f8ff], [0x18a0a0, 0xffe07a]];

function modelGift(g, i = 0, s = 1) {
  const [a, b] = GIFTS[i % GIFTS.length];
  g.at(0, 0, 0, 0, s, g => {
    g.box(0, 0, 0, .8, .62, .8, a).box(0, .01, 0, .84, .64, .16, b).box(0, .01, 0, .16, .64, .84, b);
    g.ball(-.13, .74, 0, .14, b, 0, 1.2, .8, .7, 7).ball(.13, .74, 0, .14, b, 0, 1.2, .8, .7, 7);
  });
}
// Santa from the waist up plus separate limbs, so he can walk
function modelSantaBody(g) {
  g.ball(0, .98, 0, .5, C.red, 0, 1, 1.12, .92, 14).cyl(0, .5, 0, .52, .5, .16, 14, C.white);
  g.cyl(0, .83, 0, .525, .525, .13, 14, C.black).box(0, .8, .49, .22, .19, .08, C.gold, .3);
  g.box(0, .98, .47, .12, .42, .06, C.white);
  g.ball(0, 1.68, .02, .3, C.skin, 0, 1, 1, 1, 12);
  g.ball(0, 1.5, .13, .29, C.white, 0, 1.02, 1.05, .82, 12).ball(0, 1.24, .24, .17, C.white, 0, 1, 1.25, .7, 9);
  g.ball(-.1, 1.61, .3, .09, C.white, 0, 1.5, .7, .8, 7).ball(.1, 1.61, .3, .09, C.white, 0, 1.5, .7, .8, 7);
  g.ball(0, 1.69, .33, .065, 0xe8837a, 0, 1, 1, 1, 7);
  g.ball(-.11, 1.77, .27, .035, C.black, 0, 1, 1, 1, 6).ball(.11, 1.77, .27, .035, C.black, 0, 1, 1, 1, 6);
  g.cyl(0, 1.82, 0, .33, .32, .13, 14, C.white);
  g.at(0, 1.94, 0, 0, 1, g => { g.cyl(0, 0, 0, .29, .17, .24, 12, C.red); g.at(0, .22, 0, 0, 1, g => g.cyl(0, 0, 0, .17, .05, .32, 10, C.red).ball(0, .36, 0, .1, C.white, 0, 1, 1, 1, 8), 0, .9); }, -.12);
}
const modelArm = g => g.ball(0, -.22, 0, .15, C.red, 0, 1, 2, 1, 8).cyl(0, -.54, 0, .15, .15, .1, 8, C.white).ball(0, -.6, 0, .12, C.dkgreen, 0, 1, 1, 1, 7);
const modelLeg = g => g.cyl(0, -.32, 0, .15, .18, .34, 8, C.red).cyl(0, -.34, 0, .18, .18, .08, 8, C.white).cyl(0, -.55, 0, .14, .15, .23, 8, C.black).box(0, -.58, .08, .27, .14, .42, C.black);
const modelSack = g => g.ball(0, 0, 0, .46, 0x8b5a2b, 0, 1, 1.15, .9, 10).cyl(0, .42, 0, .12, .26, .22, 8, 0xa06c38);

function modelSleigh(g) {
  g.box(0, .5, -.1, 1.9, .5, 2.9, C.red).box(0, .5, -1.5, 1.9, 1.5, .22, C.red).box(-.92, .95, -.55, .14, .6, 2, C.red).box(.92, .95, -.55, .14, .6, 2, C.red);
  g.at(0, .5, 1.3, 0, 1, g => g.box(0, 0, 0, 1.9, 1.05, .2, C.red), .35);
  g.box(0, 1.98, -1.5, 2, .12, .3, C.gold, .25).box(-.92, 1.52, -.55, .2, .1, 2.05, C.gold, .25).box(.92, 1.52, -.55, .2, .1, 2.05, C.gold, .25);
  g.box(-.97, .7, -.1, .04, .1, 2.7, C.gold, .25).box(.97, .7, -.1, .04, .1, 2.7, C.gold, .25);
  g.box(0, 1, -.35, 1.6, .22, .7, C.dkwood);
  [-.75, .75].forEach(x => {
    g.box(x, .06, -.1, .13, .1, 3.7, C.gold, .25); [-1.2, 0, 1.1].forEach(z => g.box(x, .1, z, .1, .45, .1, C.gold, .25));
    let p = [x, .1, 1.7]; for (let i = 1; i < 7; i++) { const a = i * .5, q = [x, .1 + (1 - Math.cos(a)) * .36, 1.7 + Math.sin(a) * .5]; g.bar(p, q, .12, C.gold, .25); p = q; }
  });
  // a wreath on the back
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; g.ball(Math.cos(a) * .42, 1.2 + Math.sin(a) * .42, -1.66, .15, i % 2 ? C.green : 0x2b9457, 0, 1, 1, .7, 6); if (i % 3 === 0) g.ball(Math.cos(a) * .42, 1.2 + Math.sin(a) * .42, -1.78, .06, C.gold, 2, 1, 1, 1, 5); }
  g.box(0, .66, -1.75, .3, .22, .12, C.gold, .4);
  // runner lights
  for (let i = 0; i < 9; i++) [-1, 1].forEach(s => g.ball(s * .99, .62, -1.35 + i * .32, .05, FAIRY[i % 5], 12, 1, 1, 1, 5));
}
function modelSleighBag(g) { g.ball(0, 1.3, -1, .74, 0x8b5a2b, 0, 1.1, .8, .55, 12); g.at(-.45, 1.66, -1.02, .4, .6, g => modelGift(g, 1)); g.at(.45, 1.68, -1.02, -.3, .58, g => modelGift(g, 2)); g.at(0, 1.72, -1.12, .1, .5, g => modelGift(g, 4)); }
function modelDeer(g) {
  const b = 0x8c5a35, l = 0xd9b48a;
  g.ball(0, 1.25, 0, .42, b, 0, .85, .88, 1.65, 12).ball(0, 1.1, .05, .36, l, 0, .8, .8, 1.5, 10);
  g.at(0, 1.4, .55, 0, 1, g => g.cyl(0, 0, 0, .25, .17, .75, 9, b), .55);
  g.cyl(0, 1.55, .72, .29, .27, .13, 10, C.red).ball(0, 1.5, 1, .07, C.gold, .8, 1, 1, 1, 6);
  g.ball(0, 2.1, 1.08, .24, b, 0, .85, .85, 1.3, 10).ball(0, 2.03, 1.33, .14, l, 0, 1, .85, 1.1, 8);
  g.ball(-.15, 2.18, 1.22, .04, C.black, 0, 1, 1, 1, 6).ball(.15, 2.18, 1.22, .04, C.black, 0, 1, 1, 1, 6);
  [-1, 1].forEach(s => {
    g.ball(s * .27, 2.2, .95, .1, b, 0, 1.5, .6, .6, 6);
    const A = [s * .1, 2.28, 1], B = [s * .35, 2.65, .9], D = [s * .45, 3, .95]; g.bar(A, B, .07, l).bar(B, D, .06, l).bar(B, [s * .2, 2.95, 1.08], .05, l).bar(B, [s * .65, 2.75, .9], .05, l);
  });
  g.ball(0, 1.5, -.7, .12, C.white, 0, 1, 1, 1, 6);
}
const modelDeerLeg = g => g.cyl(0, -.5, 0, .08, .11, .55, 7, 0x8c5a35).cyl(0, -.98, 0, .06, .08, .5, 7, 0x6d4327).cyl(0, -1.08, 0, .1, .07, .12, 7, C.black);

/* ---------- plants and scenery ---------- */
function pine(g, x, z, s, snowy, lit) {
  g.at(x, 0, z, x * 7 + z, s, g => {
    g.cyl(0, 0, 0, .2, .16, .8, 6, C.dkwood);
    [[1.45, 1.5, .6], [1.15, 1.35, 1.45], [.8, 1.25, 2.25]].forEach(([r, h, y], i) => {
      g.cyl(0, y, 0, r, 0, h, 8, i % 2 ? 0x1d6146 : 0x18533c); if (snowy) g.cyl(0, y + h * .42, 0, r * .6, 0, h * .6, 8, C.snow);
      if (lit) for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + i; g.ball(Math.cos(a) * r * .9, y + .12, Math.sin(a) * r * .9, .1, FAIRY[(k + i) % 5], 13, 1, 1, 1, 5); }
    });
    if (lit) star(g, 0, 3.75, 0, .45);
  });
}
function star(g, x, y, z, r, e = 3) {
  const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28319 + 1.5708, q = i % 2 ? r * .45 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q, z]); }
  for (let i = 0; i < 10; i++) [1, -1].forEach(s => g.tri([x, y, z + s * r * .3], p[i], p[(i + 1) % 10], [x, y, z], 0xffd34d, e));
}
const palm = (g, x, z, s) => g.at(x, 0, z, x + z, s, g => {
  let p = [0, 0, 0]; for (let i = 1; i < 6; i++) { const q = [i * i * .045, i * .75, 0]; g.bar(p, q, .26 - i * .015, i % 2 ? 0x8d6a42 : 0x7a5936); p = q; }
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, c = Math.cos(a), d = Math.sin(a), m = [p[0] + c * .9, p[1] + .35, p[2] + d * .9], e = [p[0] + c * 1.9, p[1] - .45, p[2] + d * 1.9], w = [-d * .28, 0, c * .28]; const c2 = i % 2 ? 0x2f9a4d : 0x24813f; [-3, 9].forEach(y => g.quad(p, V.add(m, w), e, V.sub(m, w), [p[0], p[1] + y, p[2]], c2)); }
  g.ball(p[0], p[1] - .12, .18, .15, 0x6b4527, 0, 1, 1, 1, 6);
});
const bushTree = (g, x, z, s, a, b, trunk = C.wood) => g.at(x, 0, z, x * 3, s, g => { g.cyl(0, 0, 0, .2, .13, 1.5, 6, trunk); g.ball(0, 2.1, 0, 1, a, 0, 1, .85, 1, 8).ball(.7, 1.75, .3, .62, b, 0, 1, .85, 1, 7).ball(-.6, 1.8, -.35, .66, b, 0, 1, .85, 1, 7); });
const acacia = (g, x, z, s) => g.at(x, 0, z, z, s, g => { g.bar([0, 0, 0], [.1, 1.8, 0], .24, 0x6e4e30).bar([.1, 1.6, 0], [.9, 2.5, .2], .14, 0x6e4e30).bar([.1, 1.6, 0], [-.8, 2.5, -.2], .14, 0x6e4e30); g.cyl(0, 2.4, 0, 1.9, 1.2, .45, 9, 0x6f8a35).cyl(.2, 2.8, 0, 1.2, .5, .3, 8, 0x86a040); });
const rock = (g, x, z, s, c) => g.ball(x, 0, z, s, c, 0, 1.2, .8, 1, 6);
function lamp(g, x, z) { g.cyl(x, 0, z, .12, .07, 2.6, 6, C.black).ball(x, 2.75, z, .24, C.warm, 4, 1, 1, 1, 7).cyl(x, 2.95, z, .28, 0, .22, 6, C.black).ball(x, 2.3, z, .2, C.green, 0, 1.2, .8, .6, 6).ball(x, 2.25, z + .13, .08, C.red, .3, 1, 1, 1, 5); }
function snowman(g, x, z, a) {
  g.at(x, 0, z, a, 1, g => {
    g.ball(0, .5, 0, .6, C.snow).ball(0, 1.3, 0, .43, C.snow).ball(0, 1.92, 0, .31, C.snow);
    g.at(0, 1.93, .28, 0, 1, g => g.cyl(0, 0, 0, .07, 0, .42, 6, 0xf07a1c), 1.57);
    g.cyl(0, 2.12, 0, .4, .4, .06, 10, C.black).cyl(0, 2.15, 0, .26, .26, .42, 10, C.black).cyl(0, 1.58, 0, .33, .33, .14, 9, C.red);
    [-.1, .1].forEach(e => g.ball(e, 2.02, .27, .04, C.black, 0, 1, 1, 1, 5)); [1.2, 1.4].forEach(y => g.ball(0, y, .42, .05, C.black, 0, 1, 1, 1, 5));
    g.bar([.35, 1.4, 0], [1, 1.8, .1], .06, C.dkwood).bar([-.35, 1.4, 0], [-1, 1.7, .1], .06, C.dkwood);
  });
}
function penguin(g) { g.ball(0, .62, 0, .42, 0x22283a, 0, 1, 1.4, .9, 12).ball(0, .56, .13, .35, C.white, 0, .9, 1.35, .85, 10).ball(0, 1.28, .03, .28, 0x22283a, 0, 1, 1, 1, 10).ball(-.1, 1.34, .24, .05, C.white, 0, 1, 1, 1, 6).ball(.1, 1.34, .24, .05, C.white, 0, 1, 1, 1, 6).ball(-.1, 1.34, .285, .025, C.black, 0, 1, 1, 1, 5).ball(.1, 1.34, .285, .025, C.black, 0, 1, 1, 1, 5).ball(0, 1.24, .3, .08, 0xf59a23, 0, 1, .6, 1.6, 6).ball(-.17, .03, .15, .14, 0xf59a23, 0, 1, .4, 1.4, 6).ball(.17, .03, .15, .14, 0xf59a23, 0, 1, .4, 1.4, 6).ball(-.42, .72, 0, .12, 0x22283a, 0, .7, 2.4, 1, 6).ball(.42, .72, 0, .12, 0x22283a, 0, .7, 2.4, 1, 6).cyl(0, 1.02, .02, .33, .33, .13, 10, C.red); }
function candyCane(g, x, z, s, a = 0) { g.at(x, 0, z, a, s, g => { let p = [0, 0, 0]; const S = [[0, .7, 0], [0, 1.4, 0], [0, 2.1, 0], [0, 2.8, 0], [.12, 3.2, 0], [.45, 3.5, 0], [.85, 3.5, 0], [1.15, 3.2, 0], [1.2, 2.8, 0]]; S.forEach((q, i) => { g.bar(p, q, .32, i % 2 ? C.white : C.red, .15); p = q; }); }); }

/* ---------- houses ---------- */
function win(g, x, y, z, ry = 0, w = .85, h = .95, frame = C.white) { g.at(x, y, z, ry, 1, g => { g.box(0, -.08, 0, w + .2, h + .16, .1, frame).box(0, 0, .04, w, h, .06, C.warm, 1.9).box(0, 0, .06, .07, h, .08, frame).box(0, h / 2 - .03, .06, w, .07, .08, frame).box(0, -.14, .1, w + .3, .09, .24, frame); }); }
function door(g, x, y, z, c) { g.box(x, y, z, 1.25, 2.05, .1, C.white).box(x, y, z + .05, 1, 1.9, .08, c).ball(x + .36, y + .9, z + .12, .06, C.gold, .5, 1, 1, 1, 5); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.ball(x + Math.cos(a) * .24, y + 1.35 + Math.sin(a) * .24, z + .13, .1, C.green, 0, 1, 1, .7, 5); } g.ball(x, y + 1.12, z + .2, .09, C.red, .4, 1.4, .9, .7, 5); }
function lightsRow(g, a, b, n) { for (let i = 0; i <= n; i++) { const p = V.lerp(a, b, i / n); p[1] -= Math.sin(i / n * Math.PI * 3) ** 2 * .16; g.ball(p[0], p[1], p[2], .085, FAIRY[i % 5], 13, 1, 1.2, 1, 5); } }
function chimney(g, x, y, z, h, c = 0x99503f, snow = true) { g.box(x, y, z, 1.1, h, 1.1, c).box(x, y + h, z, 1.35, .22, 1.35, snow ? C.snow : 0xd8c8b0).box(x, y + h + .2, z, .8, .04, .8, C.black); }
// builds a house and returns the height of its chimney top
function modelHouse(g, style, c) {
  if (style === 'cabin' || style === 'chalet') {
    const ch = style === 'chalet', W = 6.4, D = 5, H = ch ? 4.2 : 2.9, rh = ch ? 3.3 : 2.3;
    if (ch) { g.box(0, 0, 0, W, H, D, 0xf0e6d2); [-3.15, -1.1, 1.1, 3.15].forEach(x => g.box(x, 0, D / 2 + .02, .2, H, .1, C.dkwood)); [0, 2.05, 4].forEach(y => g.box(0, y, D / 2 + .02, W, .2, .1, C.dkwood)); g.box(-3.21, 2.05, 0, .1, .2, D, C.dkwood).box(3.21, 2.05, 0, .1, .2, D, C.dkwood); }
    else for (let i = 0; i < 6; i++) g.box(0, i * H / 6, 0, W + (i % 2 ? .12 : 0), H / 6 - .04, D + (i % 2 ? .12 : 0), i % 2 ? c : 0x7d4d2d);
    // gable walls follow the roof line
    g.roof(0, H - .01, 0, W - .05, rh - .15, D, ch ? 0xf0e6d2 : c);
    const a = Math.atan2(rh, D / 2 + .1), L = Math.hypot(rh, D / 2) + .75;
    [1, -1].forEach(s => g.at(0, H + rh, 0, s > 0 ? 0 : Math.PI, 1, g => g.at(0, 0, 0, 0, 1, g => g.box(0, -.05, L / 2, W + 1, .16, L, ch ? 0x6b3527 : 0x5a3a2a).box(0, .1, L / 2, W + 1.05, .24, L + .05, C.snow), a)));
    const ey = H + rh - Math.sin(a) * L - .1, ez = Math.cos(a) * L; lightsRow(g, [-3.6, ey, ez], [3.6, ey, ez], 18); lightsRow(g, [-3.6, ey, -ez], [3.6, ey, -ez], 18);
    door(g, 0, 0, D / 2 + .05, ch ? C.green : C.red); win(g, -2.1, 1, D / 2 + .08); win(g, 2.1, 1, D / 2 + .08); if (ch) [-2.1, 0, 2.1].forEach(x => win(g, x, 2.65, D / 2 + .08));
    win(g, 3.3, 1, 0, 1.57); win(g, -3.3, 1, 0, -1.57); win(g, 1.5, 1, -D / 2 - .08, 3.14); win(g, -1.5, 1, -D / 2 - .08, 3.14);
    chimney(g, 2, H + .6, -.9, rh + .5); return H + rh + 1.3;
  }
  if (style === 'stucco' || style === 'adobe') {
    const ad = style === 'adobe'; g.box(0, 0, 0, 6.2, 3.2, 5, c).box(-1.2, 3.2, -.4, 3.4, 2, 3.8, ad ? c : 0xfff1d6);
    g.box(0, 3.2, 0, 6.4, .3, 5.2, ad ? 0xc79a62 : C.white).box(0, 3.45, 0, 5.8, .08, 4.6, ad ? 0xd8b27c : 0xb5543a); g.box(-1.2, 5.2, -.4, 3.6, .28, 4, ad ? 0xc79a62 : C.white);
    if (ad) { g.ball(-1.2, 5.4, -.4, 1.25, 0x2c8f9e, 0, 1, 1, 1, 14, 0, .5).ball(-1.2, 6.75, -.4, .14, C.gold, 1, 1, 1, 1, 6); [-2.6, -1.3, 0, 1.3, 2.6].forEach(x => g.bar([x, 2.8, 2.3], [x, 2.8, 3], .16, C.wood)); } else g.box(0, 2.35, 3, 2.2, .12, 1.1, 0xf2b632);
    door(g, .2, 0, 2.55, ad ? 0x2c8f9e : 0x2a62c9); win(g, -2, 1, 2.58); win(g, 2.2, 1, 2.58); win(g, -1.9, 3.75, 1.55); win(g, -.6, 3.75, 1.55); win(g, 3.18, 1, 0, 1.57); win(g, -3.18, 1, 0, -1.57); win(g, 0, 1, -2.58, 3.14);
    lightsRow(g, [-3.2, 3.2, 2.68], [3.2, 3.2, 2.68], 16); lightsRow(g, [-3, 5.2, 1.65], [.6, 5.2, 1.65], 9);
    chimney(g, 1.9, 3.3, -1.2, 2.3, ad ? 0xb98650 : 0xd8674a, false); return 5.9;
  }
  if (style === 'japan') {
    g.box(0, 0, 0, 7, .5, 5.8, C.stone).box(0, .5, 0, 5.8, 2.6, 4.6, 0xf5ecd8);
    [-2.9, -1, 1, 2.9].forEach(x => [-2.3, 2.3].forEach(z => g.box(x, .5, z, .2, 2.6, .2, c)));
    const hip = (y, w, h, col) => { g.at(0, y, 0, 0, 1, g => { g.push([1.25, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); g.cyl(0, 0, 0, w, w * .62, h * .4, 4, col, 0, .7854).cyl(0, h * .4, 0, w * .62, w * .3, h * .6, 4, col, 0, .7854); g.cyl(0, h * .62, 0, w * .53, w * .28, h * .43, 4, C.snow, 0, .7854); g.pop(); }); };
    hip(3.1, 4.9, 1.7, 0x3a4458); g.box(0, 4.6, 0, 2.9, 1.2, 2.1, 0xf5ecd8); hip(5.7, 3, 1.5, 0x3a4458);
    door(g, 0, .5, 2.36, c); win(g, -1.95, 1.3, 2.36, 0, 1.2, 1.1, C.dkwood); win(g, 1.95, 1.3, 2.36, 0, 1.2, 1.1, C.dkwood); win(g, 2.96, 1.3, 0, 1.57, 1.4, 1.1, C.dkwood); win(g, -2.96, 1.3, 0, -1.57, 1.4, 1.1, C.dkwood); win(g, 0, 1.3, -2.36, 3.14, 1.4, 1.1, C.dkwood); win(g, 0, 4.85, 1.1, 0, 1.3, .7, C.dkwood);
    [-3, 3].forEach(x => { g.ball(x, 2.55, 3, .28, 0xff5136, 1.8, 1, 1.25, 1, 9).cyl(x, 2.15, 3, .13, .13, .08, 7, C.black).bar([x, 2.9, 3], [x, 3.3, 3], .04, C.black); });
    chimney(g, 2, 3.6, -1.3, 3, 0x6b7080); return 6.8;
  }
  if (style === 'beach') {
    [-2.6, 2.6].forEach(x => [-1.9, 1.9].forEach(z => g.cyl(x, 0, z, .17, .17, 1.2, 6, C.wood))); g.box(0, 1.1, .6, 7, .2, 6.2, 0xb98d5c);
    g.box(0, 1.3, 0, 5.8, 2.6, 4.4, c); for (let i = 0; i < 5; i++) g.box(0, 1.4 + i * .5, 0, 5.86, .05, 4.46, C.white);
    g.roof(0, 3.9, 0, 6.9, 1.8, 5.8, 0xb8483a); g.box(0, 5.62, 0, 7, .16, .3, 0x9aa4ad); lightsRow(g, [-3.4, 3.9, 2.95], [3.4, 3.9, 2.95], 16);
    [-3.3, 3.3].forEach(x => g.box(x, 1.3, 3.55, .14, 2.65, .14, C.white)); g.box(-2.2, 2.05, 3.55, 2.2, .1, .1, C.white).box(2.2, 2.05, 3.55, 2.2, .1, .1, C.white); for (let i = 0; i < 3; i++) g.box(0, i * .37, 4.7 - i * .4, 1.6, .37, .45, 0xb98d5c);
    door(g, 0, 1.3, 2.26, 0x2a62c9); win(g, -1.9, 2.2, 2.27); win(g, 1.9, 2.2, 2.27); win(g, 2.98, 2.2, 0, 1.57); win(g, -2.98, 2.2, 0, -1.57); win(g, 0, 2.2, -2.27, 3.14);
    g.at(3.9, 1.2, 1.2, .3, 1, g => g.ball(0, 1.2, 0, .4, 0xf2d15c, 0, 1, 3, .22, 9), 0, -.2);
    chimney(g, 1.8, 4.3, -.9, 2, 0x99503f, false); return 6.6;
  }
  // igloo
  g.ball(0, 0, 0, 3.4, 0xdcebff, 0, 1, 1.05, 1, 16, 0, .5); for (let i = 1; i < 4; i++) g.cyl(0, i * .85, 0, Math.sqrt(1 - (i * .25) ** 2) * 3.45, Math.sqrt(1 - (i * .25 + .02) ** 2) * 3.45, .07, 16, 0x9fc0e8);
  g.at(0, 0, 3.3, 0, 1, g => { g.cyl(0, 0, 0, 1.35, 1.35, 2, 12, 0xc6dcf8); }, 1.57);
  g.at(0, 0, 5.32, 0, 1, g => g.ball(0, .1, 0, 1.05, C.warm, 1.4, 1, 1.05, .12, 12));
  win(g, 3.1, .9, .9, 1.35, .7, .7); win(g, -3.1, .9, .9, -1.35, .7, .7); win(g, 0, 1, -3.25, 3.14, .7, .7);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.ball(Math.cos(a) * 3.3, 1.55, Math.sin(a) * 3.3, .1, FAIRY[i % 5], 13, 1, 1, 1, 5); }
  chimney(g, 0, 3, 0, 1.6, 0x8b8f9c); return 4.9;
}
