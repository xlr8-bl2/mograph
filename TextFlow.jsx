/*
 TextFlow 2.0 - one-click kinetic text for After Effects 2020 (v17.0)+
 Install: copy to  Scripts/ScriptUI Panels/TextFlow.jsx  -> Window > TextFlow.jsx

 Type phrases (one per line), pick a look, watch the preview, press ANIMATE.
 Everything is made of REAL KEYFRAMES and native text animators (no expressions at all, so no
 expression errors): open the layer in the timeline, press U, and drag any keyframe.

   {word}    accent colour (stays coloured)        //   line break inside a phrase
   @key text per-line preset (rise throw floor type wthrow slide logo lines pop)

 Select text layers first and Animate re-styles them instead of building new ones.
 Plain ES3 ExtendScript. Panel drawing and keyframes only - light enough for slow machines.
*/
(function (thisObj) {

    var TF = {};
    var TITLE = "TextFlow";
    var SETTINGS = "TextFlow2";

    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
    function now() { return new Date().getTime(); }
    function isComp(c) { return c && (c instanceof CompItem); }
    function isText(L) { return L && (L instanceof TextLayer); }
    function copy(o) { var k, r = {}; for (k in o) r[k] = o[k]; return r; }
    function copy2(a, b) { var r = copy(a), k; for (k in b) r[k] = b[k]; return r; }
    function hexRGB(h) { return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255, 1]; }
    function rgbInt(c) { return (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255); }
    function intRGB(v) { return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255, 1]; }

    // ------------------------------------------------------------------ looks
    // unit 1 letters / 2 words / 3 lines / 4 whole phrase.  order 1 forward 2 reverse 3 random.
    // dir 1 straight, 2 up, 3 down, 4 left, 5 right (drift = px at 1080p).  Times in seconds.
    var DEF = {
        unit: 2, order: 1, stagger: 0.13, ramp: 0.28,
        inBlurX: 18, inBlurY: 18, inRise: 36, inX: 0, inScale: 100,
        exitDur: 0.17, exitStagger: 0, outBlurX: 20, outBlurY: 8, outRise: 0, outScale: 90,
        swNow: 1, swDelay: 0.15, swDur: 0.32, gradient: 1, accent: "marked",
        layerIn: 0.14, layerOut: 0.17, startScale: 100, endScale: 88, exitScale: 82,
        dir: 1, drift: 0, tilt: 0, hold: 0.35, size: 1, settle: 1, depth: 0,
        lead: 0, leadScale: 135, leadBlur: 22, leadRamp: 0.13, fadeIn: 0, plan: "", outX: 0
    };
    // Looks measured from the reference video (30 fps, frame by frame):
    //  rise    phrase 1 "Ever bought something": words rise one by one, accent blue then turning dark
    //  throw   phrase 2 "then found it": arrives big + blurred and sharpens in ~0.13 s, glides away on Z
    //          (136% > 100% > ~55%) with a slight rise, then snaps away accelerating to ~20% in ~0.12 s
    //  tlead   phrase 3 "$500 cheaper a week later?": first word throws in blurred, the rest types in
    //  soft    phrase 4 "we've all been there.": soft grey words fade in from a wide blur, blue ending, slides away
    var PRESETS = [
        // 1  "Ever bought something"  1.00-1.80 s: words every 0.115 s, each resolves from blur in ~0.12 s while rising a little;
        //    blue words turn dark ~0.15 s later, the marked word keeps its blue-to-cyan gradient; the phrase recedes ~14% and smears out
        { key: "rise", name: "1 Words Rise (blue to dark)", unit: 2, stagger: 0.115, ramp: 0.13, inRise: 18, inBlurX: 14, inBlurY: 14, layerIn: 0.01, hold: 0.28, settle: 0,
          swNow: 1, swDelay: 0.15, swDur: 0.25, endScale: 86, exitScale: 70, layerOut: 0.3, exitDur: 0.17, outBlurX: 34, outBlurY: 8 },
        // 2  "then found it"  1.80-2.93 s: whole phrase, full opacity at once but heavily blurred and ~190% big, resolves in 0.15 s,
        //    glides away on Z (linear) and snaps away accelerating while blur + fade take 0.15 s  (profile fitted frame by frame)
        { key: "throw", name: "2 Camera Throw (near to far)", unit: 4, ramp: 0.15, fadeIn: 0.04, inBlurX: 30, inBlurY: 22, inRise: 0, outBlurX: 30, outBlurY: 22, outScale: 100,
          swNow: 0, accent: "all", layerIn: 0.48, layerOut: 0.22, exitDur: 0.15, startScale: 195, endScale: 89, exitScale: 46, dir: 2, drift: 36, hold: 0.83, depth: 1 },
        { key: "floor", name: "Thrown Away (up the Y axis, tilted)", unit: 4, ramp: 0.15, fadeIn: 0.04, inBlurX: 28, inBlurY: 24, inRise: 0, outBlurX: 28, outBlurY: 24, outScale: 100,
          swNow: 0, accent: "all", layerIn: 0.48, layerOut: 0.22, exitDur: 0.15, startScale: 190, endScale: 80, exitScale: 36, dir: 2, drift: 70, tilt: 55, hold: 0.9, depth: 1 },
        // 3  "$500 cheaper a week later?"  2.95-4.97 s, timing per word (see the plan text):
        //    $500 throws in big + blurred (0.16 s) and turns blue to dark at 0.95 s | "cheaper" typed every 0.055 s from 0.42 s | "a" typed at 1.0 s
        //    "week" fades in at 1.12 s and "later?" (blue) at 1.27 s | the line slowly recedes, then smears out in 0.15 s
        { key: "tlead", name: "3 Throw + Type + Words ($500 cheaper...)", unit: 1, stagger: 0.055, ramp: 0.1, lead: 1, leadScale: 150, leadBlur: 22, leadRamp: 0.16,
          plan: "L0.02s0.95 T0.42/0.055 T1.0/0.055 W1.12/0.15 W1.27/0.18", inBlurX: 10, inBlurY: 10, inRise: 0, settle: 0,
          swNow: 0, swDur: 0.08, gradient: 0, accent: "marked", exitDur: 0.15, outBlurX: 40, outBlurY: 6, outScale: 100, layerIn: 0.01, layerOut: 0.5, endScale: 82, exitScale: 72, hold: 0.4 },
        { key: "type", name: "Typewriter (letters)", unit: 1, stagger: 0.07, ramp: 0.12, inBlurX: 8, inBlurY: 8, inRise: 0, outBlurX: 14, outBlurY: 6, outScale: 96,
          swNow: 0, gradient: 1, exitDur: 0.15, layerIn: 0.01, layerOut: 0.15, endScale: 94, exitScale: 90, hold: 0.9 },
        // 4  "we've all (icon) been there."  5.03-7.8 s: soft grey words fade in from a wide blur (0.22 s) 0.3 s apart, a pause, then the blue
        //    "been there." arrives; at the end everything slides down-right and smears away
        { key: "soft", name: "4 Soft Words (we've all been there)", unit: 2, stagger: 0.3, ramp: 0.22, plan: "W0/0.22 W0.3/0.17 W1.04/0.24 W1.17/0.24", inBlurX: 18, inBlurY: 18, inRise: 0, exitDur: 0.28, outX: 60, outRise: -40, outBlurX: 40, outBlurY: 20, outScale: 100,
          swNow: 0, gradient: 0, accent: "marked", layerIn: 0.01, layerOut: 0.28, endScale: 94, exitScale: 90, settle: 0, hold: 1.1 },
        { key: "wthrow", name: "Words Throw (rise + camera throw)", unit: 2, stagger: 0.1, ramp: 0.2, fadeIn: 0.05, inBlurX: 22, inBlurY: 18, inRise: 20, outBlurX: 28, outBlurY: 20, outScale: 100,
          swNow: 0, accent: "all", layerIn: 0.5, layerOut: 0.22, exitDur: 0.15, startScale: 150, endScale: 86, exitScale: 44, dir: 2, drift: 32, hold: 0.7, depth: 1 },
        { key: "slide", name: "Big Slide (close-up, streak exit)", unit: 2, stagger: 0.08, ramp: 0.3, inBlurX: 30, inBlurY: 4, inRise: 0, exitDur: 0.2, outBlurX: 60, outBlurY: 0, outScale: 100,
          swDelay: 0.1, swDur: 0.25, gradient: 0, layerIn: 0.01, layerOut: 0.2, endScale: 100, exitScale: 100, dir: 4, drift: 140, hold: 1.1, size: 2.3 },
        { key: "logo", name: "Logo Reveal (big letters)", unit: 1, stagger: 0.09, ramp: 0.22, inBlurX: 12, inBlurY: 12, inRise: 0, exitDur: 0.2, outBlurX: 10, outBlurY: 10, outScale: 100,
          swNow: 0, gradient: 0, accent: "none", layerIn: 0.01, layerOut: 0.2, endScale: 100, exitScale: 100, hold: 1.6, size: 2 },
        { key: "lines", name: "Line Fade (subtitle lines)", unit: 3, stagger: 0.25, ramp: 0.5, inBlurX: 10, inBlurY: 10, inRise: 30, exitDur: 0.3, exitStagger: 0.1, outBlurX: 8, outBlurY: 8, outScale: 100,
          swNow: 0, gradient: 0, layerIn: 0.01, layerOut: 0.3, endScale: 100, exitScale: 100, hold: 1.2, size: 0.55 },
        { key: "pop", name: "Pop (whole phrase)", unit: 4, ramp: 0.25, inBlurX: 12, inBlurY: 12, inRise: 20, inScale: 90, exitDur: 0.2, outBlurX: 10, outBlurY: 10, outScale: 90,
          swNow: 0, gradient: 0, layerIn: 0.01, layerOut: 0.2, endScale: 100, exitScale: 100, hold: 0.9 }
    ];
    (function () { var i, p, k; for (i = 0; i < PRESETS.length; i++) { p = copy(DEF); for (k in PRESETS[i]) p[k] = PRESETS[i][k]; PRESETS[i] = p; } })();

    TF.presets = function () { return PRESETS; };
    function loadUserPresets() {
        var out = [], names = "", arr, i, raw, parts, j, kv, p;
        try { if (app.settings.haveSetting(SETTINGS, "names")) names = app.settings.getSetting(SETTINGS, "names"); } catch (e) { }
        arr = names ? names.split("|") : [];
        for (i = 0; i < arr.length; i++) {
            if (!arr[i]) continue;
            try {
                raw = app.settings.getSetting(SETTINGS, "p_" + arr[i]); parts = raw.split(";");
                p = copy(DEF); p.key = "u" + i; p.name = arr[i]; p.user = true;
                for (j = 0; j < parts.length; j++) {
                    kv = parts[j].split("="); if (kv.length < 2) continue;
                    p[kv[0]] = (kv[0] === "accent" || kv[0] === "plan") ? kv.slice(1).join("=") : num(kv[1], DEF[kv[0]]);
                }
                out.push(p);
            } catch (e2) { }
        }
        return out;
    }
    function saveUserPreset(S, name) {
        var k, s = [], names = "", arr, i, found = false;
        for (k in DEF) s.push(k + "=" + S[k]);
        app.settings.saveSetting(SETTINGS, "p_" + name, s.join(";"));
        try { if (app.settings.haveSetting(SETTINGS, "names")) names = app.settings.getSetting(SETTINGS, "names"); } catch (e) { }
        arr = names ? names.split("|") : [];
        for (i = 0; i < arr.length; i++) if (arr[i] === name) found = true;
        if (!found) arr.push(name);
        app.settings.saveSetting(SETTINGS, "names", arr.join("|"));
    }
    function allPresets() { var u = []; try { u = loadUserPresets(); } catch (e) { } return PRESETS.concat(u); }
    function findPreset(list, key) { var i; for (i = 0; i < list.length; i++) if (list[i].key === key) return list[i]; return null; }

    // ----------------------------------------------------------- text + timing
    // {accent} markup, "//" = line break. Line breaks are not counted as characters.
    TF.parseMarkup = function (s) {
        var text = "", words = [], depth = 0, i, ch, inW = false, cur = null, nch = 0, letters = 0, lines = 1;
        s = String(s).replace(/\s*\/\/\s*/g, "\r");
        for (i = 0; i < s.length; i++) {
            ch = s.charAt(i);
            if (ch === "{") { depth++; continue; }
            if (ch === "}") { if (depth > 0) depth--; continue; }
            text += ch;
            if (ch === "\r" || ch === "\n") { inW = false; lines++; continue; }
            if (ch === " " || ch === "\t") { inW = false; nch++; continue; }
            if (!inW) { cur = { acc: false, c0: nch, c1: nch, l0: letters }; words.push(cur); inW = true; }
            if (depth > 0) cur.acc = true;
            cur.c1 = nch; nch++; letters++;
        }
        return { text: text, words: words, nch: nch, letters: letters, lines: lines };
    };
    function unitCount(mk, unit) {
        return unit === 1 ? Math.max(1, mk.letters) : (unit === 2 ? Math.max(1, mk.words.length) : (unit === 3 ? mk.lines : 1));
    }
    function accentFlags(mk, mode) {
        var i, f = [];
        for (i = 0; i < mk.words.length; i++) f.push(mode === "all" ? true : (mode === "none" ? false : mk.words[i].acc));
        return f;
    }

    // all times relative to the layer in point
    TF.timing = function (S, U, P) {
        var st = !P && S.unit !== 4 && U > 1 && S.stagger > 0.001;
        var es = !P && S.unit !== 4 && U > 1 && S.exitStagger > 0.001;
        var pu = U <= 24 || !!P;   // one selector per unit = exact timing; many units fall back to a flowing Offset
        var enterD = P ? Math.max(0.02, P.enterD) : (st ? (pu ? (U - 1) * S.stagger + Math.max(0.02, S.ramp) : U * S.stagger) : Math.max(0.02, S.ramp));
        var exitD = es ? (pu ? (U - 1) * S.exitStagger + Math.max(0.02, S.exitDur) : U * S.exitStagger) : Math.max(0.02, S.exitDur);
        var life = enterD + Math.max(0, S.hold) + exitD;
        var inD = Math.min(S.layerIn, life * 0.5), outD = Math.min(S.layerOut, life * 0.4);
        return { st: st, es: es, pu: pu, P: P || null, enterD: enterD, exitD: exitD, life: life, inD: inD, outD: outD, tA: inD, tB: life - outD, settle: S.settle !== 0 };
    };
    function dirVec(dir, mag) {
        return dir === 2 ? [0, -mag] : (dir === 3 ? [0, mag] : (dir === 4 ? [-mag, 0] : (dir === 5 ? [mag, 0] : [0, 0])));
    }

    // curve data for the preview: same numbers the keyframes use
    function ease3(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
    // AE temporal-ease segment: cubic bezier in (time, value); speed = value/s, influence = fraction of the segment
    function bezAt(t0, v0, s0, i0, t1, v1, s1, i1, t) {
        var dt = t1 - t0, px = [t0, t0 + i0 * dt, t1 - i1 * dt, t1], py = [v0, v0 + s0 * i0 * dt, v1 - s1 * i1 * dt, v1], k, u, m, x, y, px0 = t0, py0 = v0;
        if (t <= t0) return v0;
        for (k = 1; k <= 48; k++) {
            u = k / 48; m = 1 - u;
            x = m * m * m * px[0] + 3 * m * m * u * px[1] + 3 * m * u * u * px[2] + u * u * u * px[3];
            y = m * m * m * py[0] + 3 * m * m * u * py[1] + 3 * m * u * u * py[2] + u * u * u * py[3];
            if (x >= t) return x > px0 ? py0 + (y - py0) * (t - px0) / (x - px0) : y;
            px0 = x; py0 = y;
        }
        return v1;
    }
    TF.curve = function (S, U, rows, P) {
        var T = TF.timing(S, U, P), out = { T: T, units: [], scale: [], y: [] }, i, N = 90, zs, zb, zc, gl, z, t0, N0, t, s, y, x, R = Math.max(1, Math.min(rows || 10, P ? P.span.length : U)), dv = dirVec(S.dir, S.drift), uI, in0, in1, ex0, ex1;
        for (i = 0; i < R; i++) {
            uI = P ? i : (R === U ? i : Math.floor(i * U / R));
            if (P) { in0 = P.span[uI].t0; in1 = P.span[uI].t1; }
            else { in0 = T.st ? uI * S.stagger : 0; in1 = T.st ? in0 + S.ramp : T.enterD; }
            ex0 = T.life - T.exitD + (T.es ? uI * S.exitStagger : 0); ex1 = Math.min(T.life, ex0 + S.exitDur);
            out.units.push({ in0: in0, in1: Math.min(in1, T.enterD), ex0: ex0, ex1: ex1 });
        }
        for (i = 0; i <= N; i++) {
            t = T.life * i / N;
            if (!T.settle) {
                if (t <= T.tB) { x = ease3(t / Math.max(0.001, T.tB)); s = S.startScale + (S.endScale - S.startScale) * x; y = (S.startScale - s) / ((S.startScale - S.endScale) || 1); }
                else { x = (t - T.tB) / Math.max(0.001, T.outD); s = S.endScale + (S.exitScale - S.endScale) * x * x; y = (S.startScale - s) / ((S.startScale - S.endScale) || 1); }
            }
            else {   // settle: the fitted throw profile, evaluated in z (= 100/scale - 1) like the keyframes
                zs = 100 / S.startScale - 1; zb = 100 / S.endScale - 1; zc = 100 / S.exitScale - 1;
                gl = zb / Math.max(0.001, T.tB - T.tA);
                if (t < T.tA) z = bezAt(0, zs, ((0 - zs) / T.tA) * 7.5, 0.10, T.tA, 0, gl, 0.08, t);
                else if (t <= T.tB) z = gl * (t - T.tA);
                else z = bezAt(T.tB, zb, gl, 0.4, T.life, zc, 11.8 * (zc - zb) / Math.max(0.001, T.outD), 0.07, t);
                s = 100 / (1 + z); y = zb !== 0 ? z / zb : 0;
            }
            out.scale.push(s); out.y.push(y * (dv[1] !== 0 ? dv[1] : dv[0]));
        }
        return out;
    };

    // ------------------------------------------------------------ builder pieces
    function ease(prop, idx, inInf, outInf) {
        var d = 1, a = [], b = [], i, v, spatial = false;
        try {
            try { v = prop.value; d = (v && v.length) ? v.length : 1; } catch (e0) { d = 1; }
            try { spatial = (prop.propertyValueType === PropertyValueType.TwoD_SPATIAL || prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL); } catch (e1) { }
            if (spatial) d = 1;
            for (i = 0; i < d; i++) { a.push(new KeyframeEase(0, inInf)); b.push(new KeyframeEase(0, outInf)); }
            prop.setTemporalEaseAtKey(idx, a, b);
        } catch (e) { }
    }
    function key(prop, t, v, inInf, outInf) {
        prop.setValueAtTime(t, v);
        if (inInf || outInf) { try { ease(prop, prop.nearestKeyIndex(t), inInf || 1, outInf || 1); } catch (e) { } }
    }
    function clearKeys(prop) { var g = 0; try { while (prop.numKeys > 0 && g++ < 500) prop.removeKey(1); } catch (e) { } }
    function trySet(warn, label, fn) { try { fn(); } catch (e) { warn.push(label + ": " + e.toString()); } }
    function shortName(m) { return m.replace("ADBE Text ", ""); }

    function newAnimator(L, name) {
        var A = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
        A.name = name;
        return A;
    }
    function animProps(A, list, warn) {
        var pg = A.property("ADBE Text Animator Properties"), i, p;
        for (i = 0; i < list.length; i++) {
            try {
                p = pg.addProperty(list[i][0]);
                try { p.setValue(list[i][1]); } catch (e1) { if (list[i][1].length === 3) p.setValue([list[i][1][0], list[i][1][1], list[i][1][2], 1]); else throw e1; }
            } catch (e) { warn.push(shortName(list[i][0]) + ": " + e.toString()); }
        }
    }
    function selOf(A, idx) {
        var sels = A.property("ADBE Text Selectors");
        if (idx === 1 && sels.numProperties >= 1) return sels.property(1);
        return sels.addProperty("ADBE Text Selector");
    }
    function advProp(sel, mn) { return sel.property("ADBE Text Range Advanced").property(mn); }
    function adv(sel, mn, v, warn) {
        try { advProp(sel, mn).setValue(v); } catch (e) { warn.push("selector " + shortName(mn) + ": " + e.toString()); }
    }
    function basedOn(unit) { return unit === 1 ? 2 : (unit === 2 ? 3 : (unit === 3 ? 4 : 1)); }

    // units flow in/out one after another: keyframes on the Range Selector Offset
    function offsetKeys(sel, t0, D, U, forward, entering) {
        var off = sel.property("ADBE Text Percent Offset"), span = 100, sg = forward ? 1 : -1;   // Offset is limited to -100..100
        if (entering) { key(off, t0, 0); key(off, t0 + D, sg * span); }
        else { key(off, t0, -sg * span); key(off, t0 + D, 0); }
    }
    // delay rank of every unit for an order (1 forward, 2 reverse, 3 random)
    TF.unitRanks = function (U, order, seed) {
        var r = [], i, j, t, g = (Math.abs(Math.floor(seed * 7919 + 13)) % 2147483646) + 1;
        for (i = 0; i < U; i++) r.push(order === 2 ? U - 1 - i : i);
        if (order === 3) {
            for (i = U - 1; i > 0; i--) { g = (g * 16807) % 2147483647; j = Math.floor((g - 1) / 2147483646 * (i + 1)); t = r[i]; r[i] = r[j]; r[j] = t; }
        }
        return r;
    };
    // Fast motion graphs: entrances start at full speed and land softly (low out / high in influence),
    // exits start soft and leave at full speed.
    var E_IN = [1, 8, 90, 1];      // first key out=8 | last key in=90
    var E_OUT = [1, 35, 18, 1];    // exits leave quickly: soft start, fast accelerating finish

    // One selector per event, each keyframed on its own Max Amount (exact start, fade time and easing).
    // ev = { a: first unit, b: last unit (inclusive), t: start in s, d: duration in s }
    function eventKeys(A, evs, bo, U, t0, entering, warn, label) {
        var i, sel, m, ev;
        for (i = 0; i < evs.length; i++) {
            ev = evs[i];
            sel = selOf(A, i === 0 ? 1 : 2);
            (function (sel, ev) {
                trySet(warn, entering ? "enter keys" : "exit keys", function () {
                    sel.property("ADBE Text Percent Start").setValue(100 * ev.a / U);
                    sel.property("ADBE Text Percent End").setValue(100 * (ev.b + 1) / U);
                });
                adv(sel, "ADBE Text Range Type2", bo, warn);
                adv(sel, "ADBE Text Selector Smoothness", 0, warn);
                try { sel.name = label(ev, i); } catch (en) { }
                trySet(warn, entering ? "enter keys" : "exit keys", function () {
                    m = advProp(sel, "ADBE Text Selector Max Amount");
                    if (entering) { if (ev.t > 0.001) { key(m, t0, 100); key(m, t0 + ev.t, 100, 1, E_IN[1]); } else key(m, t0, 100, 1, E_IN[1]); key(m, t0 + ev.t + ev.d, 0, E_IN[2], 1); }
                    else { if (ev.t > 0.001) { key(m, t0, 0); key(m, t0 + ev.t, 0, 1, E_OUT[1]); } else key(m, t0, 0, 1, E_OUT[1]); key(m, t0 + ev.t + ev.d, 100, E_OUT[2], 1); }
                });
            })(sel, ev);
        }
    }
    // everything at once: keyframes on the selector's Max Amount
    function amountKeys(sel, t0, D, entering) {
        var m = advProp(sel, "ADBE Text Selector Max Amount");
        if (entering) { key(m, t0, 100, 1, E_IN[1]); key(m, t0 + D, 0, E_IN[2], 1); }
        else { key(m, t0, 0, 1, E_OUT[1]); key(m, t0 + D, 100, E_OUT[2], 1); }
    }
    function unitEvents(U, ranks, step, dur) {
        var u, r = [];
        for (u = 0; u < U; u++) r.push({ a: u, b: u, t: ranks[u] * step, d: dur });
        return r;
    }

    // Per-word timing plan. A look can carry a text like  "L0s0.95 T0.4/0.055 T W1.05 W"  - one entry per word:
    //   L = throw-in (big + blurred, like the first word of "$500 cheaper")   T = typed letter by letter
    //   W = the whole word at once      number after the letter = start in s (omitted = right after the previous word)
    //   /x = letter interval (T) or fade time (W)      sx = the word turns from accent to dark at x s
    TF.plan = function (S, mk) {
        var raw = S.plan ? String(S.plan).replace(/^\s+|\s+$/g, "").split(/\s+/) : [], W = mk.words.length, i, k, m, mode, t, cursor = 0, per, d, n, l0, evs = [], lead = [], sw = [], span = [], end = 0, auto = (S.lead && S.unit === 1 && W >= 2);
        if (raw.length === 1 && raw[0] === "") raw = [];
        if ((!raw.length && !auto) || W < 1 || mk.letters > 40) return null;
        function add(list, ev) { list.push(ev); if (ev.t + ev.d > end) end = ev.t + ev.d; if (ev.t < span[i].t0) span[i].t0 = ev.t; if (ev.t + ev.d > span[i].t1) span[i].t1 = ev.t + ev.d; }
        for (i = 0; i < W; i++) {
            m = raw[i] ? raw[i].match(/^([LTWltw])(-?[\d.]*)(?:\/([\d.]+))?(?:[sS]([\d.]+))?$/) : null;
            mode = m ? m[1].toUpperCase() : ((auto && i === 0) ? "L" : "T");
            t = (m && m[2] !== "" && !isNaN(parseFloat(m[2]))) ? parseFloat(m[2]) : cursor;
            n = mk.words[i].c1 - mk.words[i].c0 + 1; l0 = mk.words[i].l0;
            sw.push(m && m[4] !== undefined ? parseFloat(m[4]) : -1);
            span.push({ t0: 1e9, t1: 0, mode: mode });
            if (mode === "L") { d = Math.max(0.02, S.leadRamp); add(lead, { a: l0, b: l0 + n - 1, t: t, d: d }); cursor = t + d + 0.05; }
            else if (mode === "W") { d = (m && m[3]) ? parseFloat(m[3]) : S.ramp; d = Math.max(0.02, d); add(evs, { a: l0, b: l0 + n - 1, t: t, d: d }); cursor = t + d; }
            else {
                per = (m && m[3]) ? parseFloat(m[3]) : S.stagger; per = Math.max(0.005, per);
                for (k = 0; k < n; k++) add(evs, { a: l0 + k, b: l0 + k, t: t + k * per, d: Math.max(0.02, S.ramp) });
                cursor = t + n * per;
            }
        }
        return { lead: lead, evs: evs, sw: sw, span: span, enterD: end, letters: mk.letters };
    };

    // never leave an animator behind whose keyframes failed: it would hide the text for good
    function dropIfBroken(A, warn, enter) {
        var i, bad = false, tag = enter ? "enter keys" : "exit keys";
        for (i = 0; i < warn.length; i++) if (String(warn[i]).indexOf(tag) === 0) bad = true;
        if (bad) { try { var nm = A.name; A.remove(); warn.push(nm + " removed so the text stays visible"); } catch (e) { } }
    }

    // colour switch for one word (accent -> dark). at < 0 = the word is simply dark from the start
    function addDarkWord(A, first, w, W, at, dur, warn, label) {
        var sel = selOf(A, first ? 1 : 2), m;
        trySet(warn, "dark range", function () {
            sel.property("ADBE Text Percent Start").setValue(100 * w / W);
            sel.property("ADBE Text Percent End").setValue(100 * (w + 1) / W);
        });
        adv(sel, "ADBE Text Range Type2", 3, warn);
        adv(sel, "ADBE Text Selector Smoothness", 0, warn);
        try { sel.name = label; } catch (en) { }
        if (at >= 0) {
            trySet(warn, "dark keys", function () {
                m = advProp(sel, "ADBE Text Selector Max Amount");
                key(m, at - 0.001 > 0 ? at - 0.001 : 0, 0); key(m, at, 0, 1, E_IN[1]); key(m, at + dur, 100, E_IN[2], 1);
            });
        }
    }

    function addAnimators(L, S, mk, t0, T, U, accMode, colors, kH) {
        var warn = [], A, sel, i, j, W = Math.max(1, mk.words.length), flags = accentFlags(mk, accMode), bo = basedOn(S.unit), P = T.P;
        var fwd = S.order !== 2, rnd = S.order === 3, first = true, w, tx, run, runs = [], at, sw;
        function wordName(w2) { return "word " + (w2 + 1); }
        // 1. colour: accent gradient on every run of accent words (selector Shape = Ramp Up)
        for (i = 0; i < mk.words.length; i++) {
            if (!flags[i]) continue;
            if (runs.length && runs[runs.length - 1].w1 === i - 1) { runs[runs.length - 1].w1 = i; runs[runs.length - 1].c1 = mk.words[i].c1; }
            else runs.push({ w0: i, w1: i, c0: mk.words[i].c0, c1: mk.words[i].c1 });
        }
        if (S.gradient && runs.length) {
            A = newAnimator(L, "TF Colour - accent gradient (" + shortCol(colors.a) + " to " + shortCol(colors.b) + ")");
            animProps(A, [["ADBE Text Fill Color", colors.b.slice(0, 3)]], warn);
            for (j = 0; j < runs.length; j++) {
                run = runs[j]; sel = selOf(A, j === 0 ? 1 : 2);
                (function (sel, run) {
                    trySet(warn, "gradient range", function () {
                        sel.property("ADBE Text Percent Start").setValue(100 * run.c0 / Math.max(1, mk.nch));
                        sel.property("ADBE Text Percent End").setValue(100 * (run.c1 + 1) / Math.max(1, mk.nch));
                    });
                    adv(sel, "ADBE Text Range Type2", 1, warn);
                    adv(sel, "ADBE Text Range Shape", 2, warn);
                    try { sel.name = "accent words " + (run.w0 + 1) + (run.w1 > run.w0 ? "-" + (run.w1 + 1) : ""); } catch (en) { }
                })(sel, run);
            }
        }
        // 2. colour: non-accent words are dark; with a switch time they start accent and turn dark
        sw = false;
        for (i = 0; i < mk.words.length; i++) if (!flags[i] || (P && P.sw[i] >= 0)) sw = true;
        if (sw) {
            A = newAnimator(L, "TF Colour - turns dark (" + shortCol(colors.dark) + ")");
            animProps(A, [["ADBE Text Fill Color", colors.dark.slice(0, 3)]], warn);
            for (w = 0; w < mk.words.length; w++) {
                if (flags[w] && !(P && P.sw[w] >= 0)) continue;
                at = -1;
                if (P && P.sw[w] >= 0) at = t0 + P.sw[w];
                else if (S.swNow) at = t0 + wordStart(S, mk, T, w) + S.swDelay;
                addDarkWord(A, first, w, W, at, S.swDur, warn, "dark: " + wordName(w));
                first = false;
            }
        }
        // 3. throw-in of the lead word(s): big + blurred, then it resolves
        if (P && P.lead.length) {
            A = newAnimator(L, "TF Enter - lead word throw-in (scale " + Math.round(S.leadScale) + "%, blur " + Math.round(S.leadBlur) + ")");
            animProps(A, [["ADBE Text Opacity", 0], ["ADBE Text Scale 3D", [S.leadScale, S.leadScale, S.leadScale]],
                ["ADBE Text Blur", [S.leadBlur * kH, S.leadBlur * kH]]], warn);
            eventKeys(A, P.lead, 2, mk.letters, t0, true, warn, function (ev, k) { return "lead " + (k + 1); });
            dropIfBroken(A, warn, true);
        }
        // 4. entrance: blur / slide / scale ease in over the ramp; opacity can snap in much faster (fadeIn)
        function enterAnimator(name, props, dur) {
            var A2 = newAnimator(L, name), sl, evs;
            animProps(A2, props, warn);
            sl = selOf(A2, 1);
            if (P) {
                evs = P.evs;
                if (dur !== S.ramp) { evs = []; for (j = 0; j < P.evs.length; j++) evs.push({ a: P.evs[j].a, b: P.evs[j].b, t: P.evs[j].t, d: Math.min(dur, P.evs[j].d) }); }
                eventKeys(A2, evs, 2, mk.letters, t0, true, warn, function (ev, k) { return "letters " + (ev.a + 1) + (ev.b > ev.a ? "-" + (ev.b + 1) : ""); });
            } else if (T.st && T.pu) {
                eventKeys(A2, unitEvents(U, TF.unitRanks(U, S.order, 1), S.stagger, dur), bo, U, t0, true, warn, function (ev, k) { return unitName(S.unit) + " " + (ev.a + 1); });
            } else if (T.st) {
                adv(sl, "ADBE Text Range Type2", bo, warn);
                adv(sl, "ADBE Text Selector Smoothness", clamp(100 * dur / S.stagger / 4, 20, 60), warn);
                if (rnd) { adv(sl, "ADBE Text Randomize Order", 1, warn); adv(sl, "ADBE Text Random Seed", 1, warn); }
                trySet(warn, "enter keys", function () { offsetKeys(sl, t0, T.enterD, U, fwd, true); });
            } else {
                adv(sl, "ADBE Text Range Type2", bo, warn);
                try { sl.name = "whole phrase"; } catch (en) { }
                trySet(warn, "enter keys", function () { amountKeys(sl, t0, dur, true); });
            }
            dropIfBroken(A2, warn, true);
        }
        var rampD = Math.max(0.02, S.ramp), fastOp = S.fadeIn > 0 && S.fadeIn < rampD - 0.01;
        var moveProps = [["ADBE Text Position 3D", [S.inX * kH, S.inRise * kH, 0]], ["ADBE Text Scale 3D", [S.inScale, S.inScale, S.inScale]],
            ["ADBE Text Blur", [S.inBlurX * kH, S.inBlurY * kH]]];
        var moveName = "TF Enter - blur " + Math.round(S.inBlurX) + "/" + Math.round(S.inBlurY) + (S.inRise || S.inX ? ", slide" : "") + (S.inScale !== 100 ? ", scale" : "") + " (" + (P ? "per-word plan" : unitName(S.unit)) + ")";
        if (fastOp) {
            enterAnimator("TF Enter - opacity snap (" + S.fadeIn.toFixed(2) + " s)", [["ADBE Text Opacity", 0]], Math.max(0.02, S.fadeIn));
            enterAnimator(moveName, moveProps, rampD);
        } else {
            enterAnimator("TF Enter - fade + " + moveName.replace("TF Enter - ", ""), [["ADBE Text Opacity", 0]].concat(moveProps), rampD);
        }
        // 5. exit: blur + fade (+ slide) out
        A = newAnimator(L, "TF Exit - blur " + Math.round(S.outBlurX) + "/" + Math.round(S.outBlurY) + " + fade (" + S.exitDur.toFixed(2) + " s)");
        animProps(A, [["ADBE Text Opacity", 0], ["ADBE Text Position 3D", [S.outX * kH, -S.outRise * kH, 0]],
            ["ADBE Text Scale 3D", [S.outScale, S.outScale, S.outScale]], ["ADBE Text Blur", [S.outBlurX * kH, S.outBlurY * kH]]], warn);
        sel = selOf(A, 1);
        tx = t0 + T.life - T.exitD;
        if (T.es && T.pu && !P) {
            eventKeys(A, unitEvents(U, TF.unitRanks(U, S.order, 2), S.exitStagger, Math.max(0.02, S.exitDur)), bo, U, tx, false, warn, function (ev, k) { return unitName(S.unit) + " " + (ev.a + 1); });
        } else if (T.es && !P) {
            adv(sel, "ADBE Text Range Type2", bo, warn);
            adv(sel, "ADBE Text Selector Smoothness", 50, warn);
            if (rnd) { adv(sel, "ADBE Text Randomize Order", 1, warn); adv(sel, "ADBE Text Random Seed", 2, warn); }
            trySet(warn, "exit keys", function () { offsetKeys(sel, tx, T.exitD, U, fwd, false); });
        } else {
            adv(sel, "ADBE Text Range Type2", 1, warn);
            try { sel.name = "whole phrase"; } catch (en) { }
            trySet(warn, "exit keys", function () { amountKeys(sel, tx, T.exitD, false); });
        }
        dropIfBroken(A, warn, false);
        return warn;
    }
    function unitName(u) { return u === 1 ? "letter" : (u === 2 ? "word" : (u === 3 ? "line" : "phrase")); }
    function hex2(v) { var h = Math.round(clamp(v, 0, 1) * 255).toString(16); return h.length < 2 ? "0" + h : h; }
    function shortCol(c) { return "#" + hex2(c[0]) + hex2(c[1]) + hex2(c[2]); }
    // when word w starts to appear (for the accent -> dark switch of looks without a word plan)
    function wordStart(S, mk, T, w) {
        var ws = S.unit === 1 ? mk.words[w].l0 : (S.unit === 2 ? w : 0);
        return T.st ? ws * S.stagger : 0;
    }

    // Sanity check straight from AE: at mid-hold no animator may still hide the text.
    function verifyLayer(L, T, t0) {
        var w = [], th = t0 + T.enterD + (T.life - T.enterD - T.exitD) / 2, an, i, A, sels, k, sel, m, o, st, vis;
        try {
            an = L.property("ADBE Text Properties").property("ADBE Text Animators");
            for (i = 1; i <= an.numProperties; i++) {
                A = an.property(i);
                if (A.name.indexOf("TF Enter") !== 0 && A.name.indexOf("TF Exit") !== 0) continue;
                sels = A.property("ADBE Text Selectors");
                st = (A.name.indexOf("TF Enter") === 0) ? T.st : T.es;
                for (k = 1; k <= sels.numProperties; k++) {
                    sel = sels.property(k);
                    m = advProp(sel, "ADBE Text Selector Max Amount").valueAtTime(th, false);
                    o = sel.property("ADBE Text Percent Offset").valueAtTime(th, false);
                    vis = (st && !T.pu) ? Math.abs(o) >= 99.9 : m <= 0.01;
                    if (!vis) { w.push(A.name + " still hides the text at mid-hold (offset " + Math.round(o) + ", amount " + Math.round(m) + ")"); break; }
                }
            }
        } catch (e) { }
        return w;
    }

    function cleanLayer(L) {
        var an = L.property("ADBE Text Properties").property("ADBE Text Animators"), i, tr = L.property("ADBE Transform Group"), names = ["ADBE Scale", "ADBE Position", "ADBE Rotate X"], p;
        for (i = an.numProperties; i >= 1; i--) { if (an.property(i).name.indexOf("TF ") === 0) an.property(i).remove(); }
        for (i = 0; i < names.length; i++) { try { p = tr.property(names[i]); if (p) clearKeys(p); } catch (e) { } }
    }

    function ensureCamera(comp) {
        var i, L, cam, zoom = comp.width * 50 / 36;
        for (i = 1; i <= comp.numLayers; i++) { L = comp.layer(i); if (L instanceof CameraLayer) return { cam: L, zoom: zoom }; }
        cam = comp.layers.addCamera("TF Camera", [comp.width / 2, comp.height / 2]);
        try { cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(zoom); } catch (e) { }
        try { cam.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2, -zoom]); } catch (e2) { }
        return { cam: cam, zoom: zoom };
    }

    // layer-level throw: scale / position / tilt keyframes. With depth the text really travels away
    // along Z; the rise on Y is tied to that travel so it looks like one thrown motion.
    function motion(comp, L, S, t0, T, kH, depth) {
        var tr = L.property("ADBE Transform Group"), pos = tr.property("ADBE Position"), sc = tr.property("ADBE Scale");
        var tA = t0 + T.tA, tB = t0 + T.tB, tC = t0 + T.life, z0 = 0, zm = 0, base = pos.value, cx = base[0], cy = base[1], xr, i, ks, dv, f;
        var moves = (S.startScale !== 100 || S.endScale !== 100 || S.exitScale !== 100);
        var tilt = S.tilt > 0, drifts, settle = T.settle;
        dv = dirVec(S.dir, S.drift * kH); drifts = (dv[0] !== 0 || dv[1] !== 0);
        if (depth || tilt) { L.threeDLayer = true; zm = ensureCamera(comp).zoom; z0 = base.length > 2 ? base[2] : 0; }
        var is3 = L.threeDLayer;
        function zOf(s) { return zm * (100 / s - 1); }
        function sv(s) { return is3 ? [s, s, s] : [s, s]; }
        function frac(s, legacy) {
            var a, b;
            if (!moves) return legacy;
            a = depth ? zOf(S.startScale) : S.startScale; b = depth ? zOf(S.endScale) : S.endScale;
            return ((depth ? zOf(s) : s) - a) / ((b - a) || 1);
        }
        function pv(fr, s) {
            var p = [cx + dv[0] * fr, cy + dv[1] * fr];
            if (is3) p.push(depth ? z0 + zOf(s) : z0);
            return p;
        }
        // key table: time, scale, legacy drift fraction
        ks = settle ? [[t0, S.startScale, 0], [tA, 100, 0], [tB, S.endScale, 1], [tC, S.exitScale, 1.12]]
                    : [[t0, S.startScale, 0], [tB, S.endScale, 1], [tC, S.exitScale, 1.12]];
        function apply(prop, vals) {
            var n = ks.length, i, idx, spd = [], sp, spatial = false;
            for (i = 0; i < n; i++) prop.setValueAtTime(ks[i][0], vals[i]);
            try { spatial = (prop.propertyValueType === PropertyValueType.TwoD_SPATIAL || prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL); } catch (e) { }
            function seg(i) {   // speed of segment i -> i+1, per dimension (a magnitude for spatial properties)
                var a = vals[i], b = vals[i + 1], dt = Math.max(0.001, ks[i + 1][0] - ks[i][0]), r = [], d, m = 0;
                if (a.length === undefined) { a = [a]; b = [b]; }
                for (d = 0; d < a.length; d++) { r.push((b[d] - a[d]) / dt); m += Math.pow(r[d], 2); }
                return spatial ? [Math.sqrt(m)] : r;
            }
            function sc2(v, k) { var r = [], d; for (d = 0; d < v.length; d++) r.push(v[d] * k); return r; }
            function es(i, inS, inI, outS, outI, linIn, linOut) {
                var a = [], b = [], d, dims = inS.length;
                idx = prop.nearestKeyIndex(ks[i][0]);
                try {
                    for (d = 0; d < dims; d++) { a.push(new KeyframeEase(inS[d], inI)); b.push(new KeyframeEase(outS[d], outI)); }
                    prop.setTemporalEaseAtKey(idx, a, b);
                } catch (e1) { }
                if (linIn || linOut) {
                    try { prop.setInterpolationTypeAtKey(idx, linIn ? KeyframeInterpolationType.LINEAR : KeyframeInterpolationType.BEZIER, linOut ? KeyframeInterpolationType.LINEAR : KeyframeInterpolationType.BEZIER); } catch (e2) { }
                }
            }
            for (i = 0; i < n - 1; i++) spd.push(seg(i));
            if (settle) {
                // Fitted to the reference throw (frame-by-frame, z = zoom * (100/scale - 1)):
                // 0 -> A  snaps in (speed 7.5x average, 10% influence) and decays into the glide
                // A -> B  steady glide, LINEAR
                // B -> C  slow start, then a hard snap away (arrives at ~12x average speed)
                es(0, sc2(spd[0], 0), 1, sc2(spd[0], 7.5), 10, false, false);
                es(1, spd[1], 8, spd[1], 8, false, true);
                es(2, spd[1], 8, spd[1], 40, true, false);
                es(3, sc2(spd[2], 11.8), 7, sc2(spd[2], 0), 1, false, false);
            } else {
                es(0, sc2(spd[0], 0), 1, sc2(spd[0], 1.8), 25, false, false);
                es(1, spd[0], 85, spd[1], 40, false, false);
                es(2, sc2(spd[1], 2.6), 22, sc2(spd[1], 0), 1, false, false);
            }
        }
        function valsFor(fn) { var r = [], i; for (i = 0; i < ks.length; i++) r.push(fn(i)); return r; }
        if (moves && !depth) apply(sc, valsFor(function (i) { return sv(ks[i][1]); }));
        if (drifts || (moves && depth)) apply(pos, valsFor(function (i) { return pv(drifts ? frac(ks[i][1], ks[i][2]) : 0, ks[i][1]); }));
        if (tilt) {
            xr = tr.property("ADBE Rotate X");
            apply(xr, valsFor(function (i) { return (i === 0 || (settle && i === 1)) ? 0 : S.tilt * (i === ks.length - 1 ? 1.12 : 1); }));
        }
    }

    function makeTextLayer(comp, text, o, size) {
        var L = comp.layers.addText(text), tp = L.property("ADBE Text Properties").property("ADBE Text Document"), td = tp.value, r;
        td.resetCharStyle();
        td.applyFill = true; td.fillColor = [o.colors.a[0], o.colors.a[1], o.colors.a[2]];
        td.applyStroke = false;
        try { td.font = o.font; } catch (e) { }
        td.fontSize = size;
        td.justification = ParagraphJustification.CENTER_JUSTIFY;
        try { td.tracking = o.tracking; } catch (e2) { }
        td.text = text;
        tp.setValue(td);
        r = L.sourceRectAtTime(0, false);
        L.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([r.left + r.width / 2, r.top + r.height / 2]);
        L.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        return L;
    }

    TF.buildPhrase = function (comp, raw, S, o, start) {
        var mk = TF.parseMarkup(raw), kH = comp.height / 1080, accMode = o.accentMode || S.accent;
        var U = unitCount(mk, S.unit), P = TF.plan(S, mk), T = TF.timing(S, U, P), L, warn;
        L = makeTextLayer(comp, mk.text, o, (o.size || 90) * S.size);
        L.startTime = 0;
        L.inPoint = start; L.outPoint = start + T.life;
        warn = addAnimators(L, S, mk, start, T, U, accMode, o.colors, kH);
        trySet(warn, "motion", function () { motion(comp, L, S, start, T, kH, !!S.depth); });
        warn = warn.concat(verifyLayer(L, T, start));
        L.name = raw.replace(/[{}]/g, "").replace(/\s*\/\/\s*/g, " ").substr(0, 40);
        return { layer: L, T: T, warnings: warn };
    };

    // Dark text on a black comp is invisible. Add a light background layer when asked, or whenever the
    // composition background itself is dark (comp.bgColor) so the text can never vanish.
    TF.ensureBg = function (comp, o) {
        var i, L, bc, lum = 1, bg;
        for (i = 1; i <= comp.numLayers; i++) { L = comp.layer(i); if (L.name === "TF Background") return L; }
        try { bc = comp.bgColor; lum = 0.3 * bc[0] + 0.59 * bc[1] + 0.11 * bc[2]; } catch (e) { }
        if (!o.background && lum > 0.3) return null;
        bg = comp.layers.addSolid([o.colors.bg[0], o.colors.bg[1], o.colors.bg[2]], "TF Background", comp.width, comp.height, comp.pixelAspect);
        bg.moveToEnd();
        o.bgAdded = true;
        return bg;
    };

    TF.buildSequence = function (comp, lines, S0, o) {
        var i, line, m, S, p2, cursor, res, layers = [], warns = [], list = allPresets(), clean = [], endT, bg;
        for (i = 0; i < lines.length; i++) if (String(lines[i]).replace(/\s/g, "") !== "") clean.push(lines[i]);
        cursor = (o.start !== undefined && o.start !== null) ? o.start : comp.time;
        bg = TF.ensureBg(comp, o);
        for (i = 0; i < clean.length; i++) {
            line = clean[i]; S = S0;
            m = line.match(/^\s*@(\S+)\s+([\s\S]*)$/);
            if (m) { p2 = findPreset(list, m[1]); if (p2) { S = TF.fromBase(p2, { speed: o.tweak.speed, throwK: o.tweak.throwK, blurK: o.tweak.blurK }); line = m[2]; } }
            res = TF.buildPhrase(comp, line, S, o, cursor);
            layers.push(res.layer); warns = warns.concat(res.warnings);
            cursor += res.T.life - num(o.overlap, 0);
        }
        endT = cursor + num(o.overlap, 0);
        if (o.extend && comp.duration < endT + 0.5) comp.duration = endT + 0.5;
        if (bg) { try { bg.outPoint = comp.duration; } catch (e) { } }
        return { layers: layers, warnings: warns, end: endT };
    };

    // re-style existing text layers
    TF.convertLayer = function (comp, L, S, o) {
        var txt = String(L.property("ADBE Text Properties").property("ADBE Text Document").value.text), mk = TF.parseMarkup(txt), U = unitCount(mk, S.unit), P = TF.plan(S, mk), T = TF.timing(S, U, P), kH = comp.height / 1080, warn, t0 = L.inPoint;
        cleanLayer(L);
        if (L.outPoint - L.inPoint < T.life) L.outPoint = L.inPoint + T.life;
        else { T = TF.timing(copy2(S, { hold: L.outPoint - L.inPoint - T.enterD - T.exitD }), U, P); }
        warn = addAnimators(L, S, mk, t0, T, U, o.accentMode || S.accent, o.colors, kH);
        trySet(warn, "motion", function () { motion(comp, L, S, t0, T, kH, !!S.depth); });
        return warn.concat(verifyLayer(L, T, t0));
    };

    // preset + panel tweaks -> final look
    // speed slider also stretches the per-word plan: every number in it is a time in seconds
    function scalePlan(str, sp) {
        if (!str || sp === 1) return str || "";
        return String(str).replace(/[\d.]+/g, function (n) { var v = parseFloat(n) / sp; return String(Math.round(v * 1000) / 1000); });
    }
    TF.fromBase = function (base, tw) {
        var S = copy(base), t = tw || {}, sp = t.speed || 1, f = (t.throwK === undefined) ? 1 : t.throwK, bk = (t.blurK === undefined) ? 1 : t.blurK;
        S.stagger = base.stagger / sp; S.ramp = base.ramp / sp; S.exitDur = base.exitDur / sp; S.exitStagger = base.exitStagger / sp;
        S.leadRamp = base.leadRamp / sp; S.plan = scalePlan(base.plan, sp);
        S.swDelay = base.swDelay / sp; S.swDur = base.swDur / sp; S.layerIn = base.layerIn / sp; S.layerOut = base.layerOut / sp;
        S.startScale = 100 + (base.startScale - 100) * f;
        S.endScale = Math.max(8, 100 + (base.endScale - 100) * f);
        S.exitScale = Math.max(5, 100 + (base.exitScale - 100) * f);
        S.inBlurX = base.inBlurX * bk; S.inBlurY = base.inBlurY * bk; S.outBlurX = base.outBlurX * bk; S.outBlurY = base.outBlurY * bk;
        if (t.hold !== undefined && t.hold !== null) S.hold = t.hold;
        if (t.plan !== undefined && t.plan !== null) S.plan = scalePlan(t.plan, sp);
        if (t.unit) S.unit = t.unit;
        if (t.dir) S.dir = t.dir;
        if (t.tilt !== undefined && t.tilt !== null) S.tilt = t.tilt;
        if (t.accent) S.accent = t.accent;
        if (t.depth !== undefined && t.depth !== null) S.depth = t.depth ? 1 : 0;
        return S;
    };

    // ------------------------------------------------------------- self test
    function defaultOpts() {
        return { font: "ArialMT", size: 90, tracking: -20, colors: { a: hexRGB("1F5FD6"), b: hexRGB("38B9D4"), dark: hexRGB("26231F"), bg: hexRGB("EDE7DA") },
            background: false, depth: false, extend: true, overlap: 0.05, accentMode: null, tweak: {}, start: null };
    }
    TF.selfTest = function () {
        var comp = app.project.items.addComp("TF_selftest_tmp", 1920, 1080, 1, 30, 40), rep = [], p, o, res, t0, ok = 0, i, an, nk, tot = 0, good;
        var phrases = ["Ever bought {something}", "then found it", "$500 cheaper a week {later?}", "Just smart shopping // {made simple.}"];
        try {
            for (p = 0; p < PRESETS.length; p++) {
                while (comp.numLayers > 0) comp.layer(1).remove();
                o = defaultOpts(); o.start = 0; o.tweak = { depth: (p % 2 === 1) };
                t0 = now();
                try { res = TF.buildSequence(comp, phrases, TF.fromBase(PRESETS[p], o.tweak), o); }
                catch (e) { tot++; rep.push("FAIL " + PRESETS[p].name + ": " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); continue; }
                nk = 0;
                for (i = 0; i < res.layers.length; i++) {
                    an = res.layers[i].property("ADBE Text Properties").property("ADBE Text Animators");
                    nk += an.numProperties;
                }
                tot++;
                good = res.warnings.length === 0 && nk >= res.layers.length * 2;
                if (good) ok++;
                rep.push((good ? "PASS " : "FAIL ") + PRESETS[p].name + "  " + (now() - t0) + " ms, " + res.layers.length + " layers" + (res.warnings.length ? "\n   refused: " + res.warnings.slice(0, 3).join(" | ") : ""));
            }
        } finally { comp.remove(); }
        rep.push(""); rep.push(ok + " / " + tot + " looks built cleanly. Temporary comp removed.");
        return rep.join("\n");
    };

    // ---------------------------------------------------------------- panel
    function buildUI(host) {
        var win = (host instanceof Panel) ? host : new Window("palette", TITLE, undefined, { resizeable: true });
        win.orientation = "column"; win.alignChildren = ["fill", "top"]; win.margins = 8; win.spacing = 6;
        var ui = {}, presets = allPresets(), names = [], i, colors = defaultOpts().colors, base = presets[0];

        function row(parent) { var g = parent.add("group"); g.orientation = "row"; g.alignChildren = ["left", "center"]; g.spacing = 5; return g; }
        function refresh() { try { ui.cv.notify("onDraw"); ui.cv.hide(); ui.cv.show(); } catch (e) { } }

        ui.text = win.add("edittext", undefined, "@rise Ever bought {something}\n@throw then found it\n@tlead {$500} cheaper a week {later?}\n@soft we've all {been there.}", { multiline: true, scrollable: true });
        ui.text.preferredSize = [300, 64];

        for (i = 0; i < presets.length; i++) names.push(presets[i].name);
        ui.preset = win.add("dropdownlist", undefined, names); ui.preset.selection = 0;

        ui.cv = win.add("customButton", [0, 0, 300, 150]); ui.cv.preferredSize = [300, 150];

        var cr = row(win);
        function swatch(k, label) {
            var g = cr.add("group"), b = g.add("customButton", [0, 0, 26, 18]);
            g.orientation = "row"; g.spacing = 3; b.preferredSize = [26, 18];
            g.add("statictext", undefined, label);
            b.onDraw = function () {
                try { var gr = this.graphics; gr.newPath(); gr.rectPath(0, 0, 26, 18); gr.fillPath(gr.newBrush(gr.BrushType.SOLID_COLOR, colors[k])); } catch (e) { }
            };
            b.onClick = function () {
                var v = $.colorPicker(rgbInt(colors[k]));
                if (v >= 0) { colors[k] = intRGB(v); try { b.notify("onDraw"); b.hide(); b.show(); } catch (e) { } refresh(); }
            };
            return b;
        }
        ui.sA = swatch("a", "Accent"); ui.sB = swatch("b", "To"); ui.sD = swatch("dark", "Dark");

        function slider(label, mn, mx, val, fmt, parent) {
            var g = row(parent || win), l = g.add("statictext", undefined, label), s, t;
            l.preferredSize.width = 52;
            s = g.add("slider", undefined, val, mn, mx); s.preferredSize.width = 190;
            t = g.add("statictext", undefined, fmt(val)); t.preferredSize.width = 46;
            s.onChanging = s.onChange = function () { t.text = fmt(this.value); refresh(); };
            return { s: s, set: function (v) { s.value = v; t.text = fmt(v); } };
        }
        ui.speed = slider("Speed", 40, 300, 100, function (v) { return Math.round(v) + "%"; });
        ui.throwK = slider("Throw", 0, 200, 100, function (v) { return Math.round(v) + "%"; });
        ui.blurK = slider("Blur", 0, 200, 100, function (v) { return Math.round(v) + "%"; });
        ui.hold = slider("Hold", 0, 40, 8, function (v) { return (Math.round(v) / 10) + " s"; });

        ui.go = win.add("button", undefined, "ANIMATE");
        ui.more = win.add("button", undefined, "More options  +");
        ui.pan = win.add("group"); ui.pan.orientation = "column"; ui.pan.alignChildren = ["fill", "top"]; ui.pan.spacing = 5; ui.pan.visible = false;
        var P = ui.pan;

        var dr = row(P);
        ui.unit = dr.add("dropdownlist", undefined, ["Letters", "Words", "Lines", "Whole phrase"]);
        ui.dir = dr.add("dropdownlist", undefined, ["Straight away", "Up & away", "Down & away", "Left", "Right"]);
        ui.acc = dr.add("dropdownlist", undefined, ["Marked {}", "All accent", "No accent"]);
        ui.unit.preferredSize.width = 84; ui.dir.preferredSize.width = 98; ui.acc.preferredSize.width = 84;
        ui.unit.onChange = ui.dir.onChange = ui.acc.onChange = function () { refresh(); };
        ui.tilt = slider("Tilt", 0, 75, 0, function (v) { return Math.round(v) + "\u00B0"; }, P);
        var kr = row(P);
        ui.depth = kr.add("checkbox", undefined, "3D depth (real Z throw)"); ui.bgc = kr.add("checkbox", undefined, "Light background"); ui.bgc.value = true;
        var cr2 = row(P); cr2.add("statictext", undefined, "Background");
        (function () {
            var b = cr2.add("customButton", [0, 0, 26, 18]); b.preferredSize = [26, 18];
            b.onDraw = function () { try { var gr = this.graphics; gr.newPath(); gr.rectPath(0, 0, 26, 18); gr.fillPath(gr.newBrush(gr.BrushType.SOLID_COLOR, colors.bg)); } catch (e) { } };
            b.onClick = function () { var v = $.colorPicker(rgbInt(colors.bg)); if (v >= 0) { colors.bg = intRGB(v); try { b.notify("onDraw"); b.hide(); b.show(); } catch (e) { } } };
        })();
        var pr = row(P); pr.add("statictext", undefined, "Word timing");
        ui.plan = pr.add("edittext", undefined, ""); ui.plan.preferredSize = [200, 22];
        ui.plan.helpTip = "One entry per word. L = throw-in, T = typed letters, W = whole word; a number = start time in s; /x = letter interval or fade time; sx = turns dark at x s. Example: L0s0.95 T0.4/0.055 W1.1/0.15";
        ui.plan.onChange = function () { refresh(); };
        var br = row(P);
        ui.save = br.add("button", undefined, "Save look"); ui.test = br.add("button", undefined, "Self-test");
        ui.more.onClick = function () {
            ui.pan.visible = !ui.pan.visible;
            try { ui.pan.maximumSize.height = ui.pan.visible ? 10000 : 0; } catch (e0) { }
            ui.more.text = ui.pan.visible ? "Fewer options  \u2212" : "More options  +";
            try { win.layout.layout(true); } catch (e1) { }
        };
        try { ui.pan.maximumSize.height = 0; } catch (e2) { }
        ui.msg = win.add("statictext", undefined, "Select text layers to restyle them, or just press Animate.", { multiline: true });
        ui.msg.preferredSize = [300, 32];

        function accentMode() { return ["marked", "all", "none"][ui.acc.selection ? ui.acc.selection.index : 0]; }
        function tweaks() {
            return { speed: ui.speed.s.value / 100, throwK: ui.throwK.s.value / 100, blurK: ui.blurK.s.value / 100, tilt: Math.round(ui.tilt.s.value),
                hold: Math.round(ui.hold.s.value) / 10, unit: (ui.unit.selection ? ui.unit.selection.index : 1) + 1, dir: (ui.dir.selection ? ui.dir.selection.index : 0) + 1,
                accent: accentMode(), depth: ui.depth.value, plan: ui.plan.text };
        }
        function opts() {
            var o = defaultOpts();
            o.colors = { a: colors.a, b: colors.b, dark: colors.dark, bg: colors.bg };
            o.background = ui.bgc.value; o.tweak = tweaks(); o.accentMode = accentMode();
            return o;
        }
        function look() { return TF.fromBase(base, tweaks()); }
        function sample() {
            var lines = ui.text.text.split(/\r\n|\r|\n/), i;
            for (i = 0; i < lines.length; i++) if (lines[i].replace(/\s/g, "")) return TF.parseMarkup(lines[i].replace(/^\s*@\S+\s+/, ""));
            return TF.parseMarkup("Sample text");
        }

        function drawPreview() {
            var g = ui.cv.graphics, w = ui.cv.size.width, h = ui.cv.size.height, S = look(), mk = sample(), U = unitCount(mk, S.unit), c = TF.curve(S, U, 9, TF.plan(S, mk)), T = c.T;
            var x0 = 10, x1 = w - 10, topH = 70, rows = c.units.length, rh = Math.max(3, Math.min(10, (topH - 8) / rows - 1)), i, y, u, k;
            var base0 = topH + 8, ch = h - base0 - 16, smax = 100, smin = 100, ym = 0, dk = colors.dark;
            function X(t) { return x0 + (x1 - x0) * t / T.life; }
            function pen(col, wd) { return g.newPen(g.PenType.SOLID_COLOR, col, wd); }
            function fill(col) { return g.newBrush(g.BrushType.SOLID_COLOR, col); }
            function rect(a, b, yy, hh, col) { if (b - a < 1) b = a + 1; g.newPath(); g.rectPath(a, yy, b - a, hh); g.fillPath(fill(col)); }
            function Y(s) { return base0 + ch * (1 - (s - smin) / Math.max(1, smax - smin)); }
            g.newPath(); g.rectPath(0, 0, w, h); g.fillPath(fill([0.09, 0.09, 0.1, 1]));
            for (i = 0; i < rows; i++) {
                u = c.units[i]; y = 6 + i * (rh + 1);
                rect(X(0), X(T.life), y + rh / 2 - 0.5, 1, [0.25, 0.25, 0.27, 1]);
                rect(X(u.in0), X(u.in1), y, rh, colors.a);
                if (S.swNow) rect(X(u.in1 + S.swDelay), X(u.in1 + S.swDelay + S.swDur), y, rh, [Math.max(dk[0], 0.4), Math.max(dk[1], 0.4), Math.max(dk[2], 0.4), 1]);
                rect(X(u.ex0), X(u.ex1), y, rh, [0.8, 0.35, 0.3, 1]);
            }
            for (k = 0; k < c.scale.length; k++) { smax = Math.max(smax, c.scale[k]); smin = Math.min(smin, c.scale[k]); }
            g.newPath(); g.moveTo(x0, Y(100)); g.lineTo(x1, Y(100)); g.strokePath(pen([0.3, 0.3, 0.32, 1], 1));
            g.newPath();
            for (k = 0; k < c.scale.length; k++) { if (k === 0) g.moveTo(x0, Y(c.scale[k])); else g.lineTo(x0 + (x1 - x0) * k / (c.scale.length - 1), Y(c.scale[k])); }
            g.strokePath(pen([0.3, 0.7, 1, 1], 2));
            for (k = 0; k < c.y.length; k++) ym = Math.max(ym, Math.abs(c.y[k]));
            if (ym > 0) {
                g.newPath();
                for (k = 0; k < c.y.length; k++) {
                    var qx = x0 + (x1 - x0) * k / (c.y.length - 1), qy = base0 + ch * 0.5 + (c.y[k] / ym) * ch * 0.45;
                    if (k === 0) g.moveTo(qx, qy); else g.lineTo(qx, qy);
                }
                g.strokePath(pen([0.95, 0.75, 0.3, 1], 1));
            }
            g.drawString("scale " + Math.round(S.startScale) + " > 100 > " + Math.round(S.endScale) + " > " + Math.round(S.exitScale) + "%   " + T.life.toFixed(2) + " s" + (S.tilt > 0 ? "   tilt " + S.tilt + "°" : ""), pen([0.85, 0.85, 0.88, 1], 1), 8, h - 14);
        }
        ui.cv.onDraw = function () { try { drawPreview(); } catch (e) { } };

        function loadBase(p) {
            base = p;
            ui.unit.selection = p.unit - 1; ui.dir.selection = p.dir - 1;
            ui.acc.selection = p.accent === "all" ? 1 : (p.accent === "none" ? 2 : 0);
            ui.speed.set(100); ui.throwK.set(100); ui.blurK.set(100); ui.tilt.set(p.tilt); ui.hold.set(Math.round(p.hold * 10));
            ui.depth.value = !!p.depth; ui.plan.text = p.plan || "";
            refresh();
        }
        ui.preset.onChange = function () { if (ui.preset.selection) loadBase(presets[ui.preset.selection.index]); };
        loadBase(base);

        function guard(name, fn) {
            app.beginUndoGroup(name);
            try { return fn(); } catch (e) { alert(TITLE + ": " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); return null; } finally { app.endUndoGroup(); }
        }
        ui.go.onClick = function () {
            var c = app.project.activeItem; if (!isComp(c)) { alert(TITLE + ": open a composition first."); return; }
            var o = opts(), S = look(), sel = c.selectedLayers, tl = [], j, warns = [], r, n = 0;
            for (j = 0; j < sel.length; j++) if (isText(sel[j])) tl.push(sel[j]);
            if (tl.length) {
                TF.ensureBg(c, o);
                guard(TITLE + " restyle", function () { for (j = 0; j < tl.length; j++) { warns = warns.concat(TF.convertLayer(c, tl[j], S, o)); n++; } });
                if (warns.length) alert(TITLE + " - AE refused part of the animation. Please send me this text:\n\n" + warns.join("\n"));
                ui.msg.text = "Restyled " + n + " layer(s)." + (warns.length ? " Refused: " + warns.slice(0, 2).join(" | ") : " Real keyframes - press U on a layer to edit.");
            } else {
                r = guard(TITLE + " build", function () { return TF.buildSequence(c, ui.text.text.split(/\r\n|\r|\n/), S, o); });
                if (r && r.warnings.length) alert(TITLE + " - AE refused part of the animation. Please send me this text:\n\n" + r.warnings.join("\n"));
                if (r) ui.msg.text = (o.bgAdded ? "Added a light background (dark text is invisible on a black comp). " : "") + "Built " + r.layers.length + " layer(s)." + (r.warnings.length ? " Refused: " + r.warnings.slice(0, 2).join(" | ") : " Real keyframes - press U on a layer to edit.");
            }
        };
        ui.save.onClick = function () {
            var nm = prompt("Name for this look:", "My look"), j; if (!nm) return;
            saveUserPreset(look(), nm);
            presets = allPresets(); ui.preset.removeAll();
            for (j = 0; j < presets.length; j++) ui.preset.add("item", presets[j].name);
            ui.preset.selection = presets.length - 1;
        };
        ui.test.onClick = function () {
            if (!confirm("Build every look in a temporary comp and check it?")) return;
            var rep; app.beginUndoGroup(TITLE + " self-test");
            try { rep = TF.selfTest(); } catch (e) { rep = "Self-test failed: " + e.toString(); }
            app.endUndoGroup(); alert(rep, TITLE + " self-test");
        };

        win.layout.layout(true);
        win.onResizing = win.onResize = function () { this.layout.resize(); };
        return win;
    }

    try { if (typeof $ !== "undefined" && $.global) $.global.TextFlow = TF; } catch (e0) { }
    if (typeof Panel !== "undefined" && typeof Window !== "undefined") {
        var w = buildUI(thisObj);
        if (w instanceof Window) { w.center(); w.show(); } else { w.layout.layout(true); }
    }

})(this);
