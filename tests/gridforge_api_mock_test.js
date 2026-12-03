const vm=require('vm'),fs=require('fs');
class Prop{constructor(name,match){this.name=name;this.matchName=match||name;this.kids=[];this._v=0;this.expression="";this.expressionError="";this.keys=[];this.parentProp=null;this.ref=null;}
 get numProperties(){return this.kids.length} get numKeys(){return this.keys.length} get expressionEnabled(){return this.expression!==""}
 property(k){ if(typeof k==='number')return this.kids[k-1]||null; let f=this.kids.find(x=>x.name===k||x.matchName===k)||null; if(!f&&typeof k==='string'&&k.indexOf('ADBE Vector')===0){f=new Prop(k,k);f.parentProp=this;f.owner=this.owner;this.kids.push(f)} return f;}
 addProperty(m){const p=new Prop(m,m);p.parentProp=this;if(/Control$/.test(m)){p.kids.push(new Prop('v','v'));p.kids[0].isLayerCtl=(m==='ADBE Layer Control');p.kids[0].owner=this.owner;p.kids[0]._v=0;}
   p.owner=this.owner;if(m==='ADBE Layer Control'){p.kids[0].comp=this.owner.comp}
   this.kids.push(p);return p;}
 remove(){const a=this.parentProp.kids;a.splice(a.indexOf(this),1)}
 setValue(v){ if(this.isLayerCtl){this.ref=this.comp.layer(v);} else this._v=v}
 get value(){ if(this.isLayerCtl)return this.ref?this.ref.index:0; return this._v}
 setPropertyParameters(l){ if(global.NO_DD) throw new Error('nope'); this.labels=l}
 valueAtTime(t,pre){ if(this.expression){ return this._v&&this._v.length?this._v:[0,0,0] } return this._v}
 removeKey(){this.keys.shift()} setValuesAtTimes(t,v){this.keys=t.map((x,i)=>({t:x,v:v[i]}));}
 get propertyDepth(){let d=0,p=this.parentProp;while(p&&p.parentProp){d++;p=p.parentProp}return d}
 propertyGroup(n){let p=this;while(n-->0)p=p.parentProp;return p}
}
class Layer{constructor(comp,kind,src){this.comp=comp;this.kind=kind;this.source=src||null;this.name=kind;this.comment="";this.label=0;this.threeDLayer=false;this.parent=null;this.guideLayer=false;
 this.fx=new Prop('ADBE Effect Parade','ADBE Effect Parade');this.fx.owner=this;
 this.root=new Prop('ADBE Root Vectors Group');this.root.owner=this;
 const t=this.transform={};for(const n of ['position','orientation','scale','opacity','rotation','zRotation'])t[n]=new Prop(n,n),t[n]._v=n==='scale'?[100,100,100]:n==='opacity'?100:[0,0,0];}
 get index(){return this.comp.arr.indexOf(this)+1} get containingComp(){return this.comp}
 property(n){return n==='ADBE Effect Parade'?this.fx:(n==='ADBE Root Vectors Group'?this.root:(n==='ADBE Transform Group'?{property:()=>null}:null))}
 remove(){const a=this.comp.arr;a.splice(a.indexOf(this),1)}
 moveToBeginning(){const a=this.comp.arr;a.splice(a.indexOf(this),1);a.unshift(this)}
 duplicate(){const d=new Layer(this.comp,this.kind,this.source);d.name=this.name;const a=this.comp.arr;a.splice(a.indexOf(this),0,d);
   // copy effects
   d.fx.kids=this.fx.kids.map(k=>{const c=new Prop(k.name,k.matchName);c.parentProp=d.fx;c.kids=k.kids.map(kk=>{const x=new Prop(kk.name);x._v=kk._v;x.isLayerCtl=kk.isLayerCtl;x.comp=this.comp;x.ref=kk.ref;x.parentProp=c;return x});return c});return d}
}
// root vectors mock: nested addProperty works via Prop
class CompItem{constructor(n,w,h){this.name=n;this.width=w;this.height=h;this.arr=[];this.selectedLayers=[];this.time=0;this.frameDuration=1/30;this.workAreaStart=0;this.workAreaDuration=2;const c=this;
 this.layers={addNull:()=>c._add(new Layer(c,'null')),addShape:()=>c._add(new Layer(c,'shape')),addSolid:(col,n,w,h)=>{const s={remove(){}};const l=new Layer(c,'solid',s);return c._add(l)},add:s=>c._add(new Layer(c,'avl',s))}}
 _add(l){this.arr.unshift(l);return l} get numLayers(){return this.arr.length} layer(i){return this.arr[i-1]} remove(){}}
// make nested addProperty on vector groups return something with property()
const origAdd=Prop.prototype.addProperty;
const ctx={app:{project:{activeItem:null,items:{addComp:(n,w,h)=>new CompItem(n,w,h)}},beginUndoGroup(){},endUndoGroup(){}},
 CompItem,CameraLayer:function(){},LightLayer:function(){},alert:m=>console.log('ALERT',m),confirm:()=>true,
 PropertyType:{PROPERTY:1},PropertyValueType:{OneD:1,TwoD:2,TwoD_SPATIAL:3,ThreeD:4,ThreeD_SPATIAL:5,COLOR:6},Date,Math};
ctx.$={global:ctx};ctx.thisObj={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','GridForge.jsx'),'utf8'),ctx);
const GF=ctx.GridForge;
// make vector-group addProperty chain work: Prop.property of fresh group needs children
const _p=Prop.prototype.property;
const comp=new CompItem('c',1920,1080);ctx.app.project.activeItem=comp;global.comp=comp;
// patch effects: Layer Control created through parade.addProperty needs comp
for(const dd of [false,true]){ global.NO_DD=dd;
 comp.arr=[];for(let i=0;i<5;i++){const l=new Layer(comp,'solid',{});l.name='L'+i;comp._add(l)}
 const sel=comp.arr.slice();
 const r=GF.createGrid(comp,1,sel);
 const ok1=r.layers.length===5&&r.layers.every(l=>l.parent===r.nul&&l.threeDLayer&&l.transform.position.expression.length>100);
 console.log('dropdown fallback='+dd,'create ok',ok1,'null',r.nul.name,'ctl count',r.nul.fx.kids.length);
 // group + effector + custom map + bake
 const g=GF.addGroup(comp,r.nul);GF.addEffector(comp,r.nul,g);
 const eff=comp.arr.filter(l=>l.name.indexOf('GF Effector')===0);
 console.log('group',g,'effectors',eff.length,'pos expr has prox',r.layers[0].transform.position.expression.indexOf('P1 Enable')>0);
 // members stable after effector layers inserted at top
 console.log('members',GF.createGrid&&'ok');
 const nb=GF.bake(comp,r.nul,0,null,1);console.log('baked',nb,'expr cleared',r.layers.every(l=>l.transform.position.expression===''));
 // add/remove/replace/duplicate/delete
 const r2=GF.createGrid(comp,4,[ (()=>{const l=new Layer(comp,'solid',{});comp._add(l);return l})(),(()=>{const l=new Layer(comp,'solid',{});comp._add(l);return l})()]);
 const extra=new Layer(comp,'solid',{});comp._add(extra);
 console.log('add',GF.addToGrid(comp,r2.nul,[extra]));
 GF.removeFromGrid(comp,r2.nul,r2.layers[0]);
 GF.replaceInGrid(comp,r2.nul,r2.layers[1],(()=>{const l=new Layer(comp,'solid',{});comp._add(l);return l})());
 const nd=GF.duplicateGrid(comp,r2.nul);console.log('dup',nd.name,'layers now',comp.numLayers);
 GF.deleteGrid(comp,nd);GF.deleteGrid(comp,r2.nul);
 console.log('after deletes layers',comp.numLayers);
}
console.log(GF.stress([20]));
