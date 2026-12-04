// Headless smoke test of TextFlow 2.0 against a mock of the AE scripting API.
const vm=require('vm'),fs=require('fs'),path=require('path');
const {ctx,CompItem,asked,VALID}=require('./ae_mock')();
const TF=ctx.TextFlow;let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
// markup
const mk=TF.parseMarkup('Just smart shopping // {made simple.}');
ok(mk.text==='Just smart shopping\rmade simple.','markup text');ok(mk.words.length===5&&mk.words[3].acc&&!mk.words[2].acc,'markup words');
ok(mk.lines===2&&mk.nch===mk.text.replace('\r','').length,'nch excludes line break '+mk.nch);
// full self-test through the API mock
const rep=ctx.TextFlow.selfTest();console.log(rep);
ok(/(\d+) \/ \1 looks/.test(rep)&&rep.indexOf('FAIL')<0,'all looks passed');
// detailed checks
const comp=new CompItem('c',1920,1080);
const base=ctx.TextFlow.fromBase;
// throw look 3D
const o={font:'Arial',size:90,tracking:0,colors:{a:[0,0,1,1],b:[0,1,1,1],dark:[.1,.1,.1,1],bg:[1,1,1,1]},depth:true,extend:true,overlap:0,accentMode:null,tweak:{},start:0};
function lookByKey(k){const t=TF; return null}
const S0=TF.fromBase({unit:4,order:1,stagger:0,ramp:.13,inBlurX:22,inBlurY:22,inRise:0,inScale:100,exitDur:.17,exitStagger:0,outBlurX:24,outBlurY:12,outRise:0,outScale:100,swNow:0,swDelay:.15,swDur:.32,gradient:1,accent:'all',layerIn:.13,layerOut:.17,startScale:136,endScale:66,exitScale:55,dir:2,drift:120,tilt:0,hold:.8,size:1,settle:0},{depth:1});
const r=TF.buildPhrase(comp,'Ever bought {something}',S0,o,1);ok(S0.depth===1,'depth flag');
const L=r.layer,tr=L.property('ADBE Transform Group');
const sc=tr.property('ADBE Scale'),pos=tr.property('ADBE Position');
ok(r.warnings.length===0,'no warnings '+r.warnings);
ok(L.threeDLayer,'3D on');
ok(pos.keys.length===3,'continuous throw: 3 position keys '+pos.keys.length);
const zoom=1920*50/36,z=pos.keys.map(k=>k.v[2]);
ok(Math.abs(zoom/(zoom+z[0])*100-136)<1e-6,'starts near camera, 136% '+z[0]);
ok(Math.abs(zoom/(zoom+z[1])*100-66)<1e-6,'recedes to 66%');
ok(z[0]<z[1]&&z[1]<z[2],'z increases monotonically (moving away)');
const ys=pos.keys.map(k=>k.v[1]);
ok(ys[0]===540&&ys[1]===540&&Math.abs(ys[2]-(540-120))<1e-6,'drift only during the exit (baseline holds while readable): '+ys.map(v=>v.toFixed(1)));
ok(pos.keys.every((k,i)=>i===0||k.t>pos.keys[i-1].t),'key times increase');
ok(Math.abs(pos.keys[0].t-1)<1e-9&&Math.abs(pos.keys[2].t-(1+r.T.life))<1e-9,'keys span layer life');
ok(L.outPoint-L.inPoint===r.T.life,'layer length = life');
// animators
const an=L.property('ADBE Text Properties').property('ADBE Text Animators');
const nm=an.kids.map(a=>a.name);ok(nm.some(n=>n.indexOf('TF Enter')===0)&&nm.some(n=>n.indexOf('TF Exit')===0)&&nm.some(n=>n.indexOf('TF Colour - accent gradient')===0)&&nm.every(n=>n.length>12),'animators are labelled: '+nm.join(' | '));
const en=an.kids.find(a=>a.name.indexOf('TF Enter')===0);const sel=en.property('ADBE Text Selectors').property(1);
const mx=sel.property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount');
ok(mx.keys.length===2&&mx.keys[0].v===100&&mx.keys[1].v===0,'phrase enter = max amount 100->0');
// words rise, staggered -> offset keys
const S1=TF.fromBase({unit:2,order:1,stagger:.13,ramp:.28,inBlurX:18,inBlurY:18,inRise:36,inScale:100,exitDur:.17,exitStagger:0,outBlurX:20,outBlurY:8,outRise:0,outScale:90,swNow:1,swDelay:.15,swDur:.32,gradient:1,accent:'marked',layerIn:.01,layerOut:.17,startScale:100,endScale:88,exitScale:82,dir:1,drift:0,tilt:0,hold:.35,size:1},{});
const o2=Object.assign({},o,{depth:false});
const r2=TF.buildPhrase(comp,'Ever bought {something}',S1,o2,0);
const an2=r2.layer.property('ADBE Text Properties').property('ADBE Text Animators');
const en2=an2.kids.find(a=>a.name.indexOf('TF Enter')===0).property('ADBE Text Selectors').property(1);
const sels=an2.kids.find(a=>a.name.indexOf('TF Enter')===0).property('ADBE Text Selectors').kids;
ok(sels.length===3,'one selector per word: '+sels.length);
const mk3=sels.map(s=>s.property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount').keys);
ok(mk3.every((k,i)=>k[0].v===100&&k[k.length-1].v===0&&Math.abs(k[k.length-1].t-(i*.13+.28))<1e-9),'each word fades out its mask at i*stagger+ramp: '+JSON.stringify(mk3[2]));
ok(Math.abs(r2.T.enterD-(2*.13+.28))<1e-9,'enter duration = (U-1)*stagger+ramp');
ok(sels.map(s=>[s.property('ADBE Text Percent Start').value,s.property('ADBE Text Percent End').value]).every((p,i)=>Math.abs(p[0]-100*i/3)<1e-9&&Math.abs(p[1]-100*(i+1)/3)<1e-9),'selector ranges partition the text');
// many units -> flowing Offset within AE limits
const longTxt=Array.from({length:30},(_,i)=>'w'+i).join(' ');
const r5=TF.buildPhrase(comp,longTxt,S1,o2,0);const en5=r5.layer.property('ADBE Text Properties').property('ADBE Text Animators').kids.find(a=>a.name.indexOf('TF Enter')===0).property('ADBE Text Selectors').property(1);
const off=en5.property('ADBE Text Percent Offset');
ok(r5.warnings.length===0&&off.keys.length===2&&off.keys[0].v===0&&off.keys[1].v===100,'30 words use Offset 0->100 (limit) '+r5.warnings);
ok(Math.abs(off.keys[1].t-30*.13)<1e-9,'offset mode lasts U*stagger');
const dark=an2.kids.find(a=>a.name.indexOf('TF Colour - turns dark')===0);
ok(dark&&dark.property('ADBE Text Selectors').numProperties===2,'dark selectors for the 2 non-accent words');
const dsel=dark.property('ADBE Text Selectors').property(1).property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount');
ok(dsel.keys.length===3&&dsel.keys[2].v===100,'dark switch keys');
ok(r2.layer.threeDLayer===false&&tr&&r2.layer.property('ADBE Transform Group').property('ADBE Scale').keys.length===4,'2D scale keys');
// tilt
const S2=TF.fromBase({settle:0,unit:4,order:1,stagger:0,ramp:.15,inBlurX:20,inBlurY:20,inRise:0,inScale:100,exitDur:.17,exitStagger:0,outBlurX:20,outBlurY:10,outRise:0,outScale:100,swNow:0,swDelay:.15,swDur:.3,gradient:0,accent:'all',layerIn:.16,layerOut:.2,startScale:150,endScale:42,exitScale:30,dir:2,drift:190,tilt:58,hold:.9,size:1},{});
const r3=TF.buildPhrase(comp,'Hello',S2,Object.assign({},o,{depth:false}),0);
const xr=r3.layer.property('ADBE Transform Group').property('ADBE Rotate X');
ok(r3.layer.threeDLayer&&xr.keys.length===3&&xr.keys[0].v===0&&Math.abs(xr.keys[1].v-58)<1e-9,'tilt keys');
// unknown match names
const bad=[...asked].filter(x=>!VALID.has(x));ok(bad.length===0,'unknown match names: '+bad.join(','));
// curve for preview
const c=TF.curve(S1,3,9);ok(c.scale.length===91&&c.units.length===3&&Math.abs(c.scale[0]-100)<1e-9,'curve data');
const c4=TF.curve(S0,1,9);ok(Math.abs(c4.scale[0]-136)<1e-9,'throw curve starts 136');
// ---- settle throw: 4 keys, linear glide, fast accelerating exit, far end
const P=name=>TF.fromBase(TF.presets().filter(p=>p.key===name)[0],{});
const St=P('throw');ok(St.settle===1&&St.depth===1,'throw preset uses settle + depth (3D at rest = exactly 100 %)');
const r6=TF.buildPhrase(comp,'then found it',St,o,0);ok(r6.warnings.length===0,'throw no warnings '+r6.warnings);
const p6=r6.layer.property('ADBE Transform Group').property('ADBE Position');
ok(p6.keys.length===4,'settle throw has 4 position keys');
const sc6=p6.keys.map(k=>zoom/(zoom+k.v[2])*100);
ok(Math.abs(sc6[0]-195)<1e-6&&Math.abs(sc6[1]-100)<1e-6&&Math.abs(sc6[2]-(100-25*(p6.keys[2].t-p6.keys[1].t)))<0.01&&sc6[3]<50,'195 > lands at 100 > breathes at 25 %/s > thrown away '+sc6.map(v=>v.toFixed(0)));
ok(p6.keys[1].v[1]===p6.keys[2].v[1],'no drift while holding');
ok(p6.keys[3].t-p6.keys[2].t<=0.23&&Math.abs(p6.keys[1].t-.48)<.02,'entrance lands at 0.48 s, exit window is short');
ok(p6.interp&&p6.interp[2][1]==='L'&&p6.interp[3][0]==='L'&&p6.interp[3][1]==='B','glide segment is linear (A out, B in)');
ok(Math.abs(p6.eases[4][0][2].speed)>1000&&p6.eases[4][0][2].influence<40,'exit arrives at speed with low influence');
const vz=(i)=>Math.abs(p6.keys[i+1].v[2]-p6.keys[i].v[2])/(p6.keys[i+1].t-p6.keys[i].t);
ok(vz(2)>vz(1)*8,'exit is much faster than the glide');
// ---- lead + typed letters + whole words ($500 cheaper a week later?)
const Sl=Object.assign({},P('tlead'),{plan:''});const mk7=TF.parseMarkup('{$500} cheaper a week {later?}');const P7=TF.plan(Sl,mk7);
ok(P7&&P7.lead.length===1&&P7.lead[0].a===0&&P7.lead[0].b===3,'plan: first word is the lead throw-in');
ok(P7.evs.filter(e=>e.a===e.b).length===7+1+4+6-0,'plan: every remaining letter is its own typed event '+P7.evs.length);
const r7=TF.buildPhrase(comp,'{$500} cheaper a week {later?}',Sl,o,0);ok(r7.warnings.length===0,'plan no warnings '+r7.warnings);
const names7=r7.layer.property('ADBE Text Properties').property('ADBE Text Animators').kids.map(a=>a.name);
ok(names7.some(n=>n.indexOf('TF Enter - lead word')===0),'lead animator labelled: '+names7.join(' | '));
const an7=r7.layer.property('ADBE Text Properties').property('ADBE Text Animators').kids.filter(a=>a.name.indexOf('TF Enter')===0&&a.name.indexOf('lead')<0);
const ts=an7[an7.length-1].property('ADBE Text Selectors').kids;ok(ts.length===P7.evs.length,'one labelled selector per typed letter '+ts.length);
const k0=ts[0].property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount').keys;ok(k0[0].t>=0&&k0[1].t>=Sl.leadRamp-1e-9,'typing starts after the lead lands');
ok(ts.every(t=>t.name&&t.name.length>3),'selectors are named');
// custom plan string: lead, typed word, pause, then whole words; dark switch for word 1
const Sp=Object.assign({},Sl,{plan:'L0s0.95 T0.4/0.055 T W1.05 W',lead:0,swNow:0});
const P8=TF.plan(Sp,mk7);ok(Math.abs(P8.sw[0]-0.95)<1e-9&&P8.sw[1]===-1,'plan: dark switch time for word 1');
ok(P8.span[3].mode==='W'&&Math.abs(P8.span[3].t0-1.05)<1e-9&&P8.span[4].t0>=P8.span[3].t1-1e-9,'plan: whole words follow in order');
ok(Math.abs(P8.span[1].t0-0.4)<1e-9&&Math.abs(P8.evs[1].t-P8.evs[0].t-0.055)<1e-9,'plan: typed at 0.055 s per letter');
const r9=TF.buildPhrase(comp,'{$500} cheaper a week {later?}',Sp,o,0);ok(r9.warnings.length===0,'custom plan builds '+r9.warnings);
const dk9=r9.layer.property('ADBE Text Properties').property('ADBE Text Animators').kids.find(a=>a.name.indexOf('TF Colour - turns dark')===0);
ok(dk9&&dk9.property('ADBE Text Selectors').kids.length===4,'dark animator: 3 dark words + the switching lead word');
// ---- inX slide
const Sw=Object.assign({},P('soft'),{inX:70,plan:''});const r8=TF.buildPhrase(comp,"we've all been there.",Sw,o,0);ok(r8.warnings.length===0,'soft no warnings '+r8.warnings);
const pos8=r8.layer.property('ADBE Text Properties').property('ADBE Text Animators').kids.filter(a=>a.name.indexOf('TF Enter')===0).map(a=>a.property('ADBE Text Animator Properties').kids.find(k=>k.matchName==='ADBE Text Position 3D')).find(Boolean);
ok(pos8&&pos8.value[0]>0,'inX moves words in sideways');
// we've all, measured: rises from below, no sideways move, slow cubic settle, faster fade
{const Sm=TF.compose({look:'soft'});ok(Sm.inX===0&&Sm.inRise>100&&Math.abs(Sm.ramp-0.45)<1e-9&&Sm.fadeIn<Sm.ramp&&Sm.inBlurY>Sm.inBlurX,'soft look = measured lift');
 const mW=TF.parseMarkup("we've all"),TW=TF.timing(Sm,2,null);
 const fr=t=>TF.state(Sm,mW,null,TW,t).units[0].dy/Sm.inRise;
 // measured remaining rise of "we've" (cubic fit, max error 4 px): 0.11 s -> 0.44, 0.21 s -> 0.18, 0.31 s -> 0.07
 ok(Math.abs(fr(0.11)-0.44)<0.08&&Math.abs(fr(0.21)-0.18)<0.06&&Math.abs(fr(0.31)-0.07)<0.04,'lift follows the measured rise '+[0.11,0.21,0.31].map(fr).map(x=>x.toFixed(2)).join(','));}
// preview curve follows the new throw
const cT=TF.curve(St,1,9),mn=Math.min.apply(null,cT.scale);ok(Math.abs(cT.scale[0]-195)<1e-9&&mn<50,'throw preview ends far '+mn.toFixed(1));
const cL=TF.curve(Sl,22,9,P7);ok(cL.units.length===5&&cL.units[0].in1<=Sl.leadRamp+1e-9&&cL.units[1].in0>=Sl.leadRamp,'lead preview: first word lands before typing');
// the preview/keyframe profile reproduces the measured video curve (width % of rest) within a few percent
(function(){const T=[0.11,0.21,0.35,0.48,0.68,0.88,0.95,1.01,1.05],M=[132,115.6,106.7,100,94.4,88.9,83.3,76.7,67.8];
 const Sx=Object.assign({},St);const c=TF.curve(Sx,1,9);const life=c.T.life,N=c.scale.length-1;
 let worst=0;T.forEach((t,i)=>{const k=Math.round(t/life*N);worst=Math.max(worst,Math.abs(c.scale[k]-M[i]))});
 console.log('worst deviation from measured throw: '+worst.toFixed(1)+' % (life '+life.toFixed(2)+' s)');ok(worst<9,'throw matches the video curve, worst '+worst.toFixed(1));})();
// all four study looks build with labelled animators and the right timeline
['rise','throw','tlead','soft'].forEach(k=>{const SS=P(k),txt={rise:'Ever bought {something}',throw:'then found it',tlead:'{$500} cheaper a week {later?}',soft:"we've all"}[k];
 const rr=TF.buildPhrase(comp,txt,SS,o,0);ok(rr.warnings.length===0,k+' builds clean '+rr.warnings);
 const nms=rr.layer.property('ADBE Text Properties').property('ADBE Text Animators').kids.map(a=>a.name);ok(nms.every(n=>/^TF (Enter|Exit|Colour) - /.test(n)),k+' labels '+nms.join(' | '));
 console.log(k+': life '+rr.T.life.toFixed(2)+' s  animators: '+nms.join(' | '));});
const lifeOf=k=>TF.buildPhrase(comp,{rise:'Ever bought {something}',throw:'then found it',tlead:'{$500} cheaper a week {later?}',soft:"we've all"}[k],P(k),o,0).T.life;
ok(Math.abs(lifeOf('rise')-0.8)<0.06&&Math.abs(lifeOf('throw')-1.13)<0.05&&Math.abs(lifeOf('tlead')-2.0)<0.08&&lifeOf('soft')<2,'phrase lengths: video timing, fast lift (0.8 / 1.13 / 2.0 / <2 s): '+['rise','throw','tlead','soft'].map(lifeOf).map(x=>x.toFixed(2)).join(' / '));
const f2=TF.fromBase(P3=TF.presets().filter(p=>p.key==='tlead')[0],{speed:2});ok(f2.plan==='L0.01s0.475 T0.21/0.028 T0.5/0.028 W0.56/0.075 W0.635/0.09'.replace(/0\.028/g,'0.028')||f2.plan.indexOf('L0.01s0.475')===0,'speed slider stretches the word plan: '+f2.plan);
// ---- chain syntax, grouped layers, preview state
const pl1=TF.parseLine('&1.04 @soft:marked {been there.}');ok(pl1.par&&Math.abs(pl1.delay-1.04)<1e-9&&pl1.tok==='soft:marked'&&pl1.text==='{been there.}','parseLine');
const ch1=TF.parseChain('rise>throw:blue');ok(ch1&&ch1.arrive==='rise'&&ch1.leave==='throw'&&ch1.colour==='blue','chain arrive>leave:colour');
ok(TF.parseChain('soft:dark').look==='soft'&&TF.parseChain('soft:dark').colour==='dark'&&TF.parseChain('soft').look==='soft'&&TF.parseChain('zzz')===null&&TF.parseChain(':dark').colour==='dark','chain: look keys, junk, colour only');
const o3=Object.assign({},o,{start:0,overlap:0,extend:true,tweak:{}});
const comp3=new CompItem('g',1920,1080);
const seq=TF.buildSequence(comp3,["@soft:dark we've all","&1.04 @soft:marked {been there.}","@rise next phrase"],{look:'rise',arrive:'rise',leave:'smear',colour:'bluedark'},o3);
ok(seq.warnings.length===0,'grouped sequence builds '+seq.warnings);
const [la,lb,lc]=seq.layers;
ok(Math.abs(lb.inPoint-(la.inPoint+1.04))<1e-9,'second layer starts 1.04 s after the first');
ok(Math.abs(lb.outPoint-la.outPoint)<1e-6,'both layers leave together '+la.outPoint+' '+lb.outPoint);
ok(Math.abs(lc.inPoint-la.outPoint)<1e-6,'next phrase starts when the group ends');
// preview state follows the throw: snapped-in + blurred at the start, sharp in the glide, gone at the end
const mkT=TF.parseMarkup('then found it'),PT=TF.plan(St,mkT),UT=1,TT=TF.timing(St,UT,PT);
const s0=TF.state(St,mkT,PT,TT,0.03),s1=TF.state(St,mkT,PT,TT,0.6),s2=TF.state(St,mkT,PT,TT,TT.life);
ok(s0.units[0].op>0.9&&s0.units[0].bx>15,'state: opacity snapped in, still blurred '+s0.units[0].op.toFixed(2)+' '+s0.units[0].bx.toFixed(1));
ok(s1.units[0].bx<0.5&&s1.units[0].op>0.99&&s1.layer.s<100&&s1.layer.s>90,'state: sharp, breathing slowly during the glide '+s1.layer.s.toFixed(0));
ok(s2.units[0].op<0.01&&s2.layer.s<50,'state: gone and far away at the end '+s2.layer.s.toFixed(0));
const mkR=TF.parseMarkup('Ever bought {something}'),SR=P('rise'),PR=TF.plan(SR,mkR),TR=TF.timing(SR,3,PR),r0=TF.state(SR,mkR,PR,TR,0.05);
ok(r0.units.length===19&&r0.units[0].op>0&&r0.units[18].op===0,'state: first word arrives before the last');
ok(TF.compose({arrive:'slidel',leave:'slider',colour:'blue'}).inX<0&&TF.compose({arrive:'slidel',leave:'slider',colour:'blue'}).outX>0,'compose: slide from left in, slide right out');
// typed line grows from the middle: position keys glide the visible part back to centre
const Sg=P('tlead');ok(Sg.grow===1,'look 3 grows from the middle');
const rg=TF.buildPhrase(comp,'{$500} cheaper a week {later?}',Sg,o,0);ok(rg.warnings.length===0,'grow builds clean '+rg.warnings);
const pg=rg.layer.property('ADBE Transform Group').property('ADBE Position').keys;
ok(pg.length>10&&pg[0].v[0]>pg[pg.length-1].v[0]+100,'grow: starts shifted right (only $500 visible), ends centred '+pg[0].v[0]+' > '+pg[pg.length-1].v[0]);
ok(Math.abs(pg[pg.length-1].v[0]-960)<1e-6&&pg.every((k,i)=>i===0||k.t>pg[i-1].t),'grow: ends exactly at the centre, key times increase');
const pn=TF.buildPhrase(comp,'then found it',St,o,0).layer.property('ADBE Transform Group').property('ADBE Position').keys;ok(pn.length===4,'throw: 4 position keys (depth), no grow keys');

// ---- re-study of the video (v3.1)
{
 const P=(S,raw,t)=>{const m=TF.parseMarkup(raw),Pl=TF.plan(S,m),T=TF.timing(S,1,Pl);return TF.state(S,m,Pl,T,t)};
 // line 1: every word lands on the gradient, then turns dark one after another (not only the marked word)
 const R=TF.compose({look:'rise'});
 const early=P(R,'Ever bought something',0.08),late=P(R,'Ever bought something',0.75);
 ok(early.units[0].mix<0.2,'rise: Ever starts blue '+early.units[0].mix.toFixed(2));
 ok(late.units.every(u=>u.mix>0.95),'rise: every word ends dark '+late.units.map(u=>u.mix.toFixed(1)).join(','));
 const m1=P(R,'Ever bought something',0.3);const wm=[0,1,2].map(w=>m1.units.find(u=>u.w===w).mix);
 ok(wm[0]>wm[1]&&wm[1]>=wm[2],'rise: the dark wave runs left to right '+wm.map(x=>x.toFixed(2)).join(','));
 // line 3: whole words slide in from the right
 const L3=TF.compose({look:'tlead'});const mk3=TF.parseMarkup('{$500} cheaper a week {later?}'),P3=TF.plan(L3,mk3),T3=TF.timing(L3,1,P3);
 const wk=TF.state(L3,mk3,P3,T3,1.13).units.find(u=>u.w===3);ok(wk.dx>30,'tlead: "week" arrives from the right '+wk.dx.toFixed(1));
 const wk2=TF.state(L3,mk3,P3,T3,1.5).units.find(u=>u.w===3);ok(Math.abs(wk2.dx)<1,'tlead: "week" settles '+wk2.dx.toFixed(2));
 // line 4/5: been there. pushes we've all to the left, without fading it
 const c5=new CompItem('c5',1920,1080);const o5=Object.assign({},o,{depth:false,start:0});
 const sq=TF.buildSequence(c5,["@soft we've all","&1.04 @push been there."],{look:'rise',arrive:'rise',leave:'smear',colour:'bluedark'},o5);
 const ws=sq.layers.map(l=>l.sourceRectAtTime(0).width),px=sq.layers.map(l=>l.property('ADBE Transform Group').property('ADBE Position').valueAtTime(2.0)[0]);
 const gap=px[1]-ws[1]/2-(px[0]+ws[0]/2);
 ok(gap>10&&gap<40,'push: been there. sits beside we\'ve all, no overlap, one space apart: '+gap.toFixed(1));
 ok(Math.abs((px[0]-ws[0]/2+px[1]+ws[1]/2)/2-960)<1e-6,'push: the pair is centred on the comp');
 ok(Math.abs(sq.layers[0].property('ADBE Transform Group').property('ADBE Position').valueAtTime(0.5)[0]-960)<1e-6,'push: we\'ve all is centred before been there. arrives');
 ok(sq.layers[0].outPoint===sq.layers[1].outPoint,'push: both leave together');
 ok(sq.warnings.length===0,'push sequence: no warnings '+sq.warnings.join('|'));
 ok(TF.parseChain('push')&&TF.parseChain('rise:wave'),'chain knows push and wave');
}

// ---- own colours per line
{
 const c=TF.parseChain('rise:#FF3366');ok(c&&c.look==='rise'&&c.hex&&Math.abs(c.hex[0][0]-1)<0.01&&Math.abs(c.hex[0][1]-0.2)<0.01,'rise:#FF3366 -> look + colour');
 const g=TF.parseChain('slidel>fade:blue:#112233-#AABBCC');ok(g&&g.arrive==='slidel'&&g.leave==='fade'&&g.colour==='blue'&&g.hex[1][0]>0.6,'chain + gradient hex');
 const only=TF.parseChain(':#00FF00');ok(only&&only.hex&&!only.look&&!only.arrive,'colour-only token keeps the panel look');
 const c6=new CompItem('c6',1920,1080);const o6=Object.assign({},o,{depth:false,start:0,colors:{a:[0,0,1,1],b:[0,1,1,1],dark:[.1,.1,.1,1],bg:[1,1,1,1]}});
 const sq=TF.buildSequence(c6,["@rise:#FF0000 red line","@rise normal line"],{look:'rise'},o6);
 const fills=L=>{const r=[];const walk=p=>{(p.kids||[]).forEach(k=>{if(k.name==='ADBE Text Fill Color')r.push(k._v);walk(k)})};walk(L.root);return JSON.stringify(r)};
 const td=L=>L.property('ADBE Text Properties').property('ADBE Text Document')._v.fillColor;
 ok(td(sq.layers[0])[0]===1&&td(sq.layers[0])[2]===0,'line colour #FF0000 used for that layer '+JSON.stringify(td(sq.layers[0])));
 ok(td(sq.layers[1])[2]===1,'next line back to the panel colour '+JSON.stringify(td(sq.layers[1])));
 ok(o6.colors.a[2]===1,'panel colours untouched');
}

// ---- plugin-wide rules: fast pacing, one baseline, one size, no overlaps
{
 const sp=TF.splitLines(['@rise Demand for {Chinese products across Africa} continues to grow every year','&1.04 @push every single year now','short one'],3);
 ok(JSON.stringify(sp)===JSON.stringify(['@rise Demand for {Chinese}','@rise {products across Africa}','@rise continues to grow','@rise every year','&1.04 @push every single','@push year now','short one']),'split into balanced pieces, marks reopened '+JSON.stringify(sp));
 ok(TF.splitLines(['a b c d'],0)[0]==='a b c d'&&TF.splitLines(['a b c d'],3).length===2,'0 = no limit, 4 words -> 2 + 2');
 const c7=new CompItem('c7',1920,1080);const o7=Object.assign({},o,{start:0,overlap:0,maxWords:3,endHold:1.0,depth:false});
 const sq=TF.buildSequence(c7,['@rise Demand for {Chinese products} across Africa','@throw continues to grow every year'],{look:'rise'},o7);
 ok(sq.warnings.length===0,'fast sequence builds '+sq.warnings.join('|'));
 ok(sq.layers.length===4&&sq.layers.every(l=>l.name.split(' ').length<=3),'no layer has more than 3 words: '+sq.layers.map(l=>l.name).join(' | '));
 for(let i=1;i<sq.layers.length;i++)ok(sq.layers[i].inPoint>=sq.layers[i-1].outPoint-0.05-1e-9,'phrases only overlap for the 0.05 s hand-over ('+(i+1)+')');
 const ay=sq.layers.map(l=>l.property('ADBE Transform Group').property('ADBE Anchor Point').value[1]);
 ok(ay.every(y=>Math.abs(y-ay[0])<1e-9),'every phrase on one baseline: '+ay.join(','));
  const sc=sq.layers.map(l=>l.property('ADBE Transform Group').property('ADBE Scale')).filter(p=>p.numKeys);
 // same size at the same time after landing: every phrase breathes at the same rate
 const S1=TF.compose({look:'rise'}),S2=TF.compose({arrive:'slider',leave:'smear',colour:'wave'}),S3=TF.compose({look:'throw'});
 const at=(S,dt)=>{const T=TF.timing(S,2,null);const land=T.settle?T.tA:0;return TF.layerAt(S,T,land+dt).s};
 ok(Math.abs(at(S1,0.2)-at(S2,0.2))<1.5&&Math.abs(at(S3,0.2)-at(S1,0.2))<6,'about the same breathing 0.2 s after landing: '+[S1,S2,S3].map(S=>at(S,0.2).toFixed(1)).join(' / '));
 ok(sc.every(p=>{const k=p.keys.map(x=>Array.isArray(x.v)?x.v[0]:x.v);return k.slice(1,-1).every(v=>v>=84&&v<=100)}),'holds stay within 84-100 % (breathing cap)');
 const last=sq.layers[3],T3=TF.timing(TF.compose({look:'throw'}),1,null);
 ok(last.outPoint-last.inPoint>T3.life+0.1,'the last phrase holds longer '+(last.outPoint-last.inPoint).toFixed(2)+' vs '+T3.life.toFixed(2));
 ok(TF.compose({look:'rise'}).endScale===100&&TF.compose({look:'tlead'}).endScale===100&&TF.compose({look:'soft'}).endScale===100&&TF.compose({look:'push'}).endScale===100,'looks breathe uniformly instead of each having its own hold size');
}

// ---- smooth + stable: breathing, no grow-back, & pairs share one size
{
 const c8=new CompItem('c8',1920,1080);const o8=Object.assign({},o,{start:0,overlap:0.05,maxWords:3,endHold:1,depth:false});
 const r=TF.buildSequence(c8,['@slideup>fade:dark continues to grow','&0.45 @push every year.'],{look:'rise'},o8);ok(r.warnings.length===0,'pair builds '+r.warnings);
 const s=l=>l.property('ADBE Transform Group').property('ADBE Scale');
 ok([0.5,0.8,1.2,1.5].every(t=>Math.abs(s(r.layers[0]).valueAtTime(t)[0]-s(r.layers[1]).valueAtTime(t)[0])<1e-6),'& pair: both phrases are the same size at every moment');
 const k=s(r.layers[0]).keys.map(x=>x.v[0]);ok(k.every((v,i)=>i===0||v<=k[i-1]+1e-9),'breathing never grows back on the way out: '+k.map(v=>v.toFixed(0)).join('>'));
 ok(k[1]<100,'it keeps moving while it holds (not frozen at 100 %)');
}
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
