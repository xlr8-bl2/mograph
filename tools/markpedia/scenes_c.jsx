    // ---------------------------------------------------------------- small builders shared by C, D, I
    // width of a string as After Effects sets it (measured once at build time)
    function measureW(comp, str, size, font) {
        var L = TXT(comp, str, { size: size, font: font || VIDEO_FONT, color: COL.ink, name: "measure" }), w = 0;
        try { w = L.sourceRectAtTime(0, false).width; } catch (e) { w = str.length * size * 0.52; }
        L.remove();
        return w;
    }
    // a number that counts from a to b between t0 and t1 (cubic ease out), with thousands separators
    function counter(comp, name, t0, t1, a, b, pre, post, o) {
        var L = TXT(comp, pre + a + post, o);
        L.name = name;
        tdoc(L).expression = "var k = clamp((time - " + fr(t0) + ") / " + Math.max(0.01, fr(t1) - fr(t0)) + ", 0, 1); k = 1 - Math.pow(1 - k, 3);" +
            "var n = Math.round(" + a + " + (" + (b - a) + ") * k), s = String(Math.abs(n)), r = \"\";" +
            "while (s.length > 3) { r = \",\" + s.substr(s.length - 3) + r; s = s.substr(0, s.length - 3); }" +
            "\"" + pre + "\" + s + r + \"" + post + "\";";
        return L;
    }
    // children of a null fade with it (a null's opacity does not reach its children by itself)
    function fadeWithParent(L) { O(L).expression = "var p = thisLayer.parent; p ? value * p.transform.opacity / 100 : value;"; }
    // a typed layer changes colour at t (a Source Text key: same text, new fill)
    function recolour(L, t, hex) {
        var p = tdoc(L), d = p.valueAtTime(fr(t), false);
        d.fillColor = RGB(hex); p.setValueAtTime(fr(t), d);
    }

    // ---------------------------------------------------------------- two pills and a link (Base44 "connect" shot)
    // [mark Markpedia]  (link)  [icon word|]   on night. The left pill is fixed; the right pill grows to the right as its
    // word types (its left edge stays put). The pair is centred for the longest right word.
    // o: { tag, a, b, rightIn, words:[{t, text, base, icon}], per, link:"link"|"swap", dropAt }
    function pairPills(sc, o) {
        var c = groupComp(sc, o.tag + " pills"), L, k, gi, ii, lw, rwMax = 0, LW, RWmax, GAP = 112, X0, rig, lef, rgt, lnk, txtL, txtR, car, wexp, j, tNext, full;
        L = solid(c, COL.night, "night");
        L = glow(c, "edge glow", COL.lblue, 900, 1500, 2080, 540, 220, 70);
        K(O(L), [[o.a, 70], [o.a + 0.48, 0]], EZ.outSoft);
        lw = measureW(c, "Markpedia", 44, VIDEO_FONT);
        for (k = 0; k < o.words.length; k++) { full = (o.words[k].base || "") + o.words[k].text; rwMax = Math.max(rwMax, measureW(c, full, 44, VIDEO_FONT)); }
        LW = 34 + 44 + 16 + lw + 40; RWmax = 34 + 44 + 16 + rwMax + 46;
        X0 = Math.round(CW / 2 - (LW + GAP + RWmax) / 2);

        rig = nul(c, "pills drift (move this)");
        K(S(rig), [[o.a, [100, 100]], [o.b, [103, 103]]], EZ.lin);

        // left pill
        lef = nul(c, "left pill"); parentTo(lef, rig); P(lef).setValue([X0 + LW / 2 - CW / 2, 0]);
        L = box(c, "L pill", LW, 96, 48, COL.band, { stroke: "22385A", sw: 2 }); parentTo(L, lef); P(L).setValue([0, 0]); fadeWithParent(L);
        L = icon(c, "mark", null, "L mark"); parentTo(L, lef); P(L).setValue([-LW / 2 + 34 + 22, 0]); fadeWithParent(L);
        txtL = TXT(c, "Markpedia", { size: 44, color: COL.white, font: VIDEO_FONT, name: "L text" }); parentTo(txtL, lef); P(txtL).setValue([-LW / 2 + 94, 16]); fadeWithParent(txtL);
        K(O(lef), [[o.a, 0], [o.a + 3 / FPS, 100]], EZ.outSoft);
        K(S(lef), [[o.a, [108, 108]], [o.a + 8 / FPS, [100, 100]]], EZ.out);

        // link (rotates in, 0.24 s)
        lnk = SL(c, "link"); gi = addGroup(lnk, "link");
        if (o.link === "swap") {
            pathItem(lnk, gi, [[-18, -7], [18, -7]], false); pathItem(lnk, gi, [[10, -15], [18, -7], [10, 1]], false);
            pathItem(lnk, gi, [[18, 7], [-18, 7]], false); pathItem(lnk, gi, [[-10, -1], [-18, 7], [-10, 15]], false);
        } else {
            rectItem(lnk, gi, 30, 16, 8, -9, 0); rectItem(lnk, gi, 30, 16, 8, 9, 0);
        }
        strokeItem(lnk, gi, COL.pale, 3.2, true);
        parentTo(lnk, rig); P(lnk).setValue([X0 + LW + GAP / 2 - CW / 2, 0]); fadeWithParent(lnk);
        K(R(lnk), [[o.rightIn - 0.1, -90], [o.rightIn + 0.14, 0]], EZ.out);
        K(S(lnk), [[o.rightIn - 0.1, [60, 60]], [o.rightIn + 0.14, [100, 100]]], EZ.out);
        K(O(lnk), [[o.rightIn - 0.1, 0], [o.rightIn - 0.02, 100]], EZ.lin);

        // right pill: its layer origin is the pill's left edge
        txtR = TXT(c, "", { size: 44, color: COL.ink, font: VIDEO_FONT, name: "R text" });
        wexp = "var r = thisComp.layer(\"R text\").sourceRectAtTime(time, false), rw = r.width > 0 ? r.width : 0, W = Math.max(150, 34 + 44 + 16 + rw + 46);";
        rgt = nul(c, "right pill"); parentTo(rgt, rig); P(rgt).setValue([X0 + LW + GAP - CW / 2, 0]);
        // glow border: red and light-blue halves, blurred
        for (k = 0; k < 2; k++) {
            L = SL(c, "R glow " + (k ? "blue" : "red")); gi = addGroup(L, "edge");
            rectItem(L, gi, 100, 100, 50);
            I(L, gi, 1).property("ADBE Vector Rect Size").expression = wexp + "[W + 6, 102];";
            I(L, gi, 1).property("ADBE Vector Rect Position").expression = wexp + "[W / 2, 0];";
            strokeItem(L, gi, k ? COL.lblue : COL.accent, 5);
            ii = trimItem(L, gi);
            I(L, gi, ii).property("ADBE Vector Trim Start").setValue(k ? 50 : 0);
            I(L, gi, ii).property("ADBE Vector Trim End").setValue(k ? 100 : 50);
            blur(L, 9); parentTo(L, rgt); P(L).setValue([0, 0]);
            O(L).expression = "var p = thisLayer.parent, v = 0, i, d; for (i = 1; i <= thisComp.marker.numKeys; i++) { d = time - thisComp.marker.key(i).time; if (d >= 0 && d < 0.32) v = Math.max(v, 100 * (1 - d / 0.32)); } (p ? p.transform.opacity / 100 : 1) * Math.max(v, 22);";
        }
        L = SL(c, "R pill"); gi = addGroup(L, "pill"); rectItem(L, gi, 100, 96, 48); fillItem(L, gi, COL.white);
        I(L, gi, 1).property("ADBE Vector Rect Size").expression = wexp + "[W, 96];";
        I(L, gi, 1).property("ADBE Vector Rect Position").expression = wexp + "[W / 2, 0];";
        parentTo(L, rgt); P(L).setValue([0, 0]); fadeWithParent(L);
        txtR.moveToBeginning(); parentTo(txtR, rgt); P(txtR).setValue([94, 16]); fadeWithParent(txtR);
        car = box(c, "R caret", 3, 46, 0, COL.ink); parentTo(car, rgt);
        P(car).expression = "var r = thisComp.layer(\"R text\").sourceRectAtTime(time, false), rw = r.width > 0 ? r.width : 0; [94 + rw + 6, 0];";
        O(car).expression = "var p = thisLayer.parent;" +
            "var on = (Math.floor(time * 2) % 2 === 0) ? 100 : 0; (p ? p.transform.opacity / 100 : 1) * on;";
        for (k = 0; k < o.words.length; k++) {
            typeOn(txtR, o.words[k].t, o.words[k].base || "", o.words[k].text, o.per);
            try { c.markerProperty.setValueAtTime(fr(o.words[k].t), new MarkerValue(o.words[k].text)); } catch (e) { }
            if (o.words[k].icon) {
                L = icon(c, o.words[k].icon, COL.navy, "R icon " + (k + 1)); parentTo(L, rgt); P(L).setValue([34 + 22, 0]); fadeWithParent(L);
                for (j = k + 1, tNext = o.b; j < o.words.length; j++) if (o.words[j].icon) { tNext = o.words[j].t; break; }
                span(L, o.words[k].t === o.words[0].t ? o.rightIn : o.words[k].t, tNext);
            }
        }
        K(O(rgt), [[o.rightIn, 0], [o.rightIn + 3 / FPS, 100]], EZ.outSoft);
        K(S(rgt), [[o.rightIn, [92, 92]], [o.rightIn + 8 / FPS, [100, 100]]], EZ.out);
        if (o.dropAt !== undefined) {
            K(P(rgt), [[o.dropAt, [X0 + LW + GAP - CW / 2, 0]], [o.b, [X0 + LW + GAP - CW / 2, 150]]], EZ.intoCut);
            K(O(rgt), [[o.dropAt, 100], [o.b, 0]], EZ.intoCut);
        }
        return place(sc, c, o.tag + " pills", o.a, o.b);
    }

    // ----------------------------------------------------------------------------------------------------------------
    // C  41.47-46.07  "New customers, sales opportunities and lower costs ... (free registration)"
    // SaaS bento: the dashboard pops in, then three stat cards pop up from below-left (directional blur, 4 f) on the words.
    function bento(sc, name, label, sub, build) {
        var c = groupComp(sc, "C " + name), L, num;
        L = box(c, "card", 440, 220, 28, COL.white, { stroke: "E1E4EA", sw: 2 });
        L = box(c, "shadow", 440, 220, 28, "000000"); O(L).setValue(14); blur(L, 34); P(L).setValue([960, 556]); L.moveToEnd();
        L = TXT(c, label, { size: 24, color: COL.grey, font: UI_FONT, name: "label" }); P(L).setValue([960 - 190, 540 - 58]);
        L = box(c, "dot", 14, 14, 7, COL.accent); P(L).setValue([960 + 186, 540 - 66]);
        num = build(c);
        P(num).setValue([960 - 190, 540 + 34]);
        L = TXT(c, sub, { size: 17, color: COL.grey, font: UI_FONT, name: "sub" }); P(L).setValue([960 - 190, 540 + 80]);
        return c;
    }
    function sceneC() {
        var sc = scene("C", "New customers, opportunities, lower costs (41.47-46.07)", 41.467, 46.067), c = sc.c, T = sc.T;
        var cam, L, dash, b, k, xs = [-460, 0, 460], defs;
        L = bgSolid(sc, COL.ground, "C ground"); ramp(L, 960, 0, COL.white, 960, CH, COL.pale, false);
        L = glow(c, "C glow", COL.pale, 1600, 700, 960, 1150, 200, 80);
        cam = nul(c, "C camera (move this)");
        settle(cam, 0, 100);
        intoCut(cam, sc.dur, 100);
        dash = card(c, screenComp("s4_seller_dashboard", "C", sc.dur, MK.fScreens), "C dashboard", { r: 22 });
        parentTo(dash, cam); P(dash).setValue([0, -70]); popIn(dash, 0, 76);
        defs = [
            { t: T(41.60), name: "New customers", label: "New customers", sub: "Buyers from 12 African countries",
              build: function (cc) { return counter(cc, "number", T(41.75), T(42.75), 1225, 1231, "", "", { size: 64, color: COL.navy, font: UI_BOLD }); } },
            { t: T(42.98), name: "Sales opportunities", label: "Sales opportunities", sub: "New buyer requests (RFQs)",
              build: function (cc) { return counter(cc, "number", T(43.10), T(43.80), 18, 24, "", " new", { size: 64, color: COL.navy, font: UI_BOLD }); } },
            { t: T(43.86), name: "Market entry cost", label: "Market entry cost", sub: "Free registration · No upfront signup costs",
              build: function (cc) {
                  // the count lands on $0 and turns red: a red copy of the counter takes over on the last frame
                  var n = counter(cc, "number", T(44.00), T(44.90), 48000, 0, "$", "", { size: 64, color: COL.navy, font: UI_BOLD }), r = counter(cc, "number (red)", T(44.00), T(44.90), 48000, 0, "$", "", { size: 64, color: COL.accent, font: UI_BOLD });
                  P(r).setValue([960 - 190, 540 + 34]); span(r, T(44.90), sc.dur); return n; } }
        ];
        for (k = 0; k < 3; k++) {
            b = c.layers.add(bento(sc, defs[k].name, defs[k].label, defs[k].sub, defs[k].build));
            b.name = "C card " + defs[k].name; b.collapseTransformation = true; b.motionBlur = true;
            parentTo(b, cam); span(b, defs[k].t, sc.dur);
            bentoPop(b, defs[k].t, xs[k], 250, 100);
        }
        marker(cam, T(41.60), "customers"); marker(cam, T(42.98), "opportunities"); marker(cam, T(43.86), "lower"); marker(cam, T(44.70), "costs");
        return sc;
    }

    // ----------------------------------------------------------------------------------------------------------------
    // D  46.07-52.63  "Markpedia manages orders, cross-border payments and international logistics, all together"
    // D1 (Base44 connect shot): [Markpedia] -link- [word|], words typed on the voice, the right pill drops into the cut.
    // D2 (Base44 f778-799): windows nested inside windows; the camera dives through them at a constant zoom speed and the
    //    last one opens to full frame.
    function sceneD() {
        var sc = scene("D", "Markpedia manages orders, payments, logistics (46.07-52.63)", 46.067, 52.633), c = sc.c, T = sc.T;
        var CUT2 = T(50.667), r = 0.55, keys = ["s4_seller_orders", "s4_seller_payments", "s4_order_dispatched", "s4_seller_order_details"], k, L, Z, wins = [], s0 = 70, tz1 = T(51.30), last;
        pairPills(sc, {
            tag: "D1", a: 0, b: CUT2, rightIn: T(46.40), per: 0.045, link: "link", dropAt: CUT2 - 0.22,
            words: [{ t: T(47.08), text: "Order management", icon: "orders" }, { t: T(48.34), text: "Cross-border payments", icon: "card" }, { t: T(49.62), text: "International logistics", icon: "globe" }]
        });
        // D2
        L = bgSolid(sc, COL.night, "D2 night", CUT2, sc.dur);
        Z = nul(c, "D2 zoom (scale by expression)"); span(Z, CUT2, sc.dur);
        S(Z).expression = "var k = clamp((time - " + fr(CUT2) + ") / " + (fr(tz1) - fr(CUT2)) + ", 0, 1); k = k * k * (3 - 2 * k);" +
            "var s = 100 * Math.pow(1 / " + r + ", 3 * k); [s, s];";
        for (k = 0; k < keys.length; k++) {
            L = card(c, screenComp(keys[k], "D2", sc.dur, MK.fScreens), "D2 window " + (k + 1) + " " + keys[k], { r: 22 });
            parentTo(L, Z); P(L).setValue([0, 0]);
            span(L, CUT2 + k * 0.14, k < keys.length - 1 ? T(51.62) : sc.dur);
            popIn(L, CUT2 + k * 0.14, s0 * Math.pow(r, k), { blur: k ? 18 : 30 });
            wins.push(L);
        }
        last = wins[wins.length - 1];
        K(S(last), [[tz1, [s0 * Math.pow(r, 3), s0 * Math.pow(r, 3)]], [T(51.62), [100 * Math.pow(r, 3), 100 * Math.pow(r, 3)]]], EZ.out);
        intoCut(last, sc.dur, 100 * Math.pow(r, 3), 1.05);
        marker(Z, CUT2, "together");
        return sc;
    }
