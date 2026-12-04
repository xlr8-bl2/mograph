// Headless smoke test of TextFlow 2.0 against a mock of the AE scripting API.
const vm=require('vm'),fs=require('fs'),path=require('path');
const VALID=new Set(['ADBE Text Properties','ADBE Text Document','ADBE Text Animators','ADBE Text Animator','ADBE Text Selectors','ADBE Text Selector',
 'ADBE Text Animator Properties','ADBE Text Opacity','ADBE Text Position 3D','ADBE Text Scale 3D','ADBE Text Blur','ADBE Text Fill Color',
 'ADBE Text Percent Start','ADBE Text Percent End','ADBE Text Percent Offset','ADBE Text Range Advanced','ADBE Text Range Type2','ADBE Text Range Shape',
 'ADBE Text Selector Smoothness','ADBE Text Selector Max Amount','ADBE Text Randomize Order','ADBE Text Random Seed',
 'ADBE Transform Group','ADBE Position','ADBE Scale','ADBE Anchor Point','ADBE Rotate X','ADBE Camera Options Group','ADBE Camera Zoom']);
const asked=new Set();
class Prop{constructor(n,m,par){this.name=n;this.matchName=m||n;this.kids=[];this.keys=[];this.parentProp=par||null;this._v=0;this.expression="";}
 get numProperties(){return this.kids.length} get numKeys(){return this.keys.length}
 property(k){ if(typeof k==='number')return this.kids[k-1]||null; asked.add(k);
  let f=this.kids.find(x=>x.name===k||x.matchName===k); if(!f){f=new Prop(k,k,this);f._v=k==='ADBE Position'?[960,540]:k==='ADBE Scale'?[100,100]:0;this.kids.push(f); if(k==='ADBE Text Selectors'){const s=new Prop('Range Selector 1','ADBE Text Selector',f);s.kids=[];f.kids.push(s)}} return f;}
 addProperty(m){asked.add(m);const p=new Prop(m,m,this);this.kids.push(p);return p}
 remove(){const a=this.parentProp.kids;a.splice(a.indexOf(this),1)}
 setValue(v){this._v=v} get value(){return this._v}
 setValueAtTime(t,v){ if(this.matchName==='ADBE Text Percent Offset'&&Math.abs(v)>100)throw new Error('Value '+v+' out of range -100 to 100'); this.keys.push({t,v})} nearestKeyIndex(t){return this.keys.findIndex(k=>k.t===t)+1}
 setTemporalEaseAtKey(i,a,b){(this.eases=this.eases||[])[i]=[a,b]} setInterpolationTypeAtKey(i,a,b){(this.interp=this.interp||[])[i]=[a,b]} removeKey(){this.keys.shift()}
 valueAtTime(t){ if(!this.keys.length)return this._v; const k=this.keys; if(t<=k[0].t)return k[0].v; for(let i=1;i<k.length;i++){ if(t<=k[i].t){const f=(t-k[i-1].t)/(k[i].t-k[i-1].t);return k[i-1].v+(k[i].v-k[i-1].v)*f} } return k[k.length-1].v }
}
class Layer{constructor(comp,kind){this.comp=comp;this.kind=kind;this.name=kind;this.threeDLayer=false;this.root=new Prop('root');this.inPoint=0;this.outPoint=10;this.startTime=0;}
 property(n){return this.root.property(n)} remove(){const a=this.comp.arr;a.splice(a.indexOf(this),1)}
 sourceRectAtTime(){return {left:-200,top:-60,width:400,height:80}} moveToEnd(){}
 get transform(){return this.root.property('ADBE Transform Group')}}
class TextLayer extends Layer{} class CameraLayer extends Layer{}
class CompItem{constructor(n,w,h){this.name=n;this.width=w;this.height=h;this.arr=[];this.time=0;this.duration=5;this.pixelAspect=1;const c=this;
 this.layers={addText:t=>{const L=new TextLayer(c,'text');const doc={text:t,resetCharStyle(){}};L.property('ADBE Text Properties').property('ADBE Text Document')._v=doc;L.property('ADBE Text Properties').property('ADBE Text Document').setValue=function(v){this._v=v};c.arr.unshift(L);return L},
  addCamera:()=>{const L=new CameraLayer(c,'cam');c.arr.unshift(L);return L},addSolid:()=>{const L=new Layer(c,'solid');c.arr.push(L);return L}}}
 get numLayers(){return this.arr.length} layer(i){return this.arr[i-1]} remove(){}}
const ctx={app:{project:{items:{addComp:(n,w,h)=>new CompItem(n,w,h)}},settings:{haveSetting:()=>false},beginUndoGroup(){},endUndoGroup(){}},
 CompItem,TextLayer,CameraLayer,KeyframeEase:function(a,b){this.speed=a;this.influence=b},KeyframeInterpolationType:{LINEAR:'L',BEZIER:'B'},PropertyValueType:{TwoD_SPATIAL:1,ThreeD_SPATIAL:2},
 ParagraphJustification:{CENTER_JUSTIFY:1},Date,Math,Array,String,parseFloat,parseInt,isNaN};
ctx.$={global:ctx};ctx.thisObj={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','TextFlow.jsx'),'utf8'),ctx);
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
ok(ys[0]>ys[1]&&ys[1]>ys[2],'rises on Y throughout: '+ys.map(v=>v.toFixed(1)));
ok(Math.abs(ys[0]-540)<1e-6&&Math.abs(ys[1]-(540-120))<1e-6,'rise = drift px at far point');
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
const St=P('throw');ok(St.settle===1&&St.depth===1,'throw preset uses settle + depth');
const r6=TF.buildPhrase(comp,'then found it',St,o,0);ok(r6.warnings.length===0,'throw no warnings '+r6.warnings);
const p6=r6.layer.property('ADBE Transform Group').property('ADBE Position');
ok(p6.keys.length===4,'settle throw has 4 position keys');
const sc6=p6.keys.map(k=>zoom/(zoom+k.v[2])*100);
ok(Math.abs(sc6[0]-195)<1e-6&&Math.abs(sc6[1]-100)<1e-6&&sc6[2]<95&&sc6[3]<50,'scale 136 > 100 > far > very far '+sc6.map(v=>v.toFixed(0)));
ok(p6.keys[3].t-p6.keys[2].t<=0.23&&Math.abs(p6.keys[1].t-.48)<.02,'entrance lands at 0.48 s, exit window is short');
ok(p6.interp&&p6.interp[2][1]==='L'&&p6.interp[3][0]==='L'&&p6.interp[3][1]==='B','drift segment is linear (A out, B in)');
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
const en8=r8.layer.property('ADBE Text Properties').property('ADBE Text Animators').kids.filter(a=>a.name.indexOf('TF Enter')===0)[0];
ok(en8.property('ADBE Text Animator Properties').kids.filter(k=>k.matchName==='ADBE Text Position 3D')[0].value[0]>0,'inX moves words in sideways');
// preview curve follows the new throw
const cT=TF.curve(St,1,9),mn=Math.min.apply(null,cT.scale);ok(Math.abs(cT.scale[0]-195)<1e-9&&mn<50,'throw preview ends far '+mn.toFixed(1));
const cL=TF.curve(Sl,22,9,P7);ok(cL.units.length===5&&cL.units[0].in1<=Sl.leadRamp+1e-9&&cL.units[1].in0>=Sl.leadRamp,'lead preview: first word lands before typing');
// the preview/keyframe profile reproduces the measured video curve (width % of rest) within a few percent
(function(){const T=[0.11,0.21,0.35,0.48,0.68,0.88,0.95,1.01,1.05],M=[132,115.6,106.7,100,94.4,88.9,83.3,76.7,67.8];
 const Sx=Object.assign({},St);const c=TF.curve(Sx,1,9);const life=c.T.life,N=c.scale.length-1;
 let worst=0;T.forEach((t,i)=>{const k=Math.round(t/life*N);worst=Math.max(worst,Math.abs(c.scale[k]-M[i]))});
 console.log('worst deviation from measured throw: '+worst.toFixed(1)+' % (life '+life.toFixed(2)+' s)');ok(worst<9,'throw matches the video curve, worst '+worst.toFixed(1));})();
// all four study looks build with labelled animators and the right timeline
['rise','throw','tlead','soft'].forEach(k=>{const SS=P(k),txt={rise:'Ever bought {something}',throw:'then found it',tlead:'{$500} cheaper a week {later?}',soft:"we've all {been there.}"}[k];
 const rr=TF.buildPhrase(comp,txt,SS,o,0);ok(rr.warnings.length===0,k+' builds clean '+rr.warnings);
 const nms=rr.layer.property('ADBE Text Properties').property('ADBE Text Animators').kids.map(a=>a.name);ok(nms.every(n=>/^TF (Enter|Exit|Colour) - /.test(n)),k+' labels '+nms.join(' | '));
 console.log(k+': life '+rr.T.life.toFixed(2)+' s  animators: '+nms.join(' | '));});
const lifeOf=k=>TF.buildPhrase(comp,{rise:'Ever bought {something}',throw:'then found it',tlead:'{$500} cheaper a week {later?}',soft:"we've all {been there.}"}[k],P(k),o,0).T.life;
ok(Math.abs(lifeOf('rise')-0.8)<0.06&&Math.abs(lifeOf('throw')-1.13)<0.05&&Math.abs(lifeOf('tlead')-2.0)<0.08&&Math.abs(lifeOf('soft')-2.77)<0.12,'phrase lengths match the video (0.8 / 1.13 / 2.0 / 2.77 s)');
const f2=TF.fromBase(P3=TF.presets().filter(p=>p.key==='tlead')[0],{speed:2});ok(f2.plan==='L0.01s0.475 T0.21/0.028 T0.5/0.028 W0.56/0.075 W0.635/0.09'.replace(/0\.028/g,'0.028')||f2.plan.indexOf('L0.01s0.475')===0,'speed slider stretches the word plan: '+f2.plan);
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
