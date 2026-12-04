/*  Growth_Arrow.jsx  -  the "bar chart + rising arrow" icon as shape layers with keyframes.
    Run: File > Scripts > Run Script File...  (After Effects 2020+)
    Every keyframe is LINEAR on purpose: select them and ease them your way (F9, or the Graph Editor).

    Geometry is measured from the reference icon (in its own pixels, y going down):
      - zigzag of 45-degree strokes ending in an open (two-stroke) arrow head, sharp corners
      - six bars, 7 wide with 3 gaps, standing on the line's baseline; their tops are cut
        parallel to the line, leaving a thin white gap (the first bar is only a sliver)

    New comp "Growth Arrow":
      Bar 1..6    Scale 0 -> 100 % from the bottom edge, each starting as the line passes over it
      Arrow Line  Trim Paths End 0 -> 100 %  (draws the zigzag)
      Arrow Head  Scale 0 -> 100 % as the line starts its last climb; its Position FOLLOWS the
                  line's tip by expression (however you ease Trim End), Rotation points up the climb.
                  If you ease Trim End a lot, slide the head's two Scale keys to where you want the pop.                         */
(function () {
    var COLOR = [0, 0, 0];          // icon colour (0-1 RGB)
    var BG = [1, 1, 1];             // background (set BG = null for none)
    var SIZE = 1080, FPS = 30, DUR = 4;
    var K = 10;                     // 1 icon pixel = 10 comp pixels (icon is about 71 x 52)
    var C = [85.5, 74];             // icon centre -> comp centre

    // ---- measured shape (icon pixels) ----
    var PTS = [[50.5, 99], [77.45, 72.05], [86.7, 81.3], [118, 50]];   // line centre, all 45 degrees
    var STROKE = 4.4;               // line and head thickness
    var HEAD = 15.5;                // length of each arrow-head leg
    var BASE = 100;                 // bottom of the bars
    var BAR_X = 53, BAR_W = 7, BAR_PITCH = 10, BAR_N = 6;
    var CLEAR = 4.25;               // distance from the line's centre to the bar tops (half stroke + white gap)

    // ---- timing (seconds) ----
    var LINE_START = 0.2, LINE_DUR = 1.3;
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
    function fill(v) { v.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(COLOR); }
    function stroke(v) {
        var st = v.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue(COLOR);
        st.property("ADBE Vector Stroke Width").setValue(STROKE * K);
        st.property("ADBE Vector Stroke Line Cap").setValue(1);    // butt
        st.property("ADBE Vector Stroke Line Join").setValue(1);   // miter: sharp corners
        try { st.property("ADBE Vector Stroke Miter Limit").setValue(10); } catch (e) { }
    }
    function tr(L, p) { return L.property("ADBE Transform Group").property(p); }
    function key(prop, t0, v0, t1, v1) { prop.setValueAtTime(t0, v0); prop.setValueAtTime(t1, v1); }
    function toComp(p) { return [(p[0] - C[0]) * K + SIZE / 2, (p[1] - C[1]) * K + SIZE / 2]; }

    app.beginUndoGroup("Growth Arrow");
    try {
        var c = app.project.items.addComp("Growth Arrow", SIZE, SIZE, 1, DUR, FPS);
        var i, j, L, v, pts, tot = totalLen();
        if (BG) { L = c.layers.addSolid(BG, "Background", SIZE, SIZE, 1); L.locked = true; }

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

        c.openInViewer();
    } catch (e) {
        alert("Growth Arrow: " + e.message + (e.line ? " (line " + e.line + ")" : ""));
    } finally {
        app.endUndoGroup();
    }
})();
