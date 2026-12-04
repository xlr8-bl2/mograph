// Clicks every QuickTools button against a permissive mock of the AE API: catches typos and runtime errors,
// and checks the main results (layer types, centring, freeze, precomp, effects). It cannot prove pixel results in AE.
const vm=require('vm'),fs=require('fs'),path=require('path');
class Prop{constructor(n,parent){this.name=this.matchName=n;this.parentProperty=parent;this.kids=[];this._v=0;this.keys=[];this.propertyType=1;this.propertyValueType=0}
 get value(){return this._v} setValue(v){this._v=v} get numKeys(){return this.keys.length}
 property(k){let f=this.kids.find(x=>x.name===k||x.matchName===k);if(!f){f=new Prop(k,this);this.kids.push(f)}return f}
 addProperty(m){const p=new Prop(m,this);this.kids.push(p);return p}
 valueAtTime(t){if(!this.keys.length)return this._v;return this.keys[0].v} setValueAtTime(t,v){this.keys.push({t,v});this.keys.sort((a,b)=>a.t-b.t)}
 keyValue(i){return this.keys[i-1].v} setValueAtKey(i,v){this.keys[i-1].v=v} removeKey(i){this.keys.splice(i-1,1)} setTemporalEaseAtKey(){this.eased=(this.eased||0)+1}}
let LID=0;
class Layer{constructor(c,kind,name){this.comp=c;this.kind=kind;this.name=name||kind;this.id=++LID;this.root=new Prop('root');this.inPoint=0;this.outPoint=c.duration;this.startTime=0;this.selected=false;this.parent=null;
  const t=this.root.property('ADBE Transform Group');t.property('ADBE Anchor Point')._v=[0,0];t.property('ADBE Position')._v=[100,200];t.property('ADBE Scale')._v=[100,100];t.property('ADBE Rotate Z')._v=0;
  this.canSetTimeRemapEnabled=(kind==='footage'||kind==='precomp');this.timeRemapEnabled=false;this.selectedProperties=[];this.width=c.width;this.height=c.height}
 property(n){return this.root.property(n)} get index(){return this.comp.arr.indexOf(this)+1}
 sourceRectAtTime(){return {left:-50,top:-30,width:300,height:100}} moveBefore(o){const a=this.comp.arr;a.splice(a.indexOf(this),1);a.splice(a.indexOf(o),0,this)}
 duplicate(){const d=new Layer(this.comp,this.kind,this.name);this.comp.arr.splice(this.index-1,0,d);d.inPoint=this.inPoint;d.outPoint=this.outPoint;return d}}
class AVLayer extends Layer{} class ShapeLayer extends AVLayer{} class TextLayer extends AVLayer{}
class CompItem{constructor(n,w,h){this.name=n;this.width=w;this.height=h;this.duration=10;this.frameDuration=1/30;this.frameRate=30;this.pixelAspect=1;this.time=2;this.arr=[];const c=this;
  this.layers={addSolid(col,n){const L=new AVLayer(c,'solid',n);L.color=col;c.arr.unshift(L);return L},addNull(){const L=new AVLayer(c,'null');c.arr.unshift(L);return L},
   addShape(){const L=new ShapeLayer(c,'shape');c.arr.unshift(L);return L},addCamera(n){const L=new Layer(c,'camera',n);c.arr.unshift(L);return L},addLight(n){const L=new Layer(c,'light',n);c.arr.unshift(L);return L},
   precompose(idx,name){const nc=new CompItem(name,c.width,c.height);const moved=idx.map(i=>c.arr[i-1]);moved.forEach(l=>c.arr.splice(c.arr.indexOf(l),1));const L=new AVLayer(c,'precomp',name);L.source=nc;c.arr.splice(idx[0]-1,0,L);return nc}}}
 get numLayers(){return this.arr.length} layer(i){return this.arr[i-1]} get selectedLayers(){return this.arr.filter(l=>l.selected)}
 saveFrameToPng(t,f){this.saved=f}}
const comp=new CompItem('Main',1920,1080);
const txt=new TextLayer(comp,'text','Title');const ftg=new AVLayer(comp,'footage','Clip');comp.arr.push(txt,ftg);
let undo=0,msgs=[];
const ctx={app:{project:{activeItem:comp,renderQueue:{items:{add(){return {outputModule(){return {applyTemplate(){}}}}}}}},beginUndoGroup(){undo++},endUndoGroup(){}},
 CompItem,AVLayer,ShapeLayer,TextLayer,KeyframeEase:function(a,b){this.speed=a;this.influence=b},PropertyType:{PROPERTY:1},PropertyValueType:{TwoD_SPATIAL:1,ThreeD_SPATIAL:2},
 AutoOrientType:{NO_AUTO_ORIENT:0},LightType:{POINT:1},File:Object.assign(function(p){this.fsName=p;this.name=p},{saveDialog:()=>({name:'frame',fsName:'/tmp/frame'})}),
 confirm:()=>true,prompt:()=>'2',alert(){},Math,String,parseFloat};
ctx.$={global:ctx,colorPicker:()=>0x336699};ctx.thisObj={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','QuickTools.jsx'),'utf8'),ctx);
const A=ctx.QuickTools;let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
const runA=(k)=>{try{const r=A[k]();msgs.push(k+': '+r);return r}catch(e){msgs.push(k+' ERROR '+e.message);return 'ERROR '+e.message}};
// nothing selected: creators work, selection tools explain themselves
ok(!/ERROR/.test(runA('solid'))&&comp.arr[0].kind==='solid'&&comp.arr[0].color[2]===0x99/255,'solid in the picked colour');
ok(!/ERROR/.test(runA('nul'))&&comp.arr[0].kind==='null','null');
ok(!/ERROR/.test(runA('shape'))&&comp.arr[0].kind==='shape'&&comp.arr[0].property('ADBE Transform Group').property('ADBE Position').value[0]===960,'shape in the centre');
ok(!/ERROR/.test(runA('adjust'))&&comp.arr[0].adjustmentLayer===true,'adjustment layer');
ok(!/ERROR/.test(runA('camera'))&&comp.arr[0].kind==='camera','camera');
ok(!/ERROR/.test(runA('light'))&&comp.arr[0].kind==='light','light');
comp.arr.forEach(l=>l.selected=false);
ok(/select one or more layers/.test(runA('center')),'center explains when nothing is selected');
ok(/new adjustment layer/.test(runA('blur')),'blur with nothing selected adds an adjustment layer');
// with the text layer selected
const sel1=l=>{comp.arr.forEach(x=>x.selected=false);l.selected=true};
sel1(txt);const T=txt.property('ADBE Transform Group');
ok(/Centred 1/.test(runA('center'))&&T.property('ADBE Position').value[0]===960&&T.property('ADBE Position').value[1]===540,'center: text layer on the comp centre');
ok(T.property('ADBE Anchor Point').value[0]===100&&T.property('ADBE Anchor Point').value[1]===20,'center: anchor in the middle of the text box');
sel1(txt);T.property('ADBE Position').setValue([300,300]);T.property('ADBE Anchor Point').setValue([0,0]);runA('anchor');
ok(T.property('ADBE Position').value[0]===400&&T.property('ADBE Position').value[1]===320,'anchor: moved without the layer jumping');
// 9-point anchor grid (content box in the mock: left -50, top -30, 300 x 100)
const AP=T.property('ADBE Anchor Point'),PS=T.property('ADBE Position');
const screenOf=(pt)=>[PS.value[0]+(pt[0]-AP.value[0]),PS.value[1]+(pt[1]-AP.value[1])];
sel1(txt);PS.setValue([300,300]);AP.setValue([0,0]);const fixed=screenOf([10,10]);
ok(/top-left/.test(runA('a1'))&&AP.value[0]===-50&&AP.value[1]===-30,'anchor grid: top-left corner');
ok(screenOf([10,10]).join()===fixed.join(),'anchor grid: nothing moved on screen (top-left)');
runA('a9');ok(AP.value[0]===250&&AP.value[1]===70&&screenOf([10,10]).join()===fixed.join(),'anchor grid: bottom-right, still nothing moved');
runA('a2');ok(AP.value[0]===100&&AP.value[1]===-30,'anchor grid: top middle');
runA('a5');ok(AP.value[0]===100&&AP.value[1]===20,'anchor grid: middle');
sel1(txt);runA('flipH');ok(T.property('ADBE Scale').value[0]===-100,'flip H');runA('flipH');ok(T.property('ADBE Scale').value[0]===100,'flip H again restores');
sel1(txt);runA('flipV');ok(T.property('ADBE Scale').value[1]===-100,'flip V');runA('flipV');
sel1(txt);runA('fit');ok(Math.abs(T.property('ADBE Scale').value[0]-1080/100*100)<1e-6,'fit fills the frame '+T.property('ADBE Scale').value[0]);
for(const k of ['blur','lens','glow','shadow','fill','tint']){sel1(txt);ok(!/ERROR/.test(runA(k)),k+' runs')}
ok(txt.property('ADBE Effect Parade').kids.map(k=>k.name).join()==='ADBE Gaussian Blur 2,ADBE Camera Lens Blur,ADBE Glo2,ADBE Drop Shadow,ADBE Fill,ADBE Tint','effects added in order');
// footage: freeze, reverse
sel1(ftg);ok(/Froze 1/.test(runA('freeze'))&&ftg.timeRemapEnabled&&ftg.property('ADBE Time Remapping').numKeys===0&&ftg.property('ADBE Time Remapping').value===2,'freeze holds the frame at the playhead');
const f2=new AVLayer(comp,'footage','Clip2');comp.arr.push(f2);sel1(f2);ok(/Reversed 1/.test(runA('reverse'))&&f2.property('ADBE Time Remapping').numKeys===2,'reverse');
sel1(txt);ok(/Cannot|Can't freeze/.test(runA('freeze')),'freeze explains text layers');
// time tools
sel1(ftg);const before=comp.numLayers;ok(/Split 1/.test(runA('split'))&&comp.numLayers===before+1,'split at playhead');
sel1(ftg);runA('trim');ok(ftg.outPoint===2,'trim end at playhead');
txt.selected=true;ftg.selected=true;ok(/Placed 2/.test(runA('seq')),'sequence');
const P=T.property('ADBE Position');P.setValueAtTime(0,[0,0]);P.setValueAtTime(1,[5,5]);txt.selectedProperties=[P];sel1(txt);ok(/on 2 keyframe/.test(runA('ease'))&&P.eased===2,'ease on keyframes');
// precomp
txt.selected=true;ftg.selected=false;const n0=comp.numLayers;ok(/Pre-composed 1/.test(runA('precomp'))&&comp.arr.some(l=>l.kind==='precomp'),'precomp');
ok(/Saving the frame/.test(runA('frame'))&&comp.saved,'save frame');
// the panel builds
class Ctl{constructor(t,x){this.type=t;this.text=x||'';this.children=[];this.graphics={};this.preferredSize=[0,0]}add(t,a,b){const c=new Ctl(t,typeof b==='string'?b:'');this.children.push(c);return c}get layout(){return{layout(){},resize(){}}}}
class Panel extends Ctl{}class Window extends Ctl{center(){}show(){}}
const ctx2=Object.assign({},ctx,{Panel,Window,ScriptUI:{newFont:()=>({})},thisObj:new Panel('panel')});ctx2.$={global:ctx2,colorPicker:()=>0};vm.createContext(ctx2);
// in AE a docked panel script runs with this = the Panel
vm.runInContext('(function(){'+fs.readFileSync(path.join(__dirname,'..','QuickTools.jsx'),'utf8')+'\n}).call(thisObj)',ctx2);
const all=[];const walk=c=>{c.children.forEach(k=>{all.push(k);walk(k)})};walk(ctx2.thisObj);
const btn=all.filter(c=>c.type==='button');ok(btn.length===34&&btn.every(b=>b.onClick&&b.helpTip),'34 buttons, each with a tip');
const line=all.find(c=>c.type==='statictext'&&/Ctrl\+Z/.test(c.text));btn.find(b=>b.text==='Null').onClick();ok(/null/i.test(line.text),'button reports in the status line: '+line.text);
const u0=undo;btn.forEach(b=>{comp.arr.forEach(x=>x.selected=false);comp.arr[comp.arr.length-1].selected=true;b.onClick()});ok(undo-u0===34,'each click is one undo group');
ok(!/ERROR|undefined|is not/.test(line.text),'last click reports cleanly: '+line.text);
console.log(msgs.join('\n'));console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
