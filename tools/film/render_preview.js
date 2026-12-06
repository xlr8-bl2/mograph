// Renders a scene's browser preview: frames (and a contact sheet or an mp4 with the voiceover).
// node tools/film/render_preview.js <scene.js> <outDir> <frameSeqDir> [--times=a,b,c] [--fps=30] [--from=t] [--to=t]
// frameSeqDir holds the 30 fps JPEG sequences of video and precomp assets: <frameSeqDir>/<assetKey>/%05d.jpg
'use strict';
const fs = require('fs'), path = require('path');
const { renderFrames } = require('./preview');
const [SCENE, OUT, SEQ] = process.argv.slice(2);
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : undefined; };
const sc = require(path.resolve(SCENE));
const F = sc.build(), D = F.toData();
const MK = path.join(__dirname, '..', '..', 'animations', 'Markpedia');
const A = {};
for (const [k, a] of Object.entries(D.assets)) {
  if (a.type === 'tf') continue;
  if (a.still) { A[k] = 'file://' + path.join(MK, a.still); continue; }
  if (a.type === 'image') A[k] = 'file://' + path.join(MK, a.file);
  else {
    const dir = path.join(SEQ, k); const n = fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).length;
    A[k] = 'file://' + dir + '/%05d.jpg'; A[k + '#n'] = n;
  }
}
(async () => {
  const fps = +(arg('fps') || 30), T0 = D.T0;
  let times, names;
  if (arg('times')) { const ts = arg('times').split(',').map(Number); times = ts.map(t => t - T0); names = ts.map(t => 't' + t.toFixed(2)); }
  const n = await renderFrames(D, A, OUT, { fps, from: (+(arg('from') || T0)) - T0, to: (+(arg('to') || (T0 + D.dur))) - T0, times, names });
  console.log(n, 'frames');
})();
