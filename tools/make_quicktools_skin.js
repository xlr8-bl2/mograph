// Draws QuickTools' button images (normal / hover / pressed) and embeds them in QuickTools.jsx
// between the SKIN BEGIN / SKIN END markers.  Run:  node tools/make_quicktools_skin.js [previewDir]
// Images are 1x PNGs with transparency, drawn for a #222222 panel.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const JSX = path.join(__dirname, '..', 'QuickTools.jsx');

const SMALL = [ // label, action, tip, alt action, alt tip
  ['FRZ', 'freeze', 'Freeze: hold the current frame for the whole layer'],
  ['FIT', 'fit', 'Fit: fill the comp (aspect kept)', 'fitIn', 'Alt+click: fit inside (matches width or height)'],
  ['DSH', 'shadow', 'Drop shadow'],
  ['ADJ', 'adjust', 'Adjustment layer'],
  ['MIR', 'flipH', 'Mirror left-right', 'flipV', 'Alt+click: flip top-bottom'],
  ['SOL', 'solid', 'Solid layer in a colour you pick', 'solidBlack', 'Alt+click: black solid'],
  ['SHA', 'shape', 'Shape layer'],
  ['NUL', 'nul', 'Null object (parents the selection)'],
  ['CAM', 'camera', 'Camera that frames the comp'],
  ['HUE', 'hue', 'Hue/Saturation'],
  ['FILL', 'fill', 'Fill with a colour you pick'],
  ['TINT', 'tint', 'Tint (two-colour)'],
  ['BLUR', 'blur', 'Gaussian blur', 'lens', 'Alt+click: Camera Lens Blur'],
  ['LUM', 'lum', 'Lumetri Color'],
  ['CURV', 'curv', 'Curves'],
];
const MORE = [
  ['LGT', 'light', 'Point light'], ['GLOW', 'glow', 'Soft glow'], ['TRIM', 'trim', 'Trim the selected layers at the playhead'],
  ['SPLT', 'split', 'Split the selected layers at the playhead'], ['REV', 'reverse', 'Play footage / pre-comps backwards'],
  ['SEQ', 'seq', 'Place the selected layers one after another'], ['EASE', 'ease', 'Strong 75 % ease on the selected keyframes'],
];
const WIDE = [['Pre-Comp', 'precomp', 'Pre-compose the selected layers', 'precomp'],
              ['Center In Comp', 'center', 'Centre the selected layers in the comp', 'center'],
              ['Save Frame', 'frame', 'Save the current frame as a PNG', 'save']];
const SPOT = ['top-left', 'top', 'top-right', 'left', 'middle', 'right', 'bottom-left', 'bottom', 'bottom-right'];

const page = `<canvas id=c></canvas><script>
const C = { fill: '#232323', fillH: '#2b2b2b', fillP: '#1a1a1a', line: '#5b5b5b', lineH: '#8a8a8a', blue: '#2d80e0',
            text: '#c2c2c2', textH: '#ffffff', glyph: '#acacac' };
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function rr(x, y, w, h, r, g) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const PAD = 3;
// a key: dark rounded body, grey outline, soft shadow; content() draws the label/icon
function key(w, h, st, content) {
  const [c, g] = cv(w + PAD * 2, h + PAD * 2), off = st === 'p' ? 1 : 0;
  if (st !== 'p') { g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 3; g.shadowOffsetX = 1.5; g.shadowOffsetY = 2;
    rr(PAD + .5, PAD + .5, w - 1, h - 1, 6, g); g.fillStyle = C.fill; g.fill(); g.restore(); }
  rr(PAD + 1 + off * .5, PAD + 1 + off, w - 2, h - 2, 6, g); g.fillStyle = st === 'h' ? C.fillH : st === 'p' ? C.fillP : C.fill; g.fill();
  g.lineWidth = 2; g.strokeStyle = st === 'h' ? C.lineH : st === 'p' ? C.blue : C.line; g.stroke();
  g.save(); g.translate(PAD + off * .5, PAD + off); content(g, st === 'n' ? C.text : C.textH); g.restore();
  return c.toDataURL('image/png');
}
function label(text, size, x, y, align) { return (g, col) => { g.fillStyle = col; g.font = '500 ' + size + 'px Inter'; g.textAlign = align || 'center';
  g.textBaseline = 'middle'; g.fillText(text, x, y); }; }
function icon(kind) { return (g, col) => { g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.6; g.lineJoin = 'miter';
  if (kind === 'precomp') { g.strokeRect(14.5, 11.5, 18, 11); g.fillStyle = C.fill; g.fillRect(19, 16, 18, 11); g.strokeRect(19.5, 16.5, 18, 11); }
  if (kind === 'center') { g.strokeRect(13.5, 11.5, 24, 17); g.lineWidth = 1; g.beginPath(); g.moveTo(25.5, 15); g.lineTo(25.5, 25); g.moveTo(20.5, 20.5); g.lineTo(30.5, 20.5); g.stroke();
    g.strokeRect(23.5, 18.5, 4, 4); }
  if (kind === 'save') { g.beginPath(); g.moveTo(17, 10); g.lineTo(31, 10); g.lineTo(35, 14); g.lineTo(35, 30); g.lineTo(17, 30); g.closePath(); g.fill();
    g.fillStyle = C.fill; g.fillRect(21, 11.5, 8, 5); g.fillRect(20, 20, 12, 8.5); g.fillStyle = col; for (let i = 0; i < 3; i++) g.fillRect(21.5, 22 + i * 2.2, 9, 1); }
}; }
// anchor glyph: bar(s) on the outer edge and a block on the inside, like the anchor grid it moves to
function glyph(k, st) {
  const S = 44, [c, g] = cv(S, S), col = st === 'n' ? C.glyph : st === 'h' ? '#ffffff' : C.blue, cx = k % 3, cy = Math.floor(k / 3);
  g.save(); if (st !== 'p') { g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 3; g.shadowOffsetX = 1.5; g.shadowOffsetY = 2.5; }
  g.fillStyle = col; const T = 3, L = 22, B = 11, m = 8;
  const R = (x, y, w, h) => g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  if (k === 4) { R(S / 2 - 15, S / 2 - T / 2, 30, T); R(S / 2 - T / 2, S / 2 - 15, T, 30); R(S / 2 - 5.5, S / 2 - 5.5, 11, 11); }
  else {
    const X = cx === 0 ? m : cx === 2 ? S - m : S / 2, Y = cy === 0 ? m : cy === 2 ? S - m : S / 2;
    const sx = cx === 0 ? 1 : cx === 2 ? -1 : 0, sy = cy === 0 ? 1 : cy === 2 ? -1 : 0;
    if (sy) R(sx ? (sx > 0 ? X : X - L) : X - 15, sy > 0 ? Y : Y - T, sx ? L : 30, T);       // horizontal bar on the top / bottom edge
    if (sx) R(sx > 0 ? X : X - T, sy ? (sy > 0 ? Y : Y - L) : Y - 15, T, sy ? L : 30);       // vertical bar on the left / right edge
    const bw = sx ? B : 14, bh = sy ? B : 14;
    R(sx > 0 ? X + T : sx < 0 ? X - T - bw : X - bw / 2, sy > 0 ? Y + T : sy < 0 ? Y - T - bh : Y - bh / 2, bw, bh);
  }
  g.restore(); return c.toDataURL('image/png');
}
function divider() { const [c, g] = cv(288, 12); g.fillStyle = C.blue; g.fillRect(0, 5, 288, 2); return c.toDataURL('image/png'); }
function gear(st) { const [c, g] = cv(24, 24); g.fillStyle = st === 'n' ? '#9a9a9a' : st === 'h' ? '#ffffff' : C.blue; g.translate(12, 12);
  for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-2.2, -10, 4.4, 5); }
  g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fill();
  return c.toDataURL('image/png'); }
// wordmark: our own name and mark (a blue lightning bolt), in the panel's embossed grey
function wordmark() { const [c, g] = cv(262, 52); g.font = '800 34px Inter'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const w = g.measureText('QuickTools').width, x0 = (262 - w - 30) / 2 + 8;
  g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 4; g.shadowOffsetX = 2; g.shadowOffsetY = 3; g.fillStyle = '#ababab'; g.fillText('QuickTools', x0, 27);
  g.fillStyle = C.blue; g.translate(x0 + w + 10, 8); g.beginPath(); g.moveTo(15, 0); g.lineTo(3, 21); g.lineTo(11, 21); g.lineTo(7, 37); g.lineTo(22, 14); g.lineTo(13, 14); g.lineTo(19, 0); g.closePath(); g.fill(); g.restore();
  return c.toDataURL('image/png'); }
window.make = (spec) => {
  const out = {}, st = ['n', 'h', 'p'];
  spec.small.forEach(s => st.forEach(t => out['k_' + s[1] + '_' + t] = key(50, 34, t, label(s[0], 14, 25, 17.5))));
  spec.wide.forEach(s => st.forEach(t => out['w_' + s[1] + '_' + t] = key(144, 40, t, (g, col) => { icon(s[3])(g, col); label(s[0], 12, 95, 20.5)(g, col); })));
  for (let k = 0; k < 9; k++) st.forEach(t => out['a' + (k + 1) + '_' + t] = glyph(k, t));
  st.forEach(t => out['gear_' + t] = gear(t));
  out.div = divider(); out.logo = wordmark();
  return out;
};
</script>`;

(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent(page); await p.evaluate(() => document.fonts.load('800 36px Inter')); await p.evaluate(() => document.fonts.load('500 14px Inter'));
  const imgs = await p.evaluate(spec => window.make(spec), { small: SMALL.concat(MORE), wide: WIDE });
  await b.close();
  const prev = process.argv[2]; if (prev) fs.mkdirSync(prev, { recursive: true });
  const esc = (buf) => { let s = ''; for (const c of buf) s += (c >= 32 && c < 127 && c !== 34 && c !== 92) ? String.fromCharCode(c) : '\\x' + c.toString(16).padStart(2, '0'); return s; };
  const lines = [], dims = [];
  for (const [k, url] of Object.entries(imgs)) {
    const buf = Buffer.from(url.split(',')[1], 'base64');
    if (prev) fs.writeFileSync(path.join(prev, k + '.png'), buf);
    lines.push('        "' + k + '": "' + esc(buf) + '"');
    dims.push(k + ':' + buf.readUInt32BE(16) + 'x' + buf.readUInt32BE(20));
  }
  const meta = '    var TILES = ' + JSON.stringify({ small: SMALL, more: MORE, wide: WIDE.map(w => w.slice(0, 3)), spot: SPOT }) + ';\n';
  const block = '    // ---- SKIN BEGIN (generated by tools/make_quicktools_skin.js - do not edit by hand)\n' + meta +
    '    var SKIN = {\n' + lines.join(',\n') + '\n    };\n    // ---- SKIN END';
  let src = fs.readFileSync(JSX, 'utf8');
  src = src.replace(/    \/\/ ---- SKIN BEGIN[\s\S]*?\/\/ ---- SKIN END/, () => block);
  fs.writeFileSync(JSX, src);
  console.log(Object.keys(imgs).length + ' images, ' + Math.round(block.length / 1024) + ' KB embedded');
})();
