/* audio.js - every sound is made live by the browser, no sound files needed.
   The tunes are old carols: Jingle Bells, Deck the Halls and Silent Night. */
const Snd = {
  ctx: null, music: true, sfx: true, tune: 'sky', step: 0, next: 0,
  tunes: {
    // [note, beats] pairs. Notes are semitones above middle C, null is a rest
    jingle: { bpm: 190, n: [[4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, .5], [4, 4], [5, 1], [5, 1], [5, 1.5], [5, .5], [5, 1], [4, 1], [4, 1], [4, .5], [4, .5], [4, 1], [2, 1], [2, 1], [4, 1], [2, 2], [7, 2], [4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, .5], [4, 4], [5, 1], [5, 1], [5, 1.5], [5, .5], [5, 1], [4, 1], [4, 1], [4, .5], [4, .5], [7, 1], [7, 1], [5, 1], [2, 1], [0, 4]], b: [0, 0, 0, 0, 5, 0, 2, 7, 0, 0, 0, 0, 5, 0, 7, 0] },
    deck: { bpm: 170, n: [[7, 1.5], [5, .5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [2, .5], [4, .5], [5, .5], [2, .5], [4, 1.5], [2, .5], [0, 1], [-1, 1], [0, 2], [7, 1.5], [5, .5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [2, .5], [4, .5], [5, .5], [2, .5], [4, 1.5], [2, .5], [0, 1], [-1, 1], [0, 2], [2, 1.5], [4, .5], [5, 1], [2, 1], [4, 1.5], [5, .5], [7, 1], [2, 1], [4, .5], [6, .5], [7, 1], [9, .5], [11, .5], [12, 1], [11, 1], [9, 1], [7, 2], [null, 0], [7, 1.5], [5, .5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [9, .5], [9, .5], [9, .5], [9, .5], [7, 1.5], [5, .5], [4, 1], [2, 1], [0, 3]], b: [0, 0, 7, 0, 0, 0, 7, 0, 7, 0, 2, 7, 0, 0, 5, 7] },
    // Shchedryk, the old Ukrainian tune behind Carol of the Bells
    bells: { bpm: 196, arp: true, bar: 3, n: [...Array(8).fill([[12, 1], [11, .5], [12, .5], [9, 1]]).flat(), ...Array(4).fill([[16, 1], [14, .5], [16, .5], [12, 1]]).flat(), [21, 1], [21, .5], [21, .5], [19, .5], [17, .5], [16, 1], [16, .5], [16, .5], [14, .5], [12, .5], [14, 1], [14, .5], [14, .5], [16, .5], [14, .5], [9, 3], ...Array(4).fill([[12, 1], [11, .5], [12, .5], [9, 1]]).flat()], b: [9, 7, 5, 4, 9, 7, 5, 4, 9, 7, 5, 4, 2, 5, 4, 9, 9, 7, 5, 4] },
    silent: { bpm: 96, box: true, bar: 3, n: [[7, 1.5], [9, .5], [7, 1], [4, 3], [7, 1.5], [9, .5], [7, 1], [4, 3], [14, 2], [14, 1], [11, 3], [12, 2], [12, 1], [7, 3], [9, 2], [9, 1], [12, 1.5], [11, .5], [9, 1], [7, 1.5], [9, .5], [7, 1], [4, 3], [9, 2], [9, 1], [12, 1.5], [11, .5], [9, 1], [7, 1.5], [9, .5], [7, 1], [4, 3], [14, 2], [14, 1], [17, 1.5], [14, .5], [11, 1], [12, 3], [16, 3], [12, 1], [7, 1], [4, 1], [7, 1.5], [5, .5], [2, 1], [0, 6]], b: [0, 0, 0, 0, 7, 7, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0, 7, 7, 0, 0, 0, 7, 0, 0] }
  },
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.mus = c.createGain(); this.fx = c.createGain(); this.mus.gain.value = this.music ? .32 : 0; this.fx.gain.value = this.sfx ? .6 : 0;
    const k = c.createDynamicsCompressor(); this.mus.connect(k); this.fx.connect(k); k.connect(c.destination);
    const nb = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // wind while flying
    const w = c.createBufferSource(); w.buffer = nb; w.loop = true; const f = this.windF = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 400; f.Q.value = .6; this.windG = c.createGain(); this.windG.gain.value = 0; w.connect(f).connect(this.windG).connect(this.fx); w.start();
    this.play('jingle');
  },
  play(t) { if (this.cur === t || !this.ctx) return; this.cur = t; this.step = 0; this.beat = 0; this.bassAt = 0; this.next = this.ctx.currentTime + .2; this.t0 = this.next; },
  set(k, on) { this[k] = on; if (this.ctx) (k === 'music' ? this.mus : this.fx).gain.value = on ? (k === 'music' ? .32 : .6) : 0; },
  hz: n => 261.63 * Math.pow(2, n / 12),
  tone(t, f, len, vol, type = 'sine', out = this.fx, slide = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  },
  bell(t, n, v, out) { const f = this.hz(n + 12); this.tone(t, f, 1.1, v, 'sine', out); this.tone(t, f * 2.76, .5, v * .3, 'sine', out); this.tone(t, f * 5.4, .2, v * .13, 'sine', out); },
  hiss(t, len, vol, f0, f1) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(this.fx); s.start(t, Math.random() * .5); s.stop(t + len); },
  tick() {
    if (!this.ctx || !this.cur) return; const c = this.ctx, T = this.tunes[this.cur], q = 60 / T.bpm;
    if (this.next < c.currentTime - 1) { this.next = c.currentTime + .1; this.t0 = this.next - this.beat * q; }
    while (this.next < c.currentTime + .25) {
      const [n, b] = T.n[this.step]; if (n !== null) { this.bell(this.next, n, T.box ? .2 : .26, this.mus); if (!T.box) this.tone(this.next, this.hz(n), b * q * .9, .07, 'triangle', this.mus); }
      const bar = T.bar || 2;
      while (this.bassAt < this.beat + b - .01) {
        const at = this.t0 + this.bassAt * q, root = T.b[(this.bassAt / bar | 0) % T.b.length] - 12;
        if (T.arp) { this.tone(at, this.hz(root + [-12, 0, 0][this.bassAt % 3 | 0]), .3, .24, 'triangle', this.mus); this.tone(at, this.hz(root + [0, 7, 12][this.bassAt % 3 | 0]), .2, .08, 'sawtooth', this.mus); }
        else if (T.box) this.tone(at, this.hz(root + [0, 7, 12][this.bassAt % 3 | 0]), .8, .1, 'sine', this.mus);
        else { this.tone(at, this.hz(this.bassAt % 2 ? root + 7 : root), .28, .2, 'triangle', this.mus); if (this.bassAt % 2) [12, 16, 19].forEach(k => this.tone(at, this.hz(root + k), .16, .05, 'triangle', this.mus)); }
        this.bassAt++;
      }
      this.beat += b; this.next += b * q; this.step++;
      if (this.step >= T.n.length) { this.step = 0; this.beat = 0; this.bassAt = 0; this.t0 = this.next; if (this.cur === 'jingle') this.cur = 'deck'; else if (this.cur === 'deck') this.cur = 'jingle'; }
    }
  },
  wind(v) { if (this.ctx) { this.windG.gain.setTargetAtTime(v * .16, this.ctx.currentTime, .15); this.windF.frequency.setTargetAtTime(300 + v * 700, this.ctx.currentTime, .15); } },
  fxp(name) {
    if (!this.ctx || !this.sfx) return; const t = this.ctx.currentTime, o = this.fx;
    if (name === 'jingle') for (let i = 0; i < 4; i++) { this.tone(t + i * .09, 3200 + i % 2 * 700, .12, .09, 'triangle'); this.hiss(t + i * .09, .06, .1, 7000, 8000); }
    if (name === 'place') [0, 4, 7, 12].forEach((n, i) => this.bell(t + i * .07, n, .22, o));
    if (name === 'star') [12, 16, 19].forEach((n, i) => this.bell(t + i * .05, n, .15, o));
    if (name === 'win') [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => this.bell(t + i * .12, n, .24, o));
    if (name === 'whoosh') this.hiss(t, .9, .7, 250, 3200);
    if (name === 'squeak') { this.tone(t, 900, .12, .2, 'square', o, 1700); this.tone(t + .13, 1500, .14, .16, 'square', o, 800); }
    if (name === 'munch') for (let i = 0; i < 3; i++) this.hiss(t + i * .16, .09, .6, 1800, 700);
    if (name === 'step') this.hiss(t, .06, .13, 500, 250);
    if (name === 'caught') [7, 6, 5, 4].forEach((n, i) => this.tone(t + i * .2, this.hz(n), .24, .22, 'sawtooth'));
    if (name === 'rifle') { this.hiss(t, .1, .5, 2600, 500); this.tone(t, 420, .08, .22, 'square', o, 110); }
    if (name === 'shotgun') { this.hiss(t, .32, 1, 1500, 160); this.tone(t, 170, .2, .5, 'triangle', o, 45); }
    if (name === 'launch') { this.tone(t, 130, .22, .5, 'triangle', o, 420); this.hiss(t, .15, .4, 700, 300); }
    if (name === 'boom') { this.hiss(t, .8, 1.3, 700, 60); this.tone(t, 95, .6, .7, 'triangle', o, 28); }
    if (name === 'eshot') { this.tone(t, 620, .11, .1, 'square', o, 180); this.hiss(t, .08, .2, 1800, 600); }
    if (name === 'reload') [0, .16].forEach(d => this.hiss(t + d, .05, .45, 3200, 1500));
    if (name === 'hit') this.tone(t, 1500, .05, .14, 'triangle', o, 1000);
    if (name === 'hurt') this.tone(t, 240, .2, .3, 'sawtooth', this.voice(), 110);
    if (name === 'no') this.tone(t, 220, .18, .2, 'square', o, 150);
    if (name === 'hoho') for (let i = 0; i < 3; i++) { this.tone(t + i * .3, 175 - i * 10, .25, .3, 'sawtooth', this.voice(), 120); }
  },
  voice() { if (!this.vf) { this.vf = this.ctx.createBiquadFilter(); this.vf.type = 'lowpass'; this.vf.frequency.value = 620; this.vf.Q.value = 5; this.vf.connect(this.fx); } return this.vf; }
};
