    // ================================================================== scenes
    // A scene is a comp that starts at its first cut. T() turns voiceover seconds into the scene's own seconds.
    // cut times snap to whole frames, so every scene starts and ends on a frame of the master
    function scene(code, title, t0, t1) {
        var a = fr(t0), b = fr(t1), c = newComp(code + "  " + title, b - a, MK.fScenes);
        MK.scenes.push({ comp: c, t0: a, t1: b });
        return { c: c, t0: a, t1: b, dur: c.duration, T: function (t) { return t - a; } };
    }
    function bgSolid(sc, hex, name, a, b) { var L = solid(sc.c, hex, name); span(L, a === undefined ? 0 : a, b === undefined ? sc.dur : b); return L; }
    // a comp that runs on the scene's clock (for groups that fade or move as one)
    function groupComp(sc, name) { return newComp(name, sc.dur, MK.fParts); }
    function place(sc, comp, name, a, b) { var L = sc.c.layers.add(comp); L.name = name; span(L, a, b); return L; }

    // TextFlow phrase timed to the voice. plan = TextFlow word plan ("W0/0.28 W0.21/0.28" = word starts after `start`).
    function tfPhrase(comp, raw, sel, plan, start, end, o, y, px) {
        var Sx = TF.compose(sel), k, SAME = { depth: 0, drift: 0, tilt: 0, endScale: 100, grow: 0, push: 0 }, res, L, pos, i, v;
        for (k in SAME) Sx[k] = SAME[k];
        Sx.plan = plan; Sx.size = px / o.size; Sx.settle = Sx.startScale !== 100 ? 1 : 0;
        o.forceEnd = end;
        try { res = TF.buildPhrase(comp, raw, Sx, o, start); } finally { o.forceEnd = null; }
        L = res.layer; MK.warn = MK.warn.concat(res.warnings);
        if (L.outPoint > comp.duration) L.outPoint = comp.duration;   // a line that holds to the end of its scene
        pos = P(L);
        if (pos.numKeys === 0) { v = pos.value; pos.setValue([v[0], y].concat(v.length > 2 ? [v[2]] : [])); }
        else for (i = 1; i <= pos.numKeys; i++) { v = pos.keyValue(i).slice(0); v[1] += y - CH / 2; pos.setValueAtKey(i, v); }
        return L;
    }
    function tfOpts(colors) {
        var o = defaultOpts();
        o.font = VIDEO_FONT[0]; o.depth = false; o.background = false; o.overlap = 0;
        if (colors) o.colors = colors;
        return o;
    }

    // ----------------------------------------------------------------------------------------------------------------
    // A  21.47-31.73  "Markpedia connects verified Chinese suppliers directly with serious African business buyers
    //                 through an integrated marketplace, making cross-border trade easier."
    // Base44 0:04.8-0:10.4: logo on cream (static, eases up into the cut) -> prompt on the dot grid (continues the
    // upward move) -> click -> CC Ball Action colour field -> the result appears in the dots -> mosaic -> clean ->
    // shrinks to a card -> slides right while the conversation appears on the left.
    function sceneA() {
        var sc = scene("A", "Markpedia connects (21.47-31.73)", 21.467, 31.733), c = sc.c, T = sc.T;
        var CUT = 22.80, CLICK = 25.44, D = T(CLICK), SLIDE = 29.15;
        var L, n, g, i, sz, gi, ii, fieldC, colC, promptC, scr, ctrl, mos, clean, x, y, k, t, ln3, tEnd, btn;

        // ---------- A1: logo shot (cream like the end of Part 1, glow drifting bottom-left, logo still, then eases up)
        bgSolid(sc, COL.p1bg, "A1 cream", 0, T(CUT));
        L = glow(c, "A1 glow", COL.lblue, 1300, 900, 250, 1060, 230, 60); span(L, 0, T(CUT));
        K(P(L), [[0, [250, 1060]], [T(CUT), [430, 990]]], EZ.lin);
        K(I(L, 1, 2).property("ADBE Vector Fill Color"), [[0, RGB(COL.lblue)], [T(CUT), RGB(COL.pale)]], EZ.lin);
        n = nul(c, "A1 logo (move this)"); span(n, 0, T(CUT));
        k = 0.8;  // 698 logo units -> 558 px wide
        L = logoPart(c, "icon", COL.red, k); parentTo(L, n); P(L).setValue(logoCentreOffset("icon", k)); span(L, 0, T(CUT));
        L = logoPart(c, "word", COL.navy, k); parentTo(L, n); P(L).setValue(logoCentreOffset("word", k)); span(L, 0, T(CUT));
        // Base44 f148-151: 3, 6, 11 px at 720p before the cut (ease in) = 4.5, 9, 16.5 px here
        K(P(n), [[T(CUT) - 5 / FPS, [CW / 2, CH / 2]], [T(CUT), [CW / 2, CH / 2 - 26]]], EZ.intoCut);

        // ---------- A2: the colour field precomp (inside: grey base, white specks, colour blob, result screen)
        bgSolid(sc, "EEF0F4", "A2 light gaps between dots", T(CUT), sc.dur);
        scr = screenComp("s3_buyer_search", "A result", sc.dur, MK.fScreens);

        colC = groupComp(sc, "A2 colour churn");
        solid(colC, COL.accent, "first colour (button red)");
        L = solid(colC, COL.white, "churn");
        i = fxAdd(L, "ADBE Fractal Noise");
        fset(L, i, ["Noise Type", "ADBE Fractal Noise-0002"], 3);
        fset(L, i, ["Contrast", "ADBE Fractal Noise-0004"], 170);
        try { fx(L, i).property("Transform").property("Scale").setValue(520); } catch (e1) { fset(L, i, ["Scale"], 520); }
        try { fp(L, i, ["Evolution"]).expression = "time * 420"; } catch (e2) { }
        g = fxAdd(L, "ADBE Tritone");
        fset(L, g, ["Highlights", "ADBE Tritone-0001"], RGB(COL.cream));
        fset(L, g, ["Midtones", "ADBE Tritone-0002"], RGB(COL.lblue));
        fset(L, g, ["Shadows", "ADBE Tritone-0003"], RGB(COL.accent));
        // Base44: orange only until +20f, then teal/pink blobs churn in (f196-210)
        mv(O(L), D + 0.80, 0, D + 1.30, 100, EZ.inout);

        fieldC = groupComp(sc, "A2 dot field (CC Ball Action source)");
        solid(fieldC, "DFE2EA", "grey base");
        L = solid(fieldC, "000000", "white specks");
        i = fxAdd(L, "ADBE Fractal Noise");
        fset(L, i, ["Noise Type", "ADBE Fractal Noise-0002"], 1);
        fset(L, i, ["Contrast", "ADBE Fractal Noise-0004"], 420);
        try { fx(L, i).property("Transform").property("Scale").setValue(55); } catch (e3) { fset(L, i, ["Scale"], 55); }
        try { fp(L, i, ["Evolution"]).expression = "time * 300"; } catch (e4) { }
        // sparse white dots that grow in number until the click (Base44 f152-176)
        K(fp(L, i, ["Brightness", "ADBE Fractal Noise-0005"]), [[T(CUT), -185], [D, -140]], EZ.lin);
        L.blendingMode = BlendingMode.SCREEN;
        // the colour: a blob from the send button with a noisy edge, wide first (reaches the left edge in 8 f) then tall
        L = fieldC.layers.add(colC); L.name = "colour blob";
        g = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        g = L.property("ADBE Mask Parade").property(1);
        g.property("ADBE Mask Feather").setValue([40, 40]);
        K(g.property("ADBE Mask Shape"), [
            [D + 0.10, rrShape(1395, 612, 30, 24, 12)],
            [D + 0.36, rrShape(1120, 640, 2700, 430, 215)],
            [D + 0.80, rrShape(960, 560, 5400, 2900, 1450)]
        ], EZ.inout);
        i = fxAdd(L, "ADBE Roughen Edges");
        fset(L, i, ["Border", "ADBE Roughen Edges-0002"], 140);
        fset(L, i, ["Scale", "ADBE Roughen Edges-0006"], 280);
        try { fp(L, i, ["Evolution"]).expression = "time * 240"; } catch (e5) { }
        // the result takes over the dots at +1.68 s (Base44 f218-220)
        L = fieldC.layers.add(scr); L.name = "result in the dots";
        mv(O(L), D + 1.68, 0, D + 1.80, 100, EZ.lin);

        L = place(sc, fieldC, "A2 dots (CC Ball Action)", T(CUT), D + 1.80);
        i = fxAdd(L, "CC Ball Action");
        fset(L, i, ["Scatter"], 0);
        fset(L, i, ["Grid Spacing"], 37);    // 24.4 px at 1276 wide = 36.7 px at 1920
        fset(L, i, ["Instability State"], 0);
        K(fp(L, i, ["Ball Size"]), [[T(CUT), 78], [D + 1.68, 78], [D + 1.80, 94]], EZ.lin);

        // ---------- the prompt card (its own comp so it moves and fades as one)
        promptC = groupComp(sc, "A2 prompt card");
        L = box(promptC, "card shadow", 996, 292, 36, "000000"); P(L).setValue([960, 540 + 18]); O(L).setValue(10); blur(L, 40);
        L = box(promptC, "card", 996, 292, 36, COL.white, { fo: 96 }); P(L).setValue([960, 540]);
        x = 960 - 498 + 44;
        L = TXT(promptC, "Find verified Chinese suppliers of 48V 200Ah LiFePO4 solar", { size: 28, color: COL.ink, name: "line 1" }); P(L).setValue([x, 540 - 146 + 62]);
        L = TXT(promptC, "batteries for Nkeng Energy SARL in Douala, with secure", { size: 28, color: COL.ink, name: "line 2" }); P(L).setValue([x, 540 - 146 + 104]);
        ln3 = TXT(promptC, "", { size: 28, color: COL.ink, name: "line 3 (typed)" }); P(ln3).setValue([x, 540 - 146 + 146]);
        tEnd = typeOn(ln3, T(CUT) + 0.10, "", "cross-border payment and shipping to Cameroon.", 0.05);
        L = box(promptC, "caret", 2.5, 32, 0, COL.ink);
        P(L).expression = "var L = thisComp.layer(\"line 3 (typed)\"), r = L.sourceRectAtTime(time, false); [L.transform.position[0] + r.left + r.width + 4, L.transform.position[1] - 10];";
        O(L).expression = "var e = " + fr(tEnd) + "; time < e ? 100 : (Math.floor((time - e) / 0.5) % 2 ? 0 : 100);";
        // bottom row: + and globe (grey), send button (navy -> red after the click, like Base44's dark -> orange)
        L = SL(promptC, "plus"); gi = addGroup(L, "+"); pathItem(L, gi, [[-9, 0], [9, 0]], false); pathItem(L, gi, [[0, -9], [0, 9]], false); strokeItem(L, gi, COL.grey, 2.4, true); P(L).setValue([x + 8, 540 + 93]);
        L = SL(promptC, "globe"); gi = addGroup(L, "o"); ellItem(L, gi, 20, 20); ellItem(L, gi, 9, 20); pathItem(L, gi, [[-10, 0], [10, 0]], false); strokeItem(L, gi, COL.grey, 2, true); P(L).setValue([x + 52, 540 + 93]);
        btn = SL(promptC, "send"); gi = addGroup(btn, "btn"); ellItem(btn, gi, 56, 56); ii = fillItem(btn, gi, COL.navy);
        steps(I(btn, gi, ii).property("ADBE Vector Fill Color"), [[0, RGB(COL.navy)], [D + 0.12, RGB(COL.accent)]]);
        gi = addGroup(btn, "arrow"); pathItem(btn, gi, [[0, 11], [0, -11]], false); pathItem(btn, gi, [[-8, -3], [0, -11], [8, -3]], false); strokeItem(btn, gi, COL.white, 3, true);
        P(btn).setValue([960 + 498 - 60, 540 + 93]);
        K(S(btn), [[D, [100, 100]], [D + 2 / FPS, [88, 88]], [D + 6 / FPS, [100, 100]]], EZ.outSoft);
        L = cursor(promptC, "cursor", 130);
        span(L, D - 0.36, sc.dur);
        cursorMove(L, D - 0.36, [1580, 840], D - 0.12, [960 + 498 - 54, 540 + 100]);
        click(L, D, 130);
        L = place(sc, promptC, "A2 prompt card", T(CUT), D + 1.06);
        // continues the logo's upward move across the cut (ease out), Base44 f152+
        mv(P(L), T(CUT), [CW / 2, CH / 2 + 34], T(CUT) + 0.45, [CW / 2, CH / 2], EZ.fromCut);
        // swallowed by the colour as it reaches it (Base44 f196-201)
        mv(O(L), D + 0.84, 100, D + 1.04, 0, EZ.inout);
        i = blur(L, 0); mv(blurProp(L, i), D + 0.84, 0, D + 1.04, 18, EZ.inout);

        // ---------- the result: mosaic squares, then clean, scaling to a card (one controller)
        ctrl = nul(c, "A2 result card (move this)"); span(ctrl, D + 1.80, sc.dur);
        // Base44 f220-232: 100 -> 80.5 %, per frame .96 .885 .853 .84 .83 .823 ... (90 % done in 4 f)
        K(S(ctrl), [[D + 1.76, [100, 100], null, 22], [D + 2.24, [80.5, 80.5], 85, null], [SLIDE - sc.t0, [80.5, 80.5], null, 62], [SLIDE - sc.t0 + 0.52, [62, 62], 78, null]], EZ.out);
        K(P(ctrl), [[SLIDE - sc.t0, [960, 540], null, 62], [SLIDE - sc.t0 + 0.52, [1269, 472], 78, null]], EZ.inout);
        mos = card(c, scr, "A2 result (mosaic)", { shadow: false, r: 22 }); parentTo(mos, ctrl); P(mos).setValue([0, 0]); span(mos, D + 1.80, D + 2.08);
        i = fxAdd(mos, "ADBE Mosaic");
        fset(mos, i, ["Sharp Colors", "ADBE Mosaic-0003"], 1);
        // Base44 f221-227: blocks 24, 24, 20, 16, 12, 8, 4 px at 720p, one per frame (25 fps); clean at f228
        sz = [36, 36, 30, 24, 18, 12, 6];
        var hb = [], vb = [];
        for (k = 0; k < sz.length; k++) { t = D + 1.80 + k * 0.04; hb.push([t, Math.round(CW / sz[k])]); vb.push([t, Math.round(CH / sz[k])]); }
        steps(fp(mos, i, ["Horizontal Blocks", "ADBE Mosaic-0001"]), hb);
        steps(fp(mos, i, ["Vertical Blocks", "ADBE Mosaic-0002"]), vb);
        clean = card(c, scr, "A2 result", { r: 22 }); parentTo(clean, ctrl); P(clean).setValue([0, 0]); span(clean, D + 2.08, sc.dur);

        // ---------- the conversation on the left (appears as the card slides, Base44 f243+)
        t = SLIDE - sc.t0 + 0.16;
        L = TXT(c, "Amara Nkeng  ·  Nkeng Energy SARL", { size: 17, color: COL.grey, just: "R", name: "chat buyer name" }); span(L, t, sc.dur); riseIn(L, t, 600, 356);
        L = box(c, "chat buyer bubble", 470, 92, 24, "E9EAEE"); span(L, t, sc.dur); riseIn(L, t, 365, 420);
        L = TXT(c, "Hi! I need 20 units of 48V 200Ah", { size: 22, color: COL.ink, name: "chat buyer 1" }); span(L, t, sc.dur); riseIn(L, t, 152, 413);
        L = TXT(c, "LiFePO4 batteries for Douala.", { size: 22, color: COL.ink, name: "chat buyer 2" }); span(L, t, sc.dur); riseIn(L, t, 152, 443);
        L = TXT(c, "Foshan Sunrise Solar Co., Ltd.", { size: 20, color: COL.ink, font: UI_BOLD, name: "chat supplier" }); span(L, t + 0.14, sc.dur); riseIn(L, t + 0.14, 60, 526);
        L = box(c, "chat verified chip", 92, 26, 13, COL.accent); span(L, t + 0.2, sc.dur); riseIn(L, t + 0.2, 106, 556);
        L = TXT(c, "Verified", { size: 15, color: COL.white, font: UI_BOLD, just: "C", name: "chat verified" }); span(L, t + 0.2, sc.dur); riseIn(L, t + 0.2, 106, 561);
        y = [606, 638, 670];
        var lines = ["Hello Amara, 20 units are in stock.", "We ship from Shenzhen in 15 days,", "with secure payment on Markpedia."];
        for (k = 0; k < 3; k++) { L = TXT(c, lines[k], { size: 22, color: COL.ink, name: "chat reply " + (k + 1) }); span(L, t + 0.26 + k * 0.07, sc.dur); riseIn(L, t + 0.26 + k * 0.07, 60, y[k]); }
        L = box(c, "chat reply box", 540, 96, 26, COL.white, { stroke: "E1E4EA", sw: 2 }); span(L, t + 0.08, sc.dur); riseIn(L, t + 0.08, 330, 880);
        L = TXT(c, "Reply to Amara…", { size: 20, color: COL.grey, name: "chat reply placeholder" }); span(L, t + 0.08, sc.dur); riseIn(L, t + 0.08, 86, 887);
        L = box(c, "chat send", 44, 44, 22, COL.accent); span(L, t + 0.08, sc.dur); riseIn(L, t + 0.08, 566, 880);

        marker(clean, D, "click: African (25.44)");
        marker(clean, 27.46 - sc.t0, "clean: integrated marketplace");
        return sc;
    }
