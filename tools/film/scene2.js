// Scene 2 of the Markpedia film: VO 52.37 -> 86.2 ("Spend less time managing trade complexities ..." to the logo).
// One unbroken shot. It opens on scene 1's last frame (the one-platform dashboard) and keeps that camera's push going;
// from there every beat is MADE from the one before it - nothing is faded in on its own:
//   the paid order row lifts off the dashboard -> it becomes the tallest bar of the growth chart -> three bars open into
//   the manufacturer / wholesaler / trading-company cards -> the cards fold into the Markpedia badge -> a red line runs
//   from it to Africa -> the camera dives through the Douala pin into the factory's quality check -> the clip closes
//   into a hub that connects to new markets -> hub and markets regroup into the supplier grid -> its open slot morphs
//   into the registration card -> which bounces open into the browser (www.markpedia.com) -> which folds into the
//   WeChat card (the real QR code) -> which closes into the Markpedia mark, and the wordmark slides out of it.
// The camera never stops: its path is one smooth curve through timed waypoints (continuous speed, no holds).
// Every line of text is a TextFlow phrase (tools/film/tf.js), one on screen at a time. No expressions.
// node tools/film/scene2.js  -> returns the Film (module) or writes scene2.json (CLI)
'use strict';
const fs = require('fs'), path = require('path');
const { Film, C } = require('./engine');
const { measure } = require('./measure_text');
const TFX = require('./tf');

const ROOT = path.join(__dirname, '..', '..');
const FILMDIR = path.join(ROOT, 'animations', 'Markpedia', 'film');
const T0 = 3142 / 60, T1 = 86.2;                 // 52.367 -> 86.2 (scene 1 ends on the frame before)
const ONEP_LAST = 6.3 - 1 / 30;                   // the one-platform comp's last frame: scene 2 opens on it
const ZOOM = 2666.7;

const BAR = [0.631, 0.027, 0.063], RED = [0.784, 0.063, 0.18], NAVY = [0, 0.141, 0.294], WHITE = [1, 1, 1];
const SLOT = [0.925, 0.937, 0.957], CHROME = [0.933, 0.941, 0.957], GREEN = [0.027, 0.757, 0.376], RULE = [0.84, 0.86, 0.9];
const TXT = { a: '#C8102E', b: '#E2394F', dark: '#0B1B33', bg: '#F3F5FA' };       // TextFlow colours: accent red, navy
const TXTW = { a: '#FF5A6E', b: '#FF8A98', dark: '#FFFFFF', bg: '#000000' };      // on a picture

const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const H = C.bez(0.75, 0.9);
const S3 = s => [s, s, s];

// smooth curve through timed waypoints: cubic Hermite, tangents from the neighbours (Catmull-Rom), so the speed is
// continuous everywhere - the camera never stops. pts: [t, value(s)], v0 / v1: velocity at the ends.
function curve(pts, v0, v1) {
  const n = pts.length, isA = Array.isArray(pts[0][1]), V = pts.map(p => isA ? p[1] : [p[1]]), D = V[0].length;
  const tan = pts.map((p, i) => {
    if (i === 0) return v0 !== undefined ? (isA ? v0 : [v0]) : V[0].map(() => 0);
    if (i === n - 1) return v1 !== undefined ? (isA ? v1 : [v1]) : V[0].map(() => 0);
    return V[i].map((_, d) => (V[i + 1][d] - V[i - 1][d]) / (pts[i + 1][0] - pts[i - 1][0]));
  });
  return t => {
    let i = 0;
    if (t <= pts[0][0]) { const r = V[0].map((a, d) => a + tan[0][d] * (t - pts[0][0])); return isA ? r : r[0]; }
    if (t >= pts[n - 1][0]) { const r = V[n - 1].map((a, d) => a + tan[n - 1][d] * (t - pts[n - 1][0])); return isA ? r : r[0]; }
    while (pts[i + 1][0] < t) i++;
    const t0 = pts[i][0], h = pts[i + 1][0] - t0, u = (t - t0) / h;
    const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
    const r = []; for (let d = 0; d < D; d++) r.push(h00 * V[i][d] + h10 * h * tan[i][d] + h01 * V[i + 1][d] + h11 * h * tan[i + 1][d]);
    return isA ? r : r[0];
  };
}

function build() {
  const F = new Film({ T0, T1, title: 'Markpedia - Scene 2 (52.37-86.2)' });
  // ---------------------------------------------------------------- assets
  const man = f => JSON.parse(fs.readFileSync(path.join(FILMDIR, f), 'utf8'));
  const mp = man('manifest_photos.json'), ma = man('manifest_art.json').items, AF = man('manifest_art.json').africa;
  for (const [k, v] of Object.entries(mp)) F.asset(k, { file: 'film/' + v.file, w: v.w, h: v.h, type: 'image' });
  for (const [k, v] of Object.entries(ma)) F.asset(k, { file: 'film/' + v.file, w: v.w, h: v.h, type: 'image' });
  const PC = man('scene2_pieces.json');
  for (const [k, v] of Object.entries(PC.files)) if (typeof v[2] === 'string') F.asset(k, { file: 'film/' + v[2], w: v[0], h: v[1], type: 'image' });
  for (const k of ['manu', 'whole', 'trade']) F.asset('s2_card_' + k, { file: 'film/s2_card_' + k + '.jpg', w: 660, h: 880, type: 'image' });
  F.asset('s2_regcard', { file: 'film/s2_regcard.jpg', w: 440, h: 896, type: 'image' });
  F.asset('s2_qr', { file: 'film/s2_qr.png', w: 968, h: 968, type: 'image' });
  F.asset('badge_verified', { file: 'film/badge_verified.png', w: 200, h: 200, type: 'image' });
  F.asset('bg_dots', { file: 'film/bg_dots.png', w: 2400, h: 2400, type: 'image' });
  for (const k of ['bg_orb', 'bg_orb_blue', 'bg_orb_pink']) F.asset(k, { file: 'film/' + k + '.png', w: 400, h: 400, type: 'image' });
  F.asset('onep', { w: 1920, h: 1080, type: 'precomp' });
  // the paid order row: After Effects nests the one-platform beat's own row comp (820 x 128); the preview shows the
  // same row cut from scene 1's last frame (tools/film/prep_scene2b.py)
  F.asset('hero_row', { w: 820, h: 128, type: 'precomp', still: 'film/s2_hero_row.png' });
  F.asset('clip_factory', { file: 'film/clip_factory.mp4', w: 1280, h: 720, type: 'video' });

  const add = o => F.add(o);
  const img = (src, name, pos, s, o = {}) => add(Object.assign({ type: 'image', src, name, pos, scale: S3(s) }, o));

  // ================================================================ the world
  // Stage coordinates: origin SG (where the paid row comes to rest in front of the dashboard), x right, y down, z away.
  const SG = [913, 737, -320];
  const W = (x, y, z) => [SG[0] + x, SG[1] + y, SG[2] + (z || 0)];
  // the chart: seven bars on a baseline; the row becomes the last (tallest) one
  const BW = 112, BGAP = 176, BASE = 330, BH = [150, 214, 188, 300, 384, 478, 600];
  const barX = i => (i - 6) * BGAP;
  // the three cards (the three tallest bars open into them)
  const CS = 0.95, CW = 660 * CS, CH = 880 * CS, CARDX = [-1330, -520, 290], CY = 30;
  // Africa stands in the stage plane, to the right; the channel line runs to Douala
  const MAP = [2520, 90, 60], MS = 0.86;
  const city = c => [MAP[0] + (AF.cities[c][0] - 1000) * MS, MAP[1] + (AF.cities[c][1] - 1060) * MS];
  const DLA = city('Douala'), HUBZ = -170;          // the hub and the markets float just in front of the map
  const HUB = W(DLA[0], DLA[1] - 40, HUBZ);
  // the supplier grid (and everything that grows out of it) stands in front of Africa
  const GR = [DLA[0] + 60, DLA[1] - 40, -820], GS = 300;
  const slotP = i => W(GR[0] + (i % 3 - 1) * GS, GR[1] + (Math.floor(i / 3) - 1) * GS, GR[2]);
  const ML = [GR[0] + 40, GR[1], GR[2]], MORPH = W(...ML);   // the registration card, browser, WeChat card and logo sit here

  // ================================================================ the camera: one smooth path, never at rest
  // the opening continues scene 1's last move: its frame was being pushed in (about 2.1 % a second) and drifting
  // left and up (6 and 3 px a second); the camera carries on at exactly that speed, then gathers pace
  const WP = [ // t, target, yaw, pitch, dist
    [T0, [960, 540, 0], 0, 0, ZOOM],
    [53.55, W(-6, -70, 0), -3, -1, 2080],                     // onto the row as it lifts off
    [54.85, W(4, -66, 0), 5, -1.5, 1980],                     // a slow turn round it
    [56.25, W(-470, -10, 0), -2, -2.5, 2650],                 // pull back onto the chart as the bars grow
    [57.45, W(-560, 0, 0), -9, -2, 2560],
    [58.95, W(CARDX[0] + 20, CY, 0), 9, -1, 2700],            // manufacturer
    [60.0, W(CARDX[1], CY, 0), 1, -1, 2650],                  // wholesaler
    [60.95, W(CARDX[2] - 20, CY, 0), -7, -1, 2700],           // trading company
    [61.55, W(-430, CY, 0), -2, -1, 2950],                    // the cards fold together
    [62.25, W(80, 10, 0), -6, -1, 2850],                      // the badge; the line leaves it
    [63.2, W(1300, 150, 0), -7, -1.5, 3350],                  // follow the line across to Africa
    [63.95, W(2050, 110, 0), -3, -1, 3400],                   // Africa on the right, the words on the left
    [64.55, W(DLA[0] - 20, DLA[1] - 30, HUBZ * 0.5), -1, 0, 2250], // dive at the pin...
    [65.0, W(DLA[0] + 20, DLA[1] - 14, HUBZ), 0, 0, 1720],    // ...through it: the clip fills the frame
    [66.55, W(DLA[0] + 20, DLA[1] - 14, HUBZ), 0.5, 0, 1560], // a slow push while it plays
    [67.45, W(DLA[0] - 120, DLA[1] - 80, HUBZ), -4, 0, 2700], // pull back out: the clip is the hub
    [68.6, W(DLA[0] - 20, DLA[1] - 40, HUBZ), -8, -1, 3100],// turn round the markets
    [70.05, W(GR[0] - 430, GR[1], GR[2]), -3, 0, 2650],       // the grid forms in front of Africa
    [72.8, W(GR[0] - 410, GR[1], GR[2]), 4, 0, 2520],
    [73.75, W(ML[0] - 270, ML[1], GR[2]), 2, 0, 2150],        // the open slot becomes the registration card
    [74.85, W(ML[0] - 260, ML[1], GR[2]), -2, 0, 2080],
    [75.7, W(ML[0], ML[1] + 10, GR[2]), 0, 0, 2350],          // it opens into the browser
    [77.6, W(ML[0], ML[1] + 10, GR[2]), 5, -1, 2230],
    [78.6, W(ML[0], ML[1] + 30, GR[2]), 1, 0, 2250],          // the WeChat card
    [81.6, W(ML[0], ML[1] + 30, GR[2]), -5, 0, 2120],
    [82.7, W(ML[0], ML[1] + 20, GR[2]), 0, 0, 2500],          // the mark
    [T1, W(ML[0], ML[1] + 40, GR[2]), 0, 0, 2280],            // the lockup: a slow push to the last frame
  ];
  const tgtF = curve(WP.map(w => [w[0], w[1]]), [6, 3, 0], [0, 4, 0]);
  const yawF = curve(WP.map(w => [w[0], w[2]]), 0, 0);
  const pitF = curve(WP.map(w => [w[0], w[3]]), 0, 0);
  const distF = curve(WP.map(w => [w[0], w[4]]), -57, -70);
  const rig = add({ type: 'null', name: 'CAM target' });
  const yaw = add({ type: 'null', name: 'CAM yaw', parent: rig });
  const pit = add({ type: 'null', name: 'CAM pitch', parent: yaw });
  const cam = add({ type: 'camera', name: 'Camera', parent: pit, mb: false });
  rig.bake('pos', tgtF, T0, T1, 0.08); yaw.bake('ry', yawF, T0, T1, 0.02); pit.bake('rx', pitF, T0, T1, 0.02);
  cam.bake('pos', t => [0, 0, -distF(t)], T0, T1, 0.1);
  F.camera = cam;
  // depth of field: none on the first frame (it must match scene 1's), then on; focus on the target
  F.dof = { amount: t => 10 * H(cl((t - 52.45) / 0.8, 0, 1)), focus: t => distF(t), max: 30 };
  const rigM = t => C.mul(C.mul(C.T(...tgtF(t)), C.Ry(yawF(t))), C.Rx(pitF(t)));
  const camAt = t => { const m = C.mul(rigM(t), C.T(0, 0, -distF(t))); return [m[3], m[7], m[11]]; };

  // a screen-facing frame: a null whose units are screen pixels as the camera sees them at time t, centred at
  // (sx, sy), d px in front of the lens (default: just in front of the focus plane). It stays put in the world.
  // follow (0..1): how much of the camera's own move the frame takes along while the text is up (0 = it stays put in
  // the world, 1 = locked to the screen); in between, it rides along and the world still slides past behind it
  function hud(name, t, sx, sy, d, t0, t1, follow, stick) {
    d = d || distF(t) - 80;
    const at = u => C.app(rigM(u), [(sx - 960) * d / ZOOM, (sy - 540) * d / ZOOM, d - distF(u)]);
    let p = at(t), par;
    if (stick) {        // pinned to a scene layer: same place at time t, then it rides with that layer
      const CORE = require('./core'), ev = {};
      for (let L = stick; L; L = L.parent ? F.L.find(q => q.id === L.parent) : null) {
        const props = {}; for (const k in L.props) { const P = L.props[k]; props[k] = (P.k || P.baked) ? { k: F.rowsOf(P, L.name + '.' + k) } : { v: P.v }; }
        ev[L.id] = { id: L.id, parent: L.parent, three: L.three, props };
      }
      p = C.app(C.inv(CORE.makeWorld(ev)(ev[stick.id], t)), p); par = stick.id;
    }
    const n = add({ type: 'null', name: name + ' (faces camera)', pos: [p[0], p[1], p[2]], ry: yawF(t), parent: par }).span(t0, t1);
    if (follow) {
      const k = follow, mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
      n.bake('pos', u => mix(p, at(u)), t0, t1, 0.05);
      n.bake('ry', u => yawF(t) + (yawF(u) - yawF(t)) * k, t0, t1, 0.02);
    }
    return add({ type: 'null', name: name + ' (pitch)', parent: n, rx: pitF(t), scale: S3(d / ZOOM * 100) }).span(t0, t1);
  }

  // ---------------------------------------------------------------- TextFlow text: one phrase on screen at a time
  let nTF = 0;
  const shown = [];
  function text(name, raw, sel, start, end, o) {
    const size = o.size || 96, bold = o.bold !== false, plain = raw.replace(/[{}]/g, '').split(/\s*\/\/\s*/);
    const wmax = Math.max(...measure(plain.map(l => [l, size, bold])));
    const w = Math.max(1920, Math.ceil(wmax * 1.25 + size * 3)), h = 1080;
    const ph = TFX.phrase(raw, sel, start, end, { tweak: o.tweak, over: o.over });
    for (const s of shown) if (start < s[1] - 0.02 && s[0] < start + ph.life - 0.02) throw new Error('two texts at once: ' + name + ' / ' + s[2]);
    shown.push([start, start + ph.life, name]);
    const key = 'tf_' + (++nTF); F.asset(key, { type: 'tf', w, h });
    const parent = o.parent || hud(name, o.at[0], o.at[1], o.at[2], o.at[3], start - 0.1, start + ph.life + 0.1, o.at[4], o.stick);
    return add({ type: 'tf', src: key, name, parent, pos: o.pos || [0, 0, 0], dof: false, mb: true,
      tf: { raw, S: ph.S, start, size, bold, tracking: o.tracking === undefined ? -10 : o.tracking, colors: o.colors || TXT } }).span(start, start + ph.life);
  }
  const soft = { look: 'soft', colour: 'marked' };

  // ---------------------------------------------------------------- small motion helpers
  // a value that lands with a bounce: overshoot, settle back a touch, rest
  function bounce(L, p, t, d, v0, v1, k = 0.06) {
    const f = (a, b, m) => Array.isArray(b) ? b.map((v, i) => v + (v - a[i]) * m) : b + (b - a) * m;
    L.key(p, t, v0).key(p, t + d * 0.55, f(v0, v1, k), 'O').key(p, t + d * 0.8, f(v0, v1, -k * 0.35), 'S').key(p, t + d, v1, 'S');
    return L;
  }
  const circle = (R, n = 72) => { const o = []; for (let a = 0; a <= n; a++) { const u = a / n * 2 * Math.PI - Math.PI / 2; o.push([R * Math.cos(u), R * Math.sin(u)]); } return o; };

  // ================================================================ background: the brand ground of scene 1
  add({ type: 'rect', name: 'Ground', three: false, pos: [960, 540], size: [1920, 1080], fill: [0.953, 0.961, 0.98], mb: false });
  const wander = (ax, ay, px, py, ph) => t => [960 + ax * Math.sin((t - T0) * px + ph), 540 + ay * Math.cos((t - T0) * py + ph)];
  [['blob_blue', [-520, -260], 175, 62], ['blob_pink', [560, 330], 150, 48], ['blob_lilac', [420, -380], 160, 70], ['blob_blue', [-360, 420], 120, 40]].forEach(([src, off, s, op], i) => {
    const L = add({ type: 'image', src, name: 'Glow ' + (i + 1), three: false, scale: [s, s], op, mb: false });
    const d = wander(70 + 20 * i, 50, 0.21 + 0.04 * i, 0.17 + 0.05 * i, i * 1.7 + 2.1);
    L.bake('pos', t => { const p = d(t); return [p[0] + off[0], p[1] + off[1]]; }, T0, T1, 0.5);
  });
  // dot grids behind the stages: texture for the camera to move against
  const dots = (name, pos, s, t0, t1) => {
    const L = img('bg_dots', 'Dot grid: ' + name, pos, s, { dof: false, mb: false, op: 0 }).span(t0, t1);
    L.key('op', t0, 0, 'hold').key('op', t0 + 0.9, 80, 'S').key('op', t1 - 0.9, 80).key('op', t1, 0, 'S');
    L.key('blur', t0, 5, 'hold').key('blur', t1, 5, 'lin');
    return L;
  };
  dots('chart and cards', W(-500, 0, 1500), 240, 53.6, 63.4);
  dots('Africa', W(2400, 100, 1700), 260, 61.6, 70.8);
  dots('grid to logo', W(GR[0], GR[1], 900), 230, 69.4, T1);

  // ================================================================ 52.37 scene 1's last frame, and the row lifts off it
  const plate = add({ type: 'precomp', src: 'onep', name: 'One platform (scene 1, last frame held)', pos: [960, 540, 0] }).span(T0, 54.6);
  plate.key('tr', T0, ONEP_LAST, 'hold').key('tr', 54.6, ONEP_LAST, 'hold');
  plate.key('op', 52.62, 100).key('op', 53.4, 0, 'S');            // goes once it has fallen far out of focus behind the row
  // the row: card, shadow and content exactly where the last frame has them (screen = world at z 0 here)
  const ROW0 = [908, 764, 0], RS = 1.20667;
  const hr = add({ type: 'null', name: 'Stage (the paid row lifts off to here)', pos: ROW0 }).span(T0, 64.6);
  hr.key('pos', 52.5, ROW0, 'hold').key('pos', 53.6, SG, [30, 88]);
  const rowSh = add({ type: 'rect', name: 'Paid row shadow', parent: hr, size: [820 * RS, 128 * RS], round: 18 * RS, fill: NAVY, op: 22, blur: 40, pos: [0, 20 * RS, 2], dof: false }).span(T0, 55.6);
  rowSh.key('op', 55.15, 22).key('op', 55.45, 0, 'S');
  rowSh.key('size', 55.1, [820 * RS, 128 * RS]).key('size', 55.5, [BW, 300], 'H');
  const rowCard = add({ type: 'rect', name: 'Paid row card -> the tallest bar', parent: hr, size: [820 * RS, 128 * RS], round: 18 * RS, fill: WHITE, pos: [0, 0, 0] }).span(T0, 58.6);
  const rowTxt = add({ type: 'precomp', src: 'hero_row', name: 'Paid row (MKO-24117)', parent: hr, pos: [0, 0, -1], scale: S3(100 * RS) }).span(T0, 55.6);
  rowTxt.key('tr', T0, ONEP_LAST, 'hold').key('tr', 55.6, ONEP_LAST, 'hold');

  // 52.75 "Spend less time managing ..."
  text('Less time managing', 'Less time {managing}.', soft, 53.0, 55.1, { size: 104, stick: hr, at: [54.2, 960, 365], over: { stagger: 0.27 } });

  // ================================================================ 55.1 "... and more time growing your business"
  // the row folds into the tallest bar: it narrows, stands up, turns red; six more bars rise beside it
  const rs = 55.12, re = 55.72;
  rowTxt.key('op', rs, 100).key('op', rs + 0.16, 0, 'S');
  rowTxt.key('scale', rs, S3(100 * RS)).key('scale', rs + 0.3, [100 * RS * 0.3, 100 * RS * 1.3, 100], 'I');
  rowCard.key('size', rs, [820 * RS, 128 * RS]).key('size', rs + 0.32, [BW * 0.9, 380], [70, 40]).key('size', re, [BW, BH[6] * 1.04], 'O').key('size', re + 0.22, [BW, BH[6]], 'S');
  rowCard.key('round', rs, 18 * RS).key('round', rs + 0.3, 12, 'H');
  rowCard.key('fill', rs + 0.06, WHITE).key('fill', rs + 0.3, BAR, 'S');
  rowCard.key('pos', rs, [0, 0, 0]).key('pos', re, [0, BASE - BH[6] * 1.04 / 2, 0], 'H').key('pos', re + 0.22, [0, BASE - BH[6] / 2, 0], 'S');
  const bars = [];
  for (let i = 0; i < 6; i++) {
    const b = add({ type: 'rect', name: 'Bar ' + (i + 1), parent: hr, size: [BW, BH[i]], round: 12, fill: BAR, anchor: [0, BH[i] / 2, 0], pos: [barX(i), BASE, 0], scale: [100, 0, 100] }).span(55.3, 59.0);
    const t = 55.26 + 0.05 * (5 - i);              // they rise from the tall one outward
    b.key('scale', t, [100, 0, 100], 'hold').key('scale', t + 0.36, [100, 108, 100], 'O').key('scale', t + 0.52, [100, 97, 100], 'S').key('scale', t + 0.66, [100, 100, 100], 'S');
    bars.push(b);
  }
  const baseL = add({ type: 'path', name: 'Chart baseline', parent: hr, pts: [[barX(0) - 90, 0], [90, 0]], closed: false, stroke: RULE, sw: 3, trim: 0, pos: [0, BASE + 3, 1] }).span(55.3, 58.6);
  baseL.key('trim', 55.38, 0).key('trim', 56.0, 100, 'H');
  // the growth line over the bar tops, with an arrow that lands on the end
  const tops = BH.map((h, i) => [barX(i), BASE - h - 46]), tip = [120, BASE - 600 - 150];
  const gl = add({ type: 'path', name: 'Growth line', parent: hr, pts: tops.concat([tip]), closed: false, stroke: RED, sw: 7, trim: 0, pos: [0, 0, -3] }).span(55.9, 58.6);
  gl.key('trim', 56.0, 0).key('trim', 56.95, 100, [40, 85]);
  const dir = Math.atan2(tip[1] - tops[6][1], tip[0] - tops[6][0]);
  const arrow = add({ type: 'path', name: 'Growth arrow', parent: hr, pts: [[-26, -20], [0, 0], [-26, 20]], closed: false, stroke: RED, sw: 7, pos: [tip[0], tip[1], -3], rz: dir * 180 / Math.PI, scale: S3(0) }).span(56.6, 58.6);
  bounce(arrow, 'scale', 56.82, 0.45, S3(0), S3(100), 0.15);
  const mtP = add({ type: 'null', name: 'More time growing (place)', parent: hr, pos: [-700, -200, -10] }).span(55.3, 57.7);
  text('More time growing', 'More time {growing}.', soft, 55.44, 57.55, { size: 100, parent: mtP, over: { stagger: 0.27 } });

  // ================================================================ 57.7 "Whether you are a manufacturer, wholesaler, or trading company"
  // the short bars sink into the baseline; the three tallest open into the cards and spread apart
  [0, 1, 2, 3].forEach(i => bars[i].key('scale', 57.62 + 0.04 * i, [100, 100, 100]).key('scale', 57.98 + 0.04 * i, [100, 0, 100], 'I'));
  baseL.key('trimS', 57.7, 0).key('trimS', 58.3, 100, 'H');
  gl.key('trimS', 57.6, 0).key('trimS', 58.1, 100, 'H');
  arrow.key('scale', 57.9, S3(100)).key('scale', 58.15, S3(0), 'I');
  const CK = ['manu', 'whole', 'trade'], cardN = [], cardImg = [], cardRect = [], cardShd = [];
  [4, 5, 6].forEach((bi, k) => {
    const t = 57.78 + 0.07 * k, d = 0.75, x0 = barX(bi), y0 = BASE - BH[bi] / 2;
    const n = add({ type: 'null', name: 'Card ' + (k + 1) + ' (' + CK[k] + ')', parent: hr, pos: [x0, y0, 0] }).span(57.6, 63.6);
    n.key('pos', t, [x0, y0, 0]).key('pos', t + d, [CARDX[k], CY, 0], 'H');
    // hand-over: the card's frame takes the bar's place (the tallest is the row's own card)
    const R = bi === 6 ? rowCard : bars[bi];
    R.key('op', t, 100, 'hold').key('op', t + 1 / 30, 0, 'hold');
    const r = add({ type: 'rect', name: 'Card ' + (k + 1) + ' frame', parent: n, size: [BW, BH[bi]], round: 12, fill: BAR, pos: [0, 0, 0] }).span(t, 63.6);
    bounce(r, 'size', t, d, [BW, BH[bi]], [CW, CH], 0.035);
    r.key('round', t, 12).key('round', t + d * 0.6, 28, 'H');
    const ph = img('s2_card_' + CK[k], 'Card ' + (k + 1) + ': ' + CK[k] + ' (photo)', [0, 0, -1], 100 * CS, { parent: n, shape: { r: 28 / CS } }).span(t, 63.6);
    const m = s => [330 - s[0] / 2 / CS, 440 - s[1] / 2 / CS, 330 + s[0] / 2 / CS, 440 + s[1] / 2 / CS];
    ph.key('mask', t, m([BW, BH[bi]])).key('mask', t + d * 0.55, m([CW * 1.035, CH * 1.035]), 'O').key('mask', t + d * 0.8, m([CW * 0.99, CH * 0.99]), 'S').key('mask', t + d, m([CW, CH]), 'S');
    ph.key('op', t + 0.04, 0).key('op', t + 0.26, 100, 'S');
    const sh = add({ type: 'rect', name: 'Card ' + (k + 1) + ' shadow', parent: n, size: [CW * 0.9, CH * 0.9], round: 30, fill: NAVY, op: 0, blur: 50, pos: [0, 40, 4], dof: false }).span(t, 63.6);
    sh.key('op', t + 0.3, 0).key('op', t + d, 18, 'S');
    cardN.push(n); cardImg.push(ph); cardRect.push(r); cardShd.push(sh);
  });
  // labels on the cards, white on the shaded foot, one at a time on its word
  const push = { look: 'push', colour: 'dark' };
  const lab = (k, raw, t0, t1) => text(raw, raw, push, t0, t1, { size: 70, parent: cardN[k], pos: [0, CH / 2 - 92, -40], colors: { a: '#FFFFFF', b: '#FFFFFF', dark: '#FFFFFF', bg: '#000000' } });
  lab(0, 'Manufacturer', 58.55, 59.6);
  lab(1, 'Wholesaler', 59.64, 60.46);
  lab(2, 'Trading company', 60.5, 61.5);

  // ================================================================ 61.5 "Markpedia is your channel to the African market"
  // the outer cards slide in behind the middle one; the stack folds into the badge
  const BADGE = [CARDX[1], CY];
  [0, 2].forEach((k, j) => {
    const t = 61.5 + 0.06 * j;
    cardN[k].key('pos', t, [CARDX[k], CY, 0]).key('pos', t + 0.5, [BADGE[0], BADGE[1], 20 + 20 * j], 'H');
    cardN[k].key('scale', t + 0.3, S3(100)).key('scale', t + 0.62, S3(0), 'I');
  });
  // the middle card shrinks to a disc with its photo still in it, the photo gives way to white, the badge lands
  const fold = 61.68;
  cardRect[1].key('size', fold, [CW, CH]).key('size', fold + 0.42, [330, 330], [75, 45]).key('size', fold + 0.58, [372, 372], 'O').key('size', fold + 0.74, [360, 360], 'S');
  cardRect[1].key('round', fold, 28).key('round', fold + 0.42, 165, 'H').key('round', fold + 0.58, 186, 'S').key('round', fold + 0.74, 180, 'S');
  cardRect[1].key('fill', fold + 0.05, BAR).key('fill', fold + 0.25, WHITE, 'S');
  const cm = s => [330 - s / 2 / CS, 440 - s / 2 / CS, 330 + s / 2 / CS, 440 + s / 2 / CS];
  cardImg[1].key('mask', fold, [0, 0, 660, 880]).key('mask', fold + 0.42, cm(330), [75, 45]);
  cardImg[1].key('op', fold + 0.1, 100).key('op', fold + 0.32, 0, 'S');
  cardShd[1].key('size', fold, [CW * 0.9, CH * 0.9]).key('size', fold + 0.5, [320, 320], 'H');
  cardShd[1].key('op', fold, 18).key('op', fold + 0.5, 14, 'S');
  [0, 2].forEach(k => cardShd[k].key('op', 61.5, 18).key('op', 61.8, 0, 'S'));
  const badge = img('logo_badge', 'Markpedia badge', [0, 0, -2], 0, { parent: cardN[1] }).span(fold + 0.4, 63.6);
  bounce(badge, 'scale', fold + 0.42, 0.55, S3(0), S3(68), 0.08);
  // the channel: a red line leaves the badge and runs across to Douala; the camera follows its head
  const lp = []; {
    const A = [BADGE[0] + 200, BADGE[1]], E = [DLA[0], DLA[1] - 40], c1 = [A[0] + 700, A[1] + 300], c2 = [E[0] - 900, E[1] + 300];
    for (let k = 0; k <= 60; k++) { const u = k / 60, v = 1 - u; lp.push([0, 1].map(j => v * v * v * A[j] + 3 * v * v * u * c1[j] + 3 * v * u * u * c2[j] + u * u * u * E[j])); }
  }
  const chan = add({ type: 'path', name: 'Channel line (to Africa)', parent: hr, pts: lp, closed: false, stroke: RED, sw: 8, trim: 0, pos: [0, 0, -4] }).span(62.0, 64.5);
  chan.key('trim', 62.12, 0).key('trim', 63.4, 100, [55, 88]);
  chan.key('trimS', 63.9, 0).key('trimS', 64.45, 100, 'I');
  // Africa (it stands on its bottom edge, so it can lie back later)
  const map = img('map_africa', 'Africa', W(MAP[0], MAP[1] + 1060 * MS, MAP[2]), 100 * MS, { anchor: [1000, 2120, 0], rx: 0 }).span(61.6, 71.0);
  map.key('op', 61.7, 0, 'hold').key('op', 62.5, 100, 'S');
  map.key('blur', 61.7, 30, 'hold').key('blur', 62.6, 0, 'O');
  map.key('rx', 69.35, 0).key('rx', 70.6, -80, 'I');
  map.key('op', 70.1, 100).key('op', 70.6, 0, 'S');
  const pin = img('pin', 'Pin Douala', W(DLA[0], DLA[1] - 40, MAP[2] - 6), 0).span(63.2, 64.6);
  bounce(pin, 'scale', 63.3, 0.5, S3(0), S3(100), 0.12);
  text('Your channel to Africa', 'Your channel // to {Africa}.', soft, 62.7, 64.4, { size: 92, at: [63.5, 380, 380, 0, 0.85], over: { stagger: 0.27 } });

  // ================================================================ 64.3 "You focus on providing quality products": through the pin, into the factory
  const vid = add({ type: 'video', src: 'clip_factory', name: 'Quality check (video)', pos: HUB, anchor: [620, 300, 0], scale: S3(100), clipT: 2.0, circ: true, mb: false }).span(64.2, 73.9);
  vid.key('anchor', 64.5, [620, 300, 0]).key('anchor', 64.95, [640, 360, 0], 'H');
  vid.key('mask', 64.2, [620, 300, 0], 'hold').key('mask', 64.5, [620, 300, 96], 'O').key('mask', 64.95, [640, 360, 760], [70, 80]);
  vid.key('op', 64.2, 0, 'hold').key('op', 64.3, 100, 'lin');
  vid.key('mask', 66.75, [640, 360, 760]).key('mask', 67.4, [640, 360, 120], [40, 85]);   // pull back out: the clip closes into the hub
  text('You focus on quality', 'You focus on {quality}.', soft, 64.5, 66.72, { size: 96, at: [65.6, 760, 860, 1250], colors: TXTW, over: { stagger: 0.4 } });

  // ================================================================ 67.0 "We help you connect with new markets"
  // laid out round the hub (west to the left, east to the right, roughly as on the map), far enough apart to read
  const MKT = [['Lagos', 'c_buyer', [-250, -430]], ['Abidjan', 'c_woman', [-600, 160]], ['Nairobi', 'c_shoppers', [650, 110]], ['Kinshasa', 'c_lagos', [170, 470]], ['Dakar', 's2_slot_office', [-720, -330]]];
  const nodes = MKT.map(([c, src, off], i) => {
    const at = [HUB[0] + off[0], HUB[1] + off[1], HUBZ + SG[2] - 40 * (i % 2)], t = 67.3 + 0.09 * i, A = F.assets[src], ps = 170 / A.w * 100;
    const H0 = [HUB[0], HUB[1], HUB[2] + 30];          // from just behind the hub
    const n = add({ type: 'null', name: 'Market ' + c, pos: H0, ry: 0 }).span(t - 0.05, 74.0);
    n.key('pos', t, H0, 'hold').key('pos', t + 0.7, at, 'O');
    const ring = add({ type: 'ellipse', name: 'Market ' + c + ' ring', parent: n, size: [188, 188], fill: WHITE, pos: [0, 0, 2] }).span(t, 74.0);
    const ph = img(src, 'Market ' + c + ' (photo)', [0, 0, 0], ps, { parent: n, shape: { r: A.w / 2 } }).span(t, 74.0);
    bounce(ph, 'scale', t, 0.6, S3(0), S3(ps), 0.08);
    bounce(ring, 'scale', t, 0.6, S3(0), S3(100), 0.08);
    // the connection: an arc from the hub
    const a = [HUB[0], HUB[1]], b = [at[0], at[1]], mm = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = b[0] - a[0], dy = b[1] - a[1];
    const ctrl = [mm[0] - dy * 0.22, mm[1] + dx * 0.22], pts = [];
    for (let k = 0; k <= 30; k++) { const u = k / 30; pts.push([(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * ctrl[0] + u * u * b[0] - HUB[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * ctrl[1] + u * u * b[1] - HUB[1]]); }
    const arc = add({ type: 'path', name: 'Connection to ' + c, pts, closed: false, stroke: RED, sw: 5, trim: 0, pos: [HUB[0], HUB[1], HUB[2] + 6] }).span(t, 70.2);
    arc.key('trim', t + 0.05, 0).key('trim', t + 0.7, 100, 'H');
    arc.key('trimS', 69.3 + 0.04 * i, 0).key('trimS', 69.85 + 0.04 * i, 100, 'I');
    return { n, ph, ring, src, at, ps };
  });
  text('New markets', 'New {markets}.', soft, 67.62, 69.3, { size: 100, at: [68.4, 1420, 230], over: { stagger: 0.3 } });

  // ================================================================ 69.4 "We are onboarding a limited number of qualified Chinese suppliers"
  // the markets fly forward into a grid and turn over: on their backs, the suppliers. The hub takes the middle slot.
  const SUPS = ['s2_slot_factory', 'c_shenzhen', 's2_slot_warehouse', 'c_supplier', 's2_slot_port'];
  const FILLED = [0, 1, 3, 6, 8], EMPTY = [2, 5, 7], SR = 115;
  nodes.forEach((N, i) => {
    const t = 69.4 + 0.07 * i, d = 0.85, to = slotP(FILLED[i]);
    N.n.key('pos', t, N.at).key('pos', t + d, to, 'H');
    N.n.key('ry', t, 0).key('ry', t + d, 180, 'H');
    N.ph.key('op', t + d * 0.5, 100, 'hold').key('op', t + d * 0.5 + 1 / 30, 0, 'hold');
    const s = F.assets[SUPS[i]];
    // the back face: turned round inside the node, a hair in front of the ring once the node has turned
    const back = img(SUPS[i], 'Supplier ' + (i + 1) + ' (photo)', [0, 0, 4], 2 * SR / s.w * 100 * 0.94, { parent: N.n, ry: 180, shape: { r: s.w / 2 }, op: 0 }).span(t, 74.0);
    back.key('op', t + d * 0.5, 0, 'hold').key('op', t + d * 0.5 + 1 / 30, 100, 'hold');
    N.ring.key('size', t, [188, 188]).key('size', t + d, [2 * SR + 14, 2 * SR + 14], 'H');
    N.ring.key('pos', t + d * 0.5, [0, 0, 2], 'hold').key('pos', t + d * 0.5 + 1 / 30, [0, 0, -2], 'hold');
    N.back = back;
  });
  vid.key('pos', 69.4, HUB).key('pos', 70.2, slotP(4), 'H');
  vid.key('mask', 69.4, [640, 360, 120]).key('mask', 70.2, [640, 360, SR], 'H');
  // the open slots draw themselves in: a quiet disc and a plus
  const empt = EMPTY.map((si, j) => {
    const p = slotP(si), t = 69.95 + 0.08 * j;
    const n = add({ type: 'null', name: 'Open slot ' + (j + 1), pos: p }).span(t, 74.2);
    const disc = add({ type: 'rect', name: 'Open slot ' + (j + 1) + ' disc', parent: n, size: [2 * SR, 2 * SR], round: SR, fill: SLOT, pos: [0, 0, 0] }).span(t, 74.2);
    bounce(disc, 'scale', t, 0.55, S3(0), S3(100), 0.08);
    const ring = add({ type: 'path', name: 'Open slot ' + (j + 1) + ' ring', parent: n, pts: circle(SR - 1), closed: false, stroke: RULE, sw: 4, trim: 0, pos: [0, 0, -1] }).span(t, 74.2);
    ring.key('trim', t + 0.1, 0).key('trim', t + 0.8, 100, 'H');
    const plus = add({ type: 'path', name: 'Open slot ' + (j + 1) + ' plus', parent: n, pts: [[-22, 0], [22, 0], [0, 0], [0, -22], [0, 22]], closed: false, stroke: [0.62, 0.66, 0.74], sw: 5, trim: 0, pos: [0, 0, -1] }).span(t, 74.2);
    plus.key('trim', t + 0.25, 0).key('trim', t + 0.7, 100, 'H');
    return { n, disc, ring, plus, si };
  });
  // verified: a badge lands on every filled slot (on the turned nodes x and z are mirrored)
  nodes.forEach((N, i) => { const b = img('badge_verified', 'Verified ' + (i + 1), [-SR * 0.72, -SR * 0.72, 8], 0, { parent: N.n, ry: 180 }).span(71.2, 74.0); bounce(b, 'scale', 71.25 + 0.07 * i, 0.5, S3(0), S3(30), 0.15); });
  { const p = slotP(4), b = img('badge_verified', 'Verified (hub)', [p[0] + SR * 0.72, p[1] - SR * 0.72, p[2] - 8], 0).span(71.5, 73.8); bounce(b, 'scale', 71.6, 0.5, S3(0), S3(30), 0.15); b.key('scale', 73.32, S3(30)).key('scale', 73.6, S3(0), 'I'); }
  text('Limited spots', 'Limited spots for // {qualified} suppliers.', soft, 70.32, 73.2, { size: 84, at: [71.3, 450, 540], over: { stagger: 0.2 } });

  // ================================================================ 73.3 "Registration is free": the open slot becomes the form
  const sel = empt[1];                              // the middle-right slot
  nodes.forEach((N, i) => { const t = 73.3 + 0.04 * i; N.n.key('pos', t, slotP(FILLED[i])).key('pos', t + 0.45, slotP(sel.si), 'I'); N.n.key('scale', t + 0.1, S3(100)).key('scale', t + 0.45, S3(0), 'I'); });
  [empt[0], empt[2]].forEach((E, j) => { const t = 73.34 + 0.05 * j; E.n.key('pos', t, slotP(E.si)).key('pos', t + 0.45, slotP(sel.si), 'I'); E.n.key('scale', t + 0.1, S3(100)).key('scale', t + 0.45, S3(0), 'I'); });
  vid.key('pos', 73.32, slotP(4)).key('pos', 73.75, slotP(sel.si), 'I');
  vid.key('mask', 73.32, [640, 360, SR]).key('mask', 73.75, [640, 360, 0], 'I');
  sel.n.key('scale', 73.18, S3(100)).key('scale', 73.4, S3(114), 'O');
  sel.ring.key('op', 73.3, 100).key('op', 73.45, 0, 'S'); sel.plus.key('op', 73.25, 100).key('op', 73.4, 0, 'S');
  sel.disc.key('op', 73.46, 100, 'hold').key('op', 73.5, 0, 'hold');
  // the morph card: from here to the logo it is one shape
  const M = add({ type: 'null', name: 'Morph card', pos: slotP(sel.si) }).span(73.2, T1);
  M.key('pos', 73.46, slotP(sel.si)).key('pos', 74.05, MORPH, 'H');
  const REGW = 372, REGH = 758;
  const card = add({ type: 'rect', name: 'Morph card (slot > form > browser > WeChat > mark)', parent: M, size: [2 * SR, 2 * SR], round: SR, fill: SLOT, pos: [0, 0, 0], scale: S3(114) }).span(73.46, 82.8);
  card.key('scale', 73.46, S3(114)).key('scale', 73.75, S3(100), 'S');
  bounce(card, 'size', 73.46, 0.62, [2 * SR, 2 * SR], [REGW, REGH], 0.05);
  card.key('round', 73.46, SR).key('round', 73.85, 22, 'H');
  card.key('fill', 73.46, SLOT).key('fill', 73.7, WHITE, 'S');
  const cardSh = add({ type: 'rect', name: 'Morph card shadow', parent: M, size: [2 * SR, 2 * SR], round: 26, fill: NAVY, op: 0, blur: 46, pos: [0, 34, 6], dof: false }).span(73.46, 82.8);
  cardSh.key('op', 73.5, 0).key('op', 74.0, 16, 'S');
  const reg = img('s2_regcard', 'Registration form (Markpedia sign-up)', [0, 0, -2], REGW / 440 * 100, { parent: M, shape: { r: 22 * 440 / REGW } }).span(73.55, 75.4);
  const rk = 440 / REGW, rm = (w, h) => [220 - w / 2 * rk, 448 - h / 2 * rk, 220 + w / 2 * rk, 448 + h / 2 * rk];
  reg.key('mask', 73.6, rm(150, 150)).key('mask', 74.08, rm(REGW, REGH), 'H');
  reg.key('op', 73.6, 0).key('op', 73.85, 100, 'S');
  text('Registration is free', 'Registration // is {free}.', soft, 73.85, 74.92, { size: 92, stick: M, at: [74.3, 600, 540], over: { stagger: 0.42 } });

  // ================================================================ 74.95 "Visit www.markpedia.com": the form bounces open into the browser
  const BRW = 1180, BRH = 736, TOP = 64;
  // everything that lives on the card stays inside it while it morphs (the card's own size, every frame)
  function CLIP() {
    const CORE = require('./core'), cs = (() => { const rows = F.rowsOf(card.props.size, 'card'); return t => CORE.val({ k: rows }, t); })();
    const inter = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(Math.max(a[1], b[1]), Math.min(a[3], b[3]))];
    const clipTo = (L, ox, oy, k, cx, cy, t0, t1) => {
      const rows = F.rowsOf(L.props.mask, L.name), own = t => CORE.val({ k: rows }, t);
      L.bake('mask', t => { const s = cs(t); return inter(own(t), [cx - s[0] / 2 / k - ox / k, cy - s[1] / 2 / k - oy / k, cx + s[0] / 2 / k - ox / k, cy + s[1] / 2 / k - oy / k]).map(v => +v.toFixed(2)); }, t0, t1, 0.3);
    };
    clipTo(home, 0, -BRH / 2 + TOP + 540 * HS / 100, HS / 100, 960, 540, 75.6, 78.6);
    clipTo(reg, 0, 0, REGW / 440, 220, 448, 73.55, 75.4);
    bar.bake('size', t => [Math.min(BRW, cs(t)[0]), TOP], 75.3, 78.4, 0.3);
    bar.bake('pos', t => [0, -cs(t)[1] / 2, -1], 75.3, 78.4, 0.3);
    bar2.bake('size', t => [Math.min(BRW, cs(t)[0]), 22], 75.5, 78.4, 0.3);
    bar2.bake('pos', t => [0, -cs(t)[1] / 2 + TOP - 11, -1], 75.5, 78.4, 0.3);
    browserDots.forEach((d, i) => d.bake('pos', t => [-cs(t)[0] / 2 + 34 + 26 * i, -cs(t)[1] / 2 + TOP / 2, -2], 75.5, 78.4, 0.3));
    const fr = F.rowsOf(field.props.size, 'field'), fs = t => CORE.val({ k: fr }, t);
    field.bake('size', t => [Math.max(0, Math.min(fs(t)[0], cs(t)[0] - 220)), 38], 75.5, 78.4, 0.3);
    field.bake('pos', t => [0, -cs(t)[1] / 2 + TOP / 2, -2], 75.5, 78.4, 0.3);
    urlP.bake('pos', t => [0, -cs(t)[1] / 2 + TOP / 2, -4], 75.7, 78.0, 0.3);
  }
  bounce(card, 'size', 74.95, 0.7, [REGW, REGH], [BRW, BRH], 0.06);
  card.key('round', 74.95, 22).key('round', 75.4, 18, 'H');
  cardSh.key('size', 73.5, [2 * SR, 2 * SR]).key('size', 74.05, [REGW * 0.92, REGH * 0.92], 'H').key('size', 74.95, [REGW * 0.92, REGH * 0.92]).key('size', 75.6, [BRW * 0.94, BRH * 0.9], 'H');
  reg.key('mask', 74.95, rm(REGW, REGH)).key('mask', 75.25, rm(REGW * 0.7, REGH * 0.5), 'I');
  reg.key('op', 74.98, 100).key('op', 75.22, 0, 'S');
  // the browser's own parts, built on the card: the top bar, the three dots, the address field
  const bar = add({ type: 'rect', name: 'Browser bar', parent: M, size: [BRW, TOP], round: 18, fill: CHROME, anchor: [0, -TOP / 2, 0], pos: [0, -BRH / 2, -1], scale: [100, 0, 100] }).span(75.3, 78.4);
  bar.key('scale', 75.4, [100, 0, 100]).key('scale', 75.75, [100, 100, 100], 'O');
  const bar2 = add({ type: 'rect', name: 'Browser bar (square foot)', parent: M, size: [BRW, 22], fill: CHROME, pos: [0, -BRH / 2 + TOP - 11, -1], op: 0 }).span(75.5, 78.4);
  bar2.key('op', 75.6, 0).key('op', 75.7, 100, 'lin');
  const browserDots = ['#FF5F57', '#FEBC2E', '#28C840'].map((c, i) => {
    const col = [1, 3, 5].map(j => parseInt(c.substr(j, 2), 16) / 255);
    const d = add({ type: 'ellipse', name: 'Browser dot ' + (i + 1), parent: M, size: [16, 16], fill: col, pos: [-BRW / 2 + 34 + 26 * i, -BRH / 2 + TOP / 2, -2], scale: S3(0) }).span(75.5, 78.4);
    bounce(d, 'scale', 75.58 + 0.07 * i, 0.4, S3(0), S3(100), 0.2);
    return d;
  });
  const field = add({ type: 'rect', name: 'Address field', parent: M, size: [0, 38], round: 9, fill: WHITE, pos: [0, -BRH / 2 + TOP / 2, -2] }).span(75.5, 78.4);
  bounce(field, 'size', 75.55, 0.55, [0, 38], [620, 38], 0.05);
  // the home page loads under the bar (a wipe from the top)
  const HS = BRW / 1920 * 100, home = img('s2_home', 'Markpedia home page', [0, -BRH / 2 + TOP + 540 * HS / 100, -1], HS, { parent: M }).span(75.6, 78.6);
  const homeH = Math.min(1080, (BRH - TOP) / (HS / 100));
  home.key('mask', 75.7, [0, 0, 1920, 1], 'hold').key('mask', 76.5, [0, 0, 1920, homeH], 'H');
  // the address types itself
  const urlP = add({ type: 'null', name: 'Address text', parent: M, pos: [0, -BRH / 2 + TOP / 2, -4] }).span(75.7, 78.0);
  text('www.markpedia.com', 'www.markpedia.com', { arrive: 'type', leave: 'fade', colour: 'dark' }, 75.82, 77.95, { size: 24, bold: false, parent: urlP, tracking: 0, over: { stagger: 0.075 } });

  // ================================================================ 77.95 "or contact us on WeChat: Shunlian 16886": the browser folds into the WeChat card
  const WCW = 560, WCH = 740;
  bounce(card, 'size', 77.95, 0.7, [BRW, BRH], [WCW, WCH], 0.06);
  card.key('round', 77.95, 18).key('round', 78.4, 30, 'H');
  cardSh.key('size', 77.95, [BRW * 0.94, BRH * 0.9]).key('size', 78.6, [WCW * 0.92, WCH * 0.92], 'H');
  home.key('mask', 77.95, [0, 0, 1920, homeH]).key('mask', 78.3, [0, 0, 1920, 1], 'I');
  bar.key('scale', 77.95, [100, 100, 100]).key('scale', 78.25, [100, 0, 100], 'I');
  bar2.key('op', 77.95, 100).key('op', 78.05, 0, 'lin');
  field.key('size', 77.95, [620, 38]).key('size', 78.2, [0, 38], 'I');
  browserDots.forEach(L => L.key('scale', 77.95, S3(100)).key('scale', 78.15, S3(0), 'I'));
  // the code: scan corners draw themselves, the QR opens from the middle
  const QS = 400, QY = -70, qr = img('s2_qr', 'WeChat QR code (Shunlian 16886)', [0, QY, -2], QS / 968 * 100, { parent: M }).span(78.3, 82.6);
  qr.key('mask', 78.35, [424, 424, 544, 544]).key('mask', 78.95, [0, 0, 968, 968], 'H');
  qr.key('op', 78.35, 0).key('op', 78.5, 100, 'lin');
  const Q2 = QS / 2 + 26, L1 = 64;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy], i) => {
    const c = add({ type: 'path', name: 'Scan corner ' + (i + 1), parent: M, pts: [[sx * Q2, sy * Q2 - sy * L1], [sx * Q2, sy * Q2], [sx * Q2 - sx * L1, sy * Q2]], closed: false, stroke: GREEN, sw: 7, trim: 0, pos: [0, QY, -3] }).span(78.4, 82.6);
    c.key('trim', 78.5 + 0.06 * i, 0).key('trim', 79.0 + 0.06 * i, 100, 'H');
    return c;
  });
  const idP = add({ type: 'null', name: 'WeChat ID', parent: M, pos: [0, WCH / 2 - 96, -4] }).span(79.0, 82.0);
  text('WeChat ID', 'WeChat: {Shunlian 16886}', { arrive: 'type', leave: 'fade', colour: 'marked' }, 79.2, 81.95, { size: 38, parent: idP, tracking: 0, over: { stagger: 0.06 } });

  CLIP();
  // ================================================================ 82.0 "Markpedia, your gateway to the African market": the card closes into the mark
  const MKS = 0.62, LW = 1700 * MKS, MARKX = -LW / 2 + 197.5 * MKS, WORDX = -LW / 2 + (395 + 652.5) * MKS;
  bounce(card, 'size', 82.0, 0.55, [WCW, WCH], [300, 300], 0.06);
  card.key('round', 82.0, 30).key('round', 82.35, 150, 'H');
  cardSh.key('op', 82.0, 16).key('op', 82.3, 0, 'S');
  qr.key('mask', 82.0, [0, 0, 968, 968]).key('mask', 82.3, [484, 484, 484, 484], 'I');
  corners.forEach(L => L.key('trimS', 82.0, 0).key('trimS', 82.3, 100, 'I'));
  card.key('scale', 82.5, S3(100)).key('scale', 82.78, S3(0), 'I');
  const mark = img('s2_logo_mark', 'Markpedia mark', [0, 0, -3], 0, { parent: M }).span(82.4, T1);
  bounce(mark, 'scale', 82.45, 0.6, S3(0), S3(100 * MKS), 0.08);
  mark.key('pos', 82.9, [0, 0, -3]).key('pos', 83.6, [MARKX, 0, -3], 'H');
  const word = img('s2_logo_word', 'Markpedia wordmark (slides out of the mark)', [WORDX, 0, -2], 100 * MKS, { parent: M }).span(82.9, T1);
  word.key('pos', 82.95, [MARKX + 120, 0, -2]).key('pos', 83.62, [WORDX, 0, -2], 'H').key('pos', T1, [WORDX + 6, 0, -2], 'lin');
  word.key('mask', 82.95, [0, 0, 1, 356]).key('mask', 83.62, [0, 0, 1305, 356], 'H');
  const tagP = add({ type: 'null', name: 'Tagline', parent: M, pos: [0, 236, -4] }).span(83.5, T1);
  text('Your gateway to the African market', 'Your gateway to the {African market}.', soft, 83.6, 86.15, { size: 58, parent: tagP, over: { stagger: 0.2 } });

  // ================================================================ soft orbs along the camera path (bokeh)
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const camPath = []; for (let t = T0; t <= T1; t += 0.1) camPath.push(camAt(t));
  const anchors = WP.slice(1).map(w => w[1]);
  let made = 0;
  for (let k = 0; k < 600 && made < 46; k++) {
    const A = anchors[Math.floor(rnd() * anchors.length)];
    const p = [A[0] + (rnd() - 0.5) * 3800, A[1] + (rnd() - 0.5) * 2000, A[2] + (rnd() - 0.2) * 3200];
    if (camPath.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1300)) continue;
    const colour = rnd(), s = 10 + rnd() * 28, src = colour < 0.6 ? 'bg_orb' : colour < 0.82 ? 'bg_orb_blue' : 'bg_orb_pink';
    const L = img(src, 'Orb ' + (++made), p, s, { op: 0, mb: false, dof: false, blur: 6 + rnd() * 14 }).span(53.0, T1);
    L.key('op', 53.0, 0).key('op', 54.2, src === 'bg_orb' ? 60 + rnd() * 35 : 45 + rnd() * 35, 'S');
    const dv = [(rnd() - 0.5) * 260, (rnd() - 0.5) * 160, (rnd() - 0.5) * 200];
    L.key('pos', 53.0, p, 'lin').key('pos', T1, p.map((v, i) => v + dv[i]), 'lin');
  }

  // ---------------------------------------------------------------- the end: a soft fade to black over the last second
  const fadeOut = add({ type: 'rect', name: 'Fade out', three: false, pos: [960, 540], size: [1920, 1080], fill: [0, 0, 0], op: 0, mb: false }).span(85.0, T1);
  fadeOut.key('op', 85.15, 0).key('op', T1, 100, [60, 20]);

  // ---------------------------------------------------------------- markers (voiceover)
  [[52.88, 'less time managing trade complexities'], [55.42, 'more time growing your business'], [57.86, 'manufacturer, wholesaler or trading company'],
   [61.78, 'your channel to the African market'], [64.34, 'you focus on providing quality products'], [66.96, 'we help you connect with new markets'],
   [69.44, 'onboarding a limited number of qualified Chinese suppliers'], [73.34, 'registration is free'], [74.94, 'visit www.markpedia.com'],
   [77.96, 'or contact us on WeChat: Shunlian 16886'], [82.48, 'Markpedia, your gateway to the African market']].forEach(m => F.marker(m[0], m[1]));
  return F.finalise();
}

module.exports = { build, T0, T1 };
if (require.main === module) {
  const F = build(), D = F.toData();
  fs.writeFileSync(path.join(process.argv[2] || '.', 'scene2.json'), JSON.stringify(D));
  console.log(D.layers.length, 'layers,', D.layers.reduce((n, L) => n + Object.values(L.props).reduce((m, P) => m + (P.k ? P.k.length : 0), 0), 0), 'keys');
}
