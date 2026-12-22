/* webgpu.js - the WebGPU way of drawing the game. It makes the same picture as the WebGL 2 one in
   engine.js. A web page cannot open Vulkan by itself: the browser runs WebGPU on Vulkan (Android,
   Linux, ChromeOS), DirectX 12 (Windows) or Metal (Mac, iPhone). */
const WGSL_COMMON = `
struct Light { p:vec4f, c:vec4f };
struct Frame { vp:mat4x4f, sm:mat4x4f, eye:vec4f, sun:vec4f, sunC:vec4f, up:vec4f, sky:vec4f, gnd:vec4f, fog:vec4f, par:vec4f,
  sx:vec4f, sy:vec4f, sz:vec4f, hor:vec4f, top:vec4f, pts:vec4f, lights:array<Light,8> };
struct Obj { m:mat4x4f, tint:vec4f };
@group(0) @binding(0) var<uniform> F:Frame;
@group(0) @binding(1) var<storage,read> O:array<Obj>;`;
const WGSL_MAIN = WGSL_COMMON + `
@group(1) @binding(0) var shT:texture_depth_2d; @group(1) @binding(1) var shS:sampler_comparison;
struct VO { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec3f, @location(3) e:f32, @location(4) s:vec3f };
@vertex fn vs(@location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec3f, @location(3) e:f32, @builtin(instance_index) i:u32)->VO {
  let m=O[i].m; let w=m*vec4f(p,1.); var o:VO; o.p=w.xyz; o.n=(m*vec4f(n,0.)).xyz; o.c=c; o.e=e;
  let s=F.sm*vec4f(w.xyz+normalize(o.n)*.12,1.); o.s=vec3f(s.x*.5+.5,.5-s.y*.5,s.z); o.pos=F.vp*w; return o; }
@fragment fn fs(v:VO)->@location(0) vec4f {
  let N=normalize(v.n); var E=F.eye.xyz-v.p; let d=length(E); E=E/d; var sh=1.; let nl=dot(N,F.sun.xyz);
  if(F.par.z>.5 && nl>0. && all(v.s>vec3f(0.)) && all(v.s<vec3f(1.))){
    let t=.8/f32(textureDimensions(shT).x); let z=v.s.z-.0012;
    sh=.25*(textureSampleCompareLevel(shT,shS,v.s.xy+vec2f(-t,-t),z)+textureSampleCompareLevel(shT,shS,v.s.xy+vec2f(t,-t),z)+textureSampleCompareLevel(shT,shS,v.s.xy+vec2f(-t,t),z)+textureSampleCompareLevel(shT,shS,v.s.xy+vec2f(t,t),z)); }
  var l=mix(F.gnd.xyz,F.sky.xyz,dot(N,F.up.xyz)*.5+.5)+F.sunC.xyz*max(nl,0.)*sh;
  let cnt=i32(F.par.w);
  for(var i=0;i<cnt;i++){ let q=F.lights[i].p.xyz-v.p; let r2=dot(q,q); let w=F.lights[i].p.w; if(r2>w*w){continue;} let r=sqrt(r2); let a=1.-r/w; l+=F.lights[i].c.xyz*a*a*(max(dot(N,q/r),0.)*.8+.2); }
  var e=v.e; if(e>=10.){ e=(e-10.)*(.3+.7*smoothstep(-.3,.3,sin(F.par.x*2.6+v.c.r*5.+v.c.g*9.+v.c.b*3.))); }
  var c=v.c*l+v.c*e; let rim=1.-max(dot(N,E),0.); c+=F.sky.xyz*rim*rim*rim*.35*v.c;
  c=mix(c,F.fog.xyz,1.-exp(-d*d*F.fog.w)); c*=F.par.y; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  return vec4f(pow(clamp(c,vec3f(0.),vec3f(1.)),vec3f(.4545)),1.); }`;
const WGSL_DEPTH = WGSL_COMMON + `
@vertex fn vs(@location(0) p:vec3f, @builtin(instance_index) i:u32)->@builtin(position) vec4f { return F.sm*O[i].m*vec4f(p,1.); }`;
const WGSL_GLOW = WGSL_COMMON + `
struct VO { @builtin(position) pos:vec4f, @location(0) c:vec3f };
@vertex fn vs(@location(0) p:vec3f, @location(2) c:vec3f, @location(3) e:f32, @builtin(instance_index) i:u32)->VO { var o:VO; o.pos=F.vp*O[i].m*vec4f(p,1.); o.c=c*O[i].tint.xyz*e; return o; }
@fragment fn fs(v:VO)->@location(0) vec4f { return vec4f(v.c,1.); }`;
const WGSL_POINT = WGSL_COMMON + `
struct VO { @builtin(position) pos:vec4f, @location(0) c:vec3f, @location(1) q:vec2f };
@vertex fn vs(@location(0) p:vec3f, @location(1) c:vec4f, @builtin(vertex_index) k:u32)->VO {
  var K=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,-1.),vec2f(1.,1.),vec2f(-1.,1.)); var o:VO; var w=F.vp*vec4f(p,1.); o.c=c.rgb; o.q=K[k];
  if(w.w<.05){ o.pos=vec4f(0.,0.,2.,1.); return o; } let px=clamp(c.w*F.pts.x/w.w,1.,220.); w=vec4f(w.xy+K[k]*px/F.pts.yz*w.w,w.zw); o.pos=w; return o; }
@fragment fn fs(v:VO)->@location(0) vec4f { let r=length(v.q); let a=max(1.-r,0.); return vec4f(v.c*(a*a*.75+(1.-smoothstep(.2,.42,r))*.6),1.); }`;
const WGSL_SKY = WGSL_COMMON + `
struct VO { @builtin(position) pos:vec4f, @location(0) p:vec2f };
@vertex fn vs(@builtin(vertex_index) k:u32)->VO { var o:VO; o.p=vec2f(select(-1.,3.,k==1u),select(-1.,3.,k==2u)); o.pos=vec4f(o.p,.99995,1.); return o; }
fn h(q:vec3f)->f32 { return fract(sin(dot(q,vec3f(12.9898,78.233,37.719)))*43758.5453); }
@fragment fn fs(v:VO)->@location(0) vec4f {
  let d=normalize(F.sx.xyz*v.p.x+F.sy.xyz*v.p.y+F.sz.xyz); let up=F.up.xyz; let u=dot(d,up); let T=F.par.x; let aur=F.hor.w; let dawn=F.top.w;
  var c=mix(F.hor.xyz,F.top.xyz,smoothstep(-.4,.32,u)); let k=(u+.12)*3.4; c+=vec3f(.75,.3,.1)*dawn*exp(-k*k);
  let g=d*90.; let r=h(floor(g)); if(r>.985){ let q=fract(g)-.5; c+=(1.-smoothstep(0.,.3,length(q)))*(.5+.5*sin(T*2.+r*900.))*(1.-dawn)*vec3f(.9,.95,1.)*1.3; }
  let m=dot(d,F.sun.xyz); c+=smoothstep(.9965,.9975,m)*vec3f(1.,.96,.84)*.95+pow(max(m,0.),90.)*vec3f(.35,.42,.6)*.8;
  if(aur>0.){ let a=normalize(d-up*u); let w=sin(a.x*7.+T*.25+sin(a.z*9.-T*.2)*1.5)*.09+.2; let j=(u-w)*9.; let b=exp(-j*j)*(.55+.45*sin(a.z*40.+a.x*33.+T*1.3));
    c+=aur*b*mix(vec3f(.12,.95,.55),vec3f(.6,.25,.95),clamp((u-w)*5.+.5,0.,1.))*.75; }
  return vec4f(pow(clamp(c,vec3f(0.),vec3f(1.)),vec3f(.4545)),1.); }`;

// WebGL depth runs from -1 to 1, WebGPU depth from 0 to 1
const GPU_Z = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, .5, 0, 0, 0, .5, 1];

const GPUBackend = {
  name: 'webgpu', maxObj: 1024,
  async init(canvas) {
    if (!navigator.gpu) return false;
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }) || await navigator.gpu.requestAdapter(); if (!adapter) return false;
    const dev = this.dev = await adapter.requestDevice(), ctx = this.ctx = canvas.getContext('webgpu'); if (!ctx) return false;
    this.canvas = canvas; this.fmt = navigator.gpu.getPreferredCanvasFormat(); ctx.configure({ device: dev, format: this.fmt, alphaMode: 'opaque' });
    this.ms = (window.devicePixelRatio || 1) < 1.6 ? 4 : 1;
    const U = GPUBufferUsage, S = GPUShaderStage;
    this.fA = new Float32Array(152); this.fB = dev.createBuffer({ size: this.fA.byteLength, usage: U.UNIFORM | U.COPY_DST });
    this.oA = new Float32Array(this.maxObj * 20); this.oB = dev.createBuffer({ size: this.oA.byteLength, usage: U.STORAGE | U.COPY_DST });
    this.pB = dev.createBuffer({ size: R3.ptA.byteLength, usage: U.VERTEX | U.COPY_DST });
    const g0 = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: S.VERTEX | S.FRAGMENT, buffer: { type: 'uniform' } }, { binding: 1, visibility: S.VERTEX, buffer: { type: 'read-only-storage' } }] });
    this.g1 = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: S.FRAGMENT, texture: { sampleType: 'depth' } }, { binding: 1, visibility: S.FRAGMENT, sampler: { type: 'comparison' } }] });
    this.b0 = dev.createBindGroup({ layout: g0, entries: [{ binding: 0, resource: { buffer: this.fB } }, { binding: 1, resource: { buffer: this.oB } }] });
    this.smp = dev.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
    const l0 = dev.createPipelineLayout({ bindGroupLayouts: [g0] }), l1 = dev.createPipelineLayout({ bindGroupLayouts: [g0, this.g1] });
    const at = (shaderLocation, offset, n) => ({ shaderLocation, offset, format: n > 1 ? 'float32x' + n : 'float32' }), vb = [{ arrayStride: 40, attributes: [at(0, 0, 3), at(1, 12, 3), at(2, 24, 3), at(3, 36, 1)] }];
    const add = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } };
    const pipe = (code, layout, buffers, { cull = 'none', write = true, cmp = 'less', blend, shadow } = {}) => {
      const module = dev.createShaderModule({ code }), d = { layout, vertex: { module, entryPoint: 'vs', buffers }, primitive: { topology: 'triangle-list', cullMode: cull }, depthStencil: { format: 'depth24plus', depthWriteEnabled: write, depthCompare: cmp } };
      if (shadow) Object.assign(d.depthStencil, { depthBias: 3, depthBiasSlopeScale: 2 }); else { d.fragment = { module, entryPoint: 'fs', targets: [blend ? { format: this.fmt, blend } : { format: this.fmt }] }; d.multisample = { count: this.ms }; }
      return dev.createRenderPipelineAsync(d);
    };
    [this.main, this.depth, this.glow, this.point, this.sky] = await Promise.all([
      pipe(WGSL_MAIN, l1, vb, { cull: 'back' }), pipe(WGSL_DEPTH, l0, vb, { cull: 'back', shadow: true }), pipe(WGSL_GLOW, l0, vb, { write: false, blend: add }),
      pipe(WGSL_POINT, l0, [{ arrayStride: 28, stepMode: 'instance', attributes: [at(0, 0, 3), at(1, 12, 4)] }], { write: false, blend: add }), pipe(WGSL_SKY, l0, [], { write: false, cmp: 'less-equal' })]);
    // if the graphics card drops out, go back to WebGL 2 and keep playing
    dev.lost.then(i => { if (i.reason === 'destroyed') return; delete R3.ready.webgpu; canvas.remove(); if (R3.be === this) { R3.be = null; R3.use('webgl').then(() => Game.refreshOptions()); } });
    return true;
  },
  info() {
    const u = navigator.userAgent; return /Android|Linux|CrOS/.test(u) ? 'usually runs on Vulkan on this kind of device.' : /Windows/.test(u) ? 'usually runs on DirectX 12 on Windows. It uses Vulkan on Android and Linux.' : 'usually runs on Metal on Apple devices. It uses Vulkan on Android and Linux.';
  },
  shadowSize(n) {
    if (this.shT && this.shN === n) return; if (this.shT) this.shT.destroy(); this.shN = n;
    this.shT = this.dev.createTexture({ size: [n, n], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }); this.shV = this.shT.createView();
    this.b1 = this.dev.createBindGroup({ layout: this.g1, entries: [{ binding: 0, resource: this.shV }, { binding: 1, resource: this.smp }] });
  },
  warm() { for (const m of Mesh.all) if (!m.gpu) this.upload(m); },
  upload(m) { m.gpu = this.dev.createBuffer({ size: m.data.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }); this.dev.queue.writeBuffer(m.gpu, 0, m.data); m.gseen = m.dirty; },
  targets() {
    const w = this.canvas.width, h = this.canvas.height; if (this.tw === w && this.th === h) return; this.tw = w; this.th = h; [this.cT, this.dT].forEach(t => t && t.destroy());
    const mk = format => this.dev.createTexture({ size: [w, h], sampleCount: this.ms, format, usage: GPUTextureUsage.RENDER_ATTACHMENT }); this.cT = this.ms > 1 ? mk(this.fmt) : null; this.dT = mk('depth24plus'); this.cV = this.cT && this.cT.createView(); this.dV = this.dT.createView();
  },
  bind(p, m) {
    if (!m.gpu) this.upload(m);
    else if (m.gseen !== m.dirty) { m.gseen = m.dirty; this.dev.queue.writeBuffer(m.gpu, 0, m.data, 0, m.n * 10); }
    p.setVertexBuffer(0, m.gpu);
  },
  frame(e, f) {
    const q = this.dev.queue, A = this.fA, O = this.oA; this.targets();
    A.set(M.mul(GPU_Z, f.VP), 0); A.set(M.mul(GPU_Z, f.SM), 16);
    [[e.eye, 0], [e.sun, 0], [e.sunC, 0], [e.up, 0], [e.sky, 0], [e.gnd, 0], [e.fog, e.fogK], [[e.t, e.exp, R3.shadows ? 1 : 0], f.lights.length], [f.sx, 0], [f.sy, 0], [f.sz, 0], [e.hor, f.aur], [e.top, e.dawn], [[f.ptH, this.canvas.width, this.canvas.height], 0]].forEach(([v, w], i) => { A.set(v, 32 + i * 4); A[35 + i * 4] = w; });
    f.lights.forEach((l, i) => { A.set(l.p, 88 + i * 8); A[91 + i * 8] = l.r; A.set(l.c, 92 + i * 8); });
    q.writeBuffer(this.fB, 0, A);
    // one big table with the position of every object
    let n = 0; const id = new Map(), row = (d, t) => { if (n >= this.maxObj) return; O.set(d[1], n * 20); if (t) O.set(t, n * 20 + 16); id.set(d, n++); };
    for (const d of f.see) row(d); if (f.cast) for (const d of f.cast) if (!id.has(d)) row(d); for (const d of R3.glows) row(d, d[2]);
    if (n) q.writeBuffer(this.oB, 0, O, 0, n * 20); if (R3.nPt) q.writeBuffer(this.pB, 0, R3.ptA, 0, R3.nPt * 7);
    const enc = this.dev.createCommandEncoder(), all = (p, L) => { for (const d of L) { const i = id.get(d); if (i === undefined) continue; this.bind(p, d[0]); p.draw(d[0].n, 1, 0, i); } };
    if (f.cast) { const p = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: this.shV, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } }); p.setPipeline(this.depth); p.setBindGroup(0, this.b0); all(p, f.cast); p.end(); }
    const out = this.ctx.getCurrentTexture().createView(), col = { clearValue: [0, 0, 0, 1], loadOp: 'clear', storeOp: this.cV ? 'discard' : 'store', view: this.cV || out }; if (this.cV) col.resolveTarget = out;
    const p = enc.beginRenderPass({ colorAttachments: [col], depthStencilAttachment: { view: this.dV, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } });
    p.setBindGroup(0, this.b0); p.setPipeline(this.main); p.setBindGroup(1, this.b1); all(p, f.see);
    p.setPipeline(this.sky); p.draw(3);
    if (R3.glows.length) { p.setPipeline(this.glow); all(p, R3.glows); }
    if (R3.nPt) { p.setPipeline(this.point); p.setVertexBuffer(0, this.pB); p.draw(6, R3.nPt); }
    p.end(); q.submit([enc.finish()]);
  }
};
