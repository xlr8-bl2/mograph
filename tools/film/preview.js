// Browser preview of the film data: every layer is one element with a CSS matrix3d computed exactly as After
// Effects projects it (one-node camera, zoom, layer transforms through parents). Renders frames with Playwright.
// node tools/film/preview.js <data.json> <outDir> [fps] [from] [to] [--frames=t1,t2,...]
'use strict';
const fs = require('fs'), path = require('path');
const CORE_SRC = fs.readFileSync(path.join(__dirname, 'core.js'), 'utf8');

function page(data, assetUrl) {
  const JS = String.raw`
const D = __DATA__, A = __ASSETS__;
const byId = {}; D.layers.forEach(L => byId[L.id] = L);
const cam = D.layers.find(L => L.type === 'camera');
const els = {};
const NS = 'http://www.w3.org/2000/svg';
function hex(c) { return Array.isArray(c) ? 'rgb(' + c.map(v => Math.round(v * 255)).join(',') + ')' : c; }
function mk(L) {
  let e = null;
  if (L.type === 'image' || L.type === 'video' || L.type === 'precomp') {
    const a = D.assets[L.src];
    e = document.createElement('img'); e.width = a.w; e.height = a.h; e.style.width = a.w + 'px'; e.style.height = a.h + 'px';
    if (L.type === 'image') e.src = A[L.src];
    if (L.shape && L.shape.r) e.style.borderRadius = L.shape.r + 'px';
  } else if (L.type === 'rect' || L.type === 'ellipse' || L.type === 'path' || L.type === 'text') {
    e = document.createElementNS(NS, 'svg'); e.setAttribute('width', 1); e.setAttribute('height', 1); e.style.overflow = 'visible';
    const g = document.createElementNS(NS, L.type === 'rect' ? 'rect' : L.type === 'ellipse' ? 'ellipse' : L.type === 'path' ? 'path' : 'text');
    if (L.type === 'path') {
      let d = ''; L.pts.forEach((p, i) => { d += (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }); if (L.closed) d += 'Z';
      g.setAttribute('d', d); g.setAttribute('pathLength', 100); g.setAttribute('fill', 'none'); g.setAttribute('stroke-linecap', 'round'); g.setAttribute('stroke-linejoin', 'round');
    }
    if (L.type === 'text') {
      g.setAttribute('x', 0); g.setAttribute('y', 0); g.setAttribute('font-size', L.fsize);
      g.setAttribute('text-anchor', L.just === 'C' ? 'middle' : L.just === 'R' ? 'end' : 'start');
      g.style.fontFamily = L.font && L.font.bold ? 'Liberation Sans, Arial' : 'Liberation Sans, Arial';
      g.style.fontWeight = L.font && L.font.bold ? '700' : '400';
      g.style.letterSpacing = ((L.track || 0) / 1000 * L.fsize) + 'px'; g.style.whiteSpace = 'pre';
      g.setAttribute('fill', L.color);
    }
    e.appendChild(g); e._g = g;
  }
  if (L.type === 'adjust') {   // an adjustment layer: blurs everything below it (full frame, edges repeated)
    const d = document.createElement('div'); d.style.position = 'absolute'; d.style.left = '0'; d.style.top = '0'; d.style.width = '1920px'; d.style.height = '1080px'; d.style.display = 'none'; d._adj = true; d._in = d;
    document.getElementById('F').appendChild(d); return d;
  }
  if (!e) return null;
  // the wrapper carries the 3D transform, opacity and stacking; the inner element carries blur and masks
  // (a layer-space blur, as After Effects applies it, and no compositor ghosts from filtered 3D layers)
  const w = document.createElement('div');
  w.style.position = 'absolute'; w.style.left = '0'; w.style.top = '0'; w.style.transformOrigin = '0 0'; w.style.display = 'none';
  e.style.display = 'block'; w.appendChild(e); w._in = e; w._g = e._g;
  if (L.blend) w.style.mixBlendMode = L.blend;
  document.getElementById('F').appendChild(w); return w;
}
D.layers.forEach(L => { els[L.id] = mk(L); });
const pending = [];
function tr(m) { const s = 1 / (Math.abs(m[15]) > 1e-9 ? m[15] : 1); return 'matrix3d(' + [0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15].map(i => (i >= 8 && i < 12 ? (i === 10 ? 1 : 0) : m[i] * s).toFixed(9)).join(',') + ')'; }
const V = (L, p, t) => CORE.val(L.props[p], t);
function render(t) {
  const w = CORE.makeWorld(byId);
  const view = cam ? CORE.inv(w(cam, t)) : null;
  const zoom = cam ? (V(cam, 'zoom', t) || D.zoom) : D.zoom;
  const P = CORE.projM(zoom, 960, 540), PV = view ? CORE.mul(P, view) : null;
  const list = [];
  D.layers.forEach((L, idx) => {
    const e = els[L.id]; if (!e) return;
    if (t < L.in || t >= L.out) { e.style.display = 'none'; return; }
    const op = V(L, 'op', t); const o = op === undefined ? 1 : op / 100;
    if (o <= 0.001) { e.style.display = 'none'; return; }
    if (e._adj) { const b = V(L, 'blur', t) || 0; e.style.display = b > 0.05 ? 'block' : 'none'; e.style.backdropFilter = 'blur(' + (b * 0.5).toFixed(2) + 'px)'; list.push([0, 0, idx, e]); return; }
    let M = w(L, t), depth = 0;
    if (L.three) {
      const MV = CORE.mul(view, M), a = D.assets[L.src], c = a ? [a.w / 2, a.h / 2, 0] : (V(L, 'anchor', t) || [0, 0, 0]);   // sorted from the anchor point, as After Effects does
      const pc = CORE.app(MV, c); depth = pc[2];
      // cull anything touching or behind the lens
      let bad = pc[2] < 20;
      if (a && !bad) for (const q of [[0, 0], [a.w, 0], [0, a.h], [a.w, a.h]]) if (CORE.app(MV, q)[2] < 20) bad = true;
      if (bad) { e.style.display = 'none'; return; }
      M = CORE.mul(PV, M);
    }
    e.style.display = 'block'; e.style.opacity = o; e.style.transform = tr(M);
    const b = V(L, 'blur', t); e._in.style.filter = b > 0.05 ? 'blur(' + (b * 0.5).toFixed(2) + 'px)' : 'none';
    if (L.type === 'video' || L.type === 'precomp') {
      const trv = V(L, 'tr', t), ct = trv !== undefined ? trv : (t - L.in) + (L.clipT || 0), f = Math.max(0, Math.round(ct * 30));
      const s = A[L.src].replace('%05d', String(Math.min(f, A[L.src + '#n'] - 1) + 1).padStart(5, '0'));
      if (e._s !== s) { e._s = s; e._in.src = s; pending.push(e._in.decode().catch(() => 0)); }
    }
    const g = e._g;
    if (g) {
      if (L.type === 'rect') { const s = V(L, 'size', t), r = V(L, 'round', t) || 0; g.setAttribute('x', -s[0] / 2); g.setAttribute('y', -s[1] / 2); g.setAttribute('width', s[0]); g.setAttribute('height', s[1]); g.setAttribute('rx', Math.min(r, s[0] / 2, s[1] / 2)); }
      if (L.type === 'ellipse') { const s = V(L, 'size', t); g.setAttribute('rx', s[0] / 2); g.setAttribute('ry', s[1] / 2); }
      if (L.type !== 'text') {
        const f = V(L, 'fill', t), st = V(L, 'stroke', t), sw = V(L, 'sw', t);
        g.setAttribute('fill', f ? hex(f) : 'none');
        if (st) { g.setAttribute('stroke', hex(st)); g.setAttribute('stroke-width', sw || 1); } else g.removeAttribute('stroke');
        if (L.type === 'path') { const te = V(L, 'trim', t), ts = V(L, 'trimS', t) || 0; const tE = te === undefined ? 100 : te; g.setAttribute('stroke-dasharray', Math.max(0, tE - ts) + ' 1000'); g.setAttribute('stroke-dashoffset', -ts); }
      } else { const s = V(L, 'text', t); if (g.textContent !== s) g.textContent = s; const f = V(L, 'fill', t); if (f) g.setAttribute('fill', hex(f)); }
    }
    const m = V(L, 'mask', t);    // [left, top, right, bottom] in layer px
    const aa = D.assets[L.src], rr = L.shape && L.shape.r && aa ? ' round ' + L.shape.r + 'px' : '';
    e._in.style.clipPath = m ? (aa ? 'inset(' + m[1] + 'px ' + (aa.w - m[2]) + 'px ' + (aa.h - m[3]) + 'px ' + m[0] + 'px' + rr + ')' : 'polygon(' + [[m[0], m[1]], [m[2], m[1]], [m[2], m[3]], [m[0], m[3]]].map(q => q[0] + 'px ' + q[1] + 'px').join(',') + ')') : (L.shape && L.shape.r && (L.type === 'image' || L.type === 'video') ? '' : 'none');
    list.push([L.three ? 1 : 0, depth, idx, e]);
  });
  // stacking: 2D layers keep their order; each run of 3D layers is sorted far-to-near (ties: layer order)
  let z = 0; const runs = [];
  list.forEach(x => { if (x[0] && runs.length && runs[runs.length - 1].three) runs[runs.length - 1].items.push(x); else runs.push({ three: !!x[0], items: [x] }); });
  runs.forEach(r => { if (r.three) r.items.sort((a, b) => (b[1] - a[1]) || (a[2] - b[2])); r.items.forEach(x => { x[3].style.zIndex = ++z; }); });
  const p = Promise.all(pending.splice(0)); return p;
}
window.render = render;
`;
  return '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}#F{position:relative;width:1920px;height:1080px;overflow:hidden;background:#fff}</style></head><body><div id="F"></div><script>' + CORE_SRC + '</script><script>' + JS.replace('__DATA__', JSON.stringify(data)).replace('__ASSETS__', JSON.stringify(assetUrl)) + '</script></body></html>';
}

async function renderFrames(data, assetUrl, outDir, opts) {
  const { chromium } = require('playwright');
  fs.mkdirSync(outDir, { recursive: true });
  const html = path.join(outDir, 'preview.html'); fs.writeFileSync(html, page(data, assetUrl));
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await pg.goto('file://' + html); await pg.waitForFunction(() => !!window.render);
  await pg.evaluate(() => Promise.all([...document.images].filter(i => i.src).map(i => i.decode().catch(() => 0))));
  const times = opts.times || (() => { const r = []; for (let f = Math.round(opts.from * opts.fps); f <= Math.round(opts.to * opts.fps); f++) r.push(f / opts.fps); return r; })();
  let i = 0;
  for (const t of times) {
    await pg.evaluate(t => window.render(t), t);
    await pg.locator('#F').screenshot({ path: path.join(outDir, (opts.names ? opts.names[i] : String(i).padStart(5, '0')) + '.jpg'), type: 'jpeg', quality: 88 });
    i++;
  }
  await b.close();
  return i;
}
module.exports = { page, renderFrames };
