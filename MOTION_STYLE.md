# Motion Style Guide

How my animations move, look and flow. Give this to anyone (or any AI) animating for me: every rule here
came out of real feedback on real work.

---

## 1. The core idea

**One continuous shot. Everything is made from what came before.**

A video is never a stack of slides. It is one unbroken camera move through one world, where every new
thing grows, morphs, opens or folds out of something already on screen. If a viewer could point at a frame
and say "that just appeared", it is wrong.

---

## 2. Camera

- **The camera never stops.** One smooth path from the first frame to the last. It can slow down, but its
  speed never hits zero and never jumps.
- Build the path as a curve through timed waypoints (Catmull-Rom / Hermite), not as separate eased moves.
  Separate eased keyframes each come to a dead stop, which makes a hitch.
- **Carry the speed across cuts.** A new scene starts on the exact last frame of the previous one, with the
  camera moving at exactly the speed it had there, then it gathers pace.
- Keep it moving even on a "still" beat: a slow push-in, a slight drift or a gentle orbit (a few degrees of
  yaw or pitch).
- Slow the camera while text is on screen; do the big travel between phrases.
- Depth of field: real lens blur from the camera, focused on the subject; things far in front or behind go
  soft. Never on the very first frame if it must match the previous scene.
- Motion blur on, 180° shutter.

---

## 3. Transitions: morph, never fade

- **No fades between shots. No windows, cards or panels floating in. Nothing generic.**
- Every beat is built from the previous one. Examples:
  - a table row lifts off a dashboard and becomes the tallest bar of a chart;
  - the bars open up into photo cards;
  - the cards slide together and fold into a logo badge;
  - a line runs from the badge across to a map, and the camera dives through a pin into a video;
  - the video closes into a circle that becomes a hub, and markets connect to it;
  - the markets flip over into a grid, and an empty slot becomes a sign-up form;
  - the form bounces open into a browser window, the browser folds into a QR card, and the card closes
    into the logo.
- A morph keeps one shape alive and changes its size, corners, colour and content. What lives inside a
  morphing container is masked to it every frame: nothing spills out.
- Content swaps happen at the moment the shape is smallest or moving fastest, so the eye doesn't catch the
  swap.
- The only fade allowed: a proper fade out at the very end (about one second, eased).

---

## 4. Smoothness

- **No hitches.** Never chain two eased moves in the same direction: the object stops in between. Use one
  continuous curve through all the positions instead.
- Speed is continuous everywhere: no sudden starts or stops mid-move, no linear segments with jumps in speed.
- Landings use a **spring**: overshoot, settle back, a small decaying wobble. Not three hand-placed keys.
- Ease out of rest, ease into rest; in between, keep flowing.

---

## 5. Overlapping motion

- Nothing important moves alone. When a group moves, **the leader goes first and the rest follow** a few
  hundredths of a second later (typical stagger 0.04–0.09 s). Later items settle a little softer.
- **Follow-through and drag:** things attached to a moving object (labels, shadows, badges, secondary
  elements) trail it slightly and catch up with a small overshoot.
- Bars rise from the tallest outward; cards spread from the centre; grid items fill one after another.
- Shadows lag and soften as things lift; they sharpen as things land.
- Small "pop" elements (dots, badges, arrows) land with a stronger bounce than big ones.

---

## 6. Composition

- **Composition is key: every frame is curated.** Never throw things on screen.
- Decide for each beat what is the subject, where it sits, and where the text sits. Balance the two:
  subject on one side or centre, text in the clear space.
- **Text never overlaps the subject**, a line, a chart or a photo edge. Keep clear space around it.
- Nothing is cropped by accident. If something is cropped, it is a deliberate bold crop.
- Frame groups so they read: a grid fully in frame with margin, cards with breathing room, a map with the
  important part showing.
- During a camera move, re-check the composition at the start, middle and end of each text, not only at one
  instant.
- For social formats, keep text and key content out of the app's UI zones (top bar, side buttons, bottom
  caption area).

---

## 7. Text

- **Only one text on screen at a time.** The next phrase never arrives before the last has left.
- All text uses the **TextFlow** engine: per-letter or per-word arrival with blur and slide, a short hold,
  then a clean exit. No home-made text animation.
- Default look: soft arrival (blur-in with a word stagger of about 0.2–0.3 s) and a fade exit. Typing for
  URLs and IDs.
- One accent word per line, in the brand colour (e.g. "More time **growing**."); the rest in the dark text
  colour.
- Readable always: dark text on light backgrounds, white text on photos and video.
- Sync each phrase to the voiceover: it arrives on the spoken words and leaves before the next idea.
- **Text belongs to the scene.** It is a 3D layer pinned to the object it describes (a card, a row, the
  container) or placed in the world facing the camera. It moves with its parent and with the camera's depth.
  Never a flat caption glued to the screen, unless it deliberately rides with the camera.
- Arial (Bold for headlines). Large and confident: 90–104 px for headlines at 1080p.
- **No pill-shaped labels.**

---

## 8. Look and world

- Light brand ground with slowly drifting soft colour glows (blue, lilac, pink), a faint dot grid for the
  camera to move against, and soft out-of-focus orbs at different depths for parallax.
- Real assets only: real product screens, real photos, real video clips, the real QR code and logo.
  Custom-built, never stock-template looking.
- Rounded corners, soft long shadows, white cards, brand red for growth lines and accents, green only for
  "scan" or "verified" cues.

---

## 9. Timing

- Motion follows the voiceover: every visual beat lands on its words.
- Fast, confident morphs (0.4–0.8 s), then a calmer hold while the line is read.
- Leave a beat of air before the logo; end on the lockup with a slow push and the fade out.

---

## 10. Delivery (After Effects)

- Built as keyframes only: **no expressions**. Anything procedural is baked into keyframes.
- Every layer explicitly positioned; one rotation axis per layer (compound turns via parent nulls).
- Keyframes at least two frames apart on the same property.
- Ship small: send only the files that changed.
- Judge the final look in After Effects (motion blur, real depth of field); a browser preview is only for
  timing and composition.

---

## Checklist before showing anyone

- [ ] Does anything appear, fade in or float in without being made from something already there?
- [ ] Does the camera stop or jerk at any point?
- [ ] Any hitch: an object pausing between two moves in the same direction?
- [ ] Do groups move with overlap (leader first, followers drag), and do landings spring?
- [ ] More than one text on screen at any moment?
- [ ] Does any text overlap the subject, a line or an edge, or get cut off during a camera move?
- [ ] Is every text TextFlow, readable, and pinned to its object or the world?
- [ ] Does anything spill out of a morphing container?
- [ ] Are all assets real (screens, photos, clips, logo, QR)?
- [ ] Does it start on the previous scene's last frame and end with a proper fade out?
