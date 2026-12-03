/*
 GridForge 1.0 - Null-driven grid engine for After Effects 2020 (v17.0)+
 Install: copy to  Scripts/ScriptUI Panels/GridForge.jsx  -> Window > GridForge.jsx

 How it works
  * One control Null per grid ("GF Grid n"). Every parameter is an Expression Control on
    that Null (Slider / Checkbox / Angle / 3D Point / Dropdown). Grid layers are parented to
    the Null and driven by expressions that read those controls.
  * Each grid layer carries two markers: "GF Link" (Layer Control -> its Null, so renaming
    layers/Null never breaks anything) and "GF Index" (order in the grid).
  * Modes: Rectangular, Radial, Path, Spherical, Morph (blend between any two layouts).
  * Per-asset: Twist XYZ, Stagger, Scale by Position (Off / Linear / Ripple), Z Depth,
    Z Anchor, Orientation (Forward / Screen / Center / Path / Outward), Shuffle,
    Random Offset, Global Opacity.
  * Proximity: groups of effectors (3D spheres) that drive Position / Rotation / Scale /
    Opacity (Min outside -> Max inside), Attract/Repel, Look At, plus Custom Properties.
  * POTATO TOOLS: Bake (freeze expressions to values or keyframes), minimal expressions
    (an expression is only as big as the features it needs), no per-frame UI work.

 Plain ES3 ExtendScript: no JSON, no Array.indexOf, no let/const, no arrow functions.
 The expression text itself avoids ES6 too, so it runs on both expression engines.
*/
(function (thisObj) {

    var GF = {};
    var TITLE = "GridForge";
    var GRID_PREFIX = "GF Grid ";

    // ------------------------------------------------------------------ data
    var MODES = ["Rectangular", "Radial", "Path", "Spherical", "Morph"];

    // name, type (s slider, c checkbox, a angle, p3 3D point, e enum), default [, labels]
    var CTRL = [
        ["Mode", "e", 1, MODES],
        ["Count (auto)", "s", 1],
        ["Columns", "s", 5],
        ["Spacing X", "s", 200],
        ["Spacing Y", "s", 200],
        ["Grid Rotation", "a", 0],
        ["Radius", "s", 500],
        ["Spread", "s", 0],
        ["Path Shape", "e", 2, ["Custom (mask)", "Ellipse", "Rectangle", "Polygon", "Star"]],
        ["Path Scale X", "s", 500],
        ["Path Scale Y", "s", 300],
        ["Polygon Points", "s", 3],
        ["Trim Start", "s", 0],
        ["Trim End", "s", 100],
        ["Path Progress", "s", 0],
        ["Path Spread", "s", 0],
        ["Focus Target", "s", 1],
        ["Transition", "s", 1],
        ["Twist", "p3", [0, 0, 0]],
        ["Stagger", "s", 0],
        ["Stagger Axis", "e", 1, ["XYZ", "X", "Y", "Z"]],
        ["Global Opacity", "s", 100],
        ["Scale Mode", "e", 1, ["Off", "Linear", "Ripple"]],
        ["Scale Front", "s", 100],
        ["Scale Back", "s", 100],
        ["Linear Direction", "a", 90],
        ["Linear Pitch", "a", 0],
        ["Ripple Focus", "s", 1],
        ["Scale Falloff", "s", 100],
        ["Z Depth", "s", 0],
        ["Z Anchor", "s", 1],
        ["Orientation", "e", 1, ["Forward", "Screen", "Center", "Path", "Outward"]],
        ["Shuffle", "c", 0],
        ["Random Offset", "s", 0],
        ["Random Seed", "s", 1]
    ];

    var PCTRL = [
        ["Enable", "c", 1], ["Radius", "s", 200], ["Falloff", "s", 100],
        ["Position Enable", "c", 0], ["Position Min", "p3", [0, 0, 0]], ["Position Max", "p3", [0, 0, -150]],
        ["Rotation Enable", "c", 0], ["Rotation Min", "p3", [0, 0, 0]], ["Rotation Max", "p3", [0, 0, 45]],
        ["Scale Enable", "c", 1], ["Scale Min", "s", 100], ["Scale Max", "s", 200],
        ["Opacity Enable", "c", 0], ["Opacity Min", "s", 100], ["Opacity Max", "s", 100],
        ["Attract Enable", "c", 0], ["Attract Strength", "s", 100],
        ["Look At Enable", "c", 0], ["Look At Blend", "s", 100]
    ];

    var FX = {
        s: "ADBE Slider Control", c: "ADBE Checkbox Control", a: "ADBE Angle Control",
        p3: "ADBE Point3D Control", p2: "ADBE Point Control", col: "ADBE Color Control",
        e: "ADBE Dropdown Control", L: "ADBE Layer Control"
    };

    // ------------------------------------------------------------- utilities
    function now() { return new Date().getTime(); }
    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function parade(L) { return L.property("ADBE Effect Parade"); }
    function isComp(c) { return c && (c instanceof CompItem); }
    function fxVal(L, name) { var p = parade(L); var f = p ? p.property(name) : null; return f ? f.property(1).value : null; }
    function isCamLight(L) { return (L instanceof CameraLayer) || (L instanceof LightLayer); }

    function addFx(L, kind, name) {
        var f = parade(L).addProperty(FX[kind]);
        f.name = name;
        return f;
    }

    function addCtl(L, name, kind, def, labels) {
        var f, ok = false;
        if (kind === "e") {
            f = addFx(L, "e", name);
            try { f.property(1).setPropertyParameters(labels); ok = true; } catch (e) { ok = false; }
            if (!ok) {                        // fallback: plain slider holding the 1-based index
                f.remove();
                f = addFx(L, "s", name);
            }
            f.property(1).setValue(def);
            return f;
        }
        f = addFx(L, kind, name);
        f.property(1).setValue(def);
        return f;
    }

    function setCtl(L, name, v) {
        var f = parade(L).property(name);
        if (f) f.property(1).setValue(v);
    }

    // ------------------------------------------------- expression generator
    // Expression source is built from compact fragments. Only what a property needs is included.
    var E_HEAD = [
        'var nul=effect("GF Link")(1);',
        'function P(n){return nul.effect(n)(1).value}',
        'var N=Math.max(1,Math.round(P("Count (auto)"))),ix=Math.round(effect("GF Index")(1).value)-1,mode=Math.round(P("Mode")),seed=P("Random Seed"),j=ix;',
        'function gc(x,y){while(y){var t=y;y=x%y;x=t}return x}',
        'if(P("Shuffle")&&N>1){var sa=1+Math.floor(Math.abs(seed)*7919)%Math.max(1,N-1),sb=Math.floor(Math.abs(seed)*104729)%N;while(gc(sa,N)!=1)sa++;j=(sa*ix+sb)%N}'
    ].join("");

    var E_LAYOUT = [
        'var cols=Math.max(1,Math.round(P("Columns"))),rows=Math.ceil(N/cols),sx=P("Spacing X"),sy=P("Spacing Y"),gr=degreesToRadians(P("Grid Rotation")),R=P("Radius");',
        'function rz(p){var c=Math.cos(gr),s=Math.sin(gr);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]}',
        'function rect(k){return rz([(k%cols-(cols-1)/2)*sx,(Math.floor(k/cols)-(rows-1)/2)*sy,0])}',
        'function rad(k){var sp=Math.round(P("Spread"));if(sp<1)sp=N;var a=2*Math.PI*(k%sp)/sp-Math.PI/2;return rz([R*Math.cos(a),R*Math.sin(a),0])}',
        // path
        'var psh=Math.round(P("Path Shape"))-1,psx=P("Path Scale X"),psy=P("Path Scale Y"),pn=Math.max(3,Math.round(P("Polygon Points"))),pcl=psh!=0,pvs=[],pmk=null,i,a;',
        'if(psh==3){for(i=0;i<pn;i++){a=2*Math.PI*i/pn-Math.PI/2;pvs.push([psx*Math.cos(a),psy*Math.sin(a),0])}}',
        'else if(psh==4){for(i=0;i<2*pn;i++){a=Math.PI*i/pn-Math.PI/2;var rr=i%2?.5:1;pvs.push([rr*psx*Math.cos(a),rr*psy*Math.sin(a),0])}}',
        'else if(psh==2){pvs=[[-psx,-psy,0],[psx,-psy,0],[psx,psy,0],[-psx,psy,0]]}',
        'if(psh==0){pmk=nul.mask(1).maskPath;pcl=pmk.isClosed()}',
        'function pp(t){if(pcl)t=t-Math.floor(t);if(psh==0){var q=pmk.pointOnPath(t),an=nul.transform.anchorPoint.value;return[q[0]-an[0],q[1]-an[1],0]}',
        'if(psh==1){var b=2*Math.PI*t-Math.PI/2;return[psx*Math.cos(b),psy*Math.sin(b),0]}',
        'var m=pvs.length,tl=0,ls=[],h;for(h=0;h<m;h++){var l=length(pvs[h],pvs[(h+1)%m]);ls.push(l);tl+=l}',
        'var d=t*tl;for(h=0;h<m;h++){if(d<=ls[h]||h==m-1){var f=ls[h]>0?Math.min(1,d/ls[h]):0;return lerp(f,pvs[h],pvs[(h+1)%m])}d-=ls[h]}return pvs[0]}',
        'var pts_=P("Trim Start")/100,pte=P("Trim End")/100,pps=P("Path Spread"),ppr=P("Path Progress")/100;',
        'function pt_(k){var u=pps!=0?k*pps/100:(pcl?k/N:k/Math.max(1,N-1));u+=ppr;if(u>1)u-=Math.floor(u);return pts_+(pte-pts_)*u}',
        'function pth(k){return rz(pp(pt_(k)))}',
        // key-aware target (Focus Target / Transition): direct path between neighbouring keyframes
        'function tgt(p){var v=p.value;if(p.numKeys<2)return[Math.round(v),Math.round(v),0];var k=p.nearestKey(time),a,b;',
        'if(k.time>time){b=k;a=k.index>1?p.key(k.index-1):null}else{a=k;b=k.index<p.numKeys?p.key(k.index+1):null}',
        'if(!a||!b)return[Math.round(v),Math.round(v),0];var d=b.value-a.value;return[Math.round(a.value),Math.round(b.value),d==0?0:clamp((v-a.value)/d,0,1)]}',
        // sphere
        'function fb(k){k=Math.min(Math.max(k,0),N-1);var y=1-2*(k+.5)/N,r=Math.sqrt(Math.max(0,1-y*y)),t=k*2.399963229728653;return[r*Math.cos(t),y,r*Math.sin(t)]}',
        'var sfa=[0,0,0],sfs=0,sfc=1;',
        'if(mode==4||mode==5){var ft=tgt(nul.effect("Focus Target")(1)),va=fb(ft[0]-1),vb=fb(ft[1]-1),sw=Math.acos(Math.min(1,Math.max(-1,dot(va,vb)))),',
        'sv=sw<1e-5?va:add(mul(va,Math.sin((1-ft[2])*sw)/Math.sin(sw)),mul(vb,Math.sin(ft[2]*sw)/Math.sin(sw)));',
        'sfa=cross(sv,[0,0,-1]);sfs=length(sfa);sfc=dot(sv,[0,0,-1]);if(sfs>1e-6)sfa=mul(sfa,1/sfs)}',
        'function sph(k){var v=fb(k);if(sfs>1e-6){v=add(add(mul(v,sfc),mul(cross(sfa,v),sfs)),mul(sfa,dot(sfa,v)*(1-sfc)))}else if(sfc<0){v=[-v[0],v[1],-v[2]]}return mul(v,R)}',
        // dispatch + morph
        'function lay(m,k){return m==1?rect(k):m==2?rad(k):m==3?pth(k):sph(k)}',
        'var mA=mode,mB=mode,mu=0;if(mode==5){var mt=tgt(nul.effect("Transition")(1));mA=clamp(mt[0],1,4);mB=clamp(mt[1],1,4);mu=mt[2]}',
        'var pl=mA==mB?lay(mA,j):lerp(mu,lay(mA,j),lay(mB,j)),dm=mu<.5?mA:mB;'
    ].join("");

    var E_DEPTH = [
        'var pf=add(pl,[0,0,(j+1-P("Z Anchor"))*P("Z Depth")]),ro=P("Random Offset");',
        'if(ro){seedRandom(seed*1000+ix,true);pf=add(pf,mul([random(-1,1),random(-1,1),random(-1,1)],ro))}'
    ].join("");

    var E_TWIST = [
        'var jt=N>1?j/(N-1):0,stg=P("Stagger"),sax=Math.round(P("Stagger Axis")),',
        'tw3=add(P("Twist"),[sax==1||sax==2?stg*jt:0,sax==1||sax==3?stg*jt:0,sax==1||sax==4?stg*jt:0]);'
    ].join("");

    var E_SCALE = [
        'var sm=Math.round(P("Scale Mode")),sf=P("Scale Front"),sbk=P("Scale Back"),sfl=Math.max(.01,P("Scale Falloff"))/100,ss=100;',
        'if(sm==2){var ld=degreesToRadians(P("Linear Direction")),lp=degreesToRadians(P("Linear Pitch")),',
        'd0=[Math.sin(ld)*Math.cos(lp),-Math.cos(ld)*Math.cos(lp),-Math.sin(lp)],',
        'ex=dm==1?Math.abs(d0[0])*(cols-1)/2*sx+Math.abs(d0[1])*(rows-1)/2*sy:(dm==3?Math.max(psx,psy):R),',
        'st=ex>1e-6?clamp((dot(pl,d0)/ex+1)/2,0,1):.5;st=clamp((st-.5)/sfl+.5,0,1);ss=lerp(st,sbk,sf)}',
        'else if(sm==3){var st2=clamp(1-Math.abs(j+1-Math.round(P("Ripple Focus")))/Math.max(1,N*sfl),0,1);ss=lerp(st2,sbk,sf)}'
    ].join("");

    var E_ORIENT = [
        'var om=Math.round(P("Orientation")),ctr=[0,0,0],ori=[0,0,0];',
        'function lk(a,b){return length(a,b)<1e-6?[0,0,0]:lookAt(a,b)}',
        'if(om==2){if(thisComp.numCameras>0){var cm=sub(nul.fromWorld(thisComp.activeCamera.toWorld([0,0,0])),nul.transform.anchorPoint.value);ori=lk(cm,fp)}else ori=[0,0,-nul.transform.zRotation.value]}',
        'else if(om==3)ori=lk(ctr,fp);else if(om==5)ori=lk(fp,ctr);',
        'else if(om==4&&dm==3){var t0=pt_(j),a1=pp(t0+.001),a2=pp(t0-.001);ori=[0,0,radiansToDegrees(Math.atan2(a1[1]-a2[1],a1[0]-a2[0]))]}'
    ].join("");

    function q(s) { return '"' + s + '"'; }

    // groups: [{g:1, effs:[1,2], maps:[1]}]
    function proxCode(groups) {
        var s, i, k, g, pr, G;
        if (!groups || groups.length === 0) {
            return 'var dR=[0,0,0],mS=1,mO=1,lkT=null,lkB=0,fp=pf;';
        }
        s = 'var dP=[0,0,0],dR=[0,0,0],mS=1,mO=1,at=[0,0,0],lkT=null,lkB=0,Rg,Fg,bd,bp,el,ep,dd,ff,dr,mg';
        for (i = 0; i < groups.length; i++) s += ',f_' + groups[i].g + '=0';
        s += ';function sm3(t){t=clamp(t,0,1);return t*t*(3-2*t)}';
        for (i = 0; i < groups.length; i++) {
            G = groups[i]; g = G.g; pr = 'P' + g + ' ';
            s += 'if(P(' + q(pr + 'Enable') + ')){Rg=P(' + q(pr + 'Radius') + ');Fg=Math.max(0,P(' + q(pr + 'Falloff') + '));bd=1e9;bp=null;';
            for (k = 0; k < G.effs.length; k++) {
                s += 'try{el=nul.effect(' + q(pr + 'Effector ' + G.effs[k]) + ')(1);ep=sub(nul.fromWorld(el.toWorld(el.anchorPoint.value)),nul.transform.anchorPoint.value);dd=length(pf,ep);if(dd<bd){bd=dd;bp=ep}}catch(er){}';
            }
            s += 'if(bp){ff=bd<=Rg?1:(Fg>0&&bd<Rg+Fg?1-sm3((bd-Rg)/Fg):0);f_' + g + '=ff;';
            s += 'if(P(' + q(pr + 'Position Enable') + '))dP=add(dP,lerp(ff,P(' + q(pr + 'Position Min') + '),P(' + q(pr + 'Position Max') + ')));';
            s += 'if(P(' + q(pr + 'Rotation Enable') + '))dR=add(dR,lerp(ff,P(' + q(pr + 'Rotation Min') + '),P(' + q(pr + 'Rotation Max') + ')));';
            s += 'if(P(' + q(pr + 'Scale Enable') + '))mS*=lerp(ff,P(' + q(pr + 'Scale Min') + '),P(' + q(pr + 'Scale Max') + '))/100;';
            s += 'if(P(' + q(pr + 'Opacity Enable') + '))mO*=lerp(ff,P(' + q(pr + 'Opacity Min') + '),P(' + q(pr + 'Opacity Max') + '))/100;';
            s += 'if(P(' + q(pr + 'Attract Enable') + ')){dr=bd>1e-6?mul(sub(bp,pf),1/bd):[0,0,0];mg=P(' + q(pr + 'Attract Strength') + ')*ff;if(mg>0)mg=Math.min(mg,bd);at=add(at,mul(dr,mg))}';
            s += 'if(P(' + q(pr + 'Look At Enable') + ')&&lkT==null){lkT=bp;lkB=P(' + q(pr + 'Look At Blend') + ')/100}';
            s += '}}';
        }
        s += 'var fp=add(add(pf,dP),at);';
        return s;
    }

    // kind: pos | ori | scl | opa | map ; opts.g / opts.m for map
    GF.expr = function (kind, groups, opts) {
        var hasG = groups && groups.length > 0;
        switch (kind) {
            case "pos":
                return E_HEAD + E_LAYOUT + E_DEPTH + proxCode(groups) + 'fp';
            case "ori":
                return E_HEAD + E_LAYOUT + E_DEPTH + proxCode(groups) + E_TWIST + E_ORIENT +
                    'var r=add(add(ori,tw3),dR);if(lkT!=null&&lkB>0)r=lerp(lkB,r,lk(lkT,fp));r';
            case "scl":
                if (!hasG) return E_HEAD + E_LAYOUT + E_SCALE + 'mul(value,ss/100)';
                return E_HEAD + E_LAYOUT + E_DEPTH + proxCode(groups) + E_SCALE + 'mul(value,ss/100*mS)';
            case "opa":
                if (!hasG) return 'var nul=effect("GF Link")(1);value*nul.effect("Global Opacity")(1).value/100';
                return E_HEAD + E_LAYOUT + E_DEPTH + proxCode(groups) + 'value*P("Global Opacity")/100*mO';
            case "map":
                return E_HEAD + E_LAYOUT + E_DEPTH + proxCode(groups) +
                    'lerp(f_' + opts.g + ',P(' + q('P' + opts.g + ' Map' + opts.m + ' Min') + '),P(' + q('P' + opts.g + ' Map' + opts.m + ' Max') + '))';
        }
        return "value";
    };

    // ------------------------------------------------------------ grid model
    function gridsIn(comp) {
        var out = [], i, L, p;
        for (i = 1; i <= comp.numLayers; i++) {
            L = comp.layer(i); p = parade(L);
            if (p && p.property("Count (auto)")) out.push(L);
        }
        return out;
    }

    function membersOf(comp, nul) {
        var m = [], i, L, p, lk, ix;
        for (i = 1; i <= comp.numLayers; i++) {
            L = comp.layer(i);
            if (L === nul) continue;
            p = parade(L); if (!p) continue;
            lk = p.property("GF Link");
            if (lk && lk.property(1).value === nul.index) {
                ix = p.property("GF Index");
                m.push({ layer: L, idx: ix ? ix.property(1).value : 9999 });
            }
        }
        m.sort(function (a, b) { return a.idx - b.idx; });
        return m;
    }

    function maxN(list, re, grp) {
        var i, mm, best = 0;
        for (i = 0; i < list.length; i++) { mm = list[i].match(re); if (mm) best = Math.max(best, parseInt(mm[grp], 10)); }
        return best;
    }

    // parse proximity structure from the Null's effect names
    function describe(nul) {
        var p = parade(nul), names = [], i, mm, groups = {}, order = [], g, G;
        for (i = 1; i <= p.numProperties; i++) names.push(p.property(i).name);
        for (i = 0; i < names.length; i++) {
            mm = names[i].match(/^P(\d+) Enable$/);
            if (mm) { g = parseInt(mm[1], 10); groups[g] = { g: g, effs: [], maps: [] }; order.push(g); }
        }
        order.sort(function (a, b) { return a - b; });
        for (i = 0; i < names.length; i++) {
            mm = names[i].match(/^P(\d+) Effector (\d+)$/);
            if (mm && groups[parseInt(mm[1], 10)]) groups[parseInt(mm[1], 10)].effs.push(parseInt(mm[2], 10));
            mm = names[i].match(/^P(\d+) Map(\d+) Min$/);
            if (mm && groups[parseInt(mm[1], 10)]) groups[parseInt(mm[1], 10)].maps.push(parseInt(mm[2], 10));
        }
        var out = [];
        for (i = 0; i < order.length; i++) {
            G = groups[order[i]];
            G.effs.sort(function (a, b) { return a - b; });
            G.maps.sort(function (a, b) { return a - b; });
            out.push(G);
        }
        return out;
    }

    // map targets live in the Null's comment: lines "P1M2=path/of/matchNames"
    function readMaps(nul) {
        var out = {}, lines = String(nul.comment || "").split("\n"), i, mm;
        for (i = 0; i < lines.length; i++) {
            mm = lines[i].match(/^(P\d+M\d+)=(.+)$/);
            if (mm) out[mm[1]] = mm[2];
        }
        return out;
    }
    function writeMaps(nul, map) {
        var k, s = [];
        for (k in map) { if (map[k]) s.push(k + "=" + map[k]); }
        nul.comment = s.join("\n");
    }
    function walk(L, path) {
        var parts = path.split("/"), t = L, i;
        for (i = 0; i < parts.length; i++) { t = t.property(parts[i]); if (!t) return null; }
        return t;
    }

    function applyExprs(comp, nul, layers) {
        var groups = describe(nul), maps = readMaps(nul), i, L, tr, g, m, key, G, prop;
        var ePos = GF.expr("pos", groups), eOri = GF.expr("ori", groups), eScl = GF.expr("scl", groups), eOpa = GF.expr("opa", groups);
        for (i = 0; i < layers.length; i++) {
            L = layers[i]; tr = L.transform;
            tr.position.expression = ePos;
            tr.orientation.expression = eOri;
            tr.scale.expression = eScl;
            tr.opacity.expression = eOpa;
            for (g = 0; g < groups.length; g++) {
                G = groups[g];
                for (m = 0; m < G.maps.length; m++) {
                    key = "P" + G.g + "M" + G.maps[m];
                    if (maps[key]) {
                        prop = walk(L, maps[key]);
                        if (prop) prop.expression = GF.expr("map", groups, { g: G.g, m: G.maps[m] });
                    }
                }
            }
        }
    }

    function linkLayer(nul, L, idx) {
        var p = parade(L), a = p.property("GF Link"), b = p.property("GF Index");
        if (!a) { a = p.addProperty(FX.L); a.name = "GF Link"; }
        a.property(1).setValue(nul.index);
        if (!b) { b = p.addProperty(FX.s); b.name = "GF Index"; }
        b.property(1).setValue(idx);
        L.threeDLayer = true;
        L.parent = nul;
    }

    function unlinkLayer(L, groups, maps) {
        var tr = L.transform, p = parade(L), f, k, prop;
        tr.position.expression = ""; tr.orientation.expression = "";
        tr.scale.expression = ""; tr.opacity.expression = "";
        if (maps) { for (k in maps) { prop = walk(L, maps[k]); if (prop) prop.expression = ""; } }
        f = p.property("GF Link"); if (f) f.remove();
        f = p.property("GF Index"); if (f) f.remove();
        L.parent = null;
    }

    function uniqueGridName(comp) {
        var best = 0, i, mm, L;
        for (i = 1; i <= comp.numLayers; i++) {
            L = comp.layer(i); mm = L.name.match(/^GF Grid (\d+)$/);
            if (mm) best = Math.max(best, parseInt(mm[1], 10));
        }
        return GRID_PREFIX + (best + 1);
    }

    function resync(comp, nul) {
        var m = membersOf(comp, nul), i;
        for (i = 0; i < m.length; i++) m[i].layer.property("ADBE Effect Parade").property("GF Index").property(1).setValue(i + 1);
        setCtl(nul, "Count (auto)", Math.max(1, m.length));
        return m;
    }

    // ----------------------------------------------------------- operations
    GF.createGrid = function (comp, modeIdx, layers) {
        var i, nul, L, usable = [], c;
        for (i = 0; i < layers.length; i++) {
            L = layers[i];
            if (isCamLight(L)) continue;
            if (parade(L) && (parade(L).property("GF Link") || parade(L).property("Count (auto)"))) continue;
            if (L.name.indexOf("GF Effector") === 0) continue;
            usable.push(L);
        }
        if (usable.length === 0) throw new Error("Select at least one (non-camera/light) layer that is not already in a grid.");
        nul = comp.layers.addNull();
        nul.name = uniqueGridName(comp);
        nul.threeDLayer = true;
        nul.label = 11;
        nul.transform.position.setValue([comp.width / 2, comp.height / 2, 0]);
        for (i = 0; i < CTRL.length; i++) {
            c = CTRL[i];
            addCtl(nul, c[0], c[1], c[2], c[3]);
        }
        setCtl(nul, "Mode", modeIdx);
        setCtl(nul, "Columns", Math.max(1, Math.ceil(Math.sqrt(usable.length))));
        setCtl(nul, "Count (auto)", usable.length);
        if (modeIdx === 4 || modeIdx === 5) setCtl(nul, "Orientation", 3);
        for (i = 0; i < usable.length; i++) linkLayer(nul, usable[i], i + 1);
        applyExprs(comp, nul, usable);
        return { nul: nul, layers: usable };
    };

    GF.addToGrid = function (comp, nul, layers) {
        var m = membersOf(comp, nul), n = m.length, i, L, add = [];
        for (i = 0; i < layers.length; i++) {
            L = layers[i];
            if (L === nul || isCamLight(L) || L.name.indexOf("GF Effector") === 0) continue;
            if (parade(L) && (parade(L).property("GF Link") || parade(L).property("Count (auto)"))) continue;
            n++; linkLayer(nul, L, n); add.push(L);
        }
        setCtl(nul, "Count (auto)", Math.max(1, n));
        applyExprs(comp, nul, add);
        return add.length;
    };

    GF.removeFromGrid = function (comp, nul, layer) {
        unlinkLayer(layer, describe(nul), readMaps(nul));
        resync(comp, nul);
    };

    GF.replaceInGrid = function (comp, nul, oldLayer, newLayer) {
        var idx = fxVal(oldLayer, "GF Index");
        unlinkLayer(oldLayer, describe(nul), readMaps(nul));
        linkLayer(nul, newLayer, idx);
        applyExprs(comp, nul, [newLayer]);
        resync(comp, nul);
    };

    GF.move = function (comp, nul, layer, dir) {
        var m = membersOf(comp, nul), i, j, a, b, pa, pb;
        for (i = 0; i < m.length; i++) { if (m[i].layer === layer) break; }
        j = i + dir;
        if (i >= m.length || j < 0 || j >= m.length) return false;
        a = m[i].layer; b = m[j].layer;
        pa = parade(a).property("GF Index").property(1); pb = parade(b).property("GF Index").property(1);
        var t = pa.value; pa.setValue(pb.value); pb.setValue(t);
        return true;
    };

    // Layer Control .value is a layer INDEX when read from a script
    function layerOfFx(nul, f) {
        var v = f.property(1).value, c = nul.containingComp;
        return (v > 0 && v <= c.numLayers) ? c.layer(v) : null;
    }
    function effectorLayers(nul) {
        var p = parade(nul), out = [], i, f, L;
        for (i = 1; i <= p.numProperties; i++) {
            f = p.property(i);
            if (/^P\d+ Effector \d+$/.test(f.name)) { L = layerOfFx(nul, f); if (L && L !== nul) out.push(L); }
        }
        return out;
    }

    GF.deleteGrid = function (comp, nul) {
        var m = membersOf(comp, nul), maps = readMaps(nul), i, eff = effectorLayers(nul);
        for (i = 0; i < m.length; i++) unlinkLayer(m[i].layer, null, maps);
        for (i = 0; i < eff.length; i++) { try { eff[i].remove(); } catch (e) { } }
        nul.remove();
    };

    GF.duplicateGrid = function (comp, nul) {
        var m = membersOf(comp, nul), i, newNul, dups = [], d;
        for (i = 0; i < m.length; i++) { d = m[i].layer.duplicate(); dups.push({ layer: d, idx: m[i].idx }); }
        newNul = nul.duplicate();
        newNul.name = uniqueGridName(comp);
        for (i = 0; i < dups.length; i++) linkLayer(newNul, dups[i].layer, dups[i].idx);
        var ls = [];
        for (i = 0; i < dups.length; i++) ls.push(dups[i].layer);
        applyExprs(comp, newNul, ls);
        resync(comp, newNul);
        return newNul;
    };

    GF.changeMode = function (nul, modeIdx) {
        setCtl(nul, "Mode", modeIdx);
        if (modeIdx === 4) setCtl(nul, "Orientation", 3);
    };

    // ---- proximity
    function makeEffector(comp, nul, name, radius) {
        var s = comp.layers.addShape(), grp, c, el, st;
        s.name = name;
        grp = s.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        c = grp.property("ADBE Vectors Group");
        el = c.addProperty("ADBE Vector Shape - Ellipse");
        el.property("ADBE Vector Ellipse Size").setValue([radius * 2, radius * 2]);
        st = c.addProperty("ADBE Vector Graphic - Stroke");
        st.property("ADBE Vector Stroke Color").setValue([1, 0.45, 0.1]);
        st.property("ADBE Vector Stroke Width").setValue(3);
        s.threeDLayer = true;
        s.guideLayer = true;
        s.transform.position.setValue([comp.width / 2, comp.height / 2, 0]);
        return s;
    }

    GF.addGroup = function (comp, nul) {
        var names = [], p = parade(nul), i, g, k, eff;
        for (i = 1; i <= p.numProperties; i++) names.push(p.property(i).name);
        g = maxN(names, /^P(\d+) Enable$/, 1) + 1;
        for (i = 0; i < PCTRL.length; i++) addCtl(nul, "P" + g + " " + PCTRL[i][0], PCTRL[i][1], PCTRL[i][2], PCTRL[i][3]);
        GF.addEffector(comp, nul, g);
        applyExprs(comp, nul, (function () { var a = membersOf(comp, nul), o = [], i2; for (i2 = 0; i2 < a.length; i2++) o.push(a[i2].layer); return o; })());
        return g;
    };

    GF.addEffector = function (comp, nul, g) {
        var names = [], p = parade(nul), i, k, eff, f;
        for (i = 1; i <= p.numProperties; i++) names.push(p.property(i).name);
        var best = 0, mm;
        for (i = 0; i < names.length; i++) { mm = names[i].match(new RegExp("^P" + g + " Effector (\\d+)$")); if (mm) best = Math.max(best, parseInt(mm[1], 10)); }
        k = best + 1;
        eff = makeEffector(comp, nul, "GF Effector " + g + "." + k, num(fxVal(nul, "P" + g + " Radius"), 200));
        f = addFx(nul, "L", "P" + g + " Effector " + k);
        f.property(1).setValue(eff.index);
        eff.moveToBeginning();
        // re-point after the index shift
        f.property(1).setValue(eff.index);
        if (best > 0) GF.refreshGrid(comp, nul);
        return k;
    };

    GF.refreshGrid = function (comp, nul) {
        var a = membersOf(comp, nul), o = [], i;
        for (i = 0; i < a.length; i++) o.push(a[i].layer);
        applyExprs(comp, nul, o);
    };

    function removeFxByPrefix(nul, re) {
        var p = parade(nul), i;
        for (i = p.numProperties; i >= 1; i--) { if (re.test(p.property(i).name)) p.property(i).remove(); }
    }

    GF.deleteGroup = function (comp, nul, g) {
        var p = parade(nul), i, f, L, maps = readMaps(nul), key, members = membersOf(comp, nul), j, prop, kill = [];
        for (i = 1; i <= p.numProperties; i++) {
            f = p.property(i);
            if (new RegExp("^P" + g + " Effector \\d+$").test(f.name)) { L = layerOfFx(nul, f); if (L) kill.push(L); }
        }
        for (i = 0; i < kill.length; i++) { try { kill[i].remove(); } catch (e) { } }
        for (key in maps) {
            if (key.indexOf("P" + g + "M") === 0) {
                for (j = 0; j < members.length; j++) { prop = walk(members[j].layer, maps[key]); if (prop) prop.expression = ""; }
                maps[key] = null;
            }
        }
        writeMaps(nul, maps);
        removeFxByPrefix(nul, new RegExp("^P" + g + " "));
        GF.refreshGrid(comp, nul);
    };

    GF.deleteEffector = function (comp, nul, g, k) {
        var f = parade(nul).property("P" + g + " Effector " + k), L;
        if (!f) return;
        L = layerOfFx(nul, f);
        f.remove();
        if (L) { try { L.remove(); } catch (e) { } }
        GF.refreshGrid(comp, nul);
    };

    GF.linkCustom = function (comp, nul, g, prop) {
        var members = membersOf(comp, nul), parts = [], d, t, kind, def, key, m, groups, maps, i, tgtp;
        if (!prop || prop.propertyType !== PropertyType.PROPERTY) throw new Error("Select a single property (in the timeline) on one of the grid layers.");
        for (d = prop.propertyDepth; d >= 1; d--) parts.push(prop.propertyGroup(d).matchName);
        parts.push(prop.matchName);
        t = prop.propertyValueType;
        if (t === PropertyValueType.OneD) kind = "s";
        else if (t === PropertyValueType.TwoD || t === PropertyValueType.TwoD_SPATIAL) kind = "p2";
        else if (t === PropertyValueType.ThreeD || t === PropertyValueType.ThreeD_SPATIAL) kind = "p3";
        else if (t === PropertyValueType.COLOR) kind = "col";
        else throw new Error("That property type cannot be mapped (use number, point, 3D or colour properties).");
        def = prop.value;
        var names = [], p = parade(nul);
        for (i = 1; i <= p.numProperties; i++) names.push(p.property(i).name);
        m = 0;
        for (i = 0; i < names.length; i++) {
            var mm = names[i].match(new RegExp("^P" + g + " Map(\\d+) Min$"));
            if (mm) m = Math.max(m, parseInt(mm[1], 10));
        }
        m++;
        addCtl(nul, "P" + g + " Map" + m + " Min", kind, def);
        addCtl(nul, "P" + g + " Map" + m + " Max", kind, def);
        maps = readMaps(nul);
        maps["P" + g + "M" + m] = parts.join("/");
        writeMaps(nul, maps);
        GF.refreshGrid(comp, nul);
        return m;
    };

    GF.deleteMap = function (comp, nul, g, m) {
        var maps = readMaps(nul), key = "P" + g + "M" + m, members = membersOf(comp, nul), j, prop;
        if (maps[key]) {
            for (j = 0; j < members.length; j++) { prop = walk(members[j].layer, maps[key]); if (prop) prop.expression = ""; }
            maps[key] = null;
            writeMaps(nul, maps);
        }
        removeFxByPrefix(nul, new RegExp("^P" + g + " Map" + m + " (Min|Max)$"));
    };

    // ---- bake: freeze expressions into values (1 time) or keyframes (range)
    GF.bake = function (comp, nul, t0, t1, stepFrames) {
        var members = membersOf(comp, nul), maps = readMaps(nul), i, j, k, L, props, prop, times, vals, key, pp, fd = comp.frameDuration, t, baked = 0;
        times = [];
        if (t1 === null || t1 <= t0) times.push(t0);
        else { for (t = t0; t <= t1 + 1e-6; t += Math.max(1, stepFrames) * fd) times.push(t); }
        for (i = 0; i < members.length; i++) {
            L = members[i].layer;
            props = [L.transform.position, L.transform.orientation, L.transform.scale, L.transform.opacity];
            for (key in maps) { pp = walk(L, maps[key]); if (pp) props.push(pp); }
            for (j = 0; j < props.length; j++) {
                prop = props[j];
                if (!prop.expressionEnabled) continue;
                vals = [];
                for (k = 0; k < times.length; k++) vals.push(prop.valueAtTime(times[k], false));
                prop.expression = "";
                while (prop.numKeys > 0) prop.removeKey(1);
                if (times.length === 1) prop.setValue(vals[0]);
                else prop.setValuesAtTimes(times, vals);
                baked++;
            }
            var p = parade(L), f;
            f = p.property("GF Link"); if (f) f.remove();
            f = p.property("GF Index"); if (f) f.remove();
        }
        return baked;
    };

    // ---- stress test (real timing inside AE)
    GF.stress = function (sizes) {
        sizes = sizes || [100, 500];
        var comp = app.project.items.addComp("GF_stress_tmp", 1920, 1080, 1, 5, 30), report = [], solids = [], m, s, n, t, i, L, pass, bad;
        var cfgs = [["Rectangular", 1], ["Radial", 2], ["Path", 3], ["Spherical", 4], ["Morph", 5]];
        try {
            for (s = 0; s < sizes.length; s++) {
                for (m = 0; m < cfgs.length; m++) {
                    while (comp.numLayers > 0) comp.layer(1).remove();
                    n = sizes[s];
                    var sol = comp.layers.addSolid([1, 1, 1], "gf", 40, 40, 1), src = sol.source, layers = [sol];
                    solids.push(src);
                    for (i = 1; i < n; i++) layers.push(comp.layers.add(src));
                    t = now();
                    var res = GF.createGrid(comp, cfgs[m][1], layers);
                    if (cfgs[m][1] === 5) { setCtl(res.nul, "Transition", 1); }
                    var tb = now() - t;
                    t = now(); bad = 0;
                    for (i = 0; i < res.layers.length; i++) {
                        var tr = res.layers[i].transform, pv = tr.position.valueAtTime(0.5, false);
                        tr.orientation.valueAtTime(0.5, false); tr.scale.valueAtTime(0.5, false); tr.opacity.valueAtTime(0.5, false);
                        if (tr.position.expressionError !== "" || tr.orientation.expressionError !== "" || tr.scale.expressionError !== "" || tr.opacity.expressionError !== "") bad++;
                        else if (isNaN(pv[0]) || isNaN(pv[1]) || isNaN(pv[2])) bad++;
                    }
                    var te = now() - t;
                    pass = (bad === 0);
                    report.push((pass ? "PASS " : "FAIL ") + cfgs[m][0] + " x" + n + "  build " + tb + " ms, eval " + te + " ms" + (bad ? ", " + bad + " bad layers" : ""));
                }
            }
            // proximity + custom map + bake
            while (comp.numLayers > 0) comp.layer(1).remove();
            var sol2 = comp.layers.addSolid([1, 1, 1], "gf", 40, 40, 1), src2 = sol2.source, ly = [sol2];
            solids.push(src2);
            for (i = 1; i < 200; i++) ly.push(comp.layers.add(src2));
            var r2 = GF.createGrid(comp, 1, ly);
            var g = GF.addGroup(comp, r2.nul);
            GF.addEffector(comp, r2.nul, g);
            setCtl(r2.nul, "P" + g + " Position Enable", 1);
            setCtl(r2.nul, "P" + g + " Attract Enable", 1);
            setCtl(r2.nul, "P" + g + " Look At Enable", 1);
            t = now(); bad = 0;
            for (i = 0; i < r2.layers.length; i++) {
                var tr2 = r2.layers[i].transform; tr2.position.valueAtTime(0, false); tr2.orientation.valueAtTime(0, false); tr2.scale.valueAtTime(0, false); tr2.opacity.valueAtTime(0, false);
                if (tr2.position.expressionError !== "" || tr2.orientation.expressionError !== "" || tr2.scale.expressionError !== "" || tr2.opacity.expressionError !== "") bad++;
            }
            report.push((bad === 0 ? "PASS " : "FAIL ") + "Proximity 200 layers, 2 effectors, eval " + (now() - t) + " ms");
            t = now();
            var nb = GF.bake(comp, r2.nul, 0, null, 1);
            report.push((nb > 0 ? "PASS " : "FAIL ") + "Bake current frame: " + nb + " properties, " + (now() - t) + " ms");
        } catch (e) {
            report.push("ERROR " + e.toString() + (e.line ? " (line " + e.line + ")" : ""));
        } finally {
            comp.remove();
            for (i = 0; i < solids.length; i++) { try { solids[i].remove(); } catch (e2) { } }
        }
        var okc = 0;
        for (i = 0; i < report.length; i++) if (report[i].indexOf("PASS") === 0) okc++;
        report.push("");
        report.push(okc + " / " + (report.length - 1) + " checks passed. Temp comp removed.");
        return report.join("\n");
    };

    // ------------------------------------------------------------------- UI
    function activeComp() {
        var c = app.project.activeItem;
        return isComp(c) ? c : null;
    }

    function undoable(name, fn) {
        app.beginUndoGroup(name);
        try { return fn(); }
        catch (e) { alert(TITLE + ": " + e.toString()); return null; }
        finally { app.endUndoGroup(); }
    }

    function buildUI(host) {
        var win = (host instanceof Panel) ? host : new Window("palette", TITLE + " 1.0", undefined, { resizeable: true });
        win.orientation = "column"; win.alignChildren = ["fill", "top"]; win.margins = 8; win.spacing = 6;
        var ui = {}, i;
        var tp = win.add("tabbedpanel");
        tp.alignChildren = ["fill", "fill"];
        var t1 = tp.add("tab", undefined, "Grid");
        var t2 = tp.add("tab", undefined, "Proximity");
        t1.alignChildren = ["fill", "top"]; t2.alignChildren = ["fill", "top"];

        // ---- Grid tab
        var g1 = t1.add("group"); g1.add("statictext", undefined, "Mode");
        ui.mode = g1.add("dropdownlist", undefined, MODES); ui.mode.selection = 0; ui.mode.preferredSize.width = 120;
        ui.create = g1.add("button", undefined, "+ Create Grid");

        var g2 = t1.add("group"); g2.add("statictext", undefined, "Grid");
        ui.grid = g2.add("dropdownlist", undefined, []); ui.grid.preferredSize.width = 120;
        ui.dup = g2.add("button", undefined, "Dup"); ui.del = g2.add("button", undefined, "Del"); ui.ref = g2.add("button", undefined, "Refresh");
        ui.dup.preferredSize.width = ui.del.preferredSize.width = 40; ui.ref.preferredSize.width = 60;

        var g3 = t1.add("group"); g3.add("statictext", undefined, "Change to");
        ui.chg = g3.add("dropdownlist", undefined, MODES); ui.chg.selection = 0; ui.chg.preferredSize.width = 110;
        ui.chgBtn = g3.add("button", undefined, "Change");

        ui.list = t1.add("listbox", undefined, [], { multiselect: false });
        ui.list.preferredSize = [260, 110];
        var g4 = t1.add("group");
        ui.up = g4.add("button", undefined, "Up"); ui.dn = g4.add("button", undefined, "Down");
        ui.rm = g4.add("button", undefined, "Remove"); ui.add = g4.add("button", undefined, "Add Selected"); ui.rep = g4.add("button", undefined, "Replace");
        ui.up.preferredSize.width = ui.dn.preferredSize.width = 40;

        var pb = t1.add("panel", undefined, "Bake (frees the CPU)");
        pb.alignChildren = ["fill", "top"];
        var g5 = pb.add("group");
        ui.bakeNow = g5.add("button", undefined, "Bake current frame");
        ui.bakeRng = g5.add("button", undefined, "Bake work area");
        var g6 = pb.add("group"); g6.add("statictext", undefined, "Key every"); ui.step = g6.add("edittext", undefined, "2"); ui.step.preferredSize.width = 36; g6.add("statictext", undefined, "frames");

        ui.stress = t1.add("button", undefined, "Stress test");

        // ---- Proximity tab
        var p1 = t2.add("group"); p1.add("statictext", undefined, "Target Grid");
        ui.pgrid = p1.add("dropdownlist", undefined, []); ui.pgrid.preferredSize.width = 130;
        ui.pref = p1.add("button", undefined, "Refresh"); ui.pref.preferredSize.width = 60;
        ui.addG = t2.add("button", undefined, "+ Add Proximity Group");
        var p2 = t2.add("group"); p2.add("statictext", undefined, "Active");
        ui.pgrp = p2.add("dropdownlist", undefined, []); ui.pgrp.preferredSize.width = 110;
        ui.delG = p2.add("button", undefined, "Delete"); ui.delG.preferredSize.width = 56;
        t2.add("statictext", undefined, "Effectors");
        ui.eff = t2.add("listbox", undefined, []); ui.eff.preferredSize = [260, 70];
        var p3 = t2.add("group");
        ui.addE = p3.add("button", undefined, "Add Effector"); ui.delE = p3.add("button", undefined, "Delete Effector");
        t2.add("statictext", undefined, "Custom Properties (select a property on a grid layer)");
        var p4 = t2.add("group");
        ui.link = p4.add("button", undefined, "Link Custom Property");
        var p5 = t2.add("group");
        ui.maps = p5.add("dropdownlist", undefined, []); ui.maps.preferredSize.width = 150;
        ui.delM = p5.add("button", undefined, "Delete"); ui.delM.preferredSize.width = 56;

        // ---- state helpers
        var S = { comp: null, grids: [] };

        function curNul(dd) {
            var c = activeComp();
            if (!c || !dd.selection) return null;
            var nm = dd.selection.text, g = gridsIn(c), k;
            for (k = 0; k < g.length; k++) if (g[k].name === nm) return g[k];
            return null;
        }
        function fillGrids(dd) {
            var c = activeComp(), keep = dd.selection ? dd.selection.text : null, k, g, it, sel = 0;
            dd.removeAll();
            if (!c) return;
            g = gridsIn(c);
            for (k = 0; k < g.length; k++) { it = dd.add("item", g[k].name); if (g[k].name === keep) sel = k; }
            if (g.length) dd.selection = sel;
        }
        function fillLayers() {
            var c = activeComp(), nul = curNul(ui.grid), m, k;
            ui.list.removeAll();
            if (!c || !nul) return;
            m = membersOf(c, nul);
            for (k = 0; k < m.length; k++) ui.list.add("item", (k + 1) + ". " + m[k].layer.name);
            S.members = m;
        }
        function fillProx() {
            var c = activeComp(), nul = curNul(ui.pgrid), d, k, G;
            ui.pgrp.removeAll(); ui.eff.removeAll(); ui.maps.removeAll();
            if (!c || !nul) return;
            d = describe(nul); S.groups = d;
            for (k = 0; k < d.length; k++) ui.pgrp.add("item", "Proximity " + d[k].g);
            if (d.length) { ui.pgrp.selection = 0; fillEff(); }
        }
        function fillEff() {
            ui.eff.removeAll(); ui.maps.removeAll();
            if (!ui.pgrp.selection || !S.groups) return;
            var G = S.groups[ui.pgrp.selection.index], k;
            for (k = 0; k < G.effs.length; k++) ui.eff.add("item", "Effector " + G.effs[k]);
            for (k = 0; k < G.maps.length; k++) ui.maps.add("item", "Map " + G.maps[k]);
            if (G.maps.length) ui.maps.selection = 0;
        }
        function refreshAll() { fillGrids(ui.grid); fillGrids(ui.pgrid); fillLayers(); fillProx(); }

        ui.grid.onChange = fillLayers;
        ui.pgrid.onChange = fillProx;
        ui.pgrp.onChange = fillEff;
        ui.ref.onClick = refreshAll; ui.pref.onClick = refreshAll;

        function needComp() { var c = activeComp(); if (!c) alert(TITLE + ": open a composition first."); return c; }

        ui.create.onClick = function () {
            var c = needComp(); if (!c) return;
            var sel = c.selectedLayers;
            if (!sel || sel.length === 0) { alert(TITLE + ": select the layers to put in the grid."); return; }
            if (sel.length > 1500 && !confirm(TITLE + ": " + sel.length + " live layers will be slow on weak machines. Continue? (Bake afterwards to free the CPU.)")) return;
            undoable(TITLE + " create", function () { GF.createGrid(c, ui.mode.selection.index + 1, sel); });
            refreshAll();
        };
        ui.dup.onClick = function () { var c = needComp(), n = curNul(ui.grid); if (!c || !n) return; undoable(TITLE + " duplicate", function () { GF.duplicateGrid(c, n); }); refreshAll(); };
        ui.del.onClick = function () {
            var c = needComp(), n = curNul(ui.grid); if (!c || !n) return;
            if (!confirm("Delete grid '" + n.name + "'? Assets stay; the Null, effectors and expressions are removed.")) return;
            undoable(TITLE + " delete", function () { GF.deleteGrid(c, n); }); refreshAll();
        };
        ui.chgBtn.onClick = function () { var n = curNul(ui.grid); if (!n) return; undoable(TITLE + " change mode", function () { GF.changeMode(n, ui.chg.selection.index + 1); }); };

        function selMember() { return (ui.list.selection && S.members) ? S.members[ui.list.selection.index].layer : null; }
        ui.up.onClick = ui.dn.onClick = function () { };
        ui.up.onClick = function () { var c = needComp(), n = curNul(ui.grid), L = selMember(), at = ui.list.selection ? ui.list.selection.index : -1; if (!c || !n || !L) return; undoable(TITLE + " reorder", function () { GF.move(c, n, L, -1); }); fillLayers(); if (at > 0) ui.list.selection = at - 1; };
        ui.dn.onClick = function () { var c = needComp(), n = curNul(ui.grid), L = selMember(), at = ui.list.selection ? ui.list.selection.index : -1; if (!c || !n || !L) return; undoable(TITLE + " reorder", function () { GF.move(c, n, L, 1); }); fillLayers(); if (at >= 0 && at < ui.list.items.length - 1) ui.list.selection = at + 1; };
        ui.rm.onClick = function () { var c = needComp(), n = curNul(ui.grid), L = selMember(); if (!c || !n || !L) return; undoable(TITLE + " remove", function () { GF.removeFromGrid(c, n, L); }); fillLayers(); };
        ui.add.onClick = function () { var c = needComp(), n = curNul(ui.grid); if (!c || !n) return; undoable(TITLE + " add", function () { GF.addToGrid(c, n, c.selectedLayers); }); fillLayers(); };
        ui.rep.onClick = function () {
            var c = needComp(), n = curNul(ui.grid), L = selMember(), s = c ? c.selectedLayers : null;
            if (!c || !n || !L) { alert(TITLE + ": pick the layer to replace in the list."); return; }
            if (!s || s.length !== 1) { alert(TITLE + ": select exactly one replacement layer in the comp."); return; }
            undoable(TITLE + " replace", function () { GF.replaceInGrid(c, n, L, s[0]); }); fillLayers();
        };
        ui.bakeNow.onClick = function () {
            var c = needComp(), n = curNul(ui.grid); if (!c || !n) return;
            if (!confirm("Bake '" + n.name + "' at the current frame? Expressions become static values.")) return;
            undoable(TITLE + " bake", function () { GF.bake(c, n, c.time, null, 1); }); refreshAll();
        };
        ui.bakeRng.onClick = function () {
            var c = needComp(), n = curNul(ui.grid); if (!c || !n) return;
            if (!confirm("Bake '" + n.name + "' across the work area into keyframes? Expressions are removed.")) return;
            var st = Math.max(1, Math.round(num(ui.step.text, 2)));
            undoable(TITLE + " bake range", function () { GF.bake(c, n, c.workAreaStart, c.workAreaStart + c.workAreaDuration, st); }); refreshAll();
        };
        ui.stress.onClick = function () {
            if (!confirm("Run the stress test? It builds temporary comps (100 and 500 layers per mode) and may take a minute on slow machines.")) return;
            var rep;
            app.beginUndoGroup(TITLE + " stress");
            try { rep = GF.stress([100, 500]); } catch (e) { rep = "Stress test failed: " + e.toString(); }
            app.endUndoGroup();
            alert(rep, TITLE + " stress test");
        };

        ui.addG.onClick = function () { var c = needComp(), n = curNul(ui.pgrid); if (!c || !n) return; undoable(TITLE + " add group", function () { GF.addGroup(c, n); }); fillProx(); };
        ui.delG.onClick = function () { var c = needComp(), n = curNul(ui.pgrid); if (!c || !n || !ui.pgrp.selection) return; var G = S.groups[ui.pgrp.selection.index]; undoable(TITLE + " delete group", function () { GF.deleteGroup(c, n, G.g); }); fillProx(); };
        ui.addE.onClick = function () { var c = needComp(), n = curNul(ui.pgrid); if (!c || !n || !ui.pgrp.selection) return; var G = S.groups[ui.pgrp.selection.index]; undoable(TITLE + " add effector", function () { GF.addEffector(c, n, G.g); }); fillProx(); };
        ui.delE.onClick = function () { var c = needComp(), n = curNul(ui.pgrid); if (!c || !n || !ui.pgrp.selection || !ui.eff.selection) return; var G = S.groups[ui.pgrp.selection.index]; var k = G.effs[ui.eff.selection.index]; undoable(TITLE + " delete effector", function () { GF.deleteEffector(c, n, G.g, k); }); fillProx(); };
        ui.link.onClick = function () {
            var c = needComp(), n = curNul(ui.pgrid); if (!c || !n || !ui.pgrp.selection) { alert(TITLE + ": choose a target grid and a proximity group."); return; }
            var sp = c.selectedProperties, G = S.groups[ui.pgrp.selection.index];
            if (!sp || sp.length === 0) { alert(TITLE + ": select a property on one of the grid layers first."); return; }
            undoable(TITLE + " link property", function () { GF.linkCustom(c, n, G.g, sp[sp.length - 1]); }); fillProx();
        };
        ui.delM.onClick = function () { var c = needComp(), n = curNul(ui.pgrid); if (!c || !n || !ui.pgrp.selection || !ui.maps.selection) return; var G = S.groups[ui.pgrp.selection.index]; var m = G.maps[ui.maps.selection.index]; undoable(TITLE + " delete map", function () { GF.deleteMap(c, n, G.g, m); }); fillProx(); };

        refreshAll();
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
