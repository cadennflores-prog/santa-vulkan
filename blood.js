/* blood.js - cartoon blood for Santa's Last Delivery: flying drops and splats on the snow.
   Everything goes into one mesh, so it costs a single draw no matter how much there is. */
const Blood = {
  on: true, drops: [], splats: [], maxDrops: 140, maxSplats: 60,
  clear() { this.drops = []; this.splats = []; },
  // p: where, dir: which way it sprays, n: how many drops, power: how fast
  spray(p, dir, n, power) {
    if (!this.on) return;
    for (let i = 0; i < n && this.drops.length < this.maxDrops; i++) {
      const r = () => (Math.random() - .5) * power;
      this.drops.push({ p: p.slice(), v: [dir[0] * power * .5 + r(), Math.random() * power * .55 + .6, dir[2] * power * .5 + r()], s: .035 + Math.random() * .05, l: 2.5 });
    }
  },
  splat(x, z, size, grow = 9) {
    if (!this.on) return; const edge = []; for (let i = 0; i < 11; i++) edge.push(.62 + Math.random() * .55);
    this.splats.push({ x, z, size, grow, t: 0, edge, a: Math.random() * 6 }); if (this.splats.length > this.maxSplats) this.splats.shift();
  },
  update(dt) {
    for (const d of this.drops) {
      d.l -= dt; d.v[1] -= 13 * dt; d.p = V.mad(d.p, d.v, dt);
      if (d.p[1] <= .03) { d.l = 0; if (Math.random() < .45) this.splat(d.p[0], d.p[2], d.s * (2.2 + Math.random() * 2.5)); }
      else if (Last.boxes.some(b => d.p[0] > b[0] && d.p[0] < b[3] && d.p[1] < b[4] && d.p[2] > b[2] && d.p[2] < b[5])) d.l = 0;
    }
    this.drops = this.drops.filter(d => d.l > 0);
    for (const s of this.splats) s.t += dt; this.splats = this.splats.filter(s => s.t < 32);
  },
  build() { this.data = new Float32Array((this.maxDrops * 8 + this.maxSplats * 11) * 30); this.mesh = new Mesh(this.data); this.mesh.dirty = 1; },
  draw() {
    if (!this.drops.length && !this.splats.length) return;
    const A = this.data, red = rgb(0x860b16), dark = rgb(0x68070f); let o = 0;
    const v = (x, y, z, nx, ny, nz, c) => { A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = nx; A[o + 4] = ny; A[o + 5] = nz; A[o + 6] = c[0]; A[o + 7] = c[1]; A[o + 8] = c[2]; A[o + 9] = .06; o += 10; };
    this.splats.forEach((s, k) => {
      const r = s.size * Math.min(1, .25 + s.t * s.grow) * clamp((32 - s.t) / 4, 0, 1), y = .035 + k * .0006, P = i => { const a = s.a + i / 11 * 6.28319, q = r * s.edge[i % 11]; return [s.x + Math.cos(a) * q, s.z + Math.sin(a) * q]; };
      for (let i = 0; i < 11; i++) { const a = P(i), b = P(i + 1), c = k % 2 ? red : dark; v(s.x, y, s.z, 0, 1, 0, c); v(b[0], y, b[1], 0, 1, 0, c); v(a[0], y, a[1], 0, 1, 0, c); }
    });
    for (const d of this.drops) { // little diamonds
      const [x, y, z] = d.p, s = d.s;
      for (let i = 0; i < 8; i++) { const a = i & 1 ? 1 : -1, b = i & 2 ? 1 : -1, c = i & 4 ? 1 : -1, n = .577; const f = a * b * c > 0; v(x + a * s, y, z, a * n, b * n, c * n, red); if (f) { v(x, y + b * s * 1.5, z, a * n, b * n, c * n, red); v(x, y, z + c * s, a * n, b * n, c * n, red); } else { v(x, y, z + c * s, a * n, b * n, c * n, red); v(x, y + b * s * 1.5, z, a * n, b * n, c * n, red); } }
    }
    this.mesh.changed(o / 10); this.mesh.c = [0, 1, 0]; this.mesh.r = 70; R3.draw(this.mesh, null, false);
  }
};
