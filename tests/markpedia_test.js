// Runs animations/Markpedia_Parts2-6.jsx against a stricter After Effects mock:
//  - effects, shape items and masks only accept real matchNames, and only expose their real parameters
//    (asking an effect for a parameter it does not have returns null, like AE);
//  - adding a property invalidates every property handle of that layer fetched before ("Object is invalid");
//  - NaN/undefined values, wrong ease array lengths and bad parents throw;
//  - every expression must parse, and every thisComp.layer("name") it uses must exist in its comp;
//  - scene comps must line up with the voiceover cut times and the master must be 86.2 s.
const vm = require('vm'), fs = require('fs'), path = require('path');
const acorn = require(fs.existsSync('/tmp/acornt/node_modules/acorn') ? '/tmp/acornt/node_modules/acorn' : 'acorn');
const ROOT = path.join(__dirname, '..');
const WIX = !!process.env.WIX, ONEP = !!process.env.ONEP, FILM = process.env.FILM || '';
const FILE = path.join(ROOT, 'animations', FILM ? FILM : ONEP ? 'Markpedia_OnePlatform.jsx' : WIX ? 'Markpedia_Wix_TestSection.jsx' : 'Markpedia_Parts2-6.jsx');

const EFFECTS = {
  'ADBE Gaussian Blur 2': ['Blurriness', 'Blur Dimensions', 'Repeat Edge Pixels'],
  'ADBE Motion Blur': ['Direction', 'Blur Length'],
  'ADBE Ramp': ['Start of Ramp', 'Start Color', 'End of Ramp', 'End Color', 'Ramp Shape', 'Ramp Scatter', 'Blend With Original'],
  'ADBE Linear Wipe': ['Transition Completion', 'Wipe Angle', 'Feather'],
  'ADBE Fill': ['Fill Mask', 'Color', 'Horizontal Feather', 'Vertical Feather', 'Opacity', 'Invert', 'All Masks'],
  'ADBE Mosaic': ['Horizontal Blocks', 'Vertical Blocks', 'Sharp Colors'],
  'ADBE Fractal Noise': ['Fractal Type', 'Noise Type', 'Invert', 'Contrast', 'Brightness', 'Overflow', 'Transform', 'Rotation', 'Uniform Scaling', 'Scale', 'Scale Width', 'Scale Height', 'Offset Turbulence', 'Perspective Offset', 'Complexity', 'Sub Settings', 'Sub Influence (%)', 'Sub Scaling', 'Sub Rotation', 'Sub Offset', 'Center Subscale', 'Evolution', 'Evolution Options', 'Cycle Evolution', 'Cycle (in Revolutions)', 'Random Seed', 'Opacity', 'Blending Mode'],
  'ADBE Tritone': ['Highlights', 'Midtones', 'Shadows', 'Blend With Original'],
  'ADBE Roughen Edges': ['Edge Type', 'Edge Color', 'Border', 'Edge Sharpness', 'Fractal Influence', 'Scale', 'Stretch Width or Height', 'Offset (Turbulence)', 'Complexity', 'Evolution'],
  'ADBE Slider Control': ['Slider'],
  'CC Ball Action': ['Scatter', 'Rotation Axis', 'Rotation', 'Twist Angle', 'Grid Spacing', 'Ball Size', 'Instability State']
};
const STRUCT = {
  'ADBE Vector Group': ['ADBE Vectors Group', 'ADBE Vector Transform Group'],
  'ADBE Vector Shape - Rect': ['ADBE Vector Rect Size', 'ADBE Vector Rect Position', 'ADBE Vector Rect Roundness'],
  'ADBE Vector Shape - Ellipse': ['ADBE Vector Ellipse Size', 'ADBE Vector Ellipse Position'],
  'ADBE Vector Shape - Group': ['ADBE Vector Shape'],
  'ADBE Vector Graphic - Fill': ['ADBE Vector Fill Color', 'ADBE Vector Fill Opacity', 'ADBE Vector Fill Rule'],
  'ADBE Vector Graphic - Stroke': ['ADBE Vector Stroke Color', 'ADBE Vector Stroke Width', 'ADBE Vector Stroke Opacity', 'ADBE Vector Stroke Line Cap', 'ADBE Vector Stroke Line Join', 'ADBE Vector Stroke Dashes'],
  'ADBE Vector Stroke Dashes': [],
  'ADBE Vector Filter - Trim': ['ADBE Vector Trim Start', 'ADBE Vector Trim End', 'ADBE Vector Trim Offset'],
  'ADBE Vector Transform Group': ['ADBE Vector Anchor', 'ADBE Vector Position', 'ADBE Vector Scale', 'ADBE Vector Rotation', 'ADBE Vector Group Opacity'],
  'ADBE Mask Atom': ['ADBE Mask Shape', 'ADBE Mask Feather', 'ADBE Mask Opacity', 'ADBE Mask Offset']
};
const ADDABLE = {
  'ADBE Root Vectors Group': ['ADBE Vector Group'],
  'ADBE Vectors Group': ['ADBE Vector Shape - Rect', 'ADBE Vector Shape - Ellipse', 'ADBE Vector Shape - Group', 'ADBE Vector Graphic - Fill', 'ADBE Vector Graphic - Stroke', 'ADBE Vector Filter - Trim', 'ADBE Vector Group'],
  'ADBE Effect Parade': Object.keys(EFFECTS),
  'ADBE Mask Parade': ['ADBE Mask Atom'],
  'ADBE Vector Stroke Dashes': ['ADBE Vector Stroke Dash 1', 'ADBE Vector Stroke Gap 1', 'ADBE Vector Stroke Offset']
};
const STRICT = new Set([...Object.keys(STRUCT), ...Object.keys(ADDABLE), 'effect']);
const DEFAULTS = { 'ADBE Position': [960, 540], 'ADBE Scale': [100, 100], 'ADBE Anchor Point': [0, 0], 'ADBE Opacity': 100, 'ADBE Rotate Z': 0,
  'ADBE Vector Rect Size': [100, 100], 'ADBE Vector Rect Position': [0, 0], 'ADBE Vector Ellipse Size': [100, 100], 'ADBE Vector Ellipse Position': [0, 0],
  'ADBE Vector Fill Color': [1, 0, 0, 1], 'ADBE Vector Stroke Color': [1, 1, 1, 1], 'ADBE Vector Trim End': 100, 'ADBE Vector Fill Opacity': 100 };
const SPATIAL = new Set(['ADBE Position', 'ADBE Anchor Point', 'ADBE Vector Rect Position', 'ADBE Vector Ellipse Position']);
const NOVALUE = new Set(['ADBE Mask Shape', 'ADBE Vector Shape', 'ADBE Text Document', 'ADBE Marker']);
const EPOCH = { n: 0 };
const issues = [], exprs = [], lenient = new Set();
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

function checkVal(v, where) {
  const bad = x => x === undefined || x === null || (typeof x === 'number' && !isFinite(x));
  if (bad(v) || (Array.isArray(v) && v.some(bad))) throw new Error('bad value ' + JSON.stringify(v) + ' for ' + where);
}
class Prop {
  constructor(name, mn, layer, parent, kind) { this.name = name; this.matchName = mn; this.layer = layer; this.parentProperty = parent; this.kids = []; this.keys = []; this.kind = kind || mn; this._v = DEFAULTS[mn] !== undefined ? JSON.parse(JSON.stringify(DEFAULTS[mn])) : 0; this.expression = ''; this.isSpatial = SPATIAL.has(mn); }
}
// handles: invalid once the layer has had a property added after the handle was fetched
function H(p, stamp) {
  const L = p.layer;
  const st = { s: ++EPOCH.n };
  const chk = () => { for (let a = p.parentProperty; a; a = a.parentProperty) if ((a.addEpoch || 0) > st.s) throw new Error('Object is invalid (' + p.matchName + ' on layer "' + L.name + '", fetched before a property was added to ' + a.matchName + ')'); };
  const api = {
    get name() { chk(); return p.name; }, set name(v) { chk(); p.name = v; },
    get matchName() { chk(); return p.matchName; },
    get numProperties() { chk(); return p.kids.length; },
    get numKeys() { chk(); return p.keys.length; },
    get isSpatial() { chk(); return p.isSpatial; },
    get value() { chk(); if (p.matchName === 'ADBE Text Document') return p._v.clone(); return JSON.parse(JSON.stringify(p._v)); },
    get expression() { return p.expression; },
    set expression(v) { chk(); p.expression = v; exprs.push({ layer: L, prop: p.matchName, src: v }); },
    property(k) {
      chk();
      let f = typeof k === 'number' ? p.kids[k - 1] : p.kids.find(x => x.name === k || x.matchName === k);
      if (!f) {
        if (typeof k === 'number' || STRICT.has(p.kind)) return null;
        if (p.kind === 'root' && k === 'ADBE Time Remapping' && !L._remap) return null;
        if (p.kind === 'root' && !['ADBE Transform Group', 'ADBE Effect Parade', 'ADBE Mask Parade', 'ADBE Marker', 'ADBE Text Properties', 'ADBE Root Vectors Group', 'ADBE Camera Options Group', 'ADBE Time Remapping'].includes(k)) return null;
        if (p.kind === 'root' && k === 'ADBE Camera Options Group' && L.kind !== 'camera') return null;
        if (p.kind === 'root' && k === 'ADBE Root Vectors Group' && L.kind !== 'shape') return null;
        if (p.kind === 'root' && k === 'ADBE Text Properties' && L.kind !== 'text') return null;
        if (!/^ADBE /.test(k)) lenient.add(p.matchName + ' > ' + k);
        f = new Prop(k, k, L, p); p.kids.push(f);
      }
      return H(f);
    },
    addProperty(mn) {
      chk();
      const allowed = ADDABLE[p.kind];
      if (allowed && !allowed.includes(mn)) throw new Error('cannot add ' + mn + ' to ' + p.matchName);
      const q = new Prop(mn, mn, L, p, EFFECTS[mn] ? 'effect' : mn);
      if (EFFECTS[mn]) EFFECTS[mn].forEach((d, i) => { const c = new Prop(d, mn + '-' + String(i + 1).padStart(4, '0'), L, q); if (d === 'Transform' || d === 'Sub Settings' || d === 'Evolution Options') c.kind = 'effect'; q.kids.push(c); });
      if (STRUCT[mn]) STRUCT[mn].forEach(c => q.kids.push(new Prop(c, c, L, q, c)));
      if (mn === 'ADBE Vector Group') { /* kids above */ }
      p.kids.push(q);
      p.addEpoch = ++EPOCH.n;
      return H(q);
    },
    setValue(v) { chk(); if (p.keys.length) throw new Error('setValue on a keyed property ' + p.matchName); if (!NOVALUE.has(p.matchName)) checkVal(v, p.matchName); p._v = (v && v.clone) ? v.clone() : v; },
    setValueAtTime(t, v) {
      chk(); if (!NOVALUE.has(p.matchName)) checkVal(v, p.matchName); checkVal(t, 'time');
      const ex = p.keys.find(k => Math.abs(k.t - t) < 1e-6); const vv = (v && v.clone) ? v.clone() : v;
      if (ex) ex.v = vv; else { p.keys.push({ t, v: vv }); p.keys.sort((a, b) => a.t - b.t); }
    },
    nearestKeyIndex(t) { chk(); let b = 0, d = 1e9; p.keys.forEach((k, i) => { if (Math.abs(k.t - t) < d) { d = Math.abs(k.t - t); b = i; } }); return b + 1; },
    keyTime(i) { chk(); return p.keys[i - 1].t; }, keyValue(i) { chk(); return JSON.parse(JSON.stringify(p.keys[i - 1].v)); },
    setValueAtKey(i, v) { chk(); checkVal(v, p.matchName); p.keys[i - 1].v = v; },
    setTemporalEaseAtKey(i, a, b) {
      chk(); if (!p.keys[i - 1]) throw new Error('no key ' + i);
      const v = p.keys[i - 1].v, need = (p.isSpatial || !Array.isArray(v) || /Color/.test(p.matchName)) ? 1 : (p.matchName === 'ADBE Scale' ? 3 : v.length);
      if (a.length !== need || b.length !== need) throw new Error('ease array length ' + a.length + ' for ' + p.matchName + ' (needs ' + need + ')');
      a.concat(b).forEach(e => { if (!(e.influence >= 0.1 && e.influence <= 100)) throw new Error('influence ' + e.influence); });
      (p.eases = p.eases || {})[i] = [a, b];
    },
    setInterpolationTypeAtKey(i, a, b) { chk(); if (!p.keys[i - 1]) throw new Error('no key ' + i); (p.interp = p.interp || {})[i] = [a, b || a]; },
    setSpatialTangentsAtKey(i, a, b) { chk(); if (!p.isSpatial) throw new Error('not spatial'); },
    valueAtTime(t) { chk(); if (!p.keys.length) return p._v; const k = p.keys; if (t <= k[0].t) return k[0].v; for (let i = 1; i < k.length; i++) if (t < k[i].t) return k[i - 1].v; return k[k.length - 1].v; },
    removeKey(i) { chk(); p.keys.splice(i - 1, 1); },
    remove() { chk(); const a = p.parentProperty.kids; a.splice(a.indexOf(p), 1); p.parentProperty.addEpoch = ++EPOCH.n; },
    get _p() { return p; }
  };
  return api;
}
class TextDocument {
  constructor(t) { this.text = t; this.font = 'ArialMT'; this.fontSize = 36; this.fillColor = [1, 1, 1]; this.applyFill = true; this.applyStroke = false; this.tracking = 0; this.justification = 1; }
  resetCharStyle() { } clone() { const d = new TextDocument(this.text); Object.assign(d, this); if (!INSTALLED.has(d.font)) d.font = 'ArialMT'; return d; }
}
const INSTALLED = new Set(['ArialMT', 'Arial-BoldMT']);
let allComps = [];
class Layer {
  constructor(comp, kind, src) {
    this.comp = comp; this.kind = kind; this.source = src || null; this.gen = 0; this._name = kind; this.root = new Prop('root', 'root', this, null, 'root');
    this.inPoint = 0; this.outPoint = comp.duration; this.startTime = 0; this._parent = null; this.motionBlur = false; this.collapseTransformation = false; this.guideLayer = false; this.threeDLayer = false;
  }
  get name() { return this._name; } set name(v) { this._name = String(v); }
  property(n) { return H(this.root, this.gen).property(n); }
  get transform() { return this.property('ADBE Transform Group'); }
  get parent() { return this._parent; }
  setParentWithJump(p) { this.parent = p; this._jump = true; }
  get timeRemapEnabled() { return !!this._remap; }
  set timeRemapEnabled(v) {   // AE adds a key at the layer's start and one at the end of its source
    if (v && !this._remap) { this._remap = true; const tr = this.property('ADBE Time Remapping'); const d = this.source && this.source.duration || 1; tr.setValueAtTime(this.startTime, 0); tr.setValueAtTime(this.startTime + d, d); }
  }
  set parent(p) { if (p && p.comp !== this.comp) throw new Error('parent from another comp'); let q = p; while (q) { if (q === this) throw new Error('parent loop'); q = q._parent; } this._parent = p; }
  get index() { return this.comp.arr.indexOf(this) + 1; }
  get containingComp() { return this.comp; }
  remove() { const a = this.comp.arr; a.splice(a.indexOf(this), 1); this.removed = true; }
  moveToBeginning() { const a = this.comp.arr; a.splice(a.indexOf(this), 1); a.unshift(this); }
  moveToEnd() { const a = this.comp.arr; a.splice(a.indexOf(this), 1); a.push(this); }
  moveAfter(l) { const a = this.comp.arr; a.splice(a.indexOf(this), 1); a.splice(a.indexOf(l) + 1, 0, this); }
  moveBefore(l) { const a = this.comp.arr; a.splice(a.indexOf(this), 1); a.splice(a.indexOf(l), 0, this); }
  sourceRectAtTime(t) {
    if (this.kind !== 'text') return { left: 0, top: 0, width: this.comp.width, height: this.comp.height };
    const p = this.root.kids.find(k => k.matchName === 'ADBE Text Properties').kids.find(k => k.matchName === 'ADBE Text Document');
    let d = p._v; if (p.keys.length) { d = p.keys[0].v; p.keys.forEach(k => { if (k.t <= t + 1e-9) d = k.v; }); }
    const w = String(d.text).length * d.fontSize * 0.5, left = d.justification === 2 ? -w / 2 : (d.justification === 3 ? -w : 0);
    return { left: d.justification === 1 && false ? 0 : left, top: -d.fontSize * 0.72, width: w, height: d.fontSize * 0.92 };
  }
}
class Item { constructor(n) { this.name = n; this.parentFolder = null; } }
class FolderItem extends Item { constructor(n) { super(n); this.typeName = 'Folder'; } }
class FootageItem extends Item { constructor(n) { super(n); this.width = 3840; this.height = 2160; this.duration = 0; this.typeName = 'Footage'; } }
class CompItem extends Item {
  constructor(n, w, h, pa, d, fps) {
    super(n); checkVal([w, h, pa, d, fps], 'addComp ' + n); if (d <= 0 || d > 10800) throw new Error('bad comp duration ' + d);
    this.width = w; this.height = h; this.duration = d; this.frameRate = fps; this.arr = []; this.motionBlur = false; this.bgColor = [0, 0, 0]; this.typeName = 'Composition';
    this.markers = []; const c = this; allComps.push(this);
    this.markerProperty = { setValueAtTime: (t, m) => c.markers.push([t, m.comment]) };
    const top = L => { c.arr.unshift(L); return L; };
    this.layers = {
      add: (it) => { if (!it) throw new Error('layers.add(undefined)'); if (it === c) throw new Error('comp inside itself'); const L = new Layer(c, it instanceof CompItem ? 'precomp' : 'footage', it); L.name = it.name; if (it instanceof CompItem) L.outPoint = Math.min(c.duration, it.duration); return top(L); },
      addSolid: (col, n, w, h, pa, d) => { checkVal([].concat(col, [w, h, pa, d]), 'addSolid'); if (col.length !== 3 || col.some(x => x < 0 || x > 1)) throw new Error('solid colour ' + col); const L = new Layer(c, 'solid'); L.name = n; return top(L); },
      addNull: (d) => { const L = new Layer(c, 'null'); L.name = 'Null'; return top(L); },
      addShape: () => top(new Layer(c, 'shape')),
      addCamera: (n, pt) => { checkVal(pt, 'addCamera'); const L = new Layer(c, 'camera'); L.name = n; return top(L); },
      addText: (s) => { if (typeof s !== 'string') throw new Error('addText needs a string'); const L = new Layer(c, 'text'); L.name = s; const tp = new Prop('ADBE Text Properties', 'ADBE Text Properties', L, L.root); L.root.kids.push(tp); const td = new Prop('ADBE Text Document', 'ADBE Text Document', L, tp); td._v = new TextDocument(s); tp.kids.push(td); return top(L); }
    };
  }
  get numLayers() { return this.arr.length; }
  layer(i) { if (typeof i === 'string') return this.arr.find(l => l.name === i) || null; return this.arr[i - 1]; }
  openInViewer() { }
}
class Shape { constructor() { this.vertices = []; this.inTangents = []; this.outTangents = []; this.closed = true; } }
function MockFile(p) { if (!(this instanceof MockFile)) return new MockFile(p); this.fsName = String(p); this.name = path.basename(this.fsName); this.exists = fs.existsSync(this.fsName); Object.defineProperty(this, 'parent', { get: () => new MockFolder(path.dirname(this.fsName)) }); }
function MockFolder(p) {
  if (!(this instanceof MockFolder)) return new MockFolder(p); this.fsName = String(p); this.name = path.basename(this.fsName); this.exists = fs.existsSync(this.fsName);
  this.getFiles = (mask) => { const re = new RegExp('^' + String(mask || '*').replace(/\./g, '\\.').replace(/\*/g, '.*') + '$', 'i'); return fs.readdirSync(this.fsName).filter(f => re.test(f)).sort().map(f => new MockFile(path.join(this.fsName, f))); };
  Object.defineProperty(this, 'parent', { get: () => new MockFolder(path.dirname(this.fsName)) });
}
MockFolder.selectDialog = () => { issues.push('asked for the screens folder'); return null; };
MockFile.openDialog = () => null;
const items = [];
const alerts = [];
const project = {
  items: {
    addFolder: n => { const f = new FolderItem(n); items.push(f); return f; },
    addComp: (n, w, h, pa, d, fps) => { const c = new CompItem(n, w, h, pa, d, fps); items.push(c); return c; }
  },
  importFile: o => { if (!o.file.exists) throw new Error('missing ' + o.file.fsName); const f = new FootageItem(o.file.name); items.push(f); return f; },
  activeItem: null
};
const ctx = {
  app: { project, newProject() { }, beginUndoGroup() { }, endUndoGroup() { }, settings: { haveSetting: () => false }, version: '17.0' },
  File: MockFile, Folder: MockFolder, ImportOptions: function (f) { this.file = f; }, Shape, MarkerValue: function (c) { this.comment = c; },
  KeyframeEase: function (s, i) { this.speed = s; this.influence = i; },
  KeyframeInterpolationType: { LINEAR: 6612, BEZIER: 6613, HOLD: 6614 },
  AutoOrientType: { NO_AUTO_ORIENT: 'AO_NONE', ALONG_PATH: 'AO_PATH', CAMERA_OR_POINT_OF_INTEREST: 'AO_POI' }, MaskMode: { ADD: 'MM_ADD', INTERSECT: 'MM_INTERSECT', SUBTRACT: 'MM_SUB' },
  BlendingMode: new Proxy({}, { get: (o, k) => typeof k === 'string' ? 'BM_' + k : undefined }),
  ParagraphJustification: { LEFT_JUSTIFY: 0, CENTER_JUSTIFY: 2, RIGHT_JUSTIFY: 3 },
  PropertyValueType: { TwoD_SPATIAL: 1, ThreeD_SPATIAL: 2 },
  CompItem, TextLayer: Layer, CameraLayer: Layer, AVLayer: Layer, ShapeLayer: Layer,
  alert: m => alerts.push(String(m)), confirm: () => false, prompt: () => null,
  Date, Math, Array, String, Number, Object, RegExp, Error, parseFloat, parseInt, isNaN, isFinite
};
ctx.$ = { fileName: FILE, global: ctx, writeln() { } };
ctx.thisObj = {};
vm.createContext(ctx);
const t0 = Date.now();
vm.runInContext(fs.readFileSync(FILE, 'utf8'), ctx, { filename: FILE });
const ms = Date.now() - t0;

// ------------------------------------------------------------------ checks
const msg = alerts.join('\n');
console.log(msg.split('\n').slice(0, 40).join('\n'));
if (FILM) {
  ok(!/went wrong/.test(msg), 'no error alert');
  const notes = (msg.split('Notes:\n')[1] || '').split('\n').filter(Boolean);
  ok(notes.every(n => /fonts is installed/.test(n)), 'only font notes: ' + notes.filter(n => !/fonts is installed/.test(n)).join(' | '));
  const src = fs.readFileSync(FILE, 'utf8'), D = JSON.parse(src.match(/var FILM = (\{.*?\});\n/)[1]);
  const main = allComps.find(c => c.name === D.title);
  const ARR = main.arr.filter(l => !/ \(text place\)$/.test(l.name));   // TextFlow lines get a place null each
  ok(main && Math.abs(main.duration - D.dur) < 1e-9 && main.frameRate === 60, 'film comp ' + D.dur + ' s at 60 fps');
  ok(main && !main.displayStartTime, 'comp starts at 0 (no start timecode, so scripted key times cannot shift)');
  { const nk = main.arr.find(l => l.name === 'CAM target').root.kids.find(k => k.matchName === 'ADBE Transform Group').kids.find(k => k.matchName === 'ADBE Position').keys.length, nd = D.layers.find(l => l.name === 'CAM target').props.pos.k.length;
    ok(nk === nd && nk < 30, 'camera: ' + nk + ' eased framing keys (data ' + nd + '), not baked samples'); }
  ok(ARR.length === D.layers.length, 'one AE layer per film layer: ' + ARR.length + ' / ' + D.layers.length);
  const onep = allComps.find(c => /One platform/.test(c.name)); ok(onep && onep.frameRate === 30, 'one-platform comp built');
  const cam = main.arr.find(l => l.kind === 'camera'); ok(cam && cam.autoOrient === 'AO_NONE', 'one-node camera (no auto-orient)');
  ok(cam && cam._parent && cam._parent.name === 'CAM pitch', 'camera rides the rig (target > yaw > pitch)');
  ok(exprs.length === 0, 'no expressions anywhere (film, one platform, hero row): ' + exprs.length);
  const comp3 = main.arr.filter(l => l._parent && !l._jump); ok(comp3.length === 0, 'every child parented without AE compensation');
  const pre = main.arr.find(l => l.kind === 'precomp'); ok(pre && pre.source === onep, 'one-platform comp sits in the film');
  if (pre) {
    const tr = pre.root.kids.find(k => k.matchName === 'ADBE Time Remapping'), pd = D.layers.find(l => l.type === 'precomp');
    ok(tr && tr.keys.length === pd.props.tr.k.length, 'time remap keys are exactly ours: ' + (tr && tr.keys.map(k => k.t.toFixed(3) + '>' + (+k.v).toFixed(3)).join(' ')));
    if (Math.abs(pd.out - D.dur) < 1e-6) ok(Math.abs(pre.outPoint - main.duration) < 1e-6, 'one platform runs to the end of the comp');
    else ok(Math.abs(pre.outPoint - pd.out) < 1e-6, 'one platform ends where the data says (' + pd.out + ' s)');
  }
  const L3 = ARR.filter(l => l.threeDLayer).length, L3d = D.layers.filter(l => l.three && l.type !== 'camera').length; ok(L3 === L3d, '3D layers: ' + L3 + ' / ' + L3d);
  // keyed values match the data, layer by layer (spot check: first and last key of every keyed transform)
  let mis = [];
  D.layers.forEach((dl, i) => {
    const L = ARR[ARR.length - 1 - i]; if (!L || L.name !== dl.name) { mis.push('order ' + dl.name); return; }
    if (dl.type === 'tf') return;           // TextFlow keys its own transform
    const tg = L.root.kids.find(k => k.matchName === 'ADBE Transform Group');
    [['pos', 'ADBE Position'], ['scale', 'ADBE Scale'], ['op', 'ADBE Opacity'], ['rx', 'ADBE Rotate X'], ['ry', 'ADBE Rotate Y']].forEach(([p, mn]) => {
      const P = dl.props[p]; if (!P || !P.k) return; const q = tg && tg.kids.find(k => k.matchName === mn);
      if (!q || q.keys.length !== P.k.length) { mis.push(dl.name + ' ' + p + ' keys ' + (q ? q.keys.length : 'none') + ' / ' + P.k.length); return; }
      const v0 = [].concat(q.keys[0].v), w0 = [].concat(P.k[0][1]); if (Math.abs(v0[0] - w0[0]) > 1e-6) mis.push(dl.name + ' ' + p + ' first value');
    });
    if (dl.props.blur) { const ef = L.root.kids.find(k => k.matchName === 'ADBE Effect Parade'); const g = ef && ef.kids.find(k => k.matchName === 'ADBE Gaussian Blur 2'); if (!g) mis.push(dl.name + ' has no Gaussian Blur'); else if (g.kids[2]._v !== (dl.type === 'adjust' ? 1 : 0)) mis.push(dl.name + ' edge pixels setting wrong'); }
  });
  { const np = D.layers.filter(l => l.type !== 'adjust' && !l.props.pos).map(l => l.name);
    ok(np.length === 0, 'every layer writes its position (AE would otherwise put it at the comp centre): ' + np.join(', '));
    const bad = [];
    D.layers.forEach((dl, i) => { const L = ARR[ARR.length - 1 - i], P = dl.props.pos; if (!L || !P || P.k || dl.type === 'adjust' || dl.type === 'tf') return;
      const q = L.root.kids.find(k => k.matchName === 'ADBE Transform Group').kids.find(k => k.matchName === 'ADBE Position');
      const v = [].concat(q._v), w = [].concat(P.v); if (Math.abs(v[0] - w[0]) > 1e-6 || Math.abs(v[1] - w[1]) > 1e-6) bad.push(dl.name + ' ' + v + ' vs ' + w); });
    ok(bad.length === 0, 'static positions in AE match the data: ' + bad.slice(0, 5).join(' | ')); }
  { const tfs = D.layers.filter(l => l.type === 'tf'), bad = [];
    tfs.forEach(dl => { const L = main.arr.find(l => l.name === dl.name && l.kind === 'text'), pl = main.arr.find(l => l.name === dl.name + ' (text place)');
      if (!L) { bad.push(dl.name + ': no text layer in the film comp'); return; }
      if (!L.threeDLayer) bad.push(dl.name + ': not 3D');
      if (!pl || L._parent !== pl) bad.push(dl.name + ': not on its place null');
      else if (dl.parent && pl._parent !== main.arr.find(l => l.kind !== 'text' && l.name === D.layers.find(q => q.id === dl.parent).name)) bad.push(dl.name + ': place null not on its scene parent'); });
    if (tfs.length) ok(bad.length === 0, 'every TextFlow line is a 3D text layer in the film comp, on its scene parent: ' + bad.slice(0, 5).join(' | ')); }
  ok(mis.length === 0, 'AE layers carry the film data\n  ' + mis.slice(0, 15).join('\n  '));
  const blurs = main.arr.filter(l => (l.root.kids.find(k => k.matchName === 'ADBE Effect Parade') || { kids: [] }).kids.some(k => k.matchName !== 'ADBE Gaussian Blur 2'));
  ok(blurs.length === 0, 'Gaussian Blur is the only effect in the film');
  if (D.layers.some(l => l.type === 'video')) { const vid = main.arr.find(l => l.kind === 'footage' && /Handshake/.test(l.name)); ok(vid && vid.audioEnabled === false, 'clip audio off'); }
} else if (ONEP) {
  ok(!/went wrong/.test(msg), 'no error alert');
  const notes = (msg.split('Notes:\n')[1] || '').split('\n').filter(Boolean);
  ok(notes.every(n => /fonts is installed/.test(n)), 'only font notes: ' + notes.filter(n => !/fonts is installed/.test(n)).join(' | '));
  const main = allComps.find(c => /One platform/.test(c.name));
  ok(main && Math.abs(main.duration - 6.3) < 1e-9 && main.frameRate === 30, 'main comp is 6.3 s at 30 fps');
  ok(items.filter(i => i.typeName === 'Footage').length === 24, '24 footage items (base, 14 cards, 5 badge arts, 4 background lights): ' + items.filter(i => i.typeName === 'Footage').length);
  ['CAM', 'CTRL', 'DASH plane', 'Camera (perspective 2600)', 'Dashboard base (empty wells)', 'kpi2', 'alert1', 'bar 7', 'Hero row (morph)', 'Hero row: content (fades in)',
   'b1 wechatpay (morph)', 'b5 parcel (morph)', 'Sidebar glow: payment', 'Cursor (anchor at the tip)', 'Orbit guide', 'Halo ring', 'Payout line'].forEach(n => ok(main.arr.some(l => l.name === n), 'layer ' + n));
  const L3 = main.arr.filter(l => l.threeDLayer).length; ok(L3 >= 40, '3D layers: ' + L3);
  const comp3 = main.arr.filter(l => l._parent && !l._jump); ok(comp3.length === 0, 'every child parented without AE compensation (setParentWithJump): ' + comp3.slice(0, 3).map(l => l.name).join(', '));
  const kp = main.arr.find(l => l.name === 'kpi2'); ok(kp && kp._parent && kp._parent.name === 'DASH plane', 'cards ride the DASH plane');
} else if (WIX) {
  ok(!/went wrong/.test(msg), 'no error alert');
  const notes = (msg.split('Notes:\n')[1] || '').split('\n').filter(Boolean);
  ok(notes.every(n => /fonts is installed/.test(n)), 'only font notes: ' + notes.filter(n => !/fonts is installed/.test(n)).join(' | '));
  const main = allComps.find(c => /Wix test section/.test(c.name));
  ok(main && Math.abs(main.duration - 110 / 29.97) < 1e-6, 'main comp is 110 frames at 29.97');
  ok(items.filter(i => i.typeName === 'Footage').length === 2, '2 screens imported');
  ['CAM slide', 'Cursor (measured path)', 'Site: s3_buyer_search', 'Prompt card', '+ Suppliers button', 'Suppliers panel'].forEach(n => ok(main.arr.some(l => l.name.indexOf(n) === 0), 'layer ' + n));
} else {
ok(/built scenes A B C D E F G H I J in/.test(msg), 'every scene built');
ok(!/failed/.test(msg), 'no scene failed');
const notes = (msg.split('Notes:\n')[1] || '').split('\n').filter(Boolean);
ok(notes.every(n => /fonts is installed/.test(n)), 'only font notes: ' + notes.filter(n => !/fonts is installed/.test(n)).join(' | '));
const master = allComps.find(c => /MASTER/.test(c.name));
ok(master && Math.abs(master.duration - 86.2) < 1e-9, 'master is 86.2 s');
const CUTS = [21.467, 31.733, 41.467, 46.067, 52.633, 57.867, 64.367, 69.5, 74.967, 82.567, 86.2];
const sl = master.arr.filter(l => l.kind === 'precomp').sort((a, b) => a.startTime - b.startTime);
ok(sl.length === 10, 'ten scenes in the master');
sl.forEach((l, i) => {
  const a = Math.round(CUTS[i] * 30) / 30, b = Math.round(CUTS[i + 1] * 30) / 30;
  ok(Math.abs(l.startTime - a) < 1e-6 && Math.abs(l.inPoint - a) < 1e-6 && Math.abs(l.outPoint - b) < 1e-6, 'scene ' + l.name + ' sits ' + a.toFixed(3) + '-' + b.toFixed(3) + ' (got ' + l.inPoint.toFixed(3) + '-' + l.outPoint.toFixed(3) + ')');
  ok(Math.abs(l.source.duration - (CUTS[i + 1] - CUTS[i])) < 0.04, 'scene ' + l.name + ' duration');
});
ok(sl.every((l, i) => i === 0 || Math.abs(l.inPoint - sl[i - 1].outPoint) < 1e-6), 'scenes butt together with no gap');
const cues = master.arr.find(l => l.name === 'VO cues');
ok(cues && cues.root.kids.find(k => k.matchName === 'ADBE Marker').keys.length >= 60, 'VO cue markers');
ok(items.filter(i => i.typeName === 'Footage').length === 15, '15 screens imported');
}
// expressions
let exBad = 0;
exprs.forEach(e => {
  try { acorn.parse(e.src, { ecmaVersion: 2018 }); } catch (x) { exBad++; console.log('expression does not parse on "' + e.layer.name + '" ' + e.prop + ': ' + x.message + '\n   ' + e.src); }
  const re = /thisComp\.layer\("([^"]+)"\)/g; let m;
  while ((m = re.exec(e.src))) if (!e.layer.comp.arr.some(l => l.name === m[1])) { exBad++; console.log('expression on "' + e.layer.name + '" in "' + e.layer.comp.name + '" names a missing layer "' + m[1] + '"'); }
});
ok(exBad === 0, exprs.length + ' expressions parse and their layers exist');
// layers
let lb = [];
allComps.forEach(c => c.arr.forEach(l => {
  if (!(l.outPoint > l.inPoint)) lb.push(c.name + ' / ' + l.name + ' in ' + l.inPoint + ' out ' + l.outPoint);
  if (l.inPoint < -1e-9 || l.outPoint > c.duration + 1e-6) lb.push(c.name + ' / ' + l.name + ' outside the comp: ' + l.inPoint.toFixed(3) + '-' + l.outPoint.toFixed(3) + ' of ' + c.duration.toFixed(3));
}));
ok(lb.length === 0, 'every layer has a valid span\n  ' + lb.slice(0, 20).join('\n  '));
// keys at negative times or wildly past their comp
let kb = [];
function walk(p, L) { p.keys.forEach(k => { if (k.t < -1e-6 || k.t > L.comp.duration + 1.5) kb.push(L.comp.name + ' / ' + L.name + ' ' + p.matchName + ' key at ' + k.t.toFixed(3)); }); p.kids.forEach(q => walk(q, L)); }
allComps.forEach(c => c.arr.forEach(l => walk(l.root, l)));
ok(kb.length === 0, 'keys inside their comps\n  ' + kb.slice(0, 20).join('\n  '));
if (lenient.size) console.log('non-ADBE names looked up outside strict groups (check by hand):', [...lenient].join(', '));
console.log(allComps.length + ' comps, ' + allComps.reduce((s, c) => s + c.arr.length, 0) + ' layers, ' + exprs.length + ' expressions, built in ' + ms + ' ms');
if (process.env.DUMP) allComps.filter(c => c.name.indexOf(process.env.DUMP) === 0).forEach(c => {
  console.log('\n== ' + c.name + ' (' + c.duration.toFixed(3) + ' s)');
  c.arr.forEach(l => {
    const keyed = []; (function w(p) { if (p.keys.length) keyed.push(p.matchName.replace('ADBE ', '') + '@' + p.keys.map(k => k.t.toFixed(2)).join(',')); p.kids.forEach(w); })(l.root);
    console.log('  ' + l.name.slice(0, 34).padEnd(34) + l.inPoint.toFixed(2).padStart(6) + '-' + l.outPoint.toFixed(2).padEnd(6) + (l._parent ? ' ^' + l._parent.name.slice(0, 14) : '') + '  ' + keyed.join(' ').slice(0, 150));
  });
});
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
