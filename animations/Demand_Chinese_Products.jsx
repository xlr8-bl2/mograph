/*
 Demand for Chinese products across Africa continues to grow every year
 Run: open your composition, then File > Scripts > Run Script File... and pick this file.
 Builds 5 text layers at the current time: real keyframes, no expressions. Ctrl+Z undoes it in one step.
 Generated from TextFlow.jsx (engine only) by tools/make_demand.js.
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
    function hexOf(c) { var r = rgbInt(c).toString(16); while (r.length < 6) r = "0" + r; return "#" + r.toUpperCase(); }
    function hexRGB(h) {
        var t = String(h), i, ch, v = 0, n = 0;
        for (i = 0; i < t.length; i++) { ch = t.charAt(i).toLowerCase(); if (String("0123456789abcdef").indexOf(ch) >= 0) { v = v * 16 + String("0123456789abcdef").indexOf(ch); n++; } }
        return n === 6 ? intRGB(v) : null;
    }
    function intRGB(v) { return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255, 1]; }

    // ------------------------------------------------------------------ looks
    // unit 1 letters / 2 words / 3 lines / 4 whole phrase.  order 1 forward 2 reverse 3 random.
    // dir 1 straight, 2 up, 3 down, 4 left, 5 right (drift = px at 1080p).  Times in seconds.
    var DEF = {
        unit: 2, order: 1, stagger: 0.13, ramp: 0.28,
        inBlurX: 18, inBlurY: 18, inRise: 0, inX: 0, inScale: 100,
        exitDur: 0.17, exitStagger: 0, outBlurX: 20, outBlurY: 8, outRise: 0, outX: 0, outScale: 100,
        swNow: 0, swDelay: 0.15, swDur: 0.32, gradient: 1, accent: "marked",
        layerIn: 0.01, layerOut: 0.17, startScale: 100, endScale: 100, exitScale: 100,
        dir: 1, drift: 0, tilt: 0, hold: 0.5, size: 1, settle: 0, depth: 0,
        lead: 0, leadScale: 135, leadBlur: 22, leadRamp: 0.13, fadeIn: 0, wordBlur: 20, wordX: 0, plan: "", grow: 0, swAll: 0, push: 0
    };
    // ------------------------------------------------------------- the building blocks
    // A look = ARRIVE + LEAVE + COLOUR (+ optional timing tweaks). Pick one of each, or pick a ready-made VIDEO LOOK.
    // All numbers below were measured frame by frame from the reference video (30 fps).
    var ARRIVE = [
        { key: "rise", name: "Rise", p: { unit: 2, stagger: 0.115, ramp: 0.13, inRise: 18, inBlurX: 14, inBlurY: 14 } },
        { key: "slidel", name: "Slide from left", tag: "Left", p: { unit: 2, stagger: 0.07, ramp: 0.2, inX: -120, inBlurX: 34, inBlurY: 0 } },
        { key: "slider", name: "Slide from right", tag: "Right", p: { unit: 2, stagger: 0.07, ramp: 0.2, inX: 120, inBlurX: 34, inBlurY: 0 } },
        { key: "slideup", name: "Slide up", tag: "Up", p: { unit: 2, stagger: 0.07, ramp: 0.22, inRise: 70, inBlurX: 0, inBlurY: 18 } },
        { key: "type", name: "Type", p: { unit: 1, stagger: 0.055, ramp: 0.1, inBlurX: 6, inBlurY: 6 } },
        { key: "soft", name: "Soft words", tag: "Soft", p: { unit: 2, stagger: 0.3, ramp: 0.22, inBlurX: 18, inBlurY: 18 } },
        { key: "throw", name: "Throw in", tag: "Throw", p: { unit: 4, ramp: 0.15, fadeIn: 0.04, inBlurX: 30, inBlurY: 22, startScale: 195, layerIn: 0.48 } },
        { key: "pop", name: "Pop", p: { unit: 4, ramp: 0.25, inScale: 90, inRise: 20, inBlurX: 12, inBlurY: 12 } }
    ];
    var LEAVE = [
        { key: "fade", name: "Fade", p: { exitDur: 0.2, outBlurX: 8, outBlurY: 8, layerOut: 0.2 } },
        { key: "smear", name: "Smear", p: { exitDur: 0.15, outBlurX: 40, outBlurY: 6, exitScale: 72, layerOut: 0.4 } },
        { key: "throw", name: "Throw away", tag: "Throw", p: { exitDur: 0.15, outBlurX: 30, outBlurY: 22, exitScale: 46, layerOut: 0.22 } },
        { key: "slidel", name: "Slide left", tag: "Left", p: { exitDur: 0.2, outX: -140, outBlurX: 50, outBlurY: 0, layerOut: 0.2 } },
        { key: "slider", name: "Slide right", tag: "Right", p: { exitDur: 0.2, outX: 140, outBlurX: 50, outBlurY: 0, layerOut: 0.2 } },
        { key: "drop", name: "Drop away", tag: "Drop", p: { exitDur: 0.28, outX: 60, outRise: -40, outBlurX: 40, outBlurY: 20, layerOut: 0.28 } }
    ];
    var COLOURS = [
        { key: "gradient", name: "Gradient", p: { accent: "all", gradient: 1, swNow: 0, swAll: 0 } },
        { key: "wave", name: "Blue wave to dark", tag: "Wave", p: { accent: "all", gradient: 1, swNow: 1, swAll: 1 } },
        { key: "blue", name: "Blue", p: { accent: "all", gradient: 0, swNow: 0, swAll: 0 } },
        { key: "bluedark", name: "Blue to dark", tag: "To dark", p: { accent: "marked", gradient: 1, swNow: 1, swAll: 0 } },
        { key: "marked", name: "Marked blue", tag: "Marked", p: { accent: "marked", gradient: 0, swNow: 0, swAll: 0 } },
        { key: "dark", name: "Dark", p: { accent: "none", gradient: 0, swNow: 0, swAll: 0 } }
    ];
    // ready-made looks = the four phrases of the video. ({word} marks a blue word)
    var LOOKS = [
        { key: "rise", name: "1  Ever bought something", arrive: "rise", leave: "smear", colour: "wave",
          over: { hold: 0.28, layerIn: 0.01, swDelay: 0.13, swDur: 0.18, exitScale: 70, exitDur: 0.17, layerOut: 0.3, outBlurX: 34, outBlurY: 8 } },
        { key: "throw", name: "2  then found it", arrive: "throw", leave: "throw", colour: "gradient", over: { hold: 0.83 } },
        { key: "tlead", name: "3  $500 cheaper a week later?", arrive: "type", leave: "smear", colour: "marked",
          over: { grow: 1, lead: 1, leadScale: 150, leadBlur: 22, leadRamp: 0.16, wordBlur: 22, plan: "L0.02s0.95 T0.42/0.055 T1.0/0.055 W1.12/0.15 W1.27/0.18", wordX: 60, swDur: 0.08,
                  layerIn: 0.01, hold: 0.4, layerOut: 0.5, exitScale: 72, exitDur: 0.15 } },
        // measured on "we've all" (frame tracking, cubic fit within 4 px): each word rises ~1.4x the font size from below,
        // position eases out over ~0.45 s, opacity in ~0.25 s, more vertical than horizontal blur, next word 0.26 s later, no sideways move
        { key: "soft", name: "4  we've all", arrive: "soft", leave: "fade", colour: "dark",
          over: { hold: 0.9, layerIn: 0.01, stagger: 0.26, ramp: 0.45, fadeIn: 0.3, inRise: 125, inX: 0, inBlurX: 12, inBlurY: 26, exitScale: 90 } },
        // slides in fast from the right; after a & it sits beside the phrase before it (both re-centred as a pair)
        { key: "push", name: "5  been there.", arrive: "slider", leave: "fade", colour: "blue", over: { stagger: 0.07, ramp: 0.13, inX: 170, inBlurX: 40, inBlurY: 0, layerIn: 0.01 } }
    ];
    var USERLOOKS = [];
    // letters only, lower case: the key a saved look is typed with
    function slug(str) {
        var t = String(str).toLowerCase(), r = "", i, ch;
        for (i = 0; i < t.length; i++) { ch = t.charAt(i); if (ch >= "a" && ch <= "z") r += ch; }
        return r;
    }
    function findKey(list, key) { var i; for (i = 0; i < list.length; i++) if (list[i].key === key) return list[i]; return null; }
    TF.arrive = ARRIVE; TF.leave = LEAVE; TF.colours = COLOURS; TF.looks = function () { return LOOKS.concat(USERLOOKS); };
    // selection { arrive, leave, colour, look } -> the full set of numbers
    TF.compose = function (sel) {
        var S = copy(DEF), L = null, a, l, c, k, i, lk = TF.looks();
        for (i = 0; i < lk.length; i++) if (lk[i].key === sel.look) L = lk[i];
        a = findKey(ARRIVE, L ? L.arrive : sel.arrive) || ARRIVE[0];
        l = findKey(LEAVE, L ? L.leave : sel.leave) || LEAVE[0];
        c = findKey(COLOURS, L ? L.colour : sel.colour) || COLOURS[0];
        for (k in a.p) S[k] = a.p[k];
        for (k in l.p) S[k] = l.p[k];
        for (k in c.p) S[k] = c.p[k];
        if (sel.colourOver && findKey(COLOURS, sel.colourOver)) for (k in findKey(COLOURS, sel.colourOver).p) S[k] = findKey(COLOURS, sel.colourOver).p[k];
        if (L) for (k in L.over) S[k] = L.over[k];
        S.settle = S.startScale !== 100 ? 1 : 0;
        S.key = L ? L.key : (a.key + ">" + l.key + ":" + c.key); S.name = L ? L.name : (a.name + " > " + l.name);
        return S;
    };
    // chain text after the at-sign: rise>smear:blue  or  throw (a video look)  ->  selection, or null
    TF.parseChain = function (tok) {
        var a = null, l = null, c = null, lk = TF.looks(), i, rest = String(tok), p, ok, hx = null, parts, r;
        // own colours for this line: ...:#FF3366  or  ...:#FF3366-#FFAA00 (gradient), next to or instead of a colour name
        p = String(rest).indexOf(":#");
        if (p >= 0) {
            parts = rest.substr(p + 1).split("-"); rest = rest.substr(0, p);
            hx = [hexRGB(parts[0]), parts.length > 1 ? hexRGB(parts[1]) : null];
            if (!hx[0]) hx = null; else if (!hx[1]) hx[1] = hx[0];
        }
        r = TF.parseChain1(rest, lk);
        if (hx) { if (!r) r = {}; r.hex = hx; }
        return r;
    };
    TF.parseChain1 = function (rest, lk) {
        var a = null, l = null, c = null, i, p;
        if (rest === "") return null;
        for (i = 0; i < lk.length; i++) if (lk[i].key === rest) return { look: rest };
        p = String(rest).indexOf(":");
        if (p >= 0) { c = rest.substr(p + 1); rest = rest.substr(0, p); }
        p = String(rest).indexOf(">");
        if (p >= 0) { l = rest.substr(p + 1); rest = rest.substr(0, p); }
        a = rest;
        if (c !== null && !findKey(COLOURS, c)) c = null;
        if (l !== null && !findKey(LEAVE, l)) l = null;
        // a video look with another colour treatment, e.g. soft:dark
        if (l === null) for (i = 0; i < lk.length; i++) if (lk[i].key === a && c) return { look: a, colour: c };
        if (a !== "" && !findKey(ARRIVE, a)) a = null;
        if (a === "") a = null;
        if (!a && !l && !c) return null;
        return { arrive: a, leave: l, colour: c };
    };
    TF.presets = function () { var r = [], i, lk = TF.looks(); for (i = 0; i < lk.length; i++) { r.push(TF.compose({ look: lk[i].key })); r[i].key = lk[i].key; r[i].name = lk[i].name; } return r; };
    function loadUserLooks() {
        var names = "", arr, i, raw, parts, j, kv, L;
        USERLOOKS = [];
        try { if (app.settings.haveSetting(SETTINGS, "names")) names = app.settings.getSetting(SETTINGS, "names"); } catch (e) { }
        arr = names ? names.split("|") : [];
        for (i = 0; i < arr.length; i++) {
            if (!arr[i]) continue;
            try {
                raw = app.settings.getSetting(SETTINGS, "u_" + arr[i]); parts = raw.split(";");
                L = { key: slug(arr[i]) || ("u" + i), name: arr[i], arrive: "rise", leave: "fade", colour: "gradient", over: {}, user: true };
                for (j = 0; j < parts.length; j++) {
                    kv = parts[j].split("="); if (kv.length < 2) continue;
                    if (kv[0] === "arrive" || kv[0] === "leave" || kv[0] === "colour") L[kv[0]] = kv[1];
                    else L.over[kv[0]] = (kv[0] === "plan") ? kv.slice(1).join("=") : num(kv[1], 0);
                }
                USERLOOKS.push(L);
            } catch (e2) { }
        }
    }
    // save the current chain + every number of it as your own look
    function saveUserLook(name, sel, S) {
        var k, s = ["arrive=" + (sel.arrive || ""), "leave=" + (sel.leave || ""), "colour=" + (sel.colour || "")], names = "", arr, i, found = false;
        for (k in DEF) if (k !== "key" && k !== "name" && typeof S[k] !== "undefined") s.push(k + "=" + S[k]);
        app.settings.saveSetting(SETTINGS, "u_" + name, s.join(";"));
        try { if (app.settings.haveSetting(SETTINGS, "names")) names = app.settings.getSetting(SETTINGS, "names"); } catch (e) { }
        arr = names ? names.split("|") : [];
        for (i = 0; i < arr.length; i++) if (arr[i] === name) found = true;
        if (!found) arr.push(name);
        app.settings.saveSetting(SETTINGS, "names", arr.join("|"));
        loadUserLooks();
    }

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
            if (!inW) { cur = { acc: false, c0: nch, c1: nch, l0: letters, ln: lines - 1 }; words.push(cur); inW = true; }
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
    // layer-level scale (%) and drift fraction (0..1 .. 1.12) at time t - the same curve the keyframes make
    TF.layerAt = function (S, T, t) {
        var x, s, y, zs, zb, zc, gl, z;
        if (!T.settle) {
            if (t <= T.tB) { x = ease3(t / Math.max(0.001, T.tB)); s = S.startScale + (S.endScale - S.startScale) * x; y = (S.startScale - s) / ((S.startScale - S.endScale) || 1); }
            else { x = (t - T.tB) / Math.max(0.001, T.outD); x = clamp(x, 0, 1); s = S.endScale + (S.exitScale - S.endScale) * x * x; y = (S.startScale - s) / ((S.startScale - S.endScale) || 1); }
        } else {   // settle: the fitted throw profile, evaluated in z (= 100/scale - 1) like the keyframes
            zs = 100 / S.startScale - 1; zb = 100 / S.endScale - 1; zc = 100 / S.exitScale - 1;
            gl = zb / Math.max(0.001, T.tB - T.tA);
            if (t < T.tA) z = bezAt(0, zs, ((0 - zs) / T.tA) * 7.5, 0.10, T.tA, 0, gl, 0.08, t);
            else if (t <= T.tB) z = gl * (t - T.tA);
            else z = bezAt(T.tB, zb, gl, 0.4, T.life, zc, 11.8 * (zc - zb) / Math.max(0.001, T.outD), 0.07, Math.min(t, T.life));
            s = 100 / (1 + z); y = zb !== 0 ? z / zb : 0;
        }
        return { s: s, y: y };
    };
    TF.curve = function (S, U, rows, P) {
        var T = TF.timing(S, U, P), out = { T: T, units: [], scale: [], y: [] }, i, N = 90, t, la, R = Math.max(1, Math.min(rows || 10, P ? P.span.length : U)), dv = dirVec(S.dir, S.drift), uI, in0, in1, ex0, ex1;
        for (i = 0; i < R; i++) {
            uI = P ? i : (R === U ? i : Math.floor(i * U / R));
            if (P) { in0 = P.span[uI].t0; in1 = P.span[uI].t1; }
            else { in0 = T.st ? uI * S.stagger : 0; in1 = T.st ? in0 + S.ramp : T.enterD; }
            ex0 = T.life - T.exitD + (T.es ? uI * S.exitStagger : 0); ex1 = Math.min(T.life, ex0 + S.exitDur);
            out.units.push({ in0: in0, in1: Math.min(in1, T.enterD), ex0: ex0, ex1: ex1 });
        }
        for (i = 0; i <= N; i++) {
            t = T.life * i / N; la = TF.layerAt(S, T, t);
            out.scale.push(la.s); out.y.push(la.y * (dv[1] !== 0 ? dv[1] : dv[0]));
        }
        return out;
    };

    // Everything the live preview draws at time t: one state per letter (opacity, blur, offset, scale, colour mix)
    // plus the layer scale / drift. Pure maths on the same numbers the keyframes use - no After Effects calls.
    function easeOut3(p) { p = clamp(p, 0, 1); return 1 - Math.pow(1 - p, 3); }
    function easeIn2(p) { p = clamp(p, 0, 1); return p * p; }
    TF.state = function (S, mk, P, T, t) {
        var out = { units: [], layer: TF.layerAt(S, T, t) }, U = unitCount(mk, S.unit), ranks = TF.unitRanks(U, S.order, 1), xr = TF.unitRanks(U, S.order, 2);
        var w, k, li, ev, kind, u, a, ai, ex, b, flags = accentFlags(mk, S.accent), sw, at, mix, ramp, st, pw, en, ens = [], gw, fast = S.fadeIn > 0 && S.fadeIn < S.ramp - 0.01;
        var evOf = []; // letter index -> enter event {t,d,k}
        if (P) {
            for (k = 0; k < P.lead.length; k++) for (li = P.lead[k].a; li <= P.lead[k].b; li++) evOf[li] = P.lead[k];
            for (k = 0; k < P.evs.length; k++) for (li = P.evs[k].a; li <= P.evs[k].b; li++) evOf[li] = P.evs[k];
        }
        for (w = 0; w < mk.words.length; w++) {
            for (k = 0; k <= mk.words[w].c1 - mk.words[w].c0; k++) {
                li = mk.words[w].l0 + k;
                if (P) ev = evOf[li] || { t: 0, d: S.ramp, k: "T" };
                else {
                    u = S.unit === 1 ? li : (S.unit === 2 ? w : (S.unit === 3 ? mk.words[w].ln : 0));
                    ev = { t: T.st ? ranks[u] * S.stagger : 0, d: Math.max(0.02, S.ramp), k: "U" };
                }
                ex = { t: T.life - T.exitD + ((!P && T.es) ? xr[S.unit === 1 ? li : (S.unit === 2 ? w : (S.unit === 3 ? mk.words[w].ln : 0))] * S.exitStagger : 0), d: Math.max(0.02, S.exitDur) };
                ai = easeOut3((t - ev.t) / ev.d);
                a = (fast && ev.k !== "L") ? easeOut3((t - ev.t) / Math.max(0.02, S.fadeIn)) : ai;
                b = easeIn2((t - ex.t) / ex.d);
                var bx = (ev.k === "L" ? S.leadBlur : (ev.k === "W" ? S.wordBlur : S.inBlurX)) * (1 - ai) + S.outBlurX * b;
                var by = (ev.k === "L" ? S.leadBlur : (ev.k === "W" ? S.wordBlur : S.inBlurY)) * (1 - ai) + S.outBlurY * b;
                var sc = (100 + ((ev.k === "L" ? S.leadScale : S.inScale) - 100) * (1 - ai)) / 100 * (100 + (S.outScale - 100) * b) / 100;
                // colour: gradient position and accent -> dark switch
                sw = P ? P.sw[w] : -1; mix = 0;
                if (!flags[w] || sw >= 0 || S.swAll) {
                    if (sw >= 0) at = sw; else if (S.swNow) at = (S.unit === 1 ? mk.words[w].l0 * S.stagger : (S.unit === 2 ? w * S.stagger : 0)) + S.swDelay; else at = -1;
                    mix = at < 0 ? 1 : easeOut3((t - at) / Math.max(0.02, S.swDur));
                }
                out.units.push({ ts: ev.t, ed: ev.d, ch: k, w: w, li: li, op: a * (1 - b), bx: bx, by: by, dx: (ev.k === "W" ? S.wordX : S.inX) * (1 - ai) + S.outX * b, dy: S.inRise * (1 - ai) - S.outRise * b, sc: sc, mix: mix, acc: flags[w] });
            }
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
    // one entry of a word plan, e.g. T0.42/0.055 or L0.02s0.95  ->  [whole, mode, start, interval, switch] (strings, "" or undefined = not given)
    function planEntry(e) {
        var mode = String(e).charAt(0).toUpperCase(), rest = String(e).substr(1), sp, sl, sw, per, st;
        if (mode !== "L" && mode !== "T" && mode !== "W") return null;
        sp = String(rest.toLowerCase()).indexOf("s");
        if (sp >= 0) { sw = rest.substr(sp + 1); rest = rest.substr(0, sp); }
        sl = String(rest).indexOf("/");
        if (sl >= 0) { per = rest.substr(sl + 1); rest = rest.substr(0, sl); }
        st = rest;
        return [e, mode, st, per, sw];
    }
    TF.plan = function (S, mk) {
        var raw = S.plan ? String(S.plan).replace(/^\s+|\s+$/g, "").split(/\s+/) : [], W = mk.words.length, i, k, m, mode, t, cursor = 0, per, d, n, l0, evs = [], lead = [], sw = [], span = [], end = 0, auto = (S.lead && S.unit === 1 && W >= 2);
        if (raw.length === 1 && raw[0] === "") raw = [];
        if ((!raw.length && !auto) || W < 1 || mk.letters > 40) return null;
        function add(list, ev) { list.push(ev); if (ev.t + ev.d > end) end = ev.t + ev.d; if (ev.t < span[i].t0) span[i].t0 = ev.t; if (ev.t + ev.d > span[i].t1) span[i].t1 = ev.t + ev.d; }
        for (i = 0; i < W; i++) {
            m = raw[i] ? planEntry(raw[i]) : null;
            mode = m ? m[1].toUpperCase() : ((auto && i === 0) ? "L" : "T");
            t = (m && m[2] !== "" && !isNaN(parseFloat(m[2]))) ? parseFloat(m[2]) : cursor;
            n = mk.words[i].c1 - mk.words[i].c0 + 1; l0 = mk.words[i].l0;
            sw.push(m && m[4] !== undefined ? parseFloat(m[4]) : -1);
            span.push({ t0: 1e9, t1: 0, mode: mode });
            if (mode === "L") { d = Math.max(0.02, S.leadRamp); add(lead, { a: l0, b: l0 + n - 1, t: t, d: d, k: "L" }); cursor = t + d + 0.05; }
            else if (mode === "W") { d = (m && m[3]) ? parseFloat(m[3]) : S.ramp; d = Math.max(0.02, d); add(evs, { a: l0, b: l0 + n - 1, t: t, d: d, k: "W" }); cursor = t + d; }
            else {
                per = (m && m[3]) ? parseFloat(m[3]) : S.stagger; per = Math.max(0.005, per);
                for (k = 0; k < n; k++) add(evs, { a: l0 + k, b: l0 + k, t: t + k * per, d: Math.max(0.02, S.ramp), k: "T" });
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
        for (i = 0; i < mk.words.length; i++) if (!flags[i] || S.swAll || (P && P.sw[i] >= 0)) sw = true;
        if (sw) {
            A = newAnimator(L, "TF Colour - turns dark (" + shortCol(colors.dark) + ")");
            animProps(A, [["ADBE Text Fill Color", colors.dark.slice(0, 3)]], warn);
            for (w = 0; w < mk.words.length; w++) {
                if (flags[w] && !S.swAll && !(P && P.sw[w] >= 0)) continue;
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
        function enterAnimator(name, props, dur, list, labelPrefix) {
            var A2 = newAnimator(L, name), sl, evs, e2;
            animProps(A2, props, warn);
            sl = selOf(A2, 1);
            if (list) {
                evs = list;
                if (dur !== S.ramp) { evs = []; for (j = 0; j < list.length; j++) evs.push({ a: list[j].a, b: list[j].b, t: list[j].t, d: Math.min(dur, list[j].d) }); }
                eventKeys(A2, evs, 2, mk.letters, t0, true, warn, function (ev, k) { return labelPrefix + " " + (ev.a + 1) + (ev.b > ev.a ? "-" + (ev.b + 1) : ""); });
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
        function moveProps(bx, by, x) {
            return [["ADBE Text Position 3D", [(x === undefined ? S.inX : x) * kH, S.inRise * kH, 0]], ["ADBE Text Scale 3D", [S.inScale, S.inScale, S.inScale]], ["ADBE Text Blur", [bx * kH, by * kH]]];
        }
        function blurLabel(bx, by, x) { return "blur " + Math.round(bx) + (by !== bx ? "/" + Math.round(by) : "") + (S.inRise || (x === undefined ? S.inX : x) ? ", slide" : "") + (S.inScale !== 100 ? ", scale" : ""); }
        var rampD = Math.max(0.02, S.ramp), fastOp = S.fadeIn > 0 && S.fadeIn < rampD - 0.01, groups = [], typed = [], whole = [], op = [["ADBE Text Opacity", 0]];
        if (P) {
            for (j = 0; j < P.evs.length; j++) (P.evs[j].k === "W" ? whole : typed).push(P.evs[j]);
            if (typed.length) groups.push({ list: typed, name: "typed letters", bx: S.inBlurX, by: S.inBlurY, pre: "letters" });
            if (whole.length) groups.push({ list: whole, name: "whole words", bx: S.wordBlur, by: S.wordBlur, x: S.wordX, pre: "word" });
        } else groups.push({ list: null, name: unitName(S.unit), bx: S.inBlurX, by: S.inBlurY, pre: "" });
        if (fastOp) enterAnimator("TF Enter - opacity snap (" + S.fadeIn.toFixed(2) + " s)", op, Math.max(0.02, S.fadeIn), P ? P.evs : null, "letters");
        for (i = 0; i < groups.length; i++) {
            enterAnimator("TF Enter - " + (fastOp ? "" : "fade + ") + blurLabel(groups[i].bx, groups[i].by, groups[i].x) + " (" + groups[i].name + ")",
                fastOp ? moveProps(groups[i].bx, groups[i].by, groups[i].x) : op.concat(moveProps(groups[i].bx, groups[i].by, groups[i].x)), rampD, groups[i].list, groups[i].pre);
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

    // Typed lines grow from the middle: the part that is visible is kept centred (measured from the real text, no expressions).
    // Needs a plain 2D layer without drift; keys are linear so the line glides sideways as letters arrive.
    function growKeys(comp, L, mk, P, t0, o, size, warn) {
        var evs = P.lead.concat(P.evs), i, j, tmp, doc, td, W = [], last, fullW, pos, base, shift, prev, tk, lastT, need = {}, ordered = [], tail, idx;
        evs.sort(function (a, b) { return a.t - b.t; });
        for (i = 0; i < evs.length; i++) need[evs[i].b] = true;
        function charIdx(li) { var w, k; for (w = 0; w < mk.words.length; w++) { k = li - mk.words[w].l0; if (k >= 0 && k <= mk.words[w].c1 - mk.words[w].c0) return mk.words[w].c0 + k; } return -1; }
        tmp = makeTextLayer(comp, mk.text, o, size);
        try {
            doc = tmp.property("ADBE Text Properties").property("ADBE Text Document"); td = doc.value;
            fullW = tmp.sourceRectAtTime(0, false).width;
            for (i = 0; i < evs.length; i++) {
                idx = charIdx(evs[i].b); if (idx < 0) continue;
                if (W[evs[i].b] === undefined) { td.text = mk.text.substr(0, idx + 1); doc.setValue(td); W[evs[i].b] = tmp.sourceRectAtTime(0, false).width; }
            }
        } finally { try { tmp.remove(); } catch (e) { } }
        pos = L.property("ADBE Transform Group").property("ADBE Position"); base = pos.value;
        prev = (fullW - W[evs[0].b]) / 2; lastT = -1;
        for (i = 0; i < evs.length; i++) {
            shift = (fullW - Math.max(W[evs[i].b], W[evs[0].b])) / 2;
            tk = t0 + evs[i].t;
            if (i === 0) { key(pos, t0, [base[0] + prev, base[1]]); lastT = t0; continue; }
            if (tk > lastT + 0.012) { key(pos, tk, [base[0] + prev, base[1]]); lastT = tk; }
            tk = Math.max(lastT + 0.012, t0 + evs[i].t + 0.06);
            key(pos, tk, [base[0] + shift, base[1]]); lastT = tk; prev = shift;
        }
        try {
            for (i = 1; i <= pos.numKeys; i++) pos.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        } catch (e2) { }
    }

    // Every single-line layer is anchored at the middle of the CAPITAL height (measured once per font + size), not at
    // the middle of its own box: descenders (p, g, y) and tall punctuation can no longer move a line up or down,
    // so all phrases sit on one shared baseline. x is the middle of the line, so every phrase is centred.
    var capCache = {};
    function capMid(comp, o, size) {
        var k = String(o.font) + "|" + size + "|" + o.tracking, R, r;
        if (capCache[k] !== undefined) return capCache[k];
        R = makeTextLayer(comp, "HE", o, size, true);
        try { r = R.sourceRectAtTime(0, false); capCache[k] = r.top + r.height / 2; } finally { try { R.remove(); } catch (e) { } }
        return capCache[k];
    }
    function makeTextLayer(comp, text, o, size, raw) {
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
        L.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([r.left + r.width / 2, (raw || String(text).indexOf("\r") >= 0) ? r.top + r.height / 2 : capMid(comp, o, size)]);
        L.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        return L;
    }

    TF.buildPhrase = function (comp, raw, S, o, start) {
        var mk = TF.parseMarkup(raw), kH = comp.height / 1080, accMode = o.accentMode || S.accent;
        var U = unitCount(mk, S.unit), P = TF.plan(S, mk), T = TF.timing(S, U, P), L, warn, nh;
        if (o.forceEnd !== undefined && o.forceEnd !== null) {   // layers of one group leave together
            nh = Math.max(0, o.forceEnd - start - T.enterD - T.exitD);
            S = copy2(S, { hold: nh }); T = TF.timing(S, U, P);
        }
        L = makeTextLayer(comp, mk.text, o, (o.size || 90) * S.size);
        L.startTime = 0;
        L.inPoint = start; L.outPoint = start + T.life;
        warn = addAnimators(L, S, mk, start, T, U, accMode, o.colors, kH);
        trySet(warn, "motion", function () { motion(comp, L, S, start, T, kH, !!S.depth); });
        if (S.grow && P && mk.lines === 1 && !S.depth && !(S.tilt > 0) && !(S.drift > 0 && S.dir !== 1)) trySet(warn, "grow", function () { growKeys(comp, L, mk, P, start, o, (o.size || 90) * S.size, warn); });
        warn = warn.concat(verifyLayer(L, T, start));
        L.name = raw.replace(/[{}]/g, "").replace(/\s*\/\/\s*/g, " ").substr(0, 40);
        return { layer: L, T: T, warnings: warn };
    };

    // Dark text on a black comp is invisible. Add a light background layer when asked, or whenever the
    // composition background itself is dark (comp.bgColor) so the text can never vanish.
    TF.ensureBg = function (comp, o) {
        var i, L, bc, lum = 1, bg;
        for (i = 1; i <= comp.numLayers; i++) {
            L = comp.layer(i);
            if (L.name === "TF Background") { try { L.source.mainSource.color = [o.colors.bg[0], o.colors.bg[1], o.colors.bg[2]]; } catch (e1) { } return L; }
        }
        try { bc = comp.bgColor; lum = 0.3 * bc[0] + 0.59 * bc[1] + 0.11 * bc[2]; } catch (e) { }
        if (!o.background && lum > 0.3) return null;
        bg = comp.layers.addSolid([o.colors.bg[0], o.colors.bg[1], o.colors.bg[2]], "TF Background", comp.width, comp.height, comp.pixelAspect);
        bg.moveToEnd();
        o.bgAdded = true;
        return bg;
    };

    // one line = one text layer.   [&delay] [@look | @arrive>leave:colour] text
    //   &1.04   starts together with the previous layer (1.04 s after it) and leaves with it
    //   at-sign + soft = a video look,  rise>throw = arrive + leave,  slidel>fade:blue = arrive + leave + colour
    TF.parseLine = function (line) {
        var par = false, delay = 0, tok = null, m = String(line).match(/^\s*&([\d.]*)\s*([\s\S]*)$/);
        if (m) { par = true; delay = m[1] !== "" ? parseFloat(m[1]) : 0; line = m[2]; }
        m = String(line).match(/^\s*@(\S+)\s+([\s\S]*)$/);
        if (m) { tok = m[1]; line = m[2]; }
        return { par: par, delay: delay, tok: tok, text: line };
    };
    function mergeSel(sel, ch) {
        var r = { arrive: sel.arrive, leave: sel.leave, colour: sel.colour, look: sel.look };
        if (ch.look) return { look: ch.look, colourOver: ch.colour || null };
        if (ch.arrive) { r.arrive = ch.arrive; r.look = null; }
        if (ch.leave) { r.leave = ch.leave; r.look = null; }
        if (ch.colour) { r.colour = ch.colour; r.look = null; }
        return r;
    }
    // Shove a layer sideways (no fade): a hard snap that settles, like the video's "we've all" when "been there." arrives.
    // Fast pacing: a line with more than max words becomes several layers of balanced size (5 -> 3+2, 7 -> 3+2+2),
    // each with the line's look. {blue} marks that span a cut are closed and reopened. Only the first piece keeps a & start.
    TF.splitLines = function (lines, max) {
        var out = [], i, pl, words, n, k, sizes, j, c, w, open, chunk, pre, txt, base, extra, depth, ch, q;
        max = Math.round(num(max, 0)); if (max < 1) max = 0;   // 0 = no limit
        for (i = 0; i < lines.length; i++) {
            if (String(lines[i]).replace(/\s/g, "") === "") continue;
            pl = TF.parseLine(lines[i]);
            txt = String(pl.text).split("//").join(" ");
            words = []; c = txt.split(" ");
            for (j = 0; j < c.length; j++) if (c[j] !== "") words.push(c[j]);
            n = words.length;
            if (!max || n <= max) { out.push(lines[i]); continue; }
            k = Math.ceil(n / max); base = Math.floor(n / k); extra = n % k; sizes = [];
            for (j = 0; j < k; j++) sizes.push(base + (j < extra ? 1 : 0));
            w = 0; open = false;
            for (j = 0; j < k; j++) {
                chunk = words.slice(w, w + sizes[j]); w += sizes[j];
                if (open) chunk[0] = "{" + chunk[0];
                depth = open ? 1 : 0;
                for (q = 0; q < chunk.length; q++) for (ch = 0; ch < chunk[q].length; ch++) {
                    if (chunk[q].charAt(ch) === "{") depth = 1; else if (chunk[q].charAt(ch) === "}") depth = 0;
                }
                open = depth > 0;
                if (open) chunk[chunk.length - 1] += "}";
                pre = (j === 0 && pl.par ? "&" + (pl.delay ? pl.delay : "") + " " : "") + (pl.tok ? "@" + pl.tok + " " : "");
                out.push(pre + chunk.join(" "));
            }
        }
        return out;
    };
    function layerWidth(L, t) { try { return L.sourceRectAtTime(t, false).width; } catch (e) { return 0; } }
    function shiftAll(L, dx) {
        var pos = L.property("ADBE Transform Group").property("ADBE Position"), i, v;
        if (pos.numKeys === 0) { v = pos.value; pos.setValue([v[0] + dx, v[1]].concat(v.length > 2 ? [v[2]] : [])); return; }
        for (i = 1; i <= pos.numKeys; i++) { v = pos.keyValue(i); v = v.slice(0); v[0] += dx; pos.setValueAtKey(i, v); }
    }
    // A & phrase is placed beside the phrases of its group: all of them are measured, the row is centred on the
    // comp, the earlier ones glide to their new place while the new one arrives - nothing can overlap.
    function layoutGroup(comp, group, J, t, dur, gap) {
        var all = group.concat([J]), ws = [], i, total = 0, x, cx = comp.width / 2, tm = t + dur + 0.02, cur, target, pos;
        for (i = 0; i < all.length; i++) { ws.push(layerWidth(all[i], tm)); total += ws[i]; }
        total += gap * (all.length - 1);
        x = cx - total / 2;
        for (i = 0; i < all.length; i++) {
            target = x + ws[i] / 2; x += ws[i] + gap;
            pos = all[i].property("ADBE Transform Group").property("ADBE Position");
            cur = pos.valueAtTime(tm, false)[0];
            if (all[i] === J) shiftAll(J, target - cur);
            else if (Math.abs(target - cur) > 0.5) pushLayer(all[i], t, dur, target - cur);
        }
    }
    function pushLayer(L, t, dur, dx) {
        var pos = L.property("ADBE Transform Group").property("ADBE Position"), v0 = pos.valueAtTime(t, false), v1 = pos.valueAtTime(t + dur, false), i, v;
        function mv(v) { var r = [], d; for (d = 0; d < v.length; d++) r.push(v[d] + (d === 0 ? dx : 0)); return r; }
        for (i = pos.numKeys; i >= 1; i--) if (pos.keyTime(i) > t + dur + 0.001) { v = pos.keyValue(i); pos.setValueAtKey(i, mv(v)); }
        for (i = pos.numKeys; i >= 1; i--) if (pos.keyTime(i) > t + 0.001 && pos.keyTime(i) < t + dur + 0.001) pos.removeKey(i);
        key(pos, t, v0, 1, 12);
        key(pos, t + dur, mv(v1), 75, 1);
    }
    TF.buildSequence = function (comp, lines, sel, o) {
        var i, pl, ch, oc, S, S0, cursor, res, layers = [], warns = [], clean = [], endT, bg, start, gStart = 0, gEnd = 0, tw = o.tweak || {}, first = true, group = [], lastLead = -1, sz, ls, lj, j, need, own;
        if (o.maxWords) lines = TF.splitLines(lines, o.maxWords);
        for (i = 0; i < lines.length; i++) if (String(lines[i]).replace(/\s/g, "") !== "") clean.push(lines[i]);
        for (i = 0; i < clean.length; i++) if (!TF.parseLine(clean[i]).par || i === 0) lastLead = i;   // the last phrase (group) holds longer
        function lineS(line) {
            var p = TF.parseLine(line), c = p.tok ? TF.parseChain(p.tok) : null, s1 = S0;
            if (c && sel.stagger === undefined && (c.look || c.arrive || c.leave || c.colour)) s1 = TF.fromBase(TF.compose(mergeSel(sel, c)), copy2(tw, { hold: undefined, plan: undefined }));
            return { pl: p, ch: c, S: s1 };
        }
        function lifeOf(S1, raw, hold) {
            var mk = TF.parseMarkup(raw), U = unitCount(mk, S1.unit), P = TF.plan(S1, mk);
            return TF.timing(hold === undefined ? S1 : copy2(S1, { hold: hold }), U, P).life;
        }
        cursor = (o.start !== undefined && o.start !== null) ? o.start : comp.time;
        bg = TF.ensureBg(comp, o);
        S0 = (sel.stagger !== undefined) ? sel : TF.fromBase(TF.compose(sel), tw);
        for (i = 0; i < clean.length; i++) {
            ls = lineS(clean[i]); pl = ls.pl; ch = ls.ch; S = ls.S;
            if (!pl.par || first) {
                // a group leader holds until every phrase that joins it (&) has arrived and held: nobody leaves early
                need = 0;
                for (j = i + 1; j < clean.length; j++) {
                    lj = lineS(clean[j]); if (!lj.pl.par) break;
                    need = Math.max(need, lj.pl.delay + lifeOf(lj.S, lj.pl.text, Math.max(0.3, lj.S.hold)));
                }
                own = lifeOf(S, pl.text);
                if (need > own) S = copy2(S, { hold: S.hold + need - own });
            }
            oc = o.colors;
            if (ch && ch.hex) o.colors = { a: ch.hex[0], b: ch.hex[1], dark: oc.dark, bg: oc.bg };
            if (i === lastLead && o.endHold && S.hold < o.endHold) S = copy2(S, { hold: o.endHold });
            if (pl.par && !first) { start = gStart + pl.delay; o.forceEnd = gEnd; }
            else { start = cursor; o.forceEnd = null; gStart = start; gEnd = start; group = []; }
            try { res = TF.buildPhrase(comp, pl.text, S, o, start); } finally { o.colors = oc; }
            o.forceEnd = null;
            sz = (o.size || 90) * S.size;
            if (pl.par && !first && group.length) trySet(warns, "layout", function () { layoutGroup(comp, group, res.layer, start, Math.max(0.08, res.T.enterD), sz * 0.28); });
            group.push(res.layer);
            layers.push(res.layer); warns = warns.concat(res.warnings);
            if (start + res.T.life > gEnd) gEnd = start + res.T.life;
            if (!pl.par || first) { gEnd = start + res.T.life; }
            cursor = gEnd - num(o.overlap, 0);
            first = false;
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
        S.wordBlur = base.wordBlur * bk; S.inBlurX = base.inBlurX * bk; S.inBlurY = base.inBlurY * bk; S.outBlurX = base.outBlurX * bk; S.outBlurY = base.outBlurY * bk;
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
        return { font: "ArialMT", size: 90, tracking: -20, colors: { a: hexRGB("2563D8"), b: hexRGB("2BA6C0"), dark: hexRGB("26231F"), bg: hexRGB("EDE7DA") },
            background: false, depth: false, extend: true, overlap: 0, accentMode: null, maxWords: 3, endHold: 1.0, tweak: {}, start: null };
    }
    TF.selfTest = function () {
        var comp = app.project.items.addComp("TF_selftest_tmp", 1920, 1080, 1, 30, 60), rep = [], c, o, res, t0, ok = 0, i, an, nk, tot = 0, good, combos = [], lk = TF.looks(), a, l, nm;
        var lines = ["Ever bought {something}", "then found it", "{$500} cheaper a week {later?}", "we've all", "&1.04 {been there.}"];
        for (i = 0; i < lk.length; i++) combos.push({ name: "look " + lk[i].name, sel: { look: lk[i].key } });
        for (a = 0; a < ARRIVE.length; a++) { l = a % LEAVE.length; combos.push({ name: ARRIVE[a].name + " > " + LEAVE[l].name + " : " + COLOURS[a % COLOURS.length].name, sel: { arrive: ARRIVE[a].key, leave: LEAVE[l].key, colour: COLOURS[a % COLOURS.length].key } }); }
        for (l = 0; l < LEAVE.length; l++) combos.push({ name: "Rise > " + LEAVE[l].name, sel: { arrive: "rise", leave: LEAVE[l].key, colour: "gradient" } });
        try {
            for (c = 0; c < combos.length; c++) {
                while (comp.numLayers > 0) comp.layer(1).remove();
                o = defaultOpts(); o.start = 0;
                t0 = now();
                try { res = TF.buildSequence(comp, lines, combos[c].sel, o); }
                catch (e) { tot++; rep.push("FAIL " + combos[c].name + ": " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); continue; }
                nk = 0;
                for (i = 0; i < res.layers.length; i++) { an = res.layers[i].property("ADBE Text Properties").property("ADBE Text Animators"); nk += an.numProperties; }
                tot++;
                good = res.warnings.length === 0 && nk >= res.layers.length * 2;
                if (good) ok++;
                rep.push((good ? "PASS " : "FAIL ") + combos[c].name + "  " + (now() - t0) + " ms" + (res.warnings.length ? "\n   refused: " + res.warnings.slice(0, 3).join(" | ") : ""));
            }
        } finally { comp.remove(); }
        rep.push(""); rep.push(ok + " / " + tot + " looks built cleanly. Temporary comp removed.");
        return rep.join("\n");
    };

    // gradient position (0..1 along each accent run) per letter, -1 for letters outside accent runs
    TF.gradPos = function (mk, flags) {
        var r = [], w, k, c0, c1, run;
        for (w = 0; w < mk.words.length; w++) {
            run = flags[w] ? runOf(mk, flags, w) : null;
            for (k = 0; k <= mk.words[w].c1 - mk.words[w].c0; k++) {
                if (!run) r.push(-1); else r.push(run.c1 > run.c0 ? (mk.words[w].c0 + k - run.c0) / (run.c1 - run.c0) : 0);
            }
        }
        return r;
    };
    function runOf(mk, flags, w) {
        var a = w, b = w;
        while (a > 0 && flags[a - 1]) a--;
        while (b < flags.length - 1 && flags[b + 1]) b++;
        return { c0: mk.words[a].c0, c1: mk.words[b].c1 };
    }
    function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 1]; }


    // ================================================================== this animation only
    // "Demand for Chinese products across Africa continues to grow every year"
    // Five layers, at most three words each, one after another (never two phrases on screen together).
    // All layers: same font and size, flat 2D (no camera), 100 % scale while they hold, horizontally centred,
    // and sitting on ONE shared baseline (anchor at the middle of the capital height, not of each layer's box,
    // so descenders like the p in "products" cannot shift a line up or down).
    var LINES = [
        { text: "Demand for",           sel: { look: "rise" } },
        { text: "{Chinese products}",   sel: { look: "throw" } },
        { text: "across Africa",        sel: { arrive: "slider", leave: "smear", colour: "wave" } },
        { text: "continues to grow",    sel: { arrive: "slideup", leave: "fade", colour: "dark" } },
        { text: "every year.",          sel: { look: "push" }, hold: 1.0 }
    ];
    var SAME = { depth: 0, drift: 0, tilt: 0, endScale: 100, grow: 0, push: 0 };

    function run() {
        var comp = app.project.activeItem, o, i, S, k, res, t, layers = [], warns = [], ref, rr, capMid, L, ap, r0, size;
        if (!isComp(comp)) { alert("Open the composition first (click in its timeline), then run this script again."); return; }
        o = defaultOpts(); o.background = true; o.overlap = 0; o.depth = false;
        size = o.size * comp.height / 1080;
        app.beginUndoGroup("Demand for Chinese products");
        try {
            TF.ensureBg(comp, o);
            // shared baseline: measure the capital height once
            ref = makeTextLayer(comp, "HE", o, size); rr = ref.sourceRectAtTime(0, false); capMid = rr.top + rr.height / 2; ref.remove();
            t = comp.time;
            for (i = 0; i < LINES.length; i++) {
                S = TF.compose(LINES[i].sel);
                for (k in SAME) S[k] = SAME[k];
                if (LINES[i].hold !== undefined) S.hold = LINES[i].hold;
                S.settle = S.startScale !== 100 ? 1 : 0;
                o.forceEnd = null;
                res = TF.buildPhrase(comp, LINES[i].text, S, o, t);
                L = res.layer; warns = warns.concat(res.warnings);
                // centre on the comp, baseline on the shared line
                r0 = L.sourceRectAtTime(L.inPoint + res.T.enterD + 0.01, false);
                ap = L.property("ADBE Transform Group").property("ADBE Anchor Point");
                ap.setValue([r0.left + r0.width / 2, capMid]);
                if (L.property("ADBE Transform Group").property("ADBE Position").numKeys === 0)
                    L.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
                layers.push(L);
                t = L.outPoint;
            }
            if (comp.duration < t + 0.5) comp.duration = t + 0.5;
            for (i = 1; i <= comp.numLayers; i++) if (comp.layer(i).name === "TF Background") { try { comp.layer(i).outPoint = comp.duration; } catch (e2) { } }
        } catch (e) {
            alert("Something went wrong: " + e.toString() + (e.line ? " (line " + e.line + ")" : ""));
        } finally { app.endUndoGroup(); }
        if (warns.length) alert("After Effects refused part of the animation. Please send me this text:\n\n" + warns.join("\n"));
    }
    run();
})(this);
