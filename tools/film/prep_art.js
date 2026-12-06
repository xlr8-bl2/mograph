// Renders the film's drawn assets (logo, badges, chips, bubbles, map, soft light) to PNG with Playwright.
// node tools/film/prep_art.js <brandDir> <africa.json> <outDir>
'use strict';
const fs = require('fs'), path = require('path');
const [BRAND, AFR, OUT] = process.argv.slice(2);
const af = JSON.parse(fs.readFileSync(AFR, 'utf8'));
const svgFile = f => fs.readFileSync(path.join(BRAND, f), 'utf8').replace(/<\?xml[^>]*>/, '');
const ICON = svgFile('markpedia_icon.svg'), FULL = svgFile('markpedia_logo_full.svg');
const CSS = `*{box-sizing:border-box;margin:0;padding:0}body{background:transparent;font-family:Manrope,Inter,sans-serif;-webkit-font-smoothing:antialiased}
.pad{display:inline-block;padding:60px}
.chip{display:inline-flex;align-items:center;gap:16px;background:#fff;border-radius:14px;padding:20px 30px 20px 24px;font-size:34px;font-weight:700;color:#0B1B33;
 box-shadow:0 22px 44px -14px rgba(0,36,75,.30),0 4px 12px -4px rgba(0,36,75,.18);white-space:nowrap}
.chip.red{background:#C8102E;color:#fff;box-shadow:0 22px 44px -14px rgba(160,10,30,.45),0 4px 12px -4px rgba(120,0,20,.3)}
.chip.navy{background:#00244B;color:#fff}
.chip .mut{color:#7C8AA5;font-weight:600}
.tick{width:44px;height:44px;border-radius:50%;background:#C8102E;display:grid;place-items:center}
.bub{position:relative;display:inline-flex;align-items:center;gap:20px;background:#fff;border-radius:20px;padding:22px 34px 22px 22px;font-size:34px;font-weight:600;color:#0B1B33;
 box-shadow:0 26px 50px -16px rgba(0,36,75,.30),0 4px 12px -4px rgba(0,36,75,.16);white-space:nowrap}
.bub.navy{background:#00244B;color:#fff}
.bub:after{content:'';position:absolute;left:34px;bottom:-14px;border:14px solid transparent;border-top-color:#fff;border-bottom:0}
.bub.navy:after{left:auto;right:34px;border-top-color:#00244B}
.rib{position:relative}.rib:after{content:'';position:absolute;left:30px;bottom:-12px;border:12px solid transparent;border-top-color:#C8102E;border-bottom:0}
.lbl{display:inline-block;font-size:38px;font-weight:700;color:#0B1B33;white-space:nowrap;text-shadow:0 2px 18px rgba(255,255,255,.9)}.lbl .mut{color:#7C8AA5;font-weight:600}
.av{width:64px;height:64px;border-radius:50%;background-size:cover;background-position:center;border:3px solid #fff}
`;
const TICK = '<div class="tick"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
const SHIELD = `<svg viewBox="0 0 120 130" width="240"><defs>
<linearGradient id="s1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F24A62"/><stop offset=".55" stop-color="#C8102E"/><stop offset="1" stop-color="#8A0A1E"/></linearGradient>
<linearGradient id="s2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0233F"/><stop offset="1" stop-color="#A00C23"/></linearGradient>
<linearGradient id="s3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="ds" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#5a0010" flood-opacity=".45"/></filter></defs>
<g filter="url(#ds)"><path d="M60 6l46 16v36c0 30-20 54-46 66C34 112 14 88 14 58V22z" fill="url(#s1)"/>
<path d="M60 16l37 13v29c0 24-16 44-37 54-21-10-37-30-37-54V29z" fill="url(#s2)"/>
<path d="M60 16l37 13v14C80 50 40 50 23 43V29z" fill="url(#s3)" opacity=".55"/>
<path d="M40 64l14 13 27-30" fill="none" stroke="#5c0012" stroke-opacity=".35" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 3)"/>
<path d="M40 64l14 13 27-30" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
const LOOP = '<svg viewBox="0 0 24 24" width="40" height="40"><path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M18 2.5v4.2h-4.2M6 21.5v-4.2h4.2" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const img = f => 'data:image/jpeg;base64,' + fs.readFileSync(path.resolve(OUT, f)).toString('base64');
const glow = (rgba, d) => `<div style="width:${d}px;height:${d}px;border-radius:50%;background:radial-gradient(closest-side,${rgba},${rgba.replace(/[\d.]+\)$/, '0)')})"></div>`;

const ITEMS = {
  logo_icon: `<div style="width:900px;padding:40px">${ICON.replace('<svg', '<svg width="820"')}</div>`,
  logo_full: `<div style="width:1700px;padding:40px">${FULL.replace('<svg', '<svg width="1620"')}</div>`,
  logo_badge: `<div class="pad"><div style="width:360px;height:360px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 40px 80px -24px rgba(0,36,75,.35),0 8px 20px -8px rgba(0,36,75,.2)">${ICON.replace('<svg', '<svg width="230"')}</div></div>`,
  blob_blue: glow('rgba(143,166,216,.95)', 1400),
  blob_pink: glow('rgba(240,178,190,.9)', 1400),
  blob_lilac: glow('rgba(229,220,250,.95)', 1400),
  shield: `<div style="padding:24px">${SHIELD}</div>`,
  chip_verified: `<div class="pad"><div class="chip">${TICK}Verified supplier</div></div>`,
  chip_cn: `<div class="pad"><div class="lbl">Shenzhen <span class="mut">· China</span></div></div>`,
  chip_cm: `<div class="pad"><div class="lbl">Douala <span class="mut">· Cameroon</span></div></div>`,
  chip_need: `<div class="pad"><div class="chip red rib">Need 20 × 48V 200Ah LiFePO4</div></div>`,
  bub_q: `<div class="pad"><div class="bub"><div class="av" style="background-image:url(${img('c_buyer.jpg')})"></div>Can you ship 20 units to Douala?</div></div>`,
  bub_a: `<div class="pad"><div class="bub navy"><div class="av" style="background-image:url(${img('c_supplier.jpg')})"></div>Yes, 25–30 days by sea</div></div>`,
  chip_repeat: `<div class="pad"><div class="chip red">${LOOP}Placing a repeat order</div></div>`,
  chip_office: `<div class="pad"><div class="lbl">Overseas offices</div></div>`,
  chip_team: `<div class="pad"><div class="lbl">Sales teams</div></div>`,
  chip_dist: `<div class="pad"><div class="lbl">Distribution networks</div></div>`,
  chip_plus: `<div class="pad"><div class="chip red" style="padding:14px 22px;border-radius:12px">+1 order</div></div>`,
  map_africa: `<svg width="2000" height="2120" viewBox="0 0 2000 2120"><defs><filter id="m" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#00244B" flood-opacity=".18"/></filter></defs>
    <path d="${af.d}" fill="#C9D6F2" stroke="#fff" stroke-width="8" stroke-linejoin="round" filter="url(#m)"/></svg>`,
  pin: `<div style="padding:30px"><svg viewBox="0 0 60 60" width="60"><circle cx="30" cy="30" r="26" fill="#C8102E" opacity=".22"/><circle cx="30" cy="30" r="13" fill="#C8102E" stroke="#fff" stroke-width="5"/></svg></div>`,
};
for (const c of Object.keys(af.cities)) ITEMS['lbl_' + c.toLowerCase()] = `<div class="pad"><div class="lbl" style="font-size:32px">${c}</div></div>`;

(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const pg = await b.newPage({ deviceScaleFactor: 1 });
  const man = {};
  for (const [k, html] of Object.entries(ITEMS)) {
    await pg.setContent(`<html><head><style>${CSS}</style></head><body><div id="x" style="display:inline-block">${html}</div></body></html>`);
    await pg.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0))));
    await pg.waitForTimeout(30);
    const el = await pg.$('#x'); const bb = await el.boundingBox();
    await el.screenshot({ path: path.join(OUT, k + '.png'), omitBackground: true });
    man[k] = { file: k + '.png', w: Math.round(bb.width), h: Math.round(bb.height), type: 'image' };
  }
  await b.close();
  fs.writeFileSync(path.join(OUT, 'manifest_art.json'), JSON.stringify({ items: man, africa: af }, null, 1));
  console.log(Object.keys(man).length, 'art assets');
})();
