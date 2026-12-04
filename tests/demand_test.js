// Runs animations/Demand_Chinese_Products.jsx against the AE mock: five layers, one after another,
// at most three words each, same baseline and centre, 100 % scale while holding, flat 2D, no warnings.
const path=require('path');let comp,alerts=[];
const {ctx}=require('./ae_mock')(c=>{comp=new c.CompItem('c',1920,1080);comp.time=0;comp.duration=10;c.app.project.activeItem=comp;c.alert=m=>alerts.push(String(m));},
  path.join(__dirname,'..','animations','Demand_Chinese_Products.jsx'));
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
ok(alerts.length===0,'no alert '+alerts.join('|'));
const L=[];for(let i=1;i<=comp.numLayers;i++){const l=comp.layer(i);if(l.kind==='text')L.push(l)}
L.sort((a,b)=>a.inPoint-b.inPoint);
ok(L.length===5,'five text layers '+L.length);
ok(L.every(l=>l.name.split(' ').length<=3),'at most three words per layer: '+L.map(l=>l.name).join(' | '));
for(let i=1;i<L.length;i++)ok(Math.abs(L[i].inPoint-L[i-1].outPoint)<1e-6,'layer '+(i+1)+' starts when the one before ends');
const tg=l=>l.property('ADBE Transform Group');
const ay=L.map(l=>tg(l).property('ADBE Anchor Point').value[1]);ok(ay.every(y=>Math.abs(y-ay[0])<1e-9),'one shared baseline (anchor y) '+ay.join(','));
const pos=L.map(l=>{const p=tg(l).property('ADBE Position');return p.numKeys?null:p.value});
ok(pos.every(p=>p&&p[0]===960&&p[1]===540),'every layer centred, position not animated '+JSON.stringify(pos));
L.forEach(l=>{const sc=tg(l).property('ADBE Scale');if(!sc.numKeys)return ok(true,'');
  // hold window: between the key after the entrance and the one where the exit starts the scale stays 100
  const k=sc.keys.map(x=>[x.t,Array.isArray(x.v)?x.v[0]:x.v]);const hold=k.filter((x,i)=>i>0&&i<k.length-1);
  ok(hold.every(x=>Math.abs(x[1]-100)<1e-6),l.name+': 100 % while holding '+JSON.stringify(k));});
ok(L.every(l=>!l.threeDLayer),'flat 2D layers');
ok(!comp.arr.some(l=>l.kind==='camera'),'no camera');
console.log(L.map(l=>l.name.padEnd(20)+l.inPoint.toFixed(2)+' - '+l.outPoint.toFixed(2)).join('\n'));
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
