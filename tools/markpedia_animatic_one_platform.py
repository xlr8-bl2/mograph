"""Animatic of the 'one platform' beat (VO 46.07-52.34) with the measured eases. Writes anim.html; anim.js renders the frames."""
import os
H = os.path.dirname(os.path.abspath(__file__))
ns = {'__file__': H + '/make.py'}
exec(open(H + '/make.py').read(), ns)
g = lambda k: ns[k]
scr, badge, logo = g('scr'), g('badge'), g('logo')

def el(id_, html):  # wrapper the JS animates; html is positioned absolutely inside a full-frame layer
    return '<div id="%s" class="layer">%s</div>' % (id_, html)

hero = '''<div class="card" style="left:560px;top:690px;width:820px;height:128px;border-radius:18px;display:flex;align-items:center;padding:0 34px;gap:28px;font-size:26px;color:#0B1B33;white-space:nowrap">
<b style="font-size:28px">MKO-24117</b><span class="mut" style="font-weight:600">Nkeng Energy SARL</span><b style="margin-left:auto;font-size:30px">$20,774.20</b>
<span id="pill" style="position:relative;width:170px;height:52px;border-radius:10px;overflow:hidden;font-weight:700;text-align:center;line-height:52px">
<span id="pillA" style="position:absolute;inset:0;background:#FFF4DB;color:#A86E00">Awaiting</span><span id="pillB" style="position:absolute;inset:0;background:#E7F7EE;color:#11834A;opacity:0">Paid</span></span></div>'''

rings = ''.join('<div class="ring" id="ring%d" style="position:absolute;left:960px;top:560px;width:0;height:0;border-radius:50%%;border:2px solid #00244B;opacity:0"></div>' % i for i in range(4))

body = (
    '<div id="bg">' + g('blobs')([(-200, -300, 1000, 900, '#C9D6F2', .95, 150), (1300, 300, 900, 900, '#E3E0F6', .85, 150), (500, 700, 900, 600, '#F3CBD2', .5, 160)]).replace('class="blob"', 'class="blob b"') + '</div>'
    + '<div id="cam" class="layer">'
    + rings
    + el('back', g('tilt')(scr('s4_seller_orders'), 1150, 560, 900, 12, -20, 3, blur=12, tint=.5, shadow=False))
    + el('dash', '<div id="dashin" style="position:absolute;left:420px;top:210px;width:1080px;height:607.5px"><img src="%s" style="width:100%%;height:100%%;border-radius:18px;box-shadow:0 60px 120px -30px rgba(0,36,75,.35),0 12px 30px -10px rgba(0,36,75,.2)"><div class="tint" id="dtint" style="opacity:0"></div><div id="dpulse" style="position:absolute;left:0;top:0;width:150px;height:100%%;border-radius:18px 0 0 18px;background:#C8102E;opacity:0"></div></div>' % scr('s4_seller_dashboard'))
    + el('hero', hero)
    + el('b1', logo(g('WECHATPAY'), 420, 250, 142, dot=True))
    + el('b2', logo(g('ALIPAY'), 300, 470, 126))
    + el('b3', badge('<div style="width:98px">%s</div>' % g('UNIONPAY'), 420, 690, 142))
    + el('b4', badge('<div style="width:128px">%s</div>' % g('container3d')('red', .46), 1530, 290, 168))
    + el('b5', badge('<div style="width:96px">%s</div>' % g('parcel3d')(.48), 1610, 560, 132))
    + '<div id="burst" class="layer" style="opacity:0">%s</div>' % g('burst')(1230, 770, 34, 56)
    + el('cur', g('CURSOR') % (0, 0, 54))
    + '</div>')

CSS = g('CSS') + '''.layer{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:960px 540px}
#cam{will-change:transform}#cur svg{position:absolute;left:0;top:0}'''

JS = r'''
// AE temporal ease -> CSS-style cubic bezier: out-influence o (leaving key), in-influence i (arriving key)
function bez(o,i){const x1=o,y1=0,x2=1-i,y2=1;return function(t){if(t<=0)return 0;if(t>=1)return 1;let lo=0,hi=1,u=t;
 for(let k=0;k<40;k++){u=(lo+hi)/2;const x=3*(1-u)*(1-u)*u*x1+3*(1-u)*u*u*x2+u*u*u;if(x<t)lo=u;else hi=u;}
 return 3*(1-u)*(1-u)*u*y1+3*(1-u)*u*u*y2+u*u*u;}}
const HOUSE=bez(.75,.90), WHIP=bez(.62,.29), LAND=bez(.77,.95), PUSH=bez(.74,.74);
function seg(t,a,b,f){return f(Math.min(1,Math.max(0,(t-a)/(b-a))));}
function lerp(a,b,u){return a+(b-a)*u;}
// measured badge pop (Zeda): diameter 36,74,103,122,135,140,142,139 then settle 142 (frames at 30fps)
const POP=[36,74,103,122,135,140,142,139,141,142].map(d=>d/142);
function pop(t,t0){const f=(t-t0)*30;if(f<0)return 0;if(f>=POP.length-1)return 1;const k=Math.floor(f),r=f-k;return lerp(POP[k],POP[k+1],r);}
const $=id=>document.getElementById(id);
const B={b1:[420,250,2.10],b2:[300,470,2.23],b3:[420,690,2.36],b4:[1530,290,3.45],b5:[1610,560,3.62]};
const SIDE={b1:[520,330],b2:[515,420],b3:[510,520],b4:[505,610],b5:[500,700]}; // dashboard sidebar slots
function render(t){
 // background blobs: independent slow drift (30-60 px/s)
 document.querySelectorAll('.b').forEach((b,i)=>{b.style.transform=`translate(${Math.sin(t*.5+i*2)*60+t*(i%2?-18:22)}px,${Math.cos(t*.4+i)*40}px)`;});
 // camera: constant slow push (+0.15%/frame) plus a final push-in on "one platform"
 const s=1+0.0015*30*t*0.55 + 0.05*seg(t,4.9,6.27,PUSH);
 $('cam').style.transform=`scale(${s})`;
 // dashboard: arrives tilted (house ease 75/90 over 1.2 s)
 const u=seg(t,0,1.2,HOUSE);
 $('dash').style.transform=`perspective(2600px) translateY(${lerp(260,0,u)}px) rotateX(${lerp(34,14,u)}deg) rotateY(${lerp(-34,-14,u)}deg) rotateZ(${lerp(6,2,u)}deg)`;
 $('dash').style.opacity=Math.min(1,t/0.35);
 $('back').style.transform=`translateX(${lerp(200,0,seg(t,0,1.6,HOUSE))}px)`;
 // "order management": hero row is pulled out of the dashboard toward camera, dashboard goes soft (DOF + tint)
 const h=seg(t,0.85,1.85,HOUSE);
 $('hero').style.transform=`translateY(${lerp(-120,0,h)}px) scale(${lerp(.86,1,h)})`;$('hero').style.opacity=h>0?Math.min(1,h*3):0;
 const dof=seg(t,0.85,1.85,HOUSE)*(1-seg(t,4.9,5.6,HOUSE));
 $('dash').style.filter=`blur(${2.5*dof}px)`;$('dtint').style.opacity=.2*dof;
 // cursor: follow-cam glide (lean into travel), lands, click squash 89% at 2.0 s
 const c=seg(t,1.0,1.95,bez(.70,.86));
 const cx=lerp(1700,1222,c),cy=lerp(1020,762,c)+Math.sin(c*Math.PI)*-40;
 const sq=t>1.98&&t<2.12?.89:1;
 $('cur').style.transform=`translate(${cx}px,${cy}px) rotate(${(1-c)*-8}deg) scale(${sq})`;$('cur').style.opacity=1-seg(t,4.6,4.9,HOUSE);
 const bt=(t-2.0)*30;$('burst').style.opacity=bt>=0&&bt<8?1:0;$('burst').style.transform=`translate(${bt>0?0:0}px,0) scale(${0.8+0.05*Math.max(0,bt)})`;$('burst').style.transformOrigin='1230px 770px';
 $('hero').querySelector('.card').style.transform=t>2.0&&t<2.13?'scale(.97)':'scale(1)';
 const p=seg(t,2.05,2.35,HOUSE);$('pillB').style.opacity=p;$('pillB').style.transform=`translateY(${lerp(30,0,p)}px)`;$('pillA').style.transform=`translateY(${lerp(0,-30,p)}px)`;
 // badges pop on their words, orbit-drift, then fly into the sidebar on "together in one platform"
 let k=0;for(const id in B){const [x,y,t0]=B[id];const sc=pop(t,t0);const f=seg(t,4.9+k*0.067,5.85+k*0.067,LAND);
  const ang=(t-t0)*0.06;const ox=Math.cos(ang+k)*12*(t>t0),oy=Math.sin(ang+k)*12*(t>t0);
  const [sx,sy]=SIDE[id];const dx=lerp(0,sx-x,f),dy=lerp(0,sy-y,f)-Math.sin(f*Math.PI)*60;
  const e=$(id);e.style.transformOrigin=`${x}px ${y}px`;e.style.transform=`translate(${ox+dx}px,${oy+dy}px) scale(${sc*lerp(1,.28,f)})`;e.style.opacity=sc>0?(1-seg(t,5.7+k*0.067,5.95+k*0.067,HOUSE)):0;k++;}
 // sonar rings: one per pop group, expanding from centre
 [[2.1],[3.45],[4.9],[5.9]].forEach(([t0],i)=>{const r=$('ring'+i);const v=seg(t,t0,t0+1.6,bez(.3,.9));const R=lerp(200,900,v);
  r.style.width=r.style.height=2*R+'px';r.style.marginLeft=r.style.marginTop=-R+'px';r.style.opacity=t>=t0?(1-v)*.25:0;});
 // arrival pulse on the dashboard sidebar
 const pu=seg(t,5.6,6.2,HOUSE);$('dpulse').style.opacity=Math.sin(pu*Math.PI)*.18;
}
render(0);
'''
open(H + '/anim.html', 'w').write('<html><head><meta charset="utf-8"><style>%s</style></head><body><div class="frame" id="F" style="background:#F5F6FA">%s</div><script>%s</script></body></html>' % (CSS, body, JS))
print('ok')
