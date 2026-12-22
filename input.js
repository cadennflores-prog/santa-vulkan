/* input.js - keyboard plus touch joystick and buttons. */
const Input = {
  k: {}, joy: [0, 0], hit: {},
  init() {
    const map = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD', ShiftRight: 'ShiftLeft', Enter: 'KeyE' };
    addEventListener('keydown', e => {
      const c = map[e.code] || e.code; if (/^(Arrow|Space)/.test(e.code) && !/BUTTON|INPUT/.test(e.target.tagName)) e.preventDefault();
      if (e.code === 'Enter' && e.target.tagName === 'BUTTON') return;
      if (!e.repeat) this.hit[c] = true; this.k[c] = true;
    });
    addEventListener('keyup', e => { this.k[map[e.code] || e.code] = false; });
    addEventListener('blur', () => { this.k = {}; this.joy = [0, 0]; });
    const touch = () => document.body.classList.add('touch'); if (matchMedia('(pointer:coarse)').matches) touch(); addEventListener('touchstart', touch, { once: true, passive: true });
    const pad = document.getElementById('joy'), nub = document.getElementById('nub'); let id = null;
    const mv = e => { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; this.joy = [x, -y]; nub.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; };
    pad.addEventListener('pointerdown', e => { id = e.pointerId; pad.setPointerCapture(id); mv(e); }); pad.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
    const up = e => { if (e.pointerId === id) { id = null; this.joy = [0, 0]; nub.style.transform = ''; } }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    document.querySelectorAll('[data-key]').forEach(b => {
      const c = b.dataset.key; b.addEventListener('pointerdown', e => { e.preventDefault(); this.k[c] = true; this.hit[c] = true; });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, () => { this.k[c] = false; }));
    });
    addEventListener('contextmenu', e => { if (e.target.closest('#touch,#view,canvas')) e.preventDefault(); });
  },
  // x: right is +1, y: forward is +1
  axis() { const k = this.k, d = v => Math.abs(v) < .14 ? 0 : v; return [clamp((k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + d(this.joy[0]), -1, 1), clamp((k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) + d(this.joy[1]), -1, 1)]; },
  pressed(c) { const h = this.hit[c]; this.hit[c] = false; return h; }
};
