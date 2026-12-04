/*
 GridForge 2.0 - visual grid builder for After Effects 2020 (v17.0)+
 Install: copy to  Scripts/ScriptUI Panels/GridForge.jsx  -> Window > GridForge.jsx

 Select layers (or select nothing to get placeholder tiles), shape the grid on the three tabs while
 the preview redraws live, drag the preview slider to scrub the animation, press BUILD GRID.

   Layout  grid / circle / spiral / sphere / tunnel / wave / scatter / stairs, columns, gap, radius,
           brick shift, rotation, "fit to frame"
   Look    size, depth steps, twist, facing (camera / outward / inward), size gradient and variation,
           random offset, shuffle
   Motion  pop / fade / rise / spin / fly-in / depth drop / wave pulse, order (centre-out, random,
           left-right, ...), stagger, hold, exit, and MORPH into a second layout

 Everything is written as plain values and real keyframes on the layers (parented to one "Grid n"
 null that moves / rotates / scales the whole grid). There are no expressions anywhere, so nothing
 can throw an expression error and the grid is as light as it can possibly be on slow machines.
 Build again on the same layers to change the grid: old keyframes are replaced.
 Plain ES3 ExtendScript.
*/
(function (thisObj) {

    var GF = {};
    var TITLE = "GridForge";
    var SETTINGS = "GridForge2";

    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
    function copy(o) { var k, r = {}; for (k in o) r[k] = o[k]; return r; }
    function now() { return new Date().getTime(); }
    function isComp(c) { return c && (c instanceof CompItem); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
    function rad(d) { return d * Math.PI / 180; }
    function deg(r) { return r * 180 / Math.PI; }
    // tiny deterministic generator (ES3 safe, no Math.imul)
    function rng(seed) {
        var s = (Math.abs(Math.floor(seed * 7919 + 13)) % 2147483646) + 1;
        return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    }

    // ----------------------------------------------------------------- settings
    var LAYOUTS = ["Grid", "Circle", "Spiral", "Sphere", "Tunnel", "Wave", "Scatter", "Stairs"];
    var ANIMS = ["None", "Pop", "Fade", "Rise", "Spin", "Fly in", "Depth drop", "Wave pulse"];
    var ORDERS = ["Index", "Centre out", "Edges in", "Random", "Left to right", "Top to bottom", "Diagonal", "Last to first"];
    var ORIENTS = ["Face camera", "Outward", "Inward"];

    var DEF = {
        layout: 1, cols: 0, gap: 12, radius: 0, rowShift: 0, rot: 0, fit: 1, count: 24,
        size: 100, zStep: 0, twist: 0, orient: 1, scaleGrad: 0, scaleVar: 0, posRand: 0, shuffle: 0, seed: 1,
        anim: 2, order: 2, spread: 1.2, dur: 0.6, hold: 1, pulse: 40, exit: 0, morph: 0, moveDur: 1.2
    };
    var PRESETS = [
        { name: "Classic Grid", s: { layout: 1, gap: 14, anim: 2, order: 2 } },
        { name: "Tight Mosaic", s: { layout: 1, gap: 0, anim: 3, order: 4, spread: 1.6 } },
        { name: "Brick Wall", s: { layout: 1, gap: 8, rowShift: 50, anim: 4, order: 6, spread: 1.4 } },
        { name: "Ring", s: { layout: 2, gap: 10, anim: 2, order: 1, spread: 1.4 } },
        { name: "Spiral Galaxy", s: { layout: 3, gap: 6, anim: 2, order: 2, spread: 2 } },
        { name: "Globe", s: { layout: 4, gap: 10, orient: 2, anim: 2, order: 4, spread: 1.6, count: 80 } },
        { name: "Tunnel", s: { layout: 5, gap: 12, orient: 3, anim: 7, order: 1, spread: 1.6, count: 80 } },
        { name: "Wave Carpet", s: { layout: 6, gap: 6, anim: 8, order: 5, spread: 2, pulse: 60, count: 60 } },
        { name: "Scatter Burst", s: { layout: 7, gap: 20, anim: 6, order: 2, spread: 1.2, count: 40 } },
        { name: "Stairs", s: { layout: 8, gap: 10, zStep: 160, anim: 4, order: 6, spread: 1.4, count: 36 } },
        { name: "Grid to Globe (morph)", s: { layout: 1, morph: 4, orient: 1, anim: 2, order: 2, count: 60, hold: 0.6 } },
        { name: "Ring to Grid (morph)", s: { layout: 2, morph: 1, anim: 2, order: 1, count: 30, hold: 0.6 } }
    ];
    function withDefaults(o) { var r = copy(DEF), k; for (k in o) r[k] = o[k]; return r; }

    function saveUser(name, G) {
        var k, s = [], names = "", arr, i, f = false;
        for (k in DEF) s.push(k + "=" + G[k]);
        app.settings.saveSetting(SETTINGS, "p_" + name, s.join(";"));
        try { if (app.settings.haveSetting(SETTINGS, "names")) names = app.settings.getSetting(SETTINGS, "names"); } catch (e) { }
        arr = names ? names.split("|") : [];
        for (i = 0; i < arr.length; i++) if (arr[i] === name) f = true;
        if (!f) arr.push(name);
        app.settings.saveSetting(SETTINGS, "names", arr.join("|"));
    }
    function loadUser() {
        var out = [], names = "", arr, i, parts, j, kv, s;
        try { if (app.settings.haveSetting(SETTINGS, "names")) names = app.settings.getSetting(SETTINGS, "names"); } catch (e) { return out; }
        arr = names ? names.split("|") : [];
        for (i = 0; i < arr.length; i++) {
            if (!arr[i]) continue;
            try {
                parts = app.settings.getSetting(SETTINGS, "p_" + arr[i]).split(";"); s = {};
                for (j = 0; j < parts.length; j++) { kv = parts[j].split("="); if (kv.length > 1) s[kv[0]] = num(kv[1], DEF[kv[0]]); }
                out.push({ name: arr[i], s: s });
            } catch (e2) { }
        }
        return out;
    }

    // ------------------------------------------------------------------- layouts
    // env: {W,H,kH, cw,ch}  cw/ch = native size of one cell (px at 100%).  Positions are offsets from the
    // comp centre in px.  rz = z rotation (deg).  look = point the layer faces away from (for 3D facing).
    function autoCols(N, G, px, py, env) {
        var c = Math.round(Math.sqrt(N * (env.W / env.H) * (py / px)));
        return clamp(c, 1, N);
    }
    function rotXY(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; }

    GF.layoutRaw = function (L, G, N, env) {
        var cwE = env.cw * G.size / 100, chE = env.ch * G.size / 100, gp = 1 + G.gap / 100, px = cwE * gp, py = chE * gp, pm = Math.max(px, py);
        var out = [], i, r = rng(G.seed + L * 31), kH = env.kH, zs = G.zStep * kH, it;
        function add(x, y, z, rz, look) { out.push({ x: x, y: y, z: z, rz: rz, look: look || null }); }
        if (L === 1 || L === 6 || L === 8) {
            var cols = G.cols > 0 ? Math.min(G.cols, N) : autoCols(N, G, px, py, env), rows = Math.ceil(N / cols), c, rw, inRow, off, sh, amp = (G.zStep !== 0 ? Math.abs(zs) : pm * 0.8);
            for (i = 0; i < N; i++) {
                c = i % cols; rw = Math.floor(i / cols);
                inRow = (rw === rows - 1) ? (N - rw * cols) : cols;
                off = (cols - inRow) / 2;
                sh = (rw % 2) * (G.rowShift / 100) * px * 0.5;
                var x = (c + off - (cols - 1) / 2) * px + sh - (rw % 2 ? G.rowShift / 100 * px * 0.25 : 0);
                var y = (rw - (rows - 1) / 2) * py, z = 0;
                if (L === 1) z = i * zs;
                else if (L === 8) z = rw * (G.zStep !== 0 ? zs : py * 0.9);
                else z = amp * Math.sin(2 * Math.PI * (c / Math.max(1, cols) * 1.5 + rw / Math.max(1, rows) * 0.7));
                add(x, y, z, 0, null);
            }
        } else if (L === 2) {
            var R = G.radius > 0 ? G.radius * kH : Math.max(pm * N / (2 * Math.PI), pm * 0.6), a;
            for (i = 0; i < N; i++) {
                a = 2 * Math.PI * i / N - Math.PI / 2;
                add(R * Math.cos(a), R * Math.sin(a), i * zs, deg(a) + 90, null);
            }
        } else if (L === 3) {
            var base = pm * 0.56, Rm = G.radius > 0 ? G.radius * kH : base * Math.sqrt(N), cc = Rm / Math.sqrt(Math.max(1, N)), th, rr;
            for (i = 0; i < N; i++) {
                th = rad(137.50776405 * i); rr = cc * Math.sqrt(i + 0.5);
                add(rr * Math.cos(th), rr * Math.sin(th), i * zs, deg(th) + 90, null);
            }
        } else if (L === 4) {
            var Rs = G.radius > 0 ? G.radius * kH : pm * Math.sqrt(N / (4 * Math.PI)) * 1.05, yy, rs, ta;
            for (i = 0; i < N; i++) {
                yy = N > 1 ? 1 - 2 * (i + 0.5) / N : 0; rs = Math.sqrt(Math.max(0, 1 - yy * yy)); ta = i * 2.399963229728653;
                add(Rs * rs * Math.cos(ta), -Rs * yy, Rs * rs * Math.sin(ta), 0, [0, 0, 0]);
            }
        } else if (L === 5) {
            var M = Math.max(3, Math.ceil(Math.sqrt(N) * 1.4)), Rt = G.radius > 0 ? G.radius * kH : Math.max(pm * M / (2 * Math.PI), pm), step = (G.zStep !== 0 ? zs : px * 1.4), k, ix, aa;
            for (i = 0; i < N; i++) {
                k = Math.floor(i / M); ix = i % M; aa = 2 * Math.PI * ix / M + rad(G.twist) * k * 0.5;
                add(Rt * Math.cos(aa), Rt * Math.sin(aa), k * step, deg(aa) + 90, [0, 0, k * step]);
            }
        } else {
            var colsS = G.cols > 0 ? Math.min(G.cols, N) : autoCols(N, G, px, py, env), rowsS = Math.ceil(N / colsS), jx, jy;
            for (i = 0; i < N; i++) {
                jx = (r() - 0.5) * 0.9 * px; jy = (r() - 0.5) * 0.9 * py;
                add(((i % colsS) - (colsS - 1) / 2) * px + jx, (Math.floor(i / colsS) - (rowsS - 1) / 2) * py + jy, (r() - 0.5) * 2 * zs, (r() - 0.5) * 30, null);
            }
        }
        // layout rotation (planar layouts)
        if ((L === 1 || L === 6 || L === 7 || L === 8) && G.rot !== 0) {
            for (i = 0; i < out.length; i++) { it = rotXY([out[i].x, out[i].y], rad(G.rot)); out[i].x = it[0]; out[i].y = it[1]; out[i].rz += G.rot; }
        }
        return out;
    };

    // full item list for one layout (modifiers, facing, fit). Returns [{x,y,z,rz,sc,look,orient3}]
    GF.items = function (L, G, N, env) {
        var raw = GF.layoutRaw(L, G, N, env), out = [], i, r = rng(G.seed * 3 + L), d, dmax = 1, it, g, kH = env.kH, perm, j, t, ctr = [0, 0, 0];
        // shuffle which layer lands where
        if (G.shuffle && N > 1) {
            perm = []; for (i = 0; i < N; i++) perm.push(i);
            var rs = rng(G.seed * 11 + 5);
            for (i = N - 1; i > 0; i--) { j = Math.floor(rs() * (i + 1)); t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
            var sh = []; for (i = 0; i < N; i++) sh.push(raw[perm[i]]); raw = sh;
        }
        for (i = 0; i < N; i++) { d = Math.sqrt(raw[i].x * raw[i].x + raw[i].y * raw[i].y + raw[i].z * raw[i].z); if (d > dmax) dmax = d; }
        for (i = 0; i < N; i++) {
            it = raw[i]; g = G.scaleGrad / 100;
            d = Math.sqrt(it.x * it.x + it.y * it.y + it.z * it.z) / dmax;
            var sc = G.size * clamp(1 + g * (d - 0.5) * 2, 0.05, 6) * clamp(1 + (G.scaleVar / 100) * (r() * 2 - 1), 0.05, 6);
            var px = it.x + (G.posRand ? (r() * 2 - 1) * G.posRand * kH : 0), py = it.y + (G.posRand ? (r() * 2 - 1) * G.posRand * kH : 0), pz = it.z + (G.posRand ? (r() * 2 - 1) * G.posRand * kH * 0.5 : 0);
            var rz, look = null, ring = (L === 2 || L === 3), tw = G.twist * (N > 1 ? i / (N - 1) : 0);
            if (G.orient === 1) { rz = (ring || L === 4 || L === 5) ? 0 : it.rz; }
            else if (ring) { rz = it.rz + (G.orient === 3 ? 180 : 0); }
            else {
                rz = (L === 1 || L === 6 || L === 7 || L === 8) ? it.rz : 0;
                look = it.look ? [it.look[0], it.look[1], it.look[2]] : [0, 0, 0];
                if (G.orient === 3) look = [2 * px - look[0], 2 * py - look[1], 2 * pz - look[2]];
            }
            if (L !== 5) rz += tw;
            out.push({ x: px, y: py, z: pz, rz: rz, sc: sc, look: look });
        }
        // fit to frame (planar extents)
        if (G.fit) GF.fit(out, env, G);
        return out;
    };

    GF.fit = function (items, env, G) {
        var i, it, hw, hh, ex = 0, ey = 0, cwN = env.cw / 100, chN = env.ch / 100, k, availW = env.W * 0.88, availH = env.H * 0.88;
        for (i = 0; i < items.length; i++) {
            it = items[i];
            hw = cwN * it.sc / 2; hh = chN * it.sc / 2;
            ex = Math.max(ex, Math.abs(it.x) + hw); ey = Math.max(ey, Math.abs(it.y) + hh);
        }
        if (ex < 1 || ey < 1) return 1;
        k = Math.min(availW / (2 * ex), availH / (2 * ey));
        for (i = 0; i < items.length; i++) {
            items[i].x *= k; items[i].y *= k; items[i].z *= k; items[i].sc *= k;
            if (items[i].look) { items[i].look = [items[i].look[0] * k, items[i].look[1] * k, items[i].look[2] * k]; }
        }
        return k;
    };

    // rank of every item for an order mode
    GF.ranks = function (order, A, seed) {
        var N = A.length, m = [], idx = [], i, cx = 0, cy = 0, r = rng(seed * 7 + 3), d, rank = [];
        for (i = 0; i < N; i++) { cx += A[i].x; cy += A[i].y; idx.push(i); }
        cx /= Math.max(1, N); cy /= Math.max(1, N);
        for (i = 0; i < N; i++) {
            d = Math.sqrt((A[i].x - cx) * (A[i].x - cx) + (A[i].y - cy) * (A[i].y - cy));
            m.push(order === 1 ? i : order === 2 ? d : order === 3 ? -d : order === 4 ? r() : order === 5 ? A[i].x : order === 6 ? A[i].y : order === 7 ? A[i].x + A[i].y : -i);
        }
        idx.sort(function (a, b) { return (m[a] - m[b]) || (a - b); });
        for (i = 0; i < N; i++) rank[idx[i]] = i;
        return rank;
    };

    // ------------------------------------------------------------ animation plan
    // entrance state at progress u (0 hidden ... 1 settled): scale multiplier, opacity, offsets
    function entState(anim, u, it, kH) {
        var e = smooth(u), s = { m: 1, op: 100, dx: 0, dy: 0, dz: 0, drz: 0 };
        if (anim === 2) { s.m = u < 0.65 ? lerp(0, 1.12, smooth(u / 0.65)) : lerp(1.12, 1, smooth((u - 0.65) / 0.35)); s.op = Math.min(100, u / 0.25 * 100); }
        else if (anim === 3) { s.op = u * 100; }
        else if (anim === 4) { s.dy = (1 - e) * 90 * kH; s.op = Math.min(100, u / 0.4 * 100); }
        else if (anim === 5) { s.drz = -180 * (1 - e); s.m = e; s.op = Math.min(100, u / 0.3 * 100); }
        else if (anim === 6) { s.dx = it.x * 1.8 * (1 - e); s.dy = it.y * 1.8 * (1 - e); s.op = Math.min(100, u / 0.3 * 100); }
        else if (anim === 7) { s.dz = 1500 * kH * (1 - e); s.op = Math.min(100, u / 0.4 * 100); }
        return s;
    }
    var SAMPLES = [0, 0.25, 0.65, 1];

    function pushKey(list, t, v) {
        var last = list.length ? list[list.length - 1] : null;
        if (last && t <= last[0]) t = last[0] + 0.001;
        list.push([t, v]);
    }
    function varies(list) {
        var i, j;
        for (i = 1; i < list.length; i++) {
            if (list[i][1].length) { for (j = 0; j < list[i][1].length; j++) if (Math.abs(list[i][1][j] - list[0][1][j]) > 1e-6) return true; }
            else if (Math.abs(list[i][1] - list[0][1]) > 1e-6) return true;
        }
        return false;
    }

    // A = final layout, B = morph target (or null). Returns per-item key lists + timing.
    GF.plan = function (G, A, B, t0, kH) {
        var N = A.length, rk = GF.ranks(G.order, A, G.seed), items = [], i, k, u, st, delay, ph, D = G.dur, sp = G.spread, ent = G.anim >= 2 && G.anim <= 7, pulse = G.anim === 8;
        var entEnd = (ent || pulse) ? t0 + sp + D : t0;
        var mStart = B ? ((ent || pulse) ? entEnd + G.hold : t0) : entEnd;
        var mEnd = B ? mStart + sp + G.moveDur : entEnd;
        var xStart = ((B || ent || pulse) ? mEnd + (G.exit || B ? G.hold : 0) : t0);
        var end = G.exit && (ent) ? xStart + sp + D : mEnd;
        var fin = B ? B : A;
        for (i = 0; i < N; i++) {
            ph = N > 1 ? rk[i] / (N - 1) : 0; delay = ph * sp;
            var pos = [], sc = [], rot = [], op = [], a = A[i], b = fin[i], t, t2, e2;
            if (ent) {
                for (k = 0; k < SAMPLES.length; k++) {
                    u = SAMPLES[k]; st = entState(G.anim, u, a, kH); t = t0 + delay + D * u;
                    pushKey(pos, t, [a.x + st.dx, a.y + st.dy, a.z + st.dz]); pushKey(sc, t, a.sc * st.m); pushKey(rot, t, a.rz + st.drz); pushKey(op, t, st.op);
                }
            } else if (pulse) {
                var tp = t0 + delay, hd = D / 2;
                pushKey(pos, tp, [a.x, a.y, a.z]); pushKey(sc, tp, a.sc); pushKey(rot, tp, a.rz); pushKey(op, tp, 100);
                pushKey(pos, tp + hd, [a.x, a.y, a.z - G.pulse * 3 * kH]); pushKey(sc, tp + hd, a.sc * (1 + G.pulse / 100)); pushKey(rot, tp + hd, a.rz); pushKey(op, tp + hd, 100);
                pushKey(pos, tp + D, [a.x, a.y, a.z]); pushKey(sc, tp + D, a.sc); pushKey(rot, tp + D, a.rz); pushKey(op, tp + D, 100);
            }
            if (B) {
                t = mStart + delay; t2 = t + G.moveDur;
                pushKey(pos, t, [a.x, a.y, a.z]); pushKey(sc, t, a.sc); pushKey(rot, t, a.rz); pushKey(op, t, 100);
                pushKey(pos, t2, [b.x, b.y, b.z]); pushKey(sc, t2, b.sc); pushKey(rot, t2, b.rz); pushKey(op, t2, 100);
            }
            if (G.exit && ent) {
                for (k = SAMPLES.length - 1; k >= 0; k--) {
                    u = SAMPLES[k]; st = entState(G.anim, u, b, kH); e2 = xStart + delay + D * (1 - u);
                    pushKey(pos, e2, [b.x + st.dx, b.y + st.dy, b.z + st.dz]); pushKey(sc, e2, b.sc * st.m); pushKey(rot, e2, b.rz + st.drz); pushKey(op, e2, st.op);
                }
            }
            items.push({ pos: varies(pos) ? pos : [], sc: varies(sc) ? sc : [], rot: varies(rot) ? rot : [], op: varies(op) ? op : [], delay: delay });
        }
        return { items: items, end: end, t0: t0, rank: rk, A: A, B: B, entEnd: entEnd, mStart: mStart, moveDur: G.moveDur };
    };

    function evalKeys(list, t) {
        var i, a, b, f, v, j;
        if (t <= list[0][0]) return list[0][1];
        if (t >= list[list.length - 1][0]) return list[list.length - 1][1];
        for (i = 1; i < list.length; i++) {
            if (t <= list[i][0]) {
                a = list[i - 1]; b = list[i]; f = smooth((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
                if (a[1].length) { v = []; for (j = 0; j < a[1].length; j++) v.push(lerp(a[1][j], b[1][j], f)); return v; }
                return lerp(a[1], b[1], f);
            }
        }
        return list[list.length - 1][1];
    }
    // state of every item at time t (what the keyframes will produce)
    GF.stateAt = function (plan, t) {
        var out = [], i, it, A = plan.A, fin = plan.B ? plan.B : plan.A, p, s, r, o, a;
        for (i = 0; i < A.length; i++) {
            it = plan.items[i]; a = fin[i];
            p = it.pos.length ? evalKeys(it.pos, t) : [a.x, a.y, a.z];
            s = it.sc.length ? evalKeys(it.sc, t) : a.sc;
            r = it.rot.length ? evalKeys(it.rot, t) : a.rz;
            o = it.op.length ? evalKeys(it.op, t) : 100;
            out.push({ x: p[0], y: p[1], z: p[2], sc: s, rz: r, op: o });
        }
        return out;
    };

    // --------------------------------------------------------------- AE helpers
    function ease(prop, idx, infl) {
        var d = 1, a = [], b = [], i, v, spatial = false;
        try {
            try { v = prop.value; d = (v && v.length) ? v.length : 1; } catch (e0) { d = 1; }
            try { spatial = (prop.propertyValueType === PropertyValueType.TwoD_SPATIAL || prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL); } catch (e1) { }
            if (spatial) d = 1;
            for (i = 0; i < d; i++) { a.push(new KeyframeEase(0, infl)); b.push(new KeyframeEase(0, infl)); }
            prop.setTemporalEaseAtKey(idx, a, b);
        } catch (e) { }
    }
    function clearKeys(prop) { var g = 0; try { while (prop.numKeys > 0 && g++ < 5000) prop.removeKey(1); } catch (e) { } }
    function writeKeys(prop, list, conv) {
        var times = [], vals = [], i;
        if (!list.length) return;
        for (i = 0; i < list.length; i++) { times.push(list[i][0]); vals.push(conv ? conv(list[i][1]) : list[i][1]); }
        try { prop.setValuesAtTimes(times, vals); }
        catch (e) { for (i = 0; i < times.length; i++) prop.setValueAtTime(times[i], vals[i]); }
        for (i = 1; i <= list.length; i++) ease(prop, i, 55);
    }
    function ensureCamera(comp) {
        var i, L, cam, zoom = comp.width * 50 / 36;
        for (i = 1; i <= comp.numLayers; i++) { L = comp.layer(i); if (L instanceof CameraLayer) return L; }
        cam = comp.layers.addCamera("GF Camera", [comp.width / 2, comp.height / 2]);
        try { cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(zoom); } catch (e) { }
        try { cam.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2, -zoom]); } catch (e2) { }
        return cam;
    }
    function usable(L) { return !(L instanceof CameraLayer) && !(L instanceof LightLayer) && !(L.nullLayer && L.name.indexOf("Grid ") === 0); }

    // orientation that makes the layer FACE AWAY from `target` (front toward the viewer side). Uses
    // After Effects' own lookAt through a throw-away expression so the sign conventions are exact.
    function orientationFor(L, p, target) {
        var tr = L.property("ADBE Transform Group"), o = tr.property("ADBE Orientation"), v = null, dx = target[0] - p[0], dy = target[1] - p[1], dz = target[2] - p[2];
        if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 1e-6) return [0, 0, 0];
        try {
            o.expression = "lookAt([" + p[0] + "," + p[1] + "," + p[2] + "],[" + target[0] + "," + target[1] + "," + target[2] + "])";
            v = o.valueAtTime(0, false);
            o.expression = "";
        } catch (e) { try { o.expression = ""; } catch (e2) { } v = null; }
        if (!v || v.length !== 3 || v[0] !== v[0]) {
            v = [deg(Math.atan2(-dy, Math.sqrt(dx * dx + dz * dz))), deg(Math.atan2(dx, dz)), 0];
        }
        return v;
    }

    function measure(L) {
        var r, w = 100, h = 100;
        try { r = L.sourceRectAtTime(0, false); if (r.width > 0 && r.height > 0) return { w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; } catch (e) { }
        try { w = L.width; h = L.height; } catch (e2) { }
        return { w: w, h: h, cx: w / 2, cy: h / 2 };
    }

    function gridNull(comp, layers) {
        var i, p = null, same = true, n, best = 0, mm;
        for (i = 0; i < layers.length; i++) {
            if (!layers[i].parent || layers[i].parent.name.indexOf("Grid ") !== 0) { same = false; break; }
            if (p === null) p = layers[i].parent; else if (p !== layers[i].parent) { same = false; break; }
        }
        if (same && p) return p;
        for (i = 1; i <= comp.numLayers; i++) { mm = comp.layer(i).name.match(/^Grid (\d+)$/); if (mm) best = Math.max(best, parseInt(mm[1], 10)); }
        n = comp.layers.addNull();
        n.name = "Grid " + (best + 1);
        n.label = 11;
        n.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0, 0]);
        n.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2, 0]);
        return n;
    }

    function placeholders(comp, N) {
        var out = [], i, s, c, hue;
        for (i = 0; i < N; i++) {
            hue = N > 1 ? i / (N - 1) : 0;
            c = [0.18 + 0.22 * hue, 0.45 + 0.3 * (1 - hue), 0.95 - 0.35 * hue];
            s = comp.layers.addSolid(c, "Cell " + (i + 1), 120, 120, 1);
            out.push(s);
        }
        return out;
    }

    // Build (or rebuild) a grid on layers. Returns {nul, layers, plan, warnings}
    GF.build = function (comp, layers, G, opts) {
        var o = opts || {}, warn = [], N, i, L, m, tot = { w: 0, h: 0 }, env, A, B = null, plan, nul, need3D, t0, kH = comp.height / 1080, pos, tr, sc3, k, st, ori, dims;
        var usableL = [];
        for (i = 0; i < layers.length; i++) if (usable(layers[i])) usableL.push(layers[i]);
        if (!usableL.length) usableL = placeholders(comp, Math.max(1, Math.round(G.count)));
        N = usableL.length;
        // anchor at the centre of every layer so cells sit on their grid points
        var ms = [];
        for (i = 0; i < N; i++) {
            m = measure(usableL[i]); ms.push(m); tot.w += m.w; tot.h += m.h;
            try { usableL[i].property("ADBE Transform Group").property("ADBE Anchor Point").setValue(usableL[i].threeDLayer ? [m.cx, m.cy, 0] : [m.cx, m.cy]); } catch (e) { }
        }
        env = { W: comp.width, H: comp.height, kH: kH, cw: tot.w / N, ch: tot.h / N };
        A = GF.items(G.layout, G, N, env);
        if (G.morph > 0) B = GF.items(G.morph, G, N, env);
        t0 = (o.start !== undefined && o.start !== null) ? o.start : comp.time;
        plan = GF.plan(G, A, B, t0, kH);
        need3D = false;
        var all = B ? A.concat(B) : A;
        for (i = 0; i < all.length; i++) { if (Math.abs(all[i].z) > 0.5 || all[i].look) need3D = true; }
        if (G.anim === 7 || G.anim === 8) need3D = true;
        nul = gridNull(comp, usableL);
        nul.threeDLayer = need3D;
        if (need3D) ensureCamera(comp);
        for (i = 0; i < N; i++) {
            L = usableL[i]; tr = L.property("ADBE Transform Group");
            L.parent = nul;
            if (need3D) L.threeDLayer = true;
            var is3 = L.threeDLayer;
            var pP = tr.property("ADBE Position"), pS = tr.property("ADBE Scale"), pR = tr.property("ADBE Rotate Z"), pO = tr.property("ADBE Opacity");
            clearKeys(pP); clearKeys(pS); clearKeys(pR); clearKeys(pO);
            try { pP.expression = ""; pS.expression = ""; pR.expression = ""; pO.expression = ""; } catch (e) { }
            var hold = plan.items[i];
            var s0 = function (s) { return is3 ? [s, s, s] : [s, s]; };
            var p0 = function (p) { return is3 ? [p[0], p[1], p[2]] : [p[0], p[1]]; };
            // static (final) values first, keys override when present
            pP.setValue(p0([A[i].x, A[i].y, A[i].z])); pS.setValue(s0(A[i].sc)); pR.setValue(A[i].rz); pO.setValue(100);
            if (is3) {
                var oA = (A[i].look) ? orientationFor(L, [A[i].x, A[i].y, A[i].z], A[i].look) : [0, 0, 0];
                var oB = B ? ((B[i].look) ? orientationFor(L, [B[i].x, B[i].y, B[i].z], B[i].look) : [0, 0, 0]) : oA;
                var pO3 = tr.property("ADBE Orientation");
                try {
                    clearKeys(pO3); pO3.setValue(oA);
                    if (B && (Math.abs(oA[0] - oB[0]) + Math.abs(oA[1] - oB[1]) + Math.abs(oA[2] - oB[2])) > 0.01) {
                        writeKeys(pO3, [[plan.mStart + hold.delay, oA], [plan.mStart + hold.delay + plan.moveDur, oB]], null);
                    }
                } catch (e3) { warn.push(L.name + " orientation: " + e3.toString()); }
            }
            if (hold.pos.length) writeKeys(pP, hold.pos, p0);
            if (hold.sc.length) writeKeys(pS, hold.sc, s0);
            if (hold.rot.length) writeKeys(pR, hold.rot, null);
            if (hold.op.length) writeKeys(pO, hold.op, null);
        }
        if (o.extend !== false && comp.duration < plan.end + 0.5) comp.duration = plan.end + 0.5;
        for (i = 0; i < N; i++) { try { if (usableL[i].outPoint < plan.end + 0.5) usableL[i].outPoint = Math.min(comp.duration, plan.end + 0.5); } catch (e4) { } }
        try { if (nul.outPoint < comp.duration) nul.outPoint = comp.duration; } catch (e5) { }
        return { nul: nul, layers: usableL, plan: plan, warnings: warn, threeD: need3D };
    };

    // -------------------------------------------------------------- self test
    GF.selfTest = function () {
        var comp = app.project.items.addComp("GF_selftest_tmp", 1920, 1080, 1, 30, 20), rep = [], l, a, bad = 0, tot = 0, t0, res, solids, i, G, nk;
        try {
            for (l = 1; l <= LAYOUTS.length; l++) {
                for (a = 1; a <= ANIMS.length; a += 2) {
                    while (comp.numLayers > 0) comp.layer(1).remove();
                    solids = placeholders(comp, 30);
                    G = withDefaults({ layout: l, anim: a, count: 30, orient: (l === 4 || l === 5) ? 2 : 1, morph: (a === 3 ? ((l % 8) + 1) : 0), exit: a === 5 ? 1 : 0 });
                    t0 = now(); tot++;
                    try { res = GF.build(comp, solids, G, { start: 0 }); nk = 0; for (i = 0; i < res.layers.length; i++) nk += res.layers[i].property("ADBE Transform Group").property("ADBE Position").numKeys; }
                    catch (e) { bad++; rep.push("FAIL " + LAYOUTS[l - 1] + " / " + ANIMS[a - 1] + ": " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); continue; }
                    if (res.warnings.length) { bad++; rep.push("WARN " + LAYOUTS[l - 1] + " / " + ANIMS[a - 1] + ": " + res.warnings[0]); }
                }
            }
            while (comp.numLayers > 0) comp.layer(1).remove();
            solids = placeholders(comp, 500); t0 = now();
            res = GF.build(comp, solids, withDefaults({ layout: 1, anim: 2, count: 500 }), { start: 0 });
            rep.push("Stress: 500 layers with pop animation built in " + (now() - t0) + " ms");
        } finally { comp.remove(); }
        rep.push(""); rep.push((tot - bad) + " / " + tot + " layout x animation combos built cleanly. Temporary comp removed.");
        return rep.join("\n");
    };

    // --------------------------------------------------------------------- panel
    function buildUI(host) {
        var win = (host instanceof Panel) ? host : new Window("palette", TITLE, undefined, { resizeable: true });
        win.orientation = "column"; win.alignChildren = ["fill", "top"]; win.margins = 8; win.spacing = 6;
        var ui = {}, G = withDefaults({}), presets = PRESETS.slice(0), i, pnames = [], sel = { n: 0, aspect: 1 }, W0 = 1920, H0 = 1080;

        function row(parent) { var g = parent.add("group"); g.orientation = "row"; g.alignChildren = ["left", "center"]; g.spacing = 5; return g; }
        function redraw() { try { ui.cv.notify("onDraw"); ui.cv.hide(); ui.cv.show(); } catch (e) { } }
        function readSel() {
            var c = app.project.activeItem, s, n = 0, w = 0, h = 0, i, m;
            sel = { n: 0, aspect: 1 }; W0 = 1920; H0 = 1080;
            try {
                if (!isComp(c)) return; W0 = c.width; H0 = c.height; s = c.selectedLayers;
                for (i = 0; i < s.length; i++) if (usable(s[i])) { n++; if (n <= 3) { m = measure(s[i]); w += m.w; h += m.h; } }
                sel.n = n; if (n && w > 0 && h > 0) sel.aspect = w / h;
            } catch (e) { }
        }

        ui.preset = win.add("dropdownlist", undefined, []);
        function fillPresets(keep) {
            var j, u = []; presets = PRESETS.slice(0);
            try { u = loadUser(); } catch (e) { }
            for (j = 0; j < u.length; j++) presets.push({ name: u[j].name, s: u[j].s });
            ui.preset.removeAll();
            for (j = 0; j < presets.length; j++) ui.preset.add("item", presets[j].name);
            ui.preset.selection = keep >= 0 ? keep : 0;
        }

        ui.cv = win.add("customButton", [0, 0, 320, 210]); ui.cv.preferredSize = [320, 210];
        var sr = row(win); sr.add("statictext", undefined, "Preview");
        ui.scrub = sr.add("slider", undefined, 100, 0, 100); ui.scrub.preferredSize.width = 240;
        ui.tl = sr.add("statictext", undefined, "end"); ui.tl.preferredSize.width = 44;
        ui.scrub.onChanging = ui.scrub.onChange = function () { ui.tl.text = ui.scrub.value >= 99.5 ? "end" : Math.round(ui.scrub.value) + "%"; redraw(); };

        var tabs = win.add("tabbedpanel"); tabs.alignChildren = ["fill", "fill"]; tabs.preferredSize.width = 320;
        var tL = tabs.add("tab", undefined, "Layout"), tK = tabs.add("tab", undefined, "Look"), tM = tabs.add("tab", undefined, "Motion");
        tL.orientation = tK.orientation = tM.orientation = "column"; tL.alignChildren = tK.alignChildren = tM.alignChildren = ["fill", "top"];
        var controls = {};

        function slider(tab, key, label, mn, mx, fmt, step) {
            var g = row(tab), l = g.add("statictext", undefined, label), s, t;
            l.preferredSize.width = 74;
            s = g.add("slider", undefined, G[key], mn, mx); s.preferredSize.width = 150;
            t = g.add("statictext", undefined, fmt(G[key])); t.preferredSize.width = 52;
            s.onChanging = s.onChange = function () {
                var v = this.value; if (step) v = Math.round(v / step) * step;
                G[key] = v; t.text = fmt(v); redraw();
            };
            controls[key] = { s: s, t: t, fmt: fmt, g: g, set: function (v) { s.value = v; t.text = fmt(v); } };
            return controls[key];
        }
        function dd(tab, key, label, items, base) {
            base = (base === undefined) ? 1 : base;
            var g = row(tab), l = g.add("statictext", undefined, label), d;
            l.preferredSize.width = 74;
            d = g.add("dropdownlist", undefined, items); d.preferredSize.width = 150; d.selection = G[key] - base;
            d.onChange = function () { if (d.selection) { G[key] = d.selection.index + base; updateEnabled(); redraw(); } };
            controls[key] = { d: d, g: g, set: function (v) { d.selection = clamp(Math.round(v) - base, 0, items.length - 1); } };
            return controls[key];
        }
        function check(tab, key, label) {
            var c = tab.add("checkbox", undefined, label); c.value = !!G[key];
            c.onClick = function () { G[key] = c.value ? 1 : 0; redraw(); };
            controls[key] = { c: c, set: function (v) { c.value = !!v; } };
            return controls[key];
        }
        var f0 = function (v) { return String(Math.round(v)); }, fp = function (v) { return Math.round(v) + "%"; }, fs = function (v) { return (Math.round(v * 10) / 10) + " s"; };
        var fa = function (v) { return v < 0.5 ? "auto" : String(Math.round(v)); };

        dd(tL, "layout", "Layout", LAYOUTS);
        slider(tL, "count", "Tiles (none sel.)", 1, 400, f0, 1);
        slider(tL, "cols", "Columns", 0, 40, fa, 1);
        slider(tL, "gap", "Gap", 0, 150, fp, 1);
        slider(tL, "radius", "Radius", 0, 1500, fa, 10);
        slider(tL, "rowShift", "Brick shift", 0, 100, fp, 1);
        slider(tL, "rot", "Rotate grid", -180, 180, function (v) { return Math.round(v) + "°"; }, 1);
        check(tL, "fit", "Fit to frame");

        slider(tK, "size", "Size", 10, 300, fp, 1);
        slider(tK, "zStep", "Depth step", -400, 400, f0, 5);
        slider(tK, "twist", "Twist", -360, 360, function (v) { return Math.round(v) + "°"; }, 5);
        dd(tK, "orient", "Facing", ORIENTS);
        slider(tK, "scaleGrad", "Size gradient", -100, 100, fp, 1);
        slider(tK, "scaleVar", "Size random", 0, 100, fp, 1);
        slider(tK, "posRand", "Offset random", 0, 300, f0, 5);
        var sh = row(tK); ui.shuffle = sh.add("checkbox", undefined, "Shuffle layers"); ui.shuffle.onClick = function () { G.shuffle = ui.shuffle.value ? 1 : 0; redraw(); };
        ui.dice = sh.add("button", undefined, "New seed"); ui.dice.preferredSize.width = 70;
        ui.dice.onClick = function () { G.seed = Math.floor(Math.random() * 9000) + 1; redraw(); };
        controls.shuffle = { set: function (v) { ui.shuffle.value = !!v; } };

        dd(tM, "anim", "Animation", ANIMS);
        dd(tM, "order", "Order", ORDERS);
        slider(tM, "spread", "Stagger", 0, 8, fs, 0.1);
        slider(tM, "dur", "Duration", 0.1, 3, fs, 0.05);
        slider(tM, "pulse", "Pulse", 0, 150, fp, 1);
        check(tM, "exit", "Animate out at the end");
        dd(tM, "morph", "Morph to", ["None"].concat(LAYOUTS), 0);
        slider(tM, "hold", "Hold", 0, 5, fs, 0.1);
        slider(tM, "moveDur", "Morph time", 0.2, 4, fs, 0.1);

        function updateEnabled() {
            var L = G.layout, grid = (L === 1 || L === 6 || L === 7 || L === 8);
            function en(k, v) { try { controls[k].g.enabled = v; } catch (e) { } }
            en("cols", grid); en("rowShift", L === 1); en("rot", grid); en("radius", L === 2 || L === 3 || L === 4 || L === 5);
            en("pulse", G.anim === 8); en("moveDur", G.morph > 0); en("hold", G.morph > 0 || G.exit);
            en("count", true);
        }

        ui.go = win.add("button", undefined, "BUILD GRID");
        var br = row(win); ui.save = br.add("button", undefined, "Save look"); ui.test = br.add("button", undefined, "Self-test");
        ui.msg = win.add("statictext", undefined, "Select layers (or nothing for tiles), tweak, press BUILD GRID.", { multiline: true });
        ui.msg.preferredSize = [320, 32];

        function applyToControls() {
            var k, c;
            for (k in DEF) { c = controls[k]; if (c && c.set) c.set(G[k]); }
            updateEnabled(); redraw();
        }
        ui.preset.onChange = function () {
            if (!ui.preset.selection) return;
            var p = presets[ui.preset.selection.index], seed = G.seed;
            G = withDefaults(p.s); G.seed = seed;
            applyToControls();
        };

        // ---- live preview
        function drawPreview() {
            readSel();
            var g = ui.cv.graphics, w = ui.cv.size.width, h = ui.cv.size.height, N = sel.n > 0 ? sel.n : Math.round(G.count), kH = H0 / 1080;
            var aspect = sel.aspect, cwN = aspect >= 1 ? 140 : 140 * aspect, chN = aspect >= 1 ? 140 / aspect : 140;
            var env = { W: W0, H: H0, kH: kH, cw: cwN, ch: chN }, A = GF.items(G.layout, G, N, env), B = G.morph > 0 ? GF.items(G.morph, G, N, env) : null;
            var plan = GF.plan(G, A, B, 0, kH), tNow = plan.end > 0 ? plan.end * ui.scrub.value / 100 : 0, st = GF.stateAt(plan, tNow);
            var pad = 8, kc = Math.min((w - pad * 2) / W0, (h - pad * 2 - 14) / H0), ox = w / 2, oy = (h - 14) / 2, zoom = W0 * 50 / 36, i, order = [], s, p, f, hw, hh, a, c, cs, sn, pts, j, col;
            function pen(cl, wd) { return g.newPen(g.PenType.SOLID_COLOR, cl, wd); }
            function brush(cl) { return g.newBrush(g.BrushType.SOLID_COLOR, cl); }
            g.newPath(); g.rectPath(0, 0, w, h); g.fillPath(brush([0.09, 0.09, 0.1, 1]));
            g.newPath(); g.rectPath(ox - W0 * kc / 2, oy - H0 * kc / 2, W0 * kc, H0 * kc); g.fillPath(brush([0.14, 0.14, 0.16, 1]));
            g.newPath(); g.rectPath(ox - W0 * kc / 2, oy - H0 * kc / 2, W0 * kc, H0 * kc); g.strokePath(pen([0.35, 0.35, 0.4, 1], 1));
            for (i = 0; i < N; i++) order.push(i);
            order.sort(function (x, y) { return st[y].z - st[x].z; });
            for (j = 0; j < N; j++) {
                i = order[j]; s = st[i]; f = (zoom + s.z) > 50 ? zoom / (zoom + s.z) : 0;
                if (!f || s.op <= 1) continue;
                hw = cwN * s.sc / 100 / 2 * f * kc; hh = chN * s.sc / 100 / 2 * f * kc;
                p = [ox + s.x * f * kc, oy + s.y * f * kc];
                a = rad(s.rz); c = Math.cos(a); sn = Math.sin(a);
                pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
                g.newPath();
                g.moveTo(p[0] + pts[0][0] * c - pts[0][1] * sn, p[1] + pts[0][0] * sn + pts[0][1] * c);
                for (a = 1; a < 4; a++) g.lineTo(p[0] + pts[a][0] * c - pts[a][1] * sn, p[1] + pts[a][0] * sn + pts[a][1] * c);
                g.closePath();
                var ph = N > 1 ? plan.rank[i] / (N - 1) : 0, al = clamp(s.op / 100, 0.1, 1) * clamp(0.45 + 0.55 * f, 0.3, 1);
                col = [lerp(0.2, 0.2, ph), lerp(0.55, 0.85, ph), lerp(0.95, 0.75, ph), al];
                g.fillPath(brush(col));
                g.newPath(); g.moveTo(p[0] + pts[0][0] * c - pts[0][1] * sn, p[1] + pts[0][0] * sn + pts[0][1] * c);
                for (a = 1; a < 4; a++) g.lineTo(p[0] + pts[a][0] * c - pts[a][1] * sn, p[1] + pts[a][0] * sn + pts[a][1] * c);
                g.closePath(); g.strokePath(pen([1, 1, 1, 0.35 * al], 1));
            }
            g.drawString(LAYOUTS[G.layout - 1] + (G.morph > 0 ? " > " + LAYOUTS[G.morph - 1] : "") + "   " + N + " tiles" + (sel.n ? " (selected)" : " (placeholders)") + "   " + plan.end.toFixed(1) + " s",
                pen([0.85, 0.85, 0.9, 1], 1), 8, h - 14);
        }
        ui.cv.onDraw = function () { try { drawPreview(); } catch (e) { } };

        function guard(name, fn) {
            app.beginUndoGroup(name);
            try { return fn(); } catch (e) { alert(TITLE + ": " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); return null; } finally { app.endUndoGroup(); }
        }
        ui.go.onClick = function () {
            var c = app.project.activeItem; if (!isComp(c)) { alert(TITLE + ": open a composition first."); return; }
            var r = guard(TITLE + " build", function () { return GF.build(c, c.selectedLayers, G, {}); });
            if (r) {
                ui.msg.text = "Built " + r.layers.length + " layers" + (r.threeD ? " in 3D" : "") + ", " + r.plan.end.toFixed(1) + " s. Parented to " + r.nul.name + " - move/rotate/scale it to move the whole grid. Press U to see keyframes." + (r.warnings.length ? " Notes: " + r.warnings[0] : "");
                try { r.layers[0].selected = true; } catch (e) { }
            }
        };
        ui.save.onClick = function () {
            var nm = prompt("Name for this look:", "My grid"); if (!nm) return;
            saveUser(nm, G); fillPresets(presets.length);
        };
        ui.test.onClick = function () {
            if (!confirm("Build every layout and animation in a temporary comp (plus a 500-layer stress build)?")) return;
            var rep; app.beginUndoGroup(TITLE + " self-test");
            try { rep = GF.selfTest(); } catch (e) { rep = "Self-test failed: " + e.toString() + (e.line ? " (line " + e.line + ")" : ""); }
            app.endUndoGroup(); alert(rep, TITLE + " self-test");
        };

        fillPresets(0);
        ui.preset.selection = 0;
        G = withDefaults(presets[0].s); applyToControls();
        win.layout.layout(true);
        win.onResizing = win.onResize = function () { this.layout.resize(); };
        return win;
    }

    try { if (typeof $ !== "undefined" && $.global) $.global.GridForge = GF; } catch (e0) { }
    if (typeof Panel !== "undefined" && typeof Window !== "undefined") {
        var w = buildUI(thisObj);
        if (w instanceof Window) { w.center(); w.show(); } else { w.layout.layout(true); }
    }

})(this);
