# mograph: how this repo works and how its owner likes to work

Motion graphics made with code: scenes are written in JavaScript, previewed in a browser, and built into
After Effects as a script (.jsx) that makes every layer and keyframe. First project: the Markpedia film
(`animations/Markpedia`, voiceover 21.24-86.2 s). Next: short videos for social media.

## The pipeline (tools/film)
- `engine.js`: the Film/Layer model. `F.add({...})` adds a layer, `L.key(prop, t, value, ease)` keys it,
  `L.bake(prop, fn, t0, t1)` samples a function, `L.span(in, out)`. Eases: H S O I F FP G W, `[in, out]`
  influences, `'lin'`, `'hold'`. Two different keys on one frame (60 fps) throw: keep keys at least 1/30 s apart.
- `scene1.js`, `scene2.js`: the scenes. `node tools/film/scene2.js <dir>` writes scene2.json and prints counts.
- `motion.js`: smoothness and overlapping motion. An eased AE key has speed 0, so chained same-direction moves
  STOP between them (a hitch). Use `glide` (several values, continuous speed), `spring` (damped overshoot and
  settle), `overlap` (same move on many layers, leader first, the rest drag), `follow` (a layer trails another
  with delay + spring). `checkSmooth(F)` lists hitches; `build_ae.js` prints it on every build: keep it at zero.
- `tf.js`: every line of text is a TextFlow phrase (`TextFlow.jsx` at the root is the real engine; its maths
  runs in node). `text(name, raw, look, start, end, {parent | at, stick})`: `{word}` = accent, `//` = line break.
- `preview.js` + `render_preview.js`: browser preview (Playwright, CSS 3D).
  `node tools/film/render_preview.js tools/film/scene2.js <outDir> <seqDir> --times=a,b,c` (stills) or `--fps=30`
  (all frames). `<seqDir>/<assetKey>/%05d.jpg` holds 30 fps JPEG frames of every video and precomp asset:
  `ffmpeg -i animations/Markpedia/film/clip_factory.mp4 -r 30 -q:v 3 <seqDir>/clip_factory/%05d.jpg`
  (the `onep` sequence is scene 1's one-platform beat rendered to frames).
- `build_ae.js` + `interp.jsx`: `node tools/film/build_ae.js tools/film/scene2.js animations/Markpedia_Scene2.jsx`.
  The .jsx runs in After Effects 2020+ (File > Scripts > Run Script File) with the `Markpedia` folder beside it.
- Tests: `node tests/markpedia_test.js` (scene 1), `FILM=Markpedia_Scene2.jsx node tests/markpedia_test.js`
  (its 4 one-platform/Handshake/camera-format checks only apply to scene 1), `node tests/textflow_api_test.js`.
  ES3 check: acorn with `ecmaVersion: 3` on the built .jsx. The AE tests run in a mock: nothing here has run in
  real After Effects, so say so when shipping.
- Local setup: node 18+, `npm i playwright && npx playwright install chromium`, python3 + Pillow, ffmpeg.

## Rules for the After Effects output
- No expressions, ever: everything is keyframes (baked where needed). ES3 only in .jsx.
- Every layer writes its position. One rotation axis per layer (use parent nulls).
- TextFlow lines are 3D text layers in the film comp, on a "(text place)" null under their scene parent.
- UI shown inside a morphing container is masked to the container's size every frame (no spill).
- Arial only. No pill-shaped labels.

## How the owner wants the animation (their feedback, keep to it)
- Composition is key: every frame is curated. Never just throw things on screen; balance text against the
  subject, keep clear space, nothing cropped by accident.
- One text on screen at a time, always TextFlow, readable (dark on light, white on photos).
- The camera never stops: one smooth path start to end (Hermite/Catmull-Rom through timed waypoints), and it
  carries on the previous scene's exact speed.
- No generic transitions: no fades between shots, no windows/cards floating in. Every beat is made FROM the
  previous one (morphs: a row becomes a bar, bars open into cards, a form bounces open into a browser...).
- Scenes flow into each other from the exact last frame. End films with a proper fade out.
- Use the real assets (screens, photos, clips, QR code). Custom-built, never stock-template looking.
- The browser preview looks flatter than AE (no motion blur, 30 fps, fake depth of field): judge the final
  look in AE; use the preview for timing and composition.
- Ship fast and small: when files are already with them, send only what changed.

## What is not in git
mp4s and zips are ignored. `animations/Markpedia/film/clip_factory.mp4` and the source material (voiceover,
brand, script, photos, clips) come in the local bundle (`assets_not_in_git/`).

## Social media next
The engine assumes a 1920x1080 frame (CW/CH, camera zoom 2666.7, screen centre 960/540 in `hud()`, the
background ground rect). For 9:16 (1080x1920) or 1:1, make the frame size a Film option first and thread it
through engine, preview, interp and the scenes.
