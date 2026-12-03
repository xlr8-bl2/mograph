/*
 TextFlow 1.0 - fast kinetic-text sequencer for After Effects 2020 (v17.0)+
 Install: copy to  Scripts/ScriptUI Panels/TextFlow.jsx  -> Window > TextFlow.jsx

 What it does
  Type phrases (one per line), pick a preset, press Build. You get one text layer per phrase,
  laid out in time, each animated with:
    * per-character / word / line / whole-phrase blur-in, rise and scale-in (staggered)
    * accent colour -> dark colour switch, with an optional left-to-right accent gradient
    * a "camera throw": the phrase starts big and near the camera, settles, then drifts away
      and exits shrinking, blurring and fading (2D scale, or real camera depth in 3D)
    * letter-by-letter typewriter, big close-up slides with horizontal blur streaks, line fades
  Everything lives on the layer as Effect Controls ("TF ..."), so it is fully editable and
  keyframable afterwards. Trim a layer's in/out points to retime it - the entrance is anchored
  to the in point and the exit to the out point.

 Markup in the text box:
    {accent words}      words wrapped in braces get the accent colour (and never switch to dark)
    //                  line break inside a phrase
    @key phrase text    use a different preset for just that line (keys: see preset list)

 Technique: text animators with Expression Selectors (no "Based On" dependency: words / letters /
 lines are worked out inside the expression), one Expression per property, no effects, no
 pre-comps - light enough for slow machines. Plain ES3 ExtendScript; the expressions avoid ES6.
*/
(function (thisObj) {

    var TF = {};
    var TITLE = "TextFlow";
    var SETTINGS = "TextFlow";

    // ------------------------------------------------------------------ utils
    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function now() { return new Date().getTime(); }
    function hex(h, d) {
        h = String(h || "").replace(/[^0-9a-fA-F]/g, "");
        if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
        if (h.length !== 6) h = d || "FFFFFF";
        return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255, 1];
    }
    function parade(L) { return L.property("ADBE Effect Parade"); }
    function isComp(c) { return c && (c instanceof CompItem); }
    function isText(L) { return L && (L instanceof TextLayer); }

    // ---------------------------------------------------------- control table
    // name, kind (s slider, c checkbox, col colour), default
    var CTRL = [
        ["TF Unit", "s", 2],            // 1 letters, 2 words, 3 lines, 4 whole phrase
        ["TF Order", "s", 1],           // 1 forward, 2 reverse, 3 centre-out, 4 random
        ["TF Seed", "s", 1],
        ["TF Stagger", "s", 0.13],      // seconds between units
        ["TF Ramp", "s", 0.28],         // seconds each unit takes to fully enter
        ["TF Ease", "s", 3],            // 1 linear ... 5 very soft landing
        ["TF In Blur X", "s", 18],
        ["TF In Blur Y", "s", 18],
        ["TF In Rise", "s", 36],        // px the unit rises from
        ["TF In Scale", "s", 100],      // % scale the unit starts from
        ["TF Exit Dur", "s", 0.17],
        ["TF Exit Stagger", "s", 0],
        ["TF Out Blur X", "s", 20],
        ["TF Out Blur Y", "s", 8],
        ["TF Out Rise", "s", 0],
        ["TF Out Scale", "s", 90],
        ["TF Color Switch", "c", 1],    // accent -> dark
        ["TF Switch Delay", "s", 0.15],
        ["TF Switch Dur", "s", 0.32],
        ["TF Accent Stays", "c", 1],    // braced words never switch
        ["TF Gradient", "c", 1],        // accent A -> B across the accent span
        ["TF Accent A", "col", [0.122, 0.373, 0.839, 1]],
        ["TF Accent B", "col", [0.220, 0.725, 0.831, 1]],
        ["TF Dark", "col", [0.149, 0.137, 0.122, 1]],
        ["TF Accent Mask 1", "s", 0],   // word bits 0-15 (managed by the builder)
        ["TF Accent Mask 2", "s", 0],   // word bits 16-31
        ["TF Layer In", "s", 0.14],     // whole-layer entrance seconds
        ["TF Layer Out", "s", 0.17],    // whole-layer exit seconds
        ["TF Layer Ease", "s", 3],
        ["TF Start Scale", "s", 100],   // % at the in point (>100 = near the camera)
        ["TF End Scale", "s", 86],      // % reached by the end of the drift (<100 = away)
        ["TF Exit Scale", "s", 80],     // % at the out point
        ["TF Drift Ease", "s", 1.3],
        ["TF Drift X", "s", 0],         // px travelled over the layer's life
        ["TF Drift Y", "s", 0],
        ["TF 3D Depth", "c", 0]         // use camera depth (Z) instead of 2D scale for the throw
    ];
    var CKIND = { s: "ADBE Slider Control", c: "ADBE Checkbox Control", col: "ADBE Color Control" };

    // ----------------------------------------------------------------- presets
    // Measured from the reference video (30 fps): word stagger ~0.13 s, phrase entrance ~0.13 s from
    // ~136% size + blur, steady drift to ~65%, exit ~0.17 s, letters ~0.07 s each, colour switch
    // ~0.3 s after a word lands. Blur / rise values are for a 1080p comp and scale with height.
    var PRESETS = [
        { key: "rise", name: "Words Rise (blue to dark)", hold: 0.35, accent: "marked", size: 1,
          ctl: { "TF Unit": 2, "TF Stagger": 0.13, "TF Ramp": 0.28, "TF In Blur X": 18, "TF In Blur Y": 18, "TF In Rise": 36,
                 "TF Exit Dur": 0.17, "TF Out Blur X": 20, "TF Out Blur Y": 8, "TF Out Scale": 90,
                 "TF Color Switch": 1, "TF Switch Delay": 0.15, "TF Switch Dur": 0.32, "TF Gradient": 1,
                 "TF Layer In": 0.01, "TF Layer Out": 0.17, "TF Start Scale": 100, "TF End Scale": 88, "TF Exit Scale": 82 } },
        { key: "throw", name: "Camera Throw (near to far)", hold: 0.8, accent: "all", size: 1,
          ctl: { "TF Unit": 4, "TF Stagger": 0, "TF Ramp": 0.13, "TF In Blur X": 22, "TF In Blur Y": 22, "TF In Rise": 0,
                 "TF Exit Dur": 0.17, "TF Out Blur X": 24, "TF Out Blur Y": 12, "TF Out Scale": 100,
                 "TF Color Switch": 0, "TF Gradient": 1,
                 "TF Layer In": 0.13, "TF Layer Out": 0.17, "TF Start Scale": 136, "TF End Scale": 66, "TF Exit Scale": 55, "TF Drift Ease": 1.3 } },
        { key: "type", name: "Typewriter (letters)", hold: 0.9, accent: "marked", size: 1,
          ctl: { "TF Unit": 1, "TF Stagger": 0.07, "TF Ramp": 0.12, "TF Ease": 2, "TF In Blur X": 8, "TF In Blur Y": 8, "TF In Rise": 0,
                 "TF Exit Dur": 0.15, "TF Out Blur X": 14, "TF Out Blur Y": 6, "TF Out Scale": 96,
                 "TF Color Switch": 0, "TF Gradient": 1,
                 "TF Layer In": 0.01, "TF Layer Out": 0.15, "TF Start Scale": 100, "TF End Scale": 94, "TF Exit Scale": 90 } },
        { key: "wthrow", name: "Words Throw (word rise + camera throw)", hold: 0.7, accent: "all", size: 1,
          ctl: { "TF Unit": 2, "TF Stagger": 0.1, "TF Ramp": 0.22, "TF In Blur X": 16, "TF In Blur Y": 16, "TF In Rise": 24,
                 "TF Exit Dur": 0.17, "TF Out Blur X": 22, "TF Out Blur Y": 10, "TF Out Scale": 100,
                 "TF Color Switch": 0, "TF Gradient": 1,
                 "TF Layer In": 0.3, "TF Layer Out": 0.17, "TF Start Scale": 122, "TF End Scale": 70, "TF Exit Scale": 60 } },
        { key: "slide", name: "Big Slide (close-up, streak exit)", hold: 1.1, accent: "marked", size: 2.3,
          ctl: { "TF Unit": 2, "TF Stagger": 0.08, "TF Ramp": 0.3, "TF In Blur X": 30, "TF In Blur Y": 4, "TF In Rise": 0,
                 "TF Exit Dur": 0.22, "TF Out Blur X": 60, "TF Out Blur Y": 0, "TF Out Scale": 100,
                 "TF Color Switch": 1, "TF Switch Delay": 0.1, "TF Switch Dur": 0.25, "TF Gradient": 0,
                 "TF Layer In": 0.01, "TF Layer Out": 0.2, "TF Start Scale": 100, "TF End Scale": 100, "TF Exit Scale": 100,
                 "TF Drift X": -140 } },
        { key: "logo", name: "Logo Reveal (big letters)", hold: 1.6, accent: "none", size: 2,
          ctl: { "TF Unit": 1, "TF Stagger": 0.09, "TF Ramp": 0.22, "TF Ease": 2, "TF In Blur X": 12, "TF In Blur Y": 12, "TF In Rise": 0,
                 "TF Exit Dur": 0.2, "TF Out Blur X": 10, "TF Out Blur Y": 10, "TF Out Scale": 100,
                 "TF Color Switch": 0, "TF Gradient": 0,
                 "TF Layer In": 0.01, "TF Layer Out": 0.2, "TF Start Scale": 100, "TF End Scale": 100, "TF Exit Scale": 100 } },
        { key: "lines", name: "Line Fade (subtitle lines)", hold: 1.2, accent: "marked", size: 0.55,
          ctl: { "TF Unit": 3, "TF Stagger": 0.25, "TF Ramp": 0.5, "TF In Blur X": 10, "TF In Blur Y": 10, "TF In Rise": 30,
                 "TF Exit Dur": 0.3, "TF Exit Stagger": 0.1, "TF Out Blur X": 8, "TF Out Blur Y": 8, "TF Out Scale": 100,
                 "TF Color Switch": 0, "TF Gradient": 0,
                 "TF Layer In": 0.01, "TF Layer Out": 0.3, "TF Start Scale": 100, "TF End Scale": 100, "TF Exit Scale": 100 } },
        { key: "pop", name: "Pop (whole phrase)", hold: 0.9, accent: "marked", size: 1,
          ctl: { "TF Unit": 4, "TF Stagger": 0, "TF Ramp": 0.25, "TF In Blur X": 12, "TF In Blur Y": 12, "TF In Rise": 20, "TF In Scale": 90,
                 "TF Exit Dur": 0.2, "TF Out Blur X": 10, "TF Out Blur Y": 10, "TF Out Scale": 90,
                 "TF Color Switch": 0, "TF Gradient": 0,
                 "TF Layer In": 0.01, "TF Layer Out": 0.2, "TF Start Scale": 100, "TF End Scale": 100, "TF Exit Scale": 100 } }
    ];

    // user presets (stored with app.settings)
    function loadUserPresets() {
        var out = [], names = "", arr, i, raw, parts, p, j, kv, ctl;
        try { if (app.settings.haveSetting(SETTINGS, "userPresets")) names = app.settings.getSetting(SETTINGS, "userPresets"); } catch (e) { }
        arr = names ? names.split("|") : [];
        for (i = 0; i < arr.length; i++) {
            if (!arr[i]) continue;
            try {
                raw = app.settings.getSetting(SETTINGS, "p_" + arr[i]);
                parts = raw.split(";"); p = { key: "u" + i, name: arr[i], hold: 0.8, accent: "marked", size: 1, ctl: {}, user: true };
                for (j = 0; j < parts.length; j++) {
                    kv = parts[j].split("=");
                    if (kv.length < 2) continue;
                    if (kv[0] === "hold") p.hold = num(kv[1], 0.8);
                    else if (kv[0] === "accent") p.accent = kv[1];
                    else if (kv[0] === "size") p.size = num(kv[1], 1);
                    else p.ctl[kv[0]] = num(kv[1], 0);
                }
                out.push(p);
            } catch (e2) { }
        }
        return out;
    }
    function saveUserPreset(p) {
        var k, s = ["hold=" + p.hold, "accent=" + p.accent, "size=" + p.size], names = "", arr, i, found = false;
        for (k in p.ctl) s.push(k + "=" + p.ctl[k]);
        app.settings.saveSetting(SETTINGS, "p_" + p.name, s.join(";"));
        try { if (app.settings.haveSetting(SETTINGS, "userPresets")) names = app.settings.getSetting(SETTINGS, "userPresets"); } catch (e) { }
        arr = names ? names.split("|") : [];
        for (i = 0; i < arr.length; i++) if (arr[i] === p.name) found = true;
        if (!found) arr.push(p.name);
        app.settings.saveSetting(SETTINGS, "userPresets", arr.join("|"));
    }
    function allPresets() { return PRESETS.concat(loadUserPresets()); }
    function findPreset(list, key) {
        var i;
        for (i = 0; i < list.length; i++) if (list[i].key === key || list[i].name === key) return list[i];
        return null;
    }

    // ------------------------------------------------------------- expressions
    // Shared prelude for expression selectors: works out which unit (letter / word / line / phrase)
    // the current character belongs to, accent flag and gradient position.
    var SEL_PRE = [
        'var L_=thisLayer;function P(n){return L_.effect(n)(1).value}',
        'function eo(x,p){x=clamp(x,0,1);return 1-Math.pow(1-x,p)}',
        'function ei(x,p){x=clamp(x,0,1);return Math.pow(x,p)}',
        'var S=String(text.sourceText.value),n=S.length,ci=textIndex-1,m1=P("TF Accent Mask 1"),m2=P("TF Accent Mask 2"),',
        'W=0,C=0,Ln=0,wi=0,cx=0,li=0,inW=false,aMin=1e9,aMax=-1,isA=false,k,c,nl,sp,ac;',
        'for(k=0;k<n;k++){c=S.charAt(k);nl=(c=="\\r"||c=="\\n");sp=nl||c==" "||c=="\\t";',
        'if(nl){if(k<ci)li++;Ln++;inW=false;continue}if(sp){inW=false;continue}',
        'if(!inW){W++;inW=true}',
        'ac=W-1<16?Math.floor(m1/Math.pow(2,W-1))%2==1:Math.floor(m2/Math.pow(2,W-17))%2==1;',
        'if(k==ci){wi=W-1;cx=C;isA=ac}if(ac){if(k<aMin)aMin=k;if(k>aMax)aMax=k}C++}Ln++;',
        'var un=Math.round(P("TF Unit")),U=Math.max(1,un==1?C:(un==2?W:(un==3?Ln:1))),u=un==1?cx:(un==2?wi:(un==3?li:0)),',
        'od=Math.round(P("TF Order")),r=u;',
        'if(od==2)r=U-1-u;else if(od==3)r=Math.abs(u-(U-1)/2)*2;else if(od==4){seedRandom(P("TF Seed")+u,true);r=random(0,U-1)}',
        'var ease=Math.max(.2,P("TF Ease")),tin=time-L_.inPoint,ramp=Math.max(.001,P("TF Ramp")),off=r*P("TF Stagger"),pe=clamp((tin-off)/ramp,0,1),',
        'exD=Math.max(.001,P("TF Exit Dur")),exO=(U-1-r)*P("TF Exit Stagger"),px=clamp((time-(L_.outPoint-exD-exO))/exD,0,1);'
    ].join("");

    var SEL_TAIL = {
        base: '100',
        grad: 'P("TF Gradient")&&isA&&aMax>aMin?100*clamp((ci-aMin)/(aMax-aMin),0,1):0',
        dark: 'var ps=clamp((tin-off-P("TF Switch Delay"))/Math.max(.001,P("TF Switch Dur")),0,1);ps=ps*ps*(3-2*ps);(isA&&P("TF Accent Stays"))?0:100*(P("TF Color Switch")?ps:1)',
        enter: '100*(1-eo(pe,ease))',
        exit: '100*ei(px,ease)'
    };
    TF.selectorExpr = function (which) { return SEL_PRE + SEL_TAIL[which]; };

    var LAYER_PRE = [
        'var L_=thisLayer;function P(n){return L_.effect(n)(1).value}',
        'function eo(x,p){x=clamp(x,0,1);return 1-Math.pow(1-x,p)}function ei(x,p){x=clamp(x,0,1);return Math.pow(x,p)}',
        'var tin=time-L_.inPoint,tout=L_.outPoint-time,life=Math.max(.001,L_.outPoint-L_.inPoint),',
        'ed=Math.max(.001,P("TF Layer In")),xd=Math.max(.001,P("TF Layer Out")),pe=Math.max(.2,P("TF Layer Ease")),',
        's0=P("TF Start Scale"),s1=P("TF End Scale"),s2=P("TF Exit Scale"),de=Math.max(.2,P("TF Drift Ease")),s;',
        'var dp=Math.pow(clamp((tin-ed)/Math.max(.001,life-ed-xd),0,1),de);',
        'if(tin<ed)s=lerp(eo(tin/ed,pe),s0,100);else if(tout>xd)s=lerp(dp,100,s1);else s=lerp(ei(1-tout/xd,pe),s1,s2);',
        'var dz=P("TF 3D Depth")&&value.length==3;'
    ].join("");
    TF.scaleExpr = LAYER_PRE + 'dz?value:mul(value,s/100)';
    TF.positionExpr = LAYER_PRE +
        'var q=clamp(tin/life,0,1),dx=P("TF Drift X")*q,dy=P("TF Drift Y")*q,zm=thisComp.width*50/36;' +
        'try{zm=thisComp.activeCamera.cameraOption.zoom}catch(err){}' +
        'var p=value.length==3?add(value,[dx,dy,dz?zm*(100/s-1):0]):add(value,[dx,dy]);p';

    // ------------------------------------------------------------ build pieces
    function addCtl(L, name, kind, def) {
        var f = parade(L).addProperty(CKIND[kind]);
        f.name = name;
        f.property(1).setValue(def);
        return f;
    }
    function setCtl(L, name, v) {
        var f = parade(L).property(name);
        if (f) f.property(1).setValue(v);
    }
    function getCtl(L, name) {
        var f = parade(L).property(name);
        return f ? f.property(1).value : null;
    }

    function ensureControls(L) {
        var i, c;
        for (i = 0; i < CTRL.length; i++) {
            c = CTRL[i];
            if (!parade(L).property(c[0])) addCtl(L, c[0], c[1], c[2]);
        }
    }

    // text animators; returns {made: n, warnings: []}
    function addAnimator(L, name, amountExpr, props) {
        var A, sels, sel, i, pg, p, k, warn = [];
        A = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
        A.name = name;
        sels = A.property("ADBE Text Selectors");
        sel = sels.addProperty("ADBE Text Expressible Selector");
        sel.property("ADBE Text Expressible Amount").expression = amountExpr;
        for (i = sels.numProperties; i >= 1; i--) {        // drop the default Range Selector
            try { if (sels.property(i).matchName !== "ADBE Text Expressible Selector") sels.property(i).remove(); } catch (e) { warn.push("selector cleanup: " + e); }
        }
        pg = A.property("ADBE Text Animator Properties");
        for (k = 0; k < props.length; k++) {
            try {
                p = pg.addProperty(props[k][0]);
                if (props[k][1] !== undefined && props[k][1] !== null) p.setValue(props[k][1]);
                if (props[k][2]) p.expression = props[k][2];
            } catch (e2) { warn.push(props[k][0] + ": " + e2); }
        }
        return warn;
    }

    function addAnimators(L, kScale) {
        var warn = [], w;
        var fillA = 'effect("TF Accent A")(1)', fillB = 'effect("TF Accent B")(1)', fillD = 'effect("TF Dark")(1)';
        w = addAnimator(L, "TF Base Color", TF.selectorExpr("base"), [["ADBE Text Fill Color", [0.12, 0.37, 0.84], fillA]]); warn = warn.concat(w);
        w = addAnimator(L, "TF Gradient", TF.selectorExpr("grad"), [["ADBE Text Fill Color", [0.22, 0.72, 0.83], fillB]]); warn = warn.concat(w);
        w = addAnimator(L, "TF Color Switch", TF.selectorExpr("dark"), [["ADBE Text Fill Color", [0.15, 0.14, 0.12], fillD]]); warn = warn.concat(w);
        w = addAnimator(L, "TF Enter", TF.selectorExpr("enter"), [
            ["ADBE Text Opacity", 0],
            ["ADBE Text Position 3D", [0, 0, 0], '[0,effect("TF In Rise")(1),0]'],
            ["ADBE Text Scale 3D", [100, 100, 100], 'var s=effect("TF In Scale")(1);[s,s,s]'],
            ["ADBE Text Blur", [0, 0], '[effect("TF In Blur X")(1),effect("TF In Blur Y")(1)]']
        ]); warn = warn.concat(w);
        w = addAnimator(L, "TF Exit", TF.selectorExpr("exit"), [
            ["ADBE Text Opacity", 0],
            ["ADBE Text Position 3D", [0, 0, 0], '[0,-effect("TF Out Rise")(1),0]'],
            ["ADBE Text Scale 3D", [100, 100, 100], 'var s=effect("TF Out Scale")(1);[s,s,s]'],
            ["ADBE Text Blur", [0, 0], '[effect("TF Out Blur X")(1),effect("TF Out Blur Y")(1)]']
        ]); warn = warn.concat(w);
        return warn;
    }

    function removeTF(L) {
        var an = L.property("ADBE Text Properties").property("ADBE Text Animators"), i, p = parade(L);
        for (i = an.numProperties; i >= 1; i--) { if (an.property(i).name.indexOf("TF ") === 0) an.property(i).remove(); }
        for (i = p.numProperties; i >= 1; i--) { if (p.property(i).name.indexOf("TF ") === 0) p.property(i).remove(); }
    }

    // markup: "{accent} plain" -> {text, mask1, mask2, hasAccent}
    TF.parseMarkup = function (s) {
        var out = "", words = [], depth = 0, i, ch, cur = "", curAcc = false, accOfWord = [], wcount = 0, m1 = 0, m2 = 0, hasAcc = false, inWord = false, wordAcc = false;
        s = String(s).replace(/\s*\/\/\s*/g, "\r");
        for (i = 0; i < s.length; i++) {
            ch = s.charAt(i);
            if (ch === "{") { depth++; continue; }
            if (ch === "}") { if (depth > 0) depth--; continue; }
            out += ch;
            if (ch === " " || ch === "\r" || ch === "\n" || ch === "\t") {
                if (inWord) { accOfWord.push(wordAcc); inWord = false; }
            } else {
                if (!inWord) { inWord = true; wordAcc = false; }
                if (depth > 0) wordAcc = true;
            }
        }
        if (inWord) accOfWord.push(wordAcc);
        for (i = 0; i < accOfWord.length && i < 32; i++) {
            if (accOfWord[i]) { hasAcc = true; if (i < 16) m1 += Math.pow(2, i); else m2 += Math.pow(2, i - 16); }
        }
        return { text: out, mask1: m1, mask2: m2, hasAccent: hasAcc, words: accOfWord.length };
    };

    function countUnits(text, unit) {
        var i, c = 0, w = 0, l = 1, inW = false, ch;
        for (i = 0; i < text.length; i++) {
            ch = text.charAt(i);
            if (ch === "\r" || ch === "\n") { l++; inW = false; continue; }
            if (ch === " " || ch === "\t") { inW = false; continue; }
            c++; if (!inW) { w++; inW = true; }
        }
        return unit === 1 ? Math.max(1, c) : (unit === 2 ? Math.max(1, w) : (unit === 3 ? l : 1));
    }

    function makeTextLayer(comp, text, o) {
        var L = comp.layers.addText(text), tp = L.property("ADBE Text Properties").property("ADBE Text Document"), td = tp.value, r, anc;
        td.resetCharStyle();
        td.applyFill = true;
        td.fillColor = [0.12, 0.37, 0.84];
        td.applyStroke = false;
        try { td.font = o.font; } catch (e) { }
        td.fontSize = o.size;
        td.justification = ParagraphJustification.CENTER_JUSTIFY;
        try { td.tracking = o.tracking; } catch (e2) { }
        td.text = text;
        tp.setValue(td);
        r = L.sourceRectAtTime(0, false);
        anc = [r.left + r.width / 2, r.top + r.height / 2];
        L.property("ADBE Transform Group").property("ADBE Anchor Point").setValue(anc);
        L.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2 + (o.yOffset || 0)]);
        return L;
    }

    function ensureCamera(comp) {
        var i, L, cam, zoom;
        for (i = 1; i <= comp.numLayers; i++) { L = comp.layer(i); if (L instanceof CameraLayer) return L; }
        zoom = comp.width * 50 / 36;
        cam = comp.layers.addCamera("TF Camera", [comp.width / 2, comp.height / 2]);
        try { cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(zoom); } catch (e) { }
        try { cam.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2, -zoom]); } catch (e2) { }
        return cam;
    }

    // apply a preset's control values (+ panel overrides) to one text layer
    function applyPresetValues(L, preset, o, markup, accentMode) {
        var k, v, kh = o.kScale || 1, mask1 = 0, mask2 = 0, mode = accentMode || preset.accent;
        ensureControls(L);
        for (k in preset.ctl) {
            v = preset.ctl[k];
            if (k.indexOf("Blur") > 0 || k === "TF In Rise" || k === "TF Out Rise" || k === "TF Drift X" || k === "TF Drift Y") v = v * kh;
            setCtl(L, k, v);
        }
        if (o.ctl) { for (k in o.ctl) { if (o.ctl[k] !== null && o.ctl[k] !== undefined) setCtl(L, k, o.ctl[k]); } }
        setCtl(L, "TF Accent A", o.accentA); setCtl(L, "TF Accent B", o.accentB); setCtl(L, "TF Dark", o.dark);
        if (mode === "all") { mask1 = 65535; mask2 = 65535; }
        else if (mode === "marked" && markup) { mask1 = markup.mask1; mask2 = markup.mask2; }
        setCtl(L, "TF Accent Mask 1", mask1); setCtl(L, "TF Accent Mask 2", mask2);
        setCtl(L, "TF 3D Depth", o.depth ? 1 : 0);
        if (preset.accent === "none" && mode !== "marked" && mode !== "all") { setCtl(L, "TF Accent Mask 1", 0); setCtl(L, "TF Accent Mask 2", 0); }
    }

    function layerLife(preset, o, U) {
        var c = preset.ctl, d = o.ctl || {};
        function g(name, dv) { return (d[name] !== null && d[name] !== undefined) ? d[name] : (c[name] !== undefined ? c[name] : dv); }
        var stag = g("TF Stagger", 0.13), ramp = g("TF Ramp", 0.28), ex = g("TF Exit Dur", 0.17), exs = g("TF Exit Stagger", 0);
        var enterTotal = (U - 1) * stag + ramp, exitTotal = ex + (U - 1) * exs;
        var hold = (o.hold !== null && o.hold !== undefined) ? o.hold : preset.hold;
        return { enter: enterTotal, exit: exitTotal, hold: hold, life: enterTotal + hold + exitTotal };
    }

    // ---- public: build one phrase layer
    TF.buildPhrase = function (comp, rawText, preset, o, start) {
        var mk = TF.parseMarkup(rawText), text = mk.text, L, U, life, warn, unit, t;
        if (o.glyph) { text += " " + o.glyph; mk = TF.parseMarkup(rawText + " {" + o.glyph + "}"); text = mk.text; }
        L = makeTextLayer(comp, text, o);
        ensureControls(L);
        applyPresetValues(L, preset, o, mk, o.accentMode);
        unit = Math.round(getCtl(L, "TF Unit"));
        U = countUnits(text, unit);
        life = layerLife(preset, o, U);
        L.startTime = start;
        L.inPoint = start;
        L.outPoint = start + life.life;
        warn = addAnimators(L, o.kScale || 1);
        L.property("ADBE Transform Group").property("ADBE Scale").expression = TF.scaleExpr;
        L.property("ADBE Transform Group").property("ADBE Position").expression = TF.positionExpr;
        if (o.depth) L.threeDLayer = true;
        L.name = (rawText.replace(/[{}]/g, "").replace(/\s*\/\/\s*/g, " ")).substr(0, 40);
        return { layer: L, life: life, warnings: warn };
    };

    // ---- public: build the whole sequence from lines
    TF.buildSequence = function (comp, lines, basePreset, o) {
        var i, line, key, pr, cursor, res, out = [], warns = [], list = allPresets(), m, nonEmpty = [];
        o.kScale = comp.height / 1080;
        o.size = (o.size || 90) * basePreset.size;
        cursor = (o.start !== undefined && o.start !== null) ? o.start : comp.time;
        if (o.depth) ensureCamera(comp);
        if (o.background) {
            var bg = comp.layers.addSolid([o.bg[0], o.bg[1], o.bg[2]], "TF Background", comp.width, comp.height, comp.pixelAspect);
            bg.moveToEnd();
            o.bgLayer = bg;
        }
        for (i = 0; i < lines.length; i++) { if (String(lines[i]).replace(/\s/g, "") !== "") nonEmpty.push(lines[i]); }
        for (i = 0; i < nonEmpty.length; i++) {
            line = nonEmpty[i]; pr = basePreset;
            m = line.match(/^\s*@(\S+)\s+([\s\S]*)$/);
            if (m) { var p2 = findPreset(list, m[1]); if (p2) { pr = p2; line = m[2]; } }
            var oo = {}, k; for (k in o) oo[k] = o[k];
            oo.size = (o.size / basePreset.size) * pr.size;
            res = TF.buildPhrase(comp, line, pr, oo, cursor);
            out.push(res.layer);
            warns = warns.concat(res.warnings);
            cursor += res.life.life - num(o.overlap, 0);
        }
        var endT = cursor + num(o.overlap, 0);
        if (o.extend && comp.duration < endT + 0.5) comp.duration = endT + 0.5;
        if (o.bgLayer) { o.bgLayer.outPoint = comp.duration; }
        return { layers: out, warnings: warns, end: endT };
    };

    // ---- convert selected text layers
    TF.convertLayer = function (comp, L, preset, o) {
        var txt = String(L.property("ADBE Text Properties").property("ADBE Text Document").value.text), U, unit, life, warn, mk;
        o.kScale = comp.height / 1080;
        removeTF(L);
        mk = TF.parseMarkup(txt);
        applyPresetValues(L, preset, o, mk, o.accentMode);
        unit = Math.round(getCtl(L, "TF Unit"));
        U = countUnits(txt, unit);
        life = layerLife(preset, o, U);
        if (L.outPoint - L.inPoint < 0.2) { L.outPoint = L.inPoint + life.life; }
        warn = addAnimators(L, o.kScale);
        L.property("ADBE Transform Group").property("ADBE Scale").expression = TF.scaleExpr;
        L.property("ADBE Transform Group").property("ADBE Position").expression = TF.positionExpr;
        if (o.depth) { L.threeDLayer = true; ensureCamera(comp); }
        return warn;
    };

    // ---- capture a preset from a layer's current controls
    TF.capturePreset = function (L, name) {
        var p = { key: "u", name: name, hold: Math.max(0.2, L.outPoint - L.inPoint), accent: "marked", size: 1, ctl: {}, user: true }, i, c, v;
        for (i = 0; i < CTRL.length; i++) {
            c = CTRL[i];
            if (c[1] !== "s" && c[1] !== "c") continue;
            if (c[0].indexOf("Accent Mask") > 0) continue;
            v = getCtl(L, c[0]);
            if (v !== null) p.ctl[c[0]] = v;
        }
        // convert whole life to a hold (life minus entrance and exit)
        var U = countUnits(String(L.property("ADBE Text Properties").property("ADBE Text Document").value.text), Math.round(p.ctl["TF Unit"] || 2));
        var enter = (U - 1) * (p.ctl["TF Stagger"] || 0) + (p.ctl["TF Ramp"] || 0), exit = (p.ctl["TF Exit Dur"] || 0) + (U - 1) * (p.ctl["TF Exit Stagger"] || 0);
        p.hold = Math.max(0.1, (L.outPoint - L.inPoint) - enter - exit);
        return p;
    };

    // ------------------------------------------------------- self-test / stress
    TF.selfTest = function () {
        var comp = app.project.items.addComp("TF_selftest_tmp", 1920, 1080, 1, 30, 30), rep = [], i, p, o, res, t0, bad, ok = 0, total = 0, L, ts, tv, k, tt;
        var phrases = ["Ever bought {something}", "then found it", "$500 cheaper a week {later?}", "We've all {been there.}", "Just smart shopping // {made simple.}"];
        try {
            for (p = 0; p < PRESETS.length; p++) {
                while (comp.numLayers > 0) comp.layer(1).remove();
                o = defaultOpts();
                o.extend = true; o.start = 0; o.depth = (p % 2 === 1);
                t0 = now();
                res = TF.buildSequence(comp, phrases, PRESETS[p], o);
                var tb = now() - t0;
                bad = 0;
                var msgs = res.warnings.length ? (" warnings: " + res.warnings.join(" | ")) : "";
                t0 = now();
                for (i = 0; i < res.layers.length; i++) {
                    L = res.layers[i];
                    var props = [L.property("ADBE Transform Group").property("ADBE Scale"), L.property("ADBE Transform Group").property("ADBE Position")];
                    var an = L.property("ADBE Text Properties").property("ADBE Text Animators"), a;
                    for (a = 1; a <= an.numProperties; a++) {
                        var sel = an.property(a).property("ADBE Text Selectors").property(1);
                        props.push(sel.property("ADBE Text Expressible Amount"));
                        var pp = an.property(a).property("ADBE Text Animator Properties");
                        for (k = 1; k <= pp.numProperties; k++) props.push(pp.property(k));
                    }
                    for (tt = 0; tt < 5; tt++) {
                        ts = L.inPoint + (L.outPoint - L.inPoint) * tt / 4;
                        for (k = 0; k < props.length; k++) {
                            try { tv = props[k].valueAtTime(Math.min(ts, L.outPoint - 0.001), false); } catch (e1) { bad++; continue; }
                            if (props[k].expressionError && props[k].expressionError !== "") { bad++; msgs += " [" + L.name + ": " + props[k].name + " -> " + props[k].expressionError + "]"; }
                        }
                    }
                }
                total++;
                if (bad === 0 && res.warnings.length === 0) ok++;
                rep.push((bad === 0 && res.warnings.length === 0 ? "PASS " : "FAIL ") + PRESETS[p].name + "  build " + tb + " ms, eval " + (now() - t0) + " ms" + (msgs.length > 400 ? msgs.substr(0, 400) + "..." : msgs));
            }
        } catch (e) {
            rep.push("ERROR " + e.toString() + (e.line ? " (line " + e.line + ")" : ""));
        } finally {
            comp.remove();
        }
        rep.push("");
        rep.push(ok + " / " + total + " presets passed. Temp comp removed.");
        return rep.join("\n");
    };

    // ----------------------------------------------------------------- panel
    function defaultOpts() {
        return {
            font: "ArialMT", size: 90, tracking: -20,
            dark: hex("26231F"), accentA: hex("1F5FD6"), accentB: hex("38B9D4"), bg: hex("EDE7DA"),
            background: false, depth: false, extend: true, overlap: 0.05,
            accentMode: null, glyph: "", hold: null, ctl: {}, start: null
        };
    }

    function buildUI(host) {
        var win = (host instanceof Panel) ? host : new Window("palette", TITLE + " 1.0", undefined, { resizeable: true });
        win.orientation = "column"; win.alignChildren = ["fill", "top"]; win.margins = 8; win.spacing = 5;
        var ui = {}, presets = allPresets(), i, names = [];

        function row(parent) { var g = parent.add("group"); g.orientation = "row"; g.alignChildren = ["left", "center"]; g.spacing = 4; return g; }
        function field(parent, label, def, w) {
            var g = row(parent); var l = g.add("statictext", undefined, label); l.preferredSize.width = 62;
            var e = g.add("edittext", undefined, def); e.preferredSize.width = w || 54; return e;
        }

        win.add("statictext", undefined, "Phrases (one per line)   {accent}   // line break   @key preset");
        ui.text = win.add("edittext", undefined, "Ever bought {something}\nthen found it\n$500 cheaper a week {later?}\nWe've all {been there.}\nJust smart shopping // {made simple.}", { multiline: true, scrollable: true });
        ui.text.preferredSize = [280, 96];

        var pr = row(win); pr.add("statictext", undefined, "Preset");
        for (i = 0; i < presets.length; i++) names.push(presets[i].name);
        ui.preset = pr.add("dropdownlist", undefined, names); ui.preset.selection = 0; ui.preset.preferredSize.width = 210;
        ui.saveP = pr.add("button", undefined, "Capture"); ui.saveP.preferredSize.width = 56;
        ui.keys = win.add("statictext", undefined, "keys: rise throw type wthrow slide logo lines pop");

        var g1 = row(win);
        ui.font = field(g1, "Font", "ArialMT", 84); ui.size = field(g1, "Size", "90", 38);
        var g2 = row(win);
        ui.track = field(g2, "Tracking", "-20", 38); ui.hold = field(g2, "Hold s", "", 38);
        var cp = win.add("panel", undefined, "Colours (hex)"); cp.alignChildren = ["fill", "top"];
        var c1 = row(cp); ui.dark = field(c1, "Dark", "26231F", 58); ui.bg = field(c1, "Backgr.", "EDE7DA", 58);
        var c2 = row(cp); ui.accA = field(c2, "Accent A", "1F5FD6", 58); ui.accB = field(c2, "Accent B", "38B9D4", 58);

        var op = win.add("panel", undefined, "Overrides (blank = preset)"); op.alignChildren = ["fill", "top"];
        var o1 = row(op); ui.stag = field(o1, "Stagger", "", 40); ui.ramp = field(o1, "Ramp", "", 40);
        var o2 = row(op); ui.exitd = field(o2, "Exit", "", 40); ui.overlap = field(o2, "Overlap", "0.05", 40);
        var o3 = row(op); ui.blur = field(o3, "In blur", "", 40); ui.rise = field(o3, "In rise", "", 40);
        var o4 = row(op); ui.s0 = field(o4, "Start %", "", 40); ui.s1 = field(o4, "End %", "", 40);
        var o5 = row(op); ui.s2 = field(o5, "Exit %", "", 40); ui.glyph = field(o5, "End glyph", "", 40);

        var cr = row(win);
        ui.accent = cr.add("dropdownlist", undefined, ["Accent: preset", "Accent: marked {}", "Accent: all", "Accent: none"]); ui.accent.selection = 0;
        ui.depth = cr.add("checkbox", undefined, "3D camera depth");
        var cr2 = row(win);
        ui.addBg = cr2.add("checkbox", undefined, "Add background"); ui.extend = cr2.add("checkbox", undefined, "Extend comp"); ui.extend.value = true;

        var br = row(win);
        ui.build = br.add("button", undefined, "Build sequence");
        ui.conv = br.add("button", undefined, "Apply to selected");
        var br2 = row(win);
        ui.test = br2.add("button", undefined, "Self-test / stress");

        function opts() {
            var o = defaultOpts(), c = {};
            o.font = ui.font.text; o.size = num(ui.size.text, 90); o.tracking = num(ui.track.text, -20);
            o.dark = hex(ui.dark.text, "26231F"); o.accentA = hex(ui.accA.text, "1F5FD6"); o.accentB = hex(ui.accB.text, "38B9D4"); o.bg = hex(ui.bg.text, "EDE7DA");
            o.hold = ui.hold.text === "" ? null : num(ui.hold.text, null);
            o.overlap = num(ui.overlap.text, 0.05);
            o.depth = ui.depth.value; o.background = ui.addBg.value; o.extend = ui.extend.value;
            o.glyph = ui.glyph.text;
            var ai = ui.accent.selection.index; o.accentMode = ai === 1 ? "marked" : (ai === 2 ? "all" : (ai === 3 ? "none" : null));
            if (ui.stag.text !== "") c["TF Stagger"] = num(ui.stag.text, 0);
            if (ui.ramp.text !== "") c["TF Ramp"] = num(ui.ramp.text, 0.2);
            if (ui.exitd.text !== "") c["TF Exit Dur"] = num(ui.exitd.text, 0.17);
            if (ui.blur.text !== "") { c["TF In Blur X"] = num(ui.blur.text, 0); c["TF In Blur Y"] = num(ui.blur.text, 0); }
            if (ui.rise.text !== "") c["TF In Rise"] = num(ui.rise.text, 0);
            if (ui.s0.text !== "") c["TF Start Scale"] = num(ui.s0.text, 100);
            if (ui.s1.text !== "") c["TF End Scale"] = num(ui.s1.text, 86);
            if (ui.s2.text !== "") c["TF Exit Scale"] = num(ui.s2.text, 80);
            o.ctl = c;
            return o;
        }
        function curPreset() { return presets[ui.preset.selection.index]; }
        function refreshPresets(selName) {
            var j, n2 = [], sel = 0;
            presets = allPresets();
            for (j = 0; j < presets.length; j++) { n2.push(presets[j].name); if (presets[j].name === selName) sel = j; }
            ui.preset.removeAll();
            for (j = 0; j < n2.length; j++) ui.preset.add("item", n2[j]);
            ui.preset.selection = sel;
        }
        function guard(name, fn) {
            app.beginUndoGroup(name);
            try { return fn(); }
            catch (e) { alert(TITLE + ": " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); return null; }
            finally { app.endUndoGroup(); }
        }
        function needComp() { var c = app.project.activeItem; if (!isComp(c)) { alert(TITLE + ": open a composition first."); return null; } return c; }

        ui.build.onClick = function () {
            var c = needComp(); if (!c) return;
            var lines = ui.text.text.split(/\r\n|\r|\n/), o = opts(), pr0 = curPreset(), r;
            r = guard(TITLE + " build", function () { return TF.buildSequence(c, lines, pr0, o); });
            if (r && r.warnings.length) alert(TITLE + ": built, but some animator properties were refused by this AE version:\n" + r.warnings.join("\n"));
        };
        ui.conv.onClick = function () {
            var c = needComp(); if (!c) return;
            var sel = c.selectedLayers, o = opts(), pr0 = curPreset(), n = 0, w = [], j;
            if (!sel.length) { alert(TITLE + ": select one or more text layers."); return; }
            guard(TITLE + " apply", function () {
                for (j = 0; j < sel.length; j++) if (isText(sel[j])) { w = w.concat(TF.convertLayer(c, sel[j], pr0, o)); n++; }
            });
            if (!n) alert(TITLE + ": no text layers in the selection.");
            else if (w.length) alert(TITLE + ": applied, but some properties were refused:\n" + w.join("\n"));
        };
        ui.saveP.onClick = function () {
            var c = needComp(); if (!c) return;
            var sel = c.selectedLayers, L = null, j;
            for (j = 0; j < sel.length; j++) if (isText(sel[j]) && parade(sel[j]).property("TF Unit")) { L = sel[j]; break; }
            if (!L) { alert(TITLE + ": select a TextFlow text layer to capture its settings as a preset."); return; }
            var nm = prompt("Name for the new preset:", "My preset");
            if (!nm) return;
            var p = TF.capturePreset(L, nm);
            saveUserPreset(p);
            refreshPresets(nm);
        };
        ui.test.onClick = function () {
            if (!confirm("Run the self-test? It builds temporary comps for every preset and checks every expression for errors.")) return;
            var rep;
            app.beginUndoGroup(TITLE + " self-test");
            try { rep = TF.selfTest(); } catch (e) { rep = "Self-test failed: " + e.toString(); }
            app.endUndoGroup();
            alert(rep, TITLE + " self-test");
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
