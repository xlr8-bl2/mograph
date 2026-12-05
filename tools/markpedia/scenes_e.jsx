    // ----------------------------------------------------------------------------------------------------------------
    // E  52.63-57.87  "Spend less time managing trade complexities and more time growing your business."
    // Part 1's own kinetic type (TextFlow), same font, size and colours, so the video feels like one piece.
    function sceneE() {
        var sc = scene("E", "Spend less time, more time growing (52.63-57.87)", 52.633, 57.867), c = sc.c, T = sc.T, L, o = tfOpts(null);
        bgSolid(sc, COL.p1bg, "E cream");
        L = glow(c, "E blue blob", "2563D8", 1100, 800, 1500, 980, 260, 22);
        K(P(L), [[0, [1500, 980]], [sc.dur, [1240, 900]]], EZ.lin);
        tfPhrase(c, "Spend less time", { look: "rise" }, "W0 W0.21 W0.41", T(52.67), T(53.36), o, 540, 90);
        tfPhrase(c, "managing {trade complexities}", { arrive: "slideup", leave: "smear", colour: "bluedark" }, "W0 W0.50 W0.95", T(53.38), T(55.30), o, 540, 90);
        tfPhrase(c, "more time growing", { look: "rise" }, "W0 W0.18 W0.56", T(55.42), T(56.28), o, 540, 90);
        tfPhrase(c, "{your business.}", { look: "push" }, "W0 W0.18", T(56.30), T(57.82), o, 540, 90);
        return sc;
    }

    // ----------------------------------------------------------------------------------------------------------------
    // F  57.87-64.37  "Whether you are a manufacturer, wholesaler or trading company, Markpedia ..."
    // F1 (Base44 giant typing band): one huge line types on a dark band; the camera pans so the caret stays at x 1300.
    // F2: the Markpedia home page; the cursor clicks the search bar and types.
    function sceneF() {
        var sc = scene("F", "Whether you are a ... (57.87-64.37)", 57.867, 64.367), c = sc.c, T = sc.T;
        var CUT2 = T(61.733), L, k, txt, car, base = "Whether you are a ", scr, cd, bg, cur;
        bgSolid(sc, COL.night, "F night");
        L = box(c, "F1 band", CW, 476, 0, COL.band); span(L, 0, CUT2);
        for (k = 0; k < 2; k++) { L = box(c, "F1 hairline " + (k + 1), CW, 2, 0, COL.hair); P(L).setValue([CW / 2, k ? 778 : 302]); O(L).setValue(30); span(L, 0, CUT2); }
        txt = TXT(c, "", { size: 180, color: COL.white, font: VIDEO_FONT, name: "F1 giant line" }); span(txt, 0, CUT2);
        // keep the end of the line at x 1300 once it is long enough (smoothed over 5 samples like a camera)
        P(txt).expression = "function tx(t) { var r = sourceRectAtTime(t, false); return Math.min(160, 1300 - (r.left + r.width)); }" +
            "var s = 0, i; for (i = 0; i < 5; i++) s += tx(Math.max(inPoint, time - i * 0.033)); [s / 5, 605];";
        typeOn(txt, T(57.87), "", base, 0.035);
        typeOn(txt, T(58.64), base, "manufacturer", 0.05);
        typeOn(txt, T(59.80), base, "wholesaler", 0.05);
        typeOn(txt, T(60.54), base, "trading company", 0.05);
        car = box(c, "F1 caret", 7, 190, 0, COL.accent); span(car, 0, CUT2);
        P(car).expression = "var L = thisComp.layer(\"F1 giant line\"), r = L.sourceRectAtTime(time, false), p = L.transform.position; [p[0] + r.left + r.width + 16, 541];";
        O(car).expression = "(time > " + fr(T(61.30)) + " && Math.floor(time * 2.5) % 2 === 1) ? 0 : 100;";
        marker(txt, T(58.64), "manufacturer"); marker(txt, T(59.80), "wholesaler"); marker(txt, T(60.54), "trading company");

        // F2: home page over its own blurred copy, push to the search bar, click, type
        scr = screenComp("s2_home", "F2", sc.dur, MK.fScreens);
        L = box(scr, "search cover", 162, 22, 0, COL.white); P(L).setValue([720, 106]); span(L, T(62.44), sc.dur);
        L = TXT(scr, "", { size: 16, color: COL.ink, name: "search typed" }); P(L).setValue([643, 111]); span(L, T(62.44), sc.dur);
        typeOn(L, T(62.58), "", "LiFePO4 solar battery", 0.05);
        L = box(scr, "search caret", 1.5, 18, 0, COL.ink); span(L, T(62.44), sc.dur);
        P(L).expression = "var r = thisComp.layer(\"search typed\").sourceRectAtTime(time, false); [643 + (r.width > 0 ? r.left + r.width + 2 : 0), 105];";
        O(L).expression = "(Math.floor(time * 2.5) % 2 === 0) ? 100 : 0;";
        cur = cursor(scr, "cursor", 110); span(cur, T(61.95), sc.dur);
        cursorMove(cur, T(61.95), [1100, 420], T(62.34), [760, 108]);
        click(cur, T(62.40), 110);
        bg = c.layers.add(scr); bg.name = "F2 blurred copy"; span(bg, CUT2, sc.dur); S(bg).setValue([118, 118]); O(bg).setValue(32); blur(bg, 60);
        cd = card(c, scr, "F2 home", { r: 22 }); span(cd, CUT2, sc.dur);
        popIn(cd, CUT2, 82);
        // push to the search bar (anchor moves to the bar, the bar ends up at the centre)
        K(A(cd), [[T(62.0), [CW / 2, CH / 2]], [T(62.45), [950, 140]]], EZ.inout);
        K(S(cd), [[T(62.0), [82, 82]], [T(62.45), [150, 150]]], EZ.inout);
        intoCut(cd, sc.dur, 150, 1.04);
        marker(cd, T(62.58), "type: LiFePO4 solar battery");
        return sc;
    }

    // ----------------------------------------------------------------------------------------------------------------
    // G  64.37-69.50  "You find quality products ... connect with qualified buyers"
    // Wide product page pops in -> macro cut onto the product -> glass sweep to "Sell on Markpedia".
    function sceneG() {
        var sc = scene("G", "Quality products, sell on Markpedia (64.37-69.50)", 64.367, 69.5), c = sc.c, T = sc.T;
        var MAC = T(65.633), SW = T(66.967), L, prod, mac, sell, gl, i, sp;
        L = bgSolid(sc, COL.ground, "G ground"); ramp(L, 960, 0, COL.white, 960, CH, COL.pale, false);
        prod = screenComp("s3_buyer_product", "G", sc.dur, MK.fScreens);
        L = card(c, prod, "G1 product (wide)", { r: 22 }); span(L, 0, MAC);
        popIn(L, 0, 84); intoCut(L, MAC, 84, 1.04);
        // the incoming page sits UNDER the macro shot; the macro shot is wiped away along the glass panel
        sell = card(c, screenComp("s6_sell_on_markpedia", "G", sc.dur, MK.fScreens), "G3 sell on Markpedia", { r: 22, shadow: false });
        span(sell, SW, sc.dur);
        sp = 118; S(sell).setValue([sp, sp]); P(sell).setValue(aimAt([960, 340], [960, 540], sp));
        settle(sell, SW + 0.2, sp, 1.03, 0.5); intoCut(sell, sc.dur, sp, 1.04);
        mac = card(c, prod, "G2 product macro", { r: 0, shadow: false }); span(mac, MAC, SW + 0.42);
        S(mac).setValue([260, 260]); P(mac).setValue(aimAt([489, 428], [960, 540], 260));
        settle(mac, MAC, 260, 1.03, 0.36);
        // If the wipe runs the wrong way in your version, set Wipe Angle to 135.
        i = fxAdd(mac, "ADBE Linear Wipe");
        fset(mac, i, ["Wipe Angle", "ADBE Linear Wipe-0002"], 315);
        fset(mac, i, ["Feather", "ADBE Linear Wipe-0003"], 60);
        K(fp(mac, i, ["Transition Completion", "ADBE Linear Wipe-0001"]), [[SW, 0], [SW + 0.40, 100]], EZ.inout);
        // glass panel riding the wipe edge, bottom-right to top-left
        gl = box(c, "G glass panel", 760, 2000, 80, COL.white, { stroke: COL.white, sw: 3, fo: 22 });
        span(gl, SW - 0.02, SW + 0.44); R(gl).setValue(-45); blur(gl, 5);
        K(P(gl), [[SW - 0.02, [2500, 1700]], [SW + 0.42, [-600, -620]]], EZ.inout);
        K(O(gl), [[SW - 0.02, 0], [SW + 0.06, 100], [SW + 0.34, 100], [SW + 0.44, 0]], EZ.lin);
        marker(sell, T(66.967), "sweep"); marker(mac, T(65.64), "quality");
        return sc;
    }

    // ----------------------------------------------------------------------------------------------------------------
    // H  69.50-74.97  "We verify your company ... Registration is free."
    // Start-selling form: push to the company-name field, click (red ring draws on), the name types. Then the form blurs
    // under a white veil and "Registration is free." types in Part 1's style.
    function sceneH() {
        var sc = scene("H", "Register, registration is free (69.50-74.97)", 69.5, 74.967), c = sc.c, T = sc.T;
        var H2 = T(73.333), scr, cd, L, gi, ii, cur, o, i;
        bgSolid(sc, COL.ground, "H ground");
        scr = screenComp("s6_start_selling", "H", sc.dur, MK.fScreens);
        L = SL(scr, "ring company name"); gi = addGroup(L, "ring"); rectItem(L, gi, 372, 46, 12); strokeItem(L, gi, COL.accent, 2); ii = trimItem(L, gi);
        P(L).setValue([1440, 449]); span(L, T(70.10), sc.dur);
        K(I(L, gi, ii).property("ADBE Vector Trim End"), [[T(70.10), 0], [T(70.10) + 0.4, 100]], EZ.out);
        L = box(scr, "placeholder cover", 320, 24, 0, COL.white); P(L).setValue([1426, 449.5]); span(L, T(70.14), sc.dur);
        L = TXT(scr, "", { size: 15.5, color: COL.ink, name: "company typed" }); P(L).setValue([1272, 454]); span(L, T(70.14), sc.dur);
        typeOn(L, T(70.28), "", "Foshan Sunrise Solar Co., Ltd.", 0.05);
        cur = cursor(scr, "cursor", 110); span(cur, T(69.75), sc.dur);
        cursorMove(cur, T(69.75), [1720, 660], T(70.05), [1352, 452]);
        click(cur, T(70.10), 110);
        cd = card(c, scr, "H form", { r: 22 }); span(cd, 0, sc.dur);
        // the push starts on the cut, like the reference (no pause at the wide framing)
        K(A(cd), [[0, [CW / 2, CH / 2]], [T(70.3), [1440, 449]]], EZ.inout);
        K(S(cd), [[0, [84, 84]], [T(70.3), [170, 170]]], EZ.inout);
        // H2
        i = blur(cd, 0); K(blurProp(cd, i), [[H2, 0], [H2 + 0.3, 26]], EZ.outSoft);
        L = solid(c, COL.white, "H2 white veil"); span(L, H2, sc.dur); K(O(L), [[H2, 0], [H2 + 0.3, 72]], EZ.outSoft);
        o = tfOpts(null);
        tfPhrase(c, "Registration is {free.}", { arrive: "type", leave: "fade", colour: "wave" }, "T0/0.035 T0.63/0.035 T0.87/0.035", T(73.35), sc.dur, o, 520, 90);
        L = TXT(c, "No upfront signup costs", { size: 34, color: COL.grey, font: VIDEO_FONT, just: "C", name: "H2 sub-line" }); span(L, T(74.40), sc.dur);
        riseIn(L, T(74.40), 960, 640);
        marker(cd, T(70.10), "click company name"); marker(cd, T(73.35), "Registration");
        return sc;
    }

    // ----------------------------------------------------------------------------------------------------------------
    // I  74.97-82.57  "Visit www.markpedia.com, or contact us on WeChat: shunlian16886"
    function sceneI() {
        var sc = scene("I", "Visit www.markpedia.com, WeChat (74.97-82.57)", 74.967, 82.567), c = sc.c, T = sc.T, I2 = T(77.70), L, q, it;
        lightPill(sc, {
            tag: "I1", a: 0, b: I2, prefix: "Visit", per: 0.05,
            words: [{ t: T(75.34), text: "www", icon: "globe" }, { t: T(75.92), base: "www", text: ".markpedia" }, { t: T(77.08), base: "www.markpedia", text: ".com" }],
            cursorIn: T(77.0), cursorAt: T(77.32), clickT: T(77.40), bloomT: T(77.42)
        });
        pairPills(sc, {
            tag: "I2", a: I2, b: sc.dur, rightIn: I2 + 0.2, per: 0.045, link: "swap",
            words: [{ t: T(79.22), text: "WeChat", icon: "wechat" }, { t: T(80.10), base: "WeChat", text: " · " }, { t: T(80.20), base: "WeChat · ", text: "shunlian" }, { t: T(81.00), base: "WeChat · shunlian", text: "16886" }]
        });
        // optional: put wechat_qr.png in the screens folder and the real code pops in under the pills
        it = MK.items.wechat_qr;
        if (it) {
            L = box(c, "QR card", 250, 250, 24, COL.white); span(L, T(81.4), sc.dur); popIn(L, T(81.4), 100, { blur: 12 }); P(L).setValue([960, 820]);
            q = c.layers.add(it); q.name = "WeChat QR"; span(q, T(81.4), sc.dur); parentTo(q, L); P(q).setValue([0, 0]);
            S(q).setValue([210 / it.width * 100, 210 / it.height * 100]); fadeWithParent(q);
        }
        return sc;
    }

    // ----------------------------------------------------------------------------------------------------------------
    // J  82.57-86.20  "Markpedia, your gateway to the African market."
    // J1: the icon alone on navy, turning from red to white while it drifts up. J2: cream, the icon lands at logo size,
    // slides left while the wordmark wipes on, the tagline rises in.
    function sceneJ() {
        var sc = scene("J", "Markpedia, your gateway (82.57-86.20)", 82.567, 86.2), c = sc.c, T = sc.T, J2 = T(83.133), SLD = T(83.613);
        var L, ic, wd, gi, k = 0.745, offI = logoCentreOffset("icon", k), offW = logoCentreOffset("word", k), i, o, cy = 500;
        bgSolid(sc, COL.navy, "J1 navy", 0, J2);
        L = logoPart(c, "icon", COL.red, 1.58); L.name = "J1 icon"; span(L, 0, J2);
        K(I(L, 1, V(L, 1).numProperties).property("ADBE Vector Fill Color"), [[0, RGB(COL.red)], [0.24, RGB(COL.white)]], EZ.outSoft);
        K(P(L), [[0, [CW / 2, 560]], [0.5, [CW / 2, 500]]], EZ.out);
        K(S(L), [[J2 - 0.12, [100, 100]], [J2, [94, 94]]], EZ.intoCut);
        // J2
        bgSolid(sc, COL.p1bg, "J2 cream", J2, sc.dur);
        L = glow(c, "J2 bottom glow", COL.lblue, 2200, 700, 960, 1180, 220, 70); span(L, J2, sc.dur);
        K(O(L), [[J2, 70], [J2 + 0.48, 0]], EZ.outSoft);
        wd = logoPart(c, "word", COL.navy, k); wd.name = "J2 wordmark"; span(wd, SLD, sc.dur);
        P(wd).setValue([CW / 2 + offW[0], cy + offW[1]]);
        i = fxAdd(wd, "ADBE Linear Wipe");
        fset(wd, i, ["Wipe Angle", "ADBE Linear Wipe-0002"], 270);
        fset(wd, i, ["Feather", "ADBE Linear Wipe-0003"], 30);
        K(fp(wd, i, ["Transition Completion", "ADBE Linear Wipe-0001"]), [[SLD, 100], [SLD + 0.32, 0]], EZ.out);
        ic = logoPart(c, "icon", COL.red, k); ic.name = "J2 icon"; span(ic, J2, sc.dur);
        K(S(ic), [[J2, [230, 230]], [J2 + 3 / FPS, [100, 100]]], EZ.out);
        K(P(ic), [[SLD, [CW / 2, cy]], [SLD + 0.2, [CW / 2 + offI[0], cy + offI[1]]]], EZ.out);
        o = tfOpts({ a: hexRGB(COL.accent), b: hexRGB(COL.red), dark: hexRGB(COL.navy), bg: hexRGB(COL.p1bg) });
        tfPhrase(c, "Your gateway to the {African market.}", { arrive: "rise", leave: "fade", colour: "wave" }, "W0 W0.09 W0.45 W0.79 W0.89 W1.21", T(83.63), sc.dur + 0.6, o, 610, 46);
        marker(ic, T(82.58), "Markpedia"); marker(ic, T(83.63), "your gateway");
        return sc;
    }

    // ================================================================== master
    var CUES = [
        [21.39, "Markpedia"], [25.44, "African"], [27.46, "integrated"], [27.88, "marketplace"], [29.15, "making"], [31.73, "Showcase"],
        [32.31, "products"], [33.10, "receive"], [33.36, "orders"], [34.00, "build"], [36.63, "without"], [37.54, "overseas"],
        [38.94, "sales"], [39.86, "distribution"], [41.48, "New"], [41.60, "customers"], [42.98, "opportunities"], [43.86, "lower"],
        [44.70, "costs"], [46.09, "Markpedia"], [47.08, "order"], [47.35, "management"], [48.34, "cross"], [48.84, "payments"],
        [49.62, "international"], [50.20, "logistics"], [50.68, "together"], [52.67, "Spend"], [52.88, "less"], [53.08, "time"],
        [53.38, "managing"], [53.88, "trade"], [54.33, "complexities"], [55.42, "more"], [55.60, "time"], [55.98, "growing"],
        [56.30, "your"], [56.48, "business"], [57.87, "Whether"], [58.64, "manufacturer"], [59.80, "wholesaler"], [60.54, "trading"],
        [61.75, "Markpedia"], [64.39, "You"], [65.64, "quality"], [67.03, "We"], [67.44, "connect"], [69.52, "We"], [71.24, "qualified"],
        [73.35, "Registration"], [73.98, "is"], [74.22, "free"], [74.98, "Visit"], [75.34, "www"], [77.08, ".com"], [77.74, "or"],
        [79.22, "WeChat"], [80.20, "Shunlian"], [81.00, "16886"], [82.58, "Markpedia"], [83.63, "your"], [83.72, "gateway"],
        [84.08, "to"], [84.42, "the"], [84.52, "African"], [84.84, "market"]
    ];
    var BUILDERS = [["A", sceneA], ["B", sceneB], ["C", sceneC], ["D", sceneD], ["E", sceneE], ["F", sceneF], ["G", sceneG], ["H", sceneH], ["I", sceneI], ["J", sceneJ]];

    function run() {
        var dir, m, L, k, ok = [], bad = [], vo, f, t0 = new Date().getTime(), part1;
        if (!app.project) app.newProject();
        dir = findScreens();
        if (!dir) { alert("No screens folder chosen. Nothing was made."); return; }
        app.beginUndoGroup("Markpedia Parts 2-6");
        try {
            MK.folder = app.project.items.addFolder("Markpedia Parts 2-6");
            MK.fScenes = folder("Scenes"); MK.fParts = folder("Scene parts"); MK.fScreens = folder("Screen comps");
            importScreens(dir, folder("Screen captures"));
            MK.scenes = [];
            for (k = 0; k < BUILDERS.length; k++) {
                try { BUILDERS[k][1](); ok.push(BUILDERS[k][0]); }
                catch (e) { bad.push(BUILDERS[k][0] + ": " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); }
            }
            m = newComp("Markpedia MASTER (Parts 2-6)", 86.2, MK.folder);
            m.motionBlur = true;
            part1 = solid(m, "333333", "PART 1 GOES HERE (0-21.47): replace with your render");
            span(part1, 0, 21.467); part1.guideLayer = true;
            for (k = 0; k < MK.scenes.length; k++) {
                L = m.layers.add(MK.scenes[k].comp); L.startTime = MK.scenes[k].t0;
                span(L, MK.scenes[k].t0, MK.scenes[k].t1);
            }
            L = nul(m, "VO cues"); L.guideLayer = true;
            for (k = 0; k < CUES.length; k++) marker(L, CUES[k][0], CUES[k][1]);
            if (confirm("Import the voiceover now? (Choose the audio file, it is placed at 0:00.)")) {
                f = File.openDialog("Choose the voiceover audio");
                if (f) { try { vo = app.project.importFile(new ImportOptions(f)); vo.parentFolder = MK.folder; L = m.layers.add(vo); L.startTime = 0; L.moveToEnd(); } catch (e2) { note("Voiceover: " + e2.toString()); } }
            }
            m.openInViewer();
        } catch (e) {
            bad.push(e.toString() + (e.line ? " (line " + e.line + ")" : ""));
        } finally { app.endUndoGroup(); }
        alert("Markpedia Parts 2-6: built scenes " + ok.join(" ") + " in " + Math.round((new Date().getTime() - t0) / 1000) + " s." +
            (bad.length ? "\n\nThese scenes failed (please send me this text):\n" + bad.join("\n") : "") +
            (MK.warn.length ? "\n\nNotes:\n" + MK.warn.slice(0, 25).join("\n") : ""));
    }
