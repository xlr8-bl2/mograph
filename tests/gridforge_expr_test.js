const vm=require('vm'),fs=require('fs');
// load GF (no UI) by running the jsx in a minimal context
const ctx={$:{},thisObj:{},CompItem:function(){},CameraLayer:function(){},LightLayer:function(){}};ctx.$.global=ctx;
vm.createContext(ctx);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','GridForge.jsx'),'utf8'),ctx);
const GF=ctx.GridForge;

// ---- AE expression helpers
const isA=Array.isArray;
const add=(a,b)=>isA(a)?a.map((x,i)=>x+(isA(b)?b[i]:b)):a+b;
const sub=(a,b)=>isA(a)?a.map((x,i)=>x-(isA(b)?b[i]:b)):a-b;
const mul=(a,b)=>isA(a)?a.map(x=>x*b):a*b;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const length=(a,b)=>{const v=b?sub(a,b):a;return Math.sqrt(dot(v,v))};
const lerp=(t,a,b)=>isA(a)?a.map((x,i)=>x+(b[i]-x)*t):a+(b-a)*t;
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
let rs=1;const rnd=()=>{rs=(rs*1664525+1013904223)%4294967296;return rs/4294967296};
const AE={add,sub,mul,dot,cross,length,lerp,clamp,degreesToRadians:d=>d*Math.PI/180,radiansToDegrees:r=>r*180/Math.PI,
 seedRandom:s=>{rs=Math.floor(Math.abs(s))%4294967296||1},random:(a,b)=>a+(b-a)*rnd()};

const DEF={};for(const c of [["Mode",1],["Count (auto)",1],["Columns",5],["Spacing X",200],["Spacing Y",200],["Grid Rotation",0],["Radius",500],["Spread",0],["Path Shape",2],["Path Scale X",500],["Path Scale Y",300],["Polygon Points",3],["Trim Start",0],["Trim End",100],["Path Progress",0],["Path Spread",0],["Focus Target",1],["Transition",1],["Twist",[0,0,0]],["Stagger",0],["Stagger Axis",1],["Global Opacity",100],["Scale Mode",1],["Scale Front",100],["Scale Back",100],["Linear Direction",90],["Linear Pitch",0],["Ripple Focus",1],["Scale Falloff",100],["Z Depth",0],["Z Anchor",1],["Orientation",1],["Shuffle",0],["Random Offset",0],["Random Seed",1]])DEF[c[0]]=c[1];

function run(kind,i,params,groups,opts,extra){
  const P=Object.assign({},DEF,params);
  const lookCalls=[];
  const mkProp=v=>{ if(v&&!isA(v)&&v.keys){return {value:v.value,numKeys:v.keys.length,
      nearestKey:t=>{let b=0;v.keys.forEach((k,ix)=>{if(Math.abs(k.time-t)<Math.abs(v.keys[b].time-t))b=ix});return Object.assign({index:b+1},v.keys[b])},
      key:n=>v.keys[n-1]}} return {value:v,numKeys:0}};
  const nul={effect:n=>()=>{ if(P[n]&&P[n].layer) return P[n].layer; if(!(n in P))throw new Error('no ctl '+n); return mkProp(P[n]);},
    mask:()=>({maskPath:{isClosed:()=>true,pointOnPath:t=>[50+100*Math.cos(2*Math.PI*t),50+100*Math.sin(2*Math.PI*t)]}}),
    fromWorld:p=>p,transform:{anchorPoint:{value:[0,0,0]},zRotation:{value:0}}};
  P["Count (auto)"]=P["Count (auto)"];
  const env=Object.assign({},AE,{effect:n=>()=>{ if(n==="GF Link")return nul; if(n==="GF Index")return {value:i+1}; throw new Error(n)},
    thisComp:Object.assign({numCameras:0},extra&&extra.comp||{}),time:(extra&&extra.time)||0,value:(opts&&opts.value)||[100,100,100],
    lookAt:(a,b)=>{lookCalls.push([a,b]);return [1,2,3]}});
  const names=Object.keys(env),vals=names.map(k=>env[k]);
  const code=GF.expr(kind,groups,opts);
  const f=new Function(...names,'return eval('+JSON.stringify(code)+')');
  const r=f(...vals); r&&typeof r==='object'&&(r.look=lookCalls); return {r,lookCalls,code};
}
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e;
let pass=0,fail=0;const T=(n,c,i)=>{c?pass++:(fail++,console.log('FAIL',n,i||''))};

// 1 rect
{const p=[0,1,2,3,4,5].map(i=>run('pos',i,{"Count (auto)":6,Columns:3,"Spacing X":100,"Spacing Y":50,"Mode":1}).r);
 T('rect x',near(p[0][0],-100)&&near(p[1][0],0)&&near(p[2][0],100)&&near(p[3][0],-100),JSON.stringify(p));
 T('rect y',near(p[0][1],-25)&&near(p[3][1],25));}
// 2 shuffle bijection
{const N=37,seen={};for(let i=0;i<N;i++){const p=run('pos',i,{"Count (auto)":N,Columns:N,"Spacing X":1,"Spacing Y":1,Shuffle:1,"Random Seed":7}).r;seen[Math.round(p[0]+(N-1)/2)]=1}
 T('shuffle bijective',Object.keys(seen).length===N);
 const N2=50,s2={};for(let i=0;i<N2;i++){const p=run('pos',i,{"Count (auto)":N2,Columns:N2,"Spacing X":1,Shuffle:1,"Random Seed":123.4}).r;s2[Math.round(p[0]+(N2-1)/2)]=1}
 T('shuffle bijective 50',Object.keys(s2).length===N2);
 const N3=1;T('N=1',run('pos',0,{"Count (auto)":1,Shuffle:1}).r.every(x=>isFinite(x)));}
// 3 radial
{for(let i=0;i<8;i++){const p=run('pos',i,{"Count (auto)":8,Mode:2,Radius:100}).r;T('radial r',near(Math.hypot(p[0],p[1]),100,1e-6),p)}
 const p0=run('pos',0,{"Count (auto)":8,Mode:2,Radius:100}).r;T('radial start top',near(p0[0],0,1e-6)&&near(p0[1],-100,1e-6));
 const ps=run('pos',3,{"Count (auto)":8,Mode:2,Radius:100,Spread:4}).r, pq=run('pos',7,{"Count (auto)":8,Mode:2,Radius:100,Spread:4}).r;T('radial spread wrap',near(ps[0],pq[0])&&near(ps[1],pq[1]))}
// 4 path shapes
{const N=12;
 for(let i=0;i<N;i++){const p=run('pos',i,{"Count (auto)":N,Mode:3,"Path Shape":3,"Path Scale X":100,"Path Scale Y":50}).r; // rectangle
   T('rect path perimeter',near(Math.abs(p[0]),100,1e-6)||near(Math.abs(p[1]),50,1e-6),p)}
 for(let i=0;i<N;i++){const p=run('pos',i,{"Count (auto)":N,Mode:3,"Path Shape":2,"Path Scale X":100,"Path Scale Y":50}).r;T('ellipse',near((p[0]/100)**2+(p[1]/50)**2,1,1e-9),p)}
 for(const sh of [4,5]){for(let i=0;i<N;i++){const p=run('pos',i,{"Count (auto)":N,Mode:3,"Path Shape":sh,"Polygon Points":5}).r;T('poly/star finite',p.every(isFinite),p)}}
 // custom mask: circle radius 100 around anchor (50,50) minus anchor0 => pts(50+..,..) ; anchor is [0,0,0] in mock
 const pc=run('pos',0,{"Count (auto)":4,Mode:3,"Path Shape":1}).r;T('custom mask pt',near(pc[0],150)&&near(pc[1],50),pc);
 // progress shifts
 const a=run('pos',0,{"Count (auto)":8,Mode:3,"Path Shape":2,"Path Progress":0}).r,b=run('pos',1,{"Count (auto)":8,Mode:3,"Path Shape":2,"Path Progress":0}).r,c=run('pos',0,{"Count (auto)":8,Mode:3,"Path Shape":2,"Path Progress":12.5}).r;
 T('path progress = one step',near(b[0],c[0],1e-6)&&near(b[1],c[1],1e-6));}
// 5 sphere
{for(let i=0;i<30;i++){const p=run('pos',i,{"Count (auto)":30,Mode:4,Radius:300}).r;T('sphere radius',near(length(p),300,1e-6),p)}
 const p=run('pos',4,{"Count (auto)":30,Mode:4,Radius:300,"Focus Target":5}).r;T('focus brings asset to front (-z)',near(p[0],0,1e-6)&&near(p[1],0,1e-6)&&near(p[2],-300,1e-6),p);
 for(const f of [1,7,30]){const q=run('pos',f-1,{"Count (auto)":30,Mode:4,Radius:300,"Focus Target":f}).r;T('focus '+f,near(q[2],-300,1e-6)&&near(q[0],0,1e-5)&&near(q[1],0,1e-5),q)}
 // keyframed 1->4 at mid value 2.5: stays on sphere, direct path (differs from integer 2/3 route is hard to test; check radius + finite)
 for(let i=0;i<10;i++){const q=run('pos',i,{"Count (auto)":10,Mode:4,Radius:300,"Focus Target":{value:2.5,keys:[{time:0,value:1},{time:2,value:4}]}},null,null,{time:1}).r;T('keyed focus on sphere',near(length(q),300,1e-6)&&q.every(isFinite),q)}
 // direct path: at u=0 equals focus 1, at u=1 equals focus 4
 const k0=run('pos',0,{"Count (auto)":10,Mode:4,Radius:300,"Focus Target":{value:1,keys:[{time:0,value:1},{time:2,value:4}]}},null,null,{time:0}).r;T('key start front',near(k0[2],-300,1e-6),k0);
 const k1=run('pos',3,{"Count (auto)":10,Mode:4,Radius:300,"Focus Target":{value:4,keys:[{time:0,value:1},{time:2,value:4}]}},null,null,{time:2}).r;T('key end front',near(k1[2],-300,1e-6),k1);}
// 6 morph
{const base={"Count (auto)":6,Columns:3,"Spacing X":100,"Spacing Y":100,Radius:100,Mode:5};
 for(let i=0;i<6;i++){const a=run('pos',i,Object.assign({},base,{Mode:1})).r,b=run('pos',i,Object.assign({},base,{Mode:2})).r;
  const m=run('pos',i,Object.assign({},base,{Transition:{value:1.5,keys:[{time:0,value:1},{time:2,value:2}]}}),null,null,{time:1}).r;
  T('morph midpoint',near(m[0],(a[0]+b[0])/2,1e-6)&&near(m[1],(a[1]+b[1])/2,1e-6),[a,b,m]);
  const m0=run('pos',i,Object.assign({},base,{Transition:{value:1,keys:[{time:0,value:1},{time:2,value:4}]}}),null,null,{time:0}).r;T('morph start',near(m0[0],a[0])&&near(m0[1],a[1]));}
 const e1=run('pos',2,Object.assign({},base,{Transition:{value:4,keys:[{time:0,value:1},{time:2,value:4}]}}),null,null,{time:2}).r,s1=run('pos',2,Object.assign({},base,{Mode:4})).r;T('morph end = sphere',near(e1[0],s1[0],1e-6)&&near(e1[2],s1[2],1e-6),[e1,s1]);
 // static transition 3 w/o keys
 const st=run('pos',1,Object.assign({},base,{Transition:3})).r,pa=run('pos',1,Object.assign({},base,{Mode:3})).r;T('morph static=path',near(st[0],pa[0],1e-6));}
// 7 scale
{const b={"Count (auto)":5,Columns:5,"Spacing X":100,"Scale Mode":2,"Scale Front":200,"Scale Back":100,"Linear Direction":90};
 const s=[0,1,2,3,4].map(i=>run('scl',i,b,null,{value:[100,100,100]}).r);
 T('linear scale ends',near(s[4][0],200)&&near(s[0][0],100)&&near(s[2][0],150),s);
 const rp=[0,1,2,3,4].map(i=>run('scl',i,Object.assign({},b,{"Scale Mode":3,"Ripple Focus":3,"Scale Falloff":40}),null,{value:[100,100,100]}).r);
 T('ripple peak at focus',rp[2][0]===200&&rp[0][0]<rp[1][0]&&rp[1][0]<rp[2][0],rp);
 const off=run('scl',2,Object.assign({},b,{"Scale Mode":1}),null,{value:[50,60,70]}).r;T('scale off keeps value',off[0]===50&&off[2]===70);
 // sharp falloff
 const sh=[0,1,2,3,4].map(i=>run('scl',i,Object.assign({},b,{"Scale Falloff":1}),null,{value:[100,100,100]}).r[0]);T('hard falloff step',sh[0]===100&&sh[1]===100&&sh[3]===200&&sh[4]===200,sh);}
// 8 twist / stagger / orientation
{const b={"Count (auto)":5,Columns:5,Twist:[10,20,30],Stagger:90,"Stagger Axis":1};
 const o=[0,4].map(i=>run('ori',i,b).r);T('twist+stagger',near(o[0][0],10)&&near(o[1][0],100)&&near(o[1][1],110)&&near(o[1][2],120),o);
 const ox=run('ori',4,Object.assign({},b,{"Stagger Axis":2})).r;T('stagger X only',near(ox[0],100)&&near(ox[1],20)&&near(ox[2],30),ox);
 const oc=run('ori',1,{"Count (auto)":5,Columns:5,Orientation:3,"Spacing X":100});T('center lookAt(ctr,pos)',oc.lookCalls.length===1&&JSON.stringify(oc.lookCalls[0][0])==='[0,0,0]'&&near(oc.lookCalls[0][1][0],-100),oc.lookCalls);
 const oo=run('ori',1,{"Count (auto)":5,Columns:5,Orientation:5,"Spacing X":100});T('outward lookAt(pos,ctr)',JSON.stringify(oo.lookCalls[0][1])==='[0,0,0]');
 const mid=run('ori',2,{"Count (auto)":5,Columns:5,Orientation:3,"Spacing X":100});T('center asset: no lookAt NaN',mid.lookCalls.length===0&&mid.r.every(isFinite));
 const osc=run('ori',1,{"Count (auto)":5,Columns:5,Orientation:2,"Spacing X":100},null,null,{comp:{numCameras:1,activeCamera:{toWorld:p=>[0,0,-2000]}}});T('screen uses camera',osc.lookCalls.length===1&&osc.lookCalls[0][0][2]===-2000,osc.lookCalls);
 const op=run('ori',2,{"Count (auto)":8,Mode:3,"Path Shape":2,Orientation:4,"Path Scale X":100,"Path Scale Y":100});T('path orientation finite',op.r.every(isFinite)&&op.r[2]!==0,op.r);}
// 9 depth / random / opacity
{const z=[0,1,2].map(i=>run('pos',i,{"Count (auto)":3,Columns:3,"Z Depth":100,"Z Anchor":1}).r[2]);T('z depth anchor 1',z[0]===0&&z[1]===100&&z[2]===200,z);
 const z2=[0,1,2].map(i=>run('pos',i,{"Count (auto)":3,Columns:3,"Z Depth":100,"Z Anchor":2}).r[2]);T('z anchor 2',z2[0]===-100&&z2[1]===0&&z2[2]===100,z2);
 const r1=run('pos',2,{"Count (auto)":3,Columns:3,"Random Offset":50,"Random Seed":3}).r,r2=run('pos',2,{"Count (auto)":3,Columns:3,"Random Offset":50,"Random Seed":3}).r;T('random deterministic',JSON.stringify(r1)===JSON.stringify(r2)&&Math.abs(r1[2])>0);
 const op=run('opa',0,{"Global Opacity":50},null,{value:80}).r;T('global opacity',op===40,op);}
// 10 proximity
{const eff={toWorld:p=>[-200,0,0],anchorPoint:{value:[0,0,0]}}; // asset 0 at x=-200 for N=5,spacing 100? -> cols5 => x=-200
 const G=[{g:1,effs:[1],maps:[]}];
 const base={"Count (auto)":5,Columns:5,"Spacing X":100,"P1 Enable":1,"P1 Radius":50,"P1 Falloff":100,"P1 Position Enable":0,"P1 Position Min":[0,0,0],"P1 Position Max":[0,0,-150],"P1 Rotation Enable":0,"P1 Rotation Min":[0,0,0],"P1 Rotation Max":[0,0,45],"P1 Scale Enable":1,"P1 Scale Min":100,"P1 Scale Max":200,"P1 Opacity Enable":1,"P1 Opacity Min":100,"P1 Opacity Max":0,"P1 Attract Enable":0,"P1 Attract Strength":100,"P1 Look At Enable":0,"P1 Look At Blend":100,"P1 Effector 1":{layer:eff}};
 const sc=[0,1,2,3,4].map(i=>run('scl',i,base,G,{value:[100,100,100]}).r[0]);T('prox scale: inside=200, outside=100',sc[0]===200&&sc[4]===100,sc);
 const mid=run('scl',1,Object.assign({},base,{"P1 Radius":0,"P1 Falloff":200}),G,{value:[100,100,100]}).r[0]; // distance 100 of falloff 200 -> 1-sm3(.5)=.5 -> 150
 T('falloff smoothstep midpoint',near(mid,150,1e-9),mid);
 const op=[0,4].map(i=>run('opa',i,base,G,{value:100}).r);T('prox opacity',op[0]===0&&op[1]===100,op);
 const ps=run('pos',0,Object.assign({},base,{"P1 Position Enable":1}),G).r;T('prox position offset',near(ps[2],-150),ps);
 const at=run('pos',1,Object.assign({},base,{"P1 Radius":120,"P1 Attract Enable":1,"P1 Attract Strength":30}),G).r;T('attract moves toward effector',near(at[0],-100-30),at);
 const rp=run('pos',1,Object.assign({},base,{"P1 Radius":120,"P1 Attract Enable":1,"P1 Attract Strength":-30}),G).r;T('repel moves away',near(rp[0],-100+30),rp);
 const ro=run('ori',0,Object.assign({},base,{"P1 Rotation Enable":1}),G).r;T('prox rotation',near(ro[2],45),ro);
 const la=run('ori',3,Object.assign({},base,{"P1 Look At Enable":1,"P1 Radius":10,"P1 Scale Enable":0}),G);T('look at blend 100 = lookAt result',JSON.stringify(la.r)==='[1,2,3]'&&la.lookCalls.length>=1,la.r);
 // two groups, multiple effectors
 const eff2={toWorld:p=>[200,0,0],anchorPoint:{value:[0,0,0]}};
 const G2=[{g:1,effs:[1,2],maps:[1]}];
 const b2=Object.assign({},base,{"P1 Effector 2":{layer:eff2},"P1 Map1 Min":10,"P1 Map1 Max":90});
 const s2=[0,4,2].map(i=>run('scl',i,b2,G2,{value:[100,100,100]}).r[0]);T('multi effector: both ends inside',s2[0]===200&&s2[1]===200&&s2[2]===100,s2);
 // map expr uses opts g/m
 const m1=run('map',0,b2,G2,{g:1,m:1}).r,m2=run('map',2,b2,G2,{g:1,m:1}).r;T('custom map inside=max, outside=min',m1===90&&m2===10,[m1,m2]);
 // expression sizes
 const sizes={};for(const k of ['pos','ori','scl','opa'])sizes[k]=GF.expr(k,[]).length+'/'+GF.expr(k,G2).length;console.log('expr sizes (no groups / with group):',JSON.stringify(sizes));}
// 11 grid rotation
{const p=run('pos',2,{"Count (auto)":3,Columns:3,"Spacing X":100,"Grid Rotation":90}).r;T('grid rotation 90',near(p[0],0,1e-9)&&near(p[1],100,1e-9),p)}
console.log(`pass ${pass} fail ${fail}`);process.exit(fail?1:0);
