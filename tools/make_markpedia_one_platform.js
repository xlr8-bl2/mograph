// Builds animations/Markpedia_OnePlatform.jsx: the "one platform" beat (VO 46.07-52.37) for After Effects 2020+.
// It is the After Effects version of tools/markpedia_animatic_one_platform.py (the browser preview, v3).
// - Simple moves are real keyframes with the measured eases (AE influences: house 75/90, land 77/95, push 74/74)
//   the slow drift that keeps everything moving is baked into linear keys (no expressions).
// - Compound moves (shape morphs whose start comes off a tilted 3D card, the cursor's arc and lean, the badges'
//   orbit-then-absorb paths) are worked out here with the same math as the preview and written as keyframes,
//   thinned to the frames where the motion actually bends.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const LJ = JSON.parse(fs.readFileSync(path.join(root, 'animations/Markpedia/layers/dashboard/layers.json'), 'utf8'));
let lib = fs.readFileSync(path.join(__dirname, 'markpedia', 'lib.jsx'), 'utf8');

const FPS = 30, DUR = 6.3, NF = Math.round(DUR * FPS);
const K = 1080 / 3840, DX = 420, DY = 210, PW = 1080, PH = 607.5, OX = PW / 2, OY = PH / 2;   // dashboard plane in the frame
const PERSP = 2600;

// ---------------------------------------------------------------- the preview's math
function bez(o, i) { const x1 = o, x2 = 1 - i; return t => { if (t <= 0) return 0; if (t >= 1) return 1; let lo = 0, hi = 1, u = t; for (let k = 0; k < 50; k++) { u = (lo + hi) / 2; const x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u; if (x < t) lo = u; else hi = u; } return 3 * (1 - u) * u * u + u * u * u; }; }
const HOUSE = bez(.75, .90), LAND = bez(.77, .95), PUSH = bez(.74, .74), CURV = bez(.70, .86), EXIT = bez(.55, .05), TICK = bez(.4, .9), SOFT = bez(.5, .5);
const EZ = { HOUSE: [75, 90], LAND: [77, 95], PUSH: [74, 74] };       // [out influence at the first key, in influence at the second]
const seg = (t, a, b, f) => f(Math.min(1, Math.max(0, (t - a) / (b - a)))), lerp = (a, b, u) => a + (b - a) * u, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const after = (t, a) => Math.max(0, t - a);
const money = v => '$' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
const mixc = (a, b, u) => { const A = hex(a), B = hex(b); return A.map((v, i) => +lerp(v, B[i], u).toFixed(4)); };

const CAS = [['kpi0', .42], ['kpi1', .50], ['kpi2', .58], ['kpi3', .66], ['status0', .62], ['status1', .68], ['status2', .74], ['status3', .80], ['status4', .86], ['chart', .55], ['stock', .70], ['payout', .85], ['alert0', .95], ['alert1', 1.02]];
const T0 = Object.fromEntries(CAS);
function lift(t, a, b, c, d) { return seg(t, a, b, HOUSE) * (1 - seg(t, c, d, LAND)); }
const LIFTS = { kpi2: [.8, 1.3, 2.0, 2.7, 60], kpi1: [2.15, 2.55, 3.3, 3.9, 70], alert1: [3.35, 3.8, 4.3, 5.0, 150], payout: [5.0, 5.45, 6.3, 7, 55], chart: [2.2, 2.6, 3.0, 3.5, 22] };
const liftAt = (n, t) => LIFTS[n] ? lift(t, ...LIFTS[n].slice(0, 4)) * LIFTS[n][4] : 0;
const cardC = (n, t) => seg(t, T0[n], T0[n] + .6, LAND);
const cardZ = (n, t) => lerp(70, 0, cardC(n, t)) + liftAt(n, t) * (1 + .08 * after(t, T0[n] + .6));     // towards the viewer, px
const wob = t => Math.sin((t - 3.35) * 2.2) * 4 * seg(t, 3.35, 3.8, HOUSE) * (1 - seg(t, 4.3, 5.0, LAND));
function dashT(t) { const u = seg(t, 0, 1.2, HOUSE); return { tx: -5 * t, ty: lerp(260, 0, u), ax: lerp(34, 14, u) - .35 * t, ay: lerp(-34, -14, u) + .8 * t, az: lerp(6, 2, u) }; }
const camS = t => 1 + .025 * t + .05 * seg(t, 4.9, 6.27, PUSH);
const toScreen = (p, t) => { const s = camS(t); return [960 - 6 * t + s * (p[0] - 960), 540 - 3 * t + s * (p[1] - 540)]; };
const toLocal = (p, t) => { const s = camS(t); return [(p[0] - 960 + 6 * t) / s + 960, (p[1] - 540 + 3 * t) / s + 540]; };

// CSS 3D: a point of the dashboard plane (dashin px, z towards the viewer) -> camera-local px (before the camera null)
const rad = d => d * Math.PI / 180;
function rot(p, ax, ay, az) {
  let [x, y, z] = p, c, s;
  c = Math.cos(rad(az)); s = Math.sin(rad(az)); [x, y] = [c * x - s * y, s * x + c * y];
  c = Math.cos(rad(ay)); s = Math.sin(rad(ay)); [x, z] = [c * x + s * z, -s * x + c * z];
  c = Math.cos(rad(ax)); s = Math.sin(rad(ax)); [y, z] = [c * y - s * z, s * y + c * z];
  return [x, y, z];
}
function projPlane(p, t) {
  const d = dashT(t); let [x, y, z] = rot([p[0] - OX, p[1] - OY, p[2] || 0], d.ax, d.ay, d.az);
  x += d.tx; y += d.ty; const w = 1 - z / PERSP;
  return [DX + OX + x / w, DY + OY + y / w];
}
function cardBox(n, t) {   // bounding box (camera-local) of a dashboard card with its own transform
  const b = LJ[n], x = b[0] * K, y = b[1] * K, w = b[2] * K, h = b[3] * K, cx = x + w / 2, cy = y + h / 2;
  const c = cardC(n, t), sx = lerp(.92, 1, c), sy = lerp(.25, 1, c), z = cardZ(n, t), wr = n === 'alert1' ? rad(wob(t)) : 0;
  const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([px, py]) => {
    px *= sx; py *= sy; const qx = Math.cos(wr) * px - Math.sin(wr) * py, qy = Math.sin(wr) * px + Math.cos(wr) * py;
    return projPlane([cx + qx, cy + qy, z], t);
  });
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
}
const ROWS = { orders: 768, payment: 848 };
function rowBox(r, t) {
  const x = 36 * K, y = (ROWS[r] - 40) * K, w = 430 * K, h = 80 * K;
  const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(p => projPlane([p[0], p[1], 0], t));
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
}

// ---------------------------------------------------------------- simulate every frame (same rules as the preview)
const OC = [960, 500], ORX = 700, ORY = 360;
const opos = a => [OC[0] + ORX * Math.cos(rad(a)), OC[1] + ORY * Math.sin(rad(a))];
const B = { b1: [205, 142, 2.12, 'pill', 'payment'], b2: [180, 126, 2.25, 'pill', 'payment'], b3: [155, 142, 2.38, 'pill', 'payment'], b4: [-28, 168, 3.62, 'alert1', 'orders'], b5: [8, 132, 3.76, 'alert1', 'orders'] };
const FLY0 = 4.9, FSTEP = .067, ORBIT_W = 3.2;
const born = {};
function heroAt(t) {
  const m = seg(t, .95, 1.9, HOUSE); if (m <= 0) return null;
  if (!born.hero) born.hero = cardBox('kpi2', t);
  const [x0, y0, w0, h0] = born.hero, g = after(t, 1.9);
  const W = lerp(w0, 820, m), Hh = lerp(h0, 128, m), X = lerp(x0, 560, m) - 5 * g, Y = lerp(y0, 690, m) - Math.sin(m * Math.PI) * 80 - 3 * g;
  const sq = t > 2.0 && t < 2.13 ? .97 : 1;
  return { x: X + W * (1 - sq) / 2, y: Y + Hh * (1 - sq) / 2, w: W * sq, h: Hh * sq, r: lerp(8, 18, m), k: 1 - seg(m, 0, .4, SOFT), c: seg(m, .5, .9, SOFT), sc: W * sq / 820 };
}
const pillW = t => lerp(200, 120, seg(t, 2.05, 2.4, HOUSE));
function pillBox(t) { const h = heroAt(t); if (!h) return null; const pw = pillW(t); return [h.x + (820 - 34 - pw) * h.sc, h.y + 38 * h.sc, pw * h.sc, 52 * h.sc]; }
function curPos(t) {
  const P0 = [1830, 1130]; const pb = pillBox(Math.max(t, 1.0)); const T = toScreen([pb[0] + pb[2] * .38, pb[1] + pb[3] * .55], t);
  if (t < 1.0) return P0;
  if (t < 1.95) { const u = seg(t, 1.0, 1.95, CURV), m = [(P0[0] + T[0]) / 2, (P0[1] + T[1]) / 2], dx = T[0] - P0[0], dy = T[1] - P0[1], L = Math.hypot(dx, dy), C = [m[0] - dy / L * 170, m[1] + dx / L * 170];
    return [(1 - u) * (1 - u) * P0[0] + 2 * (1 - u) * u * C[0] + u * u * T[0], (1 - u) * (1 - u) * P0[1] + 2 * (1 - u) * u * C[1] + u * u * T[1]]; }
  const g = after(t, 1.95), dr = [-9 * g, -5 * g];
  if (t < 2.55) return [T[0] + dr[0], T[1] + dr[1]];
  const u = seg(t, 2.55, 3.35, EXIT), A = [T[0] + dr[0], T[1] + dr[1]], E = [2080, 1180], C = [A[0] + 40, A[1] + 260];
  return [(1 - u) * (1 - u) * A[0] + 2 * (1 - u) * u * C[0] + u * u * E[0], (1 - u) * (1 - u) * A[1] + 2 * (1 - u) * u * C[1] + u * u * E[1]];
}
const PTS = [[4, 92], [22, 80], [40, 84], [58, 66], [76, 70], [94, 52], [112, 46], [130, 30], [150, 14]];
const segLen = PTS.slice(1).map((p, i) => Math.hypot(p[0] - PTS[i][0], p[1] - PTS[i][1])), totLen = segLen.reduce((a, b) => a + b, 0);
function payoutHead(t) {
  const pv = seg(t, 5.05, 6.1, HOUSE), n = pv * (PTS.length - 1), i = Math.min(PTS.length - 2, Math.floor(n)), f = n - i;
  const hd = [lerp(PTS[i][0], PTS[i + 1][0], f), lerp(PTS[i][1], PTS[i + 1][1], f)];
  const len = segLen.slice(0, i).reduce((a, b) => a + b, 0) + segLen[i] * f;
  return { pv, hd, trim: 100 * len / totLen };
}

const frames = [];
for (let i = 0; i < NF; i++) {
  const t = i / FPS, F = { t };
  F.hero = heroAt(t);
  F.cur = curPos(t); const c2 = curPos(t - 2 / FPS), vx = (F.cur[0] - c2[0]) / 2, vy = (F.cur[1] - c2[1]) / 2, sp = Math.hypot(vx, vy);
  let lean = 0; if (sp > .2) { let da = Math.atan2(vy, vx) * 180 / Math.PI + 107.7; da = ((da + 540) % 360) - 180; lean = cl(da * Math.min(1, sp / 28) * .55, -32, 32); }
  F.lean = lean; F.curSq = t > 1.98 && t < 2.12 ? .89 : 1; F.curOp = t < 1.0 || t > 3.4 ? 0 : 100;
  const bt = (t - 2.0) * 30; F.burstOp = bt >= 0 && bt < 8 ? 100 * Math.min(1, (8 - bt) / 3) : 0; F.burstSc = .75 + .06 * Math.max(0, bt);
  F.badges = {}; const hit = { payment: -1, orders: -1 }; let k = 0;
  for (const id in B) {
    const [a0, D, tb, src, row] = B[id];
    if (t < tb) { F.badges[id] = null; k++; continue; }
    if (!born[id]) born[id] = src === 'pill' ? pillBox(t) : cardBox('alert1', t);
    const [sx, sy, sw, sh] = born[id], mm = seg(t, tb, tb + .8, HOUSE);
    const a = a0 + ORBIT_W * after(t, tb) * (row === 'payment' ? 1 : -1), O = opos(a);
    const ov = 1 + .025 * Math.sin(seg(t, tb + .55, tb + .95, SOFT) * Math.PI);
    let cx = lerp(sx + sw / 2, O[0], mm), cy = lerp(sy + sh / 2, O[1], mm) - Math.sin(mm * Math.PI) * 70;
    let w = lerp(sw, D, mm) * ov, h = lerp(sh, D, mm) * ov, r = lerp(src === 'pill' ? 10 : 6, D / 2, mm);
    let col = mixc(src === 'pill' ? '#E7F7EE' : '#FDECEE', '#FFFFFF', seg(mm, .2, .8, SOFT)), io = seg(mm, .5, .9, SOFT);
    const fs_ = FLY0 + k * FSTEP, f = seg(t, fs_, fs_ + .95, LAND);
    if (f > 0) { const R = rowBox(row, t), ex = R[0] + R[2] / 2, ey = R[1] + R[3] / 2;
      cx = lerp(cx, ex, f); cy = lerp(cy, ey, f) - Math.sin(f * Math.PI) * 90; w = lerp(w, R[2], seg(f, .35, 1, SOFT)); h = lerp(h, R[3], seg(f, .25, 1, SOFT)); r = lerp(r, 6, seg(f, .3, 1, SOFT));
      col = mixc('#FFFFFF', '#C8102E', seg(f, .55, .9, SOFT)); io *= 1 - seg(f, .3, .6, SOFT); if (f > .85) hit[row] = Math.max(hit[row], t - (fs_ + .95 * .85)); }
    F.badges[id] = { cx, cy, w, h, r: Math.min(r, w / 2, h / 2), col, io, op: f > 0 ? 100 * (1 - seg(f, .86, 1, SOFT)) : 100,
      shOp: 25 * (1 - f), shY: lerp(6, 22, mm) * (1 - f), shB: Math.max(.1, lerp(14, 44, mm) * (1 - f)) };
    k++;
  }
  F.glow = {}; for (const s of ['payment', 'orders']) { const ht = hit[s]; F.glow[s] = ht < 0 ? 0 : 100 * (.9 * Math.exp(-ht * 1.6) * (1 - Math.exp(-ht * 30)) + .12); }
  for (const n of Object.keys(LIFTS)) F['z_' + n] = cardZ(n, t);
  F.wob = wob(t);
  F.pay = payoutHead(t);
  frames.push(F);
}

// ---------------------------------------------------------------- bake helpers: thin a per-frame track to the keys that matter
const r3 = v => Array.isArray(v) ? v.map(r3) : +(+v).toFixed(3);
function thin(rows, tol) {
  const dist = (a, b) => Array.isArray(a) ? Math.max(...a.map((x, i) => Math.abs(x - b[i]))) : Math.abs(a - b);
  const lin = (a, b, u) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : a + (b - a) * u;
  const out = [rows[0]]; let s = 0;
  for (let e = 2; e < rows.length; e++) {
    let okk = true; for (let j = s + 1; j < e; j++) { const u = (rows[j][0] - rows[s][0]) / (rows[e][0] - rows[s][0]); if (dist(lin(rows[s][1], rows[e][1], u), rows[j][1]) > tol) { okk = false; break; } }
    if (!okk) { out.push(rows[e - 1]); s = e - 1; }
  }
  if (rows.length > 1) out.push(rows[rows.length - 1]);
  return out.map(r => [+r[0].toFixed(4), r3(r[1])]);
}
function track(fn, tol, from, to) { const rows = []; for (const F of frames) { if (from !== undefined && F.t < from - 1e-9) continue; if (to !== undefined && F.t > to + 1e-9) continue; const v = fn(F); if (v !== undefined && v !== null) rows.push([F.t, v]); } return thin(rows, tol === undefined ? .05 : tol); }

const camLocal = p => [p[0] - 960, p[1] - 540];            // camera-local px -> CAM null space
const BK = {};
// hero row morph
const H0 = frames.find(F => F.hero).t;
BK.heroPos = track(F => F.hero && camLocal([F.hero.x + F.hero.w / 2, F.hero.y + F.hero.h / 2]), .05, H0);
BK.heroSize = track(F => F.hero && [F.hero.w, F.hero.h], .05, H0);
BK.heroRound = track(F => F.hero && F.hero.r, .02, H0);
BK.heroKScale = track(F => F.hero && [100 * F.hero.w / LJ.kpi2[2], 100 * F.hero.h / LJ.kpi2[3]], .02, H0);
BK.heroKOp = track(F => F.hero && 100 * F.hero.k, .2, H0);
BK.heroCPos = track(F => F.hero && [-F.hero.w / 2, -F.hero.h / 2], .05, H0);
BK.heroCScale = track(F => F.hero && [100 * F.hero.sc, 100 * F.hero.sc], .02, H0);
BK.heroCOp = track(F => F.hero && 100 * F.hero.c, .2, H0);
// cursor (screen space), burst
BK.curPos = track(F => F.cur, .05, .95);
BK.curRot = track(F => F.lean, .05, .95);
BK.curOp = track(F => F.curOp, .01);
BK.clickAt = toScreen((() => { const pb = pillBox(2.0); return [pb[0] + pb[2] * .38, pb[1] + pb[3] * .55]; })(), 2.0);
BK.burstOp = track(F => F.burstOp, .2);
BK.burstSc = track(F => [100 * F.burstSc, 100 * F.burstSc], .05, 2.0, 2.3);
// badges
BK.badges = {};
for (const id in B) {
  const tb = B[id][2], g = fn => track(F => F.badges[id] ? fn(F.badges[id]) : undefined, .05, tb);
  BK.badges[id] = { t0: tb, D: B[id][1], pos: g(b => camLocal([b.cx, b.cy])), size: g(b => [b.w, b.h]), round: g(b => b.r), col: track(F => F.badges[id] ? F.badges[id].col : undefined, .002, tb),
    op: g(b => b.op), io: g(b => 100 * b.io), ioSc: g(b => { const s = lerp(.6, 1, b.io); return [s, s]; }), shOp: g(b => b.shOp), shY: g(b => b.shY), shB: g(b => b.shB) };
}
BK.glow = { payment: track(F => F.glow.payment, .3), orders: track(F => F.glow.orders, .3) };
// lifting cards (their lift overlaps the cascade, so their z is written out)
BK.z = {}; for (const n of Object.keys(LIFTS)) BK.z[n] = track(F => -F['z_' + n], .05);      // AE z: negative = towards the camera
BK.wob = track(F => F.wob, .02, 3.3, 5.1);
// payout chart
BK.payHead = track(F => F.pay.pv > 0 ? [(6 + F.pay.hd[0]) / K, (80 + F.pay.hd[1]) / K] : undefined, .1, 5.0);
BK.payTrim = track(F => F.pay.trim, .05, 5.0);
BK.payTag = track(F => F.pay.pv > 0 ? [(F.pay.hd[0] - 8) / K, (F.pay.hd[1] + 58) / K] : undefined, .1, 5.0);
BK.payMaskX = track(F => F.pay.pv > 0 ? (6 + F.pay.hd[0]) / K : undefined, .1, 5.0);
// numbers ticking (hold keys, one per frame)
const ticks = (a, b, base, add) => { const r = []; for (let f = Math.round(a * FPS); f <= Math.round(b * FPS) + 1; f++) r.push([f / FPS, money(base + add * seg(f / FPS, a, b, TICK))]); return r.filter((x, i, A) => i === 0 || x[1] !== A[i - 1][1]); };
BK.net = ticks(2.2, 3.2, 0, 20774); BK.bal = ticks(5.05, 6.1, 143680, 20774);
BK.pill = { w: [[2.05, 200], [2.4, 120]] };
// depth of field and card shadows, baked (no expressions: AE 2020 threw "Internal error" on the self-referencing ones)
const dofAt = t => 2.2 * seg(t, .95, 1.9, HOUSE) * (1 - seg(t, 4.9, 5.6, HOUSE));
const sharpOf = n => t => 1 - cl(cardZ(n, t) / 8, 0, 1);          // a card nearer than 8 px to the viewer is in focus
BK.baseBlur = track(F => dofAt(F.t) / K, .05);
BK.fx = {};
for (const [n] of CAS) {
  const sh = sharpOf(n), b = LJ[n], x = (b[0] + b[2] / 2) * K - OX, y = (b[1] + b[3] / 2) * K - OY;
  const opA = t => 100 * cl((t - T0[n]) / .1, 0, 1), l = t => Math.max(0, cardZ(n, t));
  BK.fx[n] = {
    blur: track(F => dofAt(F.t) * sh(F.t) / K, .05),
    shP: track(F => [x, y + 3 + l(F.t) * .35, 1], .05),
    shS: track(F => { const c = cardC(n, F.t); return [100 * lerp(.92, 1, c), 100 * lerp(.25, 1, c), 100]; }, .05),
    shO: track(F => opA(F.t) / 100 * (5 + Math.min(22, l(F.t) / 4)), .05),
    shB: track(F => 5 + l(F.t) * .6, .05),
  };
}

const CARDS = CAS.map(([n, t0]) => ({ n, t0, box: LJ[n], lifts: !!LIFTS[n] }));
const DATA = { FPS, DUR, K, OX, OY, DX, DY, PERSP, CARDS, LJ: { bars: LJ.bars, bar_colour: LJ.bar_colour, net_value: LJ.net_value, kpi1: LJ.kpi1, payout: LJ.payout, chart: LJ.chart, kpi2: LJ.kpi2 },
  PTS: PTS.map(p => [(6 + p[0]) / K, (80 + p[1]) / K]), ROWS, BK, EZ, BADGES: Object.keys(B).map(id => ({ id, art: { b1: 'wechatpay', b2: 'alipay', b3: 'unionpay', b4: 'container', b5: 'parcel' }[id], row: B[id][4] })) };
const nKeys = JSON.stringify(BK).match(/\],\[/g).length;

// ---------------------------------------------------------------- the After Effects side
const section = String.raw`
    // ================================================================== "One platform" beat (VO 46.07-52.37)
    var D = __DATA__;
    var ART = {}, DASHF = {};
    function hexRGB(h) { h = String(h).replace("#", ""); return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255]; }
    function KB(prop, rows) { var r = [], i; for (i = 0; i < rows.length; i++) r.push([rows[i][0], rows[i][1], 0, 0]); K(prop, r); }
    // no expressions anywhere: what used to be an expression is sampled once per frame into linear keys
    function at(prop, t) { return prop.valueAtTime(t, true); }
    function bake(prop, fn) { var n = Math.round(D.DUR * D.FPS), rows = [], i; for (i = 0; i <= n; i++) rows.push([i / D.FPS, fn(i / D.FPS)]); while (prop.numKeys > 0) prop.removeKey(1); KB(prop, rows); }
    function lin(prop, fn) { KB(prop, [[0, fn(0)], [D.DUR, fn(D.DUR)]]); }
    function KE(prop, t0, v0, t1, v1, ez) { K(prop, [[t0, v0, null, ez[0]], [t1, v1, ez[1], null]]); }
    function rect(L, gi, w, h, r) { var ii = rectItem(L, gi, w, h, r); I(L, gi, ii).name = "rect"; return ii; }
    function rectP(L, mn) { return vroot(L).property("box").property("ADBE Vectors Group").property("rect").property(mn); }
    function fillP(L) { return vroot(L).property("box").property("ADBE Vectors Group").property("fill").property("ADBE Vector Fill Color"); }
    function shapeBox(comp, name, w, h, r, hexc) { var L = SL(comp, name), gi = addGroup(L, "box"), ii; rect(L, gi, w, h, r); ii = fillItem(L, gi, hexc); I(L, gi, ii).name = "fill"; return L; }
    // parent WITHOUT AE's compensation: plain "layer.parent = x" bakes the parent's current rotation/scale
    // into the child (inverse), which scaled the dashboard texts 355% and counter-rotated the cards.
    function pj(c, p) {
        if (typeof c.setParentWithJump === "function") { c.setParentWithJump(p); return; }
        c.parent = p;
        var t = c.property("ADBE Transform Group"), mns = ["ADBE Rotate X", "ADBE Rotate Y", "ADBE Rotate Z", "ADBE Orientation"], k;
        for (k = 0; k < mns.length; k++) { try { if (t.property(mns[k]).numKeys === 0) t.property(mns[k]).setValue(mns[k] === "ADBE Orientation" ? [0, 0, 0] : 0); } catch (e) { } }
        try { if (t.property("ADBE Scale").numKeys === 0) t.property("ADBE Scale").setValue([100, 100, 100]); } catch (e2) { }
    }
    function three(L) { L.threeDLayer = true; return L; }
    function slider(L, name, v) { var i = fxAdd(L, "ADBE Slider Control"); fx(L, i).name = name; fset(L, i, ["Slider", "ADBE Slider Control-0001"], v); return i; }

    function findAssets() {
        var here = File($.fileName).parent, tries = [here.fsName + "/Markpedia", here.parent.fsName + "/animations/Markpedia"], i, f;
        for (i = 0; i < tries.length; i++) { f = new Folder(tries[i]); if (f.exists && new File(f.fsName + "/layers/dashboard/base.png").exists) return f; }
        f = Folder.selectDialog("Select the 'Markpedia' folder (the one with layers/dashboard and art inside)");
        if (f && !new File(f.fsName + "/layers/dashboard/base.png").exists) { alert("That folder has no layers/dashboard/base.png."); return null; }
        return f;
    }
    function imp(file, into) { var f = new File(file); if (!f.exists) { note("Missing " + f.fsName); return null; } var it = app.project.importFile(new ImportOptions(f)); it.parentFolder = into; return it; }

    // the order row's content: 820 x 128 px, its own little comp; the pill narrows and turns green on the click
    function heroRowComp(into) {
        var c = app.project.items.addComp("Hero order row (content)", 820, 128, 1, D.DUR, D.FPS), L, amt, pill, a, b, i, w = D.BK.pill.w;
        c.parentFolder = into;
        L = TXT(c, "MKO-24117", { size: 28, color: "0B1B33", font: UI_BOLD }); P(L).setValue([34, 74]);
        L = TXT(c, "Nkeng Energy SARL", { size: 26, color: "7C8AA5", font: UI_FONT }); P(L).setValue([212, 73]);
        pill = shapeBox(c, "Pill", w[0][1], 52, 10, "FFF4DB");
        KE(rectP(pill, "ADBE Vector Rect Size"), w[0][0], [w[0][1], 52], w[1][0], [w[1][1], 52], D.EZ.HOUSE);
        KE(fillP(pill), w[0][0], RGB("FFF4DB"), w[1][0], RGB("E7F7EE"), D.EZ.HOUSE);
        bake(P(pill), function (t) { var s = at(rectP(pill, "ADBE Vector Rect Size"), t); return [786 - s[0] / 2, 64]; });
        a = TXT(c, "Awaiting", { size: 26, color: "A86E00", just: "C", font: UI_BOLD, name: "Awaiting" });
        b = TXT(c, "Paid", { size: 26, color: "11834A", just: "C", font: UI_BOLD, name: "Paid" });
        for (i = 0; i < 2; i++) { L = i ? b : a; bake(P(L), function (t) { return [at(P(pill), t)[0], 73]; }); }
        KE(O(a), w[0][0], 100, w[1][0], 0, D.EZ.HOUSE); KE(O(b), w[0][0], 0, w[1][0], 100, D.EZ.HOUSE);
        amt = TXT(c, "$20,774.20", { size: 30, color: "0B1B33", just: "R", font: UI_BOLD, name: "Amount" });
        bake(P(amt), function (t) { var s = at(rectP(pill, "ADBE Vector Rect Size"), t); return [786 - s[0] - 28, 74]; });
        return c;
    }

    // builds the beat's comp inside MK.folder and returns it (the film script nests it)
    function buildOnePlatform(dir) {
        var comp, fold, dashDir, artDir, bg, cam, ctrl, dash, L, sh, i, j, c, b, n, x, y, gi, ii, it, hero, heroK, heroC, cur, burst, base, m, items = {}, d, ref, lay, card, rows, tag, art;
        dashDir = dir.fsName + "/layers/dashboard/"; artDir = dir.fsName + "/art/";
        {
            fold = app.project.items.addFolder("dashboard layers"); fold.parentFolder = MK.folder;
            items.base = imp(dashDir + "base.png", fold);
            for (i = 0; i < D.CARDS.length; i++) items[D.CARDS[i].n] = imp(dashDir + D.CARDS[i].n + ".png", fold);
            fold = app.project.items.addFolder("badge art (swap for official logos)"); fold.parentFolder = MK.folder;
            for (i = 0; i < D.BADGES.length; i++) ART[D.BADGES[i].id] = imp(artDir + D.BADGES[i].art + ".png", fold);
            fold = app.project.items.addFolder("background light"); fold.parentFolder = MK.folder;
            n = ["bg_glow_periwinkle", "bg_glow_lilac", "bg_halo_ring", "bg_crescent"]; for (i = 0; i < n.length; i++) { ART[n[i]] = imp(artDir + n[i] + ".png", fold); if (!ART[n[i]]) throw new Error("missing art/" + n[i] + ".png"); }

            comp = app.project.items.addComp("Markpedia - One platform (VO 46.07-52.37)", CW, CH, 1, D.DUR, D.FPS);
            comp.parentFolder = MK.folder; comp.motionBlur = true;

            // ======== background (composed): ground, corner glows, halo ring whose warm crescent points at the group being talked about
            solid(comp, "F7F8FC", "BG ground");
            bg = nul(comp, "BG (parallax: half the camera push)");
            lin(P(bg), function (t) { return [960 - 3 * t, 540 - 1.5 * t]; });
            // soft shapes are the preview's own gradients rendered to PNG (no blur effect: AE blur on hard shapes leaves edges)
            L = comp.layers.add(ART.bg_glow_periwinkle); L.name = "BG glow periwinkle (sweeps the top edge)"; pj(L, bg);
            lin(P(L), function (t) { return [130 + 130 * t - 960, -70 + 10 * t - 540]; });
            L = comp.layers.add(ART.bg_glow_lilac); L.name = "BG glow lilac (bottom right)"; pj(L, bg);
            lin(P(L), function (t) { return [1800 - 60 * t - 960, 960 - 20 * t - 540]; });
            var halo = nul(comp, "Halo (centred on the orbit)"); pj(halo, bg); P(halo).setValue([0, -20]);
            KE(S(halo), 4.9, [100, 100], 6.0, [80, 80], D.EZ.HOUSE);
            bake(S(halo), function (t) { var v = at(S(halo), t), k = 1 + 0.012 * t; return [v[0] * k, v[1] * k]; });
            L = comp.layers.add(ART.bg_halo_ring); L.name = "Halo ring"; pj(L, halo); P(L).setValue([0, 0]);
            var piv = nul(comp, "Halo crescent pivot (turns to the topic)"); pj(piv, halo); P(piv).setValue([0, 0]);
            K(R(piv), [[1.7, 45, null, 75], [2.7, 180, 90, 75], [3.25, 180, 75, 75], [4.25, 380, 90, 75], [4.75, 380, 75, 75], [5.8, 540, 90, null]]);
            bake(R(piv), function (t) { return at(R(piv), t) + 7 * t; });
            L = comp.layers.add(ART.bg_crescent); L.name = "Halo crescent (warm)"; pj(L, piv); P(L).setValue([390, 0]);

            // ======== camera rig: constant push + slow pan, push-in on "one platform"
            cam = nul(comp, "CAM");
            lin(P(cam), function (t) { return [960 - 6 * t, 540 - 3 * t]; });
            KE(S(cam), 4.9, [100, 100], 6.27, [105, 105], D.EZ.PUSH);
            bake(S(cam), function (t) { var v = at(S(cam), t); return [v[0] + 2.5 * t, v[1] + 2.5 * t]; });
            bake(S(bg), function (t) { var v = 100 + (at(S(cam), t)[0] - 100) * 0.45; return [v, v]; });   // background: half the camera push
            ctrl = nul(comp, "CTRL");   // holds the voiceover markers

            // ======== orbit guide (dashed ellipse the badges ride), draws on with the payment badges
            L = SL(comp, "Orbit guide"); gi = addGroup(L, "orbit"); ellItem(L, gi, 1400, 720);
            ii = strokeItem(L, gi, "00244B", 2.2, true); I(L, gi, ii).property("ADBE Vector Stroke Opacity").setValue(16);
            m = I(L, gi, ii).property("ADBE Vector Stroke Dashes"); m.addProperty("ADBE Vector Stroke Dash 1");
            m = I(L, gi, ii).property("ADBE Vector Stroke Dashes"); m.addProperty("ADBE Vector Stroke Gap 1");
            m = I(L, gi, ii).property("ADBE Vector Stroke Dashes"); m.property("ADBE Vector Stroke Dash 1").setValue(3); m.property("ADBE Vector Stroke Gap 1").setValue(11);
            ii = trimItem(L, gi);
            I(L, gi, ii).property("ADBE Vector Trim Offset").setValue(-90);          // start drawing at 9 o'clock
            KE(I(L, gi, ii).property("ADBE Vector Trim End"), 2.0, 0, 3.9, 100, D.EZ.HOUSE);
            pj(L, cam); P(L).setValue([0, -40]);
            lin(R(L), function (t) { return 2 * t; });
            KE(S(L), 4.9, [100, 100], 6.0, [75, 75], D.EZ.HOUSE); KE(O(L), 5.2, 100, 6.0, 0, D.EZ.HOUSE);

            // ======== 3D camera matching the preview's perspective (2600 px, centred on the dashboard)
            c = comp.layers.addCamera("Camera (perspective 2600)", [960, 540]);
            c.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([960, 513.75, 0]);
            c.property("ADBE Transform Group").property("ADBE Position").setValue([960, 513.75, -D.PERSP]);
            c.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(D.PERSP);

            // ======== dashboard plane: arrives tilted (house 75/90), keeps a slow turn
            dash = three(nul(comp, "DASH plane")); pj(dash, cam);
            K(P(dash), [[0, [0, -26.25 + 260, 0], null, 75], [1.2, [0, -26.25, 0], 90, null]]);
            bake(P(dash), function (t) { var v = at(P(dash), t); return [v[0] - 5 * t, v[1], v[2]]; });
            KE(tr(dash, "ADBE Rotate X"), 0, -34, 1.2, -14, D.EZ.HOUSE); bake(tr(dash, "ADBE Rotate X"), function (t) { return at(tr(dash, "ADBE Rotate X"), t) + 0.35 * t; });
            KE(tr(dash, "ADBE Rotate Y"), 0, 34, 1.2, 14, D.EZ.HOUSE); bake(tr(dash, "ADBE Rotate Y"), function (t) { return at(tr(dash, "ADBE Rotate Y"), t) - 0.8 * t; });
            KE(R(dash), 0, 6, 1.2, 2, D.EZ.HOUSE);

            // base: the page with empty wells; it unfolds out of the sidebar
            base = three(comp.layers.add(items.base)); base.name = "Dashboard base (empty wells)"; pj(base, dash);
            P(base).setValue([0, 0, 2]); S(base).setValue([D.K * 100, D.K * 100, 100]);
            K(O(base), [[0, 0, 0, 0], [0.3, 100, 0, 0]]);
            m = base.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); m = base.property("ADBE Mask Parade").property(1);
            K(m.property("ADBE Mask Shape"), [[0.12, rrShape(3840 * 0.12 / 2, 1080, 3840 * 0.12, 2160, 12 / D.K), null, 75], [0.95, rrShape(1920, 1080, 3840, 2160, 12 / D.K), 90, null]]);
            i = blur(base, 0); KB(blurProp(base, i), D.BK.baseBlur);

            // cards: each grows up out of its well (scale-Y 25 -> 100 %, z 70 px -> 0, land 77/95); some lift out later
            for (i = 0; i < D.CARDS.length; i++) {
                card = D.CARDS[i]; b = card.box; n = card.n;
                x = (b[0] + b[2] / 2) * D.K - D.OX; y = (b[1] + b[3] / 2) * D.K - D.OY;
                // its shadow lies on the plane and spreads as the card lifts
                sh = three(shapeBox(comp, n + " shadow", b[2] * D.K, b[3] * D.K, 8, "00244B")); pj(sh, dash);
                lay = three(comp.layers.add(items[n])); lay.name = n; pj(lay, dash); lay.motionBlur = true;
                S(lay).setValue([D.K * 100, D.K * 100, 100]);
                K(S(lay), [[card.t0, [0.92 * D.K * 100, 0.25 * D.K * 100, 100], null, D.EZ.LAND[0]], [card.t0 + 0.6, [D.K * 100, D.K * 100, 100], D.EZ.LAND[1], null]]);
                K(O(lay), [[card.t0, 0, 0, 0], [card.t0 + 0.1, 100, 0, 0]]);
                if (card.lifts) { rows = []; for (j = 0; j < D.BK.z[n].length; j++) rows.push([D.BK.z[n][j][0], [x, y, D.BK.z[n][j][1]]]); KB(P(lay), rows); }
                else K(P(lay), [[card.t0, [x, y, -70], null, D.EZ.LAND[0]], [card.t0 + 0.6, [x, y, 0], D.EZ.LAND[1], null]]);
                if (n === "alert1") KB(R(lay), D.BK.wob);
                j = blur(lay, 0); KB(blurProp(lay, j), D.BK.fx[n].blur);
                KB(P(sh), D.BK.fx[n].shP); KB(S(sh), D.BK.fx[n].shS); KB(O(sh), D.BK.fx[n].shO);
                j = blur(sh, 6); KB(blurProp(sh, j), D.BK.fx[n].shB);
                DASHF[n] = lay;
            }
            // chart bars: separate layers that grow (3 frames apart); Sunday jumps when the order is paid
            for (i = 0; i < D.LJ.bars.length; i++) {
                b = D.LJ.bars[i];
                L = three(SL(comp, "bar " + (i + 1))); gi = addGroup(L, "bar"); rectItem(L, gi, b[2], b[3], 0, 0, -b[3] / 2); fillItem(L, gi, D.LJ.bar_colour.replace("#", ""));
                pj(L, DASHF.chart); P(L).setValue([b[0] - D.LJ.chart[0] + b[2] / 2, b[1] + b[3] - D.LJ.chart[1], -1]);
                rows = [[0.85 + i * 0.1, [100, 0, 100], null, D.EZ.LAND[0]], [1.55 + i * 0.1, [100, 100, 100], D.EZ.LAND[1], null]];
                if (i === 6) { rows[1][3] = D.EZ.LAND[0]; rows.push([2.3, [100, 100, 100], D.EZ.LAND[1], D.EZ.LAND[0]]); rows.push([2.9, [100, 112.7, 100], D.EZ.LAND[1], null]); }
                K(S(L), rows);
                j = blur(L, 0); KB(blurProp(L, j), D.BK.fx.chart.blur);
            }
            // Net Profit ticks to $20,774 after the click
            b = D.LJ.net_value;
            L = three(TXT(comp, "0", { size: 15 / D.K, color: "0B1B33", font: UI_BOLD, name: "Net Profit value" })); pj(L, DASHF.kpi1);
            P(L).setValue([b[0] - D.LJ.kpi1[0] + 16, b[1] - D.LJ.kpi1[1] + 12 + 15 / D.K * 0.78, -1]);
            for (i = 0; i < D.BK.net.length; i++) setText(L, D.BK.net[i][0], D.BK.net[i][1]);
            j = blur(L, 0); KB(blurProp(L, j), D.BK.fx.kpi1.blur);
            // payout: balance ticks, the line draws with the value tag riding its head
            L = three(TXT(comp, "Available", { size: 7 / D.K, color: "7C8AA5", font: UI_FONT, name: "Payout label" })); pj(L, DASHF.payout); P(L).setValue([9 / D.K, (38 + 7) / D.K, -1]);
            L = three(TXT(comp, "$143,680", { size: 16 / D.K, color: "0B1B33", font: UI_BOLD, name: "Payout balance" })); pj(L, DASHF.payout); P(L).setValue([9 / D.K, (47 + 14) / D.K, -1]);
            for (i = 0; i < D.BK.bal.length; i++) setText(L, D.BK.bal[i][0], D.BK.bal[i][1]);
            L = three(SL(comp, "Payout area")); gi = addGroup(L, "area"); rows = D.PTS.concat([[D.PTS[D.PTS.length - 1][0], (80 + 108) / D.K], [D.PTS[0][0], (80 + 108) / D.K]]);
            pathItem(L, gi, rows, true); fillItem(L, gi, "C8102E", 18); pj(L, DASHF.payout); P(L).setValue([0, 0, -0.5]);
            m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); m = L.property("ADBE Mask Parade").property(1);
            rows = []; for (i = 0; i < D.BK.payMaskX.length; i++) { x = D.BK.payMaskX[i][1]; rows.push([D.BK.payMaskX[i][0], rrShape(x / 2, 1000, Math.max(1, x), 2000, 0), 0, 0]); }
            K(m.property("ADBE Mask Shape"), rows);
            L = three(SL(comp, "Payout line")); gi = addGroup(L, "line"); pathItem(L, gi, D.PTS, false); strokeItem(L, gi, "C8102E", 2.2 / D.K, true);
            ii = trimItem(L, gi); KB(I(L, gi, ii).property("ADBE Vector Trim End"), D.BK.payTrim); pj(L, DASHF.payout); P(L).setValue([0, 0, -1]);
            L = three(SL(comp, "Payout line head")); gi = addGroup(L, "dot"); ellItem(L, gi, 6.8 / D.K, 6.8 / D.K); strokeItem(L, gi, "C8102E", 2 / D.K); fillItem(L, gi, "FFFFFF");
            pj(L, DASHF.payout); rows = []; for (i = 0; i < D.BK.payHead.length; i++) rows.push([D.BK.payHead[i][0], [D.BK.payHead[i][1][0], D.BK.payHead[i][1][1], -1.5]]); KB(P(L), rows);
            K(O(L), [[5.05, 0, 0, 0], [5.1, 100, 0, 0]]);
            tag = three(shapeBox(comp, "Payout value tag", 48 / D.K, 14 / D.K, 4 / D.K, "00244B")); pj(tag, DASHF.payout);
            rows = []; for (i = 0; i < D.BK.payTag.length; i++) rows.push([D.BK.payTag[i][0], [D.BK.payTag[i][1][0] + 24 / D.K, D.BK.payTag[i][1][1] + 7 / D.K, -2]]); KB(P(tag), rows);
            K(O(tag), [[5.05, 0, 0, 0], [5.1, 100, 0, 0]]);
            L = three(TXT(comp, "+$20,774", { size: 7 / D.K, color: "FFFFFF", just: "C", font: UI_BOLD, name: "Payout value tag text" })); pj(L, tag); P(L).setValue([0, 2.6 / D.K, -0.5]);
            // sidebar rows that light up as a badge becomes them
            for (n in D.ROWS) {
                L = three(shapeBox(comp, "Sidebar glow: " + n, 430 * D.K, 80 * D.K, 6, "C8102E")); pj(L, dash);
                P(L).setValue([(36 + 215) * D.K - D.OX, D.ROWS[n] * D.K - D.OY, -0.5]); L.blendingMode = BlendingMode.SCREEN;
                KB(O(L), D.BK.glow[n]);
            }

            // ======== hero order row: the Total Orders card's shape stretches out into it
            sh = shapeBox(comp, "Hero row shadow", 100, 100, 18, "00244B"); pj(sh, cam);
            hero = shapeBox(comp, "Hero row (morph)", 100, 100, 8, "FFFFFF"); pj(hero, cam); hero.motionBlur = true;
            KB(P(hero), D.BK.heroPos); KB(rectP(hero, "ADBE Vector Rect Size"), D.BK.heroSize); KB(rectP(hero, "ADBE Vector Rect Roundness"), D.BK.heroRound);
            K(O(hero), [[D.BK.heroPos[0][0] - 1 / D.FPS, 0, 0, 0, true], [D.BK.heroPos[0][0], 100, 0, 0, true]]);
            ref = "thisComp.layer(\"Hero row (morph)\")";
            bake(P(sh), function (t) { var v = at(P(hero), t); return [v[0], v[1] + 20]; });
            bake(rectP(sh, "ADBE Vector Rect Size"), function (t) { return at(rectP(hero, "ADBE Vector Rect Size"), t); });
            bake(O(sh), function (t) { return at(O(hero), t) * 0.22; }); blur(sh, 40);
            heroK = comp.layers.add(items.kpi2); heroK.name = "Hero row: Total Orders card (fades out)"; pj(heroK, hero); heroK.motionBlur = true;
            P(heroK).setValue([0, 0]); KB(S(heroK), D.BK.heroKScale); KB(O(heroK), D.BK.heroKOp);
            heroC = comp.layers.add(heroRowComp(MK.folder)); heroC.name = "Hero row: content (fades in)"; pj(heroC, hero); heroC.motionBlur = true;
            A(heroC).setValue([0, 0]); KB(P(heroC), D.BK.heroCPos); KB(S(heroC), D.BK.heroCScale); KB(O(heroC), D.BK.heroCOp);

            // ======== badges: budded from the Paid pill / the out-of-stock alert, ride the orbit, become their sidebar row
            for (i = 0; i < D.BADGES.length; i++) {
                n = D.BADGES[i].id; d = D.BK.badges[n];
                sh = shapeBox(comp, n + " shadow", 100, 100, 50, "00244B"); pj(sh, cam);
                L = shapeBox(comp, n + " " + D.BADGES[i].art + " (morph)", 100, 100, 10, "FFFFFF"); pj(L, cam); L.motionBlur = true;
                KB(P(L), d.pos); KB(rectP(L, "ADBE Vector Rect Size"), d.size); KB(rectP(L, "ADBE Vector Rect Roundness"), d.round); KB(fillP(L), d.col);
                rows = [[d.t0 - 1 / D.FPS, 0, 0, 0, true]]; for (j = 0; j < d.op.length; j++) rows.push([d.op[j][0], d.op[j][1], 0, 0]); K(O(L), rows);
                ref = "thisComp.layer(\"" + L.name + "\")";
                j = slider(sh, "offset", 0); KB(fp(sh, j, ["Slider", "ADBE Slider Control-0001"]), d.shY);
                bake(P(sh), function (t) { var v = at(P(L), t); return [v[0], v[1] + at(fp(sh, j, ["Slider", "ADBE Slider Control-0001"]), t)]; });
                bake(rectP(sh, "ADBE Vector Rect Size"), function (t) { return at(rectP(L, "ADBE Vector Rect Size"), t); });
                bake(rectP(sh, "ADBE Vector Rect Roundness"), function (t) { return at(rectP(L, "ADBE Vector Rect Roundness"), t); });
                rows = [[d.t0 - 1 / D.FPS, 0, 0, 0, true]]; for (j = 0; j < d.shOp.length; j++) rows.push([d.shOp[j][0], d.shOp[j][1], 0, 0]); K(O(sh), rows);
                j = blur(sh, 14); KB(blurProp(sh, j), d.shB);
                if (ART[n]) {
                    art = comp.layers.add(ART[n]); art.name = n + " art"; pj(art, L); P(art).setValue([0, 0]); art.motionBlur = true;
                    rows = []; for (j = 0; j < d.ioSc.length; j++) rows.push([d.ioSc[j][0], [d.ioSc[j][1][0] * 100 / 3, d.ioSc[j][1][1] * 100 / 3]]); KB(S(art), rows);
                    KB(O(art), d.io);
                }
                if (n === "b1") {
                    c = SL(comp, "b1 notification dot"); gi = addGroup(c, "dot"); ellItem(c, gi, 20, 20); strokeItem(c, gi, "FFFFFF", 3); fillItem(c, gi, "E5243B");
                    pj(c, L); bake(P(c), function (t) { var s = at(rectP(L, "ADBE Vector Rect Size"), t); return [s[0] * 0.35, -s[1] * 0.35]; });
                    KB(O(c), d.io);
                }
            }

            // ======== cursor (screen space): anchored at its tip, bowed arc, leans into travel, keeps gliding after the click
            burst = SL(comp, "Click burst"); gi = addGroup(burst, "dashes");
            for (i = 0; i < 6; i++) { x = Math.cos((-90 + 60 * i) * Math.PI / 180); y = Math.sin((-90 + 60 * i) * Math.PI / 180); pathItem(burst, gi, [[30 * x, 30 * y], [52 * x, 52 * y]], false); }
            strokeItem(burst, gi, "C8102E", 5, true); P(burst).setValue(D.BK.clickAt); KB(O(burst), D.BK.burstOp); KB(S(burst), D.BK.burstSc);
            cur = SL(comp, "Cursor (anchor at the tip)"); gi = addGroup(cur, "arrow");
            pathItem(cur, gi, [[0, 0], [0, 23.5], [5.6, 18.1], [9.4, 27], [13.2, 25.4], [9.5, 16.8], [17, 16.8]], true);
            strokeItem(cur, gi, "FFFFFF", 1.4); fillItem(cur, gi, "0A0A0C"); cur.motionBlur = true;
            KB(P(cur), D.BK.curPos); KB(R(cur), D.BK.curRot);
            K(S(cur), [[1.98, [245.45, 245.45], 0, 0, true], [2.12, [218.45, 218.45], 0, 0, true], [2.13, [245.45, 245.45], 0, 0, true]]);
            S(cur).setValueAtTime(0, [245.45, 245.45]);
            K(O(cur), [[0, 0, 0, 0, true], [1.0, 100, 0, 0, true], [3.4, 0, 0, 0, true]]);
            marker(cur, 2.0, "click: Awaiting -> Paid");

            marker(comp.layer("CTRL"), 0.9, "order management"); marker(comp.layer("CTRL"), 2.1, "cross-border payments");
            marker(comp.layer("CTRL"), 3.4, "international logistics"); marker(comp.layer("CTRL"), 4.9, "together in one platform");
        }
        return comp;
    }
    function run() {
        var dir = findAssets(), comp;
        if (!dir) { alert("No Markpedia folder chosen. Nothing was made."); return; }
        app.beginUndoGroup("Markpedia - one platform");
        try {
            MK.folder = app.project.items.addFolder("Markpedia - one platform");
            comp = buildOnePlatform(dir);
            comp.openInViewer();
        } catch (e) { alert("Something went wrong: " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); }
        finally { app.endUndoGroup(); }
        if (MK.warn.length) alert("Notes:\\n" + MK.warn.slice(0, 20).join("\\n"));
    }
`.replace('__DATA__', JSON.stringify(DATA));

const head = `/*
 Markpedia - "one platform" beat (VO 46.07-52.37, 6.3 s at 30 fps). After Effects 2020 (17.x) or later.
 File > Scripts > Run Script File... Keep the "Markpedia" folder (with layers/dashboard and art inside) next to this
 file, or pick it when asked. Builds one comp in a folder "Markpedia - one platform".
 It is the After Effects version of the browser preview animatic_one_platform_v3.mp4.
 Generated by tools/make_markpedia_one_platform.js - edit that, not this file.
*/
(function () {
`;
module.exports = { section, lib, DATA };
if (require.main !== module) return;
const out = head + lib + section + '\n    run();\n})();\n';
fs.writeFileSync(path.join(root, 'animations', 'Markpedia_OnePlatform.jsx'), out);
console.log('written', out.length, 'bytes,', nKeys, 'baked keys; hero born', JSON.stringify(born.hero.map(v => +v.toFixed(1))));
