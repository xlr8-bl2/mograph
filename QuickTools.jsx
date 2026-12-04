/*
 QuickTools 1.0 - one-click workflow actions for After Effects 2020 (v17.0)+
 Install: copy to  Scripts/ScriptUI Panels/QuickTools.jsx  -> Window > QuickTools.jsx
 (or File > Scripts > Run Script File... for a floating window)

 LAYERS    Solid  Null  Shape  Adjust  Camera  Light
 ARRANGE   Pre-comp  Center  Anchor  Fit  Flip H  Flip V
 TIME      Freeze  Trim  Split  Reverse  Seq  Ease
 EFFECTS   Blur  Lens blur  Glow  Shadow  Fill  Tint
 OUTPUT    Save frame (PNG of the current frame)

 Every action works on the active composition and its selected layers, is one undo step (Ctrl+Z),
 and says what it did in the line at the bottom. Hover a button for what it does.
 Plain ES3 ExtendScript, native buttons only - light enough for slow machines.
*/
(function (thisObj) {
    var TITLE = "QuickTools";

    // ------------------------------------------------------------ helpers
    function comp() { var c = app.project.activeItem; return (c && c instanceof CompItem) ? c : null; }
    function needComp() { var c = comp(); if (!c) throw new Error("open a composition first (click in its timeline)."); return c; }
    function sel(c) { var r = [], i, s = c.selectedLayers; for (i = 0; i < s.length; i++) r.push(s[i]); return r; }
    function needSel(c) { var s = sel(c); if (!s.length) throw new Error("select one or more layers first."); return s; }
    function tg(L) { return L.property("ADBE Transform Group"); }
    function isAV(L) { return L instanceof AVLayer || L instanceof ShapeLayer || L instanceof TextLayer; }
    function above(c, L) {   // put a new layer just above the top selected layer
        var s = sel(c), top = null, i;
        for (i = 0; i < s.length; i++) if (!top || s[i].index < top.index) top = s[i];
        try { if (top) L.moveBefore(top); } catch (e) { }
        return L;
    }
    function onlyThis(c, L) { var s = sel(c), i; for (i = 0; i < s.length; i++) s[i].selected = false; L.selected = true; }
    // the visible box of a layer in its own space (text / shape layers report their real bounds)
    function box(L, t) { try { return L.sourceRectAtTime(t, false); } catch (e) { return { left: 0, top: 0, width: L.width || 0, height: L.height || 0 }; } }
    // move the anchor to a point of the layer's content box (fx, fy: 0 = left/top, .5 = middle, 1 = right/bottom)
    // without the layer jumping on screen
    function anchorTo(L, t, fx, fy) {
        var r = box(L, t), ap = tg(L).property("ADBE Anchor Point"), pos = tg(L).property("ADBE Position"), sc = tg(L).property("ADBE Scale").valueAtTime(t, false);
        var a = ap.valueAtTime(t, false), na = [r.left + r.width * fx, r.top + r.height * fy], dx = (na[0] - a[0]) * sc[0] / 100, dy = (na[1] - a[1]) * sc[1] / 100, rot = 0, cs, sn, p, i, v;
        if (ap.numKeys > 0) throw new Error("\"" + L.name + "\" has anchor point keyframes - left as it is.");
        try { rot = tg(L).property("ADBE Rotate Z").valueAtTime(t, false) * Math.PI / 180; } catch (e) { }
        cs = Math.cos(rot); sn = Math.sin(rot);
        p = [dx * cs - dy * sn, dx * sn + dy * cs];
        ap.setValue(a.length > 2 ? [na[0], na[1], a[2]] : na);
        if (pos.numKeys === 0) { v = pos.value; pos.setValue(v.length > 2 ? [v[0] + p[0], v[1] + p[1], v[2]] : [v[0] + p[0], v[1] + p[1]]); }
        else for (i = 1; i <= pos.numKeys; i++) { v = pos.keyValue(i); pos.setValueAtKey(i, v.length > 2 ? [v[0] + p[0], v[1] + p[1], v[2]] : [v[0] + p[0], v[1] + p[1]]); }
    }
    function anchorToCenter(L, t) { anchorTo(L, t, 0.5, 0.5); }
    var lastColor = null;
    function pickColor(def) {
        var v = -1, c = lastColor || def;
        try { v = $.colorPicker((Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255)); } catch (e) { v = -1; }
        if (v < 0) return null;
        lastColor = [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
        return lastColor;
    }
    function safe(t) { var r = "", i, ch; t = String(t); for (i = 0; i < t.length; i++) { ch = t.charAt(i); r += String("\\/:*?\"<>|").indexOf(ch) >= 0 ? "_" : ch; } return r; }
    function fx(L, match) { return L.property("ADBE Effect Parade").addProperty(match); }
    function setFx(e, match, v) { try { e.property(match).setValue(v); } catch (x) { } }

    // ------------------------------------------------------------ actions (each returns the message for the status line)
    var A = {};

    // LAYERS
    A.solid = function () {
        var c = needComp(), col = pickColor([0.93, 0.91, 0.86]), L;
        if (!col) return "Cancelled.";
        L = c.layers.addSolid(col, "Solid", c.width, c.height, c.pixelAspect, c.duration);
        above(c, L); onlyThis(c, L);
        return "Added a comp-size solid.";
    };
    A.nul = function () {
        var c = needComp(), s = sel(c), L = c.layers.addNull(c.duration), i, n = 0, r, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, p;
        L.name = "Null";
        if (s.length) {   // a null in the middle of the selected layers, and they are parented to it
            for (i = 0; i < s.length; i++) { p = tg(s[i]).property("ADBE Position").valueAtTime(c.time, false); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
            tg(L).property("ADBE Position").setValue([(x0 + x1) / 2, (y0 + y1) / 2]);
            for (i = 0; i < s.length; i++) { try { if (!s[i].parent) { s[i].parent = L; n++; } } catch (e) { } }
            above(c, L);
        }
        onlyThis(c, L);
        return s.length ? "Added a null in the middle of " + s.length + " layer(s) and parented " + n + " to it." : "Added a null in the centre.";
    };
    A.shape = function () {
        var c = needComp(), L = c.layers.addShape(), g, rect, fill, d = Math.round(Math.min(c.width, c.height) / 3);
        L.name = "Shape";
        g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        g.name = "Rectangle";
        rect = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        rect.property("ADBE Vector Rect Size").setValue([d, d]);
        try { rect.property("ADBE Vector Rect Roundness").setValue(Math.round(d / 12)); } catch (e) { }
        fill = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
        fill.property("ADBE Vector Fill Color").setValue([0.15, 0.39, 0.85]);
        tg(L).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
        tg(L).property("ADBE Anchor Point").setValue([0, 0]);
        above(c, L); onlyThis(c, L);
        return "Added a rounded square shape in the centre (Contents > Rectangle to edit).";
    };
    A.adjust = function () {
        var c = needComp(), L = c.layers.addSolid([1, 1, 1], "Adjustment", c.width, c.height, c.pixelAspect, c.duration);
        L.adjustmentLayer = true; L.label = 5;
        above(c, L); onlyThis(c, L);
        return "Added an adjustment layer above the selection.";
    };
    A.camera = function () {
        var c = needComp(), zoom = c.width * 50 / 36, L = c.layers.addCamera("Camera", [c.width / 2, c.height / 2]);
        try { L.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(zoom); } catch (e) { }
        try { L.autoOrient = AutoOrientType.NO_AUTO_ORIENT; } catch (e2) { }
        try { tg(L).property("ADBE Position").setValue([c.width / 2, c.height / 2, -zoom]); } catch (e3) { }
        onlyThis(c, L);
        return "Added a 50 mm camera that frames the comp exactly (3D layers look the same as before).";
    };
    A.light = function () {
        var c = needComp(), L = c.layers.addLight("Light", [c.width / 2, c.height / 2]);
        try { L.lightType = LightType.POINT; } catch (e) { }
        try { tg(L).property("ADBE Position").setValue([c.width * 0.35, c.height * 0.3, -600]); } catch (e2) { }
        onlyThis(c, L);
        return "Added a point light (only 3D layers react to it).";
    };

    // ARRANGE
    A.precomp = function () {
        var c = needComp(), s = needSel(c), idx = [], i, nc, t0 = 1e9, t1 = -1e9, name;
        for (i = 0; i < s.length; i++) { idx.push(s[i].index); t0 = Math.min(t0, s[i].inPoint); t1 = Math.max(t1, s[i].outPoint); }
        idx.sort(function (a, b) { return a - b; });
        name = (s.length === 1 ? s[0].name : s[0].name + " +" + (s.length - 1)) + " comp";
        nc = c.layers.precompose(idx, name, true);
        for (i = 1; i <= c.numLayers; i++) if (c.layer(i).source === nc) {   // trim the new layer to what is inside it
            try { c.layer(i).inPoint = Math.max(c.layer(i).inPoint, t0); c.layer(i).outPoint = Math.min(c.layer(i).outPoint, t1); } catch (e) { }
            onlyThis(c, c.layer(i)); break;
        }
        return "Pre-composed " + s.length + " layer(s) into \"" + name + "\" (all attributes moved, trimmed to the layers).";
    };
    A.center = function () {
        var c = needComp(), s = needSel(c), i, L, r, pos, v, n = 0, skip = [];
        for (i = 0; i < s.length; i++) {
            L = s[i]; if (!isAV(L)) { skip.push(L.name); continue; }
            try { anchorToCenter(L, c.time); } catch (e) { skip.push(L.name); continue; }
            pos = tg(L).property("ADBE Position");
            if (pos.numKeys > 0) { skip.push(L.name + " (position keyframes)"); continue; }
            if (L.parent) { skip.push(L.name + " (has a parent)"); continue; }
            v = pos.value; pos.setValue(v.length > 2 ? [c.width / 2, c.height / 2, v[2]] : [c.width / 2, c.height / 2]); n++;
        }
        return "Centred " + n + " layer(s) on the comp." + (skip.length ? " Skipped: " + skip.join(", ") : "");
    };
    A.anchor = function () {
        var c = needComp(), s = needSel(c), i, n = 0, skip = [];
        for (i = 0; i < s.length; i++) { if (!isAV(s[i])) { skip.push(s[i].name); continue; } try { anchorToCenter(s[i], c.time); n++; } catch (e) { skip.push(s[i].name); } }
        return "Anchor point moved to the middle of " + n + " layer(s); nothing moved on screen." + (skip.length ? " Skipped: " + skip.join(", ") : "");
    };
    // 9-point anchor grid: a1..a9 read like a keypad laid out on the layer (a1 top-left ... a9 bottom-right)
    var SPOT = ["top-left", "top", "top-right", "left", "middle", "right", "bottom-left", "bottom", "bottom-right"];
    function anchorAction(k) {
        return function () {
            var c = needComp(), s = needSel(c), i, n = 0, skip = [];
            for (i = 0; i < s.length; i++) {
                if (!isAV(s[i])) { skip.push(s[i].name); continue; }
                try { anchorTo(s[i], c.time, (k % 3) / 2, Math.floor(k / 3) / 2); n++; } catch (e) { skip.push(s[i].name); }
            }
            return "Anchor point to the " + SPOT[k] + " of " + n + " layer(s); nothing moved on screen." + (skip.length ? " Skipped: " + skip.join(", ") : "");
        };
    }
    for (var ak = 0; ak < 9; ak++) A["a" + (ak + 1)] = anchorAction(ak);
    A.fit = function () {
        var c = needComp(), s = needSel(c), i, L, r, k, sc, n = 0;
        for (i = 0; i < s.length; i++) {
            L = s[i]; if (!isAV(L)) continue;
            r = box(L, c.time); if (!r.width || !r.height) continue;
            k = Math.max(c.width / r.width, c.height / r.height) * 100;   // fill the frame, no empty edges
            sc = tg(L).property("ADBE Scale"); if (sc.numKeys) continue;
            try { anchorToCenter(L, c.time); } catch (e) { }
            sc.setValue(sc.value.length > 2 ? [k, k, k] : [k, k]);
            if (tg(L).property("ADBE Position").numKeys === 0 && !L.parent) { var v = tg(L).property("ADBE Position").value; tg(L).property("ADBE Position").setValue(v.length > 2 ? [c.width / 2, c.height / 2, v[2]] : [c.width / 2, c.height / 2]); }
            n++;
        }
        return "Scaled " + n + " layer(s) to fill the frame (aspect kept).";
    };
    function flip(axis) {
        var c = needComp(), s = needSel(c), i, sc, v, k, n = 0;
        for (i = 0; i < s.length; i++) {
            if (!isAV(s[i])) continue;
            sc = tg(s[i]).property("ADBE Scale");
            if (sc.numKeys) { for (k = 1; k <= sc.numKeys; k++) { v = sc.keyValue(k).slice(0); v[axis] = -v[axis]; sc.setValueAtKey(k, v); } }
            else { v = sc.value.slice(0); v[axis] = -v[axis]; sc.setValue(v); }
            n++;
        }
        return "Mirrored " + n + " layer(s) " + (axis === 0 ? "left-right" : "top-bottom") + " (around each anchor point; press again to undo).";
    }
    A.flipH = function () { return flip(0); };
    A.flipV = function () { return flip(1); };

    // TIME
    A.freeze = function () {
        var c = needComp(), s = needSel(c), i, L, tr, v, n = 0, skip = [];
        for (i = 0; i < s.length; i++) {
            L = s[i];
            if (!L.canSetTimeRemapEnabled) { skip.push(L.name); continue; }
            v = c.time - L.startTime;   // the source frame showing now
            if (!L.timeRemapEnabled) L.timeRemapEnabled = true;
            tr = L.property("ADBE Time Remapping");
            v = Math.max(0, Math.min(v, tr.maxValue !== undefined ? tr.maxValue : v));
            while (tr.numKeys > 0) tr.removeKey(1);
            tr.setValue(v);
            n++;
        }
        return "Froze " + n + " layer(s) on the current frame (Time Remap; press U to see it)." + (skip.length ? " Can't freeze: " + skip.join(", ") : "");
    };
    A.trim = function () {
        var c = needComp(), s = needSel(c), i, t = c.time, n = 0;
        if (!confirm("Cut the selected layers so they END at the playhead?\n(No = make them START at the playhead)")) {
            for (i = 0; i < s.length; i++) if (s[i].outPoint > t) { s[i].inPoint = t; n++; }
            return "Trimmed the start of " + n + " layer(s) to the playhead.";
        }
        for (i = 0; i < s.length; i++) if (s[i].inPoint < t) { s[i].outPoint = t; n++; }
        return "Trimmed the end of " + n + " layer(s) to the playhead.";
    };
    A.split = function () {
        var c = needComp(), s = needSel(c), i, t = c.time, n = 0, d;
        for (i = 0; i < s.length; i++) if (s[i].inPoint < t && s[i].outPoint > t) { d = s[i].duplicate(); s[i].outPoint = t; d.inPoint = t; n++; }
        return "Split " + n + " layer(s) at the playhead.";
    };
    A.reverse = function () {
        var c = needComp(), s = needSel(c), i, L, n = 0, skip = [];
        for (i = 0; i < s.length; i++) {
            L = s[i];
            if (L.canSetTimeRemapEnabled && !L.timeRemapEnabled) {
                var len = L.outPoint - L.inPoint, src0 = L.inPoint - L.startTime, tr;
                L.timeRemapEnabled = true; tr = L.property("ADBE Time Remapping");
                while (tr.numKeys > 0) tr.removeKey(1);
                tr.setValueAtTime(L.inPoint, src0 + len - c.frameDuration);
                tr.setValueAtTime(L.outPoint - c.frameDuration, src0);
                n++;
            } else skip.push(L.name);
        }
        return "Reversed " + n + " layer(s) with Time Remap." + (skip.length ? " Skipped (no footage, or Time Remap already on): " + skip.join(", ") : "");
    };
    A.seq = function () {
        var c = needComp(), s = needSel(c), i, t, step = 0, txt;
        if (s.length < 2) throw new Error("select at least two layers.");
        txt = prompt("Gap between layers in frames (negative = overlap):", "0"); if (txt === null) return "Cancelled.";
        step = (parseFloat(txt) || 0) * c.frameDuration;
        s.sort(function (a, b) { return a.index - b.index; });
        t = s[0].inPoint;
        for (i = 0; i < s.length; i++) { s[i].startTime += t - s[i].inPoint; t = s[i].outPoint + step; }
        return "Placed " + s.length + " layers one after another (top first).";
    };
    A.ease = function () {
        var c = needComp(), s = needSel(c), i, j, k, p, n = 0, props = [];
        for (i = 0; i < s.length; i++) { var sp = s[i].selectedProperties; for (j = 0; j < sp.length; j++) if (sp[j].propertyType === PropertyType.PROPERTY && sp[j].numKeys) props.push(sp[j]); }
        if (!props.length) throw new Error("select keyframes (or a property with keyframes) first.");
        for (i = 0; i < props.length; i++) {
            p = props[i];
            var ks = p.selectedKeys && p.selectedKeys.length ? p.selectedKeys : null, all = [];
            if (!ks) for (k = 1; k <= p.numKeys; k++) all.push(k);
            ks = ks || all;
            for (k = 0; k < ks.length; k++) {
                var d = 1, v = p.keyValue(ks[k]), a = [], b = [], m;
                if (v && v.length && !(p.propertyValueType === PropertyValueType.TwoD_SPATIAL || p.propertyValueType === PropertyValueType.ThreeD_SPATIAL)) d = v.length;
                for (m = 0; m < d; m++) { a.push(new KeyframeEase(0, 75)); b.push(new KeyframeEase(0, 75)); }
                try { p.setTemporalEaseAtKey(ks[k], a, b); n++; } catch (e) { }
            }
        }
        return "Strong ease (75 %) on " + n + " keyframe(s) - smoother than F9's 33 %.";
    };

    // EFFECTS (on the selected layers, or on a new adjustment layer when nothing is selected)
    function targets(c, label) {
        var s = sel(c), L;
        if (s.length) return s;
        L = c.layers.addSolid([1, 1, 1], label, c.width, c.height, c.pixelAspect, c.duration); L.adjustmentLayer = true; L.label = 5;
        return [L];
    }
    function addFx(match, label, setup, msg) {
        var c = needComp(), t = targets(c, label), i, e, n = 0;
        for (i = 0; i < t.length; i++) { if (!isAV(t[i])) continue; e = fx(t[i], match); if (setup) setup(e, c); n++; }
        return msg + " on " + n + " layer(s)" + (sel(c).length ? "." : " (new adjustment layer, nothing was selected).");
    }
    A.blur = function () { return addFx("ADBE Gaussian Blur 2", "Blur", function (e) { setFx(e, "ADBE Gaussian Blur 2-0001", 20); setFx(e, "ADBE Gaussian Blur 2-0003", 1); }, "Gaussian Blur 20 (edges kept)"); };
    A.lens = function () { return addFx("ADBE Camera Lens Blur", "Lens blur", function (e) { setFx(e, "ADBE Camera Lens Blur-0001", 12); }, "Camera Lens Blur 12"); };
    A.glow = function () { return addFx("ADBE Glo2", "Glow", function (e) { setFx(e, "ADBE Glo2-0002", 60); setFx(e, "ADBE Glo2-0003", 25); setFx(e, "ADBE Glo2-0004", 1.2); }, "Glow (soft)"); };
    A.shadow = function () { return addFx("ADBE Drop Shadow", "Shadow", function (e) { setFx(e, "ADBE Drop Shadow-0002", 90); setFx(e, "ADBE Drop Shadow-0004", 12); setFx(e, "ADBE Drop Shadow-0005", 30); }, "Soft drop shadow"); };
    A.fill = function () {
        var col = pickColor([0.15, 0.39, 0.85]); if (!col) return "Cancelled.";
        return addFx("ADBE Fill", "Fill", function (e) { setFx(e, "ADBE Fill-0002", col); }, "Fill colour");
    };
    A.tint = function () { return addFx("ADBE Tint", "Tint", function (e) { setFx(e, "ADBE Tint-0003", 100); }, "Black & white (Tint)"); };

    // OUTPUT
    A.frame = function () {
        var c = needComp(), f, rq, om, fname = safe(c.name) + "_" + Math.round(c.time / c.frameDuration) + ".png";
        f = File.saveDialog("Save the current frame as PNG", "PNG:*.png");
        if (!f) return "Cancelled.";
        if (String(f.name).toLowerCase().indexOf(".png") < 0) f = new File(f.fsName + ".png");
        try { c.saveFrameToPng(c.time, f); return "Saving the frame to " + f.fsName + " (it appears in a moment)."; }
        catch (e) {   // older builds: one-frame render queue item
            rq = app.project.renderQueue.items.add(c);
            rq.timeSpanStart = c.time; rq.timeSpanDuration = c.frameDuration;
            om = rq.outputModule(1);
            try { om.applyTemplate("PNG Sequence"); } catch (e2) { try { om.applyTemplate("Photoshop"); } catch (e3) { } }
            om.file = f;
            return "Added the frame to the Render Queue - press Render there. (" + fname + ")";
        }
    };

    // ------------------------------------------------------------ panel
    var GROUPS = [
        ["LAYERS", [["Solid", "solid", "Comp-size solid in a colour you pick"], ["Null", "nul", "Null in the centre; with layers selected it sits between them and they are parented to it"],
                    ["Shape", "shape", "Rounded square shape layer in the centre"], ["Adjust", "adjust", "Adjustment layer above the selection"],
                    ["Camera", "camera", "50 mm camera that frames the comp exactly"], ["Light", "light", "Point light for 3D layers"]]],
        ["ARRANGE", [["Pre-comp", "precomp", "Pre-compose the selected layers (all attributes moved, trimmed to them)"], ["Center", "center", "Anchor to the middle of the content, then the layer to the comp centre"],
                     ["Anchor", "anchor", "Anchor point to the middle of the content - nothing moves on screen"], ["Fit", "fit", "Scale to fill the frame, aspect kept, centred"],
                     ["Flip H", "flipH", "Mirror left-right"], ["Flip V", "flipV", "Mirror top-bottom"]]],
        ["ANCHOR", [["\u2196", "a1", "Anchor to the top-left of the content - nothing moves on screen"], ["\u2191", "a2", "Anchor to the top of the content - nothing moves on screen"], ["\u2197", "a3", "Anchor to the top-right of the content - nothing moves on screen"], ["\u2190", "a4", "Anchor to the left of the content - nothing moves on screen"], ["\u2022", "a5", "Anchor to the middle of the content - nothing moves on screen"], ["\u2192", "a6", "Anchor to the right of the content - nothing moves on screen"], ["\u2199", "a7", "Anchor to the bottom-left of the content - nothing moves on screen"], ["\u2193", "a8", "Anchor to the bottom of the content - nothing moves on screen"], ["\u2198", "a9", "Anchor to the bottom-right of the content - nothing moves on screen"]]],
        ["TIME", [["Freeze", "freeze", "Hold the current frame for the whole layer (Time Remap)"], ["Trim", "trim", "Cut the selected layers at the playhead"],
                  ["Split", "split", "Split the selected layers at the playhead"], ["Reverse", "reverse", "Play footage / pre-comps backwards (Time Remap)"],
                  ["Seq", "seq", "Place the selected layers one after another"], ["Ease", "ease", "Strong 75 % ease on the selected keyframes"]]],
        ["EFFECTS", [["Blur", "blur", "Gaussian Blur on the selection (or a new adjustment layer)"], ["Lens blur", "lens", "Camera Lens Blur on the selection (or a new adjustment layer)"],
                     ["Glow", "glow", "Soft glow"], ["Shadow", "shadow", "Soft drop shadow"], ["Fill", "fill", "Fill with a colour you pick"], ["Tint", "tint", "Black & white"]]],
        ["OUTPUT", [["Save frame", "frame", "Save the current frame as a PNG"]]]
    ];

    function run(key, name, msgLine) {
        var r;
        app.beginUndoGroup(TITLE + ": " + name);
        try { r = A[key](); msgLine.text = r; }
        catch (e) { msgLine.text = name + ": " + e.message; }
        finally { app.endUndoGroup(); }
    }

    function buildUI(host) {
        var win = (host instanceof Panel) ? host : new Window("palette", TITLE, undefined, { resizeable: true });
        var g, r, i, j, b, items, msg;
        win.orientation = "column"; win.alignChildren = ["fill", "top"]; win.margins = 8; win.spacing = 4;
        msg = { text: "" };
        for (i = 0; i < GROUPS.length; i++) {
            var lb = win.add("statictext", undefined, GROUPS[i][0]);
            try { lb.graphics.font = ScriptUI.newFont("dialog", "BOLD", 9); } catch (e) { }
            items = GROUPS[i][1];
            for (j = 0; j < items.length; j++) {
                if (j % 3 === 0) { r = win.add("group"); r.orientation = "row"; r.alignChildren = ["fill", "center"]; r.spacing = 4; }
                b = r.add("button", undefined, items[j][0]);
                b.preferredSize = [92, 24]; b.helpTip = items[j][2];
                (function (b, key, name) { b.onClick = function () { run(key, name, msg); }; })(b, items[j][1], items[j][0]);
            }
        }
        var line = win.add("statictext", undefined, "Select layers, click a tool. Ctrl+Z undoes it.", { multiline: true });
        line.preferredSize = [290, 34];
        msg = line;   // buttons read msg when clicked, so they report here
        win.layout.layout(true);
        win.onResizing = win.onResize = function () { this.layout.resize(); };
        return win;
    }

    try { $.global.QuickTools = A; } catch (e0) { }
    if (typeof Panel !== "undefined" && typeof Window !== "undefined") {
        var w = buildUI(thisObj);
        if (w instanceof Window) { w.center(); w.show(); } else { w.layout.layout(true); }
    }
})(this);
