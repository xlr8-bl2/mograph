// Headless tests for GridForge 2.0: layout math, animation plan, and the AE API (mock).
const vm=require('vm'),fs=require('fs'),path=require('path');
class Prop{constructor(n,m,par){this.name=n;this.matchName=m||n;this.kids=[];this.keys=[];this.parentProp=par||null;this._v=0;this.expression="";}
 get numProperties(){return this.kids.length} get numKeys(){return this.keys.length}
 property(k){ if(typeof k==='number')return this.kids[k-1]||null; let f=this.kids.find(x=>x.name===k);if(!f){f=new Prop(k,k,this);this.kids.push(f)}return f}
 setValue(v){this._v=v} get value(){return this._v}
 setValuesAtTimes(t,v){t.forEach((x,i)=>this.keys.push({t:x,v:v[i]}))} setValueAtTime(t,v){this.keys.push({t,v})}
 removeKey(){this.keys.shift()} setTemporalEaseAtKey(){}
 valueAtTime(){ const m=/lookAt\(\[([^\]]*)\],\[([^\]]*)\]\)/.exec(this.expression); if(!m)return this._v;
   const a=m[1].split(',').map(Number),b=m[2].split(',').map(Number),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
   return [Math.atan2(-d[1],Math.hypot(d[0],d[2]))*180/Math.PI,Math.atan2(d[0],d[2])*180/Math.PI,0]}}
class Layer{constructor(comp,kind){this.comp=comp;this.kind=kind;this.name=kind;this.threeDLayer=false;this.parent=null;this.nullLayer=kind==='null';this.root=new Prop('r');this.label=0}
 property(n){return this.root.property(n)} get transform(){return this.root.property('ADBE Transform Group')}
 sourceRectAtTime(){return{left:0,top:0,width:120,height:120}} remove(){const a=this.comp.arr;a.splice(a.indexOf(this),1)}}
class CameraLayer extends Layer{} class LightLayer extends Layer{}
class CompItem{constructor(n,w,h){this.name=n;this.width=w;this.height=h;this.arr=[];this.time=0;this.duration=5;const c=this;
 this.layers={addNull:()=>{const L=new Layer(c,'null');c.arr.unshift(L);return L},addCamera:()=>{const L=new CameraLayer(c,'cam');c.arr.unshift(L);return L},
 addSolid:(col,n)=>{const L=new Layer(c,'solid');L.name=n;c.arr.push(L);return L}}}
 get numLayers(){return this.arr.length} layer(i){return this.arr[i-1]} remove(){}}
const ctx={app:{project:{items:{addComp:(n,w,h)=>new CompItem(n,w,h)}},settings:{haveSetting:()=>false},beginUndoGroup(){},endUndoGroup(){}},
 CompItem,CameraLayer,LightLayer,KeyframeEase:function(a,b){},PropertyValueType:{},Date,Math,Array,String,parseFloat,parseInt,isNaN};
ctx.$={global:ctx};ctx.thisObj={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','GridForge.jsx'),'utf8'),ctx);
const GF=ctx.GridForge;let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
const D={layout:1,cols:0,gap:12,radius:0,rowShift:0,rot:0,fit:1,count:24,size:100,zStep:0,twist:0,orient:1,scaleGrad:0,scaleVar:0,posRand:0,shuffle:0,seed:1,anim:2,order:2,spread:1.2,dur:.6,hold:1,pulse:40,exit:0,morph:0,moveDur:1.2};
const G=o=>Object.assign({},D,o);
const env={W:1920,H:1080,kH:1,cw:120,ch:120};
const LN=['Grid','Circle','Spiral','Sphere','Tunnel','Wave','Scatter','Stairs'];
for(let l=1;l<=8;l++){
  for(const N of [1,2,7,30,100]){
    const it=GF.items(l,G({layout:l,orient:(l==4||l==5)?2:1}),N,env);
    ok(it.length===N,LN[l-1]+' count '+N);
    ok(it.every(p=>[p.x,p.y,p.z,p.rz,p.sc].every(Number.isFinite)),LN[l-1]+' finite '+N);
    let ex=0,ey=0;it.forEach(p=>{ex=Math.max(ex,Math.abs(p.x)+60*p.sc/100);ey=Math.max(ey,Math.abs(p.y)+60*p.sc/100)});
    ok(ex<=1920*.44+1&&ey<=1080*.44+1,LN[l-1]+' fits frame '+N+' '+ex.toFixed(0)+','+ey.toFixed(0));
    if(N>1&&l!==7){let minD=1e9;for(let i=0;i<N;i++)for(let j=i+1;j<N;j++){const d=Math.hypot(it[i].x-it[j].x,it[i].y-it[j].y,it[i].z-it[j].z);minD=Math.min(minD,d)}ok(minD>1e-6,LN[l-1]+' no coincident tiles '+N)}
  }
}
// grid shape: auto columns match comp aspect, no overlap with gap 0
let it=GF.items(1,G({fit:0,gap:0}),24,env);ok(new Set(it.map(p=>Math.round(p.x))).size>=4,'grid has several columns');
it=GF.items(1,G({fit:0,gap:0,cols:6}),24,env);ok(new Set(it.map(p=>Math.round(p.x))).size===6&&new Set(it.map(p=>Math.round(p.y))).size===4,'6x4 grid');
ok(Math.abs(it[1].x-it[0].x-120)<1e-6,'pitch = cell size when gap 0');
it=GF.items(1,G({fit:0,gap:10,cols:5}),23,env);const last=it.slice(20);ok(Math.abs((last[0].x+last[2].x)/2)<1e-6,'short last row centred');
// brick shift
it=GF.items(1,G({fit:0,gap:0,cols:4,rowShift:100}),8,env);ok(Math.abs(it[4].x-it[0].x)>1,'rows shifted');
// circle radius & orientation
it=GF.items(2,G({fit:0,radius:300,orient:2}),12,env);ok(Math.abs(Math.hypot(it[3].x,it[3].y)-300)<1e-6,'circle radius');ok(Math.abs(it[0].y+300)<1e-6,'circle starts at top');
ok(Math.abs(it[0].rz-0)<1e-6&&Math.abs(it[3].rz-90)<1e-6,'outward rz: top=0, right=90 '+it[0].rz+','+it[3].rz);
it=GF.items(2,G({fit:0,radius:300,orient:3}),12,env);ok(Math.abs(it[0].rz-180)<1e-6,'inward flips');
// sphere points on sphere + look target
it=GF.items(4,G({fit:0,radius:400,orient:2}),50,env);ok(it.every(p=>Math.abs(Math.hypot(p.x,p.y,p.z)-400)<1e-6),'sphere radius');ok(it.every(p=>p.look&&p.look.every(v=>v===0)),'sphere outward look centre');
it=GF.items(4,G({fit:0,radius:400,orient:3}),50,env);ok(Math.abs(it[0].look[1]-2*it[0].y)<1e-6,'inward look mirrored');
// shuffle is a permutation
const a1=GF.items(1,G({fit:0,cols:5}),20,env),a2=GF.items(1,G({fit:0,cols:5,shuffle:1}),20,env);
ok(JSON.stringify(a1.map(p=>[p.x,p.y]).sort())===JSON.stringify(a2.map(p=>[p.x,p.y]).sort())&&JSON.stringify(a1)!==JSON.stringify(a2),'shuffle permutes');
// scale gradient / random
it=GF.items(1,G({fit:0,scaleGrad:80,cols:5}),25,env);const mid=it[12],cor=it[0];ok(cor.sc>mid.sc,'gradient grows to edges');
it=GF.items(1,G({fit:0,scaleVar:50}),25,env);ok(new Set(it.map(p=>p.sc.toFixed(3))).size>10,'random size');
// ranks
for(let o=1;o<=8;o++){const A=GF.items(1,G({fit:0}),20,env),r=GF.ranks(o,A,3);ok(r.slice().sort((x,y)=>x-y).every((v,i)=>v===i),'rank perm order '+o)}
let A0=GF.items(1,G({fit:0,cols:5}),20,env),r=GF.ranks(2,A0,1);ok(Math.min(r[7],r[8],r[11],r[12])<4,'centre-out starts in middle');
r=GF.ranks(5,A0,1);ok(r[0]<r[4]+1&&A0.filter((p,i)=>r[i]<5).every(p=>p.x<=A0.slice().sort((a,b)=>a.x-b.x)[4].x+1e-6),'left-to-right');
// plan: every animation, with exit, morph
for(let an=1;an<=8;an++){
  const g=G({anim:an,exit:an>=2&&an<=7?1:0});const A=GF.items(1,g,24,env),P=GF.plan(g,A,null,2,1);
  ok(P.items.every(i=>['pos','sc','rot','op'].every(k=>i[k].every((kf,j)=>j===0||kf[0]>i[k][j-1][0]))),'anim '+an+' key times strictly increase');
  const s0=GF.stateAt(P,0),sE=GF.stateAt(P,P.end+5);
  if(an>=2&&an<=7){ok(s0.every(s=>s.op<1||s.sc<1||Math.abs(s.x-0)>-1),'anim '+an+' starts hidden/offset');
    ok(GF.stateAt(P,P.entEnd).every((s,i)=>Math.abs(s.x-A[i].x)<1e-6&&Math.abs(s.sc-A[i].sc)<1e-6&&s.op>99.9),'anim '+an+' settled after entrance');
    ok(sE.every(s=>s.op<1||s.sc<1),'anim '+an+' hidden after exit')}
  if(an===8){ok(P.items.every(i=>i.sc.length===3&&i.sc[1][1]>i.sc[0][1]),'pulse peaks');ok(GF.stateAt(P,P.end+1).every((s,i)=>Math.abs(s.sc-A[i].sc)<1e-6),'pulse returns')}
  if(an===1)ok(P.items.every(i=>!i.pos.length&&!i.sc.length&&!i.op.length),'no animation = no keys');
}
{const g=G({layout:1,morph:2,anim:2,exit:0,count:20}),A=GF.items(1,g,20,env),B=GF.items(2,g,20,env),P=GF.plan(g,A,B,0,1),e=GF.stateAt(P,P.end+3);
 ok(e.every((s,i)=>Math.abs(s.x-B[i].x)<1e-6&&Math.abs(s.y-B[i].y)<1e-6&&Math.abs(s.sc-B[i].sc)<1e-6),'morph ends on target layout');
 const mid=GF.stateAt(P,(P.mStart+P.end)/2);ok(mid.some((s,i)=>Math.abs(s.x-A[i].x)>1&&Math.abs(s.x-B[i].x)>1),'morph mid-way differs from both');
 ok(P.mStart>=P.entEnd,'morph starts after entrance');}
// stagger spread: centre-out first tile starts before last
{const g=G({anim:3,spread:2,dur:.5}),A=GF.items(1,g,20,env),P=GF.plan(g,A,null,0,1);const first=Math.min(...P.items.map(i=>i.op[0][0])),last=Math.max(...P.items.map(i=>i.op[0][0]));ok(Math.abs(last-first-2)<.01&&Math.abs(P.entEnd-2.5)<1e-9,'stagger spans spread, ends spread+dur')}
// --- AE API mock build
const comp=new CompItem('c',1920,1080);
let sol=[];for(let i=0;i<30;i++){const L=new Layer(comp,'solid');L.name='S'+i;comp.arr.push(L);sol.push(L)}
let res=GF.build(comp,sol,G({layout:1,anim:2,count:30}),{start:0});
ok(res.layers.length===30&&res.layers.every(l=>l.parent===res.nul),'layers parented to null');
ok(res.nul.name==='Grid 1'&&!res.nul.threeDLayer,'null created, 2D grid stays 2D');
const pos=l=>l.transform.property('ADBE Position');
ok(res.layers.every(l=>l.transform.property('ADBE Scale').numKeys===4&&l.transform.property('ADBE Opacity').numKeys===4),'pop keyframes present');
ok(res.layers.every(l=>['ADBE Position','ADBE Scale','ADBE Rotate Z','ADBE Opacity'].every(n=>l.transform.property(n).expression==='')),'no expressions left');
ok(res.layers.every(l=>Array.isArray(pos(l).value)&&pos(l).value.length===2),'2D position values');
ok(res.warnings.length===0,'no warnings');
// rebuild on same layers reuses null and replaces keys
const nl=comp.numLayers;const res2=GF.build(comp,sol,G({layout:2,anim:3,count:30}),{start:0});
ok(res2.nul===res.nul&&comp.numLayers===nl,'rebuild reuses Grid null, adds no layers');
ok(res2.layers.every(l=>l.transform.property('ADBE Scale').numKeys===0&&l.transform.property('ADBE Opacity').numKeys===4),'old keys replaced');
// 3D sphere with orientation via lookAt
comp.arr=[];sol=[];for(let i=0;i<40;i++){const L=new Layer(comp,'solid');comp.arr.push(L);sol.push(L)}
res=GF.build(comp,sol,G({layout:4,orient:2,anim:2}),{start:0});
ok(res.threeD&&res.nul.threeDLayer&&comp.arr.some(l=>l instanceof CameraLayer),'3D sphere adds camera');
ok(res.layers.every(l=>l.threeDLayer&&l.transform.property('ADBE Orientation').value.length===3&&l.transform.property('ADBE Orientation').expression===''),'orientation set, temp expression removed');
ok(res.layers.every(l=>pos(l).value.length===3),'3D position values');
// morph keys orientation
comp.arr=[];sol=[];for(let i=0;i<20;i++){const L=new Layer(comp,'solid');comp.arr.push(L);sol.push(L)}
res=GF.build(comp,sol,G({layout:1,morph:4,orient:2,anim:2,count:20}),{start:0});
ok(res.layers.every(l=>l.transform.property('ADBE Orientation').numKeys===2),'orientation morphs');
ok(res.layers.every(l=>pos(l).numKeys>=6),'position morph keys');
// placeholders when nothing selected
comp.arr=[];res=GF.build(comp,[],G({count:17}),{start:0});ok(res.layers.length===17&&comp.arr.filter(l=>l.kind==='solid').length===17,'placeholder tiles');
// duration extends to fit animation
ok(comp.duration>=res.plan.end,'comp extended');
// self test + stress through the mock
const rep=GF.selfTest();console.log(rep.split('\n').slice(-4).join('\n'));ok(/Stress: 500/.test(rep)&&/\b(\d+) \/ \1 layout/.test(rep),'selfTest passes in mock');
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
