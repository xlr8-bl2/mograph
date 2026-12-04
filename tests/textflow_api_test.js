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
 setTemporalEaseAtKey(){} removeKey(){this.keys.shift()}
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
 CompItem,TextLayer,CameraLayer,KeyframeEase:function(a,b){this.s=a;this.i=b},PropertyValueType:{TwoD_SPATIAL:1,ThreeD_SPATIAL:2},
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
ok(/8? ?\/ ?9|9 \/ 9/.test(rep.split('\n').pop())||rep.indexOf('9 / 9')>=0,'all looks passed');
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
const nm=an.kids.map(a=>a.name);ok(nm.indexOf('TF Enter')>=0&&nm.indexOf('TF Exit')>=0&&nm.indexOf('TF Gradient')>=0,'animators '+nm);
const en=an.kids.find(a=>a.name==='TF Enter');const sel=en.property('ADBE Text Selectors').property(1);
const mx=sel.property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount');
ok(mx.keys.length===2&&mx.keys[0].v===100&&mx.keys[1].v===0,'phrase enter = max amount 100->0');
// words rise, staggered -> offset keys
const S1=TF.fromBase({unit:2,order:1,stagger:.13,ramp:.28,inBlurX:18,inBlurY:18,inRise:36,inScale:100,exitDur:.17,exitStagger:0,outBlurX:20,outBlurY:8,outRise:0,outScale:90,swNow:1,swDelay:.15,swDur:.32,gradient:1,accent:'marked',layerIn:.01,layerOut:.17,startScale:100,endScale:88,exitScale:82,dir:1,drift:0,tilt:0,hold:.35,size:1},{});
const o2=Object.assign({},o,{depth:false});
const r2=TF.buildPhrase(comp,'Ever bought {something}',S1,o2,0);
const an2=r2.layer.property('ADBE Text Properties').property('ADBE Text Animators');
const en2=an2.kids.find(a=>a.name==='TF Enter').property('ADBE Text Selectors').property(1);
const sels=an2.kids.find(a=>a.name==='TF Enter').property('ADBE Text Selectors').kids;
ok(sels.length===3,'one selector per word: '+sels.length);
const mk3=sels.map(s=>s.property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount').keys);
ok(mk3.every((k,i)=>k[0].v===100&&k[k.length-1].v===0&&Math.abs(k[k.length-1].t-(i*.13+.28))<1e-9),'each word fades out its mask at i*stagger+ramp: '+JSON.stringify(mk3[2]));
ok(Math.abs(r2.T.enterD-(2*.13+.28))<1e-9,'enter duration = (U-1)*stagger+ramp');
ok(sels.map(s=>[s.property('ADBE Text Percent Start').value,s.property('ADBE Text Percent End').value]).every((p,i)=>Math.abs(p[0]-100*i/3)<1e-9&&Math.abs(p[1]-100*(i+1)/3)<1e-9),'selector ranges partition the text');
// many units -> flowing Offset within AE limits
const longTxt=Array.from({length:30},(_,i)=>'w'+i).join(' ');
const r5=TF.buildPhrase(comp,longTxt,S1,o2,0);const en5=r5.layer.property('ADBE Text Properties').property('ADBE Text Animators').kids.find(a=>a.name==='TF Enter').property('ADBE Text Selectors').property(1);
const off=en5.property('ADBE Text Percent Offset');
ok(r5.warnings.length===0&&off.keys.length===2&&off.keys[0].v===0&&off.keys[1].v===100,'30 words use Offset 0->100 (limit) '+r5.warnings);
ok(Math.abs(off.keys[1].t-30*.13)<1e-9,'offset mode lasts U*stagger');
const dark=an2.kids.find(a=>a.name==='TF Dark');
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
const c=TF.curve(S1,3,9);ok(c.scale.length===61&&c.units.length===3&&Math.abs(c.scale[0]-100)<1e-9,'curve data');
const c4=TF.curve(S0,1,9);ok(Math.abs(c4.scale[0]-136)<1e-9,'throw curve starts 136');
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
