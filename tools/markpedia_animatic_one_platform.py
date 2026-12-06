"""Animatic v3 of the 'one platform' beat (VO 46.07-52.34).
- Shapes morph out of real UI: the Total Orders card stretches into the hero order row, the Paid pill buds the payment
  badges, the out-of-stock alert buds the logistics badges, and each badge morphs into its sidebar row.
- Nothing stops: every property carries a slow drift under its eases, so a move lands into a glide, not a hold.
- Background is composed, not random: a Sogage-style halo ring centred on the badge orbit whose warm crescent turns
  toward the group being talked about; a Zeda-style corner glow sweeping the top edge; a dashed orbit guide the badges ride."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
ns = {'__file__': H + '/make.py'}
exec(open(H + '/make.py').read(), ns)
g = lambda k: ns[k]
LD = '/home/user/mograph/animations/Markpedia/layers/dashboard/'
L = json.load(open(LD + 'layers.json'))
K = 1080 / 3840.0
DX, DY = 420, 210

def box(b, ox=0, oy=0): return 'left:%.2fpx;top:%.2fpx;width:%.2fpx;height:%.2fpx' % ((b[0] - ox) * K, (b[1] - oy) * K, b[2] * K, b[3] * K)

# ---------------------------------------------------------------- dashboard layers (real screen, cut into pieces)
lay = '<img class="lay" id="L_base" src="file://%sbase.png" style="left:0;top:0;width:1080px;height:607.5px;border-radius:12px">' % LD
order = ['kpi0', 'kpi1', 'kpi2', 'kpi3', 'status0', 'status1', 'status2', 'status3', 'status4', 'chart', 'stock', 'payout', 'alert0', 'alert1']
for n in order:
    inner = '<img src="file://%s%s.png" style="width:100%%;height:100%%;display:block">' % (LD, n)
    if n == 'chart':
        cx, cy = L['chart'][:2]
        inner += ''.join('<div class="bar" id="bar%d" style="%s;background:%s"></div>' % (i, box(b, cx, cy), L['bar_colour']) for i, b in enumerate(L['bars']))
    if n == 'kpi1':
        nx, ny = L['kpi1'][:2]; v = L['net_value']
        inner += '<div id="net" style="position:absolute;left:%.2fpx;top:%.2fpx;font:800 15px Inter;color:#0B1B33;letter-spacing:-.3px">0</div>' % ((v[0] - nx + 16) * K, (v[1] - ny + 12) * K)
    if n == 'payout':
        inner += '''<div style="position:absolute;left:9px;top:38px;font:600 7px Inter;color:#7C8AA5">Available</div>
<div id="bal" style="position:absolute;left:9px;top:47px;font:800 16px Inter;color:#0B1B33;letter-spacing:-.4px">$143,680</div>
<svg style="position:absolute;left:6px;top:80px" width="160" height="110" viewBox="0 0 160 110"><defs><linearGradient id="pf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C8102E" stop-opacity=".25"/><stop offset="1" stop-color="#C8102E" stop-opacity="0"/></linearGradient></defs>
<path id="parea" d="" fill="url(#pf)"/><path id="pline" d="" fill="none" stroke="#C8102E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
<circle id="phead" r="3.4" fill="#fff" stroke="#C8102E" stroke-width="2"/></svg>
<div id="ptag" style="position:absolute;left:0;top:0;font:700 7px Inter;color:#fff;background:#00244B;padding:3px 5px;border-radius:4px;white-space:nowrap">+$20,774</div>'''
    lay += '<div class="lay card3" id="L_%s" style="%s">%s</div>' % (n, box(L[n]), inner)
for n, y in (('orders', 768), ('payment', 848)):   # sidebar rows (3840 space) the badges morph into
    lay += '<div class="sbglow" id="G_%s" style="left:%.2fpx;top:%.2fpx;width:%.2fpx;height:%.2fpx"></div>' % (n, 36 * K, (y - 40) * K, 430 * K, 80 * K)

# ---------------------------------------------------------------- morph shapes
HERO_IN = '''<div class="mc" id="heroC" style="width:820px;height:128px;display:flex;align-items:center;padding:0 34px;gap:28px;font-size:26px;color:#0B1B33;white-space:nowrap">
<b style="font-size:28px">MKO-24117</b><span class="mut" style="font-weight:600">Nkeng Energy SARL</span><b style="margin-left:auto;font-size:30px">$20,774.20</b>
<span id="pill" style="position:relative;height:52px;border-radius:10px;overflow:hidden;font-weight:700;text-align:center;line-height:52px;flex:none">
<span id="pillA" style="position:absolute;inset:0;background:#FFF4DB;color:#A86E00">Awaiting</span><span id="pillB" style="position:absolute;inset:0;background:#E7F7EE;color:#11834A;opacity:0">Paid</span></span></div>'''
morphs = '<div class="ms" id="hero"><img class="mc" id="heroK" src="file://%skpi2.png" style="width:100%%;height:100%%">%s</div>' % (LD, HERO_IN)
BADGES = [('b1', g('WECHATPAY'), 142, 'logo'), ('b2', g('ALIPAY'), 126, 'logo'), ('b3', g('UNIONPAY'), 142, 'up'),
          ('b4', g('container3d')('red', .46), 168, 'obj'), ('b5', g('parcel3d')(.48), 132, 'obj')]
for id_, svg, d, kind in BADGES:
    if kind == 'logo': inner = '<div style="width:%dpx;height:%dpx">%s</div>' % (d * .56, d * .56, svg)
    elif kind == 'up': inner = '<div style="width:98px">%s</div>' % svg
    else: inner = '<div style="width:%dpx">%s</div>' % (d * .76, svg)
    morphs += '<div class="ms badge2" id="%s"><div class="mi" id="%s_i">%s</div>%s</div>' % (id_, id_, inner, '<i class="dot" id="%s_dot"></i>' % id_ if id_ == 'b1' else '')

# ---------------------------------------------------------------- composed background
bg = '''<div id="ground" class="layer" style="background:#F7F8FC"></div>
<div id="glowA" class="glow" style="width:1100px;height:900px;background:radial-gradient(closest-side,rgba(186,198,240,.95),rgba(186,198,240,0))"></div>
<div id="glowB" class="glow" style="width:1000px;height:800px;background:radial-gradient(closest-side,rgba(229,220,250,.9),rgba(229,220,250,0))"></div>
<div id="halo" style="position:absolute;left:960px;top:520px;width:0;height:0">
 <div style="position:absolute;left:-760px;top:-760px;width:1520px;height:1520px;border-radius:50%;background:radial-gradient(circle,rgba(201,214,242,0) 34%,rgba(190,206,240,.95) 50%,rgba(201,214,242,0) 70%);filter:blur(30px)"></div>
 <div id="cres" style="position:absolute;left:0;top:0;width:0;height:0"><div style="position:absolute;left:170px;top:-380px;width:440px;height:760px;border-radius:50%;background:radial-gradient(closest-side,rgba(240,178,190,.95),rgba(240,178,190,0));filter:blur(40px)"></div></div>
</div>'''
orbit = '''<svg id="orbit" class="layer" width="1920" height="1080"><defs><mask id="om"><ellipse id="omask" cx="960" cy="500" rx="700" ry="360" fill="none" stroke="#fff" stroke-width="30" pathLength="1000" stroke-dasharray="0 1000" transform="rotate(180 960 500)"/></mask></defs>
<ellipse cx="960" cy="500" rx="700" ry="360" fill="none" stroke="#00244B" stroke-opacity=".16" stroke-width="2.2" stroke-dasharray="3 11" stroke-linecap="round" mask="url(#om)"/></svg>'''

body = (
    '<div id="bg" class="layer">' + bg + '</div>'
    + '<div id="cam" class="layer">' + orbit
    + '<div id="dash" style="position:absolute;left:%dpx;top:%dpx;width:1080px;height:607.5px;transform-style:preserve-3d"><div id="dashin" style="position:absolute;inset:0;transform-style:preserve-3d">%s</div></div>' % (DX, DY, lay)
    + '<div id="morphs" class="layer">%s</div>' % morphs
    + '</div>'
    + '<div id="ui" class="layer"><div id="burst" class="layer" style="opacity:0">%s</div><div id="cur">%s</div></div>' % (g('burst')(0, 0, 30, 52), g('CURSOR') % (0, 0, 54)))

CSS = g('CSS') + '''
.layer{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:960px 540px}
.glow{position:absolute;left:0;top:0;border-radius:50%;filter:blur(20px)}
.lay{position:absolute;transform-origin:50% 50%;backface-visibility:hidden}
.card3{border-radius:8px}.card3 img{border-radius:8px}
.bar{position:absolute;transform-origin:50% 100%}
.sbglow{position:absolute;border-radius:6px;background:linear-gradient(90deg,#C8102E,rgba(200,16,46,.6));opacity:0;mix-blend-mode:screen}
.ms{position:absolute;left:0;top:0;overflow:hidden;background:#fff;opacity:0;box-shadow:0 30px 60px -20px rgba(0,36,75,.30),0 6px 14px -6px rgba(0,36,75,.12)}
.mc{position:absolute;left:0;top:0;transform-origin:0 0}
.badge2{display:flex;align-items:center;justify-content:center;overflow:visible}
.mi{display:flex;align-items:center;justify-content:center}.mi svg{width:100%;height:100%;display:block}
.badge2 .dot{right:6%;top:6%}
#cur{position:absolute;left:0;top:0;width:54px;transform-origin:4.9px 4.9px}#cur svg{position:absolute;left:0;top:0}
#burst svg{left:-80px!important;top:-80px!important}
'''

JS = r'''
function bez(o,i){const x1=o,x2=1-i;return function(t){if(t<=0)return 0;if(t>=1)return 1;let lo=0,hi=1,u=t;
 for(let k=0;k<40;k++){u=(lo+hi)/2;const x=3*(1-u)*(1-u)*u*x1+3*(1-u)*u*u*x2+u*u*u;if(x<t)lo=u;else hi=u;}return 3*(1-u)*u*u+u*u*u;}}
const HOUSE=bez(.75,.90), LAND=bez(.77,.95), PUSH=bez(.74,.74), CURV=bez(.70,.86), EXIT=bez(.55,.05), TICK=bez(.4,.9), SOFT=bez(.5,.5);
const seg=(t,a,b,f)=>f(Math.min(1,Math.max(0,(t-a)/(b-a)))), lerp=(a,b,u)=>a+(b-a)*u, cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const after=(t,a)=>Math.max(0,t-a);           // drift clock: starts at a, never stops
const $=id=>document.getElementById(id);
let S=1;
const loc=p=>[(p[0]-960)/S+960,(p[1]-540)/S+540];
function rbox(el){const r=el.getBoundingClientRect();const a=loc([r.left,r.top]);return [a[0],a[1],r.width/S,r.height/S];}
const money=v=>'$'+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');
function mixc(a,b,u){const p=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16));const A=p(a),B=p(b);return `rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],u))).join(',')})`;}
function setBox(e,x,y,w,h,r){e.style.left=x+'px';e.style.top=y+'px';e.style.width=w+'px';e.style.height=h+'px';e.style.borderRadius=r+'px';}

// orbit (the dashed ellipse): badges live on it and keep travelling along it
const OC=[960,500],ORX=700,ORY=360;
const opos=a=>[OC[0]+ORX*Math.cos(a*Math.PI/180),OC[1]+ORY*Math.sin(a*Math.PI/180)];
// id: [orbit angle, diameter, birth time, born from, sidebar row]
const B={b1:[205,142,2.12,'pill','payment'],b2:[180,126,2.25,'pill','payment'],b3:[155,142,2.38,'pill','payment'],
         b4:[-28,168,3.62,'alert1','orders'],b5:[8,132,3.76,'alert1','orders']};
const FLY0=4.9,FSTEP=.067,ORBIT_W=3.2;         // deg/s along the orbit
const CAS=[['kpi0',.42],['kpi1',.50],['kpi2',.58],['kpi3',.66],['status0',.62],['status1',.68],['status2',.74],['status3',.80],['status4',.86],['chart',.55],['stock',.70],['payout',.85],['alert0',.95],['alert1',1.02]];
function lift(t,a,b,c,d){return seg(t,a,b,HOUSE)*(1-seg(t,c,d,LAND));}
const bornBox={};                               // frozen source box of each morph at its birth

function curPos(t){
 const P0=[1830,1130];const pr=$('pill').getBoundingClientRect();const T=[pr.left+pr.width*.38,pr.top+pr.height*.55];
 if(t<1.0)return P0;
 if(t<1.95){const u=seg(t,1.0,1.95,CURV);const m=[(P0[0]+T[0])/2,(P0[1]+T[1])/2];const dx=T[0]-P0[0],dy=T[1]-P0[1],L=Math.hypot(dx,dy);
  const C=[m[0]-dy/L*170,m[1]+dx/L*170];return [(1-u)*(1-u)*P0[0]+2*(1-u)*u*C[0]+u*u*T[0],(1-u)*(1-u)*P0[1]+2*(1-u)*u*C[1]+u*u*T[1]];}
 // after landing it keeps gliding the way it came (slowing, never parked), then takes off again
 const g=after(t,1.95),drift=[-9*g,-5*g];
 if(t<2.55)return [T[0]+drift[0],T[1]+drift[1]];
 const u=seg(t,2.55,3.35,EXIT);const A=[T[0]+drift[0],T[1]+drift[1]];const E=[2080,1180];const C=[A[0]+40,A[1]+260];
 return [(1-u)*(1-u)*A[0]+2*(1-u)*u*C[0]+u*u*E[0],(1-u)*(1-u)*A[1]+2*(1-u)*u*C[1]+u*u*E[1]];
}

function render(t){
 // ---------------- camera: constant push + slow pan, then push-in on "one platform"
 S=1+0.025*t+0.05*seg(t,4.9,6.27,PUSH);
 $('cam').style.transform=`translate(${-6*t}px,${-3*t}px) scale(${S})`;
 // ---------------- background, composed: halo centred on the orbit, crescent turns to the group being talked about
 const SB=1+(S-1)*.45;                          // background pushes slower than the UI: depth
 $('bg').style.transform=`translate(${-3*t}px,${-1.5*t}px) scale(${SB})`;
 const cres=45+135*seg(t,1.7,2.7,HOUSE)+200*seg(t,3.25,4.25,HOUSE)+160*seg(t,4.75,5.8,HOUSE)+7*t;  // cursor side -> payments (left) -> logistics (right) -> sidebar (left)
 $('cres').style.transform=`rotate(${cres}deg)`;
 const conv=seg(t,4.9,6.0,HOUSE);
 $('halo').style.transform=`scale(${(1+.012*t)*lerp(1,.8,conv)})`;
 $('glowA').style.transform=`translate(${-420+130*t}px,${-520+10*t}px)`;     // Zeda corner glow sweeping the top edge
 $('glowB').style.transform=`translate(${1300-60*t}px,${560-20*t}px)`;
 // orbit guide draws on with the payment badges, keeps turning, contracts with everything at the end
 $('omask').setAttribute('stroke-dasharray',`${1000*seg(t,2.0,3.9,HOUSE)} 1000`);
 $('orbit').style.transformOrigin='960px 500px';$('orbit').style.transform=`rotate(${2*t}deg) scale(${lerp(1,.75,conv)})`;$('orbit').style.opacity=1-seg(t,5.2,6.0,HOUSE);

 // ---------------- dashboard plane: sidebar first, then the body unfolds out of it; keeps a slow turn forever
 const u=seg(t,0,1.2,HOUSE);
 $('dash').style.transform=`perspective(2600px) translate(${-5*t}px,${lerp(260,0,u)}px) rotateX(${lerp(34,14,u)-.35*t}deg) rotateY(${lerp(-34,-14,u)+.8*t}deg) rotateZ(${lerp(6,2,u)}deg)`;
 $('dash').style.opacity=Math.min(1,t/.3);
 $('L_base').style.clipPath=`inset(0 ${lerp(88,0,seg(t,.12,.95,HOUSE))}% 0 0 round 12px)`;
 const dof=seg(t,.95,1.9,HOUSE)*(1-seg(t,4.9,5.6,HOUSE));
 $('L_base').style.filter=`blur(${2.2*dof}px)`;
 // cards grow up out of their wells (shape morph, not a fade-in), then breathe on their cues
 const LIFT={kpi2:lift(t,.8,1.3,2.0,2.7)*60, kpi1:lift(t,2.15,2.55,3.3,3.9)*70, alert1:lift(t,3.35,3.8,4.3,5.0)*150,
   payout:lift(t,5.0,5.45,6.3,7)*55, chart:lift(t,2.2,2.6,3.0,3.5)*22};
 for(const [n,t0] of CAS){const e=$('L_'+n);const c=seg(t,t0,t0+.6,LAND);const z=lerp(70,0,c)+(LIFT[n]||0)*(1+.08*after(t,t0+.6));
  const wob=n=='alert1'?Math.sin((t-3.35)*2.2)*4*seg(t,3.35,3.8,HOUSE)*(1-seg(t,4.3,5.0,LAND)):0;
  e.style.transform=`translateZ(${z}px) scale(${lerp(.92,1,c)},${lerp(.25,1,c)}) rotateZ(${wob}deg)`;e.style.opacity=c>0?Math.min(1,c*4):0;
  const l=(LIFT[n]||0)>8;e.style.boxShadow=`0 ${3+z*.35}px ${5+z*.6}px rgba(0,36,75,${.05+Math.min(.22,z/400)})`;
  e.style.filter=`blur(${l?0:2.2*dof}px)`;}
 for(let i=0;i<7;i++){const c=seg(t,.85+i*.1,1.55+i*.1,LAND);const extra=i==6?seg(t,2.3,2.9,LAND)*1.4/11:0;$('bar'+i).style.transform=`scaleY(${c*(1+extra)})`;}
 $('net').textContent=t<2.2?'0':money(20774*seg(t,2.2,3.2,TICK));
 const pv=seg(t,5.05,6.1,HOUSE);const pts=[[4,92],[22,80],[40,84],[58,66],[76,70],[94,52],[112,46],[130,30],[150,14]];
 const n=pv*(pts.length-1);let d='M'+pts[0];let hd=pts[0];for(let i=1;i<pts.length;i++){if(i<=n){d+=' L'+pts[i];hd=pts[i];}else{const f=n-(i-1);if(f>0){hd=[lerp(pts[i-1][0],pts[i][0],f),lerp(pts[i-1][1],pts[i][1],f)];d+=' L'+hd;}break;}}
 $('pline').setAttribute('d',d);$('parea').setAttribute('d',d+` L${hd[0]},108 L4,108 Z`);$('phead').setAttribute('cx',hd[0]);$('phead').setAttribute('cy',hd[1]);
 $('phead').style.opacity=pv>0?1:0;$('ptag').style.transform=`translate(${hd[0]-8}px,${hd[1]+58}px)`;$('ptag').style.opacity=pv>0?1:0;
 $('bal').textContent=money(143680+20774*seg(t,5.05,6.1,TICK));

 // ---------------- hero row: the Total Orders card's shape stretches out into the order row
 const he=$('hero');const m=seg(t,.95,1.9,HOUSE);
 if(m>0&&!bornBox.hero)bornBox.hero=rbox($('L_kpi2'));
 if(bornBox.hero){const [x0,y0,w0,h0]=bornBox.hero;const g=after(t,1.9);
  const W=lerp(w0,820,m),Hh=lerp(h0,128,m),X=lerp(x0,560,m)-5*g,Y=lerp(y0,690,m)-Math.sin(m*Math.PI)*80-3*g;
  const sq=t>2.0&&t<2.13?.97:1;
  setBox(he,X+W*(1-sq)/2,Y+Hh*(1-sq)/2,W*sq,Hh*sq,lerp(8,18,m));he.style.opacity=1;
  $('heroK').style.opacity=1-seg(m,0,.4,SOFT);
  $('heroC').style.opacity=seg(m,.5,.9,SOFT);$('heroC').style.transform=`scale(${W*sq/820})`;}
 // pill: shape and colour morph Awaiting -> Paid (narrows)
 const p=seg(t,2.05,2.4,HOUSE);$('pill').style.width=lerp(200,120,p)+'px';
 $('pillB').style.opacity=p;$('pillA').style.opacity=1-p;

 // ---------------- badges: budded from a real UI shape, ride the orbit, then morph into their sidebar row
 let k=0;const hit={payment:-1,orders:-1};
 for(const id in B){const [a0,D,t0,src,row]=B[id];const e=$(id);const mm=seg(t,t0,t0+.8,HOUSE);
  if(t<t0){e.style.opacity=0;k++;continue;}
  if(!bornBox[id])bornBox[id]=rbox($(src=='pill'?'pill':'L_alert1'));
  const [sx,sy,sw,sh]=bornBox[id];
  const a=a0+ORBIT_W*after(t,t0)*(row=='payment'?1:-1);const O=opos(a);
  // birth morph: source rect -> circle on the orbit (arc out, overshoot 2% like the measured pop)
  const sc=1+.025*Math.sin(seg(t,t0+.55,t0+.95,SOFT)*Math.PI);
  let cx=lerp(sx+sw/2,O[0],mm),cy=lerp(sy+sh/2,O[1],mm)-Math.sin(mm*Math.PI)*70;
  let w=lerp(sw,D,mm)*sc,h=lerp(sh,D,mm)*sc,r=lerp(src=='pill'?10:6,D/2,mm);
  let col=mixc(src=='pill'?'#E7F7EE':'#FDECEE','#FFFFFF',seg(mm,.2,.8,SOFT));let io=seg(mm,.5,.9,SOFT);
  // absorb morph: circle -> the sidebar row's shape, white -> red, logo melts out, row glow takes over
  const fs=FLY0+k*FSTEP;const f=seg(t,fs,fs+.95,LAND);
  if(f>0){const R=rbox($('G_'+row));const ex=R[0]+R[2]/2,ey=R[1]+R[3]/2;
   cx=lerp(cx,ex,f);cy=lerp(cy,ey,f)-Math.sin(f*Math.PI)*90;w=lerp(w,R[2],seg(f,.35,1,SOFT));h=lerp(h,R[3],seg(f,.25,1,SOFT));r=lerp(r,6,seg(f,.3,1,SOFT));
   col=mixc('#FFFFFF','#C8102E',seg(f,.55,.9,SOFT));io*=1-seg(f,.3,.6,SOFT);if(f>.85)hit[row]=Math.max(hit[row],t-(fs+.95*.85));}
  setBox(e,cx-w/2,cy-h/2,w,h,r);e.style.background=col;e.style.opacity=f>0?1-seg(f,.86,1,SOFT):1;
  $(id+'_i').style.opacity=io;$(id+'_i').style.transform=`scale(${lerp(.6,1,io)})`;if($(id+'_dot'))$(id+'_dot').style.opacity=io;
  e.style.boxShadow=`0 ${lerp(6,22,mm)*(1-f)}px ${lerp(14,44,mm)*(1-f)}px rgba(0,36,75,${.25*(1-f)})`;
  k++;}
 for(const s of ['payment','orders']){const ht=hit[s];$('G_'+s).style.opacity=ht<0?0:.9*Math.exp(-ht*1.6)*(1-Math.exp(-ht*30))+(ht<0?0:.12);}

 // ---------------- cursor: anchored at the tip, bowed arc, tip leans into travel, keeps gliding after the click
 const c0=curPos(t),c2=curPos(t-2/30);
 const vx=(c0[0]-c2[0])/2,vy=(c0[1]-c2[1])/2,sp=Math.hypot(vx,vy);
 let lean=0;if(sp>.2){let da=Math.atan2(vy,vx)*180/Math.PI+107.7;da=((da+540)%360)-180;lean=cl(da*Math.min(1,sp/28)*.55,-32,32);}
 const sq=t>1.98&&t<2.12?.89:1;
 $('cur').style.transform=`translate(${c0[0]-4.9}px,${c0[1]-4.9}px) rotate(${lean}deg) scale(${sq})`;
 $('cur').style.opacity=t<1.0||t>3.4?0:1;
 const bt=(t-2.0)*30;$('burst').style.opacity=bt>=0&&bt<8?Math.min(1,(8-bt)/3):0;
 $('burst').style.transform=`translate(${c0[0]}px,${c0[1]}px) scale(${.75+.06*Math.max(0,bt)})`;$('burst').style.transformOrigin='0 0';
}
render(0);
'''
open(H + '/anim.html', 'w').write('<html><head><meta charset="utf-8"><style>%s</style></head><body><div class="frame" id="F" style="background:#F7F8FC">%s</div><script>%s</script></body></html>' % (CSS, body, JS))
print('ok')
