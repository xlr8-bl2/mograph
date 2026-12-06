// The film engine: scenes are written as layers with keyframes (in voiceover seconds). The same data drives
// the browser preview (tools/film/preview.js) and the After Effects build (tools/film/build_ae.js), so what the
// preview shows is what After Effects makes. No expressions anywhere: every motion is a keyframe.
'use strict';
const C = require('./core');

const FPS = 60;                     // master frame rate (Part 1 was delivered at 60 fps)
const T0 = 1289 / 60;               // the master comp starts on the frame after Part 1's last frame (21.483 s)
const T1 = 86.2;
const BAKE_FPS = 30;                // sampling rate for baked (compound) motion
const EZ = {                        // [out influence on the leaving key, in influence on the arriving key]
  H: [75, 90],                      // house: standard move, long soft landing (measured, Sogage/Zeda)
  L: [77, 95],                      // land: settles very softly
  P: [74, 74],                      // push: symmetric camera push
  W: [62, 29],                      // whip: lands while still moving fast (transitions)
  C: [70, 86],                      // curve
  S: [50, 50],                      // soft symmetric
  O: [12, 88],                      // out: leaves fast, settles long (pops, arrivals)
  I: [85, 12],                      // in: accelerates into the next thing (exits, fly-throughs)
  X: [40, 40],
  F: [88, 93],                      // fast & smooth: very soft ends, quick middle (camera)
  FP: [86, 86],
  G: [22, 72]                       // glide: gets going quickly, lands long (a camera track past several things)
};
const PROPS3 = ['pos', 'anchor', 'scale'];

class Layer {
  constructor(film, o) {
    Object.assign(this, { type: 'null', three: true, parent: null, in: film.T0, out: film.T1, props: {}, mb: true, dof: undefined, blend: null }, o);
    this.id = 'L' + (++film.n); this.film = film;
    const props = {};
    for (const k of ['pos', 'anchor', 'scale', 'rx', 'ry', 'rz', 'op', 'blur', 'size', 'round', 'fill', 'stroke', 'sw', 'trim', 'trimS', 'text', 'mask', 'tr']) if (o[k] !== undefined) { props[k] = { v: o[k] }; delete this[k]; }
    this.props = props;
    if (o.parent && o.parent.id) this.parent = o.parent.id;
  }
  // add a key: the ease describes the segment ARRIVING at this key ('H', 'W', [out, in], 'lin', 'hold' = jump here)
  key(p, t, v, ez) {
    let P = this.props[p];
    if (!P || P.v !== undefined) { const v0 = P ? P.v : undefined; P = this.props[p] = { k: [] }; P.v0 = v0; }
    const K = P.k;
    if (K.length && t < K[K.length - 1].t - 1e-9) throw new Error(this.name + '.' + p + ': key at ' + t + ' before ' + K[K.length - 1].t);
    if (K.length && Math.abs(t - K[K.length - 1].t) < 1e-6) K.pop();
    K.push({ t, v, ez: ez === undefined ? 'H' : ez });
    return this;
  }
  // move from the current value: keys at t0 (v0) and t1 (v1)
  mv(p, t0, v0, t1, v1, ez) { return this.key(p, t0, v0, 'H').key(p, t1, v1, ez || 'H'); }
  bake(p, fn, t0, t1, tol) { this.props[p] = { baked: true, fn, t0, t1, tol: tol === undefined ? 0.04 : tol }; return this; }
  set(p, v) { this.props[p] = { v }; return this; }
  span(a, b) { this.in = a; this.out = b; return this; }
}

class Film {
  constructor(o) { o = o || {}; this.T0 = o.T0 === undefined ? T0 : o.T0; this.T1 = o.T1 === undefined ? T1 : o.T1; this.title = o.title || 'Markpedia film'; this.n = 0; this.L = []; this.assets = {}; this.markers = []; this.camera = null; this.zoom = 2666.7; }
  asset(key, a) { this.assets[key] = a; return key; }
  add(o) {
    const L = new Layer(this, o);
    const A = L.src && this.assets[L.src];
    if (A && ['image', 'video', 'precomp', 'tf'].includes(L.type)) {
      if (!L.props.anchor) L.props.anchor = { v: [A.w / 2, A.h / 2, 0] };     // AE footage: anchor at the centre
      L.center = [A.w / 2, A.h / 2, 0]; L.w = A.w; L.h = A.h;
    } else if (L.src && !A) throw new Error('unknown asset ' + L.src);
    if (!L.props.anchor) L.props.anchor = { v: [0, 0, 0] };
    // AE puts a new layer at the comp centre: always write a position, or AE and the preview disagree (0,0,0 here)
    if (!L.props.pos && L.type !== 'adjust') L.props.pos = { v: [0, 0, 0] };
    this.L.push(L); return L;
  }
  marker(t, s) { this.markers.push([t, s]); }

  // ------------------------------------------------------------ finalise: keys -> rows, bake, depth of field
  segEase(ez) {
    if (ez === 'lin') return [0, 0];
    if (Array.isArray(ez)) return ez;
    if (!EZ[ez]) throw new Error('unknown ease ' + ez);
    return EZ[ez];
  }
  rowsOf(P, name) {
    if (P.baked) {
      const raw = [];
      const a = P.t0, b = P.t1, n = Math.max(1, Math.round((b - a) * BAKE_FPS));
      for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; raw.push([t, P.fn(t)]); }
      return thin(raw, P.tol).map(r => [r[0], r[1], 0, 0]);
    }
    const K = P.k, rows = [];
    for (let i = 0; i < K.length; i++) {
      const cur = K[i], nxt = K[i + 1];
      let inI = 0, outI = 0, hold = false;
      if (i > 0 && cur.ez !== 'hold') inI = this.segEase(cur.ez)[1];
      if (nxt) {
        if (nxt.ez === 'hold') hold = true;
        else outI = this.segEase(nxt.ez)[0];
      }
      if (typeof cur.v === 'string') hold = true;
      rows.push([cur.t, cur.v, inI, outI, hold]);
    }
    for (let i = 0; i + 1 < rows.length; i++) {              // a segment is either fully linear or fully eased
      const a = rows[i], b = rows[i + 1];
      if (a[4]) continue;
      if ((a[3] === 0) !== (b[2] === 0)) throw new Error(name + ': mixed linear/eased segment at ' + a[0]);
    }
    return rows;
  }
  finalise() {
    const byId = {}; for (const L of this.L) byId[L.id] = L;
    for (const L of this.L) {
      for (const p in L.props) {
        const P = L.props[p];
        if (P.k || P.baked) { P.rows = this.rowsOf(P, L.name + '.' + p); delete P.k; delete P.fn; }
      }
      const rot = ['rx', 'ry', 'rz'].filter(r => L.props[r] && (L.props[r].rows || L.props[r].v));
      if (rot.length > 1) throw new Error(L.name + ': rotates about ' + rot.join('+') + ' (one axis per layer; use a parent null)');
      if (!L.three && L.parent && byId[L.parent].three) throw new Error(L.name + ': 2D layer under a 3D parent');
    }
    this.byId = byId;
    // depth of field, written into each 3D layer's blur
    if (this.dof) this.bakeDof();
    return this;
  }
  // props in the core's format (rows or v) for evaluation
  propsAt(L) { const o = {}; for (const p in L.props) { const P = L.props[p]; o[p] = P.rows ? { k: P.rows } : { v: P.v }; } return o; }
  bakeDof() {
    const views = this.evaluator();
    for (const L of this.L) {
      if (!L.three || L.dof === false || !['image', 'video', 'rect', 'ellipse', 'path', 'text', 'precomp', 'tf'].includes(L.type)) continue;
      const base = L.props.blur, a = Math.max(L.in, this.T0), b = Math.min(L.out, this.T1), raw = [];
      const n = Math.max(1, Math.round((b - a) * BAKE_FPS));
      let any = false;
      for (let i = 0; i <= n; i++) {
        const t = a + (b - a) * i / n;
        const own = base ? C.val(base.rows ? { k: base.rows } : base, t) || 0 : 0;
        const d = views.dofBlur(L, t); if (d > 0.05) any = true;
        raw.push([t, +(own + d).toFixed(3)]);
      }
      if (!any) continue;
      L.props.blur = { rows: thin(raw, 0.08).map(r => [r[0], r[1], 0, 0]) };
    }
  }
  // world matrices, camera view, depth of field (used by the DOF bake and checks)
  evaluator() {
    const self = this, ev = {};
    for (const L of this.L) ev[L.id] = { id: L.id, parent: L.parent, three: L.three, props: this.propsAt(L) };
    const world = t => { const w = C.makeWorld(ev); return L => w(ev[L.id], t); };
    return {
      world,
      camSpace(L, t, pt) { const w = world(t); const v = C.viewOf(L2 => w(L2), self.camera, t); return C.app(C.mul(v, w(L)), pt || L.center || [0, 0, 0]); },
      dofBlur(L, t) {
        const A = self.dof.amount(t), f = self.dof.focus(t); if (!A) return 0;
        const w = world(t), W = w(L), v = C.viewOf(L2 => w(L2), self.camera, t);
        const p = C.app(C.mul(v, W), L.center || [0, 0, 0]), z = p[2]; if (z <= 1) return 0;
        const coc = Math.min(self.dof.max || 40, A * Math.abs(z - f) / z);           // screen px
        const sx = Math.hypot(W[0], W[4], W[8]);                                     // layer px -> world px
        return coc / Math.max(1e-3, self.zoom * sx / z);                              // in layer px (AE blurs in layer space)
      }
    };
  }
  // ------------------------------------------------------------ export
  toData(assetRoot) {
    const T0 = this.T0, T1 = this.T1;
    const out = { fps: FPS, T0, title: this.title, dur: +(T1 - T0).toFixed(5), zoom: this.zoom, assets: this.assets, markers: this.markers.map(m => [+(m[0] - T0).toFixed(4), m[1]]), layers: [] };
    const ct = t => Math.round((t - T0) * FPS) / FPS;
    for (const L of this.L) {
      const o = { id: L.id, type: L.type, name: L.name, three: L.three, parent: L.parent, in: +Math.max(0, ct(L.in)).toFixed(5), out: +Math.min(T1 - T0, ct(L.out)).toFixed(5), mb: L.mb, props: {} };
      if (L.tf) o.tf = Object.assign({}, L.tf, { start: +(L.tf.start - T0).toFixed(5) });
      for (const k of ['src', 'box', 'font', 'fsize', 'just', 'track', 'color', 'pts', 'closed', 'blend', 'clipT', 'feather', 'shape', 'leading', 'circ']) if (L[k] !== undefined) o[k] = L[k];
      for (const p in L.props) {
        const P = L.props[p];
        if (P.rows) {
          const rows = []; let last = -1;
          for (const r of P.rows) { const t = ct(r[0]); if (t <= last) { if (!P.baked && JSON.stringify(r3(r[1])) !== JSON.stringify(rows[rows.length - 1][1])) throw new Error(L.name + '.' + p + ': two keys on one frame (' + (t + T0).toFixed(3) + ')'); rows[rows.length - 1] = [t, r3(r[1]), r[2], r[3], !!r[4]]; continue; } rows.push([t, r3(r[1]), r[2], r[3], !!r[4]]); last = t; }
          o.props[p] = { k: rows };
        } else o.props[p] = { v: r3(P.v) };
      }
      out.layers.push(o);
    }
    return out;
  }
}
const r3 = v => typeof v === 'number' ? +v.toFixed(3) : Array.isArray(v) ? v.map(r3) : v;

// keep only the samples where linear interpolation would miss by more than tol
function thin(rows, tol) {
  if (rows.length < 3) return rows;
  const out = [rows[0]];
  let a = 0;
  const vec = v => Array.isArray(v) ? v : [v];
  for (let i = 2; i < rows.length; i++) {
    const A = rows[a], B = rows[i];
    let bad = false;
    for (let j = a + 1; j < i && !bad; j++) {
      const u = (rows[j][0] - A[0]) / (B[0] - A[0]), va = vec(A[1]), vb = vec(B[1]), vj = vec(rows[j][1]);
      for (let d = 0; d < va.length; d++) if (Math.abs(va[d] + (vb[d] - va[d]) * u - vj[d]) > tol) { bad = true; break; }
    }
    if (bad) { out.push(rows[i - 1]); a = i - 1; }
  }
  out.push(rows[rows.length - 1]);
  return out;
}

module.exports = { Film, Layer, EZ, FPS, T0, T1, thin, C };
