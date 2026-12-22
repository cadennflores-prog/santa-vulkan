/* game.js - the rules: flying, visiting houses, the clock, score, saving, and the screens. */
const $ = id => document.getElementById(id);
const NIGHT = 15 * 60; // seconds from midnight to sunrise in "Christmas Eve" mode
const BAG = 12;        // presents the sleigh can carry
const SAVE = 'santa-world-save-v1';

const UI = {
  toast(t) { const e = $('toast'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  prompt(t) { if (this.pt === t) return; this.pt = t; $('prompt').hidden = !t; $('promptText').textContent = t; $('tE').classList.toggle('lit', !!t); },
  // only touch the page when something really changed
  was: {},
  set(id, v) { v = String(v); if (this.was[id] !== v) { this.was[id] = v; $(id).textContent = v; } },
  style(id, k, v) { const n = id + k; if (this.was[n] !== v) { this.was[n] = v; $(id).style[k] = v; } },
  bar(id, pct) { this.style(id, 'transform', `scaleX(${Math.round(clamp(pct, 0, 100) * 2) / 200})`); },
  show(id) { ['title', 'modes', 'settings', 'vulkan', 'pause', 'end'].forEach(k => $(k).hidden = k !== id); document.body.classList.toggle('menu', !!id); if (id) { const b = $(id).querySelector('button.big:not([hidden])'); if (b) b.focus({ preventScroll: true }); } },
  hud() {
    const G = Game, s = G.s; this.set('bagN', s.bag + ' / ' + BAG); this.set('houseN', s.done.length + ' / ' + World.houses.length); this.set('scoreN', s.score.toLocaleString('en-US'));
    if (s.mode === 'eve') { const m = Math.min(360, s.time / NIGHT * 360) | 0, h = m / 60 | 0; this.set('clockN', (h || 12) + ':' + String(m % 60).padStart(2, '0') + ' AM'); this.set('clockL', s.time > NIGHT * .8 ? 'Hurry, sunrise!' : 'Sunrise at 6:00'); } else { this.set('clockN', 'No rush'); this.set('clockL', 'Relaxed night'); }
    $('clock').classList.toggle('hot', s.mode === 'eve' && s.time > NIGHT * .8);
    const inn = G.mode === 'house'; $('fly').hidden = inn; $('sneaky').hidden = !inn;
    if (inn) { const n = House.noise; this.bar('noiseBar', n); $('sneaky').classList.toggle('hot', n > 60 || House.seen); this.set('noiseL', House.seen ? 'They can see you!' : n > 60 ? 'Shhh!' : 'Noise'); this.set('leftN', House.left ? House.left + (House.left > 1 ? ' presents to place' : ' present to place') : 'Go back to the fireplace'); }
    else { this.bar('magicBar', G.magic); }
  },
  globe() {
    const c = $('globe'), S = Game.f, x = c.getContext('2d'), W = c.width, R = W / 2 - 6, rt = V.cross(S.f, S.d); x.clearRect(0, 0, W, W); x.fillStyle = '#12305e'; x.beginPath(); x.arc(W / 2, W / 2, R + 4, 0, 7); x.fill();
    const P = d => V.dot(d, S.d) > 0 ? [W / 2 + V.dot(d, rt) * R, W / 2 - V.dot(d, S.f) * R] : null;
    for (const [d, col, land] of World.globe) { const p = land && P(d); if (p) { x.fillStyle = col; x.beginPath(); x.arc(p[0], p[1], 6.5, 0, 7); x.fill(); } }
    const dot = (d, col, r) => { const p = P(d); if (p) { x.fillStyle = '#0b1c3c'; x.beginPath(); x.arc(p[0], p[1], r + 2, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); } };
    for (const h of World.houses) dot(h.d, h.done ? '#3fd07f' : '#ffc93b', 5); dot(REGIONS[0].c, '#ff4a4a', 7);
    x.fillStyle = '#fff'; x.strokeStyle = '#0b1c3c'; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2, W / 2 - 13); x.lineTo(W / 2 + 9, W / 2 + 9); x.lineTo(W / 2, W / 2 + 4); x.lineTo(W / 2 - 9, W / 2 + 9); x.closePath(); x.stroke(); x.fill();
  }
};

const Game = {
  mode: 'title', t: 0, even: 1 / 60, magic: 100, parts: [], flakes: [], drift: [0, 0, 0], shake: 0,
  fresh: mode => ({ mode, done: [], bag: BAG, score: 0, time: 0, cookies: 0, caught: 0, perfect: 0 }),
  async init() {
    R3.box = $('view'); let want = 'webgl'; try { want = JSON.parse(localStorage.getItem('santa-world-options') || '{}').api || want; } catch (e) { }
    if (!await R3.use(want) && !await R3.use(want === 'webgpu' ? 'webgl' : 'webgpu')) { $('load').textContent = 'This game needs WebGL 2 or WebGPU. Try a newer browser, or turn on graphics acceleration.'; return; }
    this.s = this.fresh('eve'); Actors.build(); World.build(); Blood.build(); Last.build(); Input.init(); Last.wire(); this.resetFlight();
    for (let i = 0; i < 380; i++) this.flakes.push([Math.random() * 60, Math.random() * 60, Math.random() * 60, .6 + Math.random() * .8]);
    this.setQ(1);
    try { const o = JSON.parse(localStorage.getItem('santa-world-options') || '{}'); if (o.music === false) Snd.music = false; if (o.sfx === false) Snd.sfx = false; this.setQ(o.q === undefined ? (o.low ? 0 : 1) : o.q); this.fps = !!o.fps; Blood.on = o.blood !== false; } catch (e) { }
    // send all the models over and draw once behind the loading screen, so nothing is left to do during play
    R3.resize(); R3.be.warm(); this.draw(0); this.draw(0);
    this.wire(); this.refreshOptions(); $('load').hidden = true; UI.show('title'); $('cont').hidden = !this.load(true);
    let last = performance.now(), skip = 0;
    const loop = now => {
      requestAnimationFrame(loop); if (document.hidden) { last = now; return; } const raw = (now - last) / 1000; last = now;
      // screens tick evenly but the clock wobbles a little, so even out the small wobbles
      this.even += (raw - this.even) * .15; if (Math.abs(raw - this.even) > .006) this.even = raw; const dt = Math.min(this.even, .05);
      this.step(dt); if (this.paused && ++skip % 6) return; this.draw(dt); if (!this.paused && raw < .3) this.tune(raw);
    };
    requestAnimationFrame(loop);
  },
  wire() {
    const on = (id, f) => $(id).addEventListener('click', () => { Snd.start(); Input.hit = {}; f(); });
    on('play', () => this.begin(this.fresh('eve'))); on('modesB', () => UI.show('modes')); on('back', () => UI.show('title')); ['setB', 'setB2'].forEach(b => on(b, () => { this.refreshOptions(); UI.show('settings'); })); on('setBack', () => UI.show(this.paused ? 'pause' : 'title')); on('oApi', () => this.switchApi()); on('oVulkan', () => { this.vkFrom = 'settings'; Vulkan.open(); }); on('vkTitle', () => { this.vkFrom = 'title'; Vulkan.open(); }); on('vkGet', () => Vulkan.download()); on('vkBack', () => UI.show(this.vkFrom || 'settings')); on('lastB', () => Last.begin()); on('menuB', () => this.toTitle());
    on('eve', () => this.begin(this.fresh('eve'))); on('relax', () => this.begin(this.fresh('relax'))); on('cont', () => { const s = this.load(); if (s) this.begin(s); });
    on('pauseB', () => this.pause()); on('resume', () => this.resume()); on('quit', () => { this.save(); this.toTitle(); }); on('again', () => { if (this.mode === 'lastend') Last.begin(); else this.begin(this.fresh(this.s.mode)); });
    on('oMusic', () => { Snd.set('music', !Snd.music); this.refreshOptions(); }); on('oSfx', () => { Snd.set('sfx', !Snd.sfx); this.refreshOptions(); }); on('oLow', () => { this.setQ((this.q + 2) % 3); this.refreshOptions(); }); on('oBlood', () => { Blood.on = !Blood.on; if (!Blood.on) Blood.clear(); this.refreshOptions(); }); on('oFps', () => { this.fps = !this.fps; this.refreshOptions(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); }); addEventListener('blur', () => this.pause());
  },
  // swap between WebGL 2 and WebGPU without losing the game
  async switchApi(to = R3.be.name === 'webgl' ? 'webgpu' : 'webgl') {
    if (this.swapping) return; this.swapping = true; $('oApi').textContent = 'Switching...'; const ok = await R3.use(to); this.swapping = false; this.setQ(this.q); this.refreshOptions();
    if (!ok) $('apiInfo').textContent = to === 'webgpu' ? 'WebGPU did not start in this browser, so the game stayed on WebGL 2.' : 'WebGL 2 did not start, so the game stayed on WebGPU.';
  },
  // the system really doing the drawing comes first, then the web API it goes through
  apiName() { const i = R3.be.info(); return R3.be.name === 'webgpu' ? 'WebGPU' : i ? i + ' (WebGL 2)' : 'WebGL 2'; },
  apiText() { const i = R3.be.info(); return R3.be.name === 'webgpu' ? 'WebGPU ' + i : R3.be.slow ? 'Running on ' + (i || 'software') + ' without your graphics card, which is slow. Turn on graphics acceleration in your browser settings.' : i === 'Vulkan' ? 'Vulkan is on.' : i ? 'Your browser is running this on ' + i + '.' : 'Works in almost every browser.'; },
  // graphics levels: 0 fast, 1 smooth (the normal one), 2 pretty
  setQ(q) { this.q = q; const g = this.gov = { n: 0, acc: 0, top: q ? 1 : .7, was: 0, good: 0, stuck: false }; R3.scale = g.top; R3.shadows = q > 0; R3.maxDpr = q === 2 ? 2 : 1.25; R3.maxLights = [4, 6, 8][q]; if (q) R3.shadowSize(q === 2 ? 2048 : 1024); if (R3.be) R3.smoothEdges(q > 0); },
  // watch the frame rate. If it drops, draw fewer pixels, then turn shadows off
  tune(raw) {
    const g = this.gov; g.acc += raw; if (++g.n < 40) return; const f = g.n / g.acc; g.n = g.acc = 0; if (this.fps) UI.set('fps', Math.round(f) + ' FPS'); if (g.stuck) return;
    if (g.was) { const better = f > g.was * 1.05; g.was = 0; if (!better && f < 50 && R3.scale <= .6 && !R3.shadows) { g.stuck = true; R3.scale = Math.max(.7, R3.scale); return; } } // fewer pixels do not help here, so stop
    if (f < 50) { g.good = 0; g.was = f; if (R3.scale > .56) { R3.scale = Math.max(.55, R3.scale * clamp(Math.sqrt(f / 60), .75, .93)); g.top = Math.min(g.top, R3.scale + .12); } else if (R3.shadows && this.q < 2) R3.shadows = false; }
    else if (f > 57 && ++g.good > 6 && R3.scale < g.top) { g.good = 0; R3.scale = Math.min(g.top, R3.scale + .05); }
  },
  refreshOptions() { $('oMusic').textContent = 'Music: ' + (Snd.music ? 'on' : 'off'); $('oSfx').textContent = 'Sounds: ' + (Snd.sfx ? 'on' : 'off'); $('oLow').textContent = 'Graphics: ' + ['fast', 'smooth', 'pretty'][this.q]; $('oApi').textContent = 'Graphics API: ' + this.apiName(); $('apiInfo').textContent = this.apiText(); Vulkan.setup(); $('oBlood').textContent = 'Blood: ' + (Blood.on ? 'on' : 'off'); $('oFps').textContent = 'Show FPS: ' + (this.fps ? 'on' : 'off'); $('fps').hidden = !this.fps; try { localStorage.setItem('santa-world-options', JSON.stringify({ music: Snd.music, sfx: Snd.sfx, q: this.q, fps: !!this.fps, blood: Blood.on, api: R3.be.name })); } catch (e) { } },
  save() { if (this.mode === 'last' || this.mode === 'end') return; try { if (this.s.done.length || this.s.time > 20) localStorage.setItem(SAVE, JSON.stringify(this.s)); } catch (e) { } },
  load() { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && Array.isArray(s.done) ? Object.assign(this.fresh(s.mode), s) : null; } catch (e) { return null; } },
  clearSave() { try { localStorage.removeItem(SAVE); } catch (e) { } },
  resetFlight() { const d = moveOn(REGIONS[0].c, 0, -20); this.f = { d, f: V.flat(V.mul(northAt(d), -1), d), alt: World.floorAt ? World.floorAt(d) : 2, v: 0, vy: 0, turn: 0, side: eastAt(d), cam: V.flat(V.mul(northAt(d), -1), d), ch: 0 }; this.f.ch = this.f.alt; },
  begin(s) { this.s = s; World.houses.forEach(h => h.done = s.done.includes(h.id)); this.resetFlight(); this.magic = 100; this.parts = []; this.mode = 'fly'; this.paused = false; UI.show(null); Snd.cur = null; Snd.play('jingle'); Snd.fxp('hoho'); this.tip = 0; UI.toast('Hold W to go. Fly to a golden light!'); if (document.body.classList.contains('touch')) UI.toast('Push the stick up to go. Fly to a golden light!'); },
  toTitle() { if (this.mode === 'last' || this.mode === 'lastend') Last.leave(); this.mode = 'title'; this.paused = false; this.resetFlight(); UI.prompt(''); UI.show('title'); $('cont').hidden = !this.load(); Snd.play('jingle'); Snd.wind(0); },
  pause() { if (this.paused || !['fly', 'house', 'last'].includes(this.mode)) return; this.paused = true; this.pausedAt = this.t; if (document.pointerLockElement) document.exitPointerLock(); this.save(); Snd.wind(0); UI.show('pause'); },
  resume() { this.paused = false; UI.show(null); Input.k = {}; if (this.mode === 'last') { Last.look = [0, 0]; Last.fire = false; Last.lock(); } },
  fade(cb) { if (this.fading) return; this.fading = true; const w = $('wipe'); w.classList.add('on'); setTimeout(() => { cb(); setTimeout(() => { w.classList.remove('on'); this.fading = false; }, 120); }, 420); },
  enterHouse(h) { Snd.fxp('whoosh'); this.fade(() => { House.enter(h); this.mode = 'house'; UI.prompt(''); Snd.wind(0); Snd.play('silent'); UI.toast(this.s.done.length < 1 ? 'Find the tree. Hold Shift to sneak.' : h.name); if (document.body.classList.contains('touch') && !this.s.done.length) UI.toast('Find the tree. Hold Sneak to be quiet.'); }); },
  leaveHouse(ok) {
    if (this.fading) return; const h = House.h; Snd.fxp('whoosh');
    this.fade(() => {
      this.mode = 'fly'; UI.prompt(''); Snd.play('jingle'); this.f.v = 0; this.f.alt = World.floorAt(this.f.d) + 5;
      if (ok) { h.done = true; this.s.done.push(h.id); this.s.bag -= h.need; let p = h.need * 100, quiet = House.peak < 35; if (quiet) { p += 150; this.s.perfect++; } this.s.score += p; UI.toast(quiet ? 'Silent as snow! +' + p : 'Presents delivered! +' + p); Snd.fxp('win'); this.burst(h.glowP, 70); this.save(); if (this.s.done.length === World.houses.length) setTimeout(() => this.finish(true), 1600); else if (this.s.bag < 2) setTimeout(() => UI.toast('Bag is nearly empty. Fly to the North Pole!'), 2600); }
    });
  },
  caught() { if (this.fading) return; Snd.fxp('caught'); this.s.caught++; this.s.score = Math.max(0, this.s.score - 50); UI.toast('You got spotted! Try this house again. -50'); this.leaveHouse(false); },
  finish(all) {
    if (this.mode === 'end') return; all = this.s.done.length === World.houses.length; this.mode = 'end'; UI.prompt(''); Snd.wind(0); const s = this.s, n = s.done.length, N = World.houses.length, stars = all ? 3 : n >= N * .6 ? 2 : n >= N * .25 ? 1 : 0; this.clearSave();
    if (all && s.mode === 'eve') { const b = Math.round((NIGHT - s.time) * 2); if (b > 0) s.score += b; }
    let best = 0; try { best = +localStorage.getItem('santa-world-best') || 0; if (s.score > best) localStorage.setItem('santa-world-best', s.score); } catch (e) { }
    this.results(all ? 'Merry Christmas, world!' : 'The sun is up!', all ? 'Every house has presents under the tree.' : 'You reached ' + n + ' of ' + N + ' houses before morning.', stars, [['Score', s.score], ['Best score', Math.max(best, s.score)], ['Houses', n + ' of ' + N], ['Silent visits', s.perfect], ['Cookies eaten', s.cookies], ['Times spotted', s.caught]]); Snd.fxp('win');
  },
  // the results card, shared by every game mode
  results(title, text, stars, rows) {
    $('endH').textContent = title; $('endP').textContent = text; [...$('endS').children].forEach((e, i) => e.classList.toggle('on', i < stars));
    $('endD').innerHTML = rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1].toLocaleString('en-US')}</dd></div>`).join(''); UI.show('end');
  },
  burst(p, n) { const up = V.norm(p); for (let i = 0; i < n; i++) { const r = V.norm([Math.random() - .5, Math.random() - .5, Math.random() - .5]); this.parts.push({ p: p.slice(), v: V.add(V.mul(up, 9 + Math.random() * 8), V.mul(r, 7)), c: rgb(FAIRY[i % 5]), s: .5 + Math.random() * .4, l: 1.6 + Math.random(), m: 2.6, g: 9 }); } },

  step(dt) {
    this.t += dt; Snd.tick(); if (Input.pressed('Escape') || Input.pressed('KeyP')) { if (!this.paused) this.pause(); else if (this.t - this.pausedAt > .3) this.resume(); } if (Input.pressed('KeyM')) { Snd.set('music', !Snd.music); this.refreshOptions(); }
    if (this.paused) { Input.hit = {}; return; }
    if (this.mode === 'fly') this.stepFly(dt); else if (this.mode === 'house' && !this.fading) House.update(dt); else if (this.mode === 'last') Last.update(dt);
    if ((this.mode === 'fly' || this.mode === 'house') && this.s.mode === 'eve' && this.s.done.length < World.houses.length) { this.s.time += dt; if (this.s.time >= NIGHT && !this.fading) this.finish(false); }
    for (const p of this.parts) { p.l -= dt; p.v = V.mad(p.v, V.norm(p.p), -p.g * dt); p.p = V.mad(p.p, p.v, dt); } this.parts = this.parts.filter(p => p.l > 0);
    if (this.mode === 'fly' || this.mode === 'house') { UI.hud(); if (this.mode === 'fly' && (this.gc = (this.gc || 0) + 1) % 8 === 0) UI.globe(); }
    Input.hit = {};
  },
  stepFly(dt) {
    const S = this.f, k = Input.k, [ax, ay] = this.fading ? [0, 0] : Input.axis(), boost = k.ShiftLeft && this.magic > 1 && ay > 0; this.boost = boost;
    this.magic = clamp(this.magic + (boost ? -22 : 5) * dt, 0, 100); if (boost && this.magic <= 1) k.ShiftLeft = false;
    const top = ay > 0 ? (boost ? 46 : 27) * ay : ay * 9; S.v += (top - S.v) * Math.min(1, dt * (ay === 0 ? .9 : S.v * ay < 0 ? 3 : 1.6)); S.turn += (ax - S.turn) * Math.min(1, dt * 5);
    S.f = V.flat(V.rot(S.f, S.d, -S.turn * dt * (1.75 - Math.min(.5, Math.abs(S.v) / 90))), S.d);
    const a = S.v * dt / (PLANET_R + S.alt), d0 = S.d; S.d = V.norm(V.add(V.mul(d0, Math.cos(a)), V.mul(S.f, Math.sin(a)))); S.f = V.flat(V.sub(V.mul(S.f, Math.cos(a)), V.mul(d0, Math.sin(a))), S.d); S.side = V.flat(S.side, S.d); S.cam = V.flat(V.lerp(S.cam, S.f, Math.min(1, dt * 3.4)), S.d);
    const lift = (k.Space ? 1 : 0) - (k.KeyQ || k.ControlLeft ? 1 : 0); S.vy += (lift * 13 - S.vy) * Math.min(1, dt * 4); S.alt += S.vy * dt; const fl = World.floorAt(S.d); S.ground = S.alt <= fl + .25; if (S.alt < fl) { S.alt += (fl - S.alt) * Math.min(1, dt * 12); if (S.vy < 0) S.vy = 0; } S.alt = Math.min(S.alt, 42); S.ch += (S.alt - S.ch) * Math.min(1, dt * 6);
    Snd.wind(clamp(Math.abs(S.v) / 46, 0, 1)); if (Math.abs(S.v) > 4 && (this.jt = (this.jt || 0) - dt) < 0) { this.jt = 1.1; Snd.fxp('jingle'); }
    const P = this.pos();
    if (Math.abs(S.v) > 3 && this.parts.length < 420) for (let i = 0; i < (boost ? 4 : 2); i++) { const rt = V.cross(S.f, S.d), g = S.ground; this.parts.push({ p: V.add(V.mad(P, S.f, -1.8), V.add(V.mul(rt, i % 2 ? .8 : -.8), V.mul(S.d, .2 + Math.random() * .2))), v: V.add(V.mul(S.f, -2), V.mul([Math.random() - .5, Math.random() - .5, Math.random() - .5], 2.5)), c: g ? [.6, .7, .9] : boost ? [1, .45, .75] : [1, .7, .25], s: .22 + Math.random() * .3, l: .7 + Math.random() * .8, m: 1.5, g: 1.2 }); }
    // stars
    for (const s of World.stars) { if (s.off > 0) { s.off -= dt; continue; } if (V.dot(s.d, S.d) > .99) { const q = V.mul(s.d, PLANET_R + s.h); if (V.len(V.sub(q, V.mad(P, S.d, 1.2))) < 4) { s.off = 45; this.magic = Math.min(100, this.magic + 40); this.s.score += 10; Snd.fxp('star'); for (let i = 0; i < 16; i++) this.parts.push({ p: q.slice(), v: V.mul([Math.random() - .5, Math.random() - .5, Math.random() - .5], 14), c: [1, .8, .3], s: .4, l: .8, m: .8, g: 0 }); } } }
    // refill at the North Pole
    if (this.s.bag < BAG && surfDist(S.d, REGIONS[0].c) < 24 && S.alt < 24) { this.s.bag = BAG; this.magic = 100; Snd.fxp('win'); Snd.fxp('hoho'); UI.toast('Bag filled up by the elves!'); this.burst(P, 40); this.save(); }
    // nearest house, or home when there are not enough presents
    let best = null, bd = 1e9, here = null, hd = 13; for (const h of World.houses) if (!h.done) { const d = surfDist(S.d, h.d); if (d < bd && h.need <= this.s.bag) { bd = d; best = h; } if (d < hd) { hd = d; here = h; } }
    const T = best ? best.d : REGIONS[0].c, D = best ? bd : surfDist(S.d, T), rt = V.cross(S.f, S.d); UI.style('arrow', 'transform', `rotate(${Math.atan2(V.dot(T, rt), V.dot(T, S.f)).toFixed(2)}rad)`); UI.set('goN', best ? best.name : 'North Pole'); UI.set('goL', (best ? best.region.name : 'Fill the bag') + ', ' + Math.round(D) + ' m');
    if (here && S.alt < 26 && !this.fading) { if (here.need > this.s.bag) UI.prompt('Not enough presents. Go to the North Pole'); else { UI.prompt('Go down the chimney: ' + here.name); if (Input.pressed('KeyE')) this.enterHouse(here); } } else UI.prompt('');
  },
  pos() { return V.mul(this.f.d, PLANET_R + this.f.alt); },

  draw(dt) {
    if (this.mode === 'last' || this.mode === 'lastend') { Last.draw(this.t); return; }
    const t = this.t, wide = clamp(R3.cw / R3.ch, .45, 2.2), narrow = wide < 1 ? 1 / Math.pow(wide, .75) : 1;
    if (this.mode === 'house') {
      const s = House.s, env = { t, fov: .72, up: [0, 1, 0], sun: V.norm([-.35, .85, .5]), sunC: [.5, .58, .85], sky: [.34, .36, .52], gnd: [.2, .14, .12], fog: [0, 0, 0], fogK: 0, exp: 1.05, lights: [], shC: [0, 0, 0], shR: 11, hor: [.05, .07, .16], top: [.012, .02, .06], aur: 0, dawn: 0 };
      const kx = wide < 1.3 ? .8 : .35; env.look = [s.x * kx, .9, s.z * .25 - .6]; env.eye = [s.x * kx * .9, 11.2 * narrow, 13.4 * narrow + s.z * .25]; House.draw(t, env); R3.render(env); return;
    }
    const S = this.f, title = this.mode === 'title' || this.mode === 'end', P = this.pos(), up = S.d; let eye, look, fov = .95;
    const dawn = this.s.mode === 'eve' && this.mode !== 'title' ? smooth((this.s.time / NIGHT - .72) / .28) : 0;
    if (title) { const a = t * .06 + .5, e = V.rot(S.side, up, .5 + Math.sin(a - .5) * .45), c = V.mul(up, PLANET_R + S.alt); eye = V.mad(V.mad(c, e, 19 * narrow), up, 5.5); look = V.mad(V.mad(c, up, wide < 1 ? -3.5 : 4.2), V.cross(up, e), wide > 1.2 ? -8 : 0); }
    else { const nr = Math.min(narrow, 1.4), F = S.cam, c = V.mul(up, PLANET_R + S.ch), z = this.zoom = (this.zoom || 1) + ((this.boost ? 1.16 : 1) - (this.zoom || 1)) * Math.min(1, dt * 3); eye = V.mad(V.mad(c, F, -15 * nr), up, 9 * nr); look = V.mad(V.mad(c, F, 8), up, 1.4); fov = .95 * z; const er = V.len(eye), min = PLANET_R + groundH(V.norm(eye)) + 1.5; if (er < min) eye = V.mul(eye, min / er); }
    const uE = V.norm(eye), sun = V.norm(V.add(V.mul(up, .72), V.mad(V.mul(S.side, .62), V.cross(up, S.side), .35)));
    const env = { t, fov, up: uE, eye, look, sun, sunC: V.lerp([.95, 1.12, 1.55], [1.5, .85, .55], dawn), sky: V.lerp([.3, .42, .78], [.5, .36, .5], dawn), gnd: [.13, .15, .3], fog: V.lerp([.05, .1, .25], [.3, .13, .16], dawn), fogK: .00006, exp: 1.12, lights: [], shC: P, shR: 34, hor: V.lerp([.05, .115, .3], [.26, .1, .16], dawn), top: V.lerp([.006, .013, .05], [.03, .05, .2], dawn), aur: smooth((Math.abs(up[1]) - .55) / .35) * (1 - dawn), dawn };
    World.draw(eye);
    const rt = V.cross(up, S.f), bank = title ? 0 : S.turn * .42, pit = title ? 0 : clamp(S.vy * .025, -.3, .3), Z = V.norm(V.mad(S.f, up, pit)), X = V.norm(V.mad(rt, up, bank)), Y = V.norm(V.cross(Z, X)), hov = S.ground ? 0 : Math.sin(t * 2) * .12;
    Actors.team(M.basis(X, Y, Z, V.mad(P, up, hov)), t, title ? .06 : clamp(Math.abs(S.v) / 14 + (S.ground ? 0 : .35), .05, 1.1), this.s.bag > 0, title); R3.pt(Actors.nosePos, [1, .12, .06], 1.7, .9); env.lights.push({ p: Actors.nosePos, c: [2.4, .35, .2], r: 9 }); env.lights.push({ p: V.mad(P, up, 3), c: [.8, .6, .35], r: 11 });
    const near = World.houses.map(h => [V.dot(h.d, up), h]).sort((a, b) => b[0] - a[0]); near.slice(0, 3).forEach(([, h]) => env.lights.push({ p: V.mad(h.glowP, h.d, 1), c: h.done ? [.5, 1.3, .7] : [2, 1.2, .5], r: 13 }));
    World.lamps.map(l => [V.dot(l.d, up), l]).sort((a, b) => b[0] - a[0]).slice(0, 3).forEach(([, l]) => env.lights.push({ p: l.p, c: V.mul(l.c, 1.6), r: 10 }));
    for (const h of World.houses) { if (V.dot(h.d, up) < .3) continue; if (!h.done) R3.glow(World.beam, h.m, V.mul([1, 1, 1], .85 + Math.sin(t * 2 + h.id) * .15)); else R3.pt(M.pt(h.m, [2, 1.6 + Math.sin(t * 2) * .2, -.9]), [.25, 1, .5], 2.2, .8); }
    if (!title) for (const s of World.stars) if (s.off <= 0 && V.dot(s.d, up) > .7) { const c = V.mul(s.d, PLANET_R + s.h + Math.sin(t * 2 + s.h) * .4), x = V.rot(eastAt(s.d), s.d, t * 1.6); R3.draw(World.starMesh, M.basis(x, s.d, V.cross(x, s.d), c), false); R3.pt(c, [1, .7, .25], 3.4, .4); }
    for (const p of this.parts) { const k = clamp(p.l / p.m, 0, 1); R3.pt(p.p, p.c, p.s * (.5 + k * .5), k); }
    // falling snow that wraps around the camera
    this.drift = V.mad(this.drift, up, -dt * 3.2); this.drift[0] += Math.sin(t * .7) * dt * .8; const B = 60, w = v => ((v % B) + B) % B; for (const f of this.flakes) { const D = this.drift, k = f[3]; R3.flake(eye[0] - 30 + w(f[0] + D[0] * k - eye[0]), eye[1] - 30 + w(f[1] + D[1] * k - eye[1]), eye[2] - 30 + w(f[2] + D[2] * k - eye[2]), .17 * k); }
    R3.render(env);
  }
};
addEventListener('DOMContentLoaded', () => setTimeout(() => Game.init(), 30));
