/*  Growth_Arrow.jsx  -  builds the "bar chart + rising arrow" icon as shape layers with keyframes.
    Run: File > Scripts > Run Script File...  (After Effects 2020+)
    Every keyframe is LINEAR on purpose: select them and ease them your way (F9, or the Graph Editor).

    What you get (new comp "Growth Arrow"):
      Bar 1..4    Scale 0 -> 100 % from the bottom edge, staggered
      Arrow Line  Trim Paths End 0 -> 100 %  (draws the zigzag)
      Arrow Head  Scale 0 -> 100 %; its Position and Rotation FOLLOW the line's tip by expression,
                  so however you ease Trim End, the head stays on the tip and turns at each corner.
    Change the numbers below to restyle it.  */
(function () {
    var COLOR = [0, 0, 0];          // icon colour (0-1 RGB): black
    var BG = [1, 1, 1];             // background: white  (set BG = null for none)
    var SIZE = 1080, FPS = 30, DUR = 4;
    var K = 5;                      // icon scale (the icon is drawn in units of about -85..85)
    var LINE_W = 9;                 // line thickness (icon units)
    var PTS = [[-80, 30], [-38, -4], [-18, 12], [58, -58]];   // zigzag, y goes down
    var BASE = 75;                  // bottom of the bars
    var BARS = [-8, 8, 24, 40];     // bar centres (x)
    var BAR_W = 13, GAP = 13;       // bar width; gap between a bar's top and the line
    // timing (seconds)
    var BAR_START = 0.0, BAR_STAGGER = 0.12, BAR_DUR = 0.5;
    var LINE_START = 0.35, LINE_DUR = 1.2;
    var HEAD_DUR = 0.25;

    function lineY(x) {             // y of the zigzag at x
        for (var i = 0; i < PTS.length - 1; i++) {
            var a = PTS[i], b = PTS[i + 1];
            if (x >= a[0] && x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
        }
        return PTS[PTS.length - 1][1];
    }
    function contents(L) { return L.property("ADBE Root Vectors Group"); }
    function group(L, name) {
        var g = contents(L).addProperty("ADBE Vector Group"); g.name = name;
        return g.property("ADBE Vectors Group");
    }
    function fill(v) { v.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(COLOR); }
    function path(v, pts, closed, name) {
        var s = v.addProperty("ADBE Vector Shape - Group"); s.name = name;
        var sh = new Shape(); sh.vertices = pts; sh.closed = closed;
        s.property("ADBE Vector Shape").setValue(sh);
    }
    function tr(L, p) { return L.property("ADBE Transform Group").property(p); }
    function key(prop, t0, v0, t1, v1) { prop.setValueAtTime(t0, v0); prop.setValueAtTime(t1, v1); }

    app.beginUndoGroup("Growth Arrow");
    try {
        var c = app.project.items.addComp("Growth Arrow", SIZE, SIZE, 1, DUR, FPS);
        var cx = SIZE / 2 + 8 * K, cy = SIZE / 2 - 6 * K,   // optical centre of the icon
            i, L, v;
        if (BG) { L = c.layers.addSolid(BG, "Background", SIZE, SIZE, 1); L.locked = true; }

        // bars: anchor on the bottom edge, so Scale grows them upward
        for (i = 0; i < BARS.length; i++) {
            var h = BASE - (lineY(BARS[i] - BAR_W / 2) + GAP);   // stay under the line at the bar's left corner
            L = c.layers.addShape(); L.name = "Bar " + (i + 1);
            v = group(L, "Bar");
            var r = v.addProperty("ADBE Vector Shape - Rect");
            r.property("ADBE Vector Rect Size").setValue([BAR_W * K, h * K]);
            r.property("ADBE Vector Rect Position").setValue([0, -h * K / 2]);
            fill(v);
            tr(L, "ADBE Position").setValue([cx + BARS[i] * K, cy + BASE * K]);
            var t0 = BAR_START + i * BAR_STAGGER;
            key(tr(L, "ADBE Scale"), t0, [100, 0], t0 + BAR_DUR, [100, 100]);
        }

        // the line: path, then Trim Paths, then the stroke (Trim must sit above the stroke)
        L = c.layers.addShape(); L.name = "Arrow Line";
        v = group(L, "Line");
        var pts = [];
        for (i = 0; i < PTS.length; i++) pts.push([PTS[i][0] * K, PTS[i][1] * K]);
        path(v, pts, false, "Path");
        var trim = v.addProperty("ADBE Vector Filter - Trim"); trim.name = "Trim";
        var st = v.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(COLOR);
        st.property("ADBE Vector Stroke Width").setValue(LINE_W * K);
        st.property("ADBE Vector Stroke Line Cap").setValue(1);   // butt
        st.property("ADBE Vector Stroke Line Join").setValue(1);  // miter (sharp corners like the icon)
        tr(L, "ADBE Position").setValue([cx, cy]);
        key(trim.property("ADBE Vector Trim End"), LINE_START, 0, LINE_START + LINE_DUR, 100);

        // the head: a triangle pointing along +x, centred on the line's tip
        var TIP = 2.4 * LINE_W * K / 1.6, BACK = LINE_W * K * 0.6, HW = LINE_W * K * 1.35;   // head: tip ahead, base behind, half width
        L = c.layers.addShape(); L.name = "Arrow Head";
        v = group(L, "Head");
        path(v, [[TIP, 0], [-BACK, -HW], [-BACK, HW]], true, "Path");
        fill(v);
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
        tr(L, "ADBE Rotate Z").expression = follow +
            'var A = L.toComp(a), B = L.toComp(b);\nradiansToDegrees(Math.atan2(B[1] - A[1], B[0] - A[0]));';
        key(tr(L, "ADBE Scale"), LINE_START, [0, 0], LINE_START + HEAD_DUR, [100, 100]);

        c.openInViewer();
    } catch (e) {
        alert("Growth Arrow: " + e.message + (e.line ? " (line " + e.line + ")" : ""));
    } finally {
        app.endUndoGroup();
    }
})();
