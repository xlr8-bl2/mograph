/*
 GridForge 3.0 - grid engine for After Effects 2020 (v17.0)+   (free; same workflow as a one-null grid builder)
 Install: copy to  Scripts/ScriptUI Panels/GridForge.jsx  -> Window > GridForge.jsx

 CREATE   select layers (any type), pick a mode, press CREATE GRID.  The layers are parented to one
          control null ("Grid 1") and placed by expressions.  Nothing animates on its own.
 ANIMATE  select the Grid null and keyframe its controls in Effect Controls (F3).  Move / rotate / scale
          the null itself to move the whole grid.  Every layer stays yours: its own Position, Rotation,
          Orientation, Scale and Opacity still work and are ADDED on top of the grid (keyframe them freely).
 MODES    Rectangular (Columns, Spacing X/Y)   Radial (Spread, Radius)
          Path (Shape: your own mask on the Grid null, Ellipse, Rectangle, Polygon, Star; Scale X/Y, Points,
                Trim Start / End, Path Progress, Path Spread)
          Spherical (Radius, Focus Target - turns the sphere to bring that layer to the front, Pitch / Yaw)
          Morph (all of the above + Transition: 1 Rectangular  2 Radial  3 Path  4 Spherical)
 ALL      Grid Rotation (turns the layout, layers stay upright), Twist X/Y/Z, Stagger (+ Stagger Axis),
          Global Opacity, Scale by Position (Off / Linear / Ripple: Scale Front, Back, Falloff, Linear
          Direction, Ripple Focus), Z Depth, Z Anchor, Orientation (Forward, Screen, Center, Path,
          Inward, Outward), Shuffle, Random Offset, Random Seed
 PROXIMITY  ADD EFFECTOR makes an "Effector" null: layers near it are pushed (Prox Push; negative pulls),
          scaled, rotated, faded, or turn to look at it.  Animate the effector to sweep the grid.
 PANEL    grid list + Duplicate / Delete / Refresh, Change to (keeps your settings and keyframes),
          layer list: Up / Down / Remove / Add selected / Replace, Bake to keys.
          DELETE leaves every layer exactly where it is now as plain values (the grid is "locked in").
 Plain ES3 ExtendScript.
*/
(function (thisObj) {
    var TITLE = "GridForge 3";
    var MODES = ["Rectangular", "Radial", "Path", "Spherical", "Morph"];
    var TAG = "// GridForge rig";
    var GF = {};

    function comp() { var c = app.project.activeItem; return (c && c instanceof CompItem) ? c : null; }
    function needComp() { var c = comp(); if (!c) throw new Error("open a composition first (click in its timeline)."); return c; }
    function tg(L) { return L.property("ADBE Transform Group"); }
    function fxOf(L) { return L.property("ADBE Effect Parade"); }
    function isGrid(L) { try { return L.nullLayer && fxOf(L).property("Grid Mode") !== null; } catch (e) { return false; } }
    function isAsset(L) { return !(L instanceof CameraLayer) && !(L instanceof LightLayer) && !L.nullLayer && (L instanceof AVLayer || L instanceof ShapeLayer || L instanceof TextLayer); }
    function box(L, t) { try { return L.sourceRectAtTime(t, false); } catch (e) { return { left: 0, top: 0, width: L.width || 100, height: L.height || 100 }; } }
    function isRigged(L) { try { return String(tg(L).property("ADBE Position").expression).indexOf(TAG) === 0; } catch (e) { return false; } }
    function slotOf(L) { var m = /I = (\d+)/.exec(String(tg(L).property("ADBE Position").expression)); return m ? parseInt(m[1], 10) : 0; }

    // ------------------------------------------------------------------ controls on the Grid null
    // [name, kind, default, items]   kind: s slider, a angle, c checkbox, d dropdown, l layer
    var ORIENT = ["Forward", "Screen", "Center", "Path", "Inward", "Outward"];
    var GROUPS = {
        head: [["Grid Mode", "d", 1, MODES]],
        rect: [["Columns", "s", 4], ["Spacing X", "s", 300], ["Spacing Y", "s", 300]],
        radial: [["Spread", "s", 12], ["Radial Radius", "s", 450]],
        path: [["Shape", "d", 2, ["Custom (first mask on the Grid null)", "Ellipse", "Rectangle", "Polygon", "Star"]],
               ["Path Scale X", "s", 900], ["Path Scale Y", "s", 600], ["Polygon Points", "s", 5],
               ["Trim Start", "s", 0], ["Trim End", "s", 100], ["Path Progress", "s", 0], ["Path Spread", "s", 0]],
        sphere: [["Sphere Radius", "s", 450], ["Focus Target", "s", 1], ["Pitch", "a", 0], ["Yaw", "a", 0]],
        morph: [["Transition", "s", 1]],
        common: [["Grid Rotation", "a", 0], ["Twist X", "a", 0], ["Twist Y", "a", 0], ["Twist Z", "a", 0],
                 ["Stagger", "a", 0], ["Stagger Axis", "d", 1, ["XYZ", "X", "Y", "Z"]], ["Global Opacity", "s", 100],
                 ["Scale by Position", "d", 1, ["Off", "Linear", "Ripple"]], ["Scale Front", "s", 100], ["Scale Back", "s", 100],
                 ["Scale Falloff", "s", 50], ["Linear Direction", "a", 90], ["Ripple Focus", "s", 1],
                 ["Z Depth", "s", 0], ["Z Anchor", "s", 1],
                 ["Orientation", "d", 1, ORIENT], ["Shuffle", "c", 0], ["Random Offset", "s", 0], ["Random Seed", "s", 1]],
        prox: [["Effector", "l", 0], ["Prox Radius", "s", 400], ["Prox Falloff", "s", 50], ["Prox Push", "s", 150],
               ["Prox Scale", "s", 100], ["Prox Rotation", "a", 0], ["Prox Opacity", "s", 100], ["Prox Look At", "c", 0]]
    };
    var MODE_GROUPS = [["rect"], ["radial"], ["path"], ["sphere"], ["rect", "radial", "path", "sphere", "morph"]];

    function addControl(G, spec, val) {
        var fx = fxOf(G), name = spec[0], kind = spec[1], e, m;
        if (fx.property(name)) return;
        if (kind === "d") {   // Dropdown Menu Control where this AE has it, otherwise a slider with the same name
            try {
                e = fx.addProperty("ADBE Dropdown Control");
                m = e.property(1).setPropertyParameters(spec[3]);
                m.propertyGroup(1).name = name;
                m.setValue(val);
                return;
            } catch (x) { try { if (e) e.remove(); } catch (y) { } }
            kind = "s";
        }
        e = fx.addProperty(kind === "a" ? "ADBE Angle Control" : kind === "c" ? "ADBE Checkbox Control" : kind === "l" ? "ADBE Layer Control" : "ADBE Slider Control");
        e.name = name;   // set it now: the next add makes this handle invalid
        if (kind !== "l") e.property(1).setValue(val);
    }
    function addGroups(G, groups, defaults) {
        var g, i, spec;
        for (g = 0; g < groups.length; g++)
            for (i = 0; i < GROUPS[groups[g]].length; i++) {
                spec = GROUPS[groups[g]][i];
                addControl(G, spec, defaults.hasOwnProperty(spec[0]) ? defaults[spec[0]] : spec[2]);
            }
    }

    // ------------------------------------------------------------------ the rig expressions
    // shared library; every property starts with it (%I% = this layer's index in the grid, %N% = count)
    var LIB = [
        TAG,
        'var C = thisLayer.parent, I = %I%, N = %N%, PI = Math.PI;',
        'function s(n, d) { try { return C.effect(n)(1).value; } catch (e) { return d; } }',
        'var M = Math.round(s("Grid Mode", 1)), seed = s("Random Seed", 1);',
        'function slot(i) {   // Shuffle: a seeded permutation of the places',
        '  if (!s("Shuffle", 0)) return i;',
        '  seedRandom(seed * 7919 + i, true); var mine = random(), cnt = 0, k, rk;',
        '  for (k = 0; k < N; k++) { seedRandom(seed * 7919 + k, true); rk = random(); if (rk < mine || (rk == mine && k < i)) cnt++; }',
        '  return cnt;',
        '}',
        'function rect(j) {',
        '  var cols = Math.max(1, Math.round(s("Columns", 4))), rows = Math.ceil(N / cols), c = j % cols, r = Math.floor(j / cols);',
        '  return [(c - (cols - 1) / 2) * s("Spacing X", 300), (r - (rows - 1) / 2) * s("Spacing Y", 300), 0];',
        '}',
        'function radial(j) {',
        '  var S = Math.max(1, s("Spread", N)), a = 2 * PI * j / S, R = s("Radial Radius", 450);',
        '  return [Math.sin(a) * R, -Math.cos(a) * R, 0, a + PI / 2];',
        '}',
        'function shapePts(sh) {',
        '  var W = s("Path Scale X", 900) / 2, H = s("Path Scale Y", 600) / 2, P = Math.max(3, Math.round(s("Polygon Points", 5))), pts = [], i, a, n, q;',
        '  if (sh == 3) return [[-W, -H], [W, -H], [W, H], [-W, H]];',
        '  n = sh == 4 ? P : sh == 5 ? P * 2 : 96;',
        '  for (i = 0; i < n; i++) { a = -PI / 2 + 2 * PI * i / n; q = (sh == 5 && i % 2) ? 0.45 : 1; pts.push([Math.cos(a) * W * q, Math.sin(a) * H * q]); }',
        '  return pts;',
        '}',
        'function onPoly(pts, u) {   // closed polyline, u = 0..1 of its length -> [x, y, tangent angle]',
        '  var Ls = [], tot = 0, i, a, b, d, f;',
        '  for (i = 0; i < pts.length; i++) { b = pts[(i + 1) % pts.length]; d = length(pts[i], b); Ls.push(d); tot += d; }',
        '  d = u * tot;',
        '  for (i = 0; i < pts.length; i++) {',
        '    if (d <= Ls[i] || i == pts.length - 1) { a = pts[i]; b = pts[(i + 1) % pts.length]; f = Ls[i] ? Math.min(1, d / Ls[i]) : 0;',
        '      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; }',
        '    d -= Ls[i];',
        '  }',
        '}',
        'function pathU(j) {',
        '  var ts = s("Trim Start", 0) / 100, te = s("Trim End", 100) / 100, sp = s("Path Spread", 0) / 100, pr = s("Path Progress", 0) / 100;',
        '  var cnt = (te - ts >= 0.9999) ? N : Math.max(1, N - 1), v = j * (sp > 0 ? sp : 1 / cnt) + pr;',
        '  if (v > 1 || v < 0) v -= Math.floor(v);',
        '  return ts + (te - ts) * v;',
        '}',
        'function path(j) {',
        '  var u = pathU(j), sh = Math.round(s("Shape", 2)), r;',
        '  if (sh == 1) { try { var mp = C.mask(1).maskPath, p = mp.pointOnPath(u), tn = mp.tangentOnPath(u), ap = C.transform.anchorPoint;',
        '    return [p[0] - ap[0], p[1] - ap[1], 0, Math.atan2(tn[1], tn[0])]; } catch (e) { sh = 2; } }',
        '  r = onPoly(shapePts(sh), u);',
        '  return [r[0], r[1], 0, r[2]];',
        '}',
        'function unit(j) {   // even points on a sphere',
        '  var yy = N > 1 ? 1 - 2 * (j + 0.5) / N : 0, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), a = j * 2.399963;',
        '  return [Math.sin(a) * rr, -yy, -Math.cos(a) * rr];',
        '}',
        'function aim(j) {   // the yaw / pitch that bring point j to the front',
        '  var d = unit(j), th = Math.atan2(d[0], -d[2]), z = -d[0] * Math.sin(th) + d[2] * Math.cos(th);',
        '  return [th, Math.atan2(-d[1], -z)];',
        '}',
        'function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }',
        'function sphere(j) {',
        '  var R = s("Sphere Radius", 450), F = Math.max(1, Math.min(N, s("Focus Target", 1))) - 1, fa = Math.floor(F), fb = Math.min(N - 1, fa + 1), f = F - fa;',
        '  var A = aim(slot(fa)), B = aim(slot(fb)), th = A[0] + wrap(B[0] - A[0]) * f, ph = A[1] + wrap(B[1] - A[1]) * f, d = unit(j);',
        '  var x = d[0] * Math.cos(th) + d[2] * Math.sin(th), z = -d[0] * Math.sin(th) + d[2] * Math.cos(th), y = d[1];',
        '  return [x * R, (y * Math.cos(ph) - z * Math.sin(ph)) * R, (y * Math.sin(ph) + z * Math.cos(ph)) * R];',
        '}',
        'function base(m, j) { return m == 2 ? radial(j) : m == 3 ? path(j) : m == 4 ? sphere(j) : rect(j); }',
        'function layout(i) {   // -> [x, y, z, angle, mode] around the Grid null\'s anchor',
        '  var j = slot(i), p, m = M, a, b, f, T, ta, tb;',
        '  if (M == 5) { T = Math.max(1, Math.min(4, s("Transition", 1))); ta = Math.floor(T); tb = Math.min(4, ta + 1); f = T - ta;',
        '    a = base(ta, j); b = base(tb, j); m = f < 0.5 ? ta : tb;',
        '    p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, f < 0.5 ? a[3] : b[3]]; }',
        '  else p = base(M, j);',
        '  if (m != 4) { var g = s("Grid Rotation", 0) * PI / 180, cs = Math.cos(g), sn = Math.sin(g), x = p[0];',
        '    p[0] = x * cs - p[1] * sn; p[1] = x * sn + p[1] * cs; if (p[3] !== undefined) p[3] += g; }',
        '  p[2] += (j - (s("Z Anchor", 1) - 1)) * s("Z Depth", 0);',
        '  var ro = s("Random Offset", 0);',
        '  if (ro) { seedRandom(seed * 31 + i + 7, true); p[0] += random(-ro, ro); p[1] += random(-ro, ro); if (m == 4) p[2] += random(-ro, ro); }',
        '  return [p[0], p[1], p[2], p[3] === undefined ? 0 : p[3], m];',
        '}',
        'function eff() { try { var e = C.effect("Effector")(1); return e ? e : null; } catch (x) { return null; } }',
        'function effPos(E) { return E.toWorld(E.transform.anchorPoint); }',
        'function wt(local) {   // proximity weight 0..1 of a point near the effector',
        '  var E = eff(); if (!E) return 0;',
        '  var d = length(C.toWorld(local), effPos(E)), t = 1 - d / Math.max(1, s("Prox Radius", 400));',
        '  return t <= 0 ? 0 : Math.pow(t, Math.max(0.05, s("Prox Falloff", 50) / 50));',
        '}',
        'function v3(v) { return [v[0], v[1], v.length > 2 ? v[2] : 0]; }',
        ''
    ].join("\n");

    var TAIL = {
        pos: [
            'var P = layout(I), ap = v3(C.transform.anchorPoint), vv = v3(value);',
            'var out = [P[0] + ap[0] + vv[0], P[1] + ap[1] + vv[1], P[2] + ap[2] + vv[2]], E = eff();',
            'if (E) { var w = wt(out), pu = s("Prox Push", 0);',
            '  if (w > 0 && pu != 0) { var W = C.toWorld(out), Ew = effPos(E), dx = W[0] - Ew[0], dy = W[1] - Ew[1], dz = W[2] - Ew[2],',
            '    dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, k = pu * w / dl; out = C.fromWorld([W[0] + dx * k, W[1] + dy * k, W[2] + dz * k]); } }',
            'out;'],
        orient: [
            'var P = layout(I), m = P[4], O = Math.round(s("Orientation", 1)), p = v3(transform.position), cen = v3(C.transform.anchorPoint), r = [0, 0, 0], E = eff();',
            'function away(t) { return lookAt(p, [2 * p[0] - t[0], 2 * p[1] - t[1], 2 * p[2] - t[2]]); }   // front faces point t',
            'if (E && s("Prox Look At", 0) && wt(p) > 0) r = away(C.fromWorld(effPos(E)));',
            'else if (O == 2) { var W = C.toWorld(p), cam; try { cam = thisComp.activeCamera.toWorld([0, 0, 0]); } catch (e) { cam = [W[0], W[1], W[2] - 3000]; }',
            '  r = away(C.fromWorld(cam)); }',
            'else if (m == 4 && O == 5) r = away(cen);                       // Inward: fronts face the centre (seen from inside)',
            'else if (m == 4 && (O == 6 || O == 3)) r = lookAt(p, cen);      // Outward / Center: fronts face out (a globe)',
            'var vv = v3(value); [r[0] + vv[0], r[1] + vv[1], r[2] + vv[2]];'],
        rx: ['value + s("Twist X", 0) + stag(2);'],
        ry: ['value + s("Twist Y", 0) + stag(3);'],
        rz: ['var P = layout(I), O = Math.round(s("Orientation", 1)), z = value + s("Twist Z", 0) + stag(4);',
             'if (O == 3 && P[4] != 4) z += Math.atan2(P[0], -P[1]) * 180 / PI;   // Center: top points away from the middle',
             'if (O == 4 && P[4] == 3) z += P[3] * 180 / PI;                        // Path: along the path',
             'if (eff()) z += wt(v3(transform.position)) * s("Prox Rotation", 0);',
             'z;'],
        scale: [
            'var f = 1, sm = Math.round(s("Scale by Position", 1));',
            'if (sm > 1 && N > 1) { var P0 = layout(I), t = 0, k, mx = 0, Q, dir;',
            '  if (sm == 2) {',
            '    if (P0[4] == 4) { var pi = s("Pitch", 0) * PI / 180, ya = s("Yaw", 0) * PI / 180; dir = [Math.sin(ya) * Math.cos(pi), -Math.sin(pi), -Math.cos(ya) * Math.cos(pi)]; }',
            '    else { var la = s("Linear Direction", 90) * PI / 180; dir = [Math.sin(la), -Math.cos(la), 0]; }',
            '    for (k = 0; k < N; k++) { Q = layout(k); mx = Math.max(mx, Math.abs(Q[0] * dir[0] + Q[1] * dir[1] + Q[2] * dir[2])); }',
            '    t = mx > 0 ? (1 - (P0[0] * dir[0] + P0[1] * dir[1] + P0[2] * dir[2]) / mx) / 2 : 0;',
            '  } else {',
            '    var Fp = layout(Math.max(1, Math.min(N, Math.round(s("Ripple Focus", 1)))) - 1);',
            '    for (k = 0; k < N; k++) { Q = layout(k); mx = Math.max(mx, length([Q[0], Q[1], Q[2]], [Fp[0], Fp[1], Fp[2]])); }',
            '    t = mx > 0 ? length([P0[0], P0[1], P0[2]], [Fp[0], Fp[1], Fp[2]]) / mx : 0;',
            '  }',
            '  t = Math.pow(Math.max(0, Math.min(1, t)), Math.pow(2, (s("Scale Falloff", 50) - 50) / 25));',
            '  f = (s("Scale Front", 100) + (s("Scale Back", 100) - s("Scale Front", 100)) * t) / 100;',
            '}',
            'if (eff()) f *= 1 + wt(v3(transform.position)) * (s("Prox Scale", 100) - 100) / 100;',
            '[value[0] * f, value[1] * f, (value.length > 2 ? value[2] : 100) * f];'],
        opacity: [
            'var f = s("Global Opacity", 100) / 100;',
            'if (eff()) f *= 1 + wt(v3(transform.position)) * (s("Prox Opacity", 100) - 100) / 100;',
            'value * f;']
    };
    var STAG = 'function stag(ax) { var sa = Math.round(s("Stagger Axis", 1)); return (sa == 1 || sa == ax) && N > 1 ? s("Stagger", 0) * I / (N - 1) : 0; }\n';
    var PROPS = [["ADBE Position", "pos"], ["ADBE Orientation", "orient"], ["ADBE Rotate X", "rx"], ["ADBE Rotate Y", "ry"],
                 ["ADBE Rotate Z", "rz"], ["ADBE Scale", "scale"], ["ADBE Opacity", "opacity"]];
    function expr(kind, I, N) { return LIB.replace("%I%", I).replace("%N%", N) + (kind === "rx" || kind === "ry" || kind === "rz" ? STAG : "") + TAIL[kind].join("\n"); }

    // ------------------------------------------------------------------ grids and their layers
    function grids(c) { var r = [], i; for (i = 1; i <= c.numLayers; i++) if (isGrid(c.layer(i))) r.push(c.layer(i)); return r; }
    function members(c, G) {
        var r = [], i, L;
        for (i = 1; i <= c.numLayers; i++) { L = c.layer(i); if (L.parent === G && isRigged(L)) r.push(L); }
        r.sort(function (a, b) { return slotOf(a) - slotOf(b); });
        return r;
    }
    function nextName(c, base) {
        var n = 1, i, used = {};
        for (i = 1; i <= c.numLayers; i++) used[c.layer(i).name] = true;
        while (used[base + " " + n]) n++;
        return base + " " + n;
    }
    function write(list) {   // (re)write every member's expressions for its place in the list
        var i, k, N = list.length;
        for (i = 0; i < N; i++) for (k = 0; k < PROPS.length; k++) tg(list[i]).property(PROPS[k][0]).expression = expr(PROPS[k][1], i, N);
    }
    function neutral(L, G, t) {   // a new member: 3D, anchor in its middle, parented, own values zeroed so they add on top
        var b = box(L, t), k, p;
        L.threeDLayer = true;
        try { tg(L).property("ADBE Anchor Point").setValue([b.left + b.width / 2, b.top + b.height / 2, 0]); } catch (e) { }
        L.parent = G;
        for (k = 0; k < 5; k++) {
            p = tg(L).property(PROPS[k][0]);
            p.expression = "";
            while (p.numKeys) p.removeKey(1);
            p.setValue(k < 2 ? [0, 0, 0] : 0);
        }
    }
    function release(L, t) {   // drop the rig, keep the layer exactly where it is now (plain values)
        var k, p, v = [], i;
        for (k = 0; k < PROPS.length; k++) {
            p = tg(L).property(PROPS[k][0]);
            v.push(String(p.expression).indexOf(TAG) === 0 ? p.valueAtTime(t, false) : null);
        }
        for (k = 0; k < PROPS.length; k++) {
            if (v[k] === null) continue;
            p = tg(L).property(PROPS[k][0]);
            p.expression = "";
            while (p.numKeys) p.removeKey(1);
            p.setValue(v[k]);
        }
        try { L.parent = null; } catch (e) { }   // keeps it in place
    }
    function placeholders(c, n) {
        var r = [], i, cols = [[0.95, 0.36, 0.38], [0.15, 0.58, 0.7], [0.07, 0.6, 0.55], [0.51, 0.38, 0.76], [0.98, 0.7, 0.3]];
        for (i = 0; i < n; i++) r.push(c.layers.addSolid(cols[i % cols.length], "Tile " + (i + 1), 200, 200, 1, c.duration));
        return r;
    }
    function defaults(layers, t, N) {
        var w = 0, h = 0, i, b, sc;
        for (i = 0; i < layers.length; i++) {
            b = box(layers[i], t); sc = tg(layers[i]).property("ADBE Scale").value;
            w = Math.max(w, b.width * Math.abs(sc[0]) / 100); h = Math.max(h, b.height * Math.abs(sc[1]) / 100);
        }
        var gap = Math.round(Math.max(w, h) * 0.15) + 10;
        return { "Columns": Math.max(1, Math.round(Math.sqrt(N * 1.6))), "Spacing X": Math.round(w + gap), "Spacing Y": Math.round(h + gap),
                 "Spread": N, "Radial Radius": Math.max(150, Math.round(N * (w + gap) / (2 * Math.PI))),
                 "Sphere Radius": Math.max(150, Math.round(Math.sqrt(N) * (w + gap) / 3)) };
    }

    GF.create = function (mode, tiles) {
        var c = needComp(), s = c.selectedLayers, layers = [], i, t = c.time;
        for (i = 0; i < s.length; i++) if (isAsset(s[i]) && !isRigged(s[i])) layers.push(s[i]);
        layers.sort(function (a, b) { return a.index - b.index; });   // timeline order = grid order
        if (!layers.length) layers = placeholders(c, tiles || 12);
        var N = layers.length, d = defaults(layers, t, N);
        var G = c.layers.addNull(c.duration);
        G.name = nextName(c, "Grid"); G.threeDLayer = true; G.label = 9;
        tg(G).property("ADBE Position").setValue([c.width / 2, c.height / 2, 0]);
        d["Grid Mode"] = mode;
        if (mode === 4) d["Orientation"] = 6;
        addGroups(G, ["head"].concat(MODE_GROUPS[mode - 1]).concat(["common"]), d);
        for (i = 0; i < N; i++) neutral(layers[i], G, t);
        write(layers);
        for (i = 1; i <= c.numLayers; i++) c.layer(i).selected = false;
        G.selected = true;
        return "Created \"" + G.name + "\" (" + MODES[mode - 1] + ", " + N + " layers). Its controls are in Effect Controls - keyframe them; nothing moves until you do.";
    };
    function pick(c, G) { if (G) return G; var g = grids(c); if (!g.length) throw new Error("no grid in this comp yet - press CREATE GRID."); return g[0]; }
    GF.grids = function () { var c = comp(); return c ? grids(c) : []; };
    GF.members = function (G) { var c = needComp(); return members(c, pick(c, G)); };
    GF.change = function (G, mode) {
        var c = needComp(); G = pick(c, G);
        var m = members(c, G), d = defaults(m, c.time, m.length), p;
        addGroups(G, MODE_GROUPS[mode - 1], d);
        p = fxOf(G).property("Grid Mode").property(1);
        if (p.numKeys) p.setValueAtTime(c.time, mode); else p.setValue(mode);
        return "\"" + G.name + "\" is now " + MODES[mode - 1] + " (your other settings and keyframes are kept).";
    };
    GF.duplicate = function (G) {
        var c = needComp(); G = pick(c, G);
        var m = members(c, G), G2 = G.duplicate(), i, L;
        G2.name = nextName(c, "Grid");
        for (i = 0; i < m.length; i++) { L = m[i].duplicate(); L.parent = G2; }   // expressions follow thisLayer.parent
        return "Duplicated \"" + G.name + "\" as \"" + G2.name + "\" with " + m.length + " new layers (independent).";
    };
    GF.remove = function (G) {
        var c = needComp(); G = pick(c, G);
        var m = members(c, G), i, name = G.name;
        for (i = 0; i < m.length; i++) release(m[i], c.time);
        G.remove();
        return "Deleted \"" + name + "\". Its " + m.length + " layers stay exactly where they were, as plain values.";
    };
    GF.move = function (G, idx, dir) {
        var c = needComp(); G = pick(c, G);
        var m = members(c, G), j = idx + dir, tmp;
        if (idx < 0 || idx >= m.length || j < 0 || j >= m.length) return "Can't move further.";
        tmp = m[idx]; m[idx] = m[j]; m[j] = tmp; write(m);
        return "Moved \"" + tmp.name + "\" to place " + (j + 1) + ".";
    };
    GF.drop = function (G, idx) {
        var c = needComp(); G = pick(c, G);
        var m = members(c, G), L = m[idx];
        if (!L) return "Nothing to remove.";
        release(L, c.time); m.splice(idx, 1); write(m);
        return "Removed \"" + L.name + "\" from \"" + G.name + "\" (left where it was).";
    };
    function syncSpread(G, oldN, N) {   // Spread follows the layer count unless you changed it
        try { var p = fxOf(G).property("Spread").property(1); if (!p.numKeys && Math.round(p.value) === oldN) p.setValue(N); } catch (e) { }
    }
    GF.add = function (G) {
        var c = needComp(); G = pick(c, G);
        var m = members(c, G), s = c.selectedLayers, i, n = 0, oldN = m.length;
        for (i = 0; i < s.length; i++) if (isAsset(s[i]) && !isRigged(s[i])) { neutral(s[i], G, c.time); m.push(s[i]); n++; }
        if (!n) throw new Error("select layers in the timeline that are not in a grid yet.");
        write(m); syncSpread(G, oldN, m.length);
        return "Added " + n + " layer(s) to \"" + G.name + "\" (" + m.length + " now).";
    };
    GF.replace = function (G, idx) {
        var c = needComp(); G = pick(c, G);
        var m = members(c, G), s = c.selectedLayers, i, nu = null, old = m[idx];
        for (i = 0; i < s.length; i++) if (isAsset(s[i]) && !isRigged(s[i])) { nu = s[i]; break; }
        if (!old) throw new Error("pick the grid layer to replace in the list.");
        if (!nu) throw new Error("select the new layer in the timeline (one that is not in a grid).");
        neutral(nu, G, c.time);
        m[idx] = nu; write(m);
        try { for (i = 0; i < 5; i++) tg(nu).property(PROPS[i][0]).setValue(   // the old layer's own offsets carry over
                tg(old).property(PROPS[i][0]).valueAtTime(c.time, true)); } catch (e) { }
        release(old, c.time); old.enabled = false;
        return "\"" + nu.name + "\" took the place of \"" + old.name + "\" (which is now hidden).";
    };
    GF.addEffector = function (G) {
        var c = needComp(); G = pick(c, G);
        addGroups(G, ["prox"], {});
        var E = c.layers.addNull(c.duration), p;
        E.name = nextName(c, "Effector"); E.threeDLayer = true; E.label = 11;
        tg(E).property("ADBE Position").setValue([c.width * 0.25, c.height / 2, 0]);
        p = fxOf(G).property("Effector").property(1);
        p.setValue(E.index);
        return "Added \"" + E.name + "\" for \"" + G.name + "\". Move or animate it across the grid; tune the Prox controls on the Grid null.";
    };
    GF.bake = function (G) {
        var c = needComp(); G = pick(c, G);
        var m = members(c, G), i, k, f, p, times, vals, moved, n = 0, t0 = c.workAreaStart, t1 = t0 + c.workAreaDuration, fd = c.frameDuration;
        for (i = 0; i < m.length; i++) for (k = 0; k < PROPS.length; k++) {
            p = tg(m[i]).property(PROPS[k][0]);
            if (String(p.expression).indexOf(TAG) !== 0) continue;
            times = []; vals = []; moved = false;
            for (f = t0; f <= t1 + fd / 2; f += fd) { times.push(f); vals.push(p.valueAtTime(f, false)); }
            for (f = 1; f < vals.length && !moved; f++) moved = String(vals[f]) !== String(vals[0]);
            p.expression = ""; while (p.numKeys) p.removeKey(1);
            if (moved) { p.setValuesAtTimes(times, vals); n++; } else p.setValue(vals[0]);
        }
        return "Baked \"" + G.name + "\" over the work area: " + n + " animated properties now have a keyframe per frame, the rest are plain values. Layers stay parented to the null.";
    };
    GF.MODES = MODES; GF.expr = expr; GF.GROUPS = GROUPS;

    // ------------------------------------------------------------------ panel
    function buildUI(host) {
        var win = (host instanceof Panel) ? host : new Window("palette", TITLE, undefined, { resizeable: true });
        var msg = { text: "" }, g, current = [];
        win.orientation = "column"; win.alignChildren = ["fill", "top"]; win.margins = 10; win.spacing = 6;
        function row(p) { var r = (p || win).add("group"); r.orientation = "row"; r.alignChildren = ["left", "center"]; r.spacing = 4; return r; }
        function act(name, fn) {
            app.beginUndoGroup(TITLE + ": " + name);
            try { msg.text = fn(); } catch (e) { msg.text = name + ": " + e.message; }
            finally { app.endUndoGroup(); }
            refresh();
        }

        g = row(); g.add("statictext", undefined, "Mode");
        var mode = g.add("dropdownlist", undefined, MODES); mode.selection = 0; mode.preferredSize.width = 120;
        var create = g.add("button", undefined, "CREATE GRID");
        create.helpTip = "Select layers (timeline order = grid order) - or nothing for 12 tiles - then create";

        var pg = win.add("panel", undefined, "Grid"); pg.alignChildren = ["fill", "top"]; pg.margins = [8, 12, 8, 8]; pg.spacing = 4;
        g = row(pg); var gl = g.add("dropdownlist", undefined, []); gl.preferredSize.width = 130;
        var dup = g.add("button", undefined, "Duplicate"), del = g.add("button", undefined, "Delete"), ref = g.add("button", undefined, "Refresh");
        del.helpTip = "Remove the grid; every layer stays exactly where it is now (locked in as plain values)";
        ref.helpTip = "Re-read the comp (after renaming, deleting or adding layers by hand)";
        g = row(pg); g.add("statictext", undefined, "Change to");
        var chg = g.add("dropdownlist", undefined, MODES); chg.selection = 0; chg.preferredSize.width = 110;
        var chb = g.add("button", undefined, "Change");
        g = row(pg); var eff = g.add("button", undefined, "Add Effector"), bake = g.add("button", undefined, "Bake to keys");
        eff.helpTip = "Proximity: a null that pushes / scales / rotates / fades nearby layers or makes them look at it";
        bake.helpTip = "Turn the grid's animation over the work area into keyframes (no expressions left)";

        var pl = win.add("panel", undefined, "Layers"); pl.alignChildren = ["fill", "top"]; pl.margins = [8, 12, 8, 8]; pl.spacing = 4;
        var list = pl.add("listbox", undefined, []); list.preferredSize = [280, 150];
        g = row(pl);
        var up = g.add("button", undefined, "Up"), dn = g.add("button", undefined, "Down"), rm = g.add("button", undefined, "Remove");
        g = row(pl);
        var add = g.add("button", undefined, "Add selected"), rep = g.add("button", undefined, "Replace");
        add.helpTip = "Add the layers selected in the timeline to this grid";
        rep.helpTip = "Swap the layer picked in the list for the layer selected in the timeline (same place, same animation)";
        msg = win.add("statictext", undefined, "Select layers, pick a mode, CREATE GRID. Then keyframe the Grid null's controls (F3).", { multiline: true });
        msg.preferredSize = [280, 56];

        function grid() { var gs = GF.grids(); return (gl.selection && gs[gl.selection.index]) ? gs[gl.selection.index] : (gs[0] || null); }
        function refresh() {
            var gs = GF.grids(), keep = gl.selection ? gl.selection.text : "", i, k = 0, sel = list.selection ? list.selection.index : -1;
            gl.removeAll();
            for (i = 0; i < gs.length; i++) { gl.add("item", gs[i].name); if (gs[i].name === keep) k = i; }
            if (gs.length) gl.selection = k;
            list.removeAll(); current = [];
            try { if (gs.length) current = GF.members(gs[k]); } catch (e) { current = []; }
            for (i = 0; i < current.length; i++) list.add("item", (i + 1) + "   " + current[i].name);
            if (sel >= 0 && sel < current.length) list.selection = sel;
        }
        function idx() { return list.selection ? list.selection.index : -1; }
        create.onClick = function () { act("Create grid", function () { return GF.create(mode.selection.index + 1, 12); }); };
        gl.onChange = function () { list.removeAll(); current = []; try { current = GF.members(grid()); } catch (e) { } for (var i = 0; i < current.length; i++) list.add("item", (i + 1) + "   " + current[i].name); };
        dup.onClick = function () { act("Duplicate grid", function () { return GF.duplicate(grid()); }); };
        del.onClick = function () { act("Delete grid", function () { return GF.remove(grid()); }); };
        ref.onClick = function () { refresh(); msg.text = "Refreshed: " + GF.grids().length + " grid(s) in this comp."; };
        chb.onClick = function () { act("Change grid", function () { return GF.change(grid(), chg.selection.index + 1); }); };
        eff.onClick = function () { act("Add effector", function () { return GF.addEffector(grid()); }); };
        bake.onClick = function () { act("Bake grid", function () { return GF.bake(grid()); }); };
        up.onClick = function () { var i = idx(); act("Move layer", function () { return GF.move(grid(), i, -1); }); if (i > 0) list.selection = i - 1; };
        dn.onClick = function () { var i = idx(); act("Move layer", function () { return GF.move(grid(), i, 1); }); if (i >= 0 && i < current.length - 1) list.selection = i + 1; };
        rm.onClick = function () { var i = idx(); act("Remove layer", function () { return GF.drop(grid(), i); }); };
        add.onClick = function () { act("Add layers", function () { return GF.add(grid()); }); };
        rep.onClick = function () { var i = idx(); act("Replace layer", function () { return GF.replace(grid(), i); }); };
        win.onActivate = function () { try { refresh(); } catch (e) { } };
        refresh();
        win.layout.layout(true);
        win.onResizing = win.onResize = function () { this.layout.resize(); };
        return win;
    }

    try { $.global.GridForge = GF; } catch (e0) { }
    if (typeof Panel !== "undefined" && typeof Window !== "undefined") {
        var w = buildUI(thisObj);
        if (w instanceof Window) { w.center(); w.show(); } else { w.layout.layout(true); }
    }
})(this);
