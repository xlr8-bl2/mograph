// Builds animations/Markpedia_Wix_TestSection.jsx: the Wix film, frames 70-180, rebuilt with Markpedia screens.
// Every number comes from animations/Markpedia/wix_study_f79-f165.md (frame-by-frame measurements on the flattened
// footage). Frame numbers below are Wix frames at 29.97 fps; the comp starts at Wix frame 70.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
let lib = fs.readFileSync(path.join(__dirname, 'markpedia', 'lib.jsx'), 'utf8');
lib = lib.replace('var FPS = 30, CW = 1920, CH = 1080;', 'var FPS = 29.97, CW = 1920, CH = 1080;');
if (lib.indexOf('var FPS = 29.97') < 0) throw new Error('FPS line not found in lib.jsx');

// ---------------------------------------------------------------- cursor: measured centre of the arrow, per Wix frame
// (template tracking on the flattened frames; f79, f107, f130 and f160-175 read by eye on zooms, marked ~)
const C = {
  79: [1300, 500], 80: [1480.5, 564], 81: [1620.5, 670], 82: [1677.5, 767], 83: [1671.5, 867], 84: [1616.5, 934], 85: [1547.5, 968],
  86: [1481.5, 984], 87: [1416.5, 993], 88: [1361.5, 995], 89: [1308.5, 996], 90: [1259.5, 993], 91: [1209.5, 987], 92: [1169.5, 981],
  93: [1129.5, 973], 94: [1095.5, 967], 95: [1064.5, 960], 96: [1032.5, 953], 97: [1001.5, 947], 98: [976.5, 935], 99: [952.5, 937],
  100: [914.5, 932], 101: [905.5, 919], 102: [879.5, 913], 103: [859.5, 907], 104: [841.5, 901], 105: [824.5, 895], 106: [808.5, 890],
  107: [794, 885], 108: [779.5, 880], 109: [768.5, 871], 110: [757.5, 866], 111: [747.5, 862], 112: [739.5, 858], 113: [732.5, 855],
  114: [728.5, 851], 115: [728.5, 848], 116: [737.5, 845], 117: [766.5, 838], 118: [786.5, 846], 119: [795.5, 849], 120: [799.5, 851],
  121: [801.5, 852], 122: [802.5, 854], 123: [805.5, 855], 124: [809.5, 858], 125: [816.5, 862], 126: [822.5, 868], 127: [834.5, 878],
  128: [851.5, 892], 129: [879.5, 916], 130: [700, 760], 131: [522.5, 608], 132: [486.5, 528], 133: [464.5, 476], 134: [449.5, 433],
  135: [437.5, 399], 136: [430.5, 376], 137: [425.5, 356], 138: [421.5, 341], 139: [418.5, 329], 140: [416.5, 319], 141: [414.5, 311],
  142: [414.5, 308], 143: [415.5, 307], 144: [416.5, 307], 145: [415, 305], 146: [414.5, 303], 147: [413.5, 302], 148: [413.5, 302],
  149: [412.5, 303], 150: [413.5, 307], 151: [412.5, 311], 152: [411.5, 318], 153: [412.5, 328], 154: [413.5, 341], 155: [418.5, 359],
  156: [425.5, 378], 157: [438.5, 405], 158: [453.5, 430], 159: [480.5, 458], 160: [505, 470], 161: [560, 500], 162: [605, 525],
  163: [640, 537], 164: [668, 545], 165: [690, 548], 166: [705, 550], 167: [715, 549], 168: [722, 547], 169: [728, 544], 170: [730, 542]
};
for (let f = 171; f <= 180; f++) C[f] = [730, 542];
// rotation, read by eye on zooms: it leans toward where it is going and stands up when it lands
const ROT = [[79, -20], [82, -30], [85, -45], [90, -50], [112, -50], [118, -40], [126, -30], [131, -20], [136, -8], [140, 0], [150, 0], [155, -8], [159, -15], [163, -8], [168, 0]];
function rotAt(f) { for (let i = 1; i < ROT.length; i++) if (f <= ROT[i][0]) { const a = ROT[i - 1], b = ROT[i]; return a[1] + (b[1] - a[1]) * (f - a[0]) / (b[0] - a[0]); } return 0; }
// arrow centre sits (27, 60) px from its tip at 100 %; the layer's origin is the tip
const tips = [];
for (let f = 79; f <= 180; f++) {
  const a = rotAt(f) * Math.PI / 180, c = C[f], ox = 27, oy = 60;
  tips.push([f, +(c[0] - (ox * Math.cos(a) - oy * Math.sin(a))).toFixed(1), +(c[1] - (ox * Math.sin(a) + oy * Math.cos(a))).toFixed(1)]);
}

const section = `
    // ================================================================== Wix film f70-f180 rebuilt for Markpedia
    var F0 = 70;                                       // Wix frame at 0:00 of this comp
    function W(f) { return (f - F0) / FPS; }           // Wix frame -> comp seconds
    var W0 = [454, 319];                               // world point the camera scales about (measured)
    function rel(p) { return [p[0] - W0[0], p[1] - W0[1]]; }
    var TIPS = ${JSON.stringify(tips)};
    var ROT = ${JSON.stringify(ROT)};
    MK.items = {};
    function hexRGB(h) { h = String(h).replace("#", ""); return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255]; }

    function importTwo(dir, into) {
        var k, names = ["s3_buyer_search", "s3_buyer_product"], f;
        for (k = 0; k < names.length; k++) {
            f = new File(dir.fsName + "/" + names[k] + ".png");
            if (!f.exists) { note("Missing " + names[k] + ".png"); continue; }
            MK.items[names[k]] = app.project.importFile(new ImportOptions(f)); MK.items[names[k]].parentFolder = into;
        }
    }
    function mk(comp, w, h, name) { var c = app.project.items.addComp(name, w, h, 1, comp.duration, FPS); c.parentFolder = MK.folder; c.motionBlur = true; return c; }
    function rr(comp, name, w, h, r, hex, x, y, op) { var L = box(comp, name, w, h, r, hex); P(L).setValue([x, y]); if (op !== undefined) O(L).setValue(op); return L; }
    function tx(comp, s, size, hex, x, y, just, bold) { var L = TXT(comp, s, { size: size, color: hex, just: just || "L", font: bold ? UI_BOLD : UI_FONT }); P(L).setValue([x, y]); return L; }
    function line(comp, name, pts, hex, w, x, y) { var L = SL(comp, name), gi = addGroup(L, name); pathItem(L, gi, pts, false); strokeItem(L, gi, hex, w, true); P(L).setValue([x, y]); return L; }

    // ---------------------------------------------------------------- prompt card (Wix: the AI prompt box)
    function promptCard(dur) {
        var c = mk({ duration: dur }, 1000, 460, "Prompt card"), L, gi;
        L = rr(c, "card", 910, 410, 44, "EEE9F3", 500, 230, 95);
        L = rr(c, "field", 876, 205, 30, "F7F4F9", 500, 144);
        tx(c, "Find verified suppliers for 20 units of", 38, "3A3A44", 73, 122);
        tx(c, "48V LiFePO4 solar batteries.", 38, "3A3A44", 73, 176);
        line(c, "plus", [[-14, 0], [14, 0]], "4A4A55", 3.2, 103, 357); line(c, "plus v", [[0, -14], [0, 14]], "4A4A55", 3.2, 103, 357);
        L = SL(c, "image icon"); gi = addGroup(L, "img"); rectItem(L, gi, 30, 24, 4); pathItem(L, gi, [[-11, 8], [-3, 0], [3, 6], [7, 2], [11, 8]], false); strokeItem(L, gi, "4A4A55", 2.6, true); P(L).setValue([230, 357]);
        L = SL(c, "mic"); gi = addGroup(L, "mic"); rectItem(L, gi, 12, 22, 6, 0, -5); pathItem(L, gi, [[-10, 0], [-10, 3], [-6, 9], [0, 11], [6, 9], [10, 3], [10, 0]], false); pathItem(L, gi, [[0, 11], [0, 17]], false); strokeItem(L, gi, "4A4A55", 2.6, true); P(L).setValue([708, 357]);
        rr(c, "send (Markpedia red)", 92, 92, 24, "C8102E", 825, 357);
        line(c, "send arrow", [[0, 14], [0, -14]], "FFFFFF", 4, 825, 357); line(c, "send arrow head", [[-10, -4], [0, -14], [10, -4]], "FFFFFF", 4, 825, 357);
        return c;
    }
    // ---------------------------------------------------------------- "+ Add" -> "+ Suppliers" button
    function suppliersButton(dur) {
        var c = mk({ duration: dur }, 300, 120, "Suppliers button");
        rr(c, "button", 236, 76, 18, "EEE6F2", 150, 60);
        tx(c, "+ Suppliers", 27, "2A2A33", 150, 70, "C", true);
        return c;
    }
    // ---------------------------------------------------------------- "Site pages" panel -> verified suppliers panel
    function suppliersPanel(dur) {
        var c = mk({ duration: dur }, 440, 720, "Suppliers panel"), L, it = MK.items.s3_buyer_product, m;
        rr(c, "panel", 410, 680, 26, "F4F2F7", 220, 360, 97);
        tx(c, "Verified suppliers (3)", 20, "6B6B78", 34, 62);
        line(c, "chevron", [[-6, -3], [0, 3], [6, -3]], "6B6B78", 2.2, 386, 56);
        rr(c, "divider", 380, 2, 0, "E2DEE8", 220, 86);
        tx(c, "Top match (1)", 18, "8A8A96", 34, 118);
        rr(c, "thumb frame", 280, 270, 14, "E7E3EE", 212, 305);
        if (it) {
            // the supplier card from the product page (Foshan Sunrise Solar, Verified), cropped into the thumbnail
            L = c.layers.add(it); L.name = "supplier card (from s3_buyer_product)";
            S(L).setValue([44.97, 44.97]); P(L).setValue([212 - 0.899 * 471 + 15, 305 + 0.899 * 153.5]);
            m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            m = L.property("ADBE Mask Parade").property(1);
            m.property("ADBE Mask Shape").setValue(rrShape(2862, 773, 596, 574, 30));
        }
        tx(c, "Foshan Sunrise Solar", 21, "2A2A33", 72, 478);
        rr(c, "verified dot", 16, 16, 8, "C8102E", 52, 471);
        rr(c, "second supplier", 280, 120, 14, "C9D6F2", 212, 640);
        return c;
    }

    function run() {
        var dir, comp, dur = W(180), L, bg, pale, slide, push, site, card, cap1, cap2, btn, pan, cur, i, gi, k, rows, ib;
        dir = findScreens(); if (!dir) { alert("No screens folder chosen. Nothing was made."); return; }
        app.beginUndoGroup("Markpedia x Wix test section");
        try {
            MK.folder = app.project.items.addFolder("Markpedia - Wix test section");
            importTwo(dir, MK.folder);
            comp = mk({ duration: dur }, CW, CH, "Markpedia - Wix test section (Wix f70-f180)");

            // ----- background: deep Markpedia blue with a soft light top-right; washes pale when the site arrives (f94-f106)
            bg = solid(comp, "0D3FB8", "BG blue"); ramp(bg, 1750, 80, "3D7BEA", 250, 1050, "08257A", true);
            L = glow(comp, "BG light", "FFFFFF", 900, 700, 1800, 60, 260, 55);
            pale = solid(comp, "DCE6F8", "BG pale (fades in)"); ramp(pale, 1500, 100, "EEF2FB", 300, 1000, "A9C2EE", false);
            K(O(pale), [[W(94), 0], [W(106), 100]], [70, 30]);

            // ----- camera rig (measured): slide f109.5-f131, push f125/126-f146, pull-back f146-f176
            slide = nul(comp, "CAM slide");
            K(P(slide), [[W(109.5), [960, 540], null, 59], [W(131), [1160, 581], 92, null]]);
            push = nul(comp, "CAM push (scales about the site)"); parentTo(push, slide);
            P(push).setValue([W0[0] - 960, W0[1] - 540]);
            K(P(push), [[W(125), [W0[0] - 960, W0[1] - 540], null, 41], [W(146), [W0[0] - 960 + 410, W0[1] - 540 + 133], 98, 74], [W(176), [W0[0] - 960 + 196, W0[1] - 540 + 4], 86, null]]);
            K(S(push), [[W(126), [100, 100], null, 53], [W(146), [125.6, 125.6], 98, 74], [W(175), [100, 100], 83, null]]);

            // ----- suppliers button (below the site: it slides out from behind it, f124-f132), click f142-f153
            btn = comp.layers.add(suppliersButton(dur)); btn.name = "+ Suppliers button"; btn.motionBlur = true; btn.collapseTransformation = true;
            parentTo(btn, push); span(btn, W(124), dur);
            K(P(btn), [[W(124), rel([-83 + 111, 95 + 15]), null, 10], [W(132), rel([-83, 95]), 90, null]]);
            K(O(btn), [[W(124), 0], [W(129), 100]], [60, 30]);
            ib = blur(btn, 0); K(blurProp(btn, ib), [[W(124), 20], [W(131), 0]], [90, 10]);
            K(S(btn), [[W(142), [100, 100], null, 60], [W(147), [95, 95], 70, null], [W(148), [95, 95], null, 60], [W(153), [100, 100], 70, null]]);

            // ----- the site: Markpedia search results (Wix: the generated website), 1208 px wide = 31.46 %
            if (MK.items.s3_buyer_search) site = comp.layers.add(MK.items.s3_buyer_search);
            else site = solid(comp, "FFFFFF", "missing s3_buyer_search", 3840, 2160);
            site.name = "Site: s3_buyer_search"; site.motionBlur = true; parentTo(site, push); span(site, W(95), dur);
            L = site.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
            site.property("ADBE Mask Parade").property(1).property("ADBE Mask Shape").setValue(rrShape(1920, 1080, 3840, 2160, 57));
            K(S(site), [[W(95), [78.6, 78.6], null, 10], [W(104), [31.46, 31.46], 90, null]]);           // ~250 % -> 100 % (start estimated)
            K(P(site), [[W(97), rel([754, 495]), null, 15], [W(113), rel([754, 435]), 88, null]]);      // drifts up 60 px, tail to f113
            K(O(site), [[W(95), 0], [W(103), 100]], [60, 20]);
            ib = blur(site, 0); K(blurProp(site, ib), [[W(95), 40], [W(107), 0]], [90, 10]);

            // ----- caption above the card: finishes typing (f79-f83), smears out sideways (f93-f97)
            cap1 = TXT(comp, "tell us what", { size: 46, color: "E6EEFF", just: "C", font: VIDEO_FONT, name: "Caption 1" });
            cap2 = TXT(comp, "you n", { size: 46, color: "E6EEFF", just: "C", font: VIDEO_FONT, name: "Caption 2" });
            parentTo(cap1, push); parentTo(cap2, push);
            P(cap1).setValue(rel([950, 300])); P(cap2).setValue(rel([950, 366]));
            rows = ["you n", "you ne", "you nee", "you need"];
            for (k = 0; k < rows.length; k++) setText(cap2, W(79.5 + k), rows[k]);
            for (k = 0; k < 2; k++) {
                L = k ? cap2 : cap1;
                i = fxAdd(L, "ADBE Motion Blur"); fset(L, i, ["Direction", "ADBE Motion Blur-0001"], 90);
                K(fp(L, i, ["Blur Length", "ADBE Motion Blur-0002"]), [[W(93), 0], [W(97), 140]], [60, 20]);
                K(O(L), [[W(93), 100], [W(98), 0]], [50, 30]); span(L, 0, W(99));
            }

            // ----- prompt card: exit f87-f109.5, ease out 86 % / in 89 %, 100 -> 82.5 %, straight line down-right
            card = comp.layers.add(promptCard(dur)); card.name = "Prompt card"; card.motionBlur = true; card.collapseTransformation = true;
            parentTo(card, push);
            K(P(card), [[W(87), rel([953, 594]), null, 86], [W(109.5), rel([1408, 836]), 89, null]]);
            K(S(card), [[W(87), [100, 100], null, 86], [W(109.5), [82.5, 82.5], 89, null]]);

            // ----- suppliers panel pops in ~1 frame as the cursor reaches it (f160-f163)
            pan = comp.layers.add(suppliersPanel(dur)); pan.name = "Suppliers panel"; pan.motionBlur = true; pan.collapseTransformation = true;
            parentTo(pan, push); span(pan, W(160), dur); P(pan).setValue(rel([32, 569]));
            K(O(pan), [[W(160), 0], [W(161), 100]], [0, 0]);
            K(S(pan), [[W(160), [86, 86], null, 8], [W(163), [100, 100], 90, null]]);
            ib = blur(pan, 0); K(blurProp(pan, ib), [[W(160), 14], [W(162.5), 0]], [80, 10]);

            // ----- cursor: black arrow 112 px tall, tip at the layer origin; path = measured, one key per frame
            cur = SL(comp, "Cursor (measured path)"); gi = addGroup(cur, "arrow");
            pathItem(cur, gi, [[0, 0], [0, 23.5], [5.6, 18.1], [9.4, 27], [13.2, 25.4], [9.5, 16.8], [17, 16.8]], true);
            strokeItem(cur, gi, "FFFFFF", 0.35); fillItem(cur, gi, "0A0A0C");
            S(cur).setValue([415, 415]); cur.motionBlur = true; span(cur, W(79), dur);
            rows = []; for (k = 0; k < TIPS.length; k++) rows.push([W(TIPS[k][0]), [TIPS[k][1], TIPS[k][2]], 0, 0]);
            K(P(cur), rows);
            rows = []; for (k = 0; k < ROT.length; k++) rows.push([W(ROT[k][0]), ROT[k][1]]);
            K(R(cur), rows, [50, 50]);
            // click: squash to 89 % (f143-f147), hold to f149, back by f153
            K(S(cur), [[W(142), [415, 415], null, 60], [W(147), [369, 369], 70, null], [W(149), [369, 369], null, 60], [W(153), [415, 415], 70, null]]);
            marker(cur, W(145), "click");

            comp.openInViewer();
        } catch (e) { alert("Something went wrong: " + e.toString() + (e.line ? " (line " + e.line + ")" : "")); }
        finally { app.endUndoGroup(); }
        if (MK.warn.length) alert("Notes:\\n" + MK.warn.slice(0, 20).join("\\n"));
    }
`;
const head = `/*
 Markpedia x Wix film - TEST SECTION (Wix frames 70-180, 3.7 s at 29.97 fps)
 After Effects 2020 or later. File > Scripts > Run Script File..., keep the "Markpedia/screens" folder next to this file
 (or pick it when asked). Builds one comp in a folder "Markpedia - Wix test section".
 Timing, eases, camera rig and cursor path are measured frame by frame from the Wix film
 (see animations/Markpedia/wix_study_f79-f165.md). Generated by tools/make_markpedia_wix_test.js.
*/
(function () {
`;
const out = head + lib + section + '\n    run();\n})();\n';
fs.writeFileSync(path.join(root, 'animations', 'Markpedia_Wix_TestSection.jsx'), out);
console.log('written', out.length);
