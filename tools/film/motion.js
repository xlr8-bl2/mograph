// Motion quality: smoothness and overlapping motion, for every scene.
//
// Why: an eased After Effects key has speed 0 (temporal ease, speed 0), so two eased moves chained in the same
// direction make the layer stop dead between them - a hitch the eye reads as "not smooth". And hand-placed
// overshoot keys (overshoot, settle, rest) all start and stop at speed 0 too, so they look mechanical next to a
// real spring. These helpers bake curves instead (still keyframes in AE, no expressions):
//   glide   - move through several values with continuous speed (no stops between them)
//   spring  - land on a value like a damped spring: it overshoots and settles with decaying wobble
//   overlap - the same move on several layers, each a little after the one before (leader first, the rest drag)
//   follow  - secondary motion: a layer trails another layer's move with a delay and its own spring
//   checkSmooth - after finalise: lists every hitch (a stop between two same-direction moves) and speed jump
'use strict';
const CORE = require('./core');

const isA = v => Array.isArray(v);
const map2 = (a, b, f) => isA(a) ? a.map((x, i) => f(x, b[i])) : f(a, b);

// damped spring step response, 0 -> 1 (critically damped at damp 1, wobbly below). freq in Hz.
function springU(u, freq, damp) {
  const w = 2 * Math.PI * freq;
  if (u <= 0) return 0;
  if (damp >= 1) return 1 - (1 + w * u) * Math.exp(-w * u);
  const wd = w * Math.sqrt(1 - damp * damp);
  return 1 - Math.exp(-damp * w * u) * (Math.cos(wd * u) + (damp * w / wd) * Math.sin(wd * u));
}

// spring(L, 'scale', t, from, to, { freq: 2.2, damp: 0.45, dur }) - dur: when it is baked to rest (auto)
function spring(L, p, t, from, to, o = {}) {
  const freq = o.freq || 2.2, damp = o.damp === undefined ? 0.45 : o.damp;
  const dur = o.dur || Math.min(2.5, 4.6 / (damp * 2 * Math.PI * freq));
  const fn = s => { const u = springU(s - t, freq, damp); return map2(from, to, (a, b) => a + (b - a) * u); };
  return bakeAfter(L, p, fn, t, t + dur, o.tol);
}

// glide(L, 'pos', [[t0, v0], [t1, v1], ...], { v0, v1 }) - one smooth curve through timed values (Catmull-Rom
// tangents, cubic Hermite): speed is continuous everywhere; it only comes to rest at the two ends (unless v0/v1)
function glide(L, p, pts, o = {}) {
  const fn = curve(pts, o.v0, o.v1);
  return bakeAfter(L, p, fn, pts[0][0], pts[pts.length - 1][0], o.tol);
}
function curve(pts, v0, v1) {
  const n = pts.length, A = isA(pts[0][1]), V = pts.map(q => A ? q[1] : [q[1]]), D = V[0].length;
  const z = V[0].map(() => 0), wrap = v => v === undefined ? z : (A ? v : [v]);
  const tan = pts.map((q, i) => i === 0 ? wrap(v0) : i === n - 1 ? wrap(v1) : V[i].map((_, d) => (V[i + 1][d] - V[i - 1][d]) / (pts[i + 1][0] - pts[i - 1][0])));
  return t => {
    if (t <= pts[0][0]) return A ? V[0] : V[0][0];
    if (t >= pts[n - 1][0]) return A ? V[n - 1] : V[n - 1][0];
    let i = 0; while (pts[i + 1][0] < t) i++;
    const h = pts[i + 1][0] - pts[i][0], u = (t - pts[i][0]) / h, u2 = u * u, u3 = u2 * u;
    const r = []; for (let d = 0; d < D; d++) r.push((2 * u3 - 3 * u2 + 1) * V[i][d] + (u3 - 2 * u2 + u) * h * tan[i][d] + (-2 * u3 + 3 * u2) * V[i + 1][d] + (u3 - u2) * h * tan[i + 1][d]);
    return A ? r : r[0];
  };
}

// overlap([L1, L2, ...], 'pos', t, from(i), to(i), { gap: 0.06, freq, damp }) - leader first, the rest drag behind
function overlap(Ls, p, t, from, to, o = {}) {
  const gap = o.gap === undefined ? 0.06 : o.gap;
  Ls.forEach((L, i) => spring(L, p, t + gap * i, typeof from === 'function' ? from(i) : from, typeof to === 'function' ? to(i) : to,
    Object.assign({}, o, { damp: (o.damp === undefined ? 0.45 : o.damp) + 0.04 * i })));   // the tail settles a little softer
}

// follow(L, 'pos', leaderFn, t0, t1, { delay: 0.08, freq: 3, damp: 0.6, offset }) - L trails a moving value:
// it chases the leader's position from `delay` s ago through a spring, so it drags and overshoots on stops
function follow(L, p, lead, t0, t1, o = {}) {
  const delay = o.delay === undefined ? 0.08 : o.delay, freq = o.freq || 3, damp = o.damp === undefined ? 0.6 : o.damp;
  const dt = 1 / 240, w = 2 * Math.PI * freq, off = o.offset;
  let x = lead(t0 - delay), v = isA(x) ? x.map(() => 0) : 0;
  const S = []; for (let t = t0; t <= t1 + 1e-9; t += dt) {      // integrate a spring towards the delayed target
    const g = lead(t - delay);
    v = map2(v, map2(g, x, (a, b) => a - b), (vv, e) => vv + (w * w * e - 2 * damp * w * vv) * dt);
    x = map2(x, v, (a, b) => a + b * dt);
    S.push([t, off ? map2(x, off, (a, b) => a + b) : x]);
  }
  const fn = t => { const i = Math.min(S.length - 1, Math.max(0, Math.round((t - t0) / dt))); return S[i][1]; };
  return bakeAfter(L, p, fn, t0, t1, o.tol);
}

// a baked stretch [a, b]: keys the layer already had before a are folded in (the engine bakes a whole property);
// a key after a on the same property is a mistake (it would be lost), so it throws
function bakeAfter(L, p, fn, a, b, tol) {
  const P = L.props[p];
  let before = null, t0 = a;
  if (P && P.k && P.k.length) {
    if (P.k[P.k.length - 1].t > a + 1e-6) throw new Error(L.name + '.' + p + ': keys after ' + a + ' would be lost under a baked move');
    const rows = L.film.rowsOf(P, L.name + '.' + p); before = t => CORE.val({ k: rows }, t); t0 = Math.min(P.k[0].t, a);
  } else if (P && P.baked) { if (P.t1 > a + 1e-6) throw new Error(L.name + '.' + p + ': two baked moves overlap at ' + a); before = P.fn; t0 = P.t0; }
  else if (P && P.v !== undefined) { const v0 = P.v; before = () => v0; }
  L.bake(p, t => (t < a && before) ? before(t) : fn(Math.min(b, t)), t0, b, tol === undefined ? 0.02 : tol);
  return L;
}

// ---------------------------------------------------------------- the smoothness check
// after F.finalise(): every keyed (not baked) property, every interior key. A hitch = the key is eased (speed 0)
// but the value keeps going the same way on both sides; a jump = linear on both sides with the speed changing
// by more than 2x. Returns [{ layer, prop, t, kind }]; T0 = the film's start (keys are in VO seconds here).
function checkSmooth(F, o = {}) {
  const out = [], minMove = o.minMove || 0.5;
  for (const L of F.L) for (const p in L.props) {
    const P = L.props[p]; if (!P.rows || P.baked || P.rows.length < 3) continue;
    if (['op', 'fill', 'tr', 'mask', 'trim', 'trimS', 'blur', 'text'].includes(p) && !o.all) continue;   // opacity, colour... may stop
    const R = P.rows;
    for (let i = 1; i < R.length - 1; i++) {
      const a = R[i - 1], b = R[i], c = R[i + 1];
      if (b[4] || a[4] || typeof b[1] === 'string') continue;
      const d1 = map2(b[1], a[1], (x, y) => x - y), d2 = map2(c[1], b[1], (x, y) => x - y);
      const m1 = Math.hypot(...[].concat(d1)), m2 = Math.hypot(...[].concat(d2));
      if (m1 < minMove || m2 < minMove) continue;
      const cos = [].concat(d1).reduce((s, x, k) => s + x * [].concat(d2)[k], 0) / (m1 * m2);
      const eased = (b[2] || 0) > 0 || (b[3] || 0) > 0;
      if (eased && cos > 0.5 && c[0] - a[0] < 2.5) out.push({ layer: L.name, prop: p, t: +b[0].toFixed(3), kind: 'hitch (stops between two moves the same way)' });
      if (!eased && !(a[3] || 0) && !(c[2] || 0)) {
        const s1 = m1 / (b[0] - a[0]), s2 = m2 / (c[0] - b[0]);
        if (Math.max(s1, s2) / Math.max(1e-6, Math.min(s1, s2)) > 2 && cos > 0.5) out.push({ layer: L.name, prop: p, t: +b[0].toFixed(3), kind: 'speed jump' });
      }
    }
  }
  return out;
}

module.exports = { spring, springU, glide, curve, overlap, follow, checkSmooth };
