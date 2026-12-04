// The motion must stay exactly the 3.1 motion the user liked. Builds the user's own five lines with the 3.1 file
// (tests/fixtures) and with the current TextFlow.jsx and compares every keyframe. Only two differences are allowed,
// both stability fixes: the & pair is laid out by measurement (no collision) and the joined phrase keeps its partner's size.
const path=require('path');
const L=['@rise Demand for','@throw {Chinese products}','@slider>smear:wave across Africa','@slideup>fade:dark continues to grow','&0.45 @push every year.'];
function run(file){const {ctx,CompItem}=require('./ae_mock')(null,file);const TF=ctx.TextFlow;const c=new CompItem('c',1920,1080);
 const o={font:'Arial',size:90,tracking:0,colors:{a:[.15,.39,.85,1],b:[.17,.65,.75,1],dark:[.15,.14,.12,1],bg:[.93,.9,.85,1]},depth:false,extend:true,overlap:0.05,tweak:{},start:0,maxWords:3};
 const r=TF.buildSequence(c,L,{look:'rise',arrive:'rise',leave:'smear',colour:'wave'},o);
 return r.layers.map(l=>{const g=l.property('ADBE Transform Group');const f=p=>JSON.stringify(g.property(p).keys.map(k=>[+k.t.toFixed(3),Array.isArray(k.v)?k.v.map(v=>+v.toFixed(2)):+k.v.toFixed(2)]));
  const an=l.property('ADBE Text Properties').property('ADBE Text Animators').kids;
  const sel=JSON.stringify(an.map(a=>[a.name,a.property('ADBE Text Selectors').kids.map(s=>s.property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount').keys.map(k=>[+k.t.toFixed(3),k.v]))]));
  return {name:l.name,inP:l.inPoint.toFixed(3),outP:l.outPoint.toFixed(3),scale:f('ADBE Scale'),pos:f('ADBE Position'),sel,layer:l}});}
const a=run(path.join(__dirname,'fixtures','TextFlow_3.1.jsx')),b=run(path.join(__dirname,'..','TextFlow.jsx'));
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
ok(a.length===5&&b.length===5,'five layers');
for(let i=0;i<5;i++)for(const k of ['inP','outP','sel']) ok(a[i][k]===b[i][k],a[i].name+' '+k+' same as 3.1');
for(let i=0;i<3;i++)for(const k of ['scale','pos']) if(!(i===1&&k==='pos')) ok(a[i][k]===b[i][k],a[i].name+' '+k+' same as 3.1');
// allowed difference 0 (user's request): the throw no longer goes up on its way out - same times and same depth (z) as 3.1, x/y fixed
{const pa=JSON.parse(a[1].pos),pb=JSON.parse(b[1].pos);
 ok(pa.length===pb.length&&pa.every((k,i)=>k[0]===pb[i][0]&&k[1][2]===pb[i][1][2]),'Chinese products: same key times and depth as 3.1');
 ok(pb.every(k=>k[1][0]===960&&k[1][1]===540),'Chinese products: never moves up or sideways '+b[1].pos);
 ok(pa.some(k=>k[1][1]!==540),'(3.1 did move it up)');}
ok(a[3].scale===b[3].scale,'continues to grow scale same as 3.1');
// allowed difference 1: the shove distance is measured so the pair cannot overlap
const g=l=>l.property('ADBE Transform Group'),wd=l=>l.sourceRectAtTime(0).width;
const t=4,x0=g(b[3].layer).property('ADBE Position').valueAtTime(t)[0],x1=g(b[4].layer).property('ADBE Position').valueAtTime(t)[0];
ok(x1-wd(b[4].layer)/2>x0+wd(b[3].layer)/2,'pair does not overlap');
ok(JSON.parse(b[3].pos).length===2,'the shove keeps 3.1 timing (one quick move): '+b[3].pos);
ok(JSON.parse(b[3].pos)[1][0]===JSON.parse(a[3].pos)[1][0],'the shove lands at the same moment as in 3.1');
// allowed difference 2: the joined phrase is the same size as its partner
ok([3.1,3.5,3.9].every(t=>g(b[3].layer).property('ADBE Scale').valueAtTime(t)[0]===g(b[4].layer).property('ADBE Scale').valueAtTime(t)[0]),'pair is one size');
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
