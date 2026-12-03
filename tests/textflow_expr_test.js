// Headless logic test of TextFlow expressions (mock AE expression API)
var vm=require("vm"),fs=require("fs");
global.$={global:global};
vm.runInThisContext(fs.readFileSync(__dirname+"/../TextFlow.jsx","utf8"));
var TF=global.TextFlow, pass=0, fail=0;
function ok(c,m){ if(c)pass++; else {fail++;console.log("FAIL",m);} }
function near(a,b,e,m){ ok(Math.abs(a-b)<=(e||1e-6),m+" got "+a+" want "+b); }
function clamp(x,a,b){return Math.min(b,Math.max(a,x));}
function mk(ctl,inP,outP){
  var base={"TF Unit":2,"TF Order":1,"TF Seed":1,"TF Stagger":.13,"TF Ramp":.28,"TF Ease":3,"TF Exit Dur":.17,"TF Exit Stagger":0,
   "TF Color Switch":1,"TF Switch Delay":.15,"TF Switch Dur":.32,"TF Accent Stays":1,"TF Gradient":1,"TF Accent Mask 1":0,"TF Accent Mask 2":0,
   "TF Layer In":.14,"TF Layer Out":.17,"TF Layer Ease":3,"TF Start Scale":136,"TF End Scale":66,"TF Exit Scale":55,"TF Drift Ease":1.3,"TF Drift X":0,"TF Drift Y":0,"TF 3D Depth":0};
  for(var k in ctl)base[k]=ctl[k];
  return {inPoint:inP||0,outPoint:outP===undefined?2:outP,effect:function(n){return function(){return {value:base[n]};};}};
}
function run(expr,env){
  var f=new Function("env","with(env){return eval(arguments[1]);}");
  return f(env,expr);
}
function sel(which,txt,idx,t,layer){
  var env={thisLayer:layer,text:{sourceText:{value:txt}},textIndex:idx,time:t,clamp:clamp,
    seedRandom:function(){},random:function(a,b){return a;},lerp:function(t,a,b){return a+(b-a)*t;}};
  return run(TF.selectorExpr(which),env);
}
// markup
var m=TF.parseMarkup("Ever bought {something} // {a b}");
ok(m.text==="Ever bought something\ra b","markup text "+JSON.stringify(m.text));
ok(m.mask1===(4+8+16),"mask "+m.mask1);
// word enter: "aa bb cc", stagger .13 ramp .28
var T="aa bb cc", L=mk({});
near(sel("enter",T,1,0,L),100,1e-9,"word0 t0 hidden");
near(sel("enter",T,4,0,L),100,1e-9,"word1 t0 hidden");
near(sel("enter",T,1,.28,L),0,1e-9,"word0 done");
near(sel("enter",T,4,.13+.28,L),0,1e-9,"word1 done");
ok(sel("enter",T,4,.13+.14,L)>0&&sel("enter",T,4,.13+.14,L)<100,"word1 mid");
// letter unit
L=mk({"TF Unit":1});
near(sel("enter",T,3,.13*3+.28,L),0,1e-9,"letter idx3 (char 'b') ordinal 2 -> rank2");
// line unit, newline
L=mk({"TF Unit":3});
var T2="ab\rcd";
near(sel("enter",T2,1,.13+.28,L),0,1e-9,"line0 done");
near(sel("enter",T2,4,.0,L),100,1e-9,"line1 hidden at 0");
near(sel("enter",T2,4,.13+.28,L),0,1e-9,"line1 done");
// phrase
L=mk({"TF Unit":4});
near(sel("enter",T,1,0,L),100,1e-9,"phrase t0");
near(sel("enter",T,8,.28,L),0,1e-9,"phrase end all");
// reverse
L=mk({"TF Order":2});
near(sel("enter",T,1,.0,L),100,1e-9,"rev");
near(sel("enter",T,7,.28,L),0,1e-9,"rev last word first (rank0) done at .28");
ok(sel("enter",T,1,.28,L)>0,"rev first word still entering");
// exit
L=mk({"TF Unit":4},0,2);
near(sel("exit",T,1,1.5,L),0,1e-9,"exit before");
near(sel("exit",T,1,2,L),100,1e-9,"exit at out");
// colour switch with accent mask word index 1 (bit 1 =2)
L=mk({"TF Accent Mask 1":2});
near(sel("dark",T,4,5,L),0,1e-9,"accent word stays");
near(sel("dark",T,1,5,L),100,1e-9,"normal word switched");
near(sel("dark",T,1,0,L),0,1e-9,"normal word not yet");
L=mk({"TF Accent Mask 1":2,"TF Color Switch":0});
near(sel("dark",T,1,0,L),100,1e-9,"no switch -> dark directly");
// gradient: accent word 1 chars idx 4,5
L=mk({"TF Accent Mask 1":2});
near(sel("grad",T,4,1,L),0,1e-9,"grad start");
near(sel("grad",T,5,1,L),100,1e-9,"grad end");
near(sel("grad",T,1,1,L),0,1e-9,"grad nonaccent");
// layer scale path
function lay(expr,t,ctl,val){
  var L=mk(ctl||{},0,2),env={thisLayer:L,time:t,clamp:clamp,value:val||[100,100],
   lerp:function(t,a,b){return a+(b-a)*t;},mul:function(v,s){return v.map(function(x){return x*s;});},
   add:function(a,b){return a.map(function(x,i){return x+b[i];});},thisComp:{width:1920,activeCamera:{cameraOption:{zoom:2666.67}}}};
  return run(expr,env);
}
near(lay(TF.scaleExpr,0)[0],136,1e-6,"scale start 136");
near(lay(TF.scaleExpr,.14)[0],100,1e-6,"scale 100 after in");
near(lay(TF.scaleExpr,2-.17)[0],66,1e-6,"scale end of drift 66");
near(lay(TF.scaleExpr,2)[0],55,1e-6,"scale exit 55");
var prev=lay(TF.scaleExpr,.14)[0],mono=true;
for(var t=.15;t<1.83;t+=.01){var s=lay(TF.scaleExpr,t)[0];if(s>prev+1e-9)mono=false;prev=s;}
ok(mono,"drift monotonic decreasing");
// 3D depth
var p=lay(TF.positionExpr,0,{"TF 3D Depth":1},[960,540,0]);
ok(p[2]<0,"near camera z negative "+p[2]);
near(2666.67/(2666.67+p[2])*100,136,1e-3,"depth apparent scale 136");
p=lay(TF.positionExpr,2-.17,{"TF 3D Depth":1},[960,540,0]);
near(2666.67/(2666.67+p[2])*100,66,1e-3,"depth apparent 66");
// 2D drift
p=lay(TF.positionExpr,1,{"TF Drift X":-140},[960,540]);
near(p[0],960-70,1e-6,"drift x half");
// spec: scale expr when 3D keeps value
var sc=lay(TF.scaleExpr,0,{"TF 3D Depth":1},[100,100,100]);
near(sc[0],100,1e-9,"3d scale kept");
console.log(pass+" passed, "+fail+" failed");
process.exit(fail?1:0);
