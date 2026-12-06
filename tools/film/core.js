// Shared maths for the Markpedia film: runs in Node (baking, depth of field) and in the browser preview.
// Conventions are After Effects': y down, z away from the viewer, rotation matrices right-handed in that frame
// (positive Z rotation is clockwise on screen). A layer may rotate about ONE axis only (the engine enforces it),
// so the order of rotations never matters; compound turns go through parent nulls.
(function (root) {
  'use strict';
  // ---------------------------------------------------------------- easing (AE temporal ease, speed 0)
  // out influence o on the leaving key, in influence i on the arriving key -> value curve (0..1)
  const BZ = {};
  function bez(o, i) {
    const key = o + ',' + i; if (BZ[key]) return BZ[key];
    const x1 = o, x2 = 1 - i;
    const f = t => {
      if (t <= 0) return 0; if (t >= 1) return 1;
      let lo = 0, hi = 1, u = t;
      for (let k = 0; k < 40; k++) { u = (lo + hi) / 2; const x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u; if (x < t) lo = u; else hi = u; }
      return 3 * (1 - u) * u * u + u * u * u;
    };
    return (BZ[key] = f);
  }
  // rows: [t, v, inInfluence, outInfluence, hold] (lib.jsx's K format, comp seconds). 0/0 = linear.
  function lerpV(a, b, u) { if (typeof a === 'number') return a + (b - a) * u; const r = []; for (let k = 0; k < a.length; k++) r.push(a[k] + (b[k] - a[k]) * u); return r; }
  function evalRows(rows, t) {
    if (!rows.length) return undefined;
    if (t <= rows[0][0]) return rows[0][1];
    const n = rows.length; if (t >= rows[n - 1][0]) return rows[n - 1][1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m][0] <= t) lo = m; else hi = m; }
    const A = rows[lo], B = rows[hi];
    if (A[4]) return A[1];
    if (typeof A[1] === 'string') return A[1];
    const u = (t - A[0]) / (B[0] - A[0]);
    const o = A[3] || 0, i = B[2] || 0;
    const p = (o === 0 && i === 0) ? u : bez(o / 100, i / 100)(u);
    return lerpV(A[1], B[1], p);
  }
  function val(p, t) { return p && p.k ? evalRows(p.k, t) : (p && p.v !== undefined ? p.v : p); }

  // ---------------------------------------------------------------- 4x4 matrices (row-major, column vectors)
  const I4 = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  function mul(a, b) { const r = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[i * 4 + k] * b[k * 4 + j]; r[i * 4 + j] = s; } return r; }
  const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z || 0, 0, 0, 0, 1];
  const Sc = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const rad = d => d * Math.PI / 180;
  function Rx(d) { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1]; }
  function Ry(d) { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]; }
  function Rz(d) { const c = Math.cos(rad(d)), s = Math.sin(rad(d)); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function app(m, p) { const x = p[0], y = p[1], z = p[2] || 0; return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11], m[12] * x + m[13] * y + m[14] * z + m[15]]; }
  function inv(m) {   // general 4x4 inverse
    const a = m, r = new Array(16);
    r[0] = a[5] * a[10] * a[15] - a[5] * a[11] * a[14] - a[9] * a[6] * a[15] + a[9] * a[7] * a[14] + a[13] * a[6] * a[11] - a[13] * a[7] * a[10];
    r[4] = -a[4] * a[10] * a[15] + a[4] * a[11] * a[14] + a[8] * a[6] * a[15] - a[8] * a[7] * a[14] - a[12] * a[6] * a[11] + a[12] * a[7] * a[10];
    r[8] = a[4] * a[9] * a[15] - a[4] * a[11] * a[13] - a[8] * a[5] * a[15] + a[8] * a[7] * a[13] + a[12] * a[5] * a[11] - a[12] * a[7] * a[9];
    r[12] = -a[4] * a[9] * a[14] + a[4] * a[10] * a[13] + a[8] * a[5] * a[14] - a[8] * a[6] * a[13] - a[12] * a[5] * a[10] + a[12] * a[6] * a[9];
    r[1] = -a[1] * a[10] * a[15] + a[1] * a[11] * a[14] + a[9] * a[2] * a[15] - a[9] * a[3] * a[14] - a[13] * a[2] * a[11] + a[13] * a[3] * a[10];
    r[5] = a[0] * a[10] * a[15] - a[0] * a[11] * a[14] - a[8] * a[2] * a[15] + a[8] * a[3] * a[14] + a[12] * a[2] * a[11] - a[12] * a[3] * a[10];
    r[9] = -a[0] * a[9] * a[15] + a[0] * a[11] * a[13] + a[8] * a[1] * a[15] - a[8] * a[3] * a[13] - a[12] * a[1] * a[11] + a[12] * a[3] * a[9];
    r[13] = a[0] * a[9] * a[14] - a[0] * a[10] * a[13] - a[8] * a[1] * a[14] + a[8] * a[2] * a[13] + a[12] * a[1] * a[10] - a[12] * a[2] * a[9];
    r[2] = a[1] * a[6] * a[15] - a[1] * a[7] * a[14] - a[5] * a[2] * a[15] + a[5] * a[3] * a[14] + a[13] * a[2] * a[7] - a[13] * a[3] * a[6];
    r[6] = -a[0] * a[6] * a[15] + a[0] * a[7] * a[14] + a[4] * a[2] * a[15] - a[4] * a[3] * a[14] - a[12] * a[2] * a[7] + a[12] * a[3] * a[6];
    r[10] = a[0] * a[5] * a[15] - a[0] * a[7] * a[13] - a[4] * a[1] * a[15] + a[4] * a[3] * a[13] + a[12] * a[1] * a[7] - a[12] * a[3] * a[5];
    r[14] = -a[0] * a[5] * a[14] + a[0] * a[6] * a[13] + a[4] * a[1] * a[14] - a[4] * a[2] * a[13] - a[12] * a[1] * a[6] + a[12] * a[2] * a[5];
    r[3] = -a[1] * a[6] * a[11] + a[1] * a[7] * a[10] + a[5] * a[2] * a[11] - a[5] * a[3] * a[10] - a[9] * a[2] * a[7] + a[9] * a[3] * a[6];
    r[7] = a[0] * a[6] * a[11] - a[0] * a[7] * a[10] - a[4] * a[2] * a[11] + a[4] * a[3] * a[10] + a[8] * a[2] * a[7] - a[8] * a[3] * a[6];
    r[11] = -a[0] * a[5] * a[11] + a[0] * a[7] * a[9] + a[4] * a[1] * a[11] - a[4] * a[3] * a[9] - a[8] * a[1] * a[7] + a[8] * a[3] * a[5];
    r[15] = a[0] * a[5] * a[10] - a[0] * a[6] * a[9] - a[4] * a[1] * a[10] + a[4] * a[2] * a[9] + a[8] * a[1] * a[6] - a[8] * a[2] * a[5];
    let det = a[0] * r[0] + a[1] * r[4] + a[2] * r[8] + a[3] * r[12]; det = 1 / det;
    for (let k = 0; k < 16; k++) r[k] *= det; return r;
  }

  // ---------------------------------------------------------------- layers
  // local matrix of a layer at time t: T(pos) * R * S * T(-anchor). 2D layers live in comp space (z = 0).
  function local(L, t) {
    const p = val(L.props.pos, t) || [0, 0, 0], a = val(L.props.anchor, t) || [0, 0, 0], s = val(L.props.scale, t) || [100, 100, 100];
    let m = T(p[0], p[1], L.three ? (p[2] || 0) : 0);
    const rx = val(L.props.rx, t), ry = val(L.props.ry, t), rz = val(L.props.rz, t);
    if (rx) m = mul(m, Rx(rx)); if (ry) m = mul(m, Ry(ry)); if (rz) m = mul(m, Rz(rz));
    m = mul(m, Sc(s[0] / 100, s[1] / 100, L.three ? (s[2] === undefined ? 100 : s[2]) / 100 : 1));
    return mul(m, T(-a[0], -a[1], L.three ? -(a[2] || 0) : 0));
  }
  function makeWorld(byId) {
    const memo = {};
    return function world(L, t) {
      const key = L.id + '@' + t; if (memo[key]) return memo[key];
      let m = local(L, t);
      if (L.parent) m = mul(world(byId[L.parent], t), m);
      return (memo[key] = m);
    };
  }
  // the camera: one-node AE camera, looking down its local +z. View = inverse of its world matrix (no scale on cameras).
  function viewOf(world, cam, t) { return inv(world(cam, t)); }
  // camera space -> homogeneous screen (CSS matrix3d form): X = cx*z + zoom*x, Y = cy*z + zoom*y, W = z
  function projM(zoom, cx, cy) { return [zoom, 0, cx, 0, 0, zoom, cy, 0, 0, 0, 1, 0, 0, 0, 1, 0]; }

  const CORE = { bez, evalRows, val, lerpV, I4, mul, T, Sc, Rx, Ry, Rz, app, inv, local, makeWorld, viewOf, projM };
  if (typeof module !== 'undefined' && module.exports) module.exports = CORE; else root.CORE = CORE;
})(this);
