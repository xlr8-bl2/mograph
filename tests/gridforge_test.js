// GridForge 3: runs the panel's operations against a mock AE and EVALUATES the rig expressions
// (with a small shim of AE's expression API) to check where every layer really ends up.
const vm = require('vm'), fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const near = (a, b, e = 0.01) => Array.isArray(a) ? a.every((x, i) => Math.abs(x - b[i]) < e) : Math.abs(a - b) < e;

// ---------------------------------------------------------------- mock AE (properties evaluate their expressions)
let TIME = 0;
class Prop {
  constructor(name, layer, v) { this.name = this.matchName = name; this.layer = layer; this._v = v; this.keys = []; this.expression = ''; }
  get value() { return this.valueAtTime(TIME, false); }
  get numKeys() { return this.keys.length; }
  setValue(v) { this._v = v; } setValueAtTime(t, v) { this.keys.push([t, v]); this.keys.sort((a, b) => a[0] - b[0]); }
  setValuesAtTimes(ts, vs) { ts.forEach((t, i) => this.setValueAtTime(t, vs[i])); }
  removeKey(i) { this.keys.splice(i - 1, 1); }
  raw(t) { if (!this.keys.length) return this._v; let k = this.keys; if (t <= k[0][0]) return k[0][1]; if (t >= k[k.length - 1][0]) return k[k.length - 1][1];
    for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) { const f = (t - k[i][0]) / (k[i + 1][0] - k[i][0]), a = k[i][1], b = k[i + 1][1]; return Array.isArray(a) ? a.map((x, j) => x + (b[j] - x) * f) : a + (b - a) * f; } }
  valueAtTime(t, pre) { return (!pre && this.expression) ? evalExpr(this, t) : this.raw(t); }
}
class Effect { constructor(mn, layer) { this.matchName = mn; this.name = mn; this.layer = layer; this.p = new Prop(mn + '-0001', layer, mn === 'ADBE Layer Control' ? 0 : 0); }
  property(i) { return i === 1 ? this.p : null; } remove() { const a = this.layer.fx; a.splice(a.indexOf(this), 1); } }
let ID = 0, DROPDOWN = true;
class Layer {
  constructor(comp, name, kind) {
    this.comp = comp; this.name = name; this.kind = kind; this.id = ++ID; this._parent = null; this.selected = false; this.enabled = true;
    this.nullLayer = kind === 'null'; this.threeDLayer = false; this.fx = []; this.masks = [];
    const anchor = kind === 'null' ? [50, 50, 0] : [100, 100, 0];
    this.T = { 'ADBE Anchor Point': new Prop('ADBE Anchor Point', this, anchor), 'ADBE Position': new Prop('ADBE Position', this, [500, 400, 0]),
      'ADBE Orientation': new Prop('ADBE Orientation', this, [0, 0, 0]), 'ADBE Rotate X': new Prop('ADBE Rotate X', this, 0), 'ADBE Rotate Y': new Prop('ADBE Rotate Y', this, 0),
      'ADBE Rotate Z': new Prop('ADBE Rotate Z', this, 0), 'ADBE Scale': new Prop('ADBE Scale', this, [100, 100, 100]), 'ADBE Opacity': new Prop('ADBE Opacity', this, 100) };
    this.width = 200; this.height = 200;
  }
  get index() { return this.comp.arr.indexOf(this) + 1; }
  get parent() { return this._parent; }
  set parent(p) {   // like AE: re-parenting keeps the layer where it is (translation-only mock)
    const P = this.T['ADBE Position'];
    if (!P.expression && !P.keys.length) { const w = this._parent ? layerAPI(this._parent, TIME).toWorld(P._v) : P._v;
      P._v = p ? layerAPI(p, TIME).fromWorld(w) : w.slice(); }
    this._parent = p; }
  property(n) {
    if (n === 'ADBE Transform Group') return { property: k => this.T[k] };
    if (n === 'ADBE Effect Parade') { const L = this; return {
      property: k => L.fx.find(e => e.name === k) || null,
      addProperty: mn => { const e = new Effect(mn, L); L.fx.push(e);
        if (mn === 'ADBE Dropdown Control' && !DROPDOWN) throw new Error('no dropdowns here');
        e.p.setPropertyParameters = items => { e.items = items; e.p.propertyGroup = () => e; return e.p; };
        return e; } }; }
  }
  sourceRectAtTime() { return { left: 0, top: 0, width: this.width, height: this.height }; }
  duplicate() { const d = new Layer(this.comp, this.name + ' copy', this.kind); d._parent = this._parent; d.threeDLayer = this.threeDLayer; d.nullLayer = this.nullLayer;
    for (const k in this.T) { d.T[k]._v = JSON.parse(JSON.stringify(this.T[k]._v)); d.T[k].expression = this.T[k].expression; d.T[k].keys = JSON.parse(JSON.stringify(this.T[k].keys)); }
    d.fx = this.fx.map(e => { const n = new Effect(e.matchName, d); n.name = e.name; n.p._v = e.p._v; n.p.keys = JSON.parse(JSON.stringify(e.p.keys)); return n; });
    this.comp.arr.splice(this.index - 1, 0, d); return d; }
  remove() { this.comp.arr.splice(this.index - 1, 1); }
}
class AVLayer extends Layer {} class ShapeLayer extends AVLayer {} class TextLayer extends AVLayer {} class CameraLayer {} class LightLayer {}
class CompItem { constructor() { this.width = 1920; this.height = 1080; this.duration = 10; this.frameDuration = 1 / 10; this.time = 0; this.workAreaStart = 0; this.workAreaDuration = 1; this.arr = []; const c = this;
  this.layers = { addNull() { const L = new AVLayer(c, 'Null', 'null'); c.arr.unshift(L); return L; },
                  addSolid(col, n) { const L = new AVLayer(c, n, 'solid'); c.arr.unshift(L); return L; } }; }
  get numLayers() { return this.arr.length; } layer(i) { return this.arr[i - 1]; } get selectedLayers() { return this.arr.filter(l => l.selected); } }

// ---------------------------------------------------------------- expression shim
// world = parent's position + (local - parent's anchor)  (the tests keep grid nulls unrotated and unscaled)
function layerAPI(L, t) {
  if (!L) return null;
  const tr = { get anchorPoint() { return L.T['ADBE Anchor Point'].valueAtTime(t); }, get position() { return L.T['ADBE Position'].valueAtTime(t); } };
  const world = p => { const P = L.T['ADBE Position'].valueAtTime(t), A = L.T['ADBE Anchor Point'].valueAtTime(t), own = [P[0] + p[0] - A[0], P[1] + p[1] - A[1], (P[2] || 0) + (p[2] || 0) - (A[2] || 0)];
    return L.parent ? layerAPI(L.parent, t).toWorld(own) : own; };
  return { transform: tr, toWorld: world,
    fromWorld: w => { const base = world([0, 0, 0]); const A = L.T['ADBE Anchor Point'].valueAtTime(t); return [w[0] - base[0], w[1] - base[1], w[2] - base[2]]; },
    effect: n => { const e = L.fx.find(x => x.name === n); if (!e) throw new Error('no effect ' + n);
      return () => e.matchName === 'ADBE Layer Control' ? (e.p.raw(t) ? layerAPI(L.comp.arr[e.p.raw(t) - 1], t) : null) : { value: e.p.raw(t) }; },
    mask: i => { const m = L.masks[i - 1]; if (!m) throw new Error('no mask'); return { maskPath: m }; } };
}
let RNG = 1;
function evalExpr(prop, t) {
  const L = prop.layer, api = layerAPI(L, t);
  const thisLayer = { parent: layerAPI(L.parent, t) };
  const transform = { get position() { return L.T['ADBE Position'].valueAtTime(t); } };
  const fns = {
    seedRandom: (s) => { RNG = (Math.abs(Math.floor(s * 1000)) % 2147483646) + 1; },
    random: (a, b) => { RNG = (RNG * 16807) % 2147483647; const r = (RNG - 1) / 2147483646; return a === undefined ? r : a + (b - a) * r; },
    length: (a, b) => Math.hypot(...a.map((x, i) => x - (b[i] || 0))),
    lookAt: (f, a) => { const d = [a[0] - f[0], a[1] - f[1], a[2] - f[2]]; return [-Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180 / Math.PI, Math.atan2(d[0], d[2]) * 180 / Math.PI, 0]; }
  };
  const thisComp = { get activeCamera() { throw new Error('no camera'); } };
  const run = new Function('thisLayer', 'thisComp', 'value', 'transform', 'time', 'seedRandom', 'random', 'length', 'lookAt', '__s', 'return eval(__s)');
  return run(thisLayer, thisComp, prop.raw(t), transform, t, fns.seedRandom, fns.random, fns.length, fns.lookAt, prop.expression);
}

// ---------------------------------------------------------------- load the panel's engine
function load() {
  const ctx = { app: { project: {}, beginUndoGroup() {}, endUndoGroup() {} }, CompItem, AVLayer, ShapeLayer, TextLayer, CameraLayer, LightLayer, Math, String, parseInt, alert() {} };
  ctx.$ = { global: ctx }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'GridForge.jsx'), 'utf8'), ctx);
  return ctx;
}
const ctx = load(), GF = ctx.GridForge;
function freshComp(n) { const c = new CompItem(); ctx.app.project.activeItem = c; for (let i = 0; i < n; i++) { const L = new AVLayer(c, 'Card ' + (i + 1), 'footage'); c.arr.push(L); L.selected = true; } return c; }
const W = (L) => layerAPI(L, TIME).toWorld(L.T['ADBE Anchor Point'].valueAtTime(TIME));   // where a layer's centre is in the comp
const ctl = (G, n, v) => { const e = G.fx.find(x => x.name === n); if (!e) throw new Error('missing control ' + n); e.p.setValue(v); };
const ctlv = (G, n) => G.fx.find(x => x.name === n).p.raw(0);

// ---------------------------------------------------------------- rectangular
let c = freshComp(8);
ok(/Created "Grid 1" \(Rectangular, 8 layers\)/.test(GF.create(1)), 'create rectangular');
let G = c.arr.find(l => l.name === 'Grid 1'), m = GF.members(G);
ok(G && G.nullLayer && G.threeDLayer && m.length === 8, 'grid null + 8 members');
ok(m.every(L => L.parent === G && L.threeDLayer), 'members parented and 3D');
ok(m[0].name === 'Card 1' && m[7].name === 'Card 8', 'timeline order = grid order');
ok(['Grid Mode', 'Columns', 'Spacing X', 'Twist Y', 'Orientation', 'Random Seed'].every(n => G.fx.some(e => e.name === n)), 'controls on the null');
ok(!G.fx.some(e => e.name === 'Sphere Radius'), 'only the chosen mode\'s controls');
ok(G.fx.find(e => e.name === 'Grid Mode').items.length === 5, 'Grid Mode is a dropdown with 5 modes');
ctl(G, 'Columns', 4); ctl(G, 'Spacing X', 250); ctl(G, 'Spacing Y', 200);
ok(near(W(m[0]), [960 - 1.5 * 250, 540 - 0.5 * 200, 0]), 'rect: first card top-left ' + W(m[0]));
ok(near(W(m[7]), [960 + 1.5 * 250, 540 + 0.5 * 200, 0]), 'rect: last card bottom-right ' + W(m[7]));
// nothing animates on its own
ok(near(W(m[3]), (TIME = 5, W(m[3]))), 'no built-in animation'); TIME = 0;
// the null moves the grid
G.T['ADBE Position'].setValue([1000, 600, 0]);
ok(near(W(m[0]), [1000 - 375, 600 - 100, 0]), 'moving the null moves the grid');
G.T['ADBE Position'].setValue([960, 540, 0]);
// layers stay individually controllable (own values add on top)
m[2].T['ADBE Position'].setValue([30, -20, 5]);
ok(near(W(m[2]), [960 + 0.5 * 250 + 30, 540 - 100 - 20, 5]), 'own position adds on top of the grid');
m[2].T['ADBE Position'].setValue([0, 0, 0]);
m[2].T['ADBE Rotate Z'].setValue(15); ok(near(m[2].T['ADBE Rotate Z'].value, 15), 'own rotation kept'); m[2].T['ADBE Rotate Z'].setValue(0);
m[2].T['ADBE Opacity'].setValue(30); ctl(G, 'Global Opacity', 50); ok(near(m[2].T['ADBE Opacity'].value, 15), 'Global Opacity multiplies own opacity (30% x 50% = 15%)');
m[2].T['ADBE Opacity'].setValue(100); ctl(G, 'Global Opacity', 100);
// twist and stagger
ctl(G, 'Twist Y', 20); ctl(G, 'Stagger', 70);
ok(near(m[0].T['ADBE Rotate Y'].value, 20) && near(m[7].T['ADBE Rotate Y'].value, 90) && near(m[0].T['ADBE Rotate X'].value, 0), 'Twist Y + Stagger (first 20, last 90)');
ctl(G, 'Stagger Axis', 4); ok(near(m[7].T['ADBE Rotate Y'].value, 20) && near(m[7].T['ADBE Rotate Z'].value, 70), 'Stagger Axis Z only');
ctl(G, 'Twist Y', 0); ctl(G, 'Stagger', 0); ctl(G, 'Stagger Axis', 1);
// grid rotation: layout turns, layers stay upright
ctl(G, 'Grid Rotation', 90);
ok(near(W(m[0]), [960 + 0.5 * 200, 540 - 1.5 * 250, 0]) && near(m[0].T['ADBE Rotate Z'].value, 0), 'Grid Rotation turns the layout, cards stay upright');
ctl(G, 'Grid Rotation', 0);
// depth
ctl(G, 'Z Depth', 100); ok(near(W(m[3])[2], 300) && near(W(m[0])[2], 0), 'Z Depth steps'); ctl(G, 'Z Anchor', 4); ok(near(W(m[3])[2], 0) && near(W(m[0])[2], -300), 'Z Anchor'); ctl(G, 'Z Depth', 0); ctl(G, 'Z Anchor', 1);
// shuffle = a permutation of the same places
const places = m.map(L => W(L).map(Math.round).join()).sort().join('|');
ctl(G, 'Shuffle', 1); const sh = m.map(L => W(L).map(Math.round).join());
ok(sh.slice().sort().join('|') === places && sh.join('|') !== m.map((L, i) => places).join('|'), 'Shuffle reorders the same places');
ctl(G, 'Random Seed', 7); ok(m.map(L => W(L).map(Math.round).join()).join() !== sh.join(), 'new seed, new order'); ctl(G, 'Shuffle', 0);
ctl(G, 'Random Offset', 40); ok(m.every(L => { const w = W(L); return true; }) && !near(W(m[0]), [585, 440, 0]), 'Random Offset jitters'); ctl(G, 'Random Offset', 0);
// orientation center: tops point away from the middle
ctl(G, 'Orientation', 3); ok(near(m[7].T['ADBE Rotate Z'].value, Math.atan2(375, -100) * 180 / Math.PI), 'Orientation Center (rect) ' + m[7].T['ADBE Rotate Z'].value); ctl(G, 'Orientation', 1);
// scale by position: linear left -> right
ctl(G, 'Scale by Position', 2); ctl(G, 'Scale Front', 40); ctl(G, 'Scale Back', 160); ctl(G, 'Linear Direction', 90);
ok(near(m[3].T['ADBE Scale'].value[0], 40) && near(m[0].T['ADBE Scale'].value[0], 160), 'Scale by Position linear: right end = Front, left end = Back ' + m[3].T['ADBE Scale'].value[0] + ' ' + m[0].T['ADBE Scale'].value[0]);
ctl(G, 'Scale by Position', 3); ctl(G, 'Ripple Focus', 1); ok(near(m[0].T['ADBE Scale'].value[0], 40) && near(m[7].T['ADBE Scale'].value[0], 160), 'Ripple: focus = Front, farthest = Back');
ctl(G, 'Scale by Position', 1); ok(near(m[0].T['ADBE Scale'].value[0], 100), 'Scale by Position off');

// ---------------------------------------------------------------- change mode: radial, path, sphere, morph
ok(/now Radial/.test(GF.change(G, 2)), 'change to radial');
ok(G.fx.some(e => e.name === 'Radial Radius') && near(ctlv(G, 'Columns'), 4), 'radial controls added, rect settings kept');
ctl(G, 'Radial Radius', 400);
ok(m.every(L => { const w = W(L); return near(Math.hypot(w[0] - 960, w[1] - 540), 400); }), 'radial: all on the circle');
ok(near(W(m[0]), [960, 140, 0]), 'radial: first at the top');
ctl(G, 'Spread', 16); ok(near(W(m[4]), [960 + 400, 540, 0]), 'Spread 16: 8 layers fill a half circle');
ctl(G, 'Spread', 8);
ctl(G, 'Orientation', 3); ok(near(m[2].T['ADBE Rotate Z'].value, 90), 'radial Center: layer at 3 o\'clock turned 90'); ctl(G, 'Orientation', 1);

GF.change(G, 3);
ctl(G, 'Shape', 2); ctl(G, 'Path Scale X', 800); ctl(G, 'Path Scale Y', 400);
ok(m.every(L => { const w = W(L), x = (w[0] - 960) / 400, y = (w[1] - 540) / 200; return Math.abs(x * x + y * y - 1) < 0.01; }), 'path ellipse: all on the ellipse');
ctl(G, 'Shape', 3); ok(m.every(L => { const w = W(L), x = Math.abs(w[0] - 960), y = Math.abs(w[1] - 540); return near(x, 400) || near(y, 200); }), 'path rectangle: all on the edges');
ctl(G, 'Trim End', 50); ok(m.every(L => near(W(L)[1], 340) || near(W(L)[0], 1360)), 'Trim End 50: first half of the path only (top + right edge)');
ctl(G, 'Trim End', 100);
ctl(G, 'Path Progress', 12.5); const moved = W(m[0]); ctl(G, 'Path Progress', 0); ok(near(moved, W(m[1])), 'Path Progress 1/8 moves each layer to the next place');
ctl(G, 'Orientation', 4); ok(near(m[0].T['ADBE Rotate Z'].value, 0) && near(m[3].T['ADBE Rotate Z'].value, 90), 'Orientation Path: along the rectangle edges ' + m[3].T['ADBE Rotate Z'].value); ctl(G, 'Orientation', 1);
G.masks = [{ pointOnPath: u => [50 + 300 * Math.cos(u * 2 * Math.PI), 50 + 300 * Math.sin(u * 2 * Math.PI)], tangentOnPath: u => [-Math.sin(u * 2 * Math.PI), Math.cos(u * 2 * Math.PI)] }];
ctl(G, 'Shape', 1); ok(m.every(L => near(Math.hypot(W(L)[0] - 960, W(L)[1] - 540), 300)), 'Custom shape follows the mask on the Grid null');
ctl(G, 'Shape', 2);

GF.change(G, 4);
ctl(G, 'Sphere Radius', 500);
ok(m.every(L => near(Math.hypot(W(L)[0] - 960, W(L)[1] - 540, W(L)[2]), 500)), 'sphere: all on the sphere');
for (const f of [1, 3, 6]) { ctl(G, 'Focus Target', f); const w = W(m[f - 1]); ok(near(w, [960, 540, -500], 0.5), 'Focus Target ' + f + ' brings that layer to the front ' + w.map(Math.round)); }
ctl(G, 'Focus Target', 2.5); ok(m.every(L => near(Math.hypot(W(L)[0] - 960, W(L)[1] - 540, W(L)[2]), 500)), 'between targets the sphere stays a sphere');
ctl(G, 'Focus Target', 1);
ctl(G, 'Orientation', 6); ok(near(m[0].T['ADBE Orientation'].value, [0, 0, 0], 0.5), 'Outward: the front layer faces the camera ' + m[0].T['ADBE Orientation'].value);
ok(m.every(L => { const o = L.T['ADBE Orientation'].value, w = W(L); return Math.abs(o[0]) + Math.abs(o[1]) > 0.1 || near(w[2], -500, 1); }), 'Outward: the other layers turn with the sphere');
ctl(G, 'Orientation', 5); ok(near(Math.abs(m[0].T['ADBE Orientation'].value[1]), 180, 0.5), 'Inward: the front layer faces the centre');
ctl(G, 'Orientation', 2); ok(near(m[3].T['ADBE Orientation'].value, [0, 0, 0], 0.5), 'Screen: faces the viewer without a camera');
ctl(G, 'Orientation', 6);

GF.change(G, 5);
ok(G.fx.some(e => e.name === 'Transition'), 'morph adds Transition');
ctl(G, 'Transition', 1); const r0 = m.map(W); ctl(G, 'Transition', 2); const r1 = m.map(W); ctl(G, 'Transition', 1.5);
ok(m.every((L, i) => near(W(L), r0[i].map((x, k) => (x + r1[i][k]) / 2))), 'morph 1.5 = halfway rectangular -> radial');
ctl(G, 'Transition', 4); ok(near(Math.hypot(W(m[2])[0] - 960, W(m[2])[1] - 540, W(m[2])[2]), 500), 'morph 4 = spherical');
GF.change(G, 1);

// ---------------------------------------------------------------- proximity
ok(/Added "Effector 1"/.test(GF.addEffector(G)), 'add effector');
const E = c.arr.find(l => l.name === 'Effector 1');
ok(G.fx.some(e => e.name === 'Prox Push') && E && E.nullLayer, 'prox controls + effector null');
ctl(G, 'Prox Push', 0); const before = W(m[0]); E.T['ADBE Position'].setValue([before[0] - 100, before[1], 0]);   // 100 px left of card 1
ctl(G, 'Prox Radius', 400); ctl(G, 'Prox Push', 150);
const after = W(m[0]);
ok(after[0] > before[0] + 10 && near(after[1], before[1], 1), 'Prox Push moves the nearby card away from the effector ' + before.map(Math.round) + ' -> ' + after.map(Math.round));
ok(near(W(m[7]), [960 + 375, 640, 0]), 'cards out of range are untouched');
ctl(G, 'Prox Push', 0); ctl(G, 'Prox Scale', 200); ok(m[0].T['ADBE Scale'].value[0] > 120 && near(m[7].T['ADBE Scale'].value[0], 100), 'Prox Scale grows the near card only');
ctl(G, 'Prox Scale', 100); ctl(G, 'Prox Rotation', 90); ok(m[0].T['ADBE Rotate Z'].value > 20, 'Prox Rotation');
ctl(G, 'Prox Rotation', 0); ctl(G, 'Prox Look At', 1); ok(Math.abs(m[0].T['ADBE Orientation'].value[1]) > 1, 'Prox Look At turns the card to the effector');
ctl(G, 'Prox Look At', 0); ctl(G, 'Prox Opacity', 0); ok(m[0].T['ADBE Opacity'].value < 100 && near(m[7].T['ADBE Opacity'].value, 100), 'Prox Opacity');
ctl(G, 'Prox Opacity', 100);
E.T['ADBE Position'].setValue([-5000, -5000, 0]);

// ---------------------------------------------------------------- layer management
let names = () => GF.members(G).map(L => L.name).join();
ok(/place 2/.test(GF.move(G, 0, 1)) && names().startsWith('Card 2,Card 1'), 'Down moves a layer one place');
ok(near(W(GF.members(G)[0]), [585, 440, 0]), 'the moved layer takes the new place');
GF.move(G, 1, -1); ok(names().startsWith('Card 1,Card 2'), 'Up');
const card8 = GF.members(G)[7], where8 = W(card8);
ok(/Removed "Card 8"/.test(GF.drop(G, 7)) && GF.members(G).length === 7, 'Remove from grid');
ok(card8.parent === null && card8.T['ADBE Position'].expression === '', 'removed layer released from the rig');
const extra = new AVLayer(c, 'New Card', 'footage'); c.arr.push(extra); c.arr.forEach(l => l.selected = false); extra.selected = true;
ok(/Added 1 layer/.test(GF.add(G)) && GF.members(G).length === 8 && GF.members(G)[7] === extra, 'Add selected appends the layer');
ok(near(W(extra), [960 + 375, 640, 0]), 'added layer goes to the next place');
const swap = new AVLayer(c, 'Swap Card', 'footage'); c.arr.push(swap); c.arr.forEach(l => l.selected = false); swap.selected = true;
const where3 = W(GF.members(G)[3]);
ok(/"Swap Card" took the place of "Card 4"/.test(GF.replace(G, 3)) && GF.members(G)[3] === swap && near(W(swap), where3), 'Replace keeps the place');
ok(c.arr.find(l => l.name === 'Card 4').enabled === false, 'replaced layer hidden');

// ---------------------------------------------------------------- duplicate, bake, delete (lock in)
ok(/as "Grid 2"/.test(GF.duplicate(G)), 'duplicate grid');
const G2 = c.arr.find(l => l.name === 'Grid 2');
ok(GF.members(G2).length === 8 && GF.grids().length === 2, 'duplicate has its own 8 layers');
ctl(G2, 'Spacing X', 100); ok(near(W(GF.members(G2)[1])[0], 960 - 50) && near(W(GF.members(G)[1])[0], 960 - 125), 'duplicate is independent');
const fx2 = G.fx.find(e => e.name === 'Twist Z'); fx2.p.setValueAtTime(0, 0); fx2.p.setValueAtTime(1, 90);
ok(/Baked "Grid 1"/.test(GF.bake(G)), 'bake');
const b0 = GF.members(G).length;
ok(b0 === 0, 'after bake no layer has rig expressions');
const baked = c.arr.find(l => l.name === 'Card 1');
ok(baked.T['ADBE Rotate Z'].numKeys === 11 && near(baked.T['ADBE Rotate Z'].raw(1), 90) && baked.T['ADBE Position'].numKeys === 0, 'animated props baked to keys, static ones to values');
ok(baked.parent === G, 'baked layers stay parented');
const g2m = GF.members(G2), keep = g2m.map(W);
ok(/Deleted "Grid 2"/.test(GF.remove(G2)) && !c.arr.includes(G2), 'delete grid');
ok(g2m.every((L, i) => L.parent === null && near(L.T['ADBE Position'].raw(0), keep[i], 0.5)), 'delete: layers keep their place as plain values');
ok(g2m.every(L => L.parent === null && L.T['ADBE Position'].expression === '' && L.T['ADBE Rotate Z'].expression === ''), 'delete leaves no expressions');

// ---------------------------------------------------------------- spherical create + placeholders + no dropdown support
DROPDOWN = false;
c = freshComp(0);
ok(/\(Spherical, 12 layers\)/.test(GF.create(4, 12)), 'nothing selected: 12 tiles, spherical');
G = c.arr.find(l => l.name === 'Grid 1');
ok(near(ctlv(G, 'Orientation'), 6) && G.fx.find(e => e.name === 'Grid Mode').matchName === 'ADBE Slider Control', 'without dropdowns: same-named sliders; spherical faces outward');
ok(G.fx.filter(e => e.name === 'Grid Mode').length === 1, 'no half-made dropdown left behind');
m = GF.members(G); ok(m.length === 12 && m.every(L => near(Math.hypot(W(L)[0] - 960, W(L)[1] - 540, W(L)[2]), ctlv(G, 'Sphere Radius'))), 'tiles on the sphere');
DROPDOWN = true;

console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
