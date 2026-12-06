# Markpedia supplier film: storyboard for Parts 2–6 (21.37 s → 86.2 s)

**Approach.** Inspired by the Sogage and Zeda films; this is not a reskin. Every voiceover line gets one visual that *means* the line, and on-screen text is at most a two-word label. Real Markpedia UI appears only when it proves a point, and then only the one card or row that matters is sharp: the rest is placeholder bars, blurred and pushed back.

**Who it's for.** Chinese suppliers: the viewer is Foshan Sunrise Solar, not the buyer. Demo data comes from the context pack: LiFePO4 batteries; buyer Amara Nkeng (Nkeng Energy SARL, Douala); hero order MKO-24117, $20,774.20, shipped from Shenzhen.

**Look.**
- Light ground #F4F5F8 with two slow-drifting blobs, pale blue #C9D6F2 and a faint warm red.
- Navy #00244B for lines and icons; accent red #C8102E for the one thing that matters in each shot.
- Line icons all share one stroke weight (about 6 px at 1080p) with rounded caps.
- UI cards are white, radius 24, with a soft long shadow.
- Type is SF Pro Display.

**Motion rules (from the Wix study).**
- **Ease:** about 85% out / 85–90% in, with long braking tails. Nothing stops dead; settled elements keep drifting 1–2 px per frame.
- **Overlap:** the next move starts 4–8 frames before the last one lands.
- **Camera:** a slow, continuous drift (scale +3–5% across a shot). Shots don't cut: the camera pushes into an element and that element becomes the next scene.
- **Cursor:** leans into its travel, lands on the edge of the target, squashes on the click (89%), and the target squashes too (95%).
- **Pop-ins:** scale 85 → 100 with a short overshoot to about 103, opacity over 3 frames, and a blur that clears.
- **Motion blur:** on everywhere.

Times are voiceover seconds, taken from `voiceover/sentence_timings.json`.

---

### Beat 1: Direct connection (21.37–26.0)
*"Markpedia connects verified Chinese suppliers directly with serious African business buyers…"*
- **Opening:** picks up Part 1's problem. A supplier on the left (factory icon) and a buyer on the right (shop icon) sit far apart, with a tangle of grey middlemen dots and crossing lines between them.
- **"connects… directly":** a red line draws straight from factory to shop. The tangle loses its pull: the dots drift down and fade, and the crossing lines slacken and drop.
- **"verified":** the factory turns into a supplier card (logo, "Foshan Sunrise Solar"), and a red tick badge pops onto it.
- **"serious… buyers":** the shop turns into a buyer card ("Nkeng Energy", Douala), and a small briefcase badge pops onto it.

### Beat 2: One marketplace (26.0–31.4)
*"…through an integrated marketplace, making cross-border trade easier."*
- **"integrated marketplace":** the camera pulls back. The two cards were sitting inside a simplified Markpedia marketplace window the whole time. Other supplier tiles fill in around them in a ripple, and the red line becomes a highlight path through the UI.
- **"cross-border… easier":** a dashed border line runs down the middle of the window, then dissolves dash by dash as a product card glides across it.
- **Transition:** the camera pushes into the supplier's product tile.

### Beat 3: Showcase, orders, relationships (31.7–36.6)
*"Showcase your products, receive orders and build long-term business relationships…"*
- **"Showcase":** the battery product card lifts out of the grid onto a soft spotlight. Its photo, price chip and Verified tick build in one after another.
- **"receive orders":**
  - an order notification ("New order · MKO-24117") slides in from the top-right corner and nudges the card;
  - "+1" counters stack up beside it (+1, +2, +3), each with a soft pop.
- **"long-term relationships":** two chat bubbles trade back and forth between Amara and Li Wei, then a "Repeat order" chip appears with a loop arrow that draws itself around it.

### Beat 4: No overseas costs (36.6–41.2)
*"…without investing in overseas offices, sales teams and distribution networks."*
- **The three costs:** three line icons rise one after another: an office building, a group of three people, and a truck with network lines. Each one sits on a tall cost bar.
- **"without":** the bars collapse to zero one after another, each with a soft drop. The icons fade to grey outlines.
- **What stays:** the product card from Beat 3, still sharp in front.

### Beat 5: The gains (41.46–45.77)
*"New customers, new sales opportunities and lower market entry costs."*
- **"New customers":** a simple Africa outline in pale blue. Buyer pins pop in at Douala, Lagos, Abidjan, Kinshasa and Accra, each with a small avatar.
- **"new sales opportunities":** a red growth line draws upward across the map, with a number counting up at its tip.
- **"lower… entry costs":** a short cost bar beside it shrinks, and a down arrow settles under it.
- **Transition:** the camera pushes into the Douala pin, which opens out into the platform card for the next beat.

### Beat 6: One platform (46.07–52.34)
*"Markpedia brings order management, cross-border payments and international logistics together in one platform."*
- **The three tools:** three icon tiles orbit slowly, each one popping in on its word:
  - **"order management":** a clipboard with ticks;
  - **"cross-border payments":** a card with a ¥ → $ swap, and WeChat Pay, Alipay and UnionPay chips fanned out behind it;
  - **"international logistics":** a ship with a route line.
- **"together in one platform":** the orbit tightens and the three tiles snap into the sidebar of one simplified seller dashboard (the Zeda logo-merge move, but into UI).
- **The real UI proof (about 1 s):** the dashboard's hero row MKO-24117 comes forward sharp while the rest blurs back.

### Beat 7: Less complexity, more growth (52.64–57.55)
*"Spend less time managing trade complexities and more time growing your business."*
- **"managing trade complexities":** behind the dashboard, a knot of navy lines tightens and shakes slightly.
- **"Spend less time":** the knot untangles into five clean parallel lines.
- **The hero order moves through its stages:**
  - **Paid:** the status pill turns from grey to green, and "$20,774.20 received" counts up.
  - **Shipped:** a ship glides along a route line from Shenzhen to Douala.
- **"more time growing":** an orders-trend chart draws upward. A small clock face beside it runs slower.

### Beat 8: Who it's for (57.85–64.07)
*"Whether you are a manufacturer, wholesaler or trading company, Markpedia is your channel to the African market."*
- **The three suppliers:** three line icons appear on their words: a factory, a warehouse with boxes, and a globe with a handshake.
- **"your channel":** the three icons each draw a line, and the lines merge into one wide red channel. It flows across the frame into the Africa outline from Beat 5, which lights up softly.

### Beat 9: Your part, our part (64.37–69.2)
*"You focus on providing quality products. We help you connect with new markets."*
- **"quality products":** the battery card comes back with a 5-star review chip and a "Quality" seal that stamps down onto it.
- **"connect with new markets":** red arcs fan out from the card to the five African cities. Each city pin pulses as its arc lands.

### Beat 10: Limited onboarding, free registration (69.5–74.66)
*"We are onboarding a limited number of qualified Chinese suppliers. Registration is free."*
- **"limited number":** a grid of supplier slots fills with ticks; only a few empty slots are left, and they glow red.
- **"qualified":** the newest slot shows Foshan Sunrise Solar, getting its Verified tick.
- **"Registration is free":** a simplified sign-up card (from `/start-selling`). The cursor glides in and clicks "Register", the button squashes, and a red "FREE" tag swings onto the card.

### Beat 11: Contact (74.96–82.26)
*"Visit www.markpedia.com or contact us on WeChat: shunlian16886."*
- **"Visit":** a browser address bar types out www.markpedia.com, with the cursor blinking.
- **"WeChat":** a WeChat card slides in beside it, holding the QR code and the ID shunlian16886.
- **The one exception:** this is the only beat where real text is the hero.

### Beat 12: Logo (82.56–86.2)
*"Markpedia. Your gateway to the African market."*
- Kept as a slot for your logo reveal.
- The background blobs settle and the camera drift slows to a stop under the logo.

---

**Build order:**
1. Beat 6 (it proves the style).
2. Beats 1–2.
3. Beats 3–5.
4. Beats 7–9.
5. Beats 10–11.

Each beat is its own After Effects script: you test it, I fix it, then we move to the next.
