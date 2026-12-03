/*
 FastGrid 1.0 - grid builder for After Effects 2020 (v17.0)+
 Install: copy to  Scripts/ScriptUI Panels/FastGrid.jsx  and open from Window > FastGrid.jsx
          (or File > Scripts > Run Script File...)

 Two build modes:
  SHAPE  - ONE shape layer, nested Repeaters. Builds instantly, previews/renders
           fast even with 100k+ cells, tiny memory. Best for potatoes.
  LAYERS - one layer per cell (uses selected layer's source, or a solid).
           Per-cell random scale/rotation/opacity/Z and time stagger.

 Written in plain ES3 (ExtendScript): no JSON, no Array.indexOf, no let/const.
 No expressions, no effects, no per-cell UI work -> light on weak machines.
*/
(function (thisObj) {

    var FG = {};
    var NAME = "FastGrid";
    var MAXAXIS = 10000;     // clamp per axis (shape mode)
    var LAYERWARN = 2000;    // ask before creating more layers than this

    // ---------------------------------------------------------------- utils
    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function now() { return new Date().getTime(); }

    function rgb(h) {
        h = String(h).replace(/[^0-9a-fA-F]/g, "");
        if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
        if (h.length !== 6) h = "FFFFFF";
        return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
    }

    // tiny seeded LCG (ES3 safe: max product ~7e15 < 2^53)
    function rng(seed) {
        var s = (Math.floor(Math.abs(seed)) % 4294967296) || 1;
        return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    }

    FG.defaults = function () {
        return {
            mode: 0,            // 0 shape, 1 layers
            cols: 10, rows: 6,
            cw: 80, ch: 80, gx: 10, gy: 10,
            fit: false, margin: 60,
            shape: 0,           // 0 rect, 1 ellipse, 2 polygon, 3 star
            round: 0, pts: 5,
            fill: "FFFFFF", strokeW: 0, stroke: "000000",
            shift: 0,           // 0..1 of pitch, odd rows (brick/hex)
            fadeX: 0, fadeY: 0, // % opacity lost across columns / rows (shape mode)
            threeD: false, seed: 1,
            rndScale: 0, rndRot: 0, rndOp: 0, rndZ: 0,
            stagger: 0,         // frames between cells (layers mode)
            order: 0,           // 0 rows, 1 from center, 2 random
            name: "Grid"
        };
    };

    // normalise + resolve fit-to-comp
    function prep(comp, o) {
        var r = {}, k, d = FG.defaults();
        for (k in d) { r[k] = (o && o[k] !== undefined) ? o[k] : d[k]; }
        r.cols = clamp(Math.round(num(r.cols, 1)), 1, MAXAXIS);
        r.rows = clamp(Math.round(num(r.rows, 1)), 1, MAXAXIS);
        r.cw = Math.max(0.01, num(r.cw, 50)); r.ch = Math.max(0.01, num(r.ch, 50));
        r.gx = num(r.gx, 0); r.gy = num(r.gy, 0);
        r.shift = clamp(num(r.shift, 0), 0, 1);
        r.pts = clamp(Math.round(num(r.pts, 5)), 3, 100);
        r.fadeX = clamp(num(r.fadeX, 0), 0, 100); r.fadeY = clamp(num(r.fadeY, 0), 0, 100);
        r.strokeW = Math.max(0, num(r.strokeW, 0));
        if (r.fit) {
            var m = num(r.margin, 0);
            r.cw = Math.max(0.01, (comp.width - 2 * m - r.gx * (r.cols - 1)) / r.cols);
            r.ch = Math.max(0.01, (comp.height - 2 * m - r.gy * (r.rows - 1)) / r.rows);
        }
        return r;
    }

    // ------------------------------------------------------- SHAPE MODE
    function addGroup(root, gname, o, colsN, rowsN, rowPitch, ox, oy) {
        var g = root.addProperty("ADBE Vector Group");
        g.name = gname;
        var c = g.property("ADBE Vectors Group");
        var p;
        if (o.shape === 0) {
            p = c.addProperty("ADBE Vector Shape - Rect");
            p.property("ADBE Vector Rect Size").setValue([o.cw, o.ch]);
            p.property("ADBE Vector Rect Roundness").setValue(o.round);
        } else if (o.shape === 1) {
            p = c.addProperty("ADBE Vector Shape - Ellipse");
            p.property("ADBE Vector Ellipse Size").setValue([o.cw, o.ch]);
        } else {
            p = c.addProperty("ADBE Vector Shape - Star");
            p.property("ADBE Vector Star Type").setValue(o.shape === 2 ? 2 : 1); // 1 star, 2 polygon
            p.property("ADBE Vector Star Points").setValue(o.pts);
            var R = Math.min(o.cw, o.ch) / 2;
            p.property("ADBE Vector Star Outer Radius").setValue(R);
            if (o.shape === 3) p.property("ADBE Vector Star Inner Radius").setValue(R * 0.5);
        }
        var f = c.addProperty("ADBE Vector Graphic - Fill");
        f.property("ADBE Vector Fill Color").setValue(rgb(o.fill));
        if (o.strokeW > 0) {
            var s = c.addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue(rgb(o.stroke));
            s.property("ADBE Vector Stroke Width").setValue(o.strokeW);
        }
        // columns repeater, then rows repeater (each repeats everything above it)
        var rc = c.addProperty("ADBE Vector Filter - Repeater");
        rc.name = "Columns";
        rc.property("ADBE Vector Repeater Copies").setValue(colsN);
        var tc = rc.property("ADBE Vector Repeater Transform");
        tc.property("ADBE Vector Repeater Position").setValue([o.cw + o.gx, 0]);
        if (o.fadeX > 0) tc.property("ADBE Vector Repeater End Opacity").setValue(100 - o.fadeX);

        var rr = c.addProperty("ADBE Vector Filter - Repeater");
        rr.name = "Rows";
        rr.property("ADBE Vector Repeater Copies").setValue(rowsN);
        var tr = rr.property("ADBE Vector Repeater Transform");
        tr.property("ADBE Vector Repeater Position").setValue([0, rowPitch]);
        if (o.fadeY > 0) tr.property("ADBE Vector Repeater End Opacity").setValue(100 - o.fadeY);

        g.property("ADBE Vector Transform Group").property("ADBE Vector Position").setValue([ox, oy]);
        return g;
    }

    FG.buildShape = function (comp, o) {
        var pxX = o.cw + o.gx, pxY = o.ch + o.gy;
        var layer = comp.layers.addShape();
        layer.name = o.name;
        layer.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        var root = layer.property("ADBE Root Vectors Group");
        var totalW = o.cols * pxX - o.gx, totalH = o.rows * pxY - o.gy;
        var ox = -totalW / 2 + o.cw / 2, oy = -totalH / 2 + o.ch / 2;
        if (o.shift > 0 && o.rows > 1) {
            addGroup(root, "Even rows", o, o.cols, Math.ceil(o.rows / 2), pxY * 2, ox, oy);
            addGroup(root, "Odd rows", o, o.cols, Math.floor(o.rows / 2), pxY * 2, ox + o.shift * pxX, oy + pxY);
        } else {
            addGroup(root, "Grid", o, o.cols, o.rows, pxY, ox, oy);
        }
        if (o.threeD) layer.threeDLayer = true;
        return { layers: 1, cells: o.cols * o.rows, src: null, layer: layer };
    };

    // ------------------------------------------------------ LAYERS MODE
    FG.buildLayers = function (comp, o) {
        var n = o.cols * o.rows;
        var pxX = o.cw + o.gx, pxY = o.ch + o.gy;
        var totalW = o.cols * pxX - o.gx, totalH = o.rows * pxY - o.gy;
        var x0 = (comp.width - totalW) / 2 + o.cw / 2;
        var y0 = (comp.height - totalH) / 2 + o.ch / 2;
        var rand = rng(o.seed);

        // source: selected layer's source, else a new solid
        var src = null, created = null, sx = 100, sy = 100, first = null;
        var sel = comp.selectedLayers;
        if (sel && sel.length > 0 && sel[0].source) src = sel[0].source;
        if (src) {
            if (src.width > 0 && src.height > 0) {
                sx = sy = Math.min(o.cw / src.width, o.ch / src.height) * 100;
            }
        } else {
            first = comp.layers.addSolid(rgb(o.fill), o.name + " cell", Math.max(1, Math.round(o.cw)), Math.max(1, Math.round(o.ch)), comp.pixelAspect);
            src = created = first.source;
        }

        // stagger rank per cell
        var rank = null, i, r, c;
        if (o.stagger !== 0) {
            rank = new Array(n);
            if (o.order === 1) {
                var cx = (o.cols - 1) / 2, cy = (o.rows - 1) / 2, ds = new Array(n), ix = new Array(n);
                for (i = 0; i < n; i++) {
                    r = Math.floor(i / o.cols); c = i % o.cols;
                    ds[i] = (c - cx) * (c - cx) + (r - cy) * (r - cy); ix[i] = i;
                }
                ix.sort(function (a, b) { return ds[a] - ds[b]; });
                for (i = 0; i < n; i++) rank[ix[i]] = i;
            } else if (o.order === 2) {
                var perm = new Array(n);
                for (i = 0; i < n; i++) perm[i] = i;
                for (i = n - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
                for (i = 0; i < n; i++) rank[perm[i]] = i;
            } else {
                for (i = 0; i < n; i++) rank[i] = i;
            }
        }

        var fd = comp.frameDuration, made = 0;
        var useRnd = (o.rndScale > 0 || o.rndRot > 0 || o.rndOp > 0 || o.rndZ > 0);
        for (i = 0; i < n; i++) {
            r = Math.floor(i / o.cols); c = i % o.cols;
            var L = (i === 0 && first) ? first : comp.layers.add(src);
            var x = x0 + c * pxX + ((o.shift > 0 && (r % 2) === 1) ? o.shift * pxX : 0);
            var y = y0 + r * pxY;
            var z = 0, s = 1, rot = 0, op = 100;
            if (useRnd) {
                s = 1 + (rand() * 2 - 1) * o.rndScale / 100;
                rot = (rand() * 2 - 1) * o.rndRot;
                op = 100 - rand() * o.rndOp;
                z = (rand() * 2 - 1) * o.rndZ;
            }
            if (o.threeD) L.threeDLayer = true;
            var tf = L.transform;
            tf.position.setValue(o.threeD ? [x, y, z] : [x, y]);
            if (sx !== 100 || s !== 1) tf.scale.setValue(o.threeD ? [sx * s, sy * s, 100] : [sx * s, sy * s]);
            if (rot !== 0) { if (o.threeD) tf.zRotation.setValue(rot); else tf.rotation.setValue(rot); }
            if (op !== 100) tf.opacity.setValue(op);
            if (rank) L.startTime = rank[i] * o.stagger * fd;
            made++;
        }
        return { layers: made + 0, cells: n, src: created, layer: null };
    };

    // ------------------------------------------------------------ BUILD
    FG.build = function (opts, comp, quiet) {
        comp = comp || app.project.activeItem;
        if (!comp || !(comp instanceof CompItem)) {
            if (!quiet) alert(NAME + ": open or select a composition first.");
            return null;
        }
        var o = prep(comp, opts);
        if (o.mode === 1 && !quiet && o.cols * o.rows > LAYERWARN) {
            if (!confirm(NAME + ": this creates " + (o.cols * o.rows) + " layers and may be slow.\nContinue? (Shape mode makes the same grid as ONE layer.)")) return null;
        }
        var res = null;
        app.beginUndoGroup(NAME);
        try {
            res = (o.mode === 1) ? FG.buildLayers(comp, o) : FG.buildShape(comp, o);
        } catch (e) {
            if (!quiet) alert(NAME + " error: " + e.toString() + (e.line ? " (line " + e.line + ")" : ""));
            else throw e;
        } finally {
            app.endUndoGroup();
        }
        return res;
    };

    // ------------------------------------------------------ STRESS TEST
    FG.stress = function () {
        var tests = [
            ["Shape 10x10", { mode: 0, cols: 10, rows: 10 }],
            ["Shape 100x100 (10k cells)", { mode: 0, cols: 100, rows: 100, shape: 1, fit: true, margin: 0, gx: 0, gy: 0 }],
            ["Shape 1000x1000 (1M cells)", { mode: 0, cols: 1000, rows: 1000, shape: 3, cw: 2, ch: 2, gx: 0, gy: 0 }],
            ["Shape brick+fade+stroke", { mode: 0, cols: 60, rows: 40, shift: 0.5, fadeX: 80, fadeY: 50, strokeW: 2, shape: 0, round: 30 }],
            ["Layers 20x20 (400)", { mode: 1, cols: 20, rows: 20, cw: 30, ch: 30, gx: 4, gy: 4 }],
            ["Layers 40x25 random+3D (1000)", { mode: 1, cols: 40, rows: 25, cw: 20, ch: 20, gx: 2, gy: 2, threeD: true, rndScale: 40, rndRot: 90, rndOp: 50, rndZ: 200 }],
            ["Layers 30x30 stagger center (900)", { mode: 1, cols: 30, rows: 30, cw: 20, ch: 20, gx: 2, gy: 2, stagger: 1, order: 1 }]
        ];
        var report = [], i, ok = 0, comp, t, res, srcs = [];
        comp = app.project.items.addComp("FG_stress_tmp", 1920, 1080, 1, 5, 30);
        try {
            for (i = 0; i < tests.length; i++) {
                // clear comp between tests
                while (comp.numLayers > 0) comp.layer(1).remove();
                t = now();
                var line;
                try {
                    res = FG.build(tests[i][1], comp, true);
                    var ms = now() - t;
                    var pass = res && comp.numLayers === res.layers;
                    if (pass && tests[i][1].mode !== 1) {
                        var cp = res.layer.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property("Rows").property("ADBE Vector Repeater Copies").value;
                        pass = pass && cp > 0;
                    }
                    if (pass) ok++;
                    if (res && res.src) srcs.push(res.src);
                    line = (pass ? "PASS " : "FAIL ") + tests[i][0] + "  -  " + ms + " ms, " + comp.numLayers + " layer(s)";
                } catch (e) {
                    line = "ERR  " + tests[i][0] + "  -  " + e.toString();
                }
                report.push(line);
            }
        } finally {
            comp.remove();
            for (i = 0; i < srcs.length; i++) { try { srcs[i].remove(); } catch (e2) { } }
        }
        report.push("");
        report.push(ok + "/" + tests.length + " passed. Temp comp removed.");
        return report.join("\n");
    };

    // ---------------------------------------------------------------- UI
    var PRESETS = [
        ["Custom", {}],
        ["Square tiles", { mode: 0, shape: 0, cols: 12, rows: 7, cw: 120, ch: 120, gx: 8, gy: 8, round: 0, shift: 0, fadeX: 0, fadeY: 0 }],
        ["Rounded tiles", { mode: 0, shape: 0, cols: 12, rows: 7, cw: 120, ch: 120, gx: 8, gy: 8, round: 30, shift: 0 }],
        ["Dot grid", { mode: 0, shape: 1, cols: 40, rows: 22, cw: 12, ch: 12, gx: 36, gy: 36, shift: 0 }],
        ["Hex dots", { mode: 0, shape: 1, cols: 30, rows: 24, cw: 24, ch: 24, gx: 16, gy: 4, shift: 0.5 }],
        ["Brick wall", { mode: 0, shape: 0, cols: 14, rows: 14, cw: 120, ch: 50, gx: 6, gy: 6, shift: 0.5, round: 0 }],
        ["Star field", { mode: 0, shape: 3, cols: 20, rows: 12, cw: 50, ch: 50, gx: 40, gy: 40, pts: 5 }],
        ["Fade-out dots", { mode: 0, shape: 1, cols: 40, rows: 22, cw: 30, ch: 30, gx: 18, gy: 18, fadeX: 95, fadeY: 0 }],
        ["Random layers", { mode: 1, cols: 16, rows: 9, cw: 100, ch: 100, gx: 20, gy: 20, rndScale: 40, rndRot: 45, rndOp: 40 }],
        ["Center pop-in", { mode: 1, cols: 15, rows: 9, cw: 100, ch: 100, gx: 20, gy: 20, stagger: 2, order: 1 }]
    ];

    var FIELDS = [
        // key, label, type  (n = number, t = text)
        ["cols", "Columns", "n"], ["rows", "Rows", "n"],
        ["cw", "Cell W", "n"], ["ch", "Cell H", "n"],
        ["gx", "Gap X", "n"], ["gy", "Gap Y", "n"],
        ["margin", "Fit margin", "n"], ["shift", "Row shift 0-1", "n"],
        ["round", "Roundness", "n"], ["pts", "Points", "n"],
        ["fill", "Fill hex", "t"], ["stroke", "Stroke hex", "t"],
        ["strokeW", "Stroke W", "n"], ["fadeX", "Fade X %", "n"],
        ["fadeY", "Fade Y %", "n"], ["seed", "Seed", "n"],
        ["rndScale", "Rnd scale %", "n"], ["rndRot", "Rnd rot deg", "n"],
        ["rndOp", "Rnd opac %", "n"], ["rndZ", "Rnd Z px", "n"],
        ["stagger", "Stagger fr", "n"], ["name", "Name", "t"]
    ];

    function buildUI(host) {
        var win = (host instanceof Panel) ? host : new Window("palette", NAME + " " + "1.0", undefined, { resizeable: true });
        win.orientation = "column"; win.alignChildren = ["fill", "top"]; win.spacing = 4; win.margins = 8;
        var def = FG.defaults(), ui = {}, k, i;

        var top = win.add("group"); top.orientation = "row";
        top.add("statictext", undefined, "Preset");
        ui.preset = top.add("dropdownlist", undefined, (function () { var a = [], j; for (j = 0; j < PRESETS.length; j++) a.push(PRESETS[j][0]); return a; })());
        ui.preset.selection = 0;
        top.add("statictext", undefined, "Mode");
        ui.mode = top.add("dropdownlist", undefined, ["Shape (1 layer, fastest)", "Layers (1 per cell)"]);
        ui.mode.selection = 0;

        var top2 = win.add("group"); top2.orientation = "row";
        top2.add("statictext", undefined, "Shape");
        ui.shape = top2.add("dropdownlist", undefined, ["Rectangle", "Ellipse", "Polygon", "Star"]);
        ui.shape.selection = 0;
        top2.add("statictext", undefined, "Order");
        ui.order = top2.add("dropdownlist", undefined, ["Rows", "From center", "Random"]);
        ui.order.selection = 0;

        var chk = win.add("group"); chk.orientation = "row";
        ui.fit = chk.add("checkbox", undefined, "Fit to comp");
        ui.threeD = chk.add("checkbox", undefined, "3D layers");

        var cols = win.add("group"); cols.orientation = "row"; cols.alignChildren = ["fill", "top"];
        var cA = cols.add("group"); cA.orientation = "column"; cA.alignChildren = ["fill", "top"]; cA.spacing = 2;
        var cB = cols.add("group"); cB.orientation = "column"; cB.alignChildren = ["fill", "top"]; cB.spacing = 2;
        for (i = 0; i < FIELDS.length; i++) {
            var f = FIELDS[i], par = (i % 2 === 0) ? cA : cB;
            var row = par.add("group"); row.orientation = "row"; row.alignChildren = ["left", "center"]; row.spacing = 4;
            var lb = row.add("statictext", undefined, f[1]); lb.preferredSize.width = 76;
            var et = row.add("edittext", undefined, String(def[f[0]])); et.preferredSize.width = 62;
            ui[f[0]] = et;
        }

        function read() {
            var o = {}, j;
            for (j = 0; j < FIELDS.length; j++) {
                var key = FIELDS[j][0];
                o[key] = (FIELDS[j][2] === "n") ? num(ui[key].text, def[key]) : ui[key].text;
            }
            o.mode = ui.mode.selection.index; o.shape = ui.shape.selection.index; o.order = ui.order.selection.index;
            o.fit = ui.fit.value; o.threeD = ui.threeD.value;
            return o;
        }
        function write(p) {
            var key;
            for (key in p) {
                if (key === "mode") ui.mode.selection = p[key];
                else if (key === "shape") ui.shape.selection = p[key];
                else if (key === "order") ui.order.selection = p[key];
                else if (key === "fit") ui.fit.value = p[key];
                else if (key === "threeD") ui.threeD.value = p[key];
                else if (ui[key]) ui[key].text = String(p[key]);
            }
        }
        ui.preset.onChange = function () {
            if (!ui.preset.selection || ui.preset.selection.index === 0) return;
            write(FG.defaults());
            write(PRESETS[ui.preset.selection.index][1]);
        };

        var btns = win.add("group"); btns.orientation = "row"; btns.alignChildren = ["fill", "center"];
        var bBuild = btns.add("button", undefined, "Build grid");
        var bStress = btns.add("button", undefined, "Stress test");
        bBuild.onClick = function () { FG.build(read()); };
        bStress.onClick = function () {
            var w = new Window("palette", "Running stress test...");
            w.add("statictext", undefined, "Working - please wait");
            w.show();
            var rep;
            try { rep = FG.stress(); } catch (e) { rep = "Stress test failed: " + e.toString(); }
            w.close();
            alert(rep, NAME + " stress test");
        };

        win.layout.layout(true);
        win.onResizing = win.onResize = function () { this.layout.resize(); };
        return win;
    }

    // expose for headless testing / other scripts
    try { if (typeof $ !== "undefined" && $.global) $.global.FastGrid = FG; } catch (e0) { }

    if (typeof Panel !== "undefined" && typeof Window !== "undefined") {
        var w = buildUI(thisObj);
        if (w instanceof Window) { w.center(); w.show(); } else { w.layout.layout(true); }
    }

})(this);
