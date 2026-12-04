/*  Growth_Arrow.jsx  -  the "bar chart + rising arrow" icon, lit up, in a rounded box with a sparkling edge light.
    Run: File > Scripts > Run Script File...  (After Effects 2020+)
    ONE CONTROL: the "Controls" layer has a Progress slider with two linear keyframes (0 at 0 s, 100 at 4.6 s).
    Everything - bars, line, head, glow, light sweep, edge light - is an expression of Progress, so you ease
    that one curve (F9, or the Graph Editor) and the whole animation follows.  Slide the second keyframe to
    make it faster or slower.  The sparkles' twinkle runs on its own.

    Main comp "Growth Arrow":
      Sparkles          twinkling 4-point stars trailing the edge light (all by expression - no keys)
      Controls          the Progress slider (the only keyframes)
      Edge Light        the light on the box edge: Trim Paths End grows it in, Offset runs it round,
                          Start shrinks it away (all from Progress).  Sparkles and halo follow it.
      Edge Light Halo   wide blurred cyan copy (follows Edge Light by expression)
      Graph             the icon (pre-comp) with CC Light Sweep (a light passes over it)
                          and a blue glow (Drop Shadow, flares as it comes in)
      Box               the rounded rectangle (shape layer, no animation; soft card shadow)
      Background
    Pre-comp "Growth Arrow Graph":
      Bar 1..6    Scale 0 -> 100 % from the bottom edge, each as the line passes over it
      Arrow Line  Trim Paths End 0 -> 100 %  (draws the zigzag)
      Arrow Head  Scale 0 -> 100 % as the line starts its last climb; Position follows the tip.
      (all driven by Progress in the main comp)

    Graph geometry is measured from the reference icon (six bars cut parallel to a 45-degree zigzag,
    open two-stroke arrow head).  LIGHT_SCENE = true (default): white scene, black graph, blue/cyan light
    made of soft coloured halos (they show on white).  LIGHT_SCENE = false: dark scene, additive light.  */
(function () {
    var LIGHT_SCENE = true;         // true: white scene, black graph, coloured (blue) light.  false: dark scene, additive light
    var COLOR = LIGHT_SCENE ? [0.06, 0.07, 0.09] : [0.86, 0.9, 0.97];   // graph colour (0-1 RGB)
    var BG = LIGHT_SCENE ? [1, 1, 1] : [0.03, 0.045, 0.085];             // background (set BG = null for none)
    var SIZE = 1080, FPS = 30, DUR = 5;
    // the box and its light
    var BOX = [860, 680], BOX_R = 70;               // size and corner radius (comp pixels)
    var BOX_FILL = LIGHT_SCENE ? [0.975, 0.98, 0.99] : [0.065, 0.085, 0.14];
    var BOX_LINE = LIGHT_SCENE ? [0.85, 0.875, 0.92] : [0.16, 0.21, 0.32], BOX_LINE_W = LIGHT_SCENE ? 2 : 3;
    var LIGHT = LIGHT_SCENE ? [0.1, 0.72, 1] : [0.4, 0.78, 1];      // light colours: cyan
    var LIGHT_B = LIGHT_SCENE ? [0.1, 0.36, 1] : [0.15, 0.42, 1];   //                and blue
    var LIGHT_LEN = 28;             // light length, % of the edge
    var LIGHT_LOOPS = 1.25;         // times round the box
    var SPARKS = 14;                // sparkles in the trail
    var K = 8.5;                    // 1 icon pixel = 8.5 comp pixels (icon is about 71 x 52), sits inside the box
    var C = [85.5, 74];             // icon centre -> comp centre

    // ---- measured shape (icon pixels) ----
    var PTS = [[50.5, 99], [77.45, 72.05], [86.7, 81.3], [118, 50]];   // line centre, all 45 degrees
    var STROKE = 4.4;               // line and head thickness
    var HEAD = 15.5;                // length of each arrow-head leg
    var BASE = 100;                 // bottom of the bars
    var BAR_X = 53, BAR_W = 7, BAR_PITCH = 10, BAR_N = 6;
    var CLEAR = 4.25;               // distance from the line's centre to the bar tops (half stroke + white gap)

    // ---- timing (seconds) ----
    var LINE_START = 0.6, LINE_DUR = 1.3;       // the graph builds after the light has started
    var LIGHT_IN = 0.0, LIGHT_IN_DUR = 0.6, LIGHT_OUT_DUR = 0.8;   // light grows in / shrinks away (ends at DUR - 0.4)
    var BAR_DUR = 0.45;
    var HEAD_DUR = 0.2;

    function lineY(x) {
        var i, a, b;
        for (i = 0; i < PTS.length - 1; i++) {
            a = PTS[i]; b = PTS[i + 1];
            if (x <= b[0] || i === PTS.length - 2) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
        }
        return PTS[0][1];
    }
    function distToLine(x, y) {
        var best = 1e9, i, a, b, dx, dy, t, px, py, d;
        for (i = 0; i < PTS.length - 1; i++) {
            a = PTS[i]; b = PTS[i + 1]; dx = b[0] - a[0]; dy = b[1] - a[1];
            t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy);
            t = Math.max(0, Math.min(1, t));
            px = a[0] + dx * t - x; py = a[1] + dy * t - y; d = Math.sqrt(px * px + py * py);
            if (d < best) best = d;
        }
        return best;
    }
    function topAt(x) {             // highest y under the line that keeps CLEAR away from it
        var lo = lineY(x), hi = lo + 40, m, k;
        for (k = 0; k < 40; k++) { m = (lo + hi) / 2; if (distToLine(x, m) < CLEAR) lo = m; else hi = m; }
        return Math.min(hi, BASE);
    }
    function totalLen() {
        var s = 0, i;
        for (i = 0; i < PTS.length - 1; i++) s += Math.sqrt(Math.pow(PTS[i + 1][0] - PTS[i][0], 2) + Math.pow(PTS[i + 1][1] - PTS[i][1], 2));
        return s;
    }
    function lenTo(x) {             // length of line drawn when the tip reaches x
        var s = 0, i, a, b, f;
        for (i = 0; i < PTS.length - 1; i++) {
            a = PTS[i]; b = PTS[i + 1];
            f = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])));
            s += f * Math.sqrt(Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2));
            if (f < 1) break;
        }
        return s;
    }

    function contents(L) { return L.property("ADBE Root Vectors Group"); }
    function group(L, name) {
        var g = contents(L).addProperty("ADBE Vector Group"); g.name = name;
        return g.property("ADBE Vectors Group");
    }
    function path(v, pts, closed, name) {
        var s = v.addProperty("ADBE Vector Shape - Group"), sh = new Shape();
        s.name = name; sh.vertices = pts; sh.closed = closed;
        s.property("ADBE Vector Shape").setValue(sh);
        return s;
    }
    function fill(v, colour) { v.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(colour || COLOR); }
    function stroke(v, colour, width, cap) {
        var st = v.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(colour || COLOR);
        st.property("ADBE Vector Stroke Width").setValue(width || STROKE * K);
        st.property("ADBE Vector Stroke Line Cap").setValue(cap || 1);    // 1 butt, 2 round
        st.property("ADBE Vector Stroke Line Join").setValue(1);   // miter: sharp corners
        try { st.property("ADBE Vector Stroke Miter Limit").setValue(10); } catch (e) { }
    }
    function tr(L, p) { return L.property("ADBE Transform Group").property(p); }
    function roundRect(w, h, r) {   // closed bezier, clockwise from the top-left straight
        var k = 0.5523 * r, a = w / 2, b = h / 2, sh = new Shape();
        sh.vertices = [[-a + r, -b], [a - r, -b], [a, -b + r], [a, b - r], [a - r, b], [-a + r, b], [-a, b - r], [-a, -b + r]];
        sh.inTangents = [[-k, 0], [0, 0], [0, -k], [0, 0], [k, 0], [0, 0], [0, k], [0, 0]];
        sh.outTangents = [[0, 0], [k, 0], [0, 0], [0, k], [0, 0], [-k, 0], [0, 0], [0, -k]];
        sh.closed = true;
        return sh;
    }
    // add an effect and set it right away (adding the next effect makes this handle invalid)
    function effect(L, match, values) {
        var e = L.property("ADBE Effect Parade").addProperty(match), k;
        for (k in values) { if (values.hasOwnProperty(k)) { try { e.property(k).setValue(values[k]); } catch (x) { } } }
        return e;
    }
    function fxProp(L, match, prop) {   // look an effect property up again by match name
        var fx = L.property("ADBE Effect Parade"), i;
        for (i = 1; i <= fx.numProperties; i++) if (fx.property(i).matchName === match) return fx.property(i).property(prop);
        return null;
    }
    // ---- one master control: every animated property is an expression of Controls > Progress (0 -> 100),
    // which runs the choreography below from 0 s to T_END.  Ease Progress and everything follows.
    var T_END = DUR - 0.4, MAIN = "", PROG = "";
    function uniqueName(base) {   // expressions find the Controls layer by comp name, so never reuse one
        var n = base, k = 2, i, used;
        do {
            used = false;
            for (i = 1; i <= app.project.numItems; i++) if (app.project.item(i).name === n) { used = true; break; }
            if (used) n = base + " " + (k++);
        } while (used);
        return n;
    }
    function src(v) {
        var i, a = [];
        if (v instanceof Array) { for (i = 0; i < v.length; i++) a.push(src(v[i])); return "[" + a.join(", ") + "]"; }
        return String(Math.round(v * 10000) / 10000);
    }
    function drive(prop, ts, vs) {   // piecewise-linear in "progress time" T; the last value stays as the static value
        var n = ts.length, e = "linear(T, " + src(ts[n - 2]) + ", " + src(ts[n - 1]) + ", " + src(vs[n - 2]) + ", " + src(vs[n - 1]) + ")", i;
        for (i = n - 3; i >= 0; i--)
            e = "T < " + src(ts[i + 1]) + " ? linear(T, " + src(ts[i]) + ", " + src(ts[i + 1]) + ", " + src(vs[i]) + ", " + src(vs[i + 1]) + ") : " + e;
        prop.setValue(vs[n - 1]);
        prop.expression = PROG + e + ";";
    }
    function key(prop, t0, v0, t1, v1) { drive(prop, [t0, t1], [v0, v1]); }
    function toComp(p) { return [(p[0] - C[0]) * K + SIZE / 2, (p[1] - C[1]) * K + SIZE / 2]; }

    app.beginUndoGroup("Growth Arrow");
    try {
        MAIN = uniqueName("Growth Arrow");
        PROG = 'var T = linear(comp("' + MAIN + '").layer("Controls").effect("Progress")("Slider"), 0, 100, 0, ' + src(T_END) + ');\n';
        var c = app.project.items.addComp(uniqueName(MAIN + " Graph"), SIZE, SIZE, 1, DUR, FPS);   // the graph (pre-comp)
        var i, j, L, v, pts, tot = totalLen();

        // bars: anchor on the bottom edge (layer position), top cut along the line
        for (i = 0; i < BAR_N; i++) {
            var xl = BAR_X + i * BAR_PITCH, xr = xl + BAR_W, mid = (xl + xr) / 2;
            pts = [[(xl - mid) * K, 0]];
            for (j = 0; j <= 10; j++) {
                var x = xl + BAR_W * j / 10;
                pts.push([(x - mid) * K, (topAt(x) - BASE) * K]);
            }
            pts.push([(xr - mid) * K, 0]);
            L = c.layers.addShape(); L.name = "Bar " + (i + 1);
            v = group(L, "Bar"); path(v, pts, true, "Path"); fill(v);
            tr(L, "ADBE Position").setValue(toComp([mid, BASE]));
            var t0 = LINE_START + LINE_DUR * lenTo(xl) / tot;     // starts as the line reaches it
            key(tr(L, "ADBE Scale"), t0, [100, 0], t0 + BAR_DUR, [100, 100]);
        }

        // the line: path, then Trim Paths, then the stroke (Trim must sit above the stroke)
        L = c.layers.addShape(); L.name = "Arrow Line";
        v = group(L, "Line");
        pts = [];
        for (i = 0; i < PTS.length; i++) pts.push([(PTS[i][0] - C[0]) * K, (PTS[i][1] - C[1]) * K]);
        path(v, pts, false, "Path");
        v.addProperty("ADBE Vector Filter - Trim").name = "Trim";
        stroke(v);
        // adding a property makes AE drop earlier handles in that group ("Object is invalid"), so look Trim up again
        var trim = contents(L).property("Line").property("ADBE Vectors Group").property("Trim");
        tr(L, "ADBE Position").setValue([SIZE / 2, SIZE / 2]);
        key(trim.property("ADBE Vector Trim End"), LINE_START, 0, LINE_START + LINE_DUR, 100);

        // the head: open corner pointing along +x (two legs at 135 degrees back), tip on the line's tip
        var a = HEAD * Math.SQRT1_2 * K;
        L = c.layers.addShape(); L.name = "Arrow Head";
        v = group(L, "Head");
        path(v, [[-a, -a], [0, 0], [-a, a]], false, "Path");
        stroke(v);
        var follow =
            'var L = thisComp.layer("Arrow Line");\n' +
            'var p = L.content("Line").content("Path").path.points();\n' +
            'var e = clamp(L.content("Line").content("Trim").end / 100, 0, 1);\n' +
            'var len = [], tot = 0, i;\n' +
            'for (i = 0; i < p.length - 1; i++) { len.push(length(p[i], p[i + 1])); tot += len[i]; }\n' +
            'var d = e * tot, seg = 0;\n' +
            'while (seg < len.length - 1 && d > len[seg]) { d -= len[seg]; seg++; }\n' +
            'var a = p[seg], b = p[seg + 1], f = len[seg] ? d / len[seg] : 0;\n' +
            'var pt = a + (b - a) * f;\n';
        tr(L, "ADBE Position").expression = follow + 'L.toComp(pt);';
        // always points along the last climb, like the icon (no flipping at the corners)
        tr(L, "ADBE Rotate Z").expression =
            'var L = thisComp.layer("Arrow Line");\n' +
            'var p = L.content("Line").content("Path").path.points();\n' +
            'var A = L.toComp(p[p.length - 2]), B = L.toComp(p[p.length - 1]);\n' +
            'radiansToDegrees(Math.atan2(B[1] - A[1], B[0] - A[0]));';
        var tHead = LINE_START + LINE_DUR * lenTo(PTS[PTS.length - 2][0]) / tot;   // tip starts the last climb
        key(tr(L, "ADBE Scale"), tHead, [0, 0], tHead + HEAD_DUR, [100, 100]);

        // ================================================= main comp: background, box, lit graph, edge light, sparkles
        // On a light scene light can't be ADDED (white + light = white), so every glow is a coloured soft halo:
        // a Drop Shadow at distance 0 (works on white), blurred blue copies, blue/cyan sparkles, normal blending.
        var graph = c, gp = graph;
        c = app.project.items.addComp(MAIN, SIZE, SIZE, 1, DUR, FPS);
        if (BG) { L = c.layers.addSolid(BG, "Background", SIZE, SIZE, 1); L.locked = true; }
        function blend(E) { if (!LIGHT_SCENE) { try { E.blendingMode = BlendingMode.ADD; } catch (x) { } } }
        function pct(p, x) { var m = 100; try { if (p.hasMax) m = p.maxValue; } catch (e) { } return x / 100 * m; }   // opacity in the effect's own range
        // a soft coloured halo around the layer (Drop Shadow, distance 0); returns its opacity property
        function halo(E, colour, softness, opacity) {
            effect(E, "ADBE Drop Shadow", { "ADBE Drop Shadow-0001": colour, "ADBE Drop Shadow-0004": 0, "ADBE Drop Shadow-0005": softness });
            var op = fxProp(E, "ADBE Drop Shadow", "ADBE Drop Shadow-0002");
            if (op) op.setValue(pct(op, opacity));
            return op;
        }
        function glow(E, radius, intensity) {
            effect(E, "ADBE Glo2", { "ADBE Glo2-0002": 10, "ADBE Glo2-0003": radius, "ADBE Glo2-0004": intensity, "ADBE Glo2-0007": 2,
                                     "ADBE Glo2-0012": LIGHT, "ADBE Glo2-0013": LIGHT_B });
        }

        L = c.layers.addShape(); L.name = "Box";
        v = group(L, "Box");
        var rect = v.addProperty("ADBE Vector Shape - Rect");
        rect.property("ADBE Vector Rect Size").setValue(BOX);
        rect.property("ADBE Vector Rect Roundness").setValue(BOX_R);
        fill(v, BOX_FILL);
        stroke(v, BOX_LINE, BOX_LINE_W);
        tr(L, "ADBE Position").setValue([SIZE / 2, SIZE / 2]);
        if (LIGHT_SCENE) {   // a soft card shadow so the box sits on the white
            effect(L, "ADBE Drop Shadow", { "ADBE Drop Shadow-0001": [0.1, 0.18, 0.35], "ADBE Drop Shadow-0003": 180, "ADBE Drop Shadow-0004": 16, "ADBE Drop Shadow-0005": 60 });
            var bo = fxProp(L, "ADBE Drop Shadow", "ADBE Drop Shadow-0002"); if (bo) bo.setValue(pct(bo, 16));
        }

        // the graph lights up as it comes in: a blue glow flares when the head pops, a light sweeps across while it draws
        var tPop = LINE_START + LINE_DUR * lenTo(PTS[PTS.length - 2][0]) / tot, tEnd = LINE_START + LINE_DUR;
        L = c.layers.add(gp); L.name = "Graph";
        try {   // light sweep first, so the glow takes the sweep's colour too
            effect(L, "CC Light Sweep", { "CC Light Sweep-0002": 25, "CC Light Sweep-0003": 2, "CC Light Sweep-0004": 90,
                                          "CC Light Sweep-0005": 100, "CC Light Sweep-0006": 60, "CC Light Sweep-0007": 3, "CC Light Sweep-0008": LIGHT });
            var sc2 = fxProp(L, "CC Light Sweep", "CC Light Sweep-0001");
            if (sc2) drive(sc2, [LINE_START + 0.2, tEnd + 0.5], [[SIZE * 0.1, SIZE / 2], [SIZE * 0.95, SIZE / 2]]);
        } catch (eSweep) { }   // CC Light Sweep missing: the glow alone still lights it
        var gi;
        if (LIGHT_SCENE) {   // keyed glow: faint while drawing, flare at the end, settle
            halo(L, LIGHT_B, 40, 0);
            gi = fxProp(L, "ADBE Drop Shadow", "ADBE Drop Shadow-0002");
            if (gi) drive(gi, [LINE_START, tPop, tEnd + 0.15, tEnd + 0.9], [pct(gi, 15), pct(gi, 45), pct(gi, 95), pct(gi, 35)]);
        } else {
            glow(L, 40, 0);
            gi = fxProp(L, "ADBE Glo2", "ADBE Glo2-0004");
            if (gi) drive(gi, [LINE_START, tPop, tEnd + 0.15, tEnd + 0.9], [0.3, 1.2, 2.6, 0.7]);
        }

        // the edge light: a bezier copy of the box edge (so sparkles can find points on it)
        var tOut = T_END;
        function edgeLayer(name, strokes) {
            var E = c.layers.addShape(); E.name = name;
            var ev = group(E, "Light"), k;
            var ps = ev.addProperty("ADBE Vector Shape - Group"); ps.name = "Path";
            ps.property("ADBE Vector Shape").setValue(roundRect(BOX[0], BOX[1], BOX_R));
            ev.addProperty("ADBE Vector Filter - Trim").name = "Trim";
            for (k = 0; k < strokes.length; k++) stroke(ev, strokes[k][0], strokes[k][1], 2);   // first stroke is drawn on top
            tr(E, "ADBE Position").setValue([SIZE / 2, SIZE / 2]);
            blend(E);
            return E;
        }
        function trimOf(E, p) { return contents(E).property("Light").property("ADBE Vectors Group").property("Trim").property(p); }

        L = edgeLayer("Edge Light Halo", [[LIGHT_SCENE ? LIGHT : LIGHT_B, 18]]);
        trimOf(L, "ADBE Vector Trim Start").expression = 'thisComp.layer("Edge Light").content("Light").content("Trim").start';
        trimOf(L, "ADBE Vector Trim End").expression = 'thisComp.layer("Edge Light").content("Light").content("Trim").end';
        trimOf(L, "ADBE Vector Trim Offset").expression = 'thisComp.layer("Edge Light").content("Light").content("Trim").offset';
        effect(L, "ADBE Gaussian Blur 2", { "ADBE Gaussian Blur 2-0001": 26, "ADBE Gaussian Blur 2-0003": 1 });
        if (LIGHT_SCENE) tr(L, "ADBE Opacity").setValue(80);

        // light scene: a thin white hot core inside a blue stroke reads as a neon light on white
        L = edgeLayer("Edge Light", LIGHT_SCENE ? [[[1, 1, 1], 2], [LIGHT_B, 6]] : [[[1, 1, 1], 5]]);
        key(trimOf(L, "ADBE Vector Trim End"), LIGHT_IN, 0, LIGHT_IN + LIGHT_IN_DUR, LIGHT_LEN);
        key(trimOf(L, "ADBE Vector Trim Start"), tOut - LIGHT_OUT_DUR, 0, tOut, LIGHT_LEN);
        key(trimOf(L, "ADBE Vector Trim Offset"), LIGHT_IN, 0, tOut, 360 * LIGHT_LOOPS);
        if (LIGHT_SCENE) halo(L, LIGHT, 22, 90); else glow(L, 30, 2.5);

        // sparkles: 4-point stars spread along the light from its head back, twinkling and jittering
        L = c.layers.addShape(); L.name = "Sparkles";
        tr(L, "ADBE Position").setValue([0, 0]); tr(L, "ADBE Anchor Point").setValue([0, 0]);   // groups in comp pixels
        blend(L);
        var SRC = 'var v = thisComp.layer("Edge Light").content("Light"), tr = v.content("Trim");\n' +
                  'var len = (tr.end - tr.start) / 100;\n';
        for (i = 0; i < SPARKS; i++) {
            v = group(L, "Sparkle " + (i + 1));
            var star = v.addProperty("ADBE Vector Shape - Star");
            star.property("ADBE Vector Star Type").setValue(1);
            star.property("ADBE Vector Star Points").setValue(4);
            star.property("ADBE Vector Star Outer Radius").setValue(i === 0 ? 34 : 14 + (i % 3) * 5);
            star.property("ADBE Vector Star Inner Radius").setValue(i === 0 ? 4 : 2.5);
            fill(v, LIGHT_SCENE ? (i % 3 === 1 ? LIGHT : LIGHT_B) : (i % 3 === 1 ? LIGHT : [1, 1, 1]));
            var gt = contents(L).property("Sparkle " + (i + 1)).property("ADBE Vector Transform Group");
            var I = 'var I = ' + i + ', N = ' + SPARKS + ';\n';
            gt.property("ADBE Vector Position").expression = I + SRC +
                'var f = tr.end / 100 + tr.offset / 360 - len * I / N;\nf = f - Math.floor(f);\n' +
                'var j = I === 0 ? [0, 0] : [Math.sin(time * 7 + I * 1.7) * 16, Math.cos(time * 5.3 + I * 2.3) * 16];\n' +
                'add(thisComp.layer("Edge Light").toComp(v.content("Path").path.pointOnPath(f)), j);';
            gt.property("ADBE Vector Scale").expression = I + SRC +
                'var tw = 0.55 + 0.45 * Math.sin(time * (17 + I * 3.1) + I * 2.4);\n' +
                'var s = (1 - I / N * 0.7) * tw * Math.min(1, len * 8) * 100;\n[s, s];';
            gt.property("ADBE Vector Rotation").expression = 'time * 120 + ' + (i * 37);
            gt.property("ADBE Vector Group Opacity").expression = I + SRC +
                'len > 0.002 ? 100 * (1 - I / N) * (0.6 + 0.4 * Math.sin(time * 23 + I * 5)) : 0;';
        }
        if (LIGHT_SCENE) halo(L, LIGHT, 14, 85); else glow(L, 18, 1.6);

        // the one control: Progress 0 -> 100 (two keyframes, linear: ease them your way)
        L = c.layers.addNull(); L.name = "Controls";
        L.property("ADBE Effect Parade").addProperty("ADBE Slider Control").name = "Progress";
        var pg = fxProp(L, "ADBE Slider Control", "ADBE Slider Control-0001");
        pg.setValueAtTime(0, 0); pg.setValueAtTime(T_END, 100);
        L.selected = true;

        c.openInViewer();
    } catch (e) {
        alert("Growth Arrow: " + e.message + (e.line ? " (line " + e.line + ")" : ""));
    } finally {
        app.endUndoGroup();
    }
})();
