const vm=require('vm'),fs=require('fs'),path=require('path');
module.exports=function(extra,file){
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
 setValueAtTime(t,v){ if(this.matchName==='ADBE Text Percent Offset'&&Math.abs(v)>100)throw new Error('Value '+v+' out of range -100 to 100'); const ex=this.keys.find(k=>Math.abs(k.t-t)<1e-6); if(ex){ex.v=v;return} this.keys.push({t,v}); this.keys.sort((a,b)=>a.t-b.t)}
 nearestKeyIndex(t){let b=0,d=1e9;this.keys.forEach((k,i)=>{if(Math.abs(k.t-t)<d){d=Math.abs(k.t-t);b=i}});return b+1}
 keyTime(i){return this.keys[i-1].t} keyValue(i){return this.keys[i-1].v} setValueAtKey(i,v){this.keys[i-1].v=v}
 setTemporalEaseAtKey(i,a,b){(this.eases=this.eases||[])[i]=[a,b]} setInterpolationTypeAtKey(i,a,b){(this.interp=this.interp||[])[i]=[a,b]} removeKey(i){this.keys.splice((i||1)-1,1)}
 valueAtTime(t){ if(!this.keys.length)return this._v; const k=this.keys; if(t<=k[0].t)return k[0].v; for(let i=1;i<k.length;i++){ if(t<=k[i].t){const f=(t-k[i-1].t)/(k[i].t-k[i-1].t);const a=k[i-1].v,b=k[i].v;return Array.isArray(a)?a.map((x,j)=>x+(b[j]-x)*f):a+(b-a)*f} } return k[k.length-1].v }
}
class Layer{constructor(comp,kind){this.comp=comp;this.kind=kind;this.name=kind;this.threeDLayer=false;this.root=new Prop('root');this.inPoint=0;this.outPoint=10;this.startTime=0;}
 property(n){return this.root.property(n)} remove(){const a=this.comp.arr;a.splice(a.indexOf(this),1)}
 sourceRectAtTime(){let n=20;try{const d=this.root.kids.find(k=>k.name==='ADBE Text Properties').kids.find(k=>k.name==='ADBE Text Document')._v;if(d&&d.text!==undefined)n=String(d.text).length}catch(e){} const w=n*20;return {left:-w/2,top:-60,width:w,height:80}} moveToEnd(){}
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
if(typeof extra==='function')extra(ctx);else if(extra)Object.assign(ctx,extra);
if(extra&&extra.before)extra.before(ctx);vm.runInContext(fs.readFileSync(file||path.join(__dirname,'..','TextFlow.jsx'),'utf8'),ctx);

return {ctx,CompItem,asked,VALID,Prop};
};
