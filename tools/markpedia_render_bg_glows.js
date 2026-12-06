// Renders the preview's soft background shapes (radial gradients + CSS blur) to PNGs for AE: node tools/markpedia_render_bg_glows.js animations/Markpedia/art
const { chromium } = require('playwright');
// each: name, w, h, css background, css blur, pad
const E = [
 ['bg_glow_periwinkle', 1100, 900, 'radial-gradient(closest-side,rgba(186,198,240,.95),rgba(186,198,240,0))', 20],
 ['bg_glow_lilac', 1000, 800, 'radial-gradient(closest-side,rgba(229,220,250,.9),rgba(229,220,250,0))', 20],
 ['bg_halo_ring', 1520, 1520, 'radial-gradient(circle,rgba(201,214,242,0) 34%,rgba(190,206,240,.95) 50%,rgba(201,214,242,0) 70%)', 30],
 ['bg_crescent', 440, 760, 'radial-gradient(closest-side,rgba(240,178,190,.95),rgba(240,178,190,0))', 40],
];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [n, w, h, bgc, bl] of E) {
    const pad = bl * 3, W = w + 2 * pad, H = h + 2 * pad;
    await p.setViewportSize({ width: W, height: H });
    await p.setContent(`<html><body style="margin:0;background:transparent"><div style="position:absolute;left:${pad}px;top:${pad}px;width:${w}px;height:${h}px;border-radius:50%;background:${bgc};filter:blur(${bl}px)"></div></body></html>`);
    await p.screenshot({ path: process.argv[2] + '/' + n + '.png', omitBackground: true });
    console.log(n, W, H);
  }
  await b.close();
})();
