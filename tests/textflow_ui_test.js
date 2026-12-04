// Drives the real panel code (buildUI) against a permissive ScriptUI mock: every control is created, every chip,
// button and slider is used, the preview canvas is drawn at many times. Catches typos and runtime errors the
// engine tests cannot see. It cannot prove how the panel looks inside After Effects.
const created=[],drawn={n:0,calls:0};
function makeG(){return {newPath(){},rectPath(){},fillPath(){},strokePath(){},moveTo(){},lineTo(){},closePath(){},newPen:()=>({}),newBrush:()=>({}),drawString(t,p,x,y,f){drawn.n++;drawn.log&&drawn.log.push([t,x,f&&f.size])},
  measureString:(s,f)=>({width:((f&&f.size)||12)*0.55,height:12}),font:{size:12},PenType:{SOLID_COLOR:1},BrushType:{SOLID_COLOR:1}}}
class Ctl{constructor(type,text){this.type=type;this.text=text||'';this.children=[];this.visible=true;this.value=0;this.size={width:300,height:120};this.preferredSize={width:0,height:0};
  this.maximumSize={width:0,height:0};this.selection=null;this.items=[];this.graphics=makeG();created.push(this)}
 add(type,a,b,c,d){const t=(typeof a==='string')?a:(typeof b==='string'?b:'');const x=new Ctl(type,t);if(type==='slider'){x.value=b;x.minvalue=c;x.maxvalue=d}
  if(type==='dropdownlist'){x.items=[]}this.children.push(x);if(type==='edittext'&&typeof b==='string')x.text=b;return x}
 removeAll(){this.items=[]} notify(){} hide(){this.visible=false} show(){this.visible=true}
 get layout(){return {layout(){},resize(){}}}}
class Panel extends Ctl{constructor(){super('panel','')}} class Window extends Ctl{constructor(){super('window','')} center(){} show(){}}
let sched=0,alerts=[];
const {ctx,CompItem}=require('./ae_mock')(c=>{
  c.Panel=Panel;c.Window=Window;c.thisObj=new Panel();c.ScriptUI={newFont:(n,s,z)=>({name:n,style:s,size:z})};
  c.alert=m=>alerts.push(String(m));c.confirm=()=>true;c.prompt=()=>'My look';
  c.app.scheduleTask=()=>{sched++};c.app.settings={store:{},haveSetting(a,b){return (a+b) in this.store},getSetting(a,b){return this.store[a+b]},saveSetting(a,b,v){this.store[a+b]=v}};
  c.$.colorPicker=()=>0x2563D8;
});
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
const byType=t=>created.filter(x=>x.type===t);
const dims=b=>Array.isArray(b.preferredSize)?b.preferredSize:[b.preferredSize.width,b.preferredSize.height];
const chips=byType('radiobutton').filter(b=>b.onClick);
ok(chips.length===5+8+6+6,'5 looks + 8 arrive + 6 leave + 6 colour choices: '+chips.length);
const cv=byType('customButton').find(b=>dims(b)[1]===120);ok(!!cv&&!!cv.onDraw,'preview canvas exists');
ok(typeof ctx.TextFlowTick==='function'||typeof ctx.$.global.TextFlowTick==='function','preview tick registered');
// draw the preview at many times for every chip combination
const tick=ctx.$.global.TextFlowTick;
const scrub=byType('slider').find(x=>x.maxvalue===1000);
for(const c of chips){c.onClick();for(const v of [0,100,250,450,600,800,950,1000]){scrub.value=v;scrub.onChange();cv.onDraw();}}
ok(drawn.n>200,'preview draws letters '+drawn.n);
// radio state follows the choice: picking a video look lights its in/out/colour too, and nothing else
chips[0].onClick();ok(chips.filter(c=>c.value).length===4,'look Rise lights 4 radios: '+chips.filter(c=>c.value).map(c=>c.text).join(','));
// letters must sit side by side (AE's measureString returned tiny widths on the user's machine: mock does the same)
const ed=byType('edittext')[0],keep=ed.text;ed.text='Ever bought something';ed.onChanging();
drawn.log=[];scrub.value=600;scrub.onChange();cv.onDraw();
const xs=drawn.log.filter((d,i,a)=>i===0||d[0]!==a[i-1][0]||d[1]!==a[i-1][1]).map(d=>d[1]);
let mono=true;for(let i=1;i<xs.length;i++)if(xs[i]-xs[i-1]<3)mono=false;
ok(xs.length>=15&&mono,'preview letters advance left to right: '+xs.map(x=>Math.round(x)).join(' '));
ok(Math.max(...xs)-Math.min(...xs)>150,'preview line spans the canvas: '+Math.round(Math.max(...xs)-Math.min(...xs)));
drawn.log=null;ed.text=keep;
const w0=byType('slider').find(x=>x.minvalue===1&&x.maxvalue===8);ok(w0&&Math.round(w0.value)===3,'Words slider starts at max 3');
const sliders=byType('slider');ok(sliders.length>=4,'sliders + scrub '+sliders.length);
sliders.forEach(s=>{s.value=(s.maxvalue||100)/2;s.onChange&&s.onChange();s.onChanging&&s.onChanging()});
tick();tick();ok(sched>=1,'tick reschedules itself');
cv.onClick();cv.onClick();
// animate into a comp
const comp=new CompItem('c',1920,1080);comp.selectedLayers=[];ctx.app.project.activeItem=comp;ctx.CompItem=CompItem;
const go=byType('button').find(b=>b.text==='ANIMATE');ok(!!go,'ANIMATE exists');go.onClick();
ok(comp.numLayers>=5,'ANIMATE built the layers '+comp.numLayers+' alerts '+JSON.stringify(alerts));
ok(alerts.length===0,'no alert: '+alerts.join('|').slice(0,200));
// More panel, self-test, save
const more=byType('button').find(b=>b.text.indexOf('More')===0);more.onClick();more.onClick();
const test=byType('button').find(b=>b.text==='Self-test');test.onClick();ok(alerts.length===1&&/looks built cleanly/.test(alerts[0])&&!/FAIL/.test(alerts[0]),'self-test through the panel: '+(alerts[0]||'').split('\n').pop());
byType('button').find(b=>b.text==='Save as my look').onClick();
ok(true,'save look ran');
// colour swatches on the main panel: click -> picker -> remembered; Reset restores
const sw=byType('customButton').filter(b=>dims(b)[0]===22);ok(sw.length===4,'4 colour swatches on the main panel: '+sw.length);
sw[0].onClick();const saved=Object.keys(ctx.app.settings.store).find(k=>/colours$/.test(k));ok(saved&&ctx.app.settings.store[saved].indexOf('#2563D8')===0,'picked colour remembered: '+(saved&&ctx.app.settings.store[saved]));
ok(/#2563D8/.test(sw[0].helpTip),'swatch tip shows the hex');
const rs=byType('button').find(b=>b.text==='Reset');ok(!!rs,'Reset button');rs.onClick();
const ws=byType('slider').find(x=>x.minvalue===1&&x.maxvalue===8);ok(!!ws,'Words slider');
{const c2=new CompItem('c2',1920,1080);c2.selectedLayers=[];ctx.app.project.activeItem=c2;go.onClick();
 const tl=c2.arr.filter(l=>l.kind==='text');ok(tl.length>=6&&tl.every(l=>l.name.split(' ').length<=3),'ANIMATE cuts long lines: '+tl.map(l=>l.name).join(' | '));}
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
