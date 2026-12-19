// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-10
// A small WebGL renderer for the glossy chibi look: primitives (sphere, cylinder, cone, torus,
// box, fan) lit with a key light, hemisphere ambient, sharp specular and a sky reflection.
'use strict';

const M4 = {
  id() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  mul(a, b) { // a*b, column-major
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  },
  T(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
  S(x, y, z) { return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; },
  RY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  RX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  RZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  ortho(l, r, b, t, n, f) {
    return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0,
      -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1];
  },
  lookAt(e, c, up) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
  },
  xf(m, p) { // transform point, returns [x,y,z,w]
    return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];
  },
  chain(...ms) { return ms.reduce((a, b) => M4.mul(a, b)); },
};

/** Inverse-transpose of the upper 3x3 (normal matrix). */
function normalMat(m) {
  const a = m[0], b = m[1], c = m[2], d = m[4], e = m[5], f = m[6], g = m[8], h = m[9], i = m[10];
  // M[row][col]: a=M00 b=M10 c=M20 d=M01 e=M11 f=M21 g=M02 h=M12 i=M22; cofactors C[r][c]
  const c00 = e * i - h * f, c01 = -(b * i - h * c), c02 = b * f - e * c;
  const c10 = -(d * i - g * f), c11 = a * i - g * c, c12 = -(a * f - d * c);
  const c20 = d * h - g * e, c21 = -(a * h - g * b), c22 = a * e - d * b;
  const det = (a * c00 + d * c01 + g * c02) || 1e-9;
  return [c00 / det, c10 / det, c20 / det, c01 / det, c11 / det, c21 / det, c02 / det, c12 / det, c22 / det];
}

function hexRGB(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol;
uniform mat4 uModel, uVP; uniform mat3 uNM; uniform float uOutline;
varying vec3 vN; varying vec3 vC; varying vec3 vW;
void main(){ vec3 wn = normalize(uNM*aNor); vec4 w = uModel*vec4(aPos,1.0); w.xyz += wn*uOutline;
  vW = w.xyz; vN = wn; vC = aCol; gl_Position = uVP*w; }`;
// Cel shading: flat painted bands (light, mid, shadow) with a cool shadow tint and a hard
// highlight; uInk draws the flat dark outline pass.
const FS = `
precision mediump float;
varying vec3 vN; varying vec3 vC; varying vec3 vW;
uniform vec3 uColor; uniform vec3 uView; uniform vec3 uLight; uniform float uGloss; uniform float uAlpha; uniform float uFlash; uniform float uEmit; uniform float uInk;
void main(){
  if (uInk > 0.5) { gl_FragColor = vec4(uColor, uAlpha); return; }
  vec3 n = normalize(vN); vec3 V = normalize(uView);
  vec3 L = normalize(uLight);
  vec3 base = uColor*vC;
  float d = dot(n, L);
  float band = d > 0.6 ? 1.0 : (d > 0.3 ? 0.9 : (d > 0.0 ? 0.78 : 0.64));
  vec3 tint = d > 0.45 ? vec3(1.0, 0.98, 0.94) : (d > 0.0 ? vec3(0.93, 0.92, 1.0) : vec3(0.8, 0.8, 1.0));
  vec3 col = base*band*tint;
  vec3 H = normalize(L+V);
  col += vec3(1.0)*step(0.992, dot(n,H))*0.16*uGloss;
  col = mix(col, vec3(1.0), uFlash) + base*uEmit*0.6;
  gl_FragColor = vec4(col, uAlpha);
}`;
const INK = [0.16, 0.11, 0.12]; // outline colour: warm dark brown-black

// Painted sprites: camera-facing cards with an alpha cut-out (no sorting needed).
const SVS = `
attribute vec2 aQ; attribute vec2 aUV;
uniform mat4 uVP; uniform vec3 uCenter, uRight, uUp; uniform vec2 uSize; uniform float uFlip;
varying vec2 vUV;
void main(){ vec3 w = uCenter + uRight*(aQ.x*uSize.x) + uUp*(aQ.y*uSize.y); vUV = vec2(mix(aUV.x, 1.0-aUV.x, uFlip), aUV.y); gl_Position = uVP*vec4(w,1.0); }`;
const SFS = `
precision mediump float; varying vec2 vUV; uniform sampler2D uTex; uniform float uAlpha, uFlash;
void main(){ vec4 c = texture2D(uTex, vUV); if (c.a < 0.45) discard; gl_FragColor = vec4(mix(c.rgb, vec3(1.0), uFlash), uAlpha); }`;

const R3 = {
  gl: null, prog: null, loc: {}, meshes: {}, canvas: null, scale: 1, vp: M4.id(), view: [0, 1, 0],
  /** Set up GL on a canvas. Returns false if WebGL is missing. */
  init(canvas, cheap) {
    this.canvas = canvas; this.cheap = cheap;
    const gl = canvas.getContext('webgl', { antialias: !cheap, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) return false;
    this.gl = gl;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
    this.prog = p; gl.useProgram(p);
    for (const n of ['aPos', 'aNor', 'aCol']) this.loc[n] = gl.getAttribLocation(p, n);
    for (const n of ['uModel', 'uVP', 'uNM', 'uColor', 'uView', 'uLight', 'uGloss', 'uAlpha', 'uFlash', 'uEmit', 'uInk', 'uOutline']) this.loc[n] = gl.getUniformLocation(p, n);
    // sprite program
    const sp = gl.createProgram(); gl.attachShader(sp, sh(gl.VERTEX_SHADER, SVS)); gl.attachShader(sp, sh(gl.FRAGMENT_SHADER, SFS)); gl.linkProgram(sp);
    this.sp = sp; this.sl = {};
    for (const n of ['aQ', 'aUV']) this.sl[n] = gl.getAttribLocation(sp, n);
    for (const n of ['uVP', 'uCenter', 'uRight', 'uUp', 'uSize', 'uFlip', 'uTex', 'uAlpha', 'uFlash']) this.sl[n] = gl.getUniformLocation(sp, n);
    this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.05, 0, 1, 0.5, -0.05, 1, 1, 0.5, 0.95, 1, 0, -0.5, -0.05, 0, 1, 0.5, 0.95, 1, 0, -0.5, 0.95, 0, 0]), gl.STATIC_DRAW);
    this.texes = new WeakMap();
    gl.useProgram(p);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.meshes = {
      sphere: this.mesh(genSphere(cheap ? 12 : 20, cheap ? 9 : 14)), cyl: this.mesh(genCyl(cheap ? 10 : 18)),
      cone: this.mesh(genCone(cheap ? 10 : 18)), torus: this.mesh(genTorus(0.22, cheap ? 18 : 28, 8, Math.PI * 2)),
      arc: this.mesh(genTorus(0.06, 16, 6, Math.PI)), ring: this.mesh(genTorus(0.09, cheap ? 18 : 32, 6, Math.PI * 2)), box: this.mesh(genBox()), fan: this.mesh(genFan(12)),
      hemi: this.mesh(genSphere(cheap ? 12 : 20, cheap ? 9 : 14, true)),
      taper: this.mesh(genTaper(cheap ? 10 : 16, 0.72)),
    };
    return true;
  },
  mesh(d, dynamic) {
    const gl = this.gl, m = { n: d.pos.length / 3 };
    m.pos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.pos); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d.pos), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    m.nor = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.nor); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d.nor), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    if (d.col) { m.col = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.col); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d.col), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); }
    return m;
  },
  free(m) { if (!m) return; const gl = this.gl; gl.deleteBuffer(m.pos); gl.deleteBuffer(m.nor); if (m.col) gl.deleteBuffer(m.col); },
  /** Resize backing store; stage is the logical CSS size, k the CSS scale. */
  resize(w, h, k) {
    const r = this.cheap ? 0.5 : Math.min(2, (devicePixelRatio || 1)) * k;
    this.canvas.width = Math.round(w * r); this.canvas.height = Math.round(h * r); this.scale = r;
  },
  clear() { const gl = this.gl; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
  /** Camera for a region of the stage (rect in stage px), orthographic, looking at target. */
  camera(rect, target, yaw, pitch, halfH, stageH) {
    const gl = this.gl, s = this.scale;
    const x = Math.round(rect.x * s), y = Math.round((stageH - rect.y - rect.h) * s), w = Math.round(rect.w * s), h = Math.round(rect.h * s);
    gl.viewport(x, y, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.clear(gl.DEPTH_BUFFER_BIT);
    const d = 40, eye = [target[0] + Math.sin(yaw) * Math.cos(pitch) * d, target[1] + Math.sin(pitch) * d, target[2] + Math.cos(yaw) * Math.cos(pitch) * d];
    const aspect = rect.w / rect.h, halfW = halfH * aspect;
    const V = M4.lookAt(eye, target, [0, 1, 0]);
    this.vp = M4.mul(M4.ortho(-halfW, halfW, -halfH, halfH, 0.1, 100), V);
    this.camRight = [V[0], V[4], V[8]]; this.camUp = [V[1], V[5], V[9]];
    const vl = Math.hypot(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]);
    this.view = [(eye[0] - target[0]) / vl, (eye[1] - target[1]) / vl, (eye[2] - target[2]) / vl];
    this.rect = rect; this.inkW = Math.max(0.026, halfH * 0.0075); // outline thickness follows the zoom
    const gp = this.gl; gp.uniformMatrix4fv(this.loc.uVP, false, this.vp); gp.uniform3fv(this.loc.uView, this.view);
    // key light from the upper left of the screen, the same side the sprites are painted lit from
    const Lx = this.view[0] * 0.45 - this.camRight[0] * 0.5, Ly = this.view[1] * 0.45 + 0.9, Lz = this.view[2] * 0.45 - this.camRight[2] * 0.5;
    gp.uniform3f(this.loc.uLight, Lx, Ly, Lz);
  },
  /** World point → stage px for the current camera. */
  project(p) {
    const c = M4.xf(this.vp, p), r = this.rect;
    return { x: r.x + (c[0] / c[3] * 0.5 + 0.5) * r.w, y: r.y + (1 - (c[1] / c[3] * 0.5 + 0.5)) * r.h, z: c[2] / c[3] };
  },
  /** Draw a painted sprite canvas standing at `at` (feet), w x h world units, facing the camera. */
  sprite(canvas, at, w, h, opt = {}) {
    const gl = this.gl, L = this.sl;
    let tex = this.texes.get(canvas);
    if (!tex) {
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      const flt = canvas.pixel ? gl.NEAREST : gl.LINEAR; // pixel art stays crisp
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, flt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, flt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.texes.set(canvas, tex);
    }
    gl.useProgram(this.sp); gl.disable(gl.CULL_FACE);
    gl.uniformMatrix4fv(L.uVP, false, this.vp); gl.uniform3fv(L.uCenter, at); gl.uniform3fv(L.uRight, this.camRight); gl.uniform3fv(L.uUp, this.camUp);
    gl.uniform2f(L.uSize, w, h); gl.uniform1f(L.uFlip, opt.flip ? 1 : 0); gl.uniform1f(L.uAlpha, opt.alpha ?? 1); gl.uniform1f(L.uFlash, opt.flash || 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(L.uTex, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(L.aQ); gl.vertexAttribPointer(L.aQ, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(L.aUV); gl.vertexAttribPointer(L.aUV, 2, gl.FLOAT, false, 16, 8);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disableVertexAttribArray(L.aQ); gl.disableVertexAttribArray(L.aUV);
    gl.enable(gl.CULL_FACE); gl.useProgram(this.prog);
  },
  draw(mesh, model, color, opt = {}) {
    const gl = this.gl, L = this.loc;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pos); gl.enableVertexAttribArray(L.aPos); gl.vertexAttribPointer(L.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nor); gl.enableVertexAttribArray(L.aNor); gl.vertexAttribPointer(L.aNor, 3, gl.FLOAT, false, 0, 0);
    if (mesh.col) { gl.bindBuffer(gl.ARRAY_BUFFER, mesh.col); gl.enableVertexAttribArray(L.aCol); gl.vertexAttribPointer(L.aCol, 3, gl.FLOAT, false, 0, 0); }
    else { gl.disableVertexAttribArray(L.aCol); gl.vertexAttrib3f(L.aCol, 1, 1, 1); }
    gl.uniformMatrix4fv(L.uModel, false, model); gl.uniformMatrix3fv(L.uNM, false, normalMat(model));
    gl.uniform3fv(L.uColor, color); gl.uniform1f(L.uGloss, opt.gloss ?? 0.7); gl.uniform1f(L.uAlpha, opt.alpha ?? 1);
    gl.uniform1f(L.uFlash, opt.flash || 0); gl.uniform1f(L.uEmit, opt.emit || 0);
    gl.uniform1f(L.uInk, opt.ink ? 1 : 0); gl.uniform1f(L.uOutline, opt.ink ? opt.ink : 0);
    if (opt.ink) gl.cullFace(gl.FRONT);
    if (opt.alpha != null && opt.alpha < 1) gl.depthMask(false);
    if (opt.noCull) gl.disable(gl.CULL_FACE);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
    if (opt.noCull) gl.enable(gl.CULL_FACE);
    if (opt.ink) gl.cullFace(gl.BACK);
    gl.depthMask(true);
  },
};

// ---- Geometry -------------------------------------------------------------------------
function pushTri(o, a, b, c, na, nb, nc) { o.pos.push(...a, ...b, ...c); o.nor.push(...na, ...nb, ...nc); }
function genSphere(seg, rings, half) {
  const o = { pos: [], nor: [] }, P = (i, j) => {
    const th = j / rings * (half ? Math.PI / 2 : Math.PI), ph = i / seg * Math.PI * 2;
    return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
  };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    pushTri(o, a, b, c, a, b, c); pushTri(o, a, c, d, a, c, d);
  }
  if (half) for (let i = 0; i < seg; i++) { const b = P(i, rings), c = P(i + 1, rings); pushTri(o, [0, 0, 0], c, b, [0, -1, 0], [0, -1, 0], [0, -1, 0]); }
  return o;
}
function genCyl(seg) {
  const o = { pos: [], nor: [] };
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    pushTri(o, [c0, -0.5, s0], [c0, 0.5, s0], [c1, 0.5, s1], [c0, 0, s0], [c0, 0, s0], [c1, 0, s1]);
    pushTri(o, [c0, -0.5, s0], [c1, 0.5, s1], [c1, -0.5, s1], [c0, 0, s0], [c1, 0, s1], [c1, 0, s1]);
    pushTri(o, [0, 0.5, 0], [c1, 0.5, s1], [c0, 0.5, s0], [0, 1, 0], [0, 1, 0], [0, 1, 0]);
    pushTri(o, [0, -0.5, 0], [c0, -0.5, s0], [c1, -0.5, s1], [0, -1, 0], [0, -1, 0], [0, -1, 0]);
  }
  return o;
}
function genTaper(seg, rb) { // y -0.5..0.5, bottom radius rb, top radius 1, capped
  const o = { pos: [], nor: [] }, dy = 1 - rb, k = 1 / Math.hypot(1, dy);
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const n0 = [c0 * k, -dy * k, s0 * k], n1 = [c1 * k, -dy * k, s1 * k];
    pushTri(o, [c0 * rb, -0.5, s0 * rb], [c0, 0.5, s0], [c1, 0.5, s1], n0, n0, n1);
    pushTri(o, [c0 * rb, -0.5, s0 * rb], [c1, 0.5, s1], [c1 * rb, -0.5, s1 * rb], n0, n1, n1);
    pushTri(o, [0, 0.5, 0], [c1, 0.5, s1], [c0, 0.5, s0], [0, 1, 0], [0, 1, 0], [0, 1, 0]);
    pushTri(o, [0, -0.5, 0], [c0 * rb, -0.5, s0 * rb], [c1 * rb, -0.5, s1 * rb], [0, -1, 0], [0, -1, 0], [0, -1, 0]);
  }
  return o;
}
function genCone(seg) {
  const o = { pos: [], nor: [] }, k = 1 / Math.hypot(1, 1);
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    pushTri(o, [c0, -0.5, s0], [0, 0.5, 0], [c1, -0.5, s1], [c0 * k, k, s0 * k], [Math.cos(am) * k, k, Math.sin(am) * k], [c1 * k, k, s1 * k]);
    pushTri(o, [0, -0.5, 0], [c0, -0.5, s0], [c1, -0.5, s1], [0, -1, 0], [0, -1, 0], [0, -1, 0]);
  }
  return o;
}
function genTorus(r, seg, tseg, arc) {
  const o = { pos: [], nor: [] }, P = (i, j) => {
    const u = i / seg * arc, v = j / tseg * Math.PI * 2, cx = Math.cos(u), sx = Math.sin(u);
    const n = [Math.cos(v) * cx, Math.sin(v), Math.cos(v) * sx];
    return [[cx * (1 + r * Math.cos(v)), r * Math.sin(v), sx * (1 + r * Math.cos(v))], n];
  };
  for (let i = 0; i < seg; i++) for (let j = 0; j < tseg; j++) {
    const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    pushTri(o, a[0], c[0], b[0], a[1], c[1], b[1]); pushTri(o, a[0], d[0], c[0], a[1], d[1], c[1]);
  }
  return o;
}
function genBox() {
  const o = { pos: [], nor: [] };
  const f = (n, u, v) => {
    const c = (a, b) => [n[0] * 0.5 + u[0] * a + v[0] * b, n[1] * 0.5 + u[1] * a + v[1] * b, n[2] * 0.5 + u[2] * a + v[2] * b];
    const A = c(-0.5, -0.5), B = c(0.5, -0.5), C = c(0.5, 0.5), D = c(-0.5, 0.5);
    pushTri(o, A, B, C, n, n, n); pushTri(o, A, C, D, n, n, n);
  };
  f([1, 0, 0], [0, 0, -1], [0, 1, 0]); f([-1, 0, 0], [0, 0, 1], [0, 1, 0]); f([0, 1, 0], [1, 0, 0], [0, 0, -1]);
  f([0, -1, 0], [1, 0, 0], [0, 0, 1]); f([0, 0, 1], [1, 0, 0], [0, 1, 0]); f([0, 0, -1], [-1, 0, 0], [0, 1, 0]);
  return o;
}
function genFan(seg) { // half-disc in the XY plane, thickness along Z
  const o = { pos: [], nor: [] };
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI, a1 = (i + 1) / seg * Math.PI;
    const p0 = [Math.cos(a0), Math.sin(a0)], p1 = [Math.cos(a1), Math.sin(a1)];
    pushTri(o, [0, 0, 0.05], [p0[0], p0[1], 0.05], [p1[0], p1[1], 0.05], [0, 0, 1], [0, 0, 1], [0, 0, 1]);
    pushTri(o, [0, 0, -0.05], [p1[0], p1[1], -0.05], [p0[0], p0[1], -0.05], [0, 0, -1], [0, 0, -1], [0, 0, -1]);
  }
  return o;
}

// ---- The board -------------------------------------------------------------------------
const HU = 0.42; // world units per height level
const TILE_COLORS = {
  s: { top: '#f1efe6', top2: '#e6e6de', side: '#8d8a9a' },
  r: { top: '#dfe4ea', top2: '#d6dbe2', side: '#7a7266' },   // rock ledge, snow-dusted
  t: { top: '#f4f7fa', top2: '#eaeff4', side: '#5f5a58' },   // peak, snow-capped
  l: { top: '#9fd3e0', top2: '#94cad8', side: '#5d8796' },
  i: { top: '#d3ecf0', top2: '#c8e4ea', side: '#82a4ae' },
  a: { top: '#8d837b', top2: '#857b73', side: '#5a4f4a' },   // ash
  v: { top: '#ff7a1c', top2: '#ff8d2c', side: '#6a2c1a' },   // lava
  k: { top: '#7a716c', top2: '#726964', side: '#4a4244' },   // basalt
  n: { top: '#9cbf6a', top2: '#93b663', side: '#7a5e42' },   // grass
  m: { top: '#5f9a4a', top2: '#589245', side: '#6b5238' },   // moss
  c: { top: '#b9b2a2', top2: '#b0a998', side: '#7d7466' },   // cobble
  f: { top: '#7a9e55', top2: '#739650', side: '#6b5238' },   // forest floor under a tree
  w: { top: '#a8a090', top2: '#a09888', side: '#7a7262' },   // ruin wall
  d: { top: '#e8cf96', top2: '#e1c78c', side: '#b08a55' },   // sand
  q: { top: '#c5a066', top2: '#bf9a60', side: '#9a7a48' },   // quicksand
  u: { top: '#d39a6a', top2: '#cb9262', side: '#a5643e' },   // sandstone
  x: { top: '#a89a86', top2: '#a0927e', side: '#7a6e5e' },   // boulder
  e: { top: '#8fa36a', top2: '#879b63', side: '#5e5440' },   // marsh grass
  b: { top: '#6c6a44', top2: '#646240', side: '#4e4632' },   // bog
  o: { top: '#3f7d92', top2: '#3a7589', side: '#2a5262' },   // deep water
  j: { top: '#8a7552', top2: '#826d4b', side: '#5e4c34' },   // mud bank
};
const LIP = { s: '#f4f8fc', r: '#f4f8fc', t: '#f4f8fc', n: '#7fae55', m: '#5f9a4a', f: '#7fae55', e: '#93a86c', d: '#f0dcaa', q: '#d8b67a', u: '#e6b27e', j: '#8f9a5a' };
/** Build one mesh for the whole board with vertex colours. */
function buildBoard(tiles) {
  const o = { pos: [], nor: [], col: [] }, H = tiles.length, W = tiles[0].length;
  const quad = (a, b, c, d, n, col) => { o.pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) { o.nor.push(...n); o.col.push(...col); } };
  const base = -0.7;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = tiles[y][x], c = TILE_COLORS[t.t], top = t.h * HU, g = 0.035;
    const tc = hexRGB((x + y) % 2 ? c.top : c.top2), sc = hexRGB(c.side), snow = hexRGB('#f4f8fc');
    quad([x - 0.5 + g, top, y + 0.5 - g], [x + 0.5 - g, top, y + 0.5 - g], [x + 0.5 - g, top, y - 0.5 + g], [x - 0.5 + g, top, y - 0.5 + g], [0, 1, 0], tc);
    // bevel rim
    const rim = INK;
    quad([x - 0.5, top - 0.02, y + 0.5], [x + 0.5, top - 0.02, y + 0.5], [x + 0.5 - g, top, y + 0.5 - g], [x - 0.5 + g, top, y + 0.5 - g], [0, 0.7, 0.7], rim);
    quad([x + 0.5, top - 0.02, y - 0.5], [x - 0.5, top - 0.02, y - 0.5], [x - 0.5 + g, top, y - 0.5 + g], [x + 0.5 - g, top, y - 0.5 + g], [0, 0.7, -0.7], rim);
    quad([x + 0.5, top - 0.02, y + 0.5], [x + 0.5, top - 0.02, y - 0.5], [x + 0.5 - g, top, y - 0.5 + g], [x + 0.5 - g, top, y + 0.5 - g], [0.7, 0.7, 0], rim);
    quad([x - 0.5, top - 0.02, y - 0.5], [x - 0.5, top - 0.02, y + 0.5], [x - 0.5 + g, top, y + 0.5 - g], [x - 0.5 + g, top, y - 0.5 + g], [-0.7, 0.7, 0], rim);
    // sides: snow band then rock
    const sides = [[[x - 0.5, y + 0.5], [x + 0.5, y + 0.5], [0, 0, 1], [x, y + 1]], [[x + 0.5, y - 0.5], [x - 0.5, y - 0.5], [0, 0, -1], [x, y - 1]],
      [[x + 0.5, y + 0.5], [x + 0.5, y - 0.5], [1, 0, 0], [x + 1, y]], [[x - 0.5, y - 0.5], [x - 0.5, y + 0.5], [-1, 0, 0], [x - 1, y]]];
    for (const [p, q, n, [nx, ny]] of sides) {
      const nb = tiles[ny] && tiles[ny][nx], bottom = nb ? nb.h * HU : base;
      if (bottom >= top - 0.02) continue;
      const band = Math.min(0.1, top - 0.02 - bottom);
      quad([p[0], top - 0.02 - band, p[1]], [q[0], top - 0.02 - band, q[1]], [q[0], top - 0.02, q[1]], [p[0], top - 0.02, p[1]], n, LIP[t.t] ? hexRGB(LIP[t.t]) : sc.map(v => Math.min(1, v * 1.25)));
      const shade = (x * 7 + y * 3) % 3 * 0.03;
      quad([p[0], bottom, p[1]], [q[0], bottom, q[1]], [q[0], top - 0.02 - band, q[1]], [p[0], top - 0.02 - band, p[1]], n, sc.map(v => v - shade));
      // ink: corner lines and a hand-drawn hatch stroke on the rock face
      const ex = (q[0] - p[0]), ez = (q[1] - p[1]), lw = 0.035, o = 0.003;
      const kx = n[0] * o, kz = n[2] * o;
      quad([p[0] + kx, bottom, p[1] + kz], [p[0] + ex * lw + kx, bottom, p[1] + ez * lw + kz], [p[0] + ex * lw + kx, top - 0.02, p[1] + ez * lw + kz], [p[0] + kx, top - 0.02, p[1] + kz], n, INK);
      quad([q[0] - ex * lw + kx, bottom, q[1] - ez * lw + kz], [q[0] + kx, bottom, q[1] + kz], [q[0] + kx, top - 0.02, q[1] + kz], [q[0] - ex * lw + kx, top - 0.02, q[1] - ez * lw + kz], n, INK);
      const hh = top - 0.02 - band - bottom;
      if (hh > 0.3) for (let k = 0; k < 2; k++) {
        const fx = 0.3 + 0.35 * k + ((x + y + k) % 3) * 0.05, y0 = bottom + hh * (0.25 + 0.1 * k), y1 = y0 + Math.min(0.28, hh * 0.4);
        const ax = p[0] + ex * fx + kx, az = p[1] + ez * fx + kz, w2 = 0.012;
        quad([ax, y0, az], [ax + ex * w2, y0, az + ez * w2], [ax + ex * (w2 + 0.06), y1, az + ez * (w2 + 0.06)], [ax + ex * 0.06, y1, az + ez * 0.06], n, sc.map(v => v * 0.6));
      }
      // ink line along the bottom of the snow band
      quad([p[0] + kx, top - 0.02 - band - 0.012, p[1] + kz], [q[0] + kx, top - 0.02 - band - 0.012, q[1] + kz], [q[0] + kx, top - 0.02 - band + 0.004, q[1] + kz], [p[0] + kx, top - 0.02 - band + 0.004, p[1] + kz], n, sc.map(v => v * 0.55));
    }
    // thin ice: crack lines
    if (t.t === 'i') {
      const cc = hexRGB('#6fa9c4'), yy = top + 0.004;
      const seg = (ax, az, bx, bz) => { const dx = bz - az, dz = -(bx - ax), l = Math.hypot(dx, dz) || 1, w = 0.018;
        const ox = dx / l * w, oz = dz / l * w;
        quad([x + ax - ox, yy, y + az - oz], [x + bx - ox, yy, y + bz - oz], [x + bx + ox, yy, y + bz + oz], [x + ax + ox, yy, y + az + oz], [0, 1, 0], cc); };
      seg(-0.3, -0.25, 0.05, 0.05); seg(0.05, 0.05, 0.35, -0.1); seg(0.05, 0.05, 0.0, 0.38); seg(-0.3, -0.25, -0.38, 0.1);
    }
    const yy2 = top + 0.004, line = (ax, az, bx, bz, col, w2) => { const dx = bz - az, dz = -(bx - ax), l = Math.hypot(dx, dz) || 1, w = w2 || 0.018;
      const ox = dx / l * w, oz = dz / l * w; quad([x + ax - ox, yy2, y + az - oz], [x + bx - ox, yy2, y + bz - oz], [x + bx + ox, yy2, y + bz + oz], [x + ax + ox, yy2, y + az + oz], [0, 1, 0], col); };
    const vary = ((x * 13 + y * 7) % 5) * 0.04;
    if (t.t === 'v') { const cc = hexRGB('#5a1e10'); line(-0.35, -0.1 + vary, 0.0, 0.05, cc, 0.03); line(0.0, 0.05, 0.3, -0.2, cc, 0.03); line(0.0, 0.05, 0.1, 0.38, cc, 0.03); line(-0.2, 0.3, -0.38, 0.38 - vary, hexRGB('#ffd25a'), 0.02); }
    if (t.t === 'm' || t.t === 'n' || t.t === 'e') { const cc = hexRGB(t.t === 'm' ? '#3f7434' : t.t === 'e' ? '#6a7d48' : '#6f9a4a');
      for (const [ax, az] of [[-0.25 + vary, -0.2], [0.15, 0.1 + vary], [-0.1, 0.3], [0.28, -0.28 + vary]]) { line(ax, az, ax - 0.04, az - 0.1, cc, 0.012); line(ax, az, ax + 0.04, az - 0.1, cc, 0.012); } }
    if (t.t === 'd' || t.t === 'u') { const cc = hexRGB(t.t === 'd' ? '#c9ac72' : '#b47a4c'); for (const k of [-0.25, 0.05, 0.3]) line(-0.35, k + vary - 0.08, 0.35, k - 0.05 + vary, cc, 0.012); }
    if (t.t === 'q') { const cc = hexRGB('#8e6c3c'); for (const r of [0.3, 0.18, 0.07]) { line(-r, -r, r, -r, cc, 0.012); line(r, -r, r, r, cc, 0.012); line(r, r, -r, r, cc, 0.012); line(-r, r, -r, -r, cc, 0.012); } }
    if (t.t === 'b') { const cc = hexRGB('#4a4a2e'); line(-0.3, -0.1, 0.1, -0.15, cc, 0.05); line(0.0, 0.2, 0.3, 0.25, cc, 0.04); }
    if (t.t === 'o') { const cc = hexRGB('#9fd3e0'); line(-0.3, -0.1 + vary, 0.0, -0.1 + vary, cc, 0.015); line(0.05, 0.2, 0.3, 0.2, cc, 0.015); }
    if (t.t === 'c' || t.t === 'w') { const cc = hexRGB('#6e665a'); line(-0.5, 0, 0.5, 0, cc, 0.01); line(0, -0.5, 0, 0, cc, 0.01); line(0.25, 0, 0.25, 0.5, cc, 0.01); line(-0.25, 0, -0.25, 0.5, cc, 0.01); }
    // lake: glints
    if (t.t === 'l') {
      const cc = hexRGB('#ffffff'), yy = top + 0.004;
      quad([x - 0.3, yy, y - 0.12], [x - 0.05, yy, y - 0.12], [x - 0.05, yy, y - 0.16], [x - 0.3, yy, y - 0.16], [0, 1, 0], cc);
      quad([x + 0.05, yy, y + 0.22], [x + 0.25, yy, y + 0.22], [x + 0.25, yy, y + 0.18], [x + 0.05, yy, y + 0.18], [0, 1, 0], cc);
    }
  }
  return o;
}

/** Flat translucent quads over tiles: [{x,y,c,a}]; c hex. */
function buildMarks(tiles, marks) {
  const o = { pos: [], nor: [], col: [] };
  for (const m of marks) {
    const t = tiles[m.y][m.x], top = t.h * HU + 0.03, s = m.s || 0.44, c = hexRGB(m.c);
    const a = [m.x - s, top, m.y + s], b = [m.x + s, top, m.y + s], cc = [m.x + s, top, m.y - s], d = [m.x - s, top, m.y - s];
    o.pos.push(...a, ...b, ...cc, ...a, ...cc, ...d); for (let i = 0; i < 6; i++) { o.nor.push(0, 1, 0); o.col.push(...c); }
  }
  return o;
}

// ---- The figures -----------------------------------------------------------------------
const RACE_LOOK = {
  bunny: { fur: '#f4ecdc', inner: '#f4a7b9', nose: '#f08aa5' },
  armadillo: { fur: '#c79a78', shell: '#8b6a55', band: '#a07b62', nose: '#6b4a3a' },
  chicken: { fur: '#fff7ea', comb: '#e8343c', beak: '#ffb21e', feet: '#ff9a1a' },
};
const ARMOR_LOOK = { heavy: '#cfd8e3', medium: '#9a6a43', light: null, robe: null };
const P = (mesh, m, color, opt) => ({ mesh, m, color: typeof color === 'string' ? hexRGB(color) : color, opt: opt || {} });
const T = M4.T, S = M4.S, RX = M4.RX, RY = M4.RY, RZ = M4.RZ, C = M4.chain;

/** 3D headgear for race-only jobs borrows the closest shared design. */
const HEADGEAR_3D = { fencer: 'phantom', sniper: 'archer', elementalist: 'illusionist', gunner: 'geomancer', tinker: 'monk',
  shellguard: 'knight', samurai: 'dragoon', ninja: 'phantom', sage: 'blackmage', alchemist: 'geomancer', gladiator: 'berserker', warden: 'knight' };
function headgear(out, job, y, r, team) {
  job = HEADGEAR_3D[job] || job;
  const metal = { gloss: 1 };
  const cap = (col, o) => out.push(P('hemi', C(T(0, y + 0.03, -0.01), S(r * 1.08, r * 0.95, r * 1.08)), col, o || metal));
  switch (job) {
    case 'knight':
      cap('#d4dde8'); out.push(P('box', C(T(0, y + 0.02, r * 1.02), S(0.3, 0.035, 0.03)), '#2a2f3a'));
      out.push(P('cone', C(T(0, y + r + 0.1, -0.03), S(0.06, 0.28, 0.12)), team, { gloss: 0.7 })); break;
    case 'paladin':
      cap('#e8edf3'); out.push(P('cone', C(T(0, y + r + 0.08, 0.05), S(0.05, 0.18, 0.02)), '#f2c230', metal));
      out.push(P('ring', C(T(0, y + 0.07, 0), S(r * 1.1, 0.25, r * 1.1)), '#f2c230', metal));
      out.push(P('box', C(T(0, 0.42, -0.26), RX(0.12), S(0.42, 0.62, 0.03)), team, { gloss: 0.4 })); break;
    case 'berserker':
      cap('#7d838e');
      for (const sx of [-1, 1]) out.push(P('cone', C(T(sx * 0.3, y + 0.18, 0), RZ(-sx * 0.9), S(0.06, 0.3, 0.06)), '#f3ead2', metal));
      break;
    case 'monk':
      out.push(P('ring', C(T(0, y + 0.12, 0), RX(0.1), S(r * 1.02, 0.4, r * 1.02)), team));
      out.push(P('box', C(T(0.06, y + 0.02, -r - 0.05), RZ(0.4), S(0.05, 0.22, 0.02)), team));
      out.push(P('box', C(T(-0.05, y + 0.0, -r - 0.05), RZ(-0.3), S(0.05, 0.2, 0.02)), team)); break;
    case 'dragoon':
      cap('#3b4a6b');
      for (let i = 0; i < 3; i++) out.push(P('cone', C(T(0, y + r + 0.02 - i * 0.04, 0.08 - i * 0.12), RX(-0.4), S(0.04, 0.16, 0.06)), team, metal));
      for (const sx of [-1, 1]) out.push(P('cone', C(T(sx * 0.26, y + 0.12, 0.02), RZ(-sx * 1.3), S(0.04, 0.16, 0.08)), '#3b4a6b', metal));
      break;
    case 'archer':
      out.push(P('hemi', C(T(0, y + 0.08, -0.03), RX(-0.25), S(r * 1.05, r * 0.9, r * 1.05)), '#3f8b4a', { gloss: 0.3 }));
      out.push(P('sphere', C(T(0.18, y + 0.32, -0.12), RZ(-0.6), S(0.03, 0.18, 0.02)), team)); break;
    case 'phantom':
      out.push(P('hemi', C(T(0, y + 0.02, -0.05), RX(-0.15), S(r * 1.12, r * 1.05, r * 1.15)), '#3a2f4d', { gloss: 0.4 }));
      out.push(P('ring', C(T(0, y - r + 0.03, 0), S(0.2, 0.5, 0.2)), '#4a3b63', { gloss: 0.4 }));
      out.push(P('box', C(T(0.1, y - r - 0.1, -0.18), RZ(0.3), S(0.08, 0.28, 0.03)), '#4a3b63')); break;
    case 'geomancer':
      out.push(P('cyl', C(T(0, y + r * 0.62, 0), S(0.5, 0.03, 0.5)), '#d7b46a', { gloss: 0.3 }));
      out.push(P('hemi', C(T(0, y + r * 0.62, 0), S(0.22, 0.2, 0.22)), '#d7b46a', { gloss: 0.3 }));
      out.push(P('sphere', C(T(0.08, y + r * 0.62 + 0.2, 0), RZ(-0.6), S(0.05, 0.11, 0.02)), '#4fb35a')); break;
    case 'dancer':
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; out.push(P('sphere', C(T(Math.cos(a) * 0.16, y + r * 0.85, Math.sin(a) * 0.16), RY(-a), RZ(0.5), S(0.04, 0.1, 0.06)), i % 2 ? '#ff8ab3' : '#ffd1e3')); }
      out.push(P('sphere', C(T(0, y + r * 0.85 + 0.04, 0), S(0.05, 0.05, 0.05)), '#ffd84a', { gloss: 1 })); break;
    case 'whitemage':
      out.push(P('hemi', C(T(0, y + 0.02, -0.04), RX(-0.15), S(r * 1.12, r * 1.08, r * 1.15)), '#f8f8f8', { gloss: 0.5 }));
      out.push(P('ring', C(T(0, y + 0.03, 0.02), RX(1.35), S(r * 1.05, 0.25, r * 1.05)), '#d8344a'));
      out.push(P('cone', C(T(0, y + r + 0.09, -0.06), S(0.07, 0.2, 0.07)), '#f8f8f8')); break;
    case 'blackmage':
      out.push(P('cyl', C(T(0, y + r * 0.55, 0), S(0.46, 0.03, 0.46)), '#2b3566', { gloss: 0.4 }));
      out.push(P('cone', C(T(0, y + r * 0.55 + 0.27, -0.03), RX(-0.15), S(0.24, 0.55, 0.24)), '#2b3566', { gloss: 0.4 }));
      out.push(P('ring', C(T(0, y + r * 0.6, 0), S(0.23, 0.2, 0.23)), '#f2c230', metal)); break;
    case 'summoner':
      out.push(P('ring', C(T(0, y + 0.12, 0), S(r * 1.02, 0.25, r * 1.02)), '#f2c230', metal));
      for (const sx of [-1, 1]) out.push(P('cone', C(T(sx * 0.14, y + r + 0.05, 0), RZ(-sx * 0.35), S(0.05, 0.28, 0.05)), '#e6e0f2', metal));
      out.push(P('sphere', C(T(0, y + 0.15, r * 0.98), S(0.05, 0.05, 0.03)), '#47d0ff', { gloss: 1, emit: 0.4 })); break;
    case 'timemage':
      out.push(P('cone', C(T(0, y + r * 0.6 + 0.14, 0), S(0.42, 0.3, 0.42)), '#6b3c9c', { gloss: 0.5 }));
      out.push(P('cone', C(T(0, y + r * 0.6 + 0.38, 0), S(0.08, 0.12, 0.08)), '#f2c230', metal));
      out.push(P('cone', C(T(0, y + r * 0.6 + 0.5, 0), RX(Math.PI), S(0.08, 0.12, 0.08)), '#f2c230', metal)); break;
    case 'oracle':
      out.push(P('cone', C(T(0, y + r + 0.12, 0), S(0.22, 0.5, 0.2)), '#f3efe4', { gloss: 0.6 }));
      out.push(P('box', C(T(0, y + r + 0.08, 0.13), S(0.04, 0.3, 0.02)), '#f2c230', metal));
      out.push(P('sphere', C(T(0, y + r - 0.02, 0.19), S(0.05, 0.05, 0.03)), '#d8344a', { gloss: 1, emit: 0.3 })); break;
    case 'illusionist':
      for (const sx of [-1, 1]) {
        out.push(P('cone', C(T(sx * 0.2, y + r * 0.8, 0), RZ(-sx * 1.0), S(0.14, 0.42, 0.14)), sx < 0 ? '#2fb3a7' : '#e0458f', { gloss: 0.6 }));
        out.push(P('sphere', C(T(sx * 0.4, y + r * 0.8 + 0.12, 0), S(0.05, 0.05, 0.05)), '#f2c230', metal));
      }
      out.push(P('hemi', C(T(0, y + 0.06, 0), S(r * 1.05, r * 0.8, r * 1.05)), '#7b4fc2', { gloss: 0.5 })); break;
  }
}

function weapon(out, type) {
  const hx = 0.3, hy = 0.38, hz = 0.1, metal = { gloss: 1 };
  if (type === 'gun') { // musket: long barrel on a wooden stock
    out.push(P('cyl', C(T(hx, hy + 0.35, hz), S(0.02, 0.6, 0.02)), '#5a5f66', metal));
    out.push(P('box', C(T(hx, hy, hz), S(0.05, 0.22, 0.04)), '#6b4a2e')); return;
  }
  if (type === 'katana') type = 'sword';
  switch (type) {
    case 'sword':
      out.push(P('box', C(T(hx, hy + 0.3, hz), S(0.06, 0.5, 0.02)), '#e6edf5', metal));
      out.push(P('box', C(T(hx, hy + 0.05, hz), S(0.18, 0.04, 0.05)), '#f2c230', metal));
      out.push(P('cyl', C(T(hx, hy - 0.03, hz), S(0.025, 0.12, 0.025)), '#5b3b26')); break;
    case 'axe':
      out.push(P('cyl', C(T(hx, hy + 0.15, hz), S(0.03, 0.6, 0.03)), '#6b4a2e'));
      out.push(P('box', C(T(hx + 0.1, hy + 0.38, hz), RZ(0.1), S(0.2, 0.2, 0.03)), '#cfd8e3', metal)); break;
    case 'spear':
      out.push(P('cyl', C(T(hx, hy + 0.3, hz), S(0.025, 1.05, 0.025)), '#6b4a2e'));
      out.push(P('cone', C(T(hx, hy + 0.9, hz), S(0.05, 0.2, 0.05)), '#e6edf5', metal)); break;
    case 'bow':
      out.push(P('arc', C(T(hx + 0.02, hy + 0.12, hz), RZ(-Math.PI / 2), RX(Math.PI / 2), S(0.32, 0.32, 0.32)), '#8a5a2b', { gloss: 0.5 }));
      out.push(P('box', C(T(hx + 0.02, hy + 0.12, hz), S(0.008, 0.64, 0.008)), '#f5f5f5')); break;
    case 'dagger':
      out.push(P('box', C(T(hx, hy + 0.14, hz), S(0.05, 0.22, 0.02)), '#e6edf5', metal));
      out.push(P('box', C(T(hx, hy + 0.02, hz), S(0.12, 0.03, 0.04)), '#4a3b63', metal)); break;
    case 'fist':
      out.push(P('sphere', C(T(-0.28, 0.36, 0.1), S(0.1, 0.1, 0.1)), '#d55a3a', metal));
      out.push(P('sphere', C(T(0.28, 0.36, 0.1), S(0.1, 0.1, 0.1)), '#d55a3a', metal)); break;
    case 'staff':
      out.push(P('cyl', C(T(hx, hy + 0.25, hz), S(0.03, 0.95, 0.03)), '#8a5a2b'));
      out.push(P('sphere', C(T(hx, hy + 0.76, hz), S(0.09, 0.09, 0.09)), '#5fd3ff', { gloss: 1, emit: 0.35 })); break;
    case 'rod':
      out.push(P('cyl', C(T(hx, hy + 0.12, hz), S(0.025, 0.42, 0.025)), '#f2c230', metal));
      out.push(P('sphere', C(T(hx, hy + 0.36, hz), RY(0.7), S(0.07, 0.1, 0.07)), '#ff4f6d', { gloss: 1, emit: 0.3 })); break;
    case 'fan':
      out.push(P('fan', C(T(hx, hy + 0.04, hz + 0.02), RZ(-0.3), S(0.28, 0.28, 0.5)), '#ff8ab3', { gloss: 0.5, noCull: true }));
      out.push(P('cyl', C(T(hx, hy, hz), S(0.02, 0.1, 0.02)), '#3a2a1a')); break;
  }
}

/** Team ring with a facing pointer, drawn under the figure. */
function ringParts(team) {
  return [P('ring', C(T(0, 0.015, 0), S(0.4, 0.3, 0.4)), team, { gloss: 0.8, emit: 0.3 }),
    P('cone', C(T(0, 0.02, 0.5), RX(Math.PI / 2), S(0.1, 0.14, 0.02)), team, { gloss: 0.8, emit: 0.3 })];
}

/** Draw a list of parts with a world matrix and per-figure options. */
function drawParts(parts, world, o = {}) {
  if (!o.noInk && (o.alpha ?? 1) > 0.6) {
    for (const p of parts) {
      if (p.opt.noInk) continue;
      R3.draw(R3.meshes[p.mesh], M4.mul(world, p.m), INK, { ink: R3.inkW * (p.opt.inkScale || 1), alpha: o.alpha ?? 1 });
    }
  }
  for (const p of parts) {
    R3.draw(R3.meshes[p.mesh], M4.mul(world, p.m), p.color, { ...p.opt, alpha: o.alpha ?? p.opt.alpha, flash: o.flash || 0,
      emit: (p.opt.emit || 0) + (o.emit || 0) });
  }
}

/** Scenery around the board edge, by biome (positions fixed). */
function sceneryParts(w, h, biome) {
  const out = [], spots = [];
  for (let i = 0; i < w; i += 2) { spots.push([i - 0.2, -1.4], [i + 0.6, h + 0.5]); }
  for (let j = 1; j < h; j += 2) { spots.push([-1.4, j], [w + 0.5, j - 0.6]); }
  spots.forEach(([x, z], k) => {
    const s = 0.8 + (k * 37 % 5) * 0.08, alt = k % 3 === 0;
    if (biome === 'ash') {
      if (alt) out.push(P('sphere', C(T(x, -0.45, z), S(0.35 * s, 0.25 * s, 0.3 * s)), '#3c3537', { gloss: 0.2 }));
      else { out.push(P('taper', C(T(x, -0.2, z), S(0.06, 0.8 * s, 0.06)), '#2a2220'));
        out.push(P('taper', C(T(x + 0.12, 0.12, z), RZ(-0.8), S(0.03, 0.35, 0.03)), '#2a2220')); out.push(P('taper', C(T(x - 0.1, 0.0, z), RZ(0.9), S(0.025, 0.3, 0.025)), '#2a2220')); }
    } else if (biome === 'moss') {
      out.push(P('cyl', C(T(x, -0.4, z), S(0.09, 0.6, 0.09)), '#5b3b26'));
      out.push(P('sphere', C(T(x, 0.15 * s, z), S(0.42 * s, 0.36 * s, 0.42 * s)), '#3f7a3a', { gloss: 0.1 }));
      out.push(P('sphere', C(T(x + 0.18, 0.32 * s, z - 0.1), S(0.26 * s, 0.24 * s, 0.26 * s)), '#4f8c44', { gloss: 0.1 }));
    } else if (biome === 'sand') {
      if (alt) out.push(P('sphere', C(T(x, -0.45, z), S(0.32 * s, 0.22 * s, 0.28 * s)), '#c98e5c', { gloss: 0.1 }));
      else { out.push(P('cyl', C(T(x, -0.15, z), S(0.09, 0.9 * s, 0.09)), '#4f8a4a'));
        out.push(P('cyl', C(T(x + 0.13, 0.05, z), S(0.06, 0.3, 0.06)), '#4f8a4a')); out.push(P('cyl', C(T(x + 0.08, -0.08, z), RZ(1.57), S(0.05, 0.12, 0.05)), '#4f8a4a')); }
    } else if (biome === 'marsh') {
      for (let r = 0; r < 4; r++) out.push(P('cone', C(T(x + (r - 1.5) * 0.08, -0.25, z + (r % 2) * 0.08), RZ((r - 1.5) * 0.12), S(0.025, 0.9 * s, 0.025)), r % 2 ? '#7a8a44' : '#5e6e34'));
      if (alt) out.push(P('sphere', C(T(x, -0.55, z), S(0.35, 0.08, 0.3)), '#3f7d92', { gloss: 0.4 }));
    } else {
      out.push(P('cyl', C(T(x, -0.55, z), S(0.08, 0.3, 0.08)), '#5b3b26'));
      out.push(P('cone', C(T(x, -0.2 + 0.25 * s, z), S(0.38 * s, 0.6 * s, 0.38 * s)), '#2f6b55', { gloss: 0.3 }));
      out.push(P('cone', C(T(x, 0.12 + 0.35 * s, z), S(0.28 * s, 0.45 * s, 0.28 * s)), '#e9f3fa', { gloss: 0.5 }));
    }
  });
  return out;
}

/** 3D props standing on tiles: trees, wall battlements, boulders, reeds, ice spikes on towers. */
function tileProps(tiles, biome) {
  const out = [];
  tiles.forEach((row, y) => row.forEach((t, x) => {
    const top = t.h * HU, v = (x * 7 + y * 11) % 4;
    if (t.t === 'f') {
      out.push(P('cyl', C(T(x, top + 0.3, y), S(0.09, 0.6, 0.09)), '#5b3b26', { gloss: 0.1 }));
      out.push(P('sphere', C(T(x, top + 0.85, y), S(0.42, 0.38, 0.42)), v % 2 ? '#3f7a3a' : '#4a8540', { gloss: 0.1 }));
      out.push(P('sphere', C(T(x + 0.15, top + 1.12, y - 0.1), S(0.28, 0.26, 0.28)), '#58944a', { gloss: 0.1 }));
      out.push(P('sphere', C(T(x - 0.18, top + 1.0, y + 0.12), S(0.24, 0.22, 0.24)), '#3a6e34', { gloss: 0.1 }));
    } else if (t.t === 'w') {
      for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) out.push(P('box', C(T(x + dx, top + 0.12, y + dz), S(0.24, 0.24, 0.24)), '#a8a090', { gloss: 0.1 }));
      out.push(P('hemi', C(T(x + 0.1, top + 0.01, y - 0.05), S(0.25, 0.04, 0.2)), '#5f9a4a', { gloss: 0 }));
    } else if (t.t === 'x') {
      const col = biome === 'ash' ? '#3c3537' : biome === 'sand' ? '#b9805a' : '#8a8274';
      out.push(P('sphere', C(T(x - 0.05, top + 0.22, y), RY(v), S(0.38, 0.3, 0.34)), col, { gloss: 0.15 }));
      out.push(P('sphere', C(T(x + 0.22, top + 0.12, y + 0.2), S(0.18, 0.14, 0.16)), col, { gloss: 0.15 }));
    } else if (t.t === 'b' && v < 2) {
      for (let r = 0; r < 3; r++) out.push(P('cone', C(T(x - 0.25 + r * 0.06, top + 0.25, y + 0.25 - r * 0.05), RZ((r - 1) * 0.15), S(0.018, 0.5, 0.018)), '#6e7e3c'));
    } else if (t.t === 'v' && v === 0) {
      out.push(P('sphere', C(T(x + 0.2, top + 0.03, y - 0.15), S(0.1, 0.05, 0.1)), '#ffcf4a', { emit: 0.8, noInk: true }));
    }
  }));
  return out;
}
