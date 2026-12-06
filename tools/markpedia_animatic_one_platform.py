"""Animatic v2 of the 'one platform' beat (VO 46.07-52.34).
The dashboard is rebuilt from separate layers (tools/markpedia_cut_dashboard.py) in a real 3D plane, so cards lift out of it,
bars grow, numbers tick and badges dissolve into the sidebar. The cursor is anchored at its tip and leans into its arc."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
ns = {'__file__': H + '/make.py'}
exec(open(H + '/make.py').read(), ns)
g = lambda k: ns[k]
LD = '/home/user/mograph/animations/Markpedia/layers/dashboard/'
L = json.load(open(LD + 'layers.json'))
K = 1080 / 3840.0
DX, DY = 420, 210            # dashboard plane position in the frame

def box(b, ox=0, oy=0): return 'left:%.2fpx;top:%.2fpx;width:%.2fpx;height:%.2fpx' % ((b[0] - ox) * K, (b[1] - oy) * K, b[2] * K, b[3] * K)

# ---------------------------------------------------------------- dashboard layers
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
<div id="bal" style="position:absolute;left:9px;top:47px;font:800 16px Inter;color:#0B1B33;letter-spacing:-.4px">$0</div>
<svg style="position:absolute;left:6px;top:80px" width="160" height="110" viewBox="0 0 160 110"><defs><linearGradient id="pf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C8102E" stop-opacity=".25"/><stop offset="1" stop-color="#C8102E" stop-opacity="0"/></linearGradient></defs>
<path id="parea" d="" fill="url(#pf)"/><path id="pline" d="" fill="none" stroke="#C8102E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
<circle id="phead" r="3.4" fill="#fff" stroke="#C8102E" stroke-width="2"/></svg>
<div id="ptag" style="position:absolute;left:0;top:0;font:700 7px Inter;color:#fff;background:#00244B;padding:3px 5px;border-radius:4px;white-space:nowrap">+$20,774</div>'''
    lay += '<div class="lay card3" id="L_%s" style="%s">%s</div>' % (n, box(L[n]), inner)
# sidebar rows that light up when a badge dissolves into them (Orders y 768, Payment y 848 in 3840 space)
for n, y in (('orders', 768), ('payment', 848)):
    lay += '<div class="sbglow" id="G_%s" style="left:%.2fpx;top:%.2fpx;width:%.2fpx;height:%.2fpx"></div>' % (n, 36 * K, (y - 40) * K, 430 * K, 80 * K)
    lay += '<div class="slot" id="S_%s" style="left:%.2fpx;top:%.2fpx"></div>' % (n, 88 * K, y * K)
    lay += '<div class="ripple" id="R_%s" style="left:%.2fpx;top:%.2fpx"></div>' % (n, 88 * K, y * K)

hero = '''<div id="herocard" class="card" style="left:560px;top:690px;width:820px;height:128px;border-radius:18px;display:flex;align-items:center;padding:0 34px;gap:28px;font-size:26px;color:#0B1B33;white-space:nowrap">
<b style="font-size:28px">MKO-24117</b><span class="mut" style="font-weight:600">Nkeng Energy SARL</span><b style="margin-left:auto;font-size:30px">$20,774.20</b>
<span id="pill" style="position:relative;width:200px;height:52px;border-radius:10px;overflow:hidden;font-weight:700;text-align:center;line-height:52px">
<span id="pillA" style="position:absolute;inset:0;background:#FFF4DB;color:#A86E00">Awaiting</span><span id="pillB" style="position:absolute;inset:0;background:#E7F7EE;color:#11834A;opacity:0">Paid</span></span></div>'''

# ---------------------------------------------------------------- background life: ghost cards at depth + particles
ghosts = ''
for i, (n, x, y, w, rot, bl) in enumerate((('alert0', 60, 90, 230, -8, 7), ('status2', 1560, 820, 260, 6, 6), ('kpi3', 1500, 40, 300, 5, 9), ('alert1', 90, 820, 210, 7, 8), ('status0', 860, 930, 220, -4, 10))):
    ghosts += '<div class="ghost" id="gh%d" data-x="%d" data-y="%d" data-r="%d" style="left:%dpx;top:%dpx;width:%dpx;filter:blur(%dpx)"><img src="file://%s%s.png" style="width:100%%;display:block;border-radius:10px"></div>' % (i, x, y, rot, x, y, w, bl, LD, n)
ghosts += '<div class="ghost" id="gh5" data-x="1580" data-y="420" data-r="-6" style="left:1580px;top:420px;width:250px;filter:blur(7px)"><div class="card" style="position:relative;width:250px;height:90px;border-radius:14px;display:flex;align-items:center;gap:12px;padding:0 16px;font:600 15px Inter;color:#0B1B33"><span style="width:44px;height:44px;border-radius:50%;background:#E7F7EE"></span>New inquiry</div></div>'
import random
random.seed(7)
parts = ''.join('<div class="pt" data-x="%d" data-y="%d" data-s="%.2f" data-p="%.2f" style="width:%dpx;height:%dpx"></div>' % (
    random.randint(0, 1920), random.randint(0, 1080), random.uniform(.3, 1), random.uniform(0, 6.28), d, d) for d in [random.choice((4, 5, 6, 8)) for _ in range(34)])
dust = ''.join('<div class="dust" id="d%d_%d"></div>' % (b, j) for b in range(5) for j in range(7))

body = (
    '<div id="bg">' + g('blobs')([(-200, -300, 1000, 900, '#C9D6F2', .95, 150), (1300, 300, 900, 900, '#E3E0F6', .85, 150), (500, 700, 900, 600, '#F3CBD2', .5, 160)]).replace('class="blob"', 'class="blob b"') + parts + '</div>'
    + '<div id="cam" class="layer">'
    + ''.join('<div class="ring" id="ring%d"></div>' % i for i in range(4))
    + '<div id="back" class="layer">%s</div>' % g('tilt')(g('scr')('s4_seller_orders'), 1150, 560, 900, 12, -20, 3, blur=12, tint=.5, shadow=False)
    + '<div id="ghosts" class="layer">%s</div>' % ghosts
    + '<div id="dash" style="position:absolute;left:%dpx;top:%dpx;width:1080px;height:607.5px;transform-style:preserve-3d"><div id="dashin" style="position:absolute;inset:0;transform-style:preserve-3d">%s</div></div>' % (DX, DY, lay)
    + '<div id="hero" class="layer">%s</div>' % hero
    + '<div class="layer" id="badges">'
    + '<div id="b1" class="bd">%s</div>' % g('logo')(g('WECHATPAY'), 420, 250, 142, dot=True)
    + '<div id="b2" class="bd">%s</div>' % g('logo')(g('ALIPAY'), 300, 470, 126)
    + '<div id="b3" class="bd">%s</div>' % g('badge')('<div style="width:98px">%s</div>' % g('UNIONPAY'), 420, 690, 142)
    + '<div id="b4" class="bd">%s</div>' % g('badge')('<div style="width:128px">%s</div>' % g('container3d')('red', .46), 1530, 290, 168)
    + '<div id="b5" class="bd">%s</div>' % g('badge')('<div style="width:96px">%s</div>' % g('parcel3d')(.48), 1610, 560, 132)
    + dust + '</div>'
    + '</div>'
    + '<div id="ui" class="layer"><div id="burst" class="layer" style="opacity:0">%s</div><div id="cur">%s</div></div>' % (g('burst')(0, 0, 30, 52).replace('left:-80px;top:-80px', 'left:-80px;top:-80px'), g('CURSOR') % (0, 0, 54)))

CSS = g('CSS') + '''
.layer{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:960px 540px}
.lay{position:absolute;transform-origin:50% 50%;backface-visibility:hidden}
.card3{border-radius:8px;box-shadow:0 1px 2px rgba(0,36,75,.06)}
.card3 img{border-radius:8px}
.bar{position:absolute;transform-origin:50% 100%}
.sbglow{position:absolute;border-radius:6px;background:linear-gradient(90deg,rgba(200,16,46,.95),rgba(200,16,46,.55));opacity:0;mix-blend-mode:screen}
.slot,.ripple{position:absolute;width:0;height:0}
.ripple{border-radius:50%;border:2px solid #fff;opacity:0}
.ghost{position:absolute;opacity:.55}
.pt{position:absolute;border-radius:50%;background:#00244B;opacity:.12}
.dust{position:absolute;width:9px;height:9px;margin:-4.5px;border-radius:50%;opacity:0}
.ring{position:absolute;left:960px;top:560px;border-radius:50%;border:2px solid #00244B;opacity:0}
#cur{position:absolute;left:0;top:0;width:54px;transform-origin:4.9px 4.9px}#cur svg{position:absolute;left:0;top:0}
#burst svg{left:-80px!important;top:-80px!important}
'''

JS = r'''
function bez(o,i){const x1=o,x2=1-i;return function(t){if(t<=0)return 0;if(t>=1)return 1;let lo=0,hi=1,u=t;
 for(let k=0;k<40;k++){u=(lo+hi)/2;const x=3*(1-u)*(1-u)*u*x1+3*(1-u)*u*u*x2+u*u*u;if(x<t)lo=u;else hi=u;}return 3*(1-u)*u*u+u*u*u;}}
const HOUSE=bez(.75,.90), LAND=bez(.77,.95), PUSH=bez(.74,.74), CURV=bez(.70,.86), EXIT=bez(.55,.05), TICK=bez(.4,.9);
const seg=(t,a,b,f)=>f(Math.min(1,Math.max(0,(t-a)/(b-a)))), lerp=(a,b,u)=>a+(b-a)*u, cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const POP=[36,74,103,122,135,140,142,139,141,142].map(d=>d/142);
function pop(t,t0){const f=(t-t0)*30;if(f<0)return 0;if(f>=POP.length-1)return 1;const k=Math.floor(f);return lerp(POP[k],POP[k+1],f-k);}
const $=id=>document.getElementById(id);
let S=1;                                    // camera scale, set each frame
const loc=p=>[(p[0]-960)/S+960,(p[1]-540)/S+540];   // screen -> camera-local
function ctr(el){const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}
const money=v=>'$'+Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');

// layer cascade: [name, start time, lift-in from z]
const CAS=[['kpi0',.30],['kpi1',.43],['kpi2',.56],['kpi3',.69],['status0',.62],['status1',.68],['status2',.75],['status3',.82],['status4',.89],['chart',.55],['stock',.70],['payout',.85],['alert0',.95],['alert1',1.05]];
const BV=[4,6,5,9,12,8,11];
const B={b1:[420,250,2.10,'payment'],b2:[300,470,2.23,'payment'],b3:[420,690,2.36,'payment'],b4:[1530,290,3.45,'orders'],b5:[1610,560,3.62,'orders']};
const FLY0=4.9, FSTEP=0.067;

function lift(t,a,b,c,d){return seg(t,a,b,HOUSE)*(1-seg(t,c,d,LAND));}     // rise a->b, hold, settle c->d

function curPos(t){
 const P0=[1830,1130], T=ctr($('pill')); T[0]-=18; T[1]+=4;                 // tip lands just inside the pill's left half
 if(t<1.0)return P0;
 if(t<1.95){const u=seg(t,1.0,1.95,CURV);const m=[(P0[0]+T[0])/2,(P0[1]+T[1])/2];const dx=T[0]-P0[0],dy=T[1]-P0[1],L=Math.hypot(dx,dy);
  const C=[m[0]-dy/L*170,m[1]+dx/L*170];                                       // arc control point, bowed to one side
  return [(1-u)*(1-u)*P0[0]+2*(1-u)*u*C[0]+u*u*T[0],(1-u)*(1-u)*P0[1]+2*(1-u)*u*C[1]+u*u*T[1]];}
 if(t<4.3)return [T[0]+Math.sin((t-1.95)*1.3)*3,T[1]+Math.sin((t-1.95)*1.7)*2];
 const u=seg(t,4.3,5.1,EXIT);const E=[2050,760];const C=[T[0]+260,T[1]+120];
 return [(1-u)*(1-u)*T[0]+2*(1-u)*u*C[0]+u*u*E[0],(1-u)*(1-u)*T[1]+2*(1-u)*u*C[1]+u*u*E[1]];
}

function render(t){
 // ---------------- background: blobs, particles, ghost cards (each at its own depth / speed)
 document.querySelectorAll('.b').forEach((b,i)=>{b.style.transform=`translate(${Math.sin(t*.55+i*2)*90+t*(i%2?-34:40)}px,${Math.cos(t*.45+i)*60}px)`;});
 document.querySelectorAll('.pt').forEach(p=>{const s=+p.dataset.s,ph=+p.dataset.p;
  p.style.transform=`translate(${+p.dataset.x+Math.sin(t*.6+ph)*20*s-t*14*s}px,${+p.dataset.y-t*26*s}px)`;p.style.opacity=(.06+.10*s)*(.6+.4*Math.sin(t*2+ph));});
 for(let i=0;i<6;i++){const e=$('gh'+i),r=+e.dataset.r;e.style.transform=`translate(${Math.sin(t*.4+i)*26-t*(8+i*3)}px,${Math.cos(t*.35+i*1.7)*20-t*(6+i*2)}px) rotate(${r+Math.sin(t*.3+i)*3}deg)`;}
 $('back').style.transform=`translate(${lerp(200,0,seg(t,0,1.6,HOUSE))-t*10}px,${-t*6}px)`;

 // ---------------- camera: constant slow push, then a push-in on "one platform"
 S=1+0.0015*30*t*0.55+0.05*seg(t,4.9,6.27,PUSH);
 $('cam').style.transform=`scale(${S})`;
 $('ghosts').style.transform=`scale(${1-(S-1)*.5})`;     // background layer pushes at half the speed: parallax

 // ---------------- dashboard plane arrives tilted (house ease 75/90)
 const u=seg(t,0,1.2,HOUSE);
 $('dash').style.transform=`perspective(2600px) translateY(${lerp(260,0,u)}px) rotateX(${lerp(34,14,u)}deg) rotateY(${lerp(-34,-14,u)}deg) rotateZ(${lerp(6,2,u)}deg)`;
 $('dash').style.opacity=Math.min(1,t/.35);
 const dof=seg(t,.85,1.85,HOUSE)*(1-seg(t,4.9,5.6,HOUSE));          // depth of field while the hero row is in front
 $('L_base').style.filter=`blur(${2.4*dof}px)`;

 // ---------------- layers: cascade in, then lift out on cues
 const LIFT={kpi2:lift(t,.80,1.30,1.9,2.5)*70,                       // 'Total Orders' rises, the hero row comes out of it
   kpi1:lift(t,2.15,2.55,3.4,3.9)*80,                                // 'Net Profit' rises while it ticks
   alert1:lift(t,3.45,3.95,4.55,5.05)*190,                           // logistics: an alert floats out of Stock Alerts
   payout:lift(t,5.05,5.5,5.95,6.27)*60, chart:lift(t,2.2,2.6,3.0,3.5)*25};
 for(const [n,t0] of CAS){const e=$('L_'+n);const c=seg(t,t0,t0+.55,LAND);const z=lerp(160,0,c)+(LIFT[n]||0);
  const wob=n=='alert1'?Math.sin((t-3.45)*2.2)*4*seg(t,3.45,3.9,HOUSE)*(1-seg(t,4.55,5.05,LAND)):0;
  e.style.transform=`translateZ(${z}px) rotateZ(${wob}deg) rotateX(${-wob*.6}deg)`;e.style.opacity=c>0?Math.min(1,c*2.2):0;
  const l=(LIFT[n]||0)>8;e.style.boxShadow=`0 ${4+z*.35}px ${6+z*.6}px rgba(0,36,75,${.06+Math.min(.22,z/400)})`;
  e.style.filter=`blur(${l?0:2.4*dof}px)`;}
 // bars grow (stagger 3 frames), then 'Sun' jumps when the order is paid
 for(let i=0;i<7;i++){const c=seg(t,.75+i*.1,1.45+i*.1,LAND);const extra=i==6?seg(t,2.3,2.9,LAND)*1.4/11:0;
  $('bar'+i).style.transform=`scaleY(${c*(1+extra)})`;}
 // Net Profit ticks once the order is paid
 $('net').textContent=t<2.2?'0':money(20774*seg(t,2.2,3.2,TICK));
 // payout: line chart builds with the value tag riding the head, balance ticks
 const pv=seg(t,5.05,6.1,HOUSE);const pts=[[4,92],[22,80],[40,84],[58,66],[76,70],[94,52],[112,46],[130,30],[150,14]];
 const n=pv*(pts.length-1);let d='M'+pts[0];let hd=pts[0];for(let i=1;i<pts.length;i++){if(i<=n){d+=' L'+pts[i];hd=pts[i];}else{const f=n-(i-1);if(f>0){hd=[lerp(pts[i-1][0],pts[i][0],f),lerp(pts[i-1][1],pts[i][1],f)];d+=' L'+hd;}break;}}
 $('pline').setAttribute('d',d);$('parea').setAttribute('d',d+` L${hd[0]},108 L4,108 Z`);$('phead').setAttribute('cx',hd[0]);$('phead').setAttribute('cy',hd[1]);
 $('phead').style.opacity=pv>0&&pv<1.01?1:0;$('ptag').style.transform=`translate(${6+hd[0]-14}px,${80+hd[1]-22}px)`;$('ptag').style.opacity=pv>0?1:0;
 $('bal').textContent=money(143680+20774*seg(t,5.05,6.1,TICK));

 // ---------------- hero row floats out of the 'Total Orders' card to the front
 const h=seg(t,.95,1.95,HOUSE);
 const k2=loc(ctr($('L_kpi2'))),hf=[970,754];
 const hx=lerp(k2[0]-hf[0],0,h),hy=lerp(k2[1]-hf[1],0,h)-Math.sin(h*Math.PI)*70;
 $('hero').style.transformOrigin=`${hf[0]}px ${hf[1]}px`;
 $('hero').style.transform=`translate(${hx}px,${hy}px) scale(${lerp(.28,1,h)}) rotate(${lerp(-4,0,h)}deg)`;$('hero').style.opacity=h>0?Math.min(1,h*4):0;
 $('herocard').style.transform=t>2.0&&t<2.13?'scale(.97)':'scale(1)';
 const p=seg(t,2.05,2.35,HOUSE);$('pillB').style.opacity=p;$('pillB').style.transform=`translateY(${lerp(30,0,p)}px)`;$('pillA').style.transform=`translateY(${lerp(0,-30,p)}px)`;

 // ---------------- badges: pop on their word, drift, then arc into their sidebar row and dissolve into it
 let k=0;const hit={payment:-1,orders:-1};
 for(const id in B){const [x,y,t0,slot]=B[id];const sc=pop(t,t0);const a=FLY0+k*FSTEP;const f=seg(t,a,a+.95,LAND);
  const ang=(t-t0)*.06,ox=Math.cos(ang+k)*12*(t>t0),oy=Math.sin(ang+k)*12*(t>t0);
  const T=loc(ctr($('S_'+slot)));const dx=lerp(0,T[0]-x-ox,f),dy=lerp(0,T[1]-y-oy,f)-Math.sin(f*Math.PI)*90;
  const dis=seg(f,.62,1,x=>x);                                        // dissolve phase
  const e=$(id);e.style.transformOrigin=`${x}px ${y}px`;
  e.style.transform=`translate(${ox+dx}px,${oy+dy}px) scale(${sc*lerp(1,.42,f)*lerp(1,.35,dis)}) rotate(${Math.sin(f*Math.PI)*-10}deg)`;
  e.style.filter=`blur(${dis*9}px) brightness(${1+dis*.5})`;e.style.opacity=sc>0?1-dis:0;
  // dust: 7 specks shed from the badge, sucked into the row
  for(let j=0;j<7;j++){const q=$('d'+k+'_'+j);const ps=seg(f,.5+j*.03,1,x=>x);
   const sx=x+ox+lerp(0,T[0]-x-ox,.55)+Math.cos(j*0.9+k)*60,sy=y+oy+lerp(0,T[1]-y-oy,.55)-60+Math.sin(j*1.3+k)*50;
   q.style.left=lerp(sx,T[0],ps*ps)+'px';q.style.top=lerp(sy,T[1],ps*ps)+'px';q.style.background=j%2?'#C8102E':'#fff';
   q.style.opacity=ps>0&&ps<1?Math.sin(ps*Math.PI)*.9:0;q.style.transform=`scale(${1-ps*.6})`;}
  if(f>=.9)hit[slot]=Math.max(hit[slot],t-(a+.95*.9));k++;}
 for(const s of ['payment','orders']){const ht=hit[s];const gl=ht<0?0:Math.exp(-ht*3.2)*(1-Math.exp(-ht*40));
  $('G_'+s).style.opacity=gl*.85;
  const r=$('R_'+s);const rv=ht<0?0:cl(ht/.5,0,1);const R=lerp(4,60,bez(.3,.9)(rv));
  r.style.width=r.style.height=2*R+'px';r.style.marginLeft=r.style.marginTop=-R+'px';r.style.opacity=ht<0||rv>=1?0:(1-rv)*.9;}

 // ---------------- sonar rings from the centre on each pop group
 [2.1,3.45,4.9,5.9].forEach((t0,i)=>{const r=$('ring'+i);const v=seg(t,t0,t0+1.6,bez(.3,.9));const R=lerp(200,900,v);
  r.style.width=r.style.height=2*R+'px';r.style.marginLeft=r.style.marginTop=-R+'px';r.style.opacity=t>=t0?(1-v)*.22:0;});

 // ---------------- cursor: anchor at the tip, follows a bowed arc, leans its tip into the direction of travel
 const c0=curPos(t),c1=curPos(t-1/30),c2=curPos(t-2/30);
 const vx=(c0[0]-c2[0])/2,vy=(c0[1]-c2[1])/2,sp=Math.hypot(vx,vy);
 let lean=0;if(sp>.5){let da=Math.atan2(vy,vx)*180/Math.PI-(-107.7);da=((da+540)%360)-180;lean=cl(da*Math.min(1,sp/28)*.55,-32,32);}
 const sq=t>1.98&&t<2.12?.89:1;
 $('cur').style.transform=`translate(${c0[0]-4.9}px,${c0[1]-4.9}px) rotate(${lean}deg) scale(${sq})`;
 $('cur').style.opacity=t<1.0||t>5.1?0:1;
 const bt=(t-2.0)*30;$('burst').style.opacity=bt>=0&&bt<8?Math.min(1,(8-bt)/3):0;
 $('burst').style.transform=`translate(${c0[0]}px,${c0[1]}px) scale(${.75+.06*Math.max(0,bt)})`;$('burst').style.transformOrigin='0 0';
}
render(0);
'''
open(H + '/anim.html', 'w').write('<html><head><meta charset="utf-8"><style>%s</style></head><body><div class="frame" id="F" style="background:#F5F6FA">%s</div><script>%s</script></body></html>' % (CSS, body, JS))
print('ok')
