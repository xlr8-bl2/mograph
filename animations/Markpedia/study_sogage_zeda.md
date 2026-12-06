# Sogage and Zeda films: full breakdown, read as an After Effects editor

**How this was studied:**
- **Frames:** every frame of both films was extracted: Sogage 2,173 frames at 30 fps; Zeda 2,082 frames at 29.97 fps.
- **Viewing:** I looked at them in labelled sheets, every 2nd–4th frame through moves and every 4th–10th through holds, plus full-rate zoomed strips for small mechanics.
- **Camera motion:** measured on every frame pair (an affine fit of frame N to N+1: pan, scale, rotation).
- **Eases:** fitted to AE temporal bezier influences.
- **Background:** colours were sampled and blob drift was tracked.
- **Units:** frame numbers are the film's own; pixel figures are scaled to 1920×1080.

---

## 1. What both films are made of (the toolkit)

### 1.1 The background
| | Sogage | Zeda |
|---|---|---|
| Ground | Cool grey **#D9E1E3** | Near-white **#F9FAFE** |
| Blobs | Teal **#92D3C5–#B4DBD3** and coral **#DFB6B2–#E0B3AE**, huge (60–90% of frame), very soft | Periwinkle **#BABEEF** and lilac **#E5DCFA**, one or two at a time, entering from frame edges |
| Shape | In the opener it's a blurred **ring/donut**: teal outside, coral crescent inside. Later it's two diagonal soft bands | Soft radial glows that drift in and out from corners |
| Motion | Slow drift: about 30–50 px/s on held shots, up to about 200 px/s during logo moments. It never stops | About 100–200 px/s, sweeping one corner to another over 3–5 s |
| Section change | The icon outro switches to a darker blue-grey ground **#B5C4CC**, so the white line art reads | The insight section adds a faint **plexus network** (thin dark lines and dots) at the frame edges, blurred, drifting |
| Grain | None. Clean gradients (measured noise is at compression level) | None |

The blobs are **not** pinned to the camera: they drift on their own while the UI moves. That separation is what makes the background feel alive.

### 1.2 Depth: everything lives in 3D space
- **Sogage:** the whole app is a 3D layer, tilted (Y rotation about 10–20°, left edge nearer) and seen through a camera.
  - The camera pans and pushes across it.
  - The feed scrolls *inside* it while the camera moves (two motions at once).
- **Depth of field is the main storytelling tool.** The element that matters is sharp; everything else is blurred **and** washed with a flat tint:
  - Sogage: a teal-grey wash about 30–40%;
  - Zeda: a neutral grey dim about 20–25%, which looks like a spotlight.
  - Focus moves with the action (reply popup sharp, post behind soft; then the label menu sharp).
- **Zeda's tile clouds sit at different Z depths.** Near tiles are big and move fast, far tiles are small, blurred and slow, so it's real parallax. The camera dollies slowly back through the cloud.

### 1.3 "Icons": what they really are (no generic icon set anywhere)
1. **Real brand logos** in their own colours: Discord, Reddit, Steam, Facebook (Sogage, white circles); Slack, HubSpot, Zendesk, Gmail, Teams, Intercom, Jira, G2 (Zeda, white rounded squares).
   - They stand for the *real tools the audience uses*.
   - Each carries a tiny red notification dot.
2. **Custom illustrated badges** in brand colours: Sogage's "Sentiment Gathering" (a magnifier over smiley faces), "Report Analysis" and "Player Engagement".
   - Multi-colour, flat-filled, never a stroke icon.
3. **3D emoji / object renders** popped onto UI: Zeda's scared face, praying hands, money bag and chart.
   - Glossy, shaded and sitting in a white circle with a shadow.
   - They carry the *emotion* of the data row.
4. **Big hero line drawings with light inside** (Sogage outro): controller, speedometer, rising bars, lightbulb.
   - Thin white strokes about 3 px.
   - **Coloured blurred light sits inside the parts** (a teal glow behind the D-pad, coral behind the buttons, a gradient fill inside the bars and the bulb glass).
   - This is the "3D/glass" feel: line plus volume of light, not a flat icon.
5. **Sticker icon** (Zeda's lightbulb): a thick white silhouette with a soft shadow and a chunky brand-colour stroke drawn on top.
   - It is born from a **liquid white blob** that morphs out of the previous UI card.

### 1.4 Real pictures and video
- **Zeda opens on live video:** a real woman talking, inside a circle, with the tools orbiting her. It's the human face of the problem.
- **Sogage's posts all carry real game footage stills** with play buttons. The feed is made of real images, which is why it doesn't feel like a wireframe.
- **Avatars are real photos** (users in posts and the reply popup).
- **The rule:** real imagery goes *inside* UI shapes (a circle, a card thumbnail, an avatar). It's never a full-screen photo cut.

### 1.5 UI treatment
- **UI is rebuilt and simplified:**
  - real labels only where the eye lands;
  - grey placeholder bars elsewhere;
  - one accent colour per card (HubSpot navy header, Gong purple, Zendesk dark green, Slack aubergine).
- **Cards:** white, radius about 12–16 px at 1080p, a very soft large shadow (blur about 40–60, opacity about 10–15%), no borders.
- **Typography:** one clean sans (Lato in Sogage, Inter in Zeda). Two-word labels in white or mid-grey under icons.

---

## 2. The camera
- **Constant slow push:** both films zoom in slowly almost all the time (scale +0.1–0.2% per frame, i.e. about 3–6% per second) on top of every other move. Nothing is ever static.
- **Moves are tent-shaped in speed:** speed climbs exponentially to one peak frame and decays exponentially. Measured fits (AE ease influence, first key out / last key in):

| Move | Length | Distance | Ease out / in | Fit |
|---|---|---|---|---|
| Sogage: push to the bell (f590–634) | 1.5 s | 1,050 px + zoom about ×3 | 74 / 74 | 3.5% |
| Sogage: travel feed → sidebar (f1105–1176) | 2.4 s | 1,620 px | 71 / 86 | 3.6% |
| Sogage: whip to stats (f1178–1206) | 0.97 s | 1,430 px | 62 / 29 (whip, lands fast) | 6% |
| Zeda: pan between cards (f652–690) | 1.3 s | 595 px | 68 / 89 | 6% |
| Zeda: Slack → Zeda slide (f876–912) | 1.23 s | 937 px | 77 / 89 | 4.5% |
| Zeda: insight card to card (f1085–1112) | 0.93 s | 473 px | 71 / 62 | 3.5% |
| Zeda: insight card to card (f1150–1190) | 1.37 s | 1,063 px | 83 / 89 | 4.4% |
| Zeda: insight → churn card (f1192–1232) | 1.37 s | 1,134 px | 77 / 95 | 4.7% |
| Zeda: release note drift (f1740–1790) | 1.7 s | 339 px | 92 / 74 | 6% |

**House camera ease:**
- **Standard move:** 0.9–1.5 s, **ease out about 75%, ease in about 90%**: a long, soft landing.
- **Whip / transition:** shorter, with a weaker landing ease (about 30–60%), so the next shot starts already moving.
- **Motion blur:** on, and visible on every peak frame.

**Cursor:**
- Black arrow (Zeda) or slate-blue arrow (Sogage).
- It rides in screen space while the camera follows it ("follow cam").
- It slows into targets and clicks:
  - Sogage: a small squash;
  - Zeda: **six short radiating dashes** burst out on the click.

---

## 3. Element mechanics (how things enter, change and leave)

| Mechanic | Where | Exactly how |
|---|---|---|
| **Badge pop** | Sogage icons, f3–f15 | Diameter 36 → 74 → 103 → 122 → 135 → 140 → **142** → 139 px: about 6 frames to full, about 2% overshoot, settled by f12. No anticipation. |
| **Label slides out from behind its badge** | Sogage icons and logo | After the pop, the badge **slides left** (about 66 px over 8 frames) while the text is revealed from behind it (masked wipe to the right). The pair re-centres as a group. The logo wordmark does the same (f230–242), and **reverses** to leave (f274–286). |
| **Fly-through transition** | Sogage f186–200 | The camera rushes into the centre of the icon ring: the icons balloon past the lens and out of frame, and a white dot at the centre becomes the logo badge. |
| **Orbit assemble** | Sogage f294–318 | Logos fly in from outside the frame (big, near the lens, blurred) and settle into a ring around the logo. Faint concentric "sonar" circles sit behind it. |
| **Scatter with parallax** | Sogage f368–392 | The ring breaks and the camera whips right. Logos drift at different speeds by depth, then each **flies into the feed stack and becomes a post card**. |
| **Card stack inserts** | Sogage f412–490 | Stacked post cards in perspective (back cards narrower). A new card slides into the middle and the stack re-orders. Each card holds real images. |
| **Card expand from a header bar** | Sogage f831–856, f1254–1278 | A thin header strip appears first, then the card's **height grows** downward and the content lines stagger in (about 3–4 frames apart). |
| **Panel cascade** | Sogage f652–690 | The notification panel opens from its header. Items drop in one by one, about 4 frames apart, with the panel height following. |
| **Hover lift** | Sogage f770–790 | The targeted list item scales up about 5%, its shadow grows and it shifts slightly toward the camera before the cursor even arrives. |
| **Element extraction / carry** | Zeda f878–922 | One Slack message **lifts out** of Slack (scale up, shadow). Slack slides away and blurs, the Zeda inbox slides in underneath, and the message **drops into it** as item 1. One object travels between two apps. |
| **Speech ribbons** | Zeda f25–140 | Complaint bubbles shoot out of each logo as a **thin skewed sliver** that snaps open into a rectangle. To change, the bubble collapses back into a sliver and a new one opens. |
| **Liquid morph** | Zeda f955–987 | A UI card shrinks into a **white wobbling blob** that morphs into the lightbulb sticker, and the stroke draws on. |
| **Logo from pieces** | Zeda f405–425, f1844–1860 | The two halves of the mark fly in **rotating** and lock together. The wordmark appears letter by letter (right side first: "o", "a.io", "eda.io"). |
| **3D logo flight** | Zeda f1412–1450 | The Jira diamond tumbles in 3D across the frame with a thin trail line and lands in the breadcrumb slot at UI size. |
| **Spotlight focus** | Zeda f1100–1232 | The camera stops on a card. Its header row turns white and sharp, a 3D emoji **drops in** (scale overshoot), the bars grow, and every other card is dimmed grey and blurred. Then the camera travels to the next card and the focus follows. |
| **Number tick** | Zeda f1311–1371, f1654–1690 | Percentages count up with green ↑ / red ↓ arrows. "$184,686 → $185,000" counts in about 30 frames, easing into the final value. |
| **Chart builds** | Sogage f1306–1550 | Lines draw left to right with the value tag **riding the line's head**. Bars grow in sequence, the donut sweeps and word-cloud words fade in. Each chart starts as the camera's scroll brings it into view. |
| **Line-art write-on** | Sogage f1562–1840 | The stroke draws on (trim path) while the icon rotates from about −30° to 0° and scales down. The needle swings past and settles. Bars draw in sequence, about 6 frames apart, and the bulb rays draw out. |
| **Follow-the-line transition** | Sogage f1610–1790 | An arrow line draws out of one icon and **the camera follows it** to the next icon. No cuts in the outro. |
| **Dive-into-shape match cut** | Sogage f1844–1864 | The camera pushes into the bulb glass until its circle fills the frame, and that circle becomes the logo badge. |
| **CTA** | Both endings | The button rises about 40 px from below with blur and fade (about 8 frames) while the logo lifts to make room. In Zeda it grows from a small square into the pill and the label types on. The cursor clicks, and the URL fades in last. |

---

## 4. Shot list

### Sogage (72.4 s, 30 fps)
| Frames | What happens |
|---|---|
| 1–185 | Problem: badges pop around the blurred ring one by one (about every 4–8 frames), each sliding to reveal its label, with a slow zoom in. |
| 186–200 | Fly-through into the centre, to a dot. |
| 200–290 | Logo: the badge grows, the wordmark slides out, holds, then slides back. |
| 294–364 | The tools orbit-assemble around the logo, with sonar rings. |
| 368–490 | Scatter, then the logos fly into the post stack. The stack shuffles (real game images). |
| 494–598 | Cut to the tilted 3D app. The feed scrolls inside while the cursor drifts to the bell. |
| 598–650 | Camera push about ×3 into the bell. Depth of field softens everything else, then the click. |
| 652–830 | Wide, dimmed app. The notification panel cascades in, an item hover-lifts and the cursor clicks it. |
| 831–1018 | The post card expands from its header. The reply popup comes into focus, "@Melisa pls take a look" types out and Reply is clicked. |
| 1020–1120 | The label menu opens and "Product features" is chosen. The card flies back into the feed. |
| 1105–1210 | The camera travels to the sidebar, clicks Analytics and whips to the stats. |
| 1210–1300 | Header menu: Summarization. The modal grows from its header and a button is clicked. |
| 1302–1558 | Wide dashboard, slowly scrolling, with the charts building in sequence. |
| 1562–1840 | Line-art value icons, chained by the follow-the-line camera: Game Community, Productivity, Scale Up Engagement, Actionable Insights. |
| 1844–1924 | Dive into the bulb, then the logo build. |
| 1926–2173 | CTA rise, cursor click, then the URL. |

### Zeda (69.5 s, 29.97 fps)
| Frames | What happens |
|---|---|
| 1–200 | Problem: **live video of a customer** in a circle. Tool logos orbit her, and complaint ribbons shoot out and swap. |
| 199–231 | The ring spins and collapses to a dot. A tile cloud flies in from depth. |
| 231–400 | Slow dolly back through 3D logo tiles. The inbox counter ticks 0 → 7. |
| 393–510 | The cloud collapses, the logo halves lock together, the wordmark types on, then the logo lifts out of frame. |
| 510–780 | One continuous camera journey across a canvas of simplified tool UIs. Each card arrives with its brand tile popping onto a corner; the camera then pulls back to show them all together. |
| 781–930 | Slack window: a message lifts out, travels and drops into the Zeda inbox. |
| 955–1068 | The inbox melts into a blob, which becomes the lightbulb sticker over the plexus background. |
| 1072–1240 | Insight cards. The spotlight goes card to card with 3D emoji, then the "Analyse further" click burst. |
| 1242–1400 | A table rises, the camera pushes in and the numbers tick. |
| 1404–1575 | The Jira diamond flies in, then the prioritisation table builds. |
| 1577–1720 | Roadmap: hover, spotlight dim, the card expands and the revenue counts up. |
| 1723–1840 | Release note. Publish is clicked, an integrations popover grows from the button, then the page falls away. |
| 1844–2081 | Logo assemble, the CTA grows and types on, then hold. |

---

## 5. What this means for Markpedia
- **Imagery:** use real pictures and video inside shapes:
  - a supplier or factory clip in a circle (like Zeda's opener);
  - product photos in cards;
  - port and container footage in a thumbnail;
  - real buyer and supplier avatar photos.
- **Logos:** wherever a real tool or service is meant, use its real logo: WeChat, WeChat Pay, Alipay, UnionPay, the Markpedia mark. Don't use generic symbols.
- **Emotion:** carry it with **3D object renders** (a container, a battery, a money bag, a handshake) popped onto UI rows.
- **Value statements:** use **line art with light inside**, in Markpedia navy and red glows, chained by a follow-the-line camera.
- **Depth:** every scene in 3D space: a tilted app layer, depth of field, a tint wash on the out-of-focus layers, and parallax tile clouds.
- **Camera:** always moving.
  - A constant slow push on every shot.
  - Moves of 0.9–1.5 s at about 75 / 90.
  - Whips with weak landings into the next shot.
  - No hard cuts inside a section.
- **Continuity mechanics:** one object carried between scenes (extraction and drop), a card expanding from its header, and a dive into a shape that becomes the next shape.
