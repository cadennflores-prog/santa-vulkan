/* engine.js - a small WebGL2 3D engine: math, mesh building, lighting, shadows, sky, glow. */

/* ---------- vectors ---------- */
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  // the part of v that lies flat against a surface with normal n
  flat: (v, n) => V.norm(V.mad(v, n, -V.dot(v, n))),
  rot: (v, k, a) => {
    const c = Math.cos(a), s = Math.sin(a), d = V.dot(k, v) * (1 - c), x = V.cross(k, v);
    return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d];
  }
};
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

/* ---------- 4x4 matrices (column major) ---------- */
const M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  // x, y, z axes plus a position
  basis: (x, y, z, p) => [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1],
  // move, turn (yaw, then pitch, then roll), scale
  trs(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) {
    let m = [Math.cos(ry), 0, -Math.sin(ry), 0, 0, 1, 0, 0, Math.sin(ry), 0, Math.cos(ry), 0, x, y, z, 1];
    if (rx) m = M.mul(m, [1, 0, 0, 0, 0, Math.cos(rx), Math.sin(rx), 0, 0, -Math.sin(rx), Math.cos(rx), 0, 0, 0, 0, 1]);
    if (rz) m = M.mul(m, [Math.cos(rz), Math.sin(rz), 0, 0, -Math.sin(rz), Math.cos(rz), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    if (s !== 1) for (let i = 0; i < 12; i++) m[i] *= s;
    return m;
  },
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
  },
  ortho: (s, n, f) => [1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1],
  look(e, c, up) {
    const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1];
  },
  pt: (m, p) => [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]
};

/* ---------- colours: 0xrrggbb to linear light ---------- */
const colCache = new Map();
function rgb(h) {
  if (Array.isArray(h)) return h;
  let c = colCache.get(h);
  if (!c) colCache.set(h, c = [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => Math.pow(v / 255, 2.2)));
  return c;
}

/* ---------- Geo: build a mesh out of simple shapes ----------
   glow: 0 = normal, up to 9 = shines by itself, 10+ = blinks like a fairy light */
class Geo {
  constructor() { this.v = []; this.m = M.id(); this.st = []; }
  push(m) { this.st.push(this.m); this.m = M.mul(this.m, m); return this; }
  pop() { this.m = this.st.pop(); return this; }
  at(x, y, z, ry, s, fn, rx, rz) { this.push(M.trs(x, y, z, ry, s, rx, rz)); fn(this); return this.pop(); }
  tri(a, b, c, mid, col, e = 0, na, nb, nc) {
    const k = rgb(col), m = this.m;
    let n = V.cross(V.sub(b, a), V.sub(c, a)); if (V.dot(n, n) < 1e-14) return; n = V.norm(n);
    // make every triangle face outwards, so the graphics card can skip the ones facing away
    if (V.dot(n, V.sub(V.mul(V.add(V.add(a, b), c), 1 / 3), mid)) < 0) { n = V.mul(n, -1);[b, c] = [c, b];[nb, nc] = [nc, nb]; }
    [[a, na], [b, nb], [c, nc]].forEach(([p, q]) => {
      q = q || n;
      const w = M.pt(m, p);
      const t = V.norm([m[0] * q[0] + m[4] * q[1] + m[8] * q[2], m[1] * q[0] + m[5] * q[1] + m[9] * q[2], m[2] * q[0] + m[6] * q[1] + m[10] * q[2]]);
      this.v.push(w[0], w[1], w[2], t[0], t[1], t[2], k[0], k[1], k[2], e);
    });
  }
  quad(a, b, c, d, mid, col, e) { this.tri(a, b, c, mid, col, e); this.tri(a, c, d, mid, col, e); }
  // box: x,z centre, y is the bottom
  box(x, y, z, w, h, d, col, e) {
    w /= 2; d /= 2;
    const p = [[-w, 0, -d], [w, 0, -d], [w, 0, d], [-w, 0, d], [-w, h, -d], [w, h, -d], [w, h, d], [-w, h, d]].map(q => V.add(q, [x, y, z]));
    const mid = [x, y + h / 2, z];
    [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]].forEach(f => this.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], mid, col, e));
    return this;
  }
  // cylinder or cone: bottom radius r0, top radius r1
  cyl(x, y, z, r0, r1, h, n, col, e, turn = 0) {
    const mid = [x, y + h / 2, z], c0 = [x, y, z], c1 = [x, y + h, z];
    for (let i = 0; i < n; i++) {
      const a = turn + i / n * 6.28319, b = turn + (i + 1) / n * 6.28319;
      const p = (t, r, yy) => [x + Math.cos(t) * r, yy, z + Math.sin(t) * r];
      const A = p(a, r0, y), B = p(b, r0, y), C = p(b, r1, y + h), D = p(a, r1, y + h);
      if (r0 > 0) this.tri(c0, A, B, mid, col, e);
      if (r1 > 0) this.tri(c1, C, D, mid, col, e);
      if (r1 > 0 && r0 > 0) this.quad(A, B, C, D, mid, col, e);
      else if (r1 > 0) this.tri(A, C, D, mid, col, e); else this.tri(A, B, C, mid, col, e);
    }
    return this;
  }
  // smooth ball, stretched by sx,sy,sz. from/to cut it into domes (0 = top, 1 = bottom)
  ball(x, y, z, r, col, e, sx = 1, sy = 1, sz = 1, n = 10, from = 0, to = 1) {
    const mid = [x, y, z], k = n < 6 ? 3 : Math.max(4, n * .6 | 0);
    const P = (i, j) => {
      const t = (from + (to - from) * i / k) * Math.PI, a = j / n * 6.28319;
      const q = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
      return [[x + q[0] * r * sx, y + q[1] * r * sy, z + q[2] * r * sz], V.norm([q[0] / sx, q[1] / sy, q[2] / sz])];
    };
    for (let i = 0; i < k; i++) for (let j = 0; j < n; j++) {
      const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j);
      this.tri(a[0], b[0], c[0], mid, col, e, a[1], b[1], c[1]);
      this.tri(a[0], c[0], d[0], mid, col, e, a[1], c[1], d[1]);
    }
    return this;
  }
  // gable roof, ridge runs along x
  roof(x, y, z, w, h, d, col, e) {
    w /= 2; d /= 2;
    const p = [[-w, 0, -d], [w, 0, -d], [w, 0, d], [-w, 0, d], [-w, h, 0], [w, h, 0]].map(q => V.add(q, [x, y, z])), mid = [x, y + h * .3, z];
    this.quad(p[0], p[1], p[2], p[3], mid, col, e); this.quad(p[0], p[1], p[5], p[4], mid, col, e);
    this.quad(p[3], p[2], p[5], p[4], mid, col, e); this.tri(p[0], p[3], p[4], mid, col, e); this.tri(p[1], p[2], p[5], mid, col, e);
    return this;
  }
  // a thin bar between two points
  bar(a, b, t, col, e) {
    const d = V.sub(b, a), l = V.len(d), z = V.norm(d), x = V.norm(V.cross(Math.abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0], z)), y = V.cross(z, x);
    this.push(M.basis(x, y, z, a)); this.box(0, -t / 2, l / 2, t, t, l, col, e); return this.pop();
  }
  mesh() { return new Mesh(new Float32Array(this.v)); }
  split(size) { return splitMesh(this.v, size); }
}
// cut a big model into blocks, so blocks that are out of sight are never drawn
function splitMesh(v, size) {
  const cells = new Map(), out = [];
  for (let i = 0; i < v.length; i += 30) { const k = [0, 1, 2].map(a => Math.floor((v[i + a] + v[i + 10 + a] + v[i + 20 + a]) / 3 / size)).join(); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(i); }
  for (const c of cells.values()) { const d = new Float32Array(c.length * 30); c.forEach((s, j) => { for (let q = 0; q < 30; q++) d[j * 30 + q] = v[s + q]; }); out.push(new Mesh(d)); }
  return out;
}

/* ---------- shaders ---------- */
const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aE;
uniform mat4 uVP,uM,uSM; out vec3 vP,vN,vC; out float vE; out vec3 vS;
void main(){ vec4 w=uM*vec4(aP,1.); vP=w.xyz; vN=mat3(uM)*aN; vC=aC; vE=aE; vec4 s=uSM*vec4(w.xyz+normalize(vN)*.12,1.); vS=s.xyz*.5+.5; gl_Position=uVP*w; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP,vN,vC; in float vE; in vec3 vS; out vec4 o;
uniform vec3 uEye,uSun,uSunC,uUp,uSky,uGnd,uFog; uniform float uFogK,uT,uExp; uniform bool uShOn; uniform sampler2DShadow uSh;
uniform int uNL; uniform vec4 uLP[8]; uniform vec3 uLC[8];
void main(){
  vec3 N=normalize(vN), E=uEye-vP; float d=length(E); E/=d;
  float sh=1., nl=dot(N,uSun);
  if(uShOn && nl>0. && all(greaterThan(vS,vec3(0.))) && all(lessThan(vS,vec3(1.)))){
    float t=1./float(textureSize(uSh,0).x), z=vS.z-.0012; sh=0.;
    for(int i=0;i<4;i++) sh+=texture(uSh,vec3(vS.xy+vec2(float(i&1)*1.6-.8,float(i>>1)*1.6-.8)*t,z));
    sh*=.25; }
  vec3 l=mix(uGnd,uSky,dot(N,uUp)*.5+.5)+uSunC*max(nl,0.)*sh;
  for(int i=0;i<uNL;i++){ vec3 q=uLP[i].xyz-vP; float r2=dot(q,q), w=uLP[i].w; if(r2>w*w) continue; float r=sqrt(r2), a=1.-r/w; l+=uLC[i]*a*a*(max(dot(N,q/r),0.)*.8+.2); }
  float e=vE; if(e>=10.) e=(e-10.)*(.3+.7*smoothstep(-.3,.3,sin(uT*2.6+vC.r*5.+vC.g*9.+vC.b*3.)));
  vec3 c=vC*l+vC*e; float rim=1.-max(dot(N,E),0.); c+=uSky*rim*rim*rim*.35*vC;
  c=mix(c,uFog,1.-exp(-d*d*uFogK));
  c*=uExp; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);
}`;
const VS_D = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uVP,uM; void main(){ gl_Position=uVP*uM*vec4(aP,1.); }`;
const FS_D = `#version 300 es
precision mediump float; void main(){}`;
const VS_G = `#version 300 es
layout(location=0) in vec3 aP; layout(location=2) in vec3 aC; layout(location=3) in float aE; uniform mat4 uVP,uM; out vec4 c;
void main(){ c=vec4(aC,aE); gl_Position=uVP*uM*vec4(aP,1.); }`;
const FS_G = `#version 300 es
precision mediump float; in vec4 c; uniform vec3 uTint; out vec4 o; void main(){ o=vec4(c.rgb*uTint*c.a,1.); }`;
const VS_P = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform float uH; out vec3 c;
void main(){ gl_Position=uVP*vec4(aP,1.); gl_PointSize=clamp(aC.w*uH/gl_Position.w,1.,220.); c=aC.rgb; }`;
const FS_P = `#version 300 es
precision mediump float; in vec3 c; out vec4 o; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=max(1.-r,0.); o=vec4(c*(a*a*.75+smoothstep(.42,.2,r)*.6),1.); }`;
const VS_S = `#version 300 es
out vec2 p; void main(){ p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,.9999,1.); }`;
const FS_S = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform vec3 uX,uY,uZ,uUp,uSun,uHor,uTop; uniform float uT,uAur,uDawn;
float h(vec3 q){ return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453); }
void main(){
  vec3 d=normalize(uX*p.x+uY*p.y+uZ); float u=dot(d,uUp);
  vec3 c=mix(uHor,uTop,smoothstep(-.4,.32,u));
  c+=vec3(.75,.3,.1)*uDawn*exp(-pow((u+.12)*3.4,2.));
  vec3 g=d*90., f=floor(g); float r=h(f);
  if(r>.985){ vec3 q=fract(g)-.5; c+=smoothstep(.3,.0,length(q))*(.5+.5*sin(uT*2.+r*900.))*(1.-uDawn)*vec3(.9,.95,1.)*1.3; }
  float m=dot(d,uSun); c+=smoothstep(.9965,.9975,m)*vec3(1.,.96,.84)*.95+pow(max(m,0.),90.)*vec3(.35,.42,.6)*.8;
  if(uAur>0.){ vec3 a=normalize(d-uUp*u); float w=sin(a.x*7.+uT*.25+sin(a.z*9.-uT*.2)*1.5)*.09+.2;
    float b=exp(-pow((u-w)*9.,2.))*(.55+.45*sin(a.z*40.+a.x*33.+uT*1.3));
    c+=uAur*b*mix(vec3(.12,.95,.55),vec3(.6,.25,.95),clamp((u-w)*5.+.5,0.,1.))*.75; }
  o=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);
}`;

/* ---------- renderer ----------
   R3 is what the game talks to. It works out what is in view, then hands the frame to a
   "backend" that does the drawing: GLBackend (WebGL 2, below) or GPUBackend (webgpu.js). */
let gl;
class Mesh {
  constructor(data) {
    Mesh.all.add(this); this.data = data; this.n = data.length / 10; this.late = false; this.dirty = 0;
    // a ball that fits around the whole mesh, used to tell if it is in view
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < data.length; i += 10) for (let k = 0; k < 3; k++) { const q = data[i + k]; if (q < lo[k]) lo[k] = q; if (q > hi[k]) hi[k] = q; }
    this.c = V.mul(V.add(lo, hi), .5); this.r = V.len(V.sub(hi, lo)) / 2;
  }
  // call after changing the numbers in data
  changed(points) { this.n = points; this.dirty++; }
  free() { Mesh.all.delete(this); if (this.vao && this.ep === GLBackend.epoch) { gl.deleteBuffer(this.vb); gl.deleteVertexArray(this.vao); this.vao = null; } if (this.gpu) { this.gpu.destroy(); this.gpu = null; } }
}
Mesh.all = new Set();

const GLBackend = {
  name: 'webgl', aa: true, epoch: 0,
  init(canvas) {
    gl = canvas.getContext('webgl2', { antialias: this.aa && (window.devicePixelRatio || 1) < 1.6, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    this.canvas = canvas; this.epoch++;
    const prog = (v, f) => {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => {
        const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    this.pMain = prog(VS, FS); this.pDepth = prog(VS_D, FS_D); this.pGlow = prog(VS_G, FS_G); this.pPts = prog(VS_P, FS_P); this.pSky = prog(VS_S, FS_S);
    this.shTex = gl.createTexture(); this.shadowSize(R3.shSize);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(a => gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]));
    this.shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shTex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.ptVao = gl.createVertexArray(); this.ptVb = gl.createBuffer();
    gl.bindVertexArray(this.ptVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.ptVb); gl.bufferData(gl.ARRAY_BUFFER, R3.ptA, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    this.emptyVao = gl.createVertexArray(); gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
    return true;
  },
  // which system the browser is really using underneath
  info() {
    const x = gl.getExtension('WEBGL_debug_renderer_info'), r = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '', m = /Vulkan|Metal|Direct3D ?\d+|D3D\d+|OpenGL ES|OpenGL/i.exec(r);
    this.slow = /SwiftShader|llvmpipe|Basic Render/i.test(r); // no graphics card in use
    return m ? m[0].replace(/^(?:D3D|Direct3D ?)(\d+)/i, 'DirectX $1') : '';
  },
  shadowSize(n) { gl.bindTexture(gl.TEXTURE_2D, this.shTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, n, n, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); },
  bind(m) {
    if (!m.vao || m.ep !== this.epoch) {
      m.ep = this.epoch; m.vao = gl.createVertexArray(); m.vb = gl.createBuffer(); m.seen = m.dirty; gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, m.data, m.dirty ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([i, s, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 40, o); });
      return;
    }
    gl.bindVertexArray(m.vao); if (m.seen !== m.dirty) { m.seen = m.dirty; gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.data, 0, m.n * 10); }
  },
  // send every model to the graphics card now, so it never has to happen during play
  warm() { for (const m of Mesh.all) this.bind(m); gl.bindVertexArray(null); },
  // f: everything R3.render worked out for this frame
  frame(e, f) {
    const { VP, SM, see, cast } = f;
    gl.enable(gl.CULL_FACE);
    if (cast) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFb); gl.viewport(0, 0, R3.shSize, R3.shSize); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.pDepth.p); gl.uniformMatrix4fv(this.pDepth.u.uVP, false, SM);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3);
      for (const d of cast) { gl.uniformMatrix4fv(this.pDepth.u.uM, false, d[1]); this.bind(d[0]); gl.drawArrays(gl.TRIANGLES, 0, d[0].n); }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    let { p, u } = this.pMain; gl.useProgram(p);
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSM, false, SM);
    gl.uniform3fv(u.uEye, e.eye); gl.uniform3fv(u.uSun, e.sun); gl.uniform3fv(u.uSunC, e.sunC); gl.uniform3fv(u.uUp, e.up); gl.uniform3fv(u.uSky, e.sky); gl.uniform3fv(u.uGnd, e.gnd);
    gl.uniform3fv(u.uFog, e.fog); gl.uniform1f(u.uFogK, e.fogK); gl.uniform1f(u.uT, e.t); gl.uniform1f(u.uExp, e.exp); gl.uniform1i(u.uShOn, R3.shadows ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shTex); gl.uniform1i(u.uSh, 0);
    const L = f.lights, lp = new Float32Array(32), lc = new Float32Array(24); L.forEach((l, i) => { lp.set([...l.p, l.r], i * 4); lc.set(l.c, i * 3); });
    gl.uniform1i(u.uNL, L.length); gl.uniform4fv(u.uLP, lp); gl.uniform3fv(u.uLC, lc);
    for (const d of see) { gl.uniformMatrix4fv(u.uM, false, d[1]); this.bind(d[0]); gl.drawArrays(gl.TRIANGLES, 0, d[0].n); }
    gl.disable(gl.CULL_FACE);
    // sky
    ({ p, u } = this.pSky); gl.useProgram(p); gl.depthFunc(gl.LEQUAL);
    gl.uniform3fv(u.uX, f.sx); gl.uniform3fv(u.uY, f.sy); gl.uniform3fv(u.uZ, f.sz); gl.uniform3fv(u.uUp, e.up); gl.uniform3fv(u.uSun, e.sun);
    gl.uniform3fv(u.uHor, e.hor); gl.uniform3fv(u.uTop, e.top); gl.uniform1f(u.uT, e.t); gl.uniform1f(u.uAur, f.aur); gl.uniform1f(u.uDawn, e.dawn);
    gl.bindVertexArray(this.emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
    // see-through glow on top
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    ({ p, u } = this.pGlow); gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, VP);
    for (const [m, t, c] of R3.glows) { gl.uniformMatrix4fv(u.uM, false, t); gl.uniform3fv(u.uTint, c); this.bind(m); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    ({ p, u } = this.pPts); gl.useProgram(p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uH, f.ptH);
    gl.bindVertexArray(this.ptVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.ptVb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, R3.ptA, 0, R3.nPt * 7); gl.drawArrays(gl.POINTS, 0, R3.nPt);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
};

const R3 = {
  scale: 1, maxDpr: 1.25, maxLights: 8, shadows: true, shSize: 1024, frame: 0, SM: null, list: [], glows: [], ident: M.id(),
  ptN: 6000, ptA: new Float32Array(6000 * 7), nPt: 0, be: null, ready: {},
  // box is the element that holds the picture. Each backend gets a canvas of its own inside it
  async use(name) {
    const B = name === 'webgpu' ? GPUBackend : GLBackend;
    if (!this.ready[name]) {
      const c = document.createElement('canvas'); c.hidden = true; this.box.append(c); let ok = false;
      try { ok = await B.init(c); } catch (e) { console.warn('Could not start ' + name, e); }
      if (!ok) { c.remove(); return false; } this.ready[name] = c;
    }
    for (const k in this.ready) this.ready[k].hidden = k !== name;
    this.canvas = this.ready[name]; this.be = B; this.SM = null; B.shadowSize(this.shSize); B.warm(); return true;
  },
  // edge smoothing can only be picked when a WebGL canvas is made, so changing it makes a new one
  async smoothEdges(on) {
    if (GLBackend.aa === on) return; GLBackend.aa = on; const old = this.ready.webgl, og = gl; if (!old) return; delete this.ready.webgl;
    if (this.be === GLBackend) await this.use('webgl'); old.remove(); const x = og.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
  },
  shadowSize(n) { this.shSize = n; this.SM = null; if (this.be) this.be.shadowSize(n); },
  resize() {
    // measured only when the window changes, because asking every frame makes the browser redo the page layout
    if (!this.cw) { const m = () => { this.cw = this.box.clientWidth || innerWidth; this.ch = this.box.clientHeight || innerHeight; }; m(); addEventListener('resize', m); if (window.ResizeObserver) new ResizeObserver(m).observe(this.box); }
    const c = this.canvas, d = Math.min(window.devicePixelRatio || 1, this.maxDpr) * this.scale, w = Math.max(1, this.cw * d | 0), h = Math.max(1, this.ch * d | 0);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.asp = w / h;
  },
  draw(mesh, m, cast = true) { if (mesh.n) this.list.push([mesh, m || this.ident, cast, 0, null, 0]); },
  // work out where everything is, drop what the camera cannot see, and put near things first
  sort(VP, eye) {
    const pl = [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, 2]].map(([s, r]) => { const p = [0, 1, 2, 3].map(i => VP[i * 4 + 3] + s * VP[i * 4 + r]), l = Math.hypot(p[0], p[1], p[2]); return p.map(q => q / l); }), see = [];
    for (const d of this.list) {
      const m = d[1], c = d[4] = m === this.ident ? d[0].c : M.pt(m, d[0].c), r = d[5] = d[0].r * (m === this.ident ? 1 : Math.hypot(m[0], m[1], m[2])); let ok = true;
      for (let i = 0; i < 5 && ok; i++) { const p = pl[i]; ok = p[0] * c[0] + p[1] * c[1] + p[2] * c[2] + p[3] > -r; }
      if (ok) { d[3] = Math.hypot(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]) - r + (d[0].late ? 1e4 : 0); see.push(d); }
    }
    return see.sort((a, b) => a[3] - b[3]);
  },
  glow(mesh, m, tint) { this.glows.push([mesh, m || this.ident, tint]); },
  // one snowflake, written straight into the list so it leaves no garbage behind
  flake(x, y, z, s) { if (this.nPt >= this.ptN) return; const a = this.ptA, i = this.nPt++ * 7; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = .45; a[i + 4] = .51; a[i + 5] = .6; a[i + 6] = s; },
  // one soft round light dot
  pt(p, c, s, k = 1) {
    if (this.nPt >= this.ptN) return;
    const a = this.ptA, i = this.nPt++ * 7; a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2]; a[i + 3] = c[0] * k; a[i + 4] = c[1] * k; a[i + 5] = c[2] * k; a[i + 6] = s;
  },
  // env: eye, look, up, fov, sun, sunC, sky, gnd, fog, fogK, exp, lights, shC, shR, hor, top, aur, dawn, t
  render(e) {
    if (!this.be) { this.list.length = this.glows.length = this.nPt = 0; return; }
    this.resize();
    const VP = M.mul(M.persp(e.fov, this.asp, .3, 700), M.look(e.eye, e.look, e.up)), see = this.sort(VP, e.eye); this.frame++; this.drawn = see.length;
    // shadows are redrawn every second frame, which nobody can see but saves a lot of work
    let cast = null;
    if (this.shadows && (!this.SM || this.frame % 2 || this.lastR !== e.shR)) {
      const side = Math.abs(V.dot(e.sun, e.up)) > .98 ? [1, 0, 0] : e.up, SM = this.SM = M.mul(M.ortho(e.shR, 1, e.shR * 4), M.look(V.mad(e.shC, e.sun, e.shR * 2), e.shC, side)); this.lastR = e.shR;
      cast = this.list.filter(d => { if (!d[2]) return false; const s = M.pt(SM, d[4]), w = 1 + d[5] / e.shR; return Math.abs(s[0]) < w && Math.abs(s[1]) < w; });
    }
    const th = Math.tan(e.fov / 2), sz = V.norm(V.sub(e.look, e.eye)), x = V.norm(V.cross(sz, e.up)), y = V.cross(x, sz);
    this.be.frame(e, { VP, SM: this.SM || this.ident, see, cast, lights: e.lights.slice(0, this.maxLights), sx: V.mul(x, th * this.asp), sy: V.mul(y, th), sz, aur: this.maxLights > 4 ? e.aur : 0, ptH: this.canvas.height / th * .5 });
    this.list.length = 0; this.glows.length = 0; this.nPt = 0;
  }
};

/* ---------- repeatable random numbers and noise ---------- */
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise(p, f) {
  const x = p[0] * f + 50, y = p[1] * f + 50, z = p[2] * f + 50, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = smooth(x - i), b = smooth(y - j), c = smooth(z - k), L = (s, e, t) => s + (e - s) * t;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), a), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c) * 2 - 1;
}
