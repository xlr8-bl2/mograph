// Text widths in Arial metrics (Liberation Sans is metric-compatible with Arial), so words laid out one layer each
// sit the same in the preview and in After Effects. Cached in text_widths.json.
// measure([[text, size, bold], ...]) -> widths (px). Runs a browser once for anything not cached yet.
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const CACHE = path.join(__dirname, 'text_widths.json');
const key = (t, s, b) => t + '|' + s + '|' + (b ? 1 : 0);
function measure(list) {
  const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
  const miss = list.filter(r => cache[key(...r)] === undefined);
  if (miss.length) {
    const out = execFileSync(process.execPath, [__filename, '--browser'], { input: JSON.stringify(miss) }).toString();
    Object.assign(cache, JSON.parse(out));
    fs.writeFileSync(CACHE, JSON.stringify(cache, null, 1));
  }
  return list.map(r => cache[key(...r)]);
}
module.exports = { measure };
if (process.argv[2] === '--browser') {
  const req = JSON.parse(fs.readFileSync(0, 'utf8'));
  (async () => {
    const { chromium } = require('playwright');
    const b = await chromium.launch(); const pg = await b.newPage();
    await pg.setContent('<html><body style="font-family:Liberation Sans">x</body></html>');
    const w = await pg.evaluate(req => {
      const c = document.createElement('canvas').getContext('2d'), o = {};
      for (const [t, s, bold] of req) { c.font = (bold ? '700 ' : '400 ') + s + 'px "Liberation Sans"'; o[t + '|' + s + '|' + (bold ? 1 : 0)] = c.measureText(t).width; }
      return o;
    }, req);
    await b.close(); process.stdout.write(JSON.stringify(w));
  })();
}
