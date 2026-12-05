    // ================================================================== Markpedia Parts 2-6: shared helpers
    // Everything below is plain ExtendScript (ES3) for After Effects 2020 (17.x) and later.
    // Times in this file are SECONDS OF THE VOICEOVER (the master timeline). Each scene converts them to its own clock.
    var FPS = 30, CW = 1920, CH = 1080;
    var MK = { warn: [], folder: null, fonts: {} };
    function fr(t) { return Math.round(t * FPS) / FPS; }
    function RGB(h) { var c = hexRGB(h); return [c[0], c[1], c[2]]; }
    var COL = {
        navy: "00244B", red: "B60022", accent: "C8102E", lblue: "8FA6D8", pale: "C9D6F2", cream: "F6E7B9",
        ground: "F4F5F8", white: "FFFFFF", p1bg: "EDE7DA", ink: "1D1D22", dark: "26231F", grey: "8A8D96",
        night: "020B16", band: "0B1D36", hair: "C9D6F2", wechat: "07C160"
    };
    // Video type: Part 1 was set in Arial, so the default keeps that. Put "SFProDisplay-Medium" first to use SF Pro.
    var VIDEO_FONT = ["ArialMT"];
    var VIDEO_BOLD = ["Arial-BoldMT", "ArialMT"];
    // Text that sits inside the Markpedia UI uses the site's font when it is installed.
    var UI_FONT = ["Manrope-Medium", "Manrope-Regular", "ArialMT"];
    var UI_BOLD = ["Manrope-Bold", "Manrope-SemiBold", "Arial-BoldMT", "ArialMT"];

    function note(s) { MK.warn.push(s); }
    function tr(L, mn) { return L.property("ADBE Transform Group").property(mn); }
    function P(L) { return tr(L, "ADBE Position"); }
    function S(L) { return tr(L, "ADBE Scale"); }
    function O(L) { return tr(L, "ADBE Opacity"); }
    function R(L) { return tr(L, "ADBE Rotate Z"); }
    function A(L) { return tr(L, "ADBE Anchor Point"); }

    // ---------------------------------------------------------------- keyframes
    // ease influences are in %, speed 0 (bezier). 0 = linear on that side.
    var EZ = {
        ref: [100, 45],      // measured Base44 curve, cubic-bezier(.45,0,0,1): in 100 / out 45
        out: [88, 8],        // expo out: most of the move in the first frames (screen pops, settles)
        outSoft: [80, 20],
        inout: [70, 60],
        intoCut: [6, 85],    // accelerating into a cut
        fromCut: [85, 6],    // still fast right after a cut, then settles
        lin: [0, 0]
    };
    function easeArr(n, spd, inf) { var r = [], i; for (i = 0; i < n; i++) r.push(new KeyframeEase(spd, inf)); return r; }
    function setEase(prop, idx, inInf, outInf) {
        var dims = [1, 2, 3], i;
        for (i = 0; i < dims.length; i++) {
            try { prop.setTemporalEaseAtKey(idx, easeArr(dims[i], 0, Math.max(0.1, inInf)), easeArr(dims[i], 0, Math.max(0.1, outInf))); return true; } catch (e) { }
        }
        return false;
    }
    function zeroSpatial(prop, idx) {
        var v, z = [], i;
        try { if (!prop.isSpatial) return; v = prop.keyValue(idx); for (i = 0; i < v.length; i++) z.push(0); prop.setSpatialTangentsAtKey(idx, z, z); } catch (e) { }
    }
    // rows: [time, value, inEase, outEase, hold]. inEase/outEase are influences (%), 0 = linear. hold = step to the next key.
    // Ease shorthand: K(prop, [[t0, v0], [t1, v1]], EZ.out) eases every segment with that pair.
    function K(prop, rows, ez) {
        var i, r, idx, BZ = KeyframeInterpolationType.BEZIER, LI = KeyframeInterpolationType.LINEAR, HO = KeyframeInterpolationType.HOLD, inI, outI, tIn, tOut;
        for (i = 0; i < rows.length; i++) prop.setValueAtTime(fr(rows[i][0]), rows[i][1]);
        for (i = 0; i < rows.length; i++) {
            r = rows[i]; idx = prop.nearestKeyIndex(fr(r[0]));
            inI = r[2] !== undefined && r[2] !== null ? r[2] : (ez ? ez[0] : 33.33);
            outI = r[3] !== undefined && r[3] !== null ? r[3] : (ez ? ez[1] : 33.33);
            tIn = inI === 0 ? LI : BZ; tOut = r[4] ? HO : (outI === 0 ? LI : BZ);
            if (tIn === BZ || tOut === BZ) setEase(prop, idx, inI || 33.33, outI || 33.33);
            try { prop.setInterpolationTypeAtKey(idx, tIn, tOut); } catch (e) { }
            zeroSpatial(prop, idx);
        }
    }
    // a two-key move with one ease
    function mv(prop, t0, v0, t1, v1, ez) { K(prop, [[t0, v0, null, ez[1]], [t1, v1, ez[0], null]], ez); }
    // a step change (hold keys)
    function steps(prop, rows) { var i, r = []; for (i = 0; i < rows.length; i++) r.push([rows[i][0], rows[i][1], 0, 0, true]); K(prop, r); }
    function marker(L, t, text) { try { L.property("ADBE Marker").setValueAtTime(fr(t), new MarkerValue(text)); } catch (e) { } }

    // ---------------------------------------------------------------- items and layers
    function folder(name) { var f = app.project.items.addFolder(name); if (MK.folder) f.parentFolder = MK.folder; return f; }
    function newComp(name, dur, parentFolder) {
        var c = app.project.items.addComp(name, CW, CH, 1, Math.max(1 / FPS, fr(dur)), FPS);
        if (parentFolder) c.parentFolder = parentFolder;
        c.motionBlur = true;
        try { c.bgColor = [0, 0, 0]; } catch (e) { }
        return c;
    }
    function solid(comp, hex, name, w, h) {
        var L = comp.layers.addSolid(RGB(hex), name, w || comp.width, h || comp.height, 1, comp.duration);
        return L;
    }
    function nul(comp, name) { var L = comp.layers.addNull(comp.duration); L.name = name; A(L).setValue([0, 0, 0]); P(L).setValue([CW / 2, CH / 2]); return L; }
    function span(L, t0, t1) {
        var c, i, s;
        try { L.inPoint = Math.max(0, fr(t0)); } catch (e) { }
        try { L.outPoint = fr(t1); } catch (e2) { }
        // a card's shadow lives exactly as long as its card
        try {
            c = L.containingComp;
            for (i = 1; i <= c.numLayers; i++) { s = c.layer(i); if (s.name === L.name + " shadow" && s.parent && s.parent.index === L.index) { s.inPoint = L.inPoint; s.outPoint = L.outPoint; } }
        } catch (e3) { }
        return L;
    }
    function parentTo(child, par) { child.parent = par; }

    // ---------------------------------------------------------------- effects (look properties up again after each add)
    function fxAdd(L, mn) {
        L.property("ADBE Effect Parade").addProperty(mn);
        return L.property("ADBE Effect Parade").numProperties;
    }
    function fx(L, i) { return L.property("ADBE Effect Parade").property(i); }
    // a parameter by display name (English UI) or matchName
    function fp(L, i, names) {
        var e = fx(L, i), k, p;
        for (k = 0; k < names.length; k++) { try { p = e.property(names[k]); if (p) return p; } catch (x) { } }
        note("Effect " + e.name + ": no parameter " + names.join("/"));
        return null;
    }
    function fset(L, i, names, v) { var p = fp(L, i, names); if (p) { try { p.setValue(v); } catch (e) { note(names[0] + ": " + e.toString()); } } return p; }
    function blur(L, amount) {
        var i = fxAdd(L, "ADBE Gaussian Blur 2");
        fset(L, i, ["Blurriness", "ADBE Gaussian Blur 2-0001"], amount || 0);
        fset(L, i, ["Repeat Edge Pixels", "ADBE Gaussian Blur 2-0003"], 1);
        return i;
    }
    function blurProp(L, i) { return fp(L, i, ["Blurriness", "ADBE Gaussian Blur 2-0001"]); }

    // ---------------------------------------------------------------- shapes
    function SL(comp, name) { var L = comp.layers.addShape(); L.name = name; return L; }
    function vroot(L) { return L.property("ADBE Root Vectors Group"); }
    function addGroup(L, name) { var c = vroot(L); c.addProperty("ADBE Vector Group"); c = vroot(L); c.property(c.numProperties).name = name || "Group"; return c.numProperties; }
    function G(L, gi) { return vroot(L).property(gi); }
    function V(L, gi) { return G(L, gi).property("ADBE Vectors Group"); }
    function addItem(L, gi, mn) { V(L, gi).addProperty(mn); return V(L, gi).numProperties; }
    function I(L, gi, ii) { return V(L, gi).property(ii); }
    function GT(L, gi, mn) { return G(L, gi).property("ADBE Vector Transform Group").property(mn); }
    function rectItem(L, gi, w, h, r, x, y) {
        var ii = addItem(L, gi, "ADBE Vector Shape - Rect");
        I(L, gi, ii).property("ADBE Vector Rect Size").setValue([w, h]);
        I(L, gi, ii).property("ADBE Vector Rect Roundness").setValue(r || 0);
        I(L, gi, ii).property("ADBE Vector Rect Position").setValue([x || 0, y || 0]);
        return ii;
    }
    function ellItem(L, gi, w, h, x, y) {
        var ii = addItem(L, gi, "ADBE Vector Shape - Ellipse");
        I(L, gi, ii).property("ADBE Vector Ellipse Size").setValue([w, h]);
        I(L, gi, ii).property("ADBE Vector Ellipse Position").setValue([x || 0, y || 0]);
        return ii;
    }
    function pathItem(L, gi, pts, closed, inT, outT) {
        var ii = addItem(L, gi, "ADBE Vector Shape - Group"), s = new Shape(), k, zi = [];
        for (k = 0; k < pts.length; k++) zi.push([0, 0]);
        s.vertices = pts; s.inTangents = inT || zi; s.outTangents = outT || zi; s.closed = closed !== false;
        I(L, gi, ii).property("ADBE Vector Shape").setValue(s);
        return ii;
    }
    function fillItem(L, gi, hex, opacity, evenOdd) {
        var ii = addItem(L, gi, "ADBE Vector Graphic - Fill");
        I(L, gi, ii).property("ADBE Vector Fill Color").setValue(RGB(hex));
        if (opacity !== undefined) I(L, gi, ii).property("ADBE Vector Fill Opacity").setValue(opacity);
        if (evenOdd) { try { I(L, gi, ii).property("ADBE Vector Fill Rule").setValue(2); } catch (e) { } }
        return ii;
    }
    function strokeItem(L, gi, hex, width, round) {
        var ii = addItem(L, gi, "ADBE Vector Graphic - Stroke");
        I(L, gi, ii).property("ADBE Vector Stroke Color").setValue(RGB(hex));
        I(L, gi, ii).property("ADBE Vector Stroke Width").setValue(width);
        if (round) { try { I(L, gi, ii).property("ADBE Vector Stroke Line Cap").setValue(2); I(L, gi, ii).property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) { } }
        return ii;
    }
    function trimItem(L, gi) { return addItem(L, gi, "ADBE Vector Filter - Trim"); }
    // one rounded box layer, centred on its own origin
    function box(comp, name, w, h, r, hex, opt) {
        var L = SL(comp, name), gi = addGroup(L, "box");
        opt = opt || {};
        rectItem(L, gi, w, h, r);
        if (opt.stroke) strokeItem(L, gi, opt.stroke, opt.sw || 2);
        if (hex) fillItem(L, gi, hex, opt.fo);
        return L;
    }
    function rrShape(cx, cy, w, h, r) {
        var x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, k = r * 0.5523, s = new Shape();
        s.vertices = [[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]];
        s.inTangents = [[-k, 0], [0, 0], [0, -k], [0, 0], [k, 0], [0, 0], [0, k], [0, 0]];
        s.outTangents = [[0, 0], [k, 0], [0, 0], [0, k], [0, 0], [-k, 0], [0, 0], [0, -k]];
        s.closed = true;
        return s;
    }
    function roundMask(L, w, h, r) {
        var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        m = L.property("ADBE Mask Parade").property(L.property("ADBE Mask Parade").numProperties);
        m.property("ADBE Mask Shape").setValue(rrShape(w / 2, h / 2, w, h, r));
        return m;
    }

    // ---------------------------------------------------------------- text
    function tdoc(L) { return L.property("ADBE Text Properties").property("ADBE Text Document"); }
    function applyFont(L, list) {
        var p = tdoc(L), d, i, key = list.join("|");
        for (i = 0; i < list.length; i++) {
            d = p.value; d.font = list[i]; try { p.setValue(d); } catch (e) { continue; }
            if (String(p.value.font) === list[i]) { MK.fonts[key] = list[i]; return list[i]; }
        }
        if (!MK.fonts[key]) { MK.fonts[key] = "?"; note("None of these fonts is installed: " + list.join(", ") + " (After Effects used its default).") ; }
        return null;
    }
    // o: { font:[...], size, color, just:"L"|"C"|"R", track, name }
    function TXT(comp, str, o) {
        var L = comp.layers.addText(str), p = tdoc(L), d = p.value;
        try { d.resetCharStyle(); } catch (e) { }
        d.fontSize = o.size; d.applyFill = true; d.fillColor = RGB(o.color || COL.ink); d.applyStroke = false;
        d.tracking = o.track || 0;
        d.justification = o.just === "C" ? ParagraphJustification.CENTER_JUSTIFY : (o.just === "R" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY);
        p.setValue(d);
        applyFont(L, o.font || UI_FONT);
        L.name = o.name || String(str).substr(0, 32);
        return L;
    }
    function setText(L, t, s) { var p = tdoc(L), d = p.value; d.text = s; if (t === null) p.setValue(d); else p.setValueAtTime(fr(t), d); }
    // typing: chars appear one by one from t, every `per` seconds, after `base`. Returns the end time.
    function typeOn(L, t, base, word, per) {
        var k, p = tdoc(L), d;
        for (k = 0; k <= word.length; k++) { d = p.value; d.text = base + word.substr(0, k); p.setValueAtTime(fr(t + k * per), d); }
        return t + word.length * per;
    }
    // erase from the end, `per` seconds per char, down to `keep` characters
    function eraseTo(L, t, full, keep, per) {
        var k, n = 0, p = tdoc(L), d;
        for (k = full.length - 1; k >= keep; k--) { n++; d = p.value; d.text = full.substr(0, k); p.setValueAtTime(fr(t + n * per), d); }
        return t + n * per;
    }

    // ---------------------------------------------------------------- cursor (macOS arrow, tip at the layer origin)
    function cursor(comp, name, sc) {
        var L = SL(comp, name || "Cursor"), gi = addGroup(L, "arrow");
        pathItem(L, gi, [[0, 0], [0, 23.5], [5.6, 18.1], [9.4, 27], [13.2, 25.4], [9.5, 16.8], [17, 16.8]], true);
        strokeItem(L, gi, COL.white, 2.2);
        fillItem(L, gi, "0A0A0C");
        S(L).setValue([sc || 100, sc || 100]);
        L.motionBlur = true;
        return L;
    }
    // glide (expo out, the reference's cursor) and a click (press 2 frames)
    function cursorMove(L, t0, p0, t1, p1) { mv(P(L), t0, p0, t1, p1, EZ.out); }
    function click(L, t, sc) {
        var s = sc || 100;
        K(S(L), [[t, [s, s]], [t + 2 / FPS, [s * 0.84, s * 0.84]], [t + 5 / FPS, [s, s]]], EZ.outSoft);
    }

    // ---------------------------------------------------------------- moves measured in the references
    // SaaS pop-in: opacity 0->100 in 3f, blur 30->0 and scale x1.08->x1 over 8f, expo out
    function popIn(L, t, baseScale, opt) {
        var s = baseScale || 100, i, b = (opt && opt.blur !== undefined) ? opt.blur : 30, k = (opt && opt.from) || 108, d = (opt && opt.dur) || 8 / FPS;
        mv(O(L), t, 0, t + 3 / FPS, 100, EZ.outSoft);
        mv(S(L), t, [s * k / 100, s * k / 100], t + d, [s, s], EZ.out);
        if (b > 0) { i = blur(L, 0); mv(blurProp(L, i), t, b, t + d, 0, EZ.out); }
    }
    // SaaS bento pop: comes in from below-left with directional blur, settles in 4f
    function bentoPop(L, t, x, y, sc) {
        var s = sc || 100, i;
        mv(O(L), t, 0, t + 2 / FPS, 100, EZ.lin);
        mv(S(L), t, [s * 0.86, s * 0.86], t + 4 / FPS, [s, s], EZ.out);
        mv(P(L), t, [x - 40, y + 60], t + 4 / FPS, [x, y], EZ.out);
        i = fxAdd(L, "ADBE Motion Blur");
        fset(L, i, ["Direction", "ADBE Motion Blur-0001"], 34);
        mv(fp(L, i, ["Blur Length", "ADBE Motion Blur-0002"]), t, 60, t + 4 / FPS, 0, EZ.out);
    }
    // fade/rise in used for small UI lines (chat lines in the reference: ~0.25 s, 16 px)
    function riseIn(L, t, x, y, d) {
        mv(O(L), t, 0, t + (d || 0.25), 100, EZ.outSoft);
        mv(P(L), t, [x, y + 16], t + (d || 0.25) + 0.08, [x, y], EZ.out);
    }

    // ---------------------------------------------------------------- the Markpedia logo (shape layers, even-odd fill)
    // part: "icon" | "word" | "tag". Returns a layer whose origin is the centre of that part's box, at `scale` px per logo unit.
    function logoPart(comp, part, hex, scale) {
        var d = LOGO[part], L = SL(comp, "Logo " + part), gi = addGroup(L, part), cx = (d.box[0] + d.box[2]) / 2, cy = (d.box[1] + d.box[3]) / 2, i, j, pts;
        for (i = 0; i < d.paths.length; i++) {
            pts = [];
            for (j = 0; j < d.paths[i].length; j++) pts.push([(d.paths[i][j][0] - cx) * scale, (d.paths[i][j][1] - cy) * scale]);
            pathItem(L, gi, pts, true);
        }
        fillItem(L, gi, hex || d.fill, 100, true);
        return L;
    }
    function logoCentreOffset(part, scale) {
        // where a part's centre sits relative to the centre of icon+wordmark, in px
        var b = LOGO[part].box, x0 = LOGO.icon.box[0], x1 = LOGO.word.box[2], y0 = LOGO.word.box[1], y1 = LOGO.icon.box[3];
        return [((b[0] + b[2]) / 2 - (x0 + x1) / 2) * scale, ((b[1] + b[3]) / 2 - (y0 + y1) / 2) * scale];
    }

    // ---------------------------------------------------------------- screens
    MK.items = {};
    function findScreens() {
        var here = File($.fileName).parent, tries = [here.fsName + "/Markpedia/screens", here.fsName + "/screens", here.parent.fsName + "/animations/Markpedia/screens"], i, f;
        for (i = 0; i < tries.length; i++) { f = new Folder(tries[i]); if (f.exists && new File(f.fsName + "/s2_home.png").exists) return f; }
        f = Folder.selectDialog("Select the Markpedia 'screens' folder (the one with s2_home.png)");
        return f;
    }
    function importScreens(dir, into) {
        var files = dir.getFiles("*.png"), i, it, nm;
        for (i = 0; i < files.length; i++) {
            nm = String(files[i].name).replace(/\.png$/i, "");
            if (nm.indexOf("_full") >= 0) continue;
            try { it = app.project.importFile(new ImportOptions(files[i])); it.parentFolder = into; MK.items[nm] = it; } catch (e) { note("Could not import " + files[i].name + ": " + e.toString()); }
        }
    }
    // one comp per use, 1920x1080 at 1x CSS px: the 3840x2160 capture at 50 %. Overlays go inside it in 1x page coordinates,
    // on the scene's clock (the comp starts with the scene).
    function screenComp(key, tag, dur, into) {
        var c = newComp("SCR " + key + " - " + tag, dur, into), it = MK.items[key], L;
        if (!it) { note("Missing screen " + key + ".png"); solid(c, COL.ground, key + " (missing)"); return c; }
        L = c.layers.add(it); S(L).setValue([50, 50]); P(L).setValue([CW / 2, CH / 2]);
        return c;
    }
    // a screen comp placed as a rounded card with a soft shadow. Collapsed so push-ins stay sharp (the capture is 2x).
    function card(comp, src, name, opt) {
        var L = comp.layers.add(src), sh, r = (opt && opt.r !== undefined) ? opt.r : 22, i;
        L.name = name; L.collapseTransformation = true; L.motionBlur = true;
        if (r > 0) roundMask(L, CW, CH, r);
        if (!opt || opt.shadow !== false) {
            sh = box(comp, name + " shadow", CW, CH, r, "000000");
            i = blur(sh, 60);
            sh.moveAfter(L);
            parentTo(sh, L);
            P(sh).setValue([CW / 2, CH / 2 + 26]);
            // the shadow follows the card's opacity and lifetime
            O(sh).expression = "var p = thisLayer.parent; (p && time >= p.inPoint && time < p.outPoint) ? p.transform.opacity.value * 0.26 : 0;";
        }
        return L;
    }
    // position that puts point p (in the card's 1x space) at screen point c with scale s (%)
    function aimAt(p, c, s) { return [c[0] - (p[0] - CW / 2) * s / 100, c[1] - (p[1] - CH / 2) * s / 100]; }

    // Measured on every Base44 hold: after a cut the camera keeps moving 1-3 % and settles in 8-10 frames (expo out),
    // then the shot is still; into the next cut it accelerates again (~2-3 % per frame over the last 2-4 frames).
    function settle(L, t, base, k, d) { var s = base, f = k || 1.028; mv(S(L), t, [s * f, s * f], t + (d || 0.36), [s, s], EZ.out); }
    function intoCut(L, tCut, base, k, d) { var s = base, f = k || 1.06; mv(S(L), tCut - (d || 0.14), [s, s], tCut, [s * f, s * f], EZ.intoCut); }

    // a soft blurred blob (background glows)
    function glow(comp, name, hex, w, h, x, y, b, op) {
        var L = SL(comp, name), gi = addGroup(L, "glow");
        ellItem(L, gi, w, h); fillItem(L, gi, hex);
        P(L).setValue([x, y]); O(L).setValue(op === undefined ? 100 : op);
        blur(L, b || 160);
        return L;
    }
    function ramp(L, x0, y0, hex0, x1, y1, hex1, radial) {
        var i = fxAdd(L, "ADBE Ramp");
        fset(L, i, ["Start of Ramp", "ADBE Ramp-0001"], [x0, y0]);
        fset(L, i, ["Start Color", "ADBE Ramp-0002"], RGB(hex0));
        fset(L, i, ["End of Ramp", "ADBE Ramp-0003"], [x1, y1]);
        fset(L, i, ["End Color", "ADBE Ramp-0004"], RGB(hex1));
        fset(L, i, ["Ramp Shape", "ADBE Ramp-0005"], radial ? 2 : 1);
        return i;
    }
