    // ----------------------------------------------------------------------------------------------------------------
    // B  31.73-41.47  "Showcase your products, receive orders and build long-term business relationships,
    //                  without investing in overseas offices, sales teams and distribution networks."
    // B1-B3: the screens sit in one row and the camera whips across it (Base44 f446-468: ~22 f, bell-shaped speed,
    //        motion blur), landing on "orders" and "long-term". First screen pops in like the SaaS site (blur, x1.08).
    // B4:    "Please connect to [icon] word|" pill (Base44 f500-564): the word is replaced, never backspaced.
    function navyBackdrop(sc, a, b, tag) {
        var L = solid(sc.c, COL.navy, tag + " navy"), k, s;
        span(L, a, b); ramp(L, 0, 0, "0D3A70", CW, CH, COL.navy, false);
        for (k = 0; k < 2; k++) {
            s = box(sc.c, tag + " light streak " + (k + 1), 1500, 110, 55, COL.white); span(s, a, b);
            R(s).setValue(-18); O(s).setValue(9); blur(s, 70);
            K(P(s), [[a, [700 + k * 700, 260 + k * 520]], [b, [820 + k * 700, 250 + k * 520]]], EZ.lin);
        }
    }
    function sceneB() {
        var sc = scene("B", "Showcase, orders, relationships, without (31.73-41.47)", 31.733, 41.467), c = sc.c, T = sc.T;
        var PILL = 36.60, row, cards = [], keys = ["s3_storefront_products", "s3_seller_notifications", "s3_seller_chat_inquiry"], comps = [], k, L, gi, i, sp = 1920 * 0.84 + 140, s0 = 104, scrC, cur, txt, tEnd, sendRed;

        navyBackdrop(sc, 0, T(PILL), "B1");
        for (k = 0; k < 3; k++) comps.push(screenComp(keys[k], "B" + (k + 1), sc.dur, MK.fScreens));

        // --- overlays inside the screens (1x page coordinates, scene clock)
        // storefront: the cursor glides onto a product
        cur = cursor(comps[0], "cursor", 120); span(cur, T(31.95), sc.dur);
        cursorMove(cur, T(31.95), [1240, 760], T(32.45), [770, 405]);
        // notifications: red ring (3 px, radius 12, #C8102E) draws round "New order received" on "orders"
        L = SL(comps[1], "ring New order received"); gi = addGroup(L, "ring");
        rectItem(L, gi, 1240, 76, 12); strokeItem(L, gi, COL.accent, 3.4); i = trimItem(L, gi);
        P(L).setValue([1232, 368]); span(L, T(33.36), sc.dur);
        K(I(L, gi, i).property("ADBE Vector Trim End"), [[T(33.36), 0], [T(33.36) + 0.42, 100]], EZ.out);
        // chat: click the input, the send button lights up, the reply types, send, the text washes red and fades
        scrC = comps[2];
        L = box(scrC, "input cover", 400, 26, 0, COL.white); P(L).setValue([1006, 736]); span(L, T(34.74), sc.dur);
        sendRed = box(scrC, "send (active)", 36, 36, 7, COL.accent); P(sendRed).setValue([1827, 736]); span(sendRed, T(34.86), sc.dur);
        L = SL(scrC, "send plane"); gi = addGroup(L, "plane"); pathItem(L, gi, [[-8, -7], [9, 0], [-8, 7], [-5, 0]], true); fillItem(L, gi, COL.white); P(L).setValue([1827, 736]); span(L, T(34.86), sc.dur);
        txt = TXT(scrC, "", { size: 15, color: COL.ink, name: "reply typed" }); P(txt).setValue([813, 741]); span(txt, T(34.74), sc.dur);
        tEnd = typeOn(txt, T(34.86), "", "Ready to ship 20 units, Amara! Thank you.", 0.035);
        // Base44 f665-669: the sent text turns to the accent colour and fades in ~5 f
        K(O(txt), [[T(36.40), 100], [T(36.56), 0]], EZ.inout);
        recolour(txt, T(36.34), COL.accent);
        cur = cursor(scrC, "cursor", 120); span(cur, T(34.30), sc.dur);
        cursorMove(cur, T(34.30), [1500, 900], T(34.66), [1100, 742]);
        click(cur, T(34.72), 120);
        cursorMove(cur, T(36.10), [1100, 742], T(36.34), [1822, 744]);
        click(cur, T(36.38), 120);

        // --- the row
        row = nul(c, "B row (camera)"); span(row, 0, T(PILL));
        for (k = 0; k < 3; k++) {
            L = card(c, comps[k], "B" + (k + 1) + " " + keys[k], { r: 22 }); parentTo(L, row);
            P(L).setValue([k * sp, 0]); S(L).setValue([84, 84]); span(L, 0, T(PILL));
            cards.push(L);
        }
        // first screen: SaaS pop (blur, scale x1.08, 0.27 s)
        popIn(cards[0], 0, 84);
        // after the pop the camera settles in (Base44 holds: +2.8 % in 10 f), then whips
        K(S(row), [[0, [100, 100]], [0.36, [s0, s0]]], EZ.out);
        K(P(row), [
            [0, [960, 540]],
            [T(32.30), [960, 540], null, 66],
            [T(33.18), [960 - sp * s0 / 100, 540], 66, null],
            [T(33.80), [960 - sp * s0 / 100, 540], null, 66],
            [T(34.68), [960 - 2 * sp * s0 / 100, 540], 66, null]
        ], EZ.inout);
        // on the chat, push in to the conversation and the input (SaaS camera push, ease in-out)
        K(S(row), [[T(34.68), [s0, s0], null, 60], [T(35.20), [s0 * 1.18, s0 * 1.18], 75, null]], EZ.inout);
        K(P(row), [[T(34.68), [960 - 2 * sp * s0 / 100, 540], null, 60], [T(35.20), [960 - 2 * sp * s0 * 1.18 / 100 + 60, 470], 75, null]], EZ.inout);
        marker(row, T(33.36), "orders");
        marker(row, T(34.68), "long-term");

        // --- B4 the pill
        lightPill(sc, {
            tag: "B4", a: T(PILL), b: sc.dur, prefix: "Without investing in",
            words: [{ t: T(37.54), text: "overseas offices", icon: "office" }, { t: T(38.94), text: "sales teams", icon: "team" }, { t: T(39.86), text: "distribution networks", icon: "truck" }],
            per: 0.05, cursorIn: T(40.50), cursorAt: T(40.92), clickT: T(41.00), eraseT: T(41.12), eraseKeep: 13, bloomT: T(41.08)
        });
        return sc;
    }

    // ---------------------------------------------------------------- icons for the pills (navy line icons, 40 px)
    function icon(comp, kind, hex, name) {
        var L = SL(comp, name || ("icon " + kind)), gi = addGroup(L, kind), col = hex || COL.navy, w = 2.6;
        if (kind === "office") {
            rectItem(L, gi, 22, 30, 2, -4, 0); pathItem(L, gi, [[7, -6], [15, -6], [15, 15], [7, 15]], false);
            pathItem(L, gi, [[-10, -8], [-6, -8]], false); pathItem(L, gi, [[-2, -8], [2, -8]], false); pathItem(L, gi, [[-10, 0], [-6, 0]], false); pathItem(L, gi, [[-2, 0], [2, 0]], false);
            strokeItem(L, gi, col, w, true);
        } else if (kind === "team") {
            ellItem(L, gi, 11, 11, -6, -7); pathItem(L, gi, [[-16, 13], [-16, 8], [-12, 3], [0, 3], [4, 8], [4, 13]], false);
            ellItem(L, gi, 9, 9, 9, -5); pathItem(L, gi, [[7, 3], [13, 3], [17, 7], [17, 12]], false);
            strokeItem(L, gi, col, w, true);
        } else if (kind === "truck") {
            rectItem(L, gi, 20, 16, 2, -6, -2); pathItem(L, gi, [[4, 6], [4, -5], [11, -5], [16, 1], [16, 6]], false);
            ellItem(L, gi, 7, 7, -10, 9); ellItem(L, gi, 7, 7, 10, 9);
            strokeItem(L, gi, col, w, true);
        } else if (kind === "globe") {
            ellItem(L, gi, 30, 30); ellItem(L, gi, 13, 30); pathItem(L, gi, [[-15, 0], [15, 0]], false);
            strokeItem(L, gi, col, w, true);
        } else if (kind === "orders") {
            rectItem(L, gi, 24, 30, 3); pathItem(L, gi, [[-6, -6], [6, -6]], false); pathItem(L, gi, [[-6, 0], [6, 0]], false); pathItem(L, gi, [[-6, 6], [2, 6]], false);
            strokeItem(L, gi, col, w, true);
        } else if (kind === "card") {
            rectItem(L, gi, 32, 22, 4); pathItem(L, gi, [[-16, -3], [16, -3]], false); pathItem(L, gi, [[-10, 5], [-3, 5]], false);
            strokeItem(L, gi, col, w, true);
        } else if (kind === "wechat") {
            ellItem(L, gi, 22, 18, -4, -3); ellItem(L, gi, 17, 14, 6, 5); fillItem(L, gi, COL.wechat);
        } else if (kind === "mark") {
            L.remove(); L = logoPart(comp, "icon", COL.red, 0.21); L.name = name || "icon mark";
        }
        return L;
    }

    // ---------------------------------------------------------------- light pill (Base44 f500-564)
    // white pill, "prefix [icon] word|", centred; the pill grows with the text. Words replace each other at once and type
    // in (`per` s per letter). Optional: cursor glides to the send button and clicks, button turns red, the word is erased
    // from the end and a soft glow blooms from the bottom before the cut.
    function lightPill(sc, o) {
        var c = groupComp(sc, o.tag + " pill"), j, tNext, L, k, gi, ii, word, pre, btn, cur, dims, wexp, full, lastT;
        solid(c, "ECEEF2", "bg");
        L = glow(c, "soft glow", COL.pale, 1700, 900, 960, 1120, 220, 55);
        pre = TXT(c, o.prefix, { size: 40, color: COL.ink, font: VIDEO_FONT, name: "PILL prefix" });
        word = TXT(c, "", { size: 40, color: COL.ink, font: VIDEO_FONT, name: "PILL word" });
        // geometry from the measured pill: height 100, pad 44 / 18, icon slot 40, gaps 22 / 14, send 64
        wexp = "var pw = thisComp.layer(\"PILL prefix\").sourceRectAtTime(time, false).width;" +
               "var r = thisComp.layer(\"PILL word\").sourceRectAtTime(time, false), ww = r.width > 0 ? r.width : 0;" +
               "var W = 44 + pw + 22 + 40 + 14 + ww + 18 + 26 + 64 + 18, L0 = 960 - W / 2;";
        L = box(c, "PILL shadow", 100, 100, 50, "000000"); O(L).setValue(9); blur(L, 30);
        I(L, 1, 1).property("ADBE Vector Rect Size").expression = wexp + "[W, 100];";
        P(L).setValue([960, 556]);
        L = box(c, "PILL", 100, 100, 50, COL.white);
        I(L, 1, 1).property("ADBE Vector Rect Size").expression = wexp + "[W, 100];";
        P(L).setValue([960, 540]);
        pre.moveToBeginning(); word.moveToBeginning();
        P(pre).expression = wexp + "[L0 + 44, 554];";
        P(word).expression = wexp + "[L0 + 44 + pw + 22 + 40 + 14, 554];";
        L = box(c, "PILL caret", 2.5, 44, 0, COL.ink);
        P(L).expression = wexp + "[L0 + 44 + pw + 22 + 40 + 14 + ww + 5, 540];";
        btn = SL(c, "PILL send"); gi = addGroup(btn, "btn"); ellItem(btn, gi, 64, 64); ii = fillItem(btn, gi, COL.navy);
        if (o.clickT !== undefined) steps(I(btn, gi, ii).property("ADBE Vector Fill Color"), [[0, RGB(COL.navy)], [o.clickT + 0.07, RGB(COL.accent)]]);
        gi = addGroup(btn, "arrow"); pathItem(btn, gi, [[0, 12], [0, -12]], false); pathItem(btn, gi, [[-9, -3], [0, -12], [9, -3]], false); strokeItem(btn, gi, COL.white, 3.2, true);
        P(btn).expression = wexp + "[L0 + W - 18 - 32, 540];";
        // words + icons
        for (k = 0; k < o.words.length; k++) {
            lastT = typeOn(word, o.words[k].t, o.words[k].base || "", o.words[k].text, o.per);
            if (o.words[k].icon) {
                L = icon(c, o.words[k].icon, COL.navy, "PILL icon " + (k + 1));
                P(L).expression = wexp + "[L0 + 44 + pw + 22 + 20, 540];";
                for (j = k + 1, tNext = sc.dur; j < o.words.length; j++) if (o.words[j].icon) { tNext = o.words[j].t; break; }
                span(L, o.words[k].t, tNext);
            }
        }
        if (o.clickT !== undefined) {
            K(S(btn), [[o.clickT, [100, 100]], [o.clickT + 2 / FPS, [88, 88]], [o.clickT + 6 / FPS, [100, 100]]], EZ.outSoft);
            cur = cursor(c, "cursor", 140); span(cur, o.cursorIn, sc.dur);
            P(cur).expression = "var p = value; " + wexp + "var bx = L0 + W - 18 - 32 + 6, by = 548; var k = clamp((time - " + fr(o.cursorIn) + ") / " + fr(o.cursorAt - o.cursorIn) + ", 0, 1); k = 1 - Math.pow(1 - k, 4); [linear(k, 0, 1, bx + 260, bx), linear(k, 0, 1, by + 300, by)];";
            click(cur, o.clickT, 140);
        }
        if (o.eraseT !== undefined) {
            full = (o.words[o.words.length - 1].base || "") + o.words[o.words.length - 1].text;
            eraseTo(word, o.eraseT, full, o.eraseKeep, 0.03);
        }
        if (o.bloomT !== undefined) {
            L = glow(c, "bloom", COL.pale, 2400, 1000, 960, 1250, 200, 0);
            K(O(L), [[o.bloomT, 0], [o.b, 90]], EZ.inout);
            K(P(L), [[o.bloomT, [960, 1250]], [o.b, [960, 1050]]], EZ.inout);
        }
        return place(sc, c, o.tag + " pill", o.a, o.b);
    }
