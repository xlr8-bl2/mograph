// Builds animations/Demand_Chinese_Products.jsx: TextFlow's engine (no panel) + this one animation.
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','TextFlow.jsx'),'utf8');
const a=src.indexOf('(function (thisObj) {'),b=src.indexOf('    function buildUI(host) {');
if(a<0||b<0)throw new Error('engine markers not found');
const engine=src.slice(a,b);
const custom=`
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
        if (warns.length) alert("After Effects refused part of the animation. Please send me this text:\\n\\n" + warns.join("\\n"));
    }
    run();
})(this);
`;
const head=`/*
 Demand for Chinese products across Africa continues to grow every year
 Run: open your composition, then File > Scripts > Run Script File... and pick this file.
 Builds 5 text layers at the current time: real keyframes, no expressions. Ctrl+Z undoes it in one step.
 Generated from TextFlow.jsx (engine only) by tools/make_demand.js.
*/
`;
fs.writeFileSync(path.join(__dirname,'..','animations','Demand_Chinese_Products.jsx'),head+engine+custom);
console.log('written');
