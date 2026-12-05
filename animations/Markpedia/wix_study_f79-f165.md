# Wix film: frames 79–165 (2.6 s–5.5 s), read as an After Effects editor

**How this was measured:**
- **Source:** the phone recording of their After Effects preview, at 29.97 fps.
- **Flattening:** every frame was flattened to 1920×1080 by tracking the monitor. The phone's shake was 2–5 px, and between 770 and 1,580 points matched in every frame.
- **Units:** positions are in comp pixels (1920×1080). "px/f" means pixels moved per frame.
- **Accuracy:** values marked ≈ are estimates, because heavy blur hides the edges in those frames.

## What happens, in order

| Frames | What you see |
|---|---|
| f79 | The prompt has finished typing. The cursor appears, already moving fast and blurred into a streak. |
| f79–f115 | The cursor swings down to the bottom of the frame, then glides left, slowing the whole way. |
| f90–f109 | The prompt card slides down-right and shrinks from 100% to 83%. The caption smears out (f93–f97). |
| f95–f107 | The website arrives behind: it starts very big and blurred and shrinks to its size while the blur clears. |
| f113–f122 | The site, and the cursor with it, slides right. |
| f124–f144 | Camera push-in: everything grows about 25% and moves down-right. "+ Add" fades in with blur (about f126). |
| f131–f142 | The cursor glides up onto the bottom edge of "+ Add". |
| f142–f153 | Click: the button and cursor squash, then release. |
| f150–f161 | The cursor slides off toward the site. The "Main pages" panel pops open in about one frame (f161) as the cursor lands on its thumbnail. |
| f148–f165 | The camera eases back up-left. |

## The ease this film uses everywhere
Every move has the same shape: a short build-up, one peak frame (heavy motion blur), then a long tail that fades out without a hard stop.

| Move | Keys (fitted) | Ease out (first key) | Ease in (second key) | Fit |
|---|---|---|---|---|
| Prompt card exit (position) | f87 → f109.5 (0.75 s) | 86% | 89% | within 0.8% on every frame |
| Camera push-in | f124 → f144 (0.67 s) | 56% | 98% | within 1.8% |

**Speed per frame, as measured:**
- **Card:** 2, 4, 5, 8, 10, 17, 25, 45, **107, 100**, 40, 24, 16, 11, 9, 7, 6, 4 px/f. It travels in a straight line at about 28° down-right, and its scale (100 → 83%) follows the same curve.
- **Push-in:** 14, 18, 28, 56, **101**, 52, 33, 23, 19, 12, 13, 8, 8, 7, 6 px/f.
- **Pull-back:** builds from f148, peaks at about 53 px/f on f160, and is still settling at f165.

## Cursor
- **Layer:** a black arrow PNG with motion blur on. Their layer panel shows it as "cursor (2).png".
- **Rotation follows the direction it moves:**
  - moving left (f105–f112), it leans to about −50°;
  - turning up (f126), it's at about −30°;
  - on "+ Add" (f140–f153), it's upright at 0°.
  This looks like the rotation is keyframed or uses auto-orient, eased back to 0° on arrival (angles ≈, read by eye).
- **The long glide (f84–f115), speed per frame:** 69, 66, 65, 55, 53, 49, 50, 40, 40, 34, 31, 32, 31, 25, 24 … then single digits. That's about 30 frames of continuous braking: it slows down but never stops.
- **Landing on "+ Add" (f131–f142), speed per frame:** 80, 52, 43, 34, 23, 20, 15, 12, 10, 8, 3. It then rests from f143 to f149, still drifting 0–2 px a frame.
- **Where it lands:** the tip sits on the button's bottom edge, not its centre.
- **The click:**
  - the cursor scales to about 89% from f143 to f147 and holds through f149;
  - the button scales to about 95% (height 96 → 91) from f142 to f147, holds through f148, and is back by f153;
  - both the press and the release ease over about 5 frames, with no instant snap.
- **Leaving (f150 on):** it speeds up gradually (7, 4, 7, 10, 13, 18, 19, 27 … px/f), so it eases out of its rest.

## Website arrival
- **Scale:** from about 250% (estimated; heavy blur) down to 100% by f103, with a very fast ease out. Because motion blur is on, the fast shrink smears outward like a zoom blur: a soft halo around a sharper centre at f101–f102.
- **Gaussian blur:** about 7 → 0 from f102 to f107.
- **Opacity:** see-through at f101–f102, solid by about f105.
- **Settle:** after f103 it drifts up 42 px with a fading tail (19, 10, 8, 6, 6, 4, 4, 2, 2 px/f). It never sits completely still.
- **Background:** the blue lightens toward pale blue at the same time.

## How it's probably built (layer structure)
- The cursor, the "+ Add" button, the site and the prompt card all move together during the push and the pull-back. So they sit under one camera null, or the push is a 3D camera move (their timeline shows "Classic 3D" and "Active Camera").
- Each element also has its own animation on top (the card exit, the cursor glide, the button press), so those are children with their own keys.
- Their layer panel shows several nulls ("Null 43", "Null 44", "Null 45", "Null 51") next to "cursor (2).png". That fits a rig where the cursor is parented to a null: the null carries the path and the cursor layer carries rotation and the click scale.

## Mistakes in my earlier study (now corrected)
- My old notes said "cursor to send, click f94". In fact the cursor never clicks send in this section, and the card leaves on its own.
- For part of this study I took the blurred cursor for a fly on the monitor. Zoomed in, it's clearly the arrow, rotated and motion-blurred.
