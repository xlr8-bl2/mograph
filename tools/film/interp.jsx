    // ================================================================== the film interpreter (ES3, AE 2020+)
    // Builds the master comp from FILM (layers and keyframes written by tools/film/*.js). No expressions.
    var FILM = __FILM__;
    var FILM_ITEMS = {};

    function f3(v, three) { if (!three) return [v[0], v[1]]; return [v[0], v[1], v.length > 2 ? v[2] : 0]; }
    function fixVal(p, v, three) {
        if (p === "pos" || p === "anchor" || p === "scale") return f3(p === "scale" && v.length < 3 ? [v[0], v[1], 100] : v, three);
        if (p === "fill" || p === "stroke") return [v[0], v[1], v[2]];
        return v;
    }
    function rowsFix(rows, p, three) { var r = [], i; for (i = 0; i < rows.length; i++) r.push([rows[i][0], fixVal(p, rows[i][1], three), rows[i][2], rows[i][3], rows[i][4]]); return r; }
    function setP(prop, P, p, three) {
        if (!prop || !P) return;
        if (P.k) K(prop, rowsFix(P.k, p, three));
        else prop.setValue(fixVal(p, P.v, three));
    }
    function filmFootage(dir, key, into) {
        if (FILM_ITEMS[key]) return FILM_ITEMS[key];
        var a = FILM.assets[key], f = new File(dir.fsName + "/" + a.file), it;
        if (!f.exists) throw new Error("Missing file: " + a.file + " (keep the Markpedia folder next to the script)");
        it = app.project.importFile(new ImportOptions(f)); it.parentFolder = into;
        FILM_ITEMS[key] = it; return it;
    }
    // a TextFlow phrase: its own comp (the size of the text box), built by TextFlow itself - real text animators,
    // no expressions - and placed in the world like a card. Comp times line up with the film comp (start time 0).
    function tfHex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255, 1]; }
    // built straight into the film comp: a real 3D text layer, so the film's camera, depth and parents move it.
    // TextFlow keys its own position round the comp centre; an offset null puts that centre on the layer's place.
    function tfText(D0, c) {
        var T = $.global.TextFlow, x = D0.tf, r, o, i;
        if (!T) throw new Error("TextFlow did not load");
        o = { font: x.bold ? "Arial-BoldMT" : "ArialMT", size: x.size, tracking: x.tracking || 0,
              colors: { a: tfHex(x.colors.a), b: tfHex(x.colors.b), dark: tfHex(x.colors.dark), bg: tfHex(x.colors.bg || "#FFFFFF") },
              accentMode: null, depth: false, extend: false, overlap: 0, tweak: {} };
        r = T.buildPhrase(c, x.raw, x.S, o, x.start);
        for (i = 0; i < r.warnings.length; i++) MK.warn.push(D0.name + ": " + r.warnings[i]);
        return r.layer;
    }
    function shapeLayer(comp, L) {
        var S0 = SL(comp, L.name), gi = addGroup(S0, "shape"), ii, g;
        if (L.type === "rect") { ii = addItem(S0, gi, "ADBE Vector Shape - Rect"); I(S0, gi, ii).name = "rect"; }
        else if (L.type === "ellipse") { ii = addItem(S0, gi, "ADBE Vector Shape - Ellipse"); I(S0, gi, ii).name = "ell"; }
        else { ii = pathItem(S0, gi, L.pts, !!L.closed); I(S0, gi, ii).name = "path"; }
        if (L.props.fill) { ii = addItem(S0, gi, "ADBE Vector Graphic - Fill"); I(S0, gi, ii).name = "fill"; }
        if (L.props.stroke) {
            ii = addItem(S0, gi, "ADBE Vector Graphic - Stroke"); I(S0, gi, ii).name = "stroke";
            try { I(S0, gi, ii).property("ADBE Vector Stroke Line Cap").setValue(2); I(S0, gi, ii).property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) { }
        }
        if (L.props.trim || L.props.trimS) { ii = addItem(S0, gi, "ADBE Vector Filter - Trim"); I(S0, gi, ii).name = "trim"; }
        return S0;
    }
    function shapeProp(L0, item, mn) { return vroot(L0).property("shape").property("ADBE Vectors Group").property(item).property(mn); }

    // time remap keys: ours first, then every key After Effects made itself is removed
    function remapKeys(lay, P) {
        var trp = lay.property("ADBE Time Remapping"), keep = {}, i;
        K(trp, P.k);
        for (i = 0; i < P.k.length; i++) keep[Math.round(fr(P.k[i][0]) * FPS)] = 1;
        for (i = trp.numKeys; i >= 1; i--) if (!keep[Math.round(trp.keyTime(i) * FPS)]) trp.removeKey(i);
    }
    function buildFilm(dir, onepComp) {
        var comp, fold, i, j, L, D0, lay, made = {}, P, a, p, m, mk, three, cam;
        fold = app.project.items.addFolder("film footage"); fold.parentFolder = MK.folder;
        comp = app.project.items.addComp(FILM.title, CW, CH, 1, FILM.dur, FILM.fps);
        comp.parentFolder = MK.folder; comp.motionBlur = true;
        // the comp starts at 0 (no start timecode: scripted key times must not shift); the comment says where it sits in the film
        try { comp.comment = "Starts at " + FILM.T0.toFixed(3) + " s of the voiceover (Part 1 ends on the frame before)."; } catch (e0) { }
        try { comp.shutterAngle = 180; } catch (e1) { }
        for (i = 0; i < FILM.layers.length; i++) {
            D0 = FILM.layers[i]; three = !!D0.three;
            if (D0.type === "null") { lay = comp.layers.addNull(comp.duration); }
            else if (D0.type === "camera") {
                lay = comp.layers.addCamera(D0.name, [CW / 2, CH / 2]);
                try { lay.autoOrient = AutoOrientType.NO_AUTO_ORIENT; } catch (e2) { }
                lay.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(FILM.zoom);
                cam = lay;
            }
            else if (D0.type === "image" || D0.type === "video") { lay = comp.layers.add(filmFootage(dir, D0.src, fold)); if (D0.type === "video") { try { lay.audioEnabled = false; } catch (e3) { } } }
            else if (D0.type === "precomp") {
                // "hero_row": the paid order row of the one-platform beat (its own comp), carried on by scene 2
                if (D0.src === "hero_row") { if (!made._hero) made._hero = heroRowComp(MK.folder); lay = comp.layers.add(made._hero); }
                else lay = comp.layers.add(onepComp);
                // time remapping (hold the first frame while the camera arrives); set before the in/out points so the layer may outlast its source
                if (D0.props.tr) { lay.timeRemapEnabled = true; }
            }
            else if (D0.type === "tf") {
                p = (D0.props.pos && D0.props.pos.v) || [0, 0, 0];
                m = comp.layers.addNull(comp.duration); m.name = D0.name + " (text place)"; m.threeDLayer = true;
                m.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0, 0]);
                m.property("ADBE Transform Group").property("ADBE Position").setValue([p[0] - CW / 2, p[1] - CH / 2, p[2] || 0]);
                try { m.inPoint = D0.in; m.outPoint = D0.out; } catch (eN) { }
                if (!made._tfOff) made._tfOff = {};
                made._tfOff[D0.id] = m;
                lay = tfText(D0, comp);
            }
            else if (D0.type === "text") {
                lay = TXT(comp, " ", { size: D0.fsize, color: D0.color.replace("#", ""), just: D0.just, track: D0.track || 0, font: D0.font && D0.font.bold ? VIDEO_BOLD : VIDEO_FONT, name: D0.name });
            }
            else if (D0.type === "adjust") { lay = comp.layers.addSolid([1, 1, 1], D0.name, CW, CH, 1, comp.duration); lay.adjustmentLayer = true; }
            else lay = shapeLayer(comp, D0);
            lay.name = D0.name;
            if (D0.type !== "camera" && three) lay.threeDLayer = true;
            made[D0.id] = lay;
            // time span (video: its clip time lines up through startTime)
            if (D0.type === "video" || D0.type === "precomp") lay.startTime = D0.in - (D0.clipT || 0);
            if (D0.type === "precomp" && D0.props.tr) remapKeys(lay, D0.props.tr);
            try { lay.inPoint = D0.in; lay.outPoint = D0.out; } catch (e4) { }
            if (D0.type !== "camera" && D0.type !== "null") { try { lay.motionBlur = !!D0.mb; } catch (e5) { } }
            if (D0.blend === "screen") lay.blendingMode = BlendingMode.SCREEN;
            if (D0.blend === "multiply") lay.blendingMode = BlendingMode.MULTIPLY;
            if (D0.blend === "add") lay.blendingMode = BlendingMode.ADD;
            // transform
            P = D0.props;
            if (D0.type !== "camera" && D0.type !== "adjust" && D0.type !== "tf") setP(A(lay), P.anchor, "anchor", three);
            if (D0.type !== "adjust" && D0.type !== "tf") setP(tr(lay, "ADBE Position"), P.pos, "pos", three);
            if (D0.type !== "camera" && D0.type !== "tf") setP(S(lay), P.scale, "scale", three);
            if (three) { setP(tr(lay, "ADBE Rotate X"), P.rx, "rx", true); setP(tr(lay, "ADBE Rotate Y"), P.ry, "ry", true); }
            setP(tr(lay, "ADBE Rotate Z"), P.rz, "rz", three);
            if (D0.type !== "camera" && D0.type !== "null") setP(O(lay), P.op, "op", three);
            if (D0.type === "camera" && P.zoom) setP(lay.property("ADBE Camera Options Group").property("ADBE Camera Zoom"), P.zoom, "zoom", true);
            // shape contents
            if (D0.type === "rect") { setP(shapeProp(lay, "rect", "ADBE Vector Rect Size"), P.size, "size"); setP(shapeProp(lay, "rect", "ADBE Vector Rect Roundness"), P.round, "round"); }
            if (D0.type === "ellipse") setP(shapeProp(lay, "ell", "ADBE Vector Ellipse Size"), P.size, "size");
            if (P.fill) setP(shapeProp(lay, "fill", "ADBE Vector Fill Color"), P.fill, "fill");
            if (P.stroke) { setP(shapeProp(lay, "stroke", "ADBE Vector Stroke Color"), P.stroke, "stroke"); setP(shapeProp(lay, "stroke", "ADBE Vector Stroke Width"), P.sw, "sw"); }
            if (P.trim) setP(shapeProp(lay, "trim", "ADBE Vector Trim End"), P.trim, "trim");
            if (P.trimS) setP(shapeProp(lay, "trim", "ADBE Vector Trim Start"), P.trimS, "trimS");
            // text: one hold key per change
            if (D0.type === "text") {
                if (P.text.k) { for (j = 0; j < P.text.k.length; j++) setText(lay, P.text.k[j][0], P.text.k[j][1]); }
                else setText(lay, null, P.text.v);
            }
            // rounded corners on footage: a fixed mask; reveal masks: a keyed rectangle
            if (D0.shape && D0.shape.r && (D0.type === "image" || D0.type === "video")) {
                a = FILM.assets[D0.src];
                m = lay.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); m = lay.property("ADBE Mask Parade").property(1);
                m.property("ADBE Mask Shape").setValue(rrShape(a.w / 2, a.h / 2, a.w, a.h, D0.shape.r));
            }
            if (P.mask) {
                mk = lay.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); mk = lay.property("ADBE Mask Parade").property(lay.property("ADBE Mask Parade").numProperties);
                if (lay.property("ADBE Mask Parade").numProperties > 1) mk.maskMode = MaskMode.INTERSECT;
                if (D0.feather) mk.property("ADBE Mask Feather").setValue([D0.feather, D0.feather]);
                if (D0.circ) {      // a circle [cx, cy, r] (layer px), keyed
                    if (P.mask.k) { for (j = 0; j < P.mask.k.length; j++) { p = P.mask.k[j][1]; P.mask.k[j] = [P.mask.k[j][0], rrShape(p[0], p[1], 2 * Math.max(0.5, p[2]), 2 * Math.max(0.5, p[2]), Math.max(0.5, p[2])), P.mask.k[j][2], P.mask.k[j][3], P.mask.k[j][4]]; } K(mk.property("ADBE Mask Shape"), P.mask.k); }
                    else { p = P.mask.v; mk.property("ADBE Mask Shape").setValue(rrShape(p[0], p[1], 2 * p[2], 2 * p[2], p[2])); }
                }
                else if (P.mask.k) { for (j = 0; j < P.mask.k.length; j++) { p = P.mask.k[j][1]; P.mask.k[j] = [P.mask.k[j][0], rrShape((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, Math.max(0.5, p[2] - p[0]), Math.max(0.5, p[3] - p[1]), D0.shape && D0.shape.r ? Math.min(D0.shape.r, (p[2] - p[0]) / 2, (p[3] - p[1]) / 2) : 0), P.mask.k[j][2], P.mask.k[j][3], P.mask.k[j][4]]; } K(mk.property("ADBE Mask Shape"), P.mask.k); }
                else { p = P.mask.v; mk.property("ADBE Mask Shape").setValue(rrShape((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, p[2] - p[0], p[3] - p[1], 0)); }
            }
            // Gaussian blur (edges not repeated, so a blurring layer spreads past its bounds instead of clipping)
            if (P.blur) {
                j = fxAdd(lay, "ADBE Gaussian Blur 2");
                fset(lay, j, ["Repeat Edge Pixels", "ADBE Gaussian Blur 2-0003"], D0.type === "adjust" ? 1 : 0);
                setP(blurProp(lay, j), P.blur, "blur");
            }
        }
        // parents, without After Effects compensating the child
        for (i = 0; i < FILM.layers.length; i++) {
            D0 = FILM.layers[i];
            if (made._tfOff && made._tfOff[D0.id]) {      // text -> its place null -> the scene parent
                if (D0.parent) made._tfOff[D0.id].setParentWithJump ? made._tfOff[D0.id].setParentWithJump(made[D0.parent]) : (made._tfOff[D0.id].parent = made[D0.parent]);
                if (typeof made[D0.id].setParentWithJump === "function") made[D0.id].setParentWithJump(made._tfOff[D0.id]); else made[D0.id].parent = made._tfOff[D0.id];
                continue;
            }
            if (!D0.parent) continue;
            if (typeof made[D0.id].setParentWithJump === "function") made[D0.id].setParentWithJump(made[D0.parent]); else made[D0.id].parent = made[D0.parent];
        }
        for (i = 0; i < FILM.markers.length; i++) marker(cam || comp.layer(1), FILM.markers[i][0], FILM.markers[i][1]);
        return comp;
    }
