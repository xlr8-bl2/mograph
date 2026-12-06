// TextFlow in the film engine. Every line of on-screen text in a scene is a TextFlow phrase: the scene asks for a look
// (TextFlow's own looks / arrive > leave : colour chains) and the time it must arrive and leave; this module runs the
// real TextFlow.jsx (its maths needs no After Effects) to work out the full set of numbers S. The After Effects build
// hands S to TF.buildPhrase (real text animators, no expressions); the preview draws every letter from TF.state(S).
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const SRC_FILE = path.join(__dirname, '..', '..', 'TextFlow.jsx');
let TF = null;
function load() {
  if (TF) return TF;
  const ctx = { Math, Date, Array, String, parseFloat, parseInt, isNaN };
  ctx.$ = { global: ctx }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(SRC_FILE, 'utf8'), ctx);
  return (TF = ctx.TextFlow);
}
// sel: { look } or { arrive, leave, colour }; o.tweak: TextFlow tweak (speed, blurK...); o.over: raw overrides of S
// start: VO time the phrase starts arriving; end: VO time it is gone (the hold is stretched or shortened to fit)
function phrase(raw, sel, start, end, o = {}) {
  const T = load();
  let S = T.fromBase(T.compose(sel), o.tweak || {});
  S = Object.assign({}, S, o.over || {}, { depth: 0, tilt: 0 });   // flat in its own comp: the film's camera does the depth
  const mk = T.parseMarkup(raw), U = S.unit === 1 ? Math.max(1, mk.letters) : S.unit === 2 ? Math.max(1, mk.words.length) : S.unit === 3 ? mk.lines : 1;
  const P = T.plan(S, mk);
  let Tm = T.timing(S, U, P);
  if (end !== undefined) { S.hold = Math.max(0, end - start - Tm.enterD - Tm.exitD); Tm = T.timing(S, U, P); }
  return { S: JSON.parse(JSON.stringify(S)), life: Tm.life, enterD: Tm.enterD, exitD: Tm.exitD, mk };
}
module.exports = { load, phrase, SRC_FILE };
