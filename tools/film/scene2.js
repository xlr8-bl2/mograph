// Scene 2 of the Markpedia film: VO 52.37 -> 86.2 ("Spend less time managing trade complexities ..." to the logo).
// Same world rules as scene 1: one 3D camera travels through it, every element enters and leaves through a Gaussian
// blur, every transition goes through a full-frame blur, nothing ever fully stops, no expressions.
// node tools/film/scene2.js  -> returns the Film (module) or writes scene2.json (CLI)
'use strict';
const fs = require('fs'), path = require('path');
const { Film, C } = require('./engine');
const { measure } = require('./measure_text');

const ROOT = path.join(__dirname, '..', '..');
const FILMDIR = path.join(ROOT, 'animations', 'Markpedia', 'film');
const T0 = 3142 / 60, T1 = 86.2;                 // 52.367 -> 86.2 (scene 1 ends on the frame before)
const ONEP_LAST = 6.3 - 1 / 30;                   // the one-platform comp's last frame: scene 2 opens on it
const ZOOM = 2666.7;

const RED = [0.784, 0.063, 0.18], NAVY = [0, 0.141, 0.294], GROUND = [0.953, 0.961, 0.98], WHITE = [1, 1, 1];
const INK = '#1F2430', REDH = '#C8102E', GREY = '#7C8AA5';

const lerp = (a, b, u) => a + (b - a) * u;
const lerpV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const H = C.bez(0.75, 0.9);
const S3 = s => [s, s, s];

function build() {
  const F = new Film({ T0, T1, title: 'Markpedia - Scene 2 (52.37-86.2)' });
  // ---------------------------------------------------------------- assets
  const man = f => JSON.parse(fs.readFileSync(path.join(FILMDIR, f), 'utf8'));
  const mp = man('manifest_photos.json'), ma = man('manifest_art.json').items, AF = man('manifest_art.json').africa;
  for (const [k, v] of Object.entries(mp)) F.asset(k, { file: 'film/' + v.file, w: v.w, h: v.h, type: 'image' });
  for (const [k, v] of Object.entries(ma)) F.asset(k, { file: 'film/' + v.file, w: v.w, h: v.h, type: 'image' });
  const PC = man('scene2_pieces.json');
  for (const [k, v] of Object.entries(PC.files)) if (typeof v[2] === 'string') F.asset(k, { file: 'film/' + v[2], w: v[0], h: v[1], type: 'image' });
  F.asset('badge_verified', { file: 'film/badge_verified.png', w: 200, h: 200, type: 'image' });
  F.asset('bg_dots', { file: 'film/bg_dots.png', w: 2400, h: 2400, type: 'image' });
  for (const k of ['bg_orb', 'bg_orb_blue', 'bg_orb_pink']) F.asset(k, { file: 'film/' + k + '.png', w: 400, h: 400, type: 'image' });
  F.asset('onep', { w: 1920, h: 1080, type: 'precomp' });

  // ---------------------------------------------------------------- the world: one zone per beat, the camera travels between
  const DASH = [960, 540, 0];                     // the dashboard scene 1 ends on
  const GROW = [3000, 520, 1800];                 // Orders Trend: "more time growing your business"
  const PZ = 4200, PY = 520, PX = [3800, 4800, 5800];   // the three supplier panels
  const MAPC = [8350, 560, PZ], MS = 0.45;        // Africa, standing in the panels' plane (the channel runs to it)
  const CARD = [7560, 560, PZ - 12];              // the product card, in the ocean west of Africa
  const GRID = [11300, 540, PZ];                  // the supplier slots
  const BROW = [14200, 540, 6400], WECH = [15350, 600, 6300], LOGOP = [17000, 540, 6400];
  const SLOT_E = [3, 6, 9];                       // the empty slots (index into the 4 x 3 grid)
  const slotPos = i => [GRID[0] + (i % 4 - 1.5) * 290, GRID[1] + (Math.floor(i / 4) - 1) * 290 + 20, GRID[2]];
  const REGS = slotPos(6), REG = [REGS[0], REGS[1], 7300];

  const WP = [ // t, target, yaw, pitch, dist, ease arriving here
    [T0, DASH, 0, 0, ZOOM],
    [53.5, [990, 560, 260], 12, -3, 4300, 'F'],                   // pull back and turn: the work piles up around the dashboard
    [55.2, [1080, 545, 260], 5, -2, 4650, 'S'],                   // drift through it
    [56.15, GROW, 0, 0, 2350, 'F'],                               // onto Orders Trend as it grows
    [57.45, [GROW[0] + 120, GROW[1], GROW[2]], -5, 0, 2250, 'S'],
    [58.6, [PX[0], PY + 60, PZ], 10, 0, 2600, 'F'],                    // manufacturer
    [59.7, [PX[1], PY + 60, PZ], 0, 0, 2600, 'FP'],                    // wholesaler
    [60.75, [PX[2], PY + 60, PZ], -9, 0, 2600, 'FP'],                  // trading company
    [61.9, [5000, 700, PZ], -3, 0, 5400, 'F'],                    // all three, the lines leave them
    [63.45, [8000, 580, PZ], -6, 0, 3500, 'F'],                   // follow the channel to Africa
    [64.7, [CARD[0] - 300, CARD[1], CARD[2]], 3, 0, 2300, 'F'],   // the product card, quality seal
    [66.6, [CARD[0] - 280, CARD[1], CARD[2]], 1, 0, 2150, 'S'],
    [67.75, [7980, 470, PZ], -5, 0, 3700, 'F'],                   // pull back: arcs to new markets
    [69.2, [8060, 470, PZ], -9, 0, 3550, 'S'],
    [70.35, GRID, 6, 0, 3450, 'F'],                               // the supplier slots
    [72.6, [GRID[0] + 30, GRID[1], GRID[2]], 2, 0, 3250, 'S'],
    [73.35, REGS, 0, 0, 1250, [80, 18]],                           // dives at the open slot...
    [73.95, REG, 0, 0, 2666.7, [18, 88]],                          // ...through it, onto registration
    [74.6, REG, 0, 0, 2580, 'S'],
    [75.55, BROW, 0, 0, 2950, 'F'],                              // the browser
    [77.9, BROW, 0, 0, 2800, 'S'],
    [79.05, [14720, 560, 6350], -5, 0, 3350, 'F'],                 // the WeChat card joins it
    [81.95, [14780, 560, 6350], -3, 0, 3250, 'S'],
    [83.2, LOGOP, 0, 0, ZOOM, 'F'],                                // the logo, square on
    [T1, LOGOP, 0, 0, 2560, 'S'],                                  // a slow push that comes to rest on the last frame
  ];
  const EZN = { H: [75, 90], P: [74, 74], W: [62, 29], S: [50, 50], G: [22, 72], F: [88, 93], FP: [86, 86] };
  const chan = get => t => {
    if (t <= WP[0][0]) return get(WP[0]); const n = WP.length; if (t >= WP[n - 1][0]) return get(WP[n - 1]);
    let i = 0; while (WP[i + 1][0] < t) i++;
    const e = Array.isArray(WP[i + 1][5]) ? WP[i + 1][5] : EZN[WP[i + 1][5]], u = C.bez(e[0] / 100, e[1] / 100)((t - WP[i][0]) / (WP[i + 1][0] - WP[i][0]));
    const a = get(WP[i]), b = get(WP[i + 1]);
    return Array.isArray(a) ? a.map((v, d) => v + (b[d] - v) * u) : a + (b - a) * u;
  };
  const tgtF = chan(w => w[1]), yawF = chan(w => w[2]), pitF = chan(w => w[3]), distF = chan(w => w[4]);
  // a slow drift on its own null keeps the camera alive between moves; it settles to rest under the logo
  const DR = [[T0, [0, 0, 0]], [82.4, [60, -14, -90], 'lin'], [T1, [60, -14, -90], 'H']];
  const driftF = t => { if (t >= 82.4) return DR[1][1]; return lerpV(DR[0][1], DR[1][1], cl((t - T0) / (82.4 - T0), 0, 1)); };
  const drift = F.add({ type: 'null', name: 'CAM drift (never stops)' });
  DR.forEach(d => drift.key('pos', d[0], d[1], d[2] || 'H'));
  const tgt = F.add({ type: 'null', name: 'CAM target', parent: drift });
  const yaw = F.add({ type: 'null', name: 'CAM yaw', parent: tgt });
  const pit = F.add({ type: 'null', name: 'CAM pitch', parent: yaw });
  const cam = F.add({ type: 'camera', name: 'Camera', parent: pit, mb: false });
  WP.forEach(w => {
    const ez = w[5] || 'H';
    tgt.key('pos', w[0], w[1], ez); yaw.key('ry', w[0], w[2], ez); pit.key('rx', w[0], w[3], ez); cam.key('pos', w[0], [0, 0, -w[4]], ez);
  });
  F.camera = cam;
  F.dof = { amount: t => 10 * H(cl((t - 52.75) / 0.5, 0, 1)) * (1 - H(cl((t - 82.3) / 0.7, 0, 1))), focus: t => distF(t), max: 30 };
  // where the camera is: pitch frame (camera = this * T(0,0,-dist))
  const rigM = t => C.mul(C.mul(C.mul(C.T(...driftF(t)), C.T(...tgtF(t))), C.Ry(yawF(t))), C.Rx(pitF(t)));
  const camAt = t => { const m = C.mul(rigM(t), C.T(0, 0, -distF(t))); return [m[3], m[7], m[11]]; };

  // ---------------------------------------------------------------- helpers
  const add = o => F.add(o);
  function blurIn(L, t, s, o = {}) {
    const d = o.d || 0.55, b = o.b === undefined ? 26 : o.b, k = o.k === undefined ? 0.72 : o.k;
    L.key('op', t, 0, 'hold').key('op', t + d * 0.45, 100, 'S');
    L.key('blur', t, b, 'hold').key('blur', t + d, 0, 'O');
    if (s !== null) L.key('scale', t, S3(s * k), 'hold').key('scale', t + d, S3(s), 'O');
    return L;
  }
  function blurOut(L, t, s, o = {}) {
    const d = o.d || 0.45, b = o.b === undefined ? 30 : o.b;
    L.key('op', t, 100).key('op', t + d, 0, 'I');
    L.key('blur', t, 0).key('blur', t + d, b, 'I');
    if (s !== null && o.k !== undefined) L.key('scale', t, S3(s)).key('scale', t + d, S3(s * o.k), 'I');
    return L;
  }
  const img = (src, name, pos, s, o = {}) => add(Object.assign({ type: 'image', src, name, pos, scale: S3(s) }, o));
  // pops in with a bounce (the kinetic type's entrance, for objects): scale k -> 106 % -> 98 % -> 100 %
  function bounceIn(L, t, s, o = {}) {
    const k = o.k === undefined ? 0.4 : o.k;
    L.key('scale', t, S3(s * k), 'hold').key('scale', t + 0.3, S3(s * 1.06), 'O').key('scale', t + 0.5, S3(s * 0.98), 'S').key('scale', t + 0.7, S3(s), 'S');
    L.key('op', t, 0, 'hold').key('op', t + 0.16, 100, 'S');
    L.key('blur', t, o.b === undefined ? 20 : o.b, 'hold').key('blur', t + 0.4, 0, 'O');
    return L;
  }
  // a soft long shadow under a card (a blurred navy rectangle just behind it)
  function shadow(parent, w, h, pos, t0, t1, op = 16) {
    return add({ type: 'rect', name: (parent.name || 'card') + ' shadow', parent, size: [w, h], round: 30, fill: NAVY, op, blur: 36, pos, dof: false }).span(t0, t1);
  }
  // a screen-facing frame: a null whose units are screen pixels as the camera sees them at time t, centred at (sx, sy)
  // d px in front of the lens. It stays put in the world (so it has parallax as the camera moves on).
  function hud(name, t, sx, sy, d, t0, t1) {
    const p = C.app(rigM(t), [(sx - 960) * d / ZOOM, (sy - 540) * d / ZOOM, d - distF(t)]);
    const n = add({ type: 'null', name: name + ' (faces camera)', pos: [p[0], p[1], p[2]], ry: yawF(t) }).span(t0, t1);
    return add({ type: 'null', name: name + ' (pitch)', parent: n, rx: pitF(t), scale: S3(d / ZOOM * 100) }).span(t0, t1);
  }
  // a layer's front: After Effects sorts 3D layers by the distance to their anchor, so pieces lying on a card can slip
  // behind it when the camera turns. The pieces ride on a null lifted dz world px toward the camera and scaled down
  // by the same perspective, so from the landing camera (D away) they sit exactly on the card.
  function front(parent, D, dz, c, ps) {
    const k = (D - dz) / D;
    return add({ type: 'null', name: (parent.name || '') + ' (front)', parent, anchor: [c[0], c[1], 0], pos: [c[0], c[1], -dz / ps], scale: S3(k * 100) }).span(parent.in, parent.out);
  }
  // emphasis ring: a thin ring draws itself round a circle, one pulse ring opens outward and fades
  function ringPulse(parent, c, R, col, t, t1, w = 4) {
    const circ = []; for (let a = 0; a <= 64; a++) { const u = a / 64 * 2 * Math.PI - Math.PI / 2; circ.push([R * Math.cos(u), R * Math.sin(u)]); }
    const ring = add({ type: 'path', name: (parent.name || '') + ' accent ring', parent, pts: circ, closed: false, stroke: col, sw: w, trim: 0, pos: [c[0], c[1], (c[2] || 0) - 2] }).span(t, t1);
    ring.key('trim', t, 0, 'hold').key('trim', t + 0.8, 100, 'H');
    ring.key('rz', t, -40, 'lin').key('rz', t1, 30, 'lin');
    const pulse = add({ type: 'ellipse', name: (parent.name || '') + ' pulse ring', parent, pos: [c[0], c[1], (c[2] || 0) - 3], size: [2 * R, 2 * R], stroke: col, sw: w * 1.4 }).span(t + 0.1, t + 1.2);
    pulse.key('scale', t + 0.12, S3(100), 'hold').key('scale', t + 1.15, S3(136), 'O');
    pulse.key('op', t + 0.12, 90, 'hold').key('op', t + 1.15, 0, 'S');
    return ring;
  }
  // kinetic type (Arial): one layer per word, each enters on its word with a bounce and leaves through a blur.
  // out: null keeps the line to the end of the scene.
  function typeset(name, parent, lines, o) {
    const out = [];
    for (const ln of lines) {
      const words = ln.text.split(' '), prefix = [];
      for (let i = 0; i < words.length; i++) prefix.push(words.slice(0, i).join(' ') + (i ? ' ' : ''));
      const W = measure(prefix.map(p => [p, ln.size, !!ln.bold]).concat([[ln.text, ln.size, !!ln.bold]]));
      const full = W[W.length - 1], x0 = (ln.x || 0) + (o.just === 'C' ? -full / 2 : 0);
      words.forEach((w, i) => {
        const t = ln.cues[i], x = x0 + (i ? W[i] : 0), oo = ln.out !== undefined ? ln.out : o.out;
        const tOut = oo === null ? null : oo + 0.04 * i, room = tOut === null ? 2 : tOut - t;
        const L = add({ type: 'text', name: name + ': ' + w, parent, text: w, fsize: ln.size, color: (ln.colors && ln.colors[i]) || ln.color || INK, just: 'L', font: { bold: !!ln.bold }, pos: [x, ln.y + 46, 0], dof: false }).span(t - 0.05, tOut === null ? T1 : tOut + 0.5);
        const f = Math.min(1, (room - 0.03) / 0.68), b1 = t + 0.3 * f, b2 = t + 0.5 * f, b3 = t + 0.68 * f, dIn = Math.min(0.75, room - 0.02);
        L.key('pos', t, [x, ln.y + 70, 0], 'hold').key('pos', b1, [x, ln.y - 14, 0], 'O').key('pos', b2, [x, ln.y + 4, 0], 'S').key('pos', b3, [x, ln.y, 0], 'S');
        L.key('scale', t, [72, 72, 100], 'hold').key('scale', b1, [106, 106, 100], 'O').key('scale', b2, [98, 98, 100], 'S').key('scale', b3, [100, 100, 100], 'S');
        L.key('op', t, 0, 'hold').key('op', t + Math.min(0.28, dIn), 100, 'S');
        L.key('blur', t, 24, 'hold').key('blur', t + Math.min(0.6, dIn), 0, 'O');
        if (tOut !== null) {
          L.key('pos', tOut, [x, ln.y - 8, 0], 'lin').key('pos', tOut + 0.45, [x, ln.y - 40, 0], 'I');
          L.key('op', tOut, 100).key('op', tOut + 0.45, 0, 'I');
          L.key('blur', tOut, 0).key('blur', tOut + 0.45, 28, 'I');
        } else L.key('pos', T1, [x, ln.y - 6, 0], 'lin');            // keeps rising a hair: never fully stops
        out.push(L);
      });
    }
    return out;
  }
  // typed text: one hold key per character (and a caret that follows and blinks)
  function typer(name, parent, text, size, pos, t0, t1, o = {}) {
    const L = add({ type: 'text', name, parent, text: ' ', fsize: size, color: o.color || INK, just: 'L', font: { bold: !!o.bold }, pos, dof: false }).span(t0 - 0.05, o.end || T1);
    const cues = o.cues || text.split('').map((_, i) => t0 + (t1 - t0) * i / Math.max(1, text.length - 1));
    L.key('text', t0 - 0.05, ' ', 'hold');
    for (let i = 0; i < text.length; i++) L.key('text', cues[i], text.slice(0, i + 1), 'hold');
    const W = measure(text.split('').map((_, i) => [text.slice(0, i + 1), size, !!o.bold]));
    const car = add({ type: 'rect', name: name + ' caret', parent, size: [Math.max(3, size * 0.06), size * 1.05], fill: o.caret || RED, pos: [pos[0] + 4, pos[1] - size * 0.35, pos[2] || 0], dof: false }).span(t0 - 0.3, o.caretEnd || (t1 + 1.2));
    car.key('pos', t0 - 0.3, [pos[0] + 4, pos[1] - size * 0.35, pos[2] || 0], 'hold');
    for (let i = 0; i < text.length; i++) car.key('pos', cues[i], [pos[0] + W[i] + 6, pos[1] - size * 0.35, pos[2] || 0], 'hold');
    // blink while waiting (half-second period), steady while typing
    const blink = []; for (let t = t0 - 0.3; t < t0 - 0.02; t += 0.25) blink.push(t);
    for (let t = t1 + 0.25; t < (o.caretEnd || (t1 + 1.2)) - 0.02; t += 0.25) blink.push(t);
    car.key('op', t0 - 0.3, 100, 'hold');
    let on = true; for (const t of blink) { on = !on; car.key('op', t, on || (t >= t0 - 0.05 && t <= t1) ? 100 : 0, 'hold'); }
    return [L, car];
  }

  // ================================================================ 2D ground (as scene 1)
  add({ type: 'rect', name: 'Ground', three: false, pos: [960, 540], size: [1920, 1080], fill: GROUND, mb: false });
  const wander = (ax, ay, px, py, ph) => t => [960 + ax * Math.sin((t - T0) * px + ph), 540 + ay * Math.cos((t - T0) * py + ph)];
  const settle = t => 1 - 0.75 * H(cl((t - 82.4) / 3.0, 0, 1));                 // the blobs slow down under the logo
  const blobs = [['blob_blue', [-520, -260], 175, 62], ['blob_pink', [560, 330], 150, 48], ['blob_lilac', [420, -380], 160, 70], ['blob_blue', [-360, 420], 120, 40]];
  blobs.forEach(([src, off, s, op], i) => {
    const L = add({ type: 'image', src, name: 'Glow ' + (i + 1), three: false, scale: [s, s], op, mb: false });
    const d = wander(70 + 20 * i, 50, 0.21 + 0.04 * i, 0.17 + 0.05 * i, i * 1.7 + 2.3);
    let acc = 0, last = T0;                                                       // slowing time, so the drift eases to near rest
    const tt = t => { const n = Math.ceil((t - T0) / 0.05) || 1; let s2 = 0; for (let k = 0; k < n; k++) s2 += settle(T0 + (t - T0) * (k + 0.5) / n); return T0 + s2 * (t - T0) / n; };
    L.bake('pos', t => { const p = d(tt(t)); return [p[0] + off[0], p[1] + off[1]]; }, T0, T1, 0.5);
    void acc; void last;
  });

  // ================================================================ 52.37 the one-platform frame scene 1 ends on, then the world opens
  const onep = add({ type: 'precomp', src: 'onep', name: 'One platform (last frame, held)', pos: DASH, dof: false }).span(T0, 52.95);
  onep.key('tr', T0, ONEP_LAST, 'hold').key('tr', 52.95, ONEP_LAST, 'hold');
  onep.key('op', 52.5, 100).key('op', 52.72, 0, 'S');
  onep.key('blur', T0, 0).key('blur', 52.72, 34, 'I');
  // under the blur it becomes the real dashboard in the world, turning a little as the camera pulls back
  const dashN = add({ type: 'null', name: 'Dashboard (turns)', pos: [960, 540, 0], ry: -9 }).span(52.45, 56.1);
  dashN.key('ry', 52.45, -9, 'lin').key('ry', 56.1, 3, 'lin');
  const dash = img('s2_dash', 'Seller dashboard', [0, 0, 0], 70, { parent: dashN, shape: { r: 22 } }).span(52.45, 56.1);
  dash.key('op', 52.48, 0, 'hold').key('op', 52.7, 100, 'S');
  dash.key('blur', 52.48, 30, 'hold').key('blur', 53.1, 0, 'O');
  dash.key('scale', 52.48, S3(80), 'hold').key('scale', 53.2, S3(70), 'O');
  shadow(dashN, 1344, 756, [0, 40, 30], 52.6, 56.1, 14);
  blurOut(dash, 55.45, null, { d: 0.5, b: 34 });

  // 53.38 "managing trade complexities": the work piles up around it, each screen arriving from behind the dashboard
  const PILE = [
    ['s2_orders', [-1020, -120, -350], 44, -10, 53.38],
    ['s2_details', [1060, -60, -560], 42, 8, 53.52],
    ['s2_payments', [-900, 560, -700], 40, 6, 53.88],
    ['s2_chat', [980, 600, -260], 42, -7, 54.02],
    ['s2_notifs', [60, 820, -900], 36, -3, 54.24],
  ];
  const pile = PILE.map(([src, p, s, rz, t], i) => {
    const n = add({ type: 'null', name: 'Pile ' + (i + 1), pos: [DASH[0], DASH[1], 300], ry: 0 }).span(t - 0.05, 56.0);
    n.key('pos', t, [DASH[0] + p[0] * 0.2, DASH[1] + p[1] * 0.2, 320], 'hold').key('pos', t + 0.75, [DASH[0] + p[0], DASH[1] + p[1], p[2]], 'O');
    n.key('pos', 55.3, [DASH[0] + p[0] * 1.05 + 30, DASH[1] + p[1] * 1.05, p[2] - 40], 'lin');      // keeps drifting outward
    n.key('pos', 55.95, [DASH[0] + p[0] * 0.15, DASH[1] + p[1] * 0.15, 500], 'I');                    // "more time": it all gets swept away
    n.key('ry', t, (i % 2 ? -1 : 1) * 30, 'hold').key('ry', t + 0.75, (i % 2 ? -1 : 1) * 12, 'O').key('ry', 55.3, (i % 2 ? -1 : 1) * 16, 'lin');
    const L = img(src, 'Pile: ' + src.slice(3), [0, 0, 0], s, { parent: n, rz, shape: { r: 22 } }).span(t - 0.05, 56.0);
    L.key('rz', t, rz * 2.2, 'hold').key('rz', t + 0.75, rz, 'O').key('rz', 55.3, rz * 1.25, 'lin');
    blurIn(L, t, s, { d: 0.6, k: 0.6 });
    shadow(n, 1920 * s / 100, 1080 * s / 100, [0, 30, 25], t, 56.0, 12);
    blurOut(L, 55.42 + 0.04 * i, null, { d: 0.5, b: 40 });
    return L;
  });
  void pile;
  // a knot of navy lines behind it all tightens, then lets go
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 4; k++) {
    const pts = []; let a = rnd() * 6;
    for (let j = 0; j <= 90; j++) { const u = j / 90, r = 520 - 300 * u + 60 * Math.sin(u * 9 + k); a += 0.16 + 0.05 * Math.sin(j * 0.3 + k); pts.push([r * Math.cos(a) * 1.5, r * Math.sin(a)]); }
    const kn = add({ type: 'path', name: 'Complexity knot ' + (k + 1), pts, closed: false, stroke: NAVY, sw: 3, trim: 0, pos: [DASH[0], DASH[1], 600 + 80 * k], op: 55, rz: 0 }).span(54.1, 56.0);
    kn.key('trim', 54.24 + 0.08 * k, 0).key('trim', 55.0 + 0.08 * k, 100, 'H');
    kn.key('rz', 54.2, 0, 'lin').key('rz', 55.4, 18 * (k % 2 ? -1 : 1), 'lin');
    kn.key('trimS', 55.42, 0).key('trimS', 55.95, 100, 'I');
  }
  typeset('Less time', hud('Less time managing', 54.3, 960, 130, 1500, 52.8, 55.9), [
    { text: 'Less time managing.', size: 84, bold: true, y: 0, cues: [52.88, 53.08, 53.38], colors: [REDH] }], { just: 'C', out: 55.3 });

  // ================================================================ 55.42 "more time growing your business": Orders Trend, its bars grow
  const trend = img('s2_trend', 'Orders Trend', GROW, 66, { shape: { r: 26 } }).span(55.5, 58.0);
  trend.key('pos', 55.55, [GROW[0] + 260, GROW[1] + 40, GROW[2] + 120], 'hold').key('pos', 56.3, GROW, 'O');
  blurIn(trend, 55.55, 66, { d: 0.7, k: 0.86 });
  const tw = PC.trend[0], th = PC.trend[1];
  const trS = add({ type: 'null', name: 'Orders Trend (shadow holder)', pos: GROW }).span(55.5, 58.0);
  trS.key('pos', 55.55, [GROW[0] + 260, GROW[1] + 40, GROW[2] + 120], 'hold').key('pos', 56.3, GROW, 'O');
  const tsh = shadow(trS, tw * 0.66, th * 0.66, [0, 34, 30], 55.6, 58.0, 0);
  tsh.key('op', 55.6, 0).key('op', 56.2, 15, 'S'); blurOut(tsh, 57.45, null, { d: 0.45 });
  const tf = front(trend, 2350, 70, [PC.trend[0] / 2, PC.trend[1] / 2], 0.66);
  const tops = [];
  PC.bars.forEach((b, i) => {
    const t = 55.98 + 0.075 * i;
    const L = img('s2_bar' + i, 'Orders Trend bar ' + (i + 1), [b[0] + b[2] / 2, b[1] + b[3], -2], 100, { parent: tf, anchor: [b[2] / 2, b[3], 0] }).span(t - 0.02, 58.0);
    L.key('scale', t, [100, 0, 100], 'hold').key('scale', t + 0.7, [100, 104, 100], 'O').key('scale', t + 0.95, [100, 100, 100], 'S');
    L.key('op', t, 0, 'hold').key('op', t + 0.08, 100, 'lin');
    tops.push([b[0] + b[2] / 2, b[1] - 34]);
  });
  // the growth line over the bar tops, with a head that rides it
  const gl = []; for (let i = 0; i < tops.length - 1; i++) for (let j = 0; j < 12; j++) { const u = j / 12, a = tops[Math.max(0, i - 1)], p1 = tops[i], p2 = tops[i + 1], b = tops[Math.min(tops.length - 1, i + 2)];
    gl.push([0, 1].map(d => 0.5 * (2 * p1[d] + (-a[d] + p2[d]) * u + (2 * a[d] - 5 * p1[d] + 4 * p2[d] - b[d]) * u * u + (-a[d] + 3 * p1[d] - 3 * p2[d] + b[d]) * u * u * u))); }
  gl.push(tops[tops.length - 1]);
  const gline = add({ type: 'path', name: 'Growth line', parent: tf, pts: gl, closed: false, stroke: NAVY, sw: 9, trim: 0, pos: [0, 0, -4] }).span(56.3, 58.0);
  gline.key('trim', 56.4, 0).key('trim', 57.2, 100, 'H');
  const gdot = add({ type: 'ellipse', name: 'Growth line head', parent: tf, size: [34, 34], fill: RED, stroke: WHITE, sw: 7, pos: [...tops[tops.length - 1], -6] }).span(57.0, 58.0);
  bounceIn(gdot, 57.1, 100, { k: 0.2, b: 10 });
  ringPulse(tf, [...tops[tops.length - 1], -5], 46, RED, 57.15, 58.0, 5);
  blurOut(trend, 57.45, null, { d: 0.5, b: 36 });
  typeset('More time growing', hud('More time growing', 56.15, 960, 150, 1500, 55.3, 58.0), [
    { text: 'More time growing.', size: 84, bold: true, y: 0, cues: [55.42, 55.60, 55.98], colors: [null, null, REDH] }], { just: 'C', out: 57.35 });

  // ================================================================ 57.86 "Whether you are a manufacturer, wholesaler or trading company"
  const PAN = [['s2_manu', 'Manufacturer', 58.45], ['s2_whole', 'Wholesaler', 59.38], ['s2_trade', 'Trading company', 60.24]];
  const PS = 74, PW = 660 * PS / 100, PH = 880 * PS / 100;
  const panels = PAN.map(([src, label, t], i) => {
    const P = [PX[i], PY, PZ], A = F.assets[src];
    const L = img(src, 'Panel: ' + label, P, PS, { shape: { r: 30 } }).span(t - 0.05, 63.2);
    // opens from a tile: the rounded frame grows while the photo slides up and settles its zoom
    L.key('mask', t, [A.w * 0.3, A.h * 0.36, A.w * 0.7, A.h * 0.64], 'hold').key('mask', t + 0.75, [0, 0, A.w, A.h], 'O');
    L.key('pos', t, [P[0], P[1] + 160, P[2]], 'hold').key('pos', t + 0.8, P, 'O').key('pos', 63.2, [P[0], P[1] - 30, P[2]], 'lin');
    L.key('scale', t, S3(PS * 1.2), 'hold').key('scale', t + 0.9, S3(PS), 'O');
    L.key('op', t, 0, 'hold').key('op', t + 0.1, 100, 'lin');
    L.key('blur', t, 16, 'hold').key('blur', t + 0.45, 0, 'O');
    const sh = add({ type: 'rect', name: label + ' shadow', size: [PW, PH], round: 30, fill: NAVY, op: 0, blur: 40, pos: [P[0], P[1] + 40, P[2] + 30] }).span(t, 63.2);
    sh.key('op', t + 0.2, 0).key('op', t + 0.9, 16, 'S');
    blurOut(L, 62.75 + 0.06 * i, null, { d: 0.5, b: 30 }); blurOut(sh, 62.7, null, { d: 0.4 });
    const g = add({ type: 'null', name: label + ' (label)', pos: [P[0], P[1] + PH / 2 + 105, P[2] - 20] }).span(t, 63.2);
    const cues = label === 'Trading company' ? [60.54, 60.84] : [label === 'Manufacturer' ? 58.64 : 59.70];
    typeset(label, g, [{ text: label, size: 64, bold: true, y: 0, cues }], { just: 'C', out: 62.6 + 0.06 * i });
    return L;
  });
  void panels;

  // ================================================================ 61.78 "Markpedia is your channel to the African market"
  // a red line leaves the foot of each panel; they meet at the Markpedia badge and run on as one wide channel into Africa
  const FOOT = PY + PH / 2 + 160, JOIN = [6650, FOOT + 120];
  const DOUALA = [MAPC[0] + (AF.cities.Douala[0] - 1000) * MS, MAPC[1] + (AF.cities.Douala[1] - 1060) * MS];
  const bez = (a, b, c, d, n) => { const o = []; for (let k = 0; k <= n; k++) { const u = k / n, v = 1 - u; o.push([0, 1].map(j => v * v * v * a[j] + 3 * v * v * u * b[j] + 3 * v * u * u * c[j] + u * u * u * d[j])); } return o; };
  PX.forEach((x, i) => {
    const a = [x, PY + PH / 2 + 130], pts = bez(a, [a[0], a[1] + 120], [JOIN[0] - 500, JOIN[1]], JOIN, 40);
    const f = add({ type: 'path', name: 'Supplier channel ' + (i + 1), pts, closed: false, stroke: RED, sw: 7, trim: 0, anchor: [JOIN[0], JOIN[1], 0], pos: [JOIN[0], JOIN[1], PZ - 8] }).span(61.6, 64.0);
    f.key('trim', 61.78 + 0.1 * i, 0).key('trim', 62.55, 100, [55, 20]);
    blurOut(f, 63.4, null, { d: 0.5, b: 16 });
  });
  const badge = img('logo_badge', 'Markpedia badge (the channel)', [JOIN[0], JOIN[1], PZ - 90], 34).span(62.2, 64.2);
  bounceIn(badge, 62.3, 34, { k: 0.3 });
  ringPulse(badge, [240, 240, 0], 270, RED, 62.4, 64.2, 10);
  blurOut(badge, 63.75, null, { d: 0.45 });
  const chPts = bez([JOIN[0] + 60, JOIN[1]], [JOIN[0] + 600, JOIN[1] + 40], [DOUALA[0] - 700, DOUALA[1] + 160], DOUALA, 60);
  // lines lying on Africa's plane ride a null lifted toward the camera (see front()), in world x/y
  const MF = 3500, mfk = (MF - 70) / MF;
  const mfw = add({ type: 'null', name: 'Africa plane (front, world units)', pos: [MAPC[0], MAPC[1], PZ - 70], anchor: [MAPC[0], MAPC[1], 0], scale: S3(mfk * 100) }).span(61.5, 69.7);
  const onPlane = (o, pts) => { const m = pts[Math.floor(pts.length / 2)]; return add(Object.assign({ type: 'path', parent: mfw, pts, closed: false, anchor: [m[0], m[1], 0], pos: [m[0], m[1], 0] }, o)); };
  const channel = onPlane({ name: 'Channel to Africa', stroke: RED, sw: 18, trim: 0 }, chPts).span(62.5, 69.3);
  channel.key('trim', 62.55, 0).key('trim', 63.4, 100, [18, 85]);
  channel.key('op', 64.3, 100).key('op', 64.9, 0, 'S');
  const chHead = add({ type: 'ellipse', name: 'Channel head', parent: mfw, size: [40, 40], fill: RED }).span(62.55, 63.7);
  chHead.bake('pos', t => { const u = C.bez(0.18, 0.85)(cl((t - 62.55) / 0.85, 0, 1)); const k = Math.min(chPts.length - 1, Math.floor(u * (chPts.length - 1))), r = u * (chPts.length - 1) - k, p = lerpV(chPts[k], chPts[Math.min(chPts.length - 1, k + 1)], r); return [p[0], p[1], -2]; }, 62.55, 63.4, 0.3);
  chHead.key('op', 63.35, 100).key('op', 63.65, 0, 'S');
  typeset('Your channel', hud('Your channel', 63.45, 960, 150, 1500, 62.3, 64.2), [
    { text: 'Your channel to Africa.', size: 84, bold: true, y: 0, cues: [62.48, 62.58, 62.92, 63.22], colors: [null, REDH] }], { just: 'C', out: 63.9 });

  // Africa, standing in the plane of the panels
  const map = img('map_africa', 'Africa map', MAPC, MS * 100).span(62.6, 69.6);
  map.key('op', 62.7, 0, 'hold').key('op', 63.3, 100, 'S');
  map.key('blur', 62.7, 26, 'hold').key('blur', 63.5, 0, 'O');
  map.key('op', 64.3, 100).key('op', 64.9, 70, 'S').key('op', 67.3, 70).key('op', 67.9, 100, 'S');   // steps back while the card talks
  const mf = front(map, MF, 60, [1000, 1060], MS);
  blurOut(map, 69.2, null, { d: 0.45 });
  const CITIES = ['Douala', 'Lagos', 'Abidjan', 'Kinshasa', 'Nairobi', 'Accra'];
  const pins = {};
  CITIES.forEach((c, i) => {
    const lp = AF.cities[c];
    const pin = img('pin', 'Pin ' + c, [lp[0], lp[1] - 60, -6], 100 / MS * 0.55, { parent: mf, anchor: [60, 120, 0] }).span(63.1, 69.6);
    bounceIn(pin, 63.22 + 0.07 * i, 100 / MS * 0.55, { k: 0.2, b: 10 });
    pins[c] = pin;
  });

  // ================================================================ 64.34 "You focus on providing quality products"
  const cardN = add({ type: 'null', name: 'Product card (rises)', pos: CARD }).span(64.2, 69.6);
  cardN.key('pos', 64.34, [CARD[0], CARD[1] + 160, CARD[2] - 120], 'hold').key('pos', 65.1, CARD, 'O').key('pos', 69.6, [CARD[0], CARD[1] - 26, CARD[2]], 'lin');
  const card = img('ui_card0', 'Product card (battery)', [0, 0, 0], 70, { parent: cardN, shape: { r: 22 } }).span(64.2, 69.6);
  blurIn(card, 64.34, 70, { d: 0.7, k: 0.85 });
  const csh = shadow(cardN, 432 * 0.7, 952 * 0.7, [0, 36, 25], 64.3, 69.6, 0); csh.key('op', 64.4, 0).key('op', 65.0, 18, 'S');
  // 65.64 "quality": a seal stamps down onto the card
  const seal = img('shield', 'Quality seal (stamps on)', [130, -270, -70], 34, { parent: cardN }).span(65.5, 69.6);
  seal.key('scale', 65.56, S3(110), 'hold').key('scale', 65.8, S3(30), 'I').key('scale', 66.0, S3(36), 'S').key('scale', 66.2, S3(34), 'S');
  seal.key('op', 65.56, 0, 'hold').key('op', 65.7, 100, 'S');
  seal.key('blur', 65.56, 18, 'hold').key('blur', 65.8, 0, 'I');
  seal.key('rz', 65.56, -24, 'hold').key('rz', 65.8, -8, 'I').key('rz', 69.6, -4, 'lin');
  card.key('scale', 65.8, S3(70)).key('scale', 65.9, S3(68.6), 'O').key('scale', 66.15, S3(70), 'S');   // the card gives under the stamp
  ringPulse(cardN, [130, -270, -68], 70, RED, 65.8, 69.6, 4);
  for (const X of [card, seal]) blurOut(X, 69.2, null, { d: 0.45 });
  typeset('Quality products', hud('Quality products', 65.6, 200, 470, 1500, 64.3, 67.5), [
    { text: 'You focus on', size: 60, y: -50, cues: [64.34, 64.48, 64.78], color: GREY },
    { text: 'quality products.', size: 84, bold: true, y: 40, cues: [65.64, 66.02], colors: [REDH] }], { just: 'L', out: 67.2 });

  // 67.44 "We help you connect with new markets": arcs fan out from the card to the cities, each pin pulses as its arc lands
  const cardEdge = [CARD[0] + 432 * 0.35 + 10, CARD[1] - 60];
  CITIES.forEach((c, i) => {
    const e = [MAPC[0] + (AF.cities[c][0] - 1000) * MS, MAPC[1] + (AF.cities[c][1] - 1060) * MS];
    const m = [(cardEdge[0] + e[0]) / 2, (cardEdge[1] + e[1]) / 2 - 220 - 40 * i];
    const pts = []; for (let j = 0; j <= 40; j++) { const u = j / 40; pts.push([0, 1].map(d => (1 - u) * (1 - u) * cardEdge[d] + 2 * u * (1 - u) * m[d] + u * u * e[d])); }
    const t = 67.5 + 0.1 * i;
    const arc = onPlane({ name: 'Arc to ' + c, stroke: RED, sw: 5, trim: 0 }, pts).span(67.4, 69.6);
    arc.key('trim', t, 0).key('trim', t + 0.7, 100, 'H');
    blurOut(arc, 69.2, null, { d: 0.45, b: 14 });
    const lp = AF.cities[c];
    const pr = add({ type: 'ellipse', name: 'Pin pulse ' + c, parent: mf, size: [90 / MS, 90 / MS], stroke: RED, sw: 5 / MS, pos: [lp[0], lp[1], -5] }).span(t + 0.6, t + 1.7);
    pr.key('scale', t + 0.62, S3(40), 'hold').key('scale', t + 1.6, S3(150), 'O');
    pr.key('op', t + 0.62, 100, 'hold').key('op', t + 1.6, 0, 'S');
    pins[c].key('scale', t + 0.62, S3(100 / MS * 0.55)).key('scale', t + 0.8, S3(100 / MS * 0.66), 'O').key('scale', t + 1.1, S3(100 / MS * 0.55), 'S');
  });
  typeset('New markets', hud('New markets', 68.4, 960, 150, 1500, 67.3, 69.6), [
    { text: 'We connect you to new markets.', size: 76, bold: true, y: 0, cues: [66.96, 67.10, 67.44, 67.76, 67.96, 68.14], colors: [null, null, null, null, REDH, REDH] }], { just: 'C', out: 69.05 });

  // ================================================================ 69.44 "We are onboarding a limited number of qualified Chinese suppliers"
  const SLOTS = ['c_supplier', 'c_factory', 's2_slot_warehouse', null, 'c_qc', 's2_slot_port', null, 's2_slot_factory', 'c_shenzhen', null, 's2_slot_truck', 's2_slot_office'];
  const SR = 115;
  let fi = 0;
  const slotL = [];
  SLOTS.forEach((src, i) => {
    const p = slotPos(i);
    if (src) {
      const t = 69.6 + 0.06 * fi++, s = 2 * SR / 800 * 100;
      const ring = add({ type: 'ellipse', name: 'Slot ' + (i + 1) + ' ring', size: [2 * SR + 16, 2 * SR + 16], fill: WHITE, pos: [p[0], p[1], p[2] + 3] }).span(t - 0.05, 73.6);
      const L = img(src, 'Slot ' + (i + 1) + ': supplier', p, s, { shape: { r: 400 } }).span(t - 0.05, 73.6);
      for (const X of [L, ring]) { bounceIn(X, t, X === ring ? 100 : s, { k: 0.3 }); blurOut(X, 73.1 + 0.02 * i, null, { d: 0.4 }); }
      // 71.24 "qualified": each gets its verified badge
      const bd = img('badge_verified', 'Slot ' + (i + 1) + ' verified', [400 + 400 * Math.cos(-0.8), 400 + 400 * Math.sin(-0.8), -160], 3500 / s, { parent: L }).span(71.2, 73.6);
      bounceIn(bd, 71.24 + 0.05 * (fi - 1), 3500 / s, { k: 0.2, b: 10 });
      slotL.push(L);
    } else {
      // 70.50 "limited": the few open slots glow red
      const e = add({ type: 'ellipse', name: 'Open slot ' + (i + 1), size: [2 * SR, 2 * SR], fill: [1, 0.93, 0.94], stroke: RED, sw: 5, pos: p }).span(70.3, 73.9);
      bounceIn(e, 70.5 + 0.1 * SLOT_E.indexOf(i), 100, { k: 0.5, b: 12 });
      for (const tp of [70.7, 71.7, 72.7]) {
        const pr = add({ type: 'ellipse', name: 'Open slot ' + (i + 1) + ' pulse', size: [2 * SR, 2 * SR], stroke: RED, sw: 6, pos: [p[0], p[1], p[2] - 2] }).span(tp + 0.1 * SLOT_E.indexOf(i), tp + 1.0 + 0.1 * SLOT_E.indexOf(i));
        const t = tp + 0.1 * SLOT_E.indexOf(i);
        pr.key('scale', t, S3(100), 'hold').key('scale', t + 0.95, S3(138), 'O');
        pr.key('op', t, 90, 'hold').key('op', t + 0.95, 0, 'S');
      }
      const plus = add({ type: 'text', name: 'Open slot ' + (i + 1) + ' +', text: '+', fsize: 120, color: REDH, just: 'C', font: { bold: true }, pos: [p[0], p[1] + 42, p[2] - 4], dof: false }).span(70.5, 73.9);
      bounceIn(plus, 70.62 + 0.1 * SLOT_E.indexOf(i), 100, { k: 0.3 });
      if (i !== 6) { blurOut(e, 73.1, null, { d: 0.4 }); blurOut(plus, 73.1, null, { d: 0.4 }); }
      else { blurOut(plus, 73.2, null, { d: 0.35 }); e.key('scale', 73.2, S3(100)).key('scale', 73.85, S3(900), 'I'); e.key('op', 73.55, 100).key('op', 73.85, 0, 'S'); }
    }
  });
  dotsPlane('supplier slots', [GRID[0], GRID[1], GRID[2] + 300], 200, 69.6, 73.8);
  typeset('Limited spots', hud('Limited spots', 71.5, 960, 120, 1500, 70.2, 73.3), [
    { text: 'Limited spots.', size: 84, bold: true, y: 0, cues: [70.50, 70.72], colors: [REDH] }], { just: 'C', out: 72.95 });
  typeset('Qualified suppliers', hud('Qualified suppliers', 71.5, 960, 975, 1500, 71.1, 73.3), [
    { text: 'Qualified Chinese suppliers.', size: 54, y: 0, cues: [71.24, 71.74, 72.22], color: GREY }], { just: 'C', out: 72.95 });

  // ================================================================ 73.34 "Registration is free": through the open slot onto the sign-up form
  const reg = img('s2_reg', 'Registration form (Markpedia sign-up)', [REG[0] - 170, REG[1] + 25, REG[2]], 100, { shape: { r: 26 }, mask: [1222, 66, 1662, 962] }).span(73.4, 75.3);
  reg.key('pos', 73.45, [REG[0] - 170, REG[1] + 25, REG[2] + 400], 'hold').key('pos', 74.1, [REG[0] - 170, REG[1] + 25, REG[2]], 'O');
  blurIn(reg, 73.45, null, { d: 0.6 });
  blurOut(reg, 74.55, null, { d: 0.45, b: 36 });
  typeset('Registration is free', hud('Registration is free', 74.3, 640, 470, 1500, 73.3, 75.3), [
    { text: 'Registration', size: 96, bold: true, y: 0, cues: [73.34] },
    { text: 'is free.', size: 96, bold: true, y: 110, cues: [73.98, 74.22], colors: [null, REDH] }], { just: 'C', out: 74.6 });

  // ================================================================ 74.94 "Visit www.markpedia.com": a browser types the address, the site appears
  const win = add({ type: 'null', name: 'Browser', pos: BROW }).span(74.8, 82.6);
  win.key('pos', 74.94, [BROW[0], BROW[1] + 180, BROW[2]], 'hold').key('pos', 75.7, BROW, 'O').key('pos', 82.6, [BROW[0] - 20, BROW[1] - 18, BROW[2]], 'lin');
  const WW = 1380, WH = 860;
  shadow(win, WW, WH, [0, 46, 40], 75.0, 82.6, 0).key('op', 75.0, 0).key('op', 75.7, 16, 'S').key('op', 82.0, 16).key('op', 82.4, 0, 'I');
  const frame = add({ type: 'rect', name: 'Browser window', parent: win, size: [WW, WH], round: 22, fill: WHITE, pos: [0, 0, 20] }).span(74.9, 82.6);
  const bf = front(win, 2950, 70, [0, 0], 1);
  const bar = add({ type: 'rect', name: 'Address field', parent: bf, size: [1000, 66], round: 14, fill: [0.945, 0.953, 0.969], pos: [40, -WH / 2 + 56, 10] }).span(74.9, 82.6);
  const dotsC = [[1, 0.37, 0.34], [1, 0.74, 0.18], [0.16, 0.78, 0.25]].map((c, i) => add({ type: 'ellipse', name: 'Window button ' + (i + 1), parent: bf, size: [22, 22], fill: c, pos: [-WW / 2 + 44 + 36 * i, -WH / 2 + 56, 10] }).span(74.9, 82.6));
  const page = img('s2_home', 'markpedia.com (home page)', [0, 52, 6], 70.2, { parent: bf, shape: { r: 14 } }).span(77.2, 82.6);
  page.key('op', 77.36, 0, 'hold').key('op', 77.7, 100, 'S');
  page.key('blur', 77.36, 26, 'hold').key('blur', 78.1, 0, 'O');
  page.key('scale', 77.36, S3(66), 'hold').key('scale', 78.2, S3(70.2), 'O');
  // while the address types, the page is still loading: soft placeholder blocks that the site replaces
  [[0, -150, 1240, 300], [-425, 170, 390, 220], [0, 170, 390, 220], [425, 170, 390, 220]].forEach(([x, y, w, h], i) => {
    const sk = add({ type: 'rect', name: 'Loading block ' + (i + 1), parent: bf, size: [w, h], round: 16, fill: [0.925, 0.937, 0.957], pos: [x, y, 8] }).span(75.0, 77.9);
    sk.key('op', 75.1 + 0.08 * i, 0, 'hold').key('op', 75.5 + 0.08 * i, 100, 'S').key('op', 76.4, 70, 'S').key('op', 77.1, 100, 'S').key('op', 77.36, 100).key('op', 77.75, 0, 'S');
  });
  const url = 'www.markpedia.com';
  const ucues = [75.18, 75.3, 75.42, 75.56].concat([75.92, 76.03, 76.14, 76.25, 76.36, 76.47, 76.58, 76.69, 76.8], [77.36, 77.44, 77.52, 77.6]);
  const [urlT, urlC] = typer('Address (typed)', bf, url, 40, [-420, -WH / 2 + 70, 4], 75.18, 77.6, { cues: ucues, end: 82.6, caretEnd: 78.3 });
  for (const X of [frame, bar, ...dotsC]) blurIn(X, 74.94, null, { d: 0.6 });
  for (const X of [frame, bar, ...dotsC, page, urlT]) blurOut(X, 82.0, null, { d: 0.45, b: 36 });
  urlC.key('op', 78.3, 0, 'hold');
  // the address grows a red underline as ".com" lands
  const ul = add({ type: 'path', name: 'Address underline', parent: bf, pts: [[-420, -WH / 2 + 84], [-420 + measure([[url, 40, false]])[0], -WH / 2 + 84]], closed: false, stroke: RED, sw: 4, trim: 0, pos: [0, 0, 3] }).span(77.4, 82.6);
  ul.key('trim', 77.45, 0).key('trim', 78.0, 100, 'H'); blurOut(ul, 82.0, null, { d: 0.45 });

  // ================================================================ 77.96 "or contact us on WeChat: Shunlian 16886"
  const wc = add({ type: 'null', name: 'WeChat card', pos: WECH }).span(78.3, 82.6);
  wc.key('pos', 78.42, [WECH[0] + 360, WECH[1] + 40, WECH[2] - 60], 'hold').key('pos', 79.2, WECH, 'O').key('pos', 82.6, [WECH[0] - 16, WECH[1] - 12, WECH[2]], 'lin');
  const CW2 = 700, CH2 = 400;
  shadow(wc, CW2, CH2, [0, 40, 34], 78.4, 82.6, 0).key('op', 78.45, 0).key('op', 79.1, 18, 'S').key('op', 82.0, 18).key('op', 82.4, 0, 'I');
  const wcard = add({ type: 'rect', name: 'WeChat card face', parent: wc, size: [CW2, CH2], round: 30, fill: WHITE, pos: [0, 0, 10] }).span(78.4, 82.6);
  const wf = front(wc, 3350, 70, [0, 0], 1);
  const icon = add({ type: 'rect', name: 'WeChat icon', parent: wf, size: [130, 130], round: 32, fill: [0.027, 0.757, 0.376], pos: [-CW2 / 2 + 115, -60, 4] }).span(78.4, 82.6);
  const b1 = add({ type: 'ellipse', name: 'WeChat icon bubble 1', parent: wf, size: [70, 56], fill: WHITE, pos: [-CW2 / 2 + 100, -72, 2] }).span(78.4, 82.6);
  const b2 = add({ type: 'ellipse', name: 'WeChat icon bubble 2', parent: wf, size: [58, 46], fill: WHITE, stroke: [0.027, 0.757, 0.376], sw: 5, pos: [-CW2 / 2 + 138, -44, 1] }).span(78.4, 82.6);
  const wlab = add({ type: 'text', name: 'WeChat (label)', parent: wf, text: 'WeChat', fsize: 60, color: INK, just: 'L', font: { bold: true }, pos: [-CW2 / 2 + 215, -38, 2], dof: false }).span(78.4, 82.6);
  const idl = add({ type: 'text', name: 'WeChat ID (label)', parent: wf, text: 'WeChat ID', fsize: 34, color: GREY, just: 'L', font: { bold: false }, pos: [-CW2 / 2 + 60, 80, 2], dof: false }).span(78.4, 82.6);
  for (const X of [wcard, wlab, idl]) blurIn(X, 78.42, null, { d: 0.6 });
  [icon, b1, b2].forEach((X, i) => bounceIn(X, 79.22 + 0.05 * i, 100, { k: 0.3, b: 8 }));
  for (const X of [wcard, icon, b1, b2, wlab, idl]) blurOut(X, 82.0, null, { d: 0.45, b: 36 });
  const wid = 'shunlian16886';
  const idc = [79.58, 79.66, 79.74, 79.82, 79.9, 79.98, 80.06, 80.14, 80.68, 80.78, 80.88, 80.98, 81.08];
  const [idT, idC] = typer('WeChat ID (typed)', wf, wid, 66, [-CW2 / 2 + 60, 160, 2], 79.58, 81.08, { cues: idc, end: 82.6, bold: true, caretEnd: 81.9 });
  blurOut(idT, 82.0, null, { d: 0.45, b: 36 }); idC.key('op', 81.9, 0, 'hold');
  ringPulse(wf, [-CW2 / 2 + 115, -60, 3], 92, [0.027, 0.757, 0.376], 79.3, 82.3, 4);

  // ================================================================ 82.48 "Markpedia, your gateway to the African market."
  const LS = 54, LW = 1700 * LS / 100, MW = PC.files.s2_logo_mark[0], WDW = PC.files.s2_logo_word[0];
  const lg = add({ type: 'null', name: 'Logo', pos: [LOGOP[0], LOGOP[1] - 60, LOGOP[2]] }).span(82.3, T1);
  lg.key('pos', 82.4, [LOGOP[0], LOGOP[1] - 60, LOGOP[2]], 'lin').key('pos', T1, [LOGOP[0], LOGOP[1] - 68, LOGOP[2]], 'lin');
  const markX = -LW / 2 + MW * LS / 200, wordX = -LW / 2 + (MW + WDW / 2) * LS / 100;
  const mark = img('s2_logo_mark', 'Logo mark', [0, 0, 0], LS, { parent: lg }).span(82.4, T1);
  bounceIn(mark, 82.48, LS * 1.5, { k: 0.3 });
  mark.key('pos', 82.48, [0, 0, 0], 'hold').key('pos', 83.2, [0, 0, 0], 'lin').key('pos', 83.9, [markX, 0, 0], 'H');
  mark.key('scale', 83.2, S3(LS * 1.5)).key('scale', 83.9, S3(LS), 'H');
  const word = img('s2_logo_word', 'Logo wordmark', [wordX - 60, 0, 1], LS, { parent: lg }).span(83.0, T1);
  word.key('mask', 83.55, [0, 0, 2, 356], 'hold').key('mask', 84.25, [0, 0, WDW, 356], 'H');
  word.key('pos', 83.55, [wordX - 60, 0, 1], 'hold').key('pos', 84.3, [wordX, 0, 1], 'H');
  word.key('op', 83.55, 0, 'hold').key('op', 83.7, 100, 'S');
  word.key('blur', 83.55, 14, 'hold').key('blur', 84.1, 0, 'O');
  ringPulse(lg, [0, 0, 4], 230, RED, 82.62, T1, 5).key('op', 83.0, 100).key('op', 83.6, 0, 'S');
  typeset('Gateway', add({ type: 'null', name: 'Tagline', pos: [LOGOP[0], LOGOP[1] + 160, LOGOP[2]] }).span(83.5, T1), [
    { text: 'Your gateway to the African market.', size: 60, y: 0, cues: [83.60, 83.72, 84.08, 84.42, 84.52, 84.84], colors: [null, null, null, null, REDH, REDH], bold: false }], { just: 'C', out: null });
  // a thin red rule under the logo draws out from the centre
  const rule = add({ type: 'path', name: 'Logo rule', pts: [[-1, 0], [1, 0]], closed: false, stroke: RED, sw: 3, trim: 100, pos: [LOGOP[0], LOGOP[1] + 125, LOGOP[2]], scale: [0, 100, 100] }).span(83.3, T1);
  rule.key('scale', 83.4, [0, 100, 100], 'hold').key('scale', 84.3, [170, 100, 100], 'H').key('scale', T1, [180, 100, 100], 'lin');

  // ================================================================ the world around the action
  function dotsPlane(name, pos, s, t0, t1, o = {}) {
    const L = img('bg_dots', 'Dot grid: ' + name, pos, s, Object.assign({ dof: false, mb: false }, o)).span(t0, t1);
    L.key('op', t0, 0, 'hold').key('op', t0 + 0.8, o.op || 80, 'S').key('op', t1 - 0.8, o.op || 80).key('op', t1, 0, 'S');
    L.key('blur', t0, 6, 'hold').key('blur', t1, 6, 'lin');
    return L;
  }
  dotsPlane('complexity', [1000, 560, 1600], 260, T0 + 0.1, 57.6);
  dotsPlane('growth', [GROW[0], GROW[1], GROW[2] + 900], 220, 55.5, 58.2);
  dotsPlane('panels and Africa', [6200, 600, PZ + 900], 320, 57.7, 69.6);
  dotsPlane('registration', [REG[0], REG[1], REG[2] + 900], 220, 73.4, 75.3);
  dotsPlane('browser', [14700, 560, 7300], 280, 74.8, 82.5);
  dotsPlane('logo', [LOGOP[0], LOGOP[1], LOGOP[2] + 900], 220, 82.3, T1, { op: 55 });
  // soft orbs at many depths along the camera's path (bokeh with the depth of field); none near the lens
  const camPath = []; for (let t = T0; t <= T1; t += 0.1) camPath.push(camAt(t));
  const anchors = WP.map(w => w[1]);
  let made = 0; seed = 29;
  for (let k = 0; k < 500 && made < 60; k++) {
    const A = anchors[Math.floor(rnd() * anchors.length)];
    const p = [A[0] + (rnd() - 0.5) * 3600, A[1] + (rnd() - 0.5) * 1900, A[2] + (rnd() - 0.3) * 3400];
    if (camPath.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1300)) continue;
    const colour = rnd(), s = 10 + rnd() * 30, src = colour < 0.6 ? 'bg_orb' : colour < 0.82 ? 'bg_orb_blue' : 'bg_orb_pink';
    const L = img(src, 'Orb ' + (++made), p, s, { op: 0, mb: false, dof: false, blur: 6 + rnd() * 14 }).span(T0, 82.9);
    const opv = src === 'bg_orb' ? 60 + rnd() * 35 : 45 + rnd() * 35;
    L.key('op', T0, 0).key('op', 53.2, opv, 'S').key('op', 82.2, opv).key('op', 82.9, 0, 'S');
    const dv = [(rnd() - 0.5) * 260, (rnd() - 0.5) * 160, (rnd() - 0.5) * 200];
    L.key('pos', T0, p, 'lin').key('pos', 82.9, p.map((v, i) => v + dv[i]), 'lin');
  }

  // ================================================================ every cut between zones goes through a full-frame Gaussian blur
  const whoosh = (name, t0, tp, t1, peak) => {
    const L = add({ type: 'adjust', name: 'Transition blur: ' + name + ' (adjustment)', three: false, mb: false }).span(t0, t1 + 0.05);
    L.key('blur', t0, 0, 'hold').key('blur', tp, peak, 'I').key('blur', t1, 0, 'O');
  };
  whoosh('one platform into the world', 52.42, 52.64, 53.1, 40);
  whoosh('complexity to growth', 55.45, 55.75, 56.2, 36);
  whoosh('growth to suppliers', 57.45, 57.85, 58.4, 46);
  whoosh('channel into Africa', 62.75, 63.0, 63.45, 18);
  whoosh('Africa to the slots', 69.2, 69.65, 70.15, 50);
  whoosh('slot to registration', 73.15, 73.5, 73.95, 44);
  whoosh('registration to browser', 74.55, 74.9, 75.4, 46);
  whoosh('to the logo', 82.0, 82.38, 82.9, 50);

  [[52.14, 'Spend less time managing trade complexities'], [55.42, 'and more time growing your business'], [57.86, 'Whether you are a manufacturer, wholesaler or trading company'],
   [61.78, 'Markpedia is your channel to the African market'], [64.34, 'You focus on providing quality products'], [66.96, 'We help you connect with new markets'],
   [69.44, 'We are onboarding a limited number of qualified Chinese suppliers'], [73.34, 'Registration is free'], [74.94, 'Visit www.markpedia.com'],
   [77.96, 'or contact us on WeChat: shunlian16886'], [82.48, 'Markpedia, your gateway to the African market']].forEach(m => F.marker(Math.max(T0, m[0]), m[1]));
  return F.finalise();
}

module.exports = { build, T0, T1 };
if (require.main === module) {
  const F = build(), D = F.toData();
  fs.writeFileSync(path.join(process.argv[2] || '.', 'scene2.json'), JSON.stringify(D));
  console.log(D.layers.length, 'layers,', D.layers.reduce((n, L) => n + Object.values(L.props).reduce((m, P) => m + (P.k ? P.k.length : 0), 0), 0), 'keys');
}
