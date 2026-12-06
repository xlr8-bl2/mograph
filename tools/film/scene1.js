// Scene 1 of the Markpedia film: VO 21.48 -> 52.37 ("Markpedia connects ..." to the end of "... in one platform").
// One continuous camera move through a 3D world. Every element enters and leaves through a Gaussian blur.
// node tools/film/scene1.js  -> returns the Film (module) or writes scene1.json (CLI)
'use strict';
const fs = require('fs'), path = require('path');
const { Film, C } = require('./engine');

const ROOT = path.join(__dirname, '..', '..');
const FILMDIR = path.join(ROOT, 'animations', 'Markpedia', 'film');
const T0 = 1289 / 60, T1 = 3142 / 60;            // 21.483 -> 52.367
const ONEP0 = 2764 / 60;                          // 46.067: the one-platform beat starts (its own comp, 6.3 s)

const RED = [0.784, 0.063, 0.18], NAVY = [0, 0.141, 0.294], GROUND = [0.953, 0.961, 0.98];

// ---------------------------------------------------------------- small maths
const lerp = (a, b, u) => a + (b - a) * u;
const lerpV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const ez = (o, i) => C.bez(o / 100, i / 100);
const H = ez(75, 90), O = ez(12, 88), IN = ez(85, 12);
// smooth curve through timed waypoints (Catmull-Rom tangents; 'stop' = zero velocity there). Nothing ever stops
// between waypoints, so the camera is always travelling.
function spline(pts) {
  const n = pts.length, isA = Array.isArray(pts[0][1]);
  const V = pts.map(p => isA ? p[1] : [p[1]]);
  const tan = pts.map((p, i) => {
    if (p[2] === 'stop' || i === 0 || i === n - 1) return V[0].map(() => 0);
    return V[i].map((_, d) => (V[i + 1][d] - V[i - 1][d]) / (pts[i + 1][0] - pts[i - 1][0]));
  });
  return t => {
    let i = 0; if (t <= pts[0][0]) return isA ? V[0].slice() : V[0][0];
    if (t >= pts[n - 1][0]) return isA ? V[n - 1].slice() : V[n - 1][0];
    while (pts[i + 1][0] < t) i++;
    const t0 = pts[i][0], t1 = pts[i + 1][0], h = t1 - t0, u = (t - t0) / h;
    const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
    const r = V[i].map((a, d) => h00 * a + h10 * h * tan[i][d] + h01 * V[i + 1][d] + h11 * h * tan[i + 1][d]);
    return isA ? r : r[0];
  };
}
function smoothPath(ctrl, n) {   // Catmull-Rom through control points -> n points
  const out = [];
  for (let k = 0; k <= n; k++) {
    const g = k / n * (ctrl.length - 1), i = Math.min(ctrl.length - 2, Math.floor(g)), u = g - i;
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    out.push(p1.map((_, d) => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u * u + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u * u * u)));
  }
  return out;
}
function arcAt(pts, s) {        // point at fraction s of the polyline's length
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(...pts[i].map((v, d) => v - pts[i - 1][d])));
  const tot = L[L.length - 1], x = cl(s, 0, 1) * tot; let i = 1; while (i < L.length - 1 && L[i] < x) i++;
  const u = (x - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return lerpV(pts[i - 1], pts[i], u);
}

function build() {
  const F = new Film({ T0, T1, title: 'Markpedia - Scene 1 (21.48-52.37)' });
  // ---------------------------------------------------------------- assets
  const man = f => JSON.parse(fs.readFileSync(path.join(FILMDIR, f), 'utf8'));
  const mp = man('manifest_photos.json'), ma = man('manifest_art.json').items;
  const AF = man('manifest_art.json').africa;
  for (const [k, v] of Object.entries(mp)) F.asset(k, { file: 'film/' + v.file, w: v.w, h: v.h, type: 'image' });
  for (const [k, v] of Object.entries(ma)) F.asset(k, { file: 'film/' + v.file, w: v.w, h: v.h, type: 'image' });
  const P1 = { tap: [900, 880], stuck: [695, 695], office: [556, 564], city0: [781, 769], factory: 0, city4: 0, city5: 0, city7: 0 };
  for (const k of Object.keys(P1)) {
    const sz = P1[k] || require('child_process').execSync(`python3 -c "from PIL import Image;print(*Image.open('${path.join(FILMDIR, 'p1_' + k + '.jpg')}').size)"`).toString().trim().split(' ').map(Number);
    F.asset('p1_' + k, { file: 'film/p1_' + k + '.jpg', w: sz[0], h: sz[1], type: 'image' });
  }
  F.asset('p1_plate', { file: 'film/p1_plate.png', w: 1920, h: 1080, type: 'image' });
  F.asset('p1_investment', { file: 'film/p1_investment.png', w: 505, h: 95, type: 'image' });
  F.asset('clip_handshake', { file: 'film/clip_handshake.mp4', w: 1920, h: 1080, type: 'video' });
  F.asset('onep', { w: 1920, h: 1080, type: 'precomp' });
  // the storefront in pieces (tools/film/prep_store.py): it builds on screen like the dashboard does
  const SP = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'animations', 'Markpedia', 'film', 'store_pieces.json'), 'utf8'));
  F.asset('ui_store_base', { file: 'film/ui_store_base.jpg', w: 1920, h: 1080, type: 'image' });
  for (const [k, b] of Object.entries(SP)) F.asset('ui_store_' + k, { file: 'film/ui_store_' + k + '.png', w: b[2] - b[0], h: b[3] - b[1], type: 'image' });
  F.asset('badge_verified', { file: 'film/badge_verified.png', w: 200, h: 200, type: 'image' });
  F.asset('bg_dots', { file: 'film/bg_dots.png', w: 2400, h: 2400, type: 'image' });
  for (const k of ['bg_orb', 'bg_orb_blue', 'bg_orb_pink']) F.asset(k, { file: 'film/' + k + '.png', w: 400, h: 400, type: 'image' });

  // ---------------------------------------------------------------- the camera: one path through the world
  const MAP = [5600, 1150, 7700];                       // Africa map centre (lying flat on the floor)
  const MAPT = [5420, 1150, 7700];                      // where the camera looks on the map
  const ONEP = [5480, 560, 9300];                       // the one-platform plane, standing just beyond the map's far edge: the camera tilts up onto it
  const HERO = [1469, 363, 4300], STORE = [1469, 363, 6200], CAR = [1469, 400, 5650], MEET = [3150, 430, 5950];
  // One deliberate camera move per beat. F (88/93): leaves and lands very softly, covers the ground fast in between, so
  // the camera feels quicker and smoother in the same time; FP the symmetric version for pushes; S a slow soft push.
  // Each move starts where the last one lands; a slow linear drift on its own null keeps the camera alive between.
  const WP = [ // t, target, yaw, pitch, dist, ease arriving here
    [T0, [960, 540, 0], 0, 0, 2666.7],
    [23.9, [760, 590, 0], 14, -4, 3650, 'F'],                          // pull back, turn onto the suppliers
    [25.75, [2650, 585, 0], -15, -3, 3150, 'F'],                       // follow the line across to the buyers
    [29.2, [1700, 520, 4950], -1.5, -0.5, 4000, 'FP'],                  // fly through the buyers into the page
    [29.95, HERO, 0, 0, 2300, 'F'],                                    // centred on the banner as it becomes the handshake
    [30.8, HERO, 0, 0, 2200, 'S'],                                     // a slow push while it plays, full frame
    [31.8, STORE, 0, 0, 2666.7, 'FP'],                                  // dive through to the storefront
    [32.5, STORE, 0, 0, 2560, 'S'],                                    // centred while it builds, a slow push
    [33.45, [1640, 380, 5800], 5, -3, 3050, 'F'],                      // the carousel
    [35.05, [3000, 430, 5950], -14, -2, 2650, 'F'],                    // round to the meeting
    [36.4, [3230, 430, 5950], -19, -2, 2500, 'S'],                     // settle in on the bubbles
    [37.85, [4250, 480, 6100], -7, -2, 2450, 'F'],                     // overseas offices, centred as it stands
    [39.3, [5350, 490, 6100], -1, -2, 2450, 'FP'],                      // sales teams, centred as it stands
    [40.45, [6450, 500, 6100], 5, -2, 2450, 'FP'],                      // distribution networks
    [42.25, MAPT, 2, -48, 2650, 'F'],                                  // tilt down onto Africa
    [44.95, [MAPT[0] + 120, MAPT[1], MAPT[2] + 60], 17, -41, 2350, 'S'],// slow orbit over the map
    [ONEP0, ONEP, 0, 0, 2666.7, 'F'],                                  // tilt up off the map onto one platform, land full frame
  ];
  const EZN = { H: [75, 90], P: [74, 74], W: [62, 29], S: [50, 50], G: [22, 72], F: [88, 93], FP: [86, 86] };
  const chan = get => t => {                     // the same curve After Effects draws between these keys
    if (t <= WP[0][0]) return get(WP[0]); const n = WP.length; if (t >= WP[n - 1][0]) return get(WP[n - 1]);
    let i = 0; while (WP[i + 1][0] < t) i++;
    const e = EZN[WP[i + 1][5]], u = C.bez(e[0] / 100, e[1] / 100)((t - WP[i][0]) / (WP[i + 1][0] - WP[i][0]));
    const a = get(WP[i]), b = get(WP[i + 1]);
    return Array.isArray(a) ? a.map((v, d) => v + (b[d] - v) * u) : a + (b - a) * u;
  };
  const tgtF = chan(w => w[1]), yawF = chan(w => w[2]), pitF = chan(w => w[3]), distF = chan(w => w[4]);
  const drift = F.add({ type: 'null', name: 'CAM drift (never stops)' });
  drift.key('pos', T0, [0, 0, 0]).key('pos', 44.95, [36, -10, -60], 'lin').key('pos', ONEP0, [0, 0, 0], 'H');
  const tgt = F.add({ type: 'null', name: 'CAM target', parent: drift });
  const yaw = F.add({ type: 'null', name: 'CAM yaw', parent: tgt });
  const pit = F.add({ type: 'null', name: 'CAM pitch', parent: yaw });
  const cam = F.add({ type: 'camera', name: 'Camera', parent: pit, mb: false });
  WP.forEach(w => {
    const ez = w[5] || 'H';
    tgt.key('pos', w[0], w[1], ez); yaw.key('ry', w[0], w[2], ez); pit.key('rx', w[0], w[3], ez); cam.key('pos', w[0], [0, 0, -w[4]], ez);
  });
  F.camera = cam;
  F.dof = {
    amount: t => 11 * H(cl((t - 21.75) / 0.6, 0, 1)) * (1 - H(cl((t - 45.6) / 0.45, 0, 1))),
    focus: t => distF(t), max: 30
  };

  // ---------------------------------------------------------------- helpers
  const S3 = s => [s, s, s];
  const add = o => F.add(o);
  // arrive through a Gaussian blur: blur b -> 0, opacity 0 -> 100, scale k*s -> s (ease out)
  function blurIn(L, t, s, o = {}) {
    const d = o.d || 0.55, b = o.b === undefined ? 26 : o.b, k = o.k === undefined ? 0.72 : o.k;
    L.key('op', t, 0, 'hold').key('op', t + d * 0.45, 100, 'S');
    L.key('blur', t, b, 'hold').key('blur', t + d, 0, 'O');
    if (s !== null) L.key('scale', t, S3(s * k), 'hold').key('scale', t + d, S3(s), 'O');
    return L;
  }
  // leave through a Gaussian blur
  function blurOut(L, t, s, o = {}) {
    const d = o.d || 0.45, b = o.b === undefined ? 30 : o.b;
    L.key('op', t, 100).key('op', t + d, 0, 'I');
    L.key('blur', t, 0).key('blur', t + d, b, 'I');
    if (s !== null && o.k !== undefined) L.key('scale', t, S3(s)).key('scale', t + d, S3(s * o.k), 'I');
    return L;
  }
  const img = (src, name, pos, s, o = {}) => add(Object.assign({ type: 'image', src, name, pos, scale: S3(s) }, o));
  // a billboard: a null that turns with the camera's yaw, the layer under it tilts with its pitch (faces the lens)
  function billboard(name, pos, t0, t1) {
    return add({ type: 'null', name: name + ' (faces camera)', pos }).bake('ry', yawF, t0, t1, 0.05).span(t0, t1);
  }

  // ================================================================ 2D ground: Part 1's plate becomes the brand ground
  add({ type: 'rect', name: 'Ground', three: false, pos: [960, 540], size: [1920, 1080], fill: GROUND, mb: false });
  const wander = (ax, ay, px, py, ph) => t => [960 + ax * Math.sin((t - T0) * px + ph), 540 + ay * Math.cos((t - T0) * py + ph)];
  const blobs = [['blob_blue', [-520, -260], 175, 62], ['blob_pink', [560, 330], 150, 48], ['blob_lilac', [420, -380], 160, 70], ['blob_blue', [-360, 420], 120, 40]];
  blobs.forEach(([src, off, s, op], i) => {
    const L = add({ type: 'image', src, name: 'Glow ' + (i + 1), three: false, scale: [s, s], op, mb: false });
    const d = wander(70 + 20 * i, 50, 0.21 + 0.04 * i, 0.17 + 0.05 * i, i * 1.7);
    L.bake('pos', t => { const p = d(t); return [p[0] + off[0] - 960 + 960, p[1] + off[1]]; }, T0, T1, 0.5);
  });
  const plate = add({ type: 'image', src: 'p1_plate', name: 'Part 1 plate (clean)', three: false, pos: [960, 540], mb: false }).span(T0, 22.4);
  plate.key('op', 21.62, 100).key('op', 22.3, 0, 'S');

  // ================================================================ 21.48 Part 1's ring keeps spiralling into the logo
  const inv = img('p1_investment', '"Investment?" (Part 1)', [957.5, 539.5, 0], 100, { dof: false }).span(T0, 21.8);
  inv.key('scale', T0, S3(100)).key('scale', 21.72, S3(58), 'I');
  inv.key('blur', T0, 0).key('blur', 21.72, 34, 'I');
  inv.key('op', 21.56, 100).key('op', 21.72, 0, 'S');
  const BOX = { tap: [647, 175, 218, 213], stuck: [963, 181, 132, 132], office: [1215, 279, 139, 141], city0: [495, 405, 125, 123], factory: [1295, 527, 143, 141], city4: [578, 651, 123, 125], city5: [828, 750, 134, 133], city7: [1096, 710, 147, 143] };
  const RC = [962, 532], RY = 0.716, DUR = 0.25;
  for (const [k, b] of Object.entries(BOX)) {
    const a = F.assets['p1_' + k], s0 = b[2] / a.w * 100;
    const cx = b[0] + b[2] / 2 - RC[0], cy = (b[1] + b[3] / 2 - RC[1]) / RY;
    const r0 = Math.hypot(cx, cy), a0 = Math.atan2(cy, cx);
    const L = img('p1_' + k, 'Part 1 photo ' + k, [0, 0, 0], s0, { dof: false }).span(T0, T0 + DUR + 0.02);
    const u = t => cl((t - T0) / DUR, 0, 1);
    L.bake('pos', t => {
      const s = t - T0, th = a0 + (80 * s + 0.5 * 1500 * s * s) * Math.PI / 180, q = u(t), r = r0 * (1 - (0.75 * q + 0.25 * q * q));
      return [RC[0] + r * Math.cos(th), RC[1] + RY * r * Math.sin(th), 260 * q * q];
    }, T0, T0 + DUR, 0.3);
    L.bake('scale', t => S3(s0 * (1 - 0.7 * u(t) * u(t))), T0, T0 + DUR, 0.05);
    L.bake('blur', t => 22 * u(t) * u(t), T0, T0 + DUR, 0.2);
    L.key('op', T0 + DUR * 0.55, 100).key('op', T0 + DUR, 0, 'S');
  }

  // ================================================================ 21.6 the Markpedia badge forms where the ring collapsed
  const LOGO = [960, 540, 0];
  const badge = img('logo_badge', 'Markpedia badge', LOGO, 100).span(21.6, 29.0);
  badge.key('op', 21.6, 0, 'hold').key('op', 21.74, 100, 'S');
  badge.key('blur', 21.6, 30, 'hold').key('blur', 22.0, 0, 'O');
  badge.key('scale', 21.6, S3(30), 'hold').key('scale', 22.05, S3(84), 'O').key('scale', 23.9, S3(78), 'S');
  // 27.0 -> 28.8 it flies ahead of the camera into the header logo of the marketplace page
  const PAGE = [1730, 560, 5000], HDR = [PAGE[0] - 1600 + 560, PAGE[1] - 900 + 176, PAGE[2] - 4];
  badge.key('pos', 26.9, LOGO).key('pos', 28.75, HDR, 'C');
  badge.key('scale', 26.9, S3(78)).key('scale', 28.75, S3(23), 'C');
  badge.key('op', 28.55, 100).key('op', 28.85, 0, 'S');

  // emphasis rings on a photo circle, in a clean version of the photo's own main colour: a thin ring draws itself
  // around the photo and one pulse ring opens outward and fades as it lands. Children of the photo (they travel with it).
  const RINGC = { c_supplier: [0.88, 0.488, 0.334], c_factory: [0.88, 0.502, 0.334], c_qc: [0.88, 0.753, 0.334], c_shenzhen: [0.334, 0.583, 0.88],
    c_buyer: [0.88, 0.498, 0.334], c_woman: [0.88, 0.502, 0.334], c_shoppers: [0.88, 0.26, 0.407], c_lagos: [0.334, 0.725, 0.88] };
  function accent(L, src, px, t, t1) {
    const k = 800 / px, col = RINGC[src], R0 = 400 + 30 * k;                 // layer px of the photo (800 across)
    const circ = []; for (let a = 0; a <= 64; a++) { const u = a / 64 * 2 * Math.PI - Math.PI / 2; circ.push([400 + R0 * Math.cos(u), 400 + R0 * Math.sin(u)]); }
    const ring = add({ type: 'path', name: src + ' accent ring', parent: L, pts: circ, closed: false, stroke: col, sw: 4 * k, trim: 0, pos: [0, 0, 2] }).span(t, t1);
    ring.key('trim', t + 0.3, 0, 'hold').key('trim', t + 1.1, 100, 'H');
    ring.key('rz', t + 0.3, -40, 'lin').key('rz', t1, 30, 'lin');
    ring.set('anchor', [400, 400, 0]); ring.set('pos', [400, 400, 2]);
    const pulse = add({ type: 'ellipse', name: src + ' pulse ring', parent: L, pos: [400, 400, 3], size: [2 * R0, 2 * R0], stroke: col, sw: 6 * k }).span(t + 0.4, t + 1.5);
    pulse.key('scale', t + 0.45, S3(100), 'hold').key('scale', t + 1.45, S3(132), 'O');
    pulse.key('op', t + 0.45, 90, 'hold').key('op', t + 1.45, 0, 'S');
    return ring;
  }

  // ================================================================ 21.92 suppliers burst out of the logo (left)
  const SUP = [420, 640, 0];
  const supN = add({ type: 'null', name: 'Suppliers (cluster)', pos: SUP, ry: 0 }).span(21.9, 28.6);
  supN.key('ry', 21.9, 6, 'lin').key('ry', 28.6, -14, 'lin');
  const SUPS = [['c_supplier', [40, -260, -180], 330, 22.0], ['c_factory', [-250, 40, 320], 400, 22.08], ['c_qc', [170, 190, -330], 270, 22.16], ['c_shenzhen', [-90, 330, 120], 300, 22.24]];
  const supL = SUPS.map(([src, p, px, t], i) => {
    const s = px / 8, from = [LOGO[0] - SUP[0], LOGO[1] - SUP[1], 20];
    const ring = add({ type: 'ellipse', name: src + ' ring', parent: supN, size: [px + 18, px + 18], fill: [1, 1, 1], pos: from }).span(21.9, 28.6);
    const L = img(src, src, from, s, { parent: supN, shape: { r: 400 } }).span(21.9, 28.6);
    for (const X of [L, ring]) {
      X.key('pos', t, from, 'hold').key('pos', t + 0.75, [p[0], p[1], p[2] + (X === ring ? 3 : 0)], 'O');
      blurIn(X, t, X === ring ? 100 : s, { d: 0.6, k: 0.2 });
    }
    accent(L, src, px, t, 28.6);
    return L;
  });
  // 22.24 "verified": a badge lands on each supplier's rim, on the side facing away from the others
  const BADGE_A = [-45, 200, 25, 125];
  supL.forEach((L, i) => {
    const a = BADGE_A[i] * Math.PI / 180, r = 400 + 4;
    const sh = add({ type: 'image', src: 'badge_verified', name: 'Verified badge ' + (i + 1), parent: L, pos: [400 + r * Math.cos(a), 400 + r * Math.sin(a), -150], scale: S3(0) }).span(22.2, 28.6);
    blurIn(sh, 22.3 + 0.09 * i, 44 * 800 / SUPS[i][2], { d: 0.5, k: 0.3, b: 18 });   // ~88 px across
  });
  // the "Verified supplier" card sits right beside the top supplier's badge
  const sup0 = SUPS[0], bA = BADGE_A[0] * Math.PI / 180, bR = sup0[2] / 2;
  const ver = img('chip_verified', 'Verified supplier (card)', [sup0[1][0] + bR * Math.cos(bA) + 70 + 178, sup0[1][1] + bR * Math.sin(bA), sup0[1][2] - 20], 70, { parent: supN }).span(22.3, 28.6);
  blurIn(ver, 22.42, 70, { d: 0.6 });
  // 22.90 "Chinese"
  const cn = img('chip_cn', 'Shenzhen - China (label)', [SUP[0] - 40, SUP[1] + 590, 40], 92).span(22.8, 28.6);
  blurIn(cn, 22.9, 92, { d: 0.6, k: 0.9 });

  // ================================================================ 23.4 the red line: suppliers -> Markpedia -> buyers; the camera follows it
  const BUY = [2760, 560, 0];
  // a line leaves each supplier; they merge into one just before the logo, and that one line runs on to the buyers
  const JOIN = [LOGO[0] - 250, LOGO[1] + 8, 0];
  const lineC = smoothPath([JOIN, [LOGO[0] - 150, LOGO[1] + 10, 0], [LOGO[0] + 150, LOGO[1] + 20, 0], [1400, 650, 0], [1800, 480, 0], [2200, 470, 0], [BUY[0] - 330, BUY[1] + 30, 0]], 80);
  // each line starts on its supplier's rim as the camera sees it at 24.1 (the photos sit at different depths and the
  // cluster turns; the lines are flat, so their ends are projected through the lens onto the lines' plane)
  const TL = 24.1, eye = (() => { const m = C.mul(C.mul(C.mul(C.T(...tgtF(TL)), C.Ry(yawF(TL))), C.Rx(pitF(TL))), C.T(0, 0, -distF(TL))); return [m[3], m[7], m[11]]; })();
  const ryS = lerp(6, -14, (TL - 21.9) / (28.6 - 21.9)) * Math.PI / 180, ZL = 10;
  const bez3 = (a, b, c, d, n) => { const o = []; for (let k = 0; k <= n; k++) { const u = k / n, v = 1 - u; o.push([0, 1].map(j => v * v * v * a[j] + 3 * v * v * u * b[j] + 3 * v * u * u * c[j] + u * u * u * d[j])); } return o; };
  SUPS.forEach(([src, p, px], i) => {
    const W = [SUP[0] + p[0] * Math.cos(ryS) + p[2] * Math.sin(ryS), SUP[1] + p[1], SUP[2] - p[0] * Math.sin(ryS) + p[2] * Math.cos(ryS)];
    const u = (ZL - eye[2]) / (W[2] - eye[2]), c = [eye[0] + (W[0] - eye[0]) * u, eye[1] + (W[1] - eye[1]) * u], r = px / 2 * u + 10;
    const d = [JOIN[0] - c[0], JOIN[1] - c[1]], dl = Math.hypot(d[0], d[1]), n = [d[0] / dl, d[1] / dl];
    const a = [c[0] + n[0] * r, c[1] + n[1] * r], L = Math.hypot(JOIN[0] - a[0], JOIN[1] - a[1]);
    const fc = bez3(a, [a[0] + n[0] * L * 0.35, a[1] + n[1] * L * 0.35], [JOIN[0] - L * 0.45, JOIN[1]], JOIN, 40);   // leaves the rim straight out, arrives level
    const f = add({ type: 'path', name: 'Supplier line ' + (i + 1), pts: fc, closed: false, stroke: RED, sw: 4.5, trim: 0, anchor: [JOIN[0], JOIN[1], 0], pos: [JOIN[0], JOIN[1], ZL] }).span(23.3, 28.4);
    const t0 = 23.38 + 0.08 * i;
    f.key('trim', t0, 0).key('trim', 24.1, 100, [55, 20]);        // all four arrive together, still moving, and become one
    blurOut(f, 27.6, null, { d: 0.5, b: 16 });
  });
  // the line sits just behind the logo plane: it runs under the badge, not across it
  const line = add({ type: 'path', name: 'Connection line', pts: lineC.map(p => [p[0], p[1]]), closed: false, stroke: RED, sw: 7, trim: 0, anchor: [LOGO[0], LOGO[1], 0], pos: [LOGO[0], LOGO[1], 8] }).span(23.3, 28.4);   // anchored at the logo: 3D sorting measures from here
  const LT0 = 24.08, LT1 = 25.3, lineU = t => H(cl((t - LT0) / (LT1 - LT0), 0, 1));
  line.key('trim', LT0, 0).key('trim', LT1, 100, [18, 85]);   // picks up the speed the four lines arrive with
  const head = add({ type: 'ellipse', name: 'Line head', size: [22, 22], fill: RED }).span(LT0, 26.0);
  head.bake('pos', t => { const p = arcAt(lineC, lineU(t)); return [p[0], p[1], 7]; }, LT0, LT1, 0.3);
  head.key('op', 25.25, 100).key('op', 25.7, 0, 'S');
  const glowDot = add({ type: 'ellipse', name: 'Line head glow', size: [70, 70], fill: RED, op: 25 }).span(LT0, 25.8);
  glowDot.bake('pos', t => { const p = arcAt(lineC, lineU(t)); return [p[0], p[1], 9]; }, LT0, LT1, 0.3);
  glowDot.key('blur', LT0, 14).key('blur', 25.25, 14).key('blur', 25.6, 40, 'I');

  // ================================================================ 25.06 "serious African business buyers" (right)
  const buyN = add({ type: 'null', name: 'Buyers (cluster)', pos: BUY, ry: 0 }).span(24.9, 28.6);
  buyN.key('ry', 24.9, -6, 'lin').key('ry', 28.6, 12, 'lin');
  const BUYS = [['c_buyer', [-60, -230, -200], 340, 25.06], ['c_woman', [230, 60, 260], 400, 25.14], ['c_shoppers', [-200, 260, 180], 300, 25.22], ['c_lagos', [180, -330, 380], 260, 25.3]];
  const buyL = BUYS.map(([src, p, px, t]) => {
    const s = px / 8, from = [BUY[0] - 330 - BUY[0], 30, 10];
    const ring = add({ type: 'ellipse', name: src + ' ring', parent: buyN, size: [px + 18, px + 18], fill: [1, 1, 1] }).span(24.9, 28.6);
    const L = img(src, src, from, s, { parent: buyN, shape: { r: 400 } }).span(24.9, 28.6);
    for (const X of [L, ring]) {
      X.key('pos', t, from, 'hold').key('pos', t + 0.75, [p[0], p[1], p[2] + (X === ring ? 3 : 0)], 'O');
      blurIn(X, t, X === ring ? 100 : s, { d: 0.6, k: 0.2 });
    }
    accent(L, src, px, t, 28.6);
    return L;
  });
  const cm = img('chip_cm', 'Douala - Cameroon (label)', [BUY[0] + 20, BUY[1] + 560, 60], 92).span(25.3, 28.6);
  blurIn(cm, 25.44, 92, { d: 0.6, k: 0.9 });
  const need = img('chip_need', 'Need 20 x 48V (request)', [BUY[0] - 380, BUY[1] - 330, -520], 82).span(25.8, 28.6);
  blurIn(need, 25.95, 82, { d: 0.6 });
  need.key('pos', 25.95, [BUY[0] - 380, BUY[1] - 280, -520], 'hold').key('pos', 26.6, [BUY[0] - 380, BUY[1] - 330, -520], 'O');

  // ================================================================ 26.74 "through an integrated marketplace": fly through, into the page
  const page = img('ui_home', 'Marketplace home page', PAGE, 100).span(26.6, 30.6);
  page.key('op', 26.7, 0, 'hold').key('op', 27.5, 100, 'S');
  page.key('blur', 26.7, 40, 'hold').key('blur', 27.6, 24, 'O').key('blur', 28.4, 22).key('blur', 28.95, 0, 'H');
  page.key('op', 29.75, 100).key('op', 30.45, 0, 'S');
  // the hero banner on the page lifts out at "making cross-border trade easier"
  const HERO0 = [PAGE[0] - 1600 + 1339, PAGE[1] - 900 + 703, PAGE[2] - 2];
  const hero = img('ui_home_hero', 'Hero banner (lifts out)', HERO0, 83.35, { shape: { r: 14 } }).span(28.9, 30.2);
  hero.key('pos', 29.06, HERO0).key('pos', 29.9, HERO, 'H');
  hero.key('op', 29.75, 100).key('op', 30.05, 0, 'S');
  // ...and becomes the live handshake: the frame opens from the banner's shape to the full picture
  const vid = add({ type: 'video', src: 'clip_handshake', name: 'Handshake (video)', pos: HERO0, scale: S3(81.35), clipT: 0.6, shape: { r: 18 } }).span(29.5, 31.75);
  vid.key('pos', 29.5, lerpV(HERO0, HERO, 0.62)).key('pos', 29.9, HERO, 'H');
  vid.key('op', 29.5, 0, 'hold').key('op', 29.9, 100, 'S');
  vid.key('mask', 29.5, [0, 171, 1920, 909], 'hold').key('mask', 29.95, [0, 171, 1920, 909], 'hold').key('mask', 30.75, [0, 0, 1920, 1080], 'H');
  vid.key('scale', 29.95, S3(81.35)).key('scale', 30.75, S3(88), 'H').key('scale', 31.5, S3(93), 'I');   // opens to more than full frame (full = 100 x dist / 2666.7)
  blurOut(vid, 31.2, null, { d: 0.42, b: 40 });

  // ================================================================ 31.7 "Showcase your products": the storefront, its cards rise into a carousel
  // flat, like the dashboard in the one-platform beat: the empty page, then the bars, the menu, the categories, the cards
  // pieces float a little in front of the page (After Effects sorts 3D layers by distance: coplanar ones would swap
  // as the camera turns), pulled toward the landing camera and scaled so they sit exactly in place from there
  const EYE = [STORE[0], STORE[1], STORE[2] - 2666.7], pull = (p, dz) => { const k = (p[2] - dz - EYE[2]) / (p[2] - EYE[2]); return { p: EYE.map((e, i) => e + (p[i] - e) * k), k }; };
  const SPX = (b, z) => [STORE[0] + (b[0] + b[2]) / 2 - 960, STORE[1] + (b[1] + b[3]) / 2 - 540, STORE[2] - z];
  const store = img('ui_store_base', 'Supplier storefront (empty page)', STORE, 100).span(31.25, 37.0);
  store.key('op', 31.3, 0, 'hold').key('op', 31.6, 100, 'S');
  store.key('blur', 31.3, 34, 'hold').key('blur', 31.85, 0, 'O');
  const storeParts = [store];
  const piece = (k, t, from, d) => {           // slides in from an offset, through a blur
    const q = pull(SPX(SP[k], 0), 200), p = q.p, L = img('ui_store_' + k, 'Storefront: ' + k, p, 100 * q.k).span(t - 0.02, 37.0);
    L.k = q.k;
    L.key('pos', t, p.map((v, i) => v + (from[i] || 0) * q.k), 'hold').key('pos', t + d, p, 'O');
    L.key('op', t, 0, 'hold').key('op', t + d * 0.4, 100, 'S');
    L.key('blur', t, 18, 'hold').key('blur', t + d * 0.8, 0, 'O');
    storeParts.push(L); return L;
  };
  piece('top_logo', 31.36, [0, -40], 0.55); piece('top_user', 31.42, [0, -40], 0.55);
  piece('menu', 31.46, [-140, 0], 0.6);
  piece('company', 31.5, [0, 36], 0.6); piece('buttons', 31.58, [0, 36], 0.6);
  piece('side', 31.56, [-120, 0], 0.65);
  [4, 5, 6, 7].forEach(i => {                 // the second row of cards pops in after the first (the first row is the carousel's cards)
    const L = piece('card' + i, 31.9 + 0.07 * (i - 4), [0, 60], 0.6);
    L.key('scale', 31.9 + 0.07 * (i - 4), S3(92 * L.k), 'hold').key('scale', 31.9 + 0.07 * (i - 4) + 0.6, S3(100 * L.k), 'O');
  });
  for (const L of storeParts) { L.key('op', 32.4, 100).key('op', 33.3, 55, 'S'); blurOut(L, 35.2, null, { d: 0.8, b: 20 }); }
  const car = add({ type: 'null', name: 'Carousel', pos: CAR, ry: 0 }).span(32.2, 36.4);
  car.key('ry', 32.24, 0, 'lin').key('ry', 36.4, -64, 'lin');
  const cards = [0, 1, 2, 3].map(i => {
    const fq = pull([STORE[0] + 770 + 232 * i - 960, STORE[1] + 544 - 540, STORE[2]], 200), fk = fq.k;
    const flat = [fq.p[0] - CAR[0], fq.p[1] - CAR[1], fq.p[2] - CAR[2]];
    const phi = (i - 1.5) * 32 * Math.PI / 180, R = 600;
    const ring = [R * Math.sin(phi), 0, -R * Math.cos(phi) + 120];
    const c = img('ui_card' + i, 'Product card ' + (i + 1), flat, 50 * fk, { parent: car, ry: 0 }).span(31.6, 36.4);
    const tin = 31.7 + 0.07 * i;              // pops in on the page with "Showcase your products"
    c.key('pos', tin, [flat[0], flat[1] + 60 * fk, flat[2]], 'hold').key('pos', tin + 0.6, flat, 'O');
    c.key('op', tin, 0, 'hold').key('op', tin + 0.24, 100, 'S');
    c.key('blur', tin, 18, 'hold').key('blur', tin + 0.48, 0, 'O');
    c.key('scale', tin, S3(46 * fk), 'hold').key('scale', tin + 0.6, S3(50 * fk), 'O');
    const t = 32.62 + 0.07 * i;
    c.key('pos', t, flat).key('pos', t + 0.85, ring, 'H');
    c.key('ry', t, 0).key('ry', t + 0.85, -(i - 1.5) * 32, 'H');
    c.key('scale', t, S3(50 * fk)).key('scale', t + 0.85, S3(74), 'H');
    blurOut(c, 35.25 + 0.05 * i, null, { d: 0.5, b: 26 });
    return c;
  });
  // 33.08 "receive orders": real Markpedia notifications drop in
  [0, 1, 2].forEach(i => {
    const p = [CAR[0] + 720, CAR[1] - 230 + 160 * i, CAR[2] - 260];
    const n = img('ui_notif' + i, 'Notification ' + (i + 1), p, 74).span(33.0, 35.8);
    const t = 33.08 + 0.26 * i;
    n.key('pos', t, [p[0], p[1] - 160, p[2]], 'hold').key('pos', t + 0.6, p, 'O');
    blurIn(n, t, 74, { d: 0.55, k: 0.92 });
    blurOut(n, 35.0 + 0.06 * i, null, { d: 0.45 });
  });

  // ================================================================ 34.08 "build long-term business relationships"
  const meet = img('ph_meeting', 'Buyer meeting (photo)', MEET, 66, { shape: { r: 30 } }).span(33.9, 38.0);
  {                                            // opens: the frame grows from a tile while the photo slides in and settles its zoom
    const A = F.assets.ph_meeting, w = A.w, h = A.h, t = 34.0;
    meet.key('mask', t, [w * 0.38, h * 0.3, w * 0.62, h * 0.7], 'hold').key('mask', t + 0.75, [0, 0, w, h], 'O');
    meet.key('pos', t, [MEET[0] + 320, MEET[1] + 40, MEET[2]], 'hold').key('pos', t + 0.8, MEET, 'O');
    meet.key('scale', t, S3(80), 'hold').key('scale', t + 0.9, S3(66), 'O');
    meet.key('op', t, 0, 'hold').key('op', t + 0.1, 100, 'lin');
    meet.key('blur', t, 16, 'hold').key('blur', t + 0.45, 0, 'O');
  }
  const q = img('bub_q', 'Buyer asks', [MEET[0] - 330, MEET[1] - 300, MEET[2] - 160], 70).span(34.2, 38.0);
  blurIn(q, 34.3, 70, { d: 0.5 });
  const a = img('bub_a', 'Supplier answers', [MEET[0] + 360, MEET[1] + 150, MEET[2] - 210], 70).span(34.8, 38.0);
  blurIn(a, 34.94, 70, { d: 0.5 });
  const rep = img('chip_repeat', 'Repeat order', [MEET[0] - 250, MEET[1] + 360, MEET[2] - 260], 70).span(35.2, 38.0);
  blurIn(rep, 35.3, 70, { d: 0.5 });
  for (const X of [meet, q, a, rep]) blurOut(X, 37.15, null, { d: 0.55, b: 26 });

  // ================================================================ 36.48 "without investing in overseas offices, sales teams, distribution networks"
  const PAN = [['ph_office', 'chip_office', 4250, 66, 37.9], ['ph_team', 'chip_team', 5350, 72, 39.22], ['ph_port', 'chip_dist', 6450, 66, 40.36]];
  PAN.forEach(([src, lab, x, s, t], i) => {
    const A = F.assets[src];
    const p = img(src, 'Cost: ' + lab.slice(5), [x, 800, 6100], s, { anchor: [A.w / 2, A.h, 0], rx: -90, shape: { r: 24 } }).span(t - 0.6, 41.7);
    p.key('rx', t - 0.5, -90).key('rx', t + 0.25, 0, 'O');
    p.key('op', t - 0.5, 0, 'hold').key('op', t - 0.2, 100, 'S');
    p.key('blur', t - 0.5, 24, 'hold').key('blur', t + 0.25, 0, 'O');
    const ls = 11000 / s;                      // the label reads at 110 % in the world
    const l = img(lab, lab + ' (label)', [A.w / 2, A.h + 120 * 100 / s, -2], ls, { parent: p }).span(t - 0.3, 41.7);
    blurIn(l, t + 0.05, ls, { d: 0.5, k: 0.9 });
    // ...and all of them fall away: none of it is needed
    const t2 = 40.95 + 0.08 * i;
    p.key('rx', t2, 0).key('rx', t2 + 0.6, 78, 'I');
    p.key('blur', t2, 0).key('blur', t2 + 0.6, 30, 'I');
    p.key('op', t2 + 0.25, 100).key('op', t2 + 0.6, 0, 'S');
  });

  // ================================================================ 41.46 the floor tilts into Africa: new customers, new sales, lower costs
  const map = img('map_africa', 'Africa map', MAP, 100, { rx: -90 }).span(40.8, 46.2);
  map.key('op', 40.9, 0, 'hold').key('op', 41.6, 100, 'S');
  map.key('blur', 40.9, 30, 'hold').key('blur', 41.9, 0, 'O');
  const cityW = c => [MAP[0] + (AF.cities[c][0] - 1000), MAP[1], MAP[2] - (AF.cities[c][1] - 1060)];
  const PINS = [['Douala', 'c_buyer', 41.6], ['Abidjan', 'c_woman', 41.72], ['Nairobi', 'c_shoppers', 41.84], ['Kinshasa', 'c_lagos', 41.96], ['Lagos', null, 42.08], ['Accra', null, 42.14], ['Dakar', null, 42.2]];
  for (const [c, av, t] of PINS) {
    const lp = AF.cities[c];
    const pin = img('pin', 'Pin ' + c, [lp[0], lp[1], -3], 100, { parent: map }).span(t - 0.1, 46.2);
    blurIn(pin, t, 100, { d: 0.45, k: 0.2, b: 12 });
    if (!av) continue;
    const w = cityW(c), bb = billboard('Customer ' + c, [w[0], w[1] - 150, w[2]], t - 0.1, 46.2);
    const ring = add({ type: 'ellipse', name: av + ' map ring', parent: bb, size: [150, 150], fill: [1, 1, 1], pos: [0, 0, 2] }).span(t - 0.1, 46.2);
    ring.bake('rx', pitF, t - 0.1, 46.2, 0.05);
    const ph = img(av, 'Customer ' + c + ' (photo)', [0, 0, 0], 17, { parent: bb, shape: { r: 400 } }).span(t - 0.1, 46.2);
    ph.bake('rx', pitF, t - 0.1, 46.2, 0.05);
    blurIn(ph, t + 0.05, 17, { d: 0.5, k: 0.3 }); blurIn(ring, t + 0.05, 100, { d: 0.5, k: 0.3 });
    if (c !== 'Kinshasa') {
      const lb = img('lbl_' + c.toLowerCase(), c + ' (label)', [0, 128, 0], 72, { parent: bb }).span(t, 46.2);
      lb.bake('rx', pitF, t, 46.2, 0.05); blurIn(lb, t + 0.15, 80, { d: 0.5, k: 0.9 });
    }
  }
  // 42.56 "new sales opportunities": routes come in from China (east) and each lands an order
  const ORG = [2150, 420];
  ['Douala', 'Nairobi', 'Abidjan', 'Kinshasa', 'Lagos'].forEach((c, i) => {
    const e = AF.cities[c], m = [(ORG[0] + e[0]) / 2, (ORG[1] + e[1]) / 2], dx = e[0] - ORG[0], dy = e[1] - ORG[1], k = 0.22;
    const ctrl = [m[0] - dy * k, m[1] + dx * k];
    const pts = []; for (let j = 0; j <= 30; j++) { const u = j / 30; pts.push([(1 - u) * (1 - u) * ORG[0] + 2 * u * (1 - u) * ctrl[0] + u * u * e[0], (1 - u) * (1 - u) * ORG[1] + 2 * u * (1 - u) * ctrl[1] + u * u * e[1]]); }
    const r = add({ type: 'path', name: 'Route to ' + c, parent: map, pts, closed: false, stroke: RED, sw: 6, trim: 0, pos: [0, 0, -2] }).span(42.4, 46.2);
    const t = 42.5 + 0.12 * i;
    r.key('trim', t, 0).key('trim', t + 0.7, 100, 'H');
    if (i < 3) {
      const w = cityW(c), bb = billboard('+1 order ' + c, [w[0] + 120, w[1] - 300, w[2]], t + 0.5, 46.2);
      const ch = img('chip_plus', '+1 order ' + c, [0, 0, 0], 70, { parent: bb }).span(t + 0.5, 46.2);
      ch.bake('rx', pitF, t + 0.5, 46.2, 0.05);
      blurIn(ch, t + 0.62, 70, { d: 0.5, k: 0.5 });
      ch.key('pos', t + 0.62, [0, 40, 0], 'hold').key('pos', t + 1.3, [0, 0, 0], 'O');
    }
  });
  // the three lines over the map hang on this billboard (it faces the camera)
  const cbb = billboard('New customers, sales, lower costs', [MAPT[0] - 20, MAPT[1] - 60, MAPT[2] - 600], 41.3, 46.2);

  // ================================================================ 45.3 whip into the one-platform beat (its own comp, plays from 46.07)
  const onep = add({ type: 'precomp', src: 'onep', name: 'One platform (precomp)', pos: ONEP, dof: false }).span(45.3, T1);
  onep.key('tr', 45.3, 0.45, 'hold').key('tr', 45.5, 0.45, 'lin').key('tr', 47.6, 47.6 - ONEP0, 'lin').key('tr', T1, T1 - ONEP0, 'lin');   // starts 0.6 s in (no empty frame), in step with the voice from 47.6
  onep.key('op', 45.3, 0, 'hold').key('op', 45.5, 0, 'lin').key('op', 45.82, 100, 'S');       // fades in once it fills the frame, inside the blur peak: no card edge
  onep.key('blur', 45.3, 40, 'hold').key('blur', ONEP0, 0, 'O');


  // ================================================================ kinetic type (Arial, as Part 1): one layer per word,
  // each rises into place through a Gaussian blur on its word in the voiceover, and leaves the same way
  const { measure } = require('./measure_text');
  const INK = '#1F2430', REDH = '#C8102E';
  // lines: [{ text, size, bold, color, y, cues: [time per word] }]; just 'L' or 'C'; pitch: tilt words with the camera
  function typeset(name, parent, lines, o) {
    const out = [];
    for (const ln of lines) {
      const words = ln.text.split(' '), prefix = [];
      for (let i = 0; i < words.length; i++) prefix.push(words.slice(0, i).join(' ') + (i ? ' ' : ''));
      const W = measure(prefix.map(p => [p, ln.size, !!ln.bold]).concat([[ln.text, ln.size, !!ln.bold]]));
      const full = W[W.length - 1], x0 = o.just === 'C' ? -full / 2 : 0;
      words.forEach((w, i) => {
        const t = ln.cues[i], x = x0 + (i ? W[i] : 0), tOut = (ln.out || o.out) + 0.04 * i;
        const L = add({ type: 'text', name: name + ': ' + w, parent, text: w, fsize: ln.size, color: ln.color || INK, just: 'L', font: { bold: !!ln.bold }, pos: [x, ln.y + 46, 0], dof: o.dof }).span(t - 0.05, tOut + 0.5);
        if (o.pitch) L.bake('rx', pitF, t - 0.05, tOut + 0.5, 0.05);
        const dIn = Math.min(0.75, tOut - t - 0.02);
        // enters with a bounce: rises past its place, dips back, settles (position and a little scale)
        const f = Math.min(1, (tOut - t - 0.03) / 0.68), b1 = t + 0.3 * f, b2 = t + 0.5 * f, b3 = t + 0.68 * f;
        L.key('pos', t, [x, ln.y + 70, 0], 'hold').key('pos', b1, [x, ln.y - 14, 0], 'O').key('pos', b2, [x, ln.y + 4, 0], 'S').key('pos', b3, [x, ln.y, 0], 'S');
        L.key('pos', tOut, [x, ln.y - 8, 0], 'lin').key('pos', tOut + 0.45, [x, ln.y - 40, 0], 'I');
        L.key('scale', t, [72, 72, 100], 'hold').key('scale', b1, [106, 106, 100], 'O').key('scale', b2, [98, 98, 100], 'S').key('scale', b3, [100, 100, 100], 'S');
        L.key('op', t, 0, 'hold').key('op', t + Math.min(0.28, dIn), 100, 'S').key('op', tOut, 100).key('op', tOut + 0.45, 0, 'I');
        L.key('blur', t, 24, 'hold').key('blur', t + Math.min(0.6, dIn), 0, 'O').key('blur', tOut, 0).key('blur', tOut + 0.45, 28, 'I');
        out.push(L);
      });
    }
    return out;
  }
  const grp = (name, pos, t0, t1) => add({ type: 'null', name: name + ' (type)', pos }).span(t0, t1);
  // 27.46 "integrated marketplace": the camera flies through the words on its way into the page
  typeset('Integrated marketplace', grp('Integrated marketplace', [2050, 560, 2650], 27.3, 29.0), [
    { text: 'integrated', size: 150, y: -40, cues: [27.46] },
    { text: 'marketplace', size: 150, bold: true, y: 120, cues: [27.88] }], { just: 'C', out: 28.5, dof: false });
  // 29.40 "making cross-border trade easier": over the handshake
  typeset('Cross-border trade', grp('Cross-border trade', [HERO[0] - 600, HERO[1] + 150, HERO[2] - 260], 29.3, 31.6), [
    { text: 'Cross-border trade,', size: 96, bold: true, color: '#FFFFFF', y: 0, cues: [29.40, 29.98] },
    { text: 'made easier.', size: 96, color: '#FFFFFF', y: 112, cues: [30.10, 30.30] }], { just: 'L', out: 30.95, dof: false });
  // 31.70 "Showcase your products"
  // on the page itself, in the categories column under the list (gone before the cards lift)
  const sq = pull([STORE[0] + 352 - 960, STORE[1] + 650 - 540, STORE[2]], 260);
  const sg = grp('Showcase', sq.p, 31.6, 33.6); sg.set('scale', S3(sq.k * 100));
  typeset('Showcase', sg, [
    { text: 'Showcase', size: 52, bold: true, y: 0, cues: [31.70] },
    { text: 'your', size: 52, bold: true, y: 62, cues: [32.02] },
    { text: 'products.', size: 52, bold: true, color: REDH, y: 124, cues: [32.24] }], { just: 'L', out: 32.55, dof: false });
  // 36.48 "without investing in ...": one word holds the whole beat, the costs stand up beside it and fall away
  typeset('Without', grp('Without', [4250, 215, 5700], 36.4, 41.7), [
    { text: 'Without', size: 150, bold: true, color: REDH, y: 0, cues: [36.48] }], { just: 'C', out: 40.95 });
  // 41.46 "New customers, new sales opportunities, lower market entry costs": three lines over the map
  typeset('Map lines', cbb, [
    { text: 'New customers.', size: 64, bold: true, y: -250, cues: [41.46, 41.60] },
    { text: 'New sales.', size: 64, bold: true, y: -165, cues: [42.56, 42.68] },
    { text: 'Lower entry costs.', size: 64, bold: true, color: REDH, y: -80, cues: [43.86, 44.08, 44.46] }], { just: 'L', out: 45.15, pitch: true });

  // ================================================================ the world around the action
  // dot-grid planes behind each zone: texture and parallax for the camera to move against
  const dots = (name, pos, s, t0, t1, o = {}) => {
    const L = img('bg_dots', 'Dot grid: ' + name, pos, s, Object.assign({ dof: false, mb: false }, o)).span(t0, t1);
    L.key('op', t0, 0, 'hold').key('op', t0 + 0.8, o.op || 85, 'S').key('op', t1 - 0.8, o.op || 85).key('op', t1, 0, 'S');
    L.key('blur', t0, 6, 'hold').key('blur', t1, 6, 'lin');
    return L;
  };
  dots('suppliers and buyers', [1650, 600, 2300], 240, 21.8, 27.7);
  dots('marketplace', [1500, 380, 7800], 230, 28.6, 35.8);
  dots('meeting and costs', [4700, 560, 7900], 280, 34.2, 41.8);
  dots('Africa floor', [MAP[0] + 200, MAP[1] + 12, MAP[2] + 200], 260, 40.9, 46.2, { rx: -90, op: 70 });
  // orbit rings: a tilted ring around each cluster, a red dot riding it
  const orbit = (name, c, R, t0, t1, turns, tilt) => {
    const n = add({ type: 'null', name: 'Orbit ' + name, pos: c, rx: tilt }).span(t0, t1);
    const ring = add({ type: 'ellipse', name: 'Orbit ring ' + name, parent: n, size: [2 * R, 2 * R], stroke: [0.56, 0.65, 0.85], sw: 2.5, rz: 0 }).span(t0, t1);
    ring.key('rz', t0, 0, 'lin').key('rz', t1, 360 * turns, 'lin');
    blurIn(ring, t0, 100, { d: 0.8, k: 0.6, b: 18 });
    const dot = add({ type: 'ellipse', name: 'Orbit dot ' + name, parent: ring, size: [18, 18], fill: RED, pos: [R, 0, 0] }).span(t0, t1);
    blurIn(dot, t0 + 0.2, 100, { d: 0.6, k: 0.3, b: 12 });
    return [ring, dot];
  };
  orbit('logo', LOGO, 300, 21.9, 28.6, 0.55, 74);
  orbit('suppliers', [SUP[0] - 40, SUP[1] + 30, 0], 560, 22.1, 28.6, -0.35, 70);
  orbit('buyers', [BUY[0], BUY[1] + 20, 0], 560, 25.1, 28.6, 0.3, 70);
  // soft orbs at many depths along the camera's path; depth of field turns them into bokeh. None near the lens.
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const camAt = t => { const c = C.mul(C.mul(C.mul(C.T(...tgtF(t)), C.Ry(yawF(t))), C.Rx(pitF(t))), C.T(0, 0, -distF(t))); return [c[3], c[7], c[11]]; };
  const camPath = []; for (let t = T0; t <= ONEP0; t += 0.1) camPath.push([t, camAt(t)]);
  const anchors = WP.map(w => w[1]);
  let made = 0;
  for (let k = 0; k < 400 && made < 56; k++) {
    const A = anchors[Math.floor(rnd() * (anchors.length - 1))];
    const p = [A[0] + (rnd() - 0.5) * 3600, A[1] + (rnd() - 0.5) * 1900, A[2] + (rnd() - 0.3) * 3400];
    if (camPath.some(q => Math.hypot(p[0] - q[1][0], p[1] - q[1][1], p[2] - q[1][2]) < 1300)) continue;
    const colour = rnd(), s = 10 + rnd() * 30, src = colour < 0.6 ? 'bg_orb' : colour < 0.82 ? 'bg_orb_blue' : 'bg_orb_pink';
    // a fixed soft blur (not the depth-of-field bake): bokeh without huge blur values to render
    const L = img(src, 'Orb ' + (++made), p, s, { op: 0, mb: false, dof: false, blur: 6 + rnd() * 14 }).span(21.7, ONEP0);
    const opv = src === 'bg_orb' ? 60 + rnd() * 35 : 45 + rnd() * 35;
    L.key('op', 21.7, 0).key('op', 22.6, opv, 'S');
    const dv = [(rnd() - 0.5) * 260, (rnd() - 0.5) * 160, (rnd() - 0.5) * 200];
    L.key('pos', 21.7, p, 'lin').key('pos', ONEP0, p.map((v, i) => v + dv[i]), 'lin');
  }

  // ================================================================ the map -> one platform transition goes through a full-frame Gaussian blur
  // (an adjustment layer on top of everything): it rises with the whip, peaks as the one-platform frame appears, settles as it lands
  const whoosh = (name, t0, tp, t1, peak) => {
    const L = add({ type: 'adjust', name: 'Transition blur: ' + name + ' (adjustment)', three: false, mb: false }).span(t0, t1 + 0.05);
    L.key('blur', t0, 0, 'hold').key('blur', tp, peak, 'I').key('blur', t1, 0, 'O');
  };
  whoosh('costs to map', 40.95, 41.32, 41.8, 55);     // the panels fall and the camera tilts down onto Africa inside it
  whoosh('map to one platform', 45.1, 45.62, 46.3, 60);

  // ---------------------------------------------------------------- markers (voiceover)
  [[21.92, 'connects verified Chinese suppliers'], [23.94, 'directly with serious African business buyers'], [26.74, 'through an integrated marketplace'],
   [29.06, 'making cross-border trade easier'], [31.7, 'Showcase your products'], [33.08, 'receive orders'], [34.08, 'build long-term business relationships'],
   [36.48, 'without investing in overseas offices, sales teams or distribution networks'], [41.46, 'New customers, new sales opportunities'], [43.86, 'lower market entry costs'],
   [ONEP0, 'one platform (precomp)']].forEach(m => F.marker(m[0], m[1]));
  return F.finalise();
}

module.exports = { build, T0, T1, ONEP0 };
if (require.main === module) {
  const F = build(), D = F.toData();
  fs.writeFileSync(path.join(process.argv[2] || '.', 'scene1.json'), JSON.stringify(D));
  console.log(D.layers.length, 'layers,', D.layers.reduce((n, L) => n + Object.values(L.props).reduce((m, P) => m + (P.k ? P.k.length : 0), 0), 0), 'keys');
}
