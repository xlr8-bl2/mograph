"""Style frames v2: Sogage/Zeda treatment applied to Markpedia (real logos, 3D objects, photos in shapes, DOF, tilted real UI)."""
import json, math, os
# Paths: SP is a scratch folder holding sv/make.py (Africa outline), pack/ (context pack) and stock/big/NN.jpg (placeholder photos, see
# animations/Markpedia/samples_v2/CREDITS.md). Output frames.html is screenshotted per #id with Playwright.
H = os.environ.get('SF_OUT', os.path.dirname(os.path.abspath(__file__)))
SP = os.environ.get('SF_SCRATCH', os.path.dirname(H))
SCR = '/home/user/mograph/animations/Markpedia/screens/'
BIG = SP + '/stock/big/'
src = open(SP + '/sv/make.py').read()
exec(src[:src.index('# ---------------------------------------------------------------- line icons')])
icon = open(SP + '/pack/brand/markpedia_icon.svg').read()
NAVY, RED, LRED, PB, LB = '#00244B', '#C8102E', '#B60022', '#C9D6F2', '#8FA6D8'

def img(k): return 'file://' + BIG + '%02d.jpg' % k
def scr(n): return 'file://' + SCR + n + '.png'

# ------------------------------------------------------------------ real brand marks (stand-ins drawn to the official shapes; swap for the official files)
WECHAT = '''<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="#07C160"/>
<path d="M40 22c-15.5 0-28 10.4-28 23.3 0 7.3 4 13.8 10.3 18.1L19.8 71l9-4.6c3.4 1 7.1 1.6 11 1.6 1 0 2-.05 3-.13-.6-2-1-4.1-1-6.3 0-12.3 11.9-22.2 26.6-22.2h1.4C66.6 29.4 54.4 22 40 22z" fill="#fff"/>
<circle cx="30.5" cy="39" r="3.6" fill="#07C160"/><circle cx="49.5" cy="39" r="3.6" fill="#07C160"/>
<path d="M69.4 41.4c-12.4 0-22.4 8.4-22.4 18.7s10 18.7 22.4 18.7c2.9 0 5.7-.5 8.3-1.3l7.4 3.9-2-6.4c5.2-3.4 8.6-8.8 8.6-14.9 0-10.3-10-18.7-22.3-18.7z" fill="#fff"/>
<circle cx="62" cy="55.5" r="2.9" fill="#07C160"/><circle cx="77" cy="55.5" r="2.9" fill="#07C160"/></svg>'''
WECHATPAY = '''<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="#07C160"/>
<path d="M20 52l17 13c2 1.5 4.6 1.5 6.6 0L82 33" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M20 52l17 13" fill="none" stroke="#e8fff1" stroke-width="9" stroke-linecap="round"/></svg>'''
ALIPAY = '''<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="#1677FF"/>
<text x="50" y="71" fill="#fff" font-size="60" font-weight="700" text-anchor="middle" font-family="Noto Sans CJK SC, Noto Sans SC, WenQuanYi Zen Hei, sans-serif">支</text></svg>'''
UNIONPAY = '''<svg viewBox="0 0 120 76"><rect x="6" y="2" width="44" height="72" rx="7" fill="#E21836" transform="skewX(-12)"/>
<rect x="40" y="2" width="44" height="72" rx="7" fill="#00447C" transform="skewX(-12)"/>
<rect x="74" y="2" width="44" height="72" rx="7" fill="#007B84" transform="skewX(-12)"/>
<text x="62" y="47" fill="#fff" font-size="15" font-weight="800" text-anchor="middle" font-family="Inter" font-style="italic">UnionPay</text></svg>'''

# ------------------------------------------------------------------ glossy 3D objects (SVG, isometric, lit from top-left)
def iso(W, D, Hh, ox, oy):
    r, l, u = (0.866, -0.5), (-0.866, -0.5), (0, -1)
    P = lambda a, b, c: (ox + a * r[0] + b * l[0], oy + a * r[1] + b * l[1] - c)
    return P

def container3d(col='red', s=1.0):
    C = {'red': ('#F0566C', '#D21F38', '#9E0C22', '#7E0819'), 'navy': ('#3B6AA8', '#1B4A86', '#0B2C58', '#061E40')}[col]
    W, D, Hh = 170, 64, 70
    P = iso(W, D, Hh, 110, 205)
    pt = lambda *ps: ' '.join('%.1f,%.1f' % P(*p) for p in ps)
    ribs = ''.join('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="2.2"/><line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="rgba(255,255,255,.28)" stroke-width="1.2"/>' % (
        *P(k, 0, 4), *P(k, 0, Hh - 4), C[3], *P(k + 2.6, 0, 4), *P(k + 2.6, 0, Hh - 4)) for k in range(10, W - 4, 11))
    doors = ''.join('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="2"/>' % (*P(0, b, 5), *P(0, b, Hh - 5), C[3]) for b in (16, 32, 48))
    bars = ''.join('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#cfd6df" stroke-width="2.4" stroke-linecap="round"/>' % (*P(0, b, 10), *P(0, b, Hh - 10)) for b in (10, 26, 40, 56))
    return '''<svg viewBox="0 0 300 250" style="width:%dpx"><defs>
<linearGradient id="cR%s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>
<linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".45" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="sh"><stop offset="0" stop-color="#00244B" stop-opacity=".35"/><stop offset="1" stop-color="#00244B" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="150" cy="214" rx="120" ry="24" fill="url(#sh)"/>
<polygon points="%s" fill="url(#cR%s)"/>%s
<polygon points="%s" fill="%s"/>%s%s
<polygon points="%s" fill="%s"/>
<polygon points="%s" fill="url(#gl)"/>
<polyline points="%s" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.6"/>
</svg>''' % (int(280 * s), col, C[1], C[2], pt((0, 0, 0), (W, 0, 0), (W, 0, Hh), (0, 0, Hh)), col, ribs,
            pt((0, 0, 0), (0, D, 0), (0, D, Hh), (0, 0, Hh)), C[3], doors, bars,
            pt((0, 0, Hh), (W, 0, Hh), (W, D, Hh), (0, D, Hh)), C[0],
            pt((0, 0, 0), (W, 0, 0), (W, 0, Hh), (0, 0, Hh)),
            pt((0, D, Hh), (0, 0, Hh), (W, 0, Hh)))

def parcel3d(s=1.0):
    W, D, Hh = 92, 92, 70
    P = iso(W, D, Hh, 110, 168)
    pt = lambda *ps: ' '.join('%.1f,%.1f' % P(*p) for p in ps)
    return '''<svg viewBox="0 0 220 200" style="width:%dpx"><defs><radialGradient id="psh"><stop offset="0" stop-color="#00244B" stop-opacity=".32"/><stop offset="1" stop-color="#00244B" stop-opacity="0"/></radialGradient>
<linearGradient id="pr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D9A462"/><stop offset="1" stop-color="#B9823F"/></linearGradient></defs>
<ellipse cx="110" cy="172" rx="90" ry="20" fill="url(#psh)"/>
<polygon points="%s" fill="url(#pr)"/><polygon points="%s" fill="#A06C31"/><polygon points="%s" fill="#EBC48A"/>
<polygon points="%s" fill="#C8102E" opacity=".92"/><polygon points="%s" fill="#A50D24" opacity=".92"/>
<polyline points="%s" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.5"/></svg>''' % (
        int(200 * s), pt((0, 0, 0), (W, 0, 0), (W, 0, Hh), (0, 0, Hh)), pt((0, 0, 0), (0, D, 0), (0, D, Hh), (0, 0, Hh)),
        pt((0, 0, Hh), (W, 0, Hh), (W, D, Hh), (0, D, Hh)),
        pt((W / 2 - 9, 0, Hh), (W / 2 + 9, 0, Hh), (W / 2 + 9, D, Hh), (W / 2 - 9, D, Hh)),
        pt((W / 2 - 9, 0, 0), (W / 2 + 9, 0, 0), (W / 2 + 9, 0, Hh), (W / 2 - 9, 0, Hh)),
        pt((0, D, Hh), (0, 0, Hh), (W, 0, Hh)))

SHIELD = '''<svg viewBox="0 0 120 130" style="width:%dpx"><defs>
<linearGradient id="s1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F24A62"/><stop offset=".55" stop-color="#C8102E"/><stop offset="1" stop-color="#8A0A1E"/></linearGradient>
<linearGradient id="s2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0233F"/><stop offset="1" stop-color="#A00C23"/></linearGradient>
<linearGradient id="s3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="ds" x="-20%%" y="-20%%" width="140%%" height="140%%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#5a0010" flood-opacity=".45"/></filter></defs>
<g filter="url(#ds)"><path d="M60 6l46 16v36c0 30-20 54-46 66C34 112 14 88 14 58V22z" fill="url(#s1)"/>
<path d="M60 16l37 13v29c0 24-16 44-37 54-21-10-37-30-37-54V29z" fill="url(#s2)"/>
<path d="M60 16l37 13v14C80 50 40 50 23 43V29z" fill="url(#s3)" opacity=".55"/>
<path d="M40 64l14 13 27-30" fill="none" stroke="#5c0012" stroke-opacity=".35" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 3)"/>
<path d="M40 64l14 13 27-30" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></g></svg>'''

COIN = '''<svg viewBox="0 0 120 120" style="width:%dpx"><defs>
<linearGradient id="c1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE38A"/><stop offset=".5" stop-color="#F3B829"/><stop offset="1" stop-color="#C98A06"/></linearGradient>
<linearGradient id="c2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7C843"/><stop offset="1" stop-color="#D79B0E"/></linearGradient></defs>
<ellipse cx="60" cy="68" rx="44" ry="44" fill="#A86E00"/><rect x="16" y="60" width="88" height="8" fill="#A86E00"/>
<circle cx="60" cy="60" r="44" fill="url(#c1)"/><circle cx="60" cy="60" r="35" fill="url(#c2)"/>
<text x="60" y="78" text-anchor="middle" font-family="Inter" font-weight="800" font-size="48" fill="#A86E00" opacity=".55" transform="translate(1.5 2)">%s</text>
<text x="60" y="78" text-anchor="middle" font-family="Inter" font-weight="800" font-size="48" fill="#FFF3C4">%s</text>
<path d="M30 40c8-14 30-20 46-10" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round"/></svg>'''

def badge(inner, x, y, d=142, extra='', cls=''):
    return '<div class="badge %s" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;%s">%s</div>' % (cls, x - d // 2, y - d // 2, d, d, extra, inner)

def logo(svg, x, y, d=120, pad=.22, dot=False, extra=''):
    s = int(d * (1 - 2 * pad))
    return badge('<div style="width:%dpx;height:%dpx">%s</div>%s' % (s, s, svg, '<i class="dot"></i>' if dot else ''), x, y, d, extra)

def photo_circle(k, x, y, d, pos='50% 50%', ring=10, extra=''):
    return '<div class="pc" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;border-width:%dpx;%s"><img src="%s" style="object-position:%s"></div>' % (x - d // 2, y - d // 2, d, d, ring, extra, img(k), pos)

def blobs(spec):
    return ''.join('<div class="blob" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;background:%s;opacity:%s;filter:blur(%dpx)"></div>' % b for b in spec)

def tilt(src_, x, y, w, rx, ry, rz, blur=0, tint=0, z=0, shadow=True):
    h = w * 9 / 16
    return '''<div class="tiltwrap" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;transform:perspective(2600px) rotateX(%sdeg) rotateY(%sdeg) rotateZ(%sdeg) translateZ(%dpx);filter:blur(%spx)">
<img src="%s" style="width:100%%;height:100%%;border-radius:18px;%s"><div class="tint" style="opacity:%s"></div></div>''' % (
        x, y, w, h, rx, ry, rz, z, blur, src_, 'box-shadow:0 60px 120px -30px rgba(0,36,75,.35),0 12px 30px -10px rgba(0,36,75,.2)' if shadow else '', tint)

def ribbon(text, x, y, kind='white', rot=-3, avatar=None, w=None, dot=False):
    av = '<span class="av"><img src="%s" style="object-position:%s"></span>' % (img(avatar[0]), avatar[1]) if avatar else ''
    return '<div class="rib %s" style="left:%dpx;top:%dpx;transform:rotate(%sdeg);%s">%s<span>%s</span>%s</div>' % (
        kind, x, y, rot, 'width:%dpx' % w if w else '', av, text, '<i class="dot"></i>' if dot else '')

CURSOR = '<svg viewBox="-2 -2 22 31" class="cur" style="left:%dpx;top:%dpx;width:%dpx"><path d="M0 0v23.5l5.6-5.4 3.8 8.9 3.8-1.6-3.7-8.6H17z" fill="#0A0A0C" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>'
def burst(x, y, r0=34, r1=58, col=RED):
    return '<svg class="abs" style="left:%dpx;top:%dpx" width="160" height="160" viewBox="-80 -80 160 160">%s</svg>' % (x - 80, y - 80, ''.join(
        '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="5" stroke-linecap="round"/>' % (
            r0 * math.cos(a), r0 * math.sin(a), r1 * math.cos(a), r1 * math.sin(a), col) for a in [math.radians(-90 + 60 * i) for i in range(6)]))

CSS = '''
*{box-sizing:border-box;margin:0;padding:0}body{background:#111;font-family:Inter,sans-serif}
.frame{position:relative;width:1920px;height:1080px;overflow:hidden;margin-bottom:20px;background:#F5F6FA}
.blob{position:absolute;border-radius:50%}
.abs{position:absolute}
.badge{position:absolute;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;
 box-shadow:0 22px 44px -14px rgba(0,36,75,.28),0 4px 10px -2px rgba(0,36,75,.08)}
.badge svg{width:100%;height:100%;display:block}
.dot{position:absolute;right:6%;top:6%;width:20px;height:20px;border-radius:50%;background:#E5243B;border:3px solid #fff}
.pc{position:absolute;border-radius:50%;border:10px solid #fff;overflow:hidden;box-shadow:0 40px 80px -24px rgba(0,36,75,.35),0 8px 20px -6px rgba(0,36,75,.15)}
.pc img{width:100%;height:100%;object-fit:cover;display:block}
.tiltwrap{position:absolute;transform-origin:50% 50%}
.tint{position:absolute;inset:0;border-radius:18px;background:#DDE3EE}
.card{position:absolute;background:#fff;border-radius:22px;box-shadow:0 44px 90px -28px rgba(0,36,75,.34),0 8px 22px -8px rgba(0,36,75,.12)}
.rib{position:absolute;display:flex;align-items:center;gap:14px;padding:18px 26px;border-radius:8px;font-size:26px;font-weight:600;letter-spacing:-.2px;
 box-shadow:0 24px 50px -18px rgba(0,36,75,.30)}
.rib.white{background:#fff;color:#0B1B33}.rib.red{background:#C8102E;color:#fff}.rib.navy{background:#00244B;color:#fff}.rib.lav{background:#E9EEFA;color:#00244B}
.rib .av{width:50px;height:50px;border-radius:50%;overflow:hidden;flex:none;border:3px solid #fff}.rib .av img{width:100%;height:100%;object-fit:cover}
.rib .dot{right:-10px;top:-10px}
.lbl{position:absolute;font-weight:700;color:#00244B;letter-spacing:-.6px}
.cur{position:absolute;filter:drop-shadow(0 6px 8px rgba(0,0,0,.25))}
.mut{color:#7C8AA5}
'''

def frame(fid, body, ground='#F5F6FA'):
    return '<div class="frame" id="%s" style="background:%s">%s</div>' % (fid, ground, body)

F = []

# ================================================================== F1  "connects verified Chinese suppliers directly with serious African business buyers" (21.4-26.0)
arc = '''<svg class="abs" style="left:0;top:0" width="1920" height="1080"><defs>
<linearGradient id="ag" x1="640" y1="0" x2="1290" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#00244B"/><stop offset="1" stop-color="#C8102E"/></linearGradient>
<radialGradient id="gd"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#ffd5dc"/><stop offset=".5" stop-color="#C8102E" stop-opacity=".55"/><stop offset="1" stop-color="#C8102E" stop-opacity="0"/></radialGradient></defs>
<path d="M700 470 C 860 300, 1080 300, 1250 470" fill="none" stroke="url(#ag)" stroke-width="5" stroke-linecap="round"/>
<path d="M700 470 C 860 300, 1080 300, 1250 470" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 150 60 900" opacity=".9"/>
<circle cx="1030" cy="345" r="46" fill="url(#gd)"/><circle cx="1030" cy="345" r="9" fill="#fff"/></svg>'''
F.append(frame('f1', blobs([(-300, -380, 1200, 1000, '#C9D6F2', .95, 140), (1250, 420, 1000, 900, '#F3CBD2', .75, 150), (650, 650, 800, 600, '#E3E0F6', .7, 150)])
    + tilt(scr('s3_buyer_search'), -260, 650, 900, 12, 20, -4, blur=10, tint=.45)
    + tilt(scr('s4_seller_orders'), 1380, -170, 860, 14, -18, 4, blur=10, tint=.45)
    + arc
    + photo_circle(8, 500, 560, 440, '45% 50%')
    + photo_circle(21, 1440, 580, 440, '30% 40%')
    + badge(SHIELD % 92, 680, 740, 142)
    + ribbon('Verified supplier', 760, 700, 'white', -2)
    + badge('<div style="width:104px">%s</div>' % parcel3d(.52), 1256, 352, 142, cls='')
    + ribbon('Need 20 × 48V 200Ah', 1130, 205, 'red', 3, dot=True)
    + '<div class="lbl" style="left:390px;top:812px;font-size:30px">Shenzhen <span class="mut" style="font-weight:500">· China</span></div>'
    + '<div class="lbl" style="left:1330px;top:832px;font-size:30px">Douala <span class="mut" style="font-weight:500">· Cameroon</span></div>'))

# ================================================================== F2  "through an integrated marketplace, making cross-border trade easier" (26.0-31.4)
pcard = '''<div class="card" style="left:1080px;top:190px;width:560px;height:700px;transform:perspective(2000px) rotateY(-8deg) rotateX(4deg) rotateZ(-1.5deg)">
<div style="position:absolute;left:24px;top:24px;right:24px;height:390px;border-radius:16px;background:radial-gradient(circle at 50%% 60%%,#fff 0,#EEF1F7 70%%)"></div>
<img src="file://%s/battery_cut.png" style="position:absolute;left:70px;top:44px;width:420px;filter:drop-shadow(0 30px 30px rgba(0,0,0,.28))">
<div style="position:absolute;left:36px;top:440px;font-size:34px;font-weight:700;color:#0B1B33;letter-spacing:-.8px">LiFePO4 Battery 200Ah</div>
<div style="position:absolute;left:36px;top:492px;font-size:40px;font-weight:800;color:#C8102E;letter-spacing:-1px">$1,038.71</div>
<div style="position:absolute;left:36px;top:572px;right:36px;height:1px;background:#E6EAF2"></div>
<div style="position:absolute;left:36px;top:600px;display:flex;align-items:center;gap:14px">
<div style="width:58px;height:58px;border-radius:14px;overflow:hidden"><img src="%s" style="width:100%%;height:100%%;object-fit:cover;object-position:40%% 50%%"></div>
<div><div style="font-size:24px;font-weight:700;color:#0B1B33">Foshan Sunrise Solar</div><div style="font-size:20px;color:#7C8AA5;font-weight:500">Guangdong · since 2017</div></div></div>
</div>''' % (H, img(1))
F.append(frame('f2', blobs([(-200, -300, 1100, 900, '#C9D6F2', .9, 140), (1300, 500, 900, 800, '#F3CBD2', .65, 150)])
    + tilt(scr('s3_storefront_products'), 820, -260, 1300, 16, -22, 3, blur=14, tint=.5, shadow=False)
    + tilt(scr('s2_home'), 40, 170, 1320, 10, 18, -3, blur=5, tint=.3)
    + pcard
    + badge(SHIELD % 74, 1612, 214, 112)
    + badge(COIN % (118, '¥', '¥'), 1010, 700, 142)
    + badge(COIN % (118, '$', '$'), 1700, 640, 120, 'opacity:.95')
    + '<svg class="abs" style="left:1070px;top:640px" width="640" height="120"><path d="M8 60 C 200 10, 420 10, 600 50" fill="none" stroke="#C8102E" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round"/></svg>'
    + CURSOR % (1385, 520, 54) + burst(1378, 512, 38, 60)))

# ================================================================== F3  "Showcase your products, receive orders and build long-term relationships" (31.7-36.6)
notif = '''<div class="card" style="left:1180px;top:120px;width:560px;height:150px;border-radius:18px;display:flex;align-items:center;gap:22px;padding:0 28px">
<div style="width:96px;height:96px;flex:none;display:flex;align-items:center;justify-content:center;background:#F4F6FB;border-radius:50%%">%s</div>
<div><div style="font-size:22px;font-weight:600;color:#7C8AA5">New order · MKO-24117</div><div style="font-size:38px;font-weight:800;color:#0B1B33;letter-spacing:-1px">$20,774.20</div></div><i class="dot" style="right:-8px;top:-8px"></i></div>''' % parcel3d(.42)
F.append(frame('f3', blobs([(-300, 300, 1100, 900, '#C9D6F2', .9, 150), (1100, -300, 1000, 800, '#E6DDF7', .8, 150), (1400, 650, 800, 700, '#F3CBD2', .55, 150)])
    + tilt(scr('s3_seller_chat_inquiry'), 60, 120, 1500, 12, 16, -2, blur=4, tint=.28)
    + notif
    + photo_circle(31, 300, 330, 250, '50% 22%', 8)
    + ribbon('Can you ship 20 units to Douala?', 430, 430, 'white', -2, avatar=(31, '50% 22%'))
    + ribbon('Yes, 25–30 days by sea', 820, 560, 'navy', 2, avatar=(1, '40% 50%'))
    + ribbon('Placing a repeat order', 470, 700, 'red', -3, avatar=(31, '50% 22%'), dot=True)
    + logo(WECHAT, 1560, 860, 130, dot=True)))

# ================================================================== F5  "order management, cross-border payments and international logistics together in one platform" (46.1-52.3)
rings = '<svg class="abs" style="left:0;top:0" width="1920" height="1080">%s</svg>' % ''.join(
    '<circle cx="960" cy="560" r="%d" fill="none" stroke="#00244B" stroke-opacity="%.2f" stroke-width="2"/>' % (r, o) for r, o in ((420, .10), (560, .07), (700, .045)))
hero = '''<div class="card" style="left:560px;top:690px;width:820px;height:128px;border-radius:18px;display:flex;align-items:center;padding:0 34px;gap:28px;font-size:26px;color:#0B1B33">
<b style="font-size:28px">MKO-24117</b><span class="mut" style="font-weight:600">Nkeng Energy SARL</span><b style="margin-left:auto;font-size:30px">$20,774.20</b>
<span style="background:#E7F7EE;color:#11834A;font-weight:700;padding:10px 18px;border-radius:10px">Paid</span></div>'''
F.append(frame('f5', blobs([(-200, -300, 1000, 900, '#C9D6F2', .95, 150), (1300, 300, 900, 900, '#E3E0F6', .85, 150), (500, 700, 900, 600, '#F3CBD2', .5, 160)])
    + rings
    + tilt(scr('s4_seller_orders'), 1150, 560, 900, 12, -20, 3, blur=12, tint=.5, shadow=False)
    + tilt(scr('s4_seller_dashboard'), 420, 210, 1080, 14, -14, 2, blur=2.5, tint=.18)
    + hero
    + logo(WECHATPAY, 420, 250, 142, dot=True) + logo(ALIPAY, 300, 470, 126) + badge('<div style="width:98px">%s</div>' % UNIONPAY, 420, 690, 142)
    + badge('<div style="width:128px">%s</div>' % container3d('red', .46), 1530, 290, 168)
    + badge('<div style="width:96px">%s</div>' % parcel3d(.48), 1610, 560, 132)
    + CURSOR % (1210, 760, 54)))

# ================================================================== F6  "spend less time managing trade complexities" -> the order moves itself (52.6-57.5)
steps = ''.join('''<div style="display:flex;align-items:center;gap:18px;margin-bottom:26px">
<div style="width:44px;height:44px;border-radius:50%%;background:%s;display:flex;align-items:center;justify-content:center">%s</div>
<div style="font-size:28px;font-weight:%s;color:%s">%s</div></div>''' % (bg, ic_, fw, c, t) for bg, ic_, fw, c, t in (
    ('#11834A', '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M5 11.5l4 4 8-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>', 600, '#0B1B33', 'Paid'),
    ('#C8102E', '<i style="display:block;width:14px;height:14px;border-radius:50%;background:#fff"></i>', 800, '#C8102E', 'Shipped'),
    ('#E3E8F1', '', 500, '#9AA6BC', 'Delivered')))
track = '''<div class="card" style="left:1180px;top:250px;width:520px;height:420px;padding:40px 44px">
<div style="font-size:22px;font-weight:600;color:#7C8AA5">Tracking</div><div style="font-size:34px;font-weight:800;color:#0B1B33;letter-spacing:-.8px;margin:4px 0 36px">MPKD-CN-24117</div>%s
</div>''' % steps
F.append(frame('f6', blobs([(-200, 300, 1000, 900, '#C9D6F2', .95, 150), (900, -300, 1100, 800, '#E3E0F6', .7, 150), (1500, 600, 700, 600, '#F3CBD2', .55, 150)])
    + '<div class="card" style="left:130px;top:170px;width:1000px;height:640px;overflow:hidden;transform:perspective(2400px) rotateY(10deg) rotateX(3deg)"><img src="%s" style="width:100%%;height:100%%;object-fit:cover;object-position:50%% 60%%;filter:blur(1.5px)"></div>' % img(38)
    + photo_circle(39, 1040, 820, 260, '50% 50%', 8)
    + track
    + '<div style="position:absolute;left:560px;top:600px">%s</div>' % container3d('navy', 1.9)
    + ribbon('Shenzhen → Douala', 220, 120, 'white', -3)))

# ================================================================== F7  "manufacturer, wholesaler or trading company - your channel to the African market" (57.9-64.1)
cx, cy, sc = 1420, 560, 10.5
afr = africa(cx, cy, sc, 'rgba(201,214,242,.9)', '#fff', 4)
pins = ''
OFF = {'Douala': (150, 40), 'Lagos': (40, -170), 'Abidjan': (-120, -150), 'Kinshasa': (170, 120), 'Accra': (-40, -260)}
for (n, (lo, la)), (k, pos) in zip(CITIES.items(), ((31, '50% 22%'), (21, '30% 40%'), (24, '35% 40%'), (15, '50% 50%'), (16, '50% 50%'))):
    x, y = proj(lo, la, cx, cy, sc); ox, oy = OFF[n]
    pins += '<svg class="abs" style="left:0;top:0" width="1920" height="1080"><line x1="%.0f" y1="%.0f" x2="%.0f" y2="%.0f" stroke="#00244B" stroke-opacity=".35" stroke-width="2"/></svg>' % (x, y, x + ox, y + oy)
    pins += photo_circle(k, int(x + ox), int(y + oy), 104, pos, 5) + '<div class="abs" style="left:%dpx;top:%dpx;width:18px;height:18px;border-radius:50%%;background:#C8102E;border:4px solid #fff;box-shadow:0 0 0 10px rgba(200,16,46,.18)"></div>' % (x - 9, y - 9)
    pins += '<div class="lbl" style="left:%dpx;top:%dpx;font-size:20px;width:160px;text-align:center">%s</div>' % (x + ox - 80, y + oy + 58, n)
DX, DY = proj(9.7, 4.05, cx, cy, sc)
ch = '''<svg class="abs" style="left:0;top:0" width="1920" height="1080"><defs><linearGradient id="chg" x1="420" y1="0" x2="1300" y2="0" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#C8102E" stop-opacity=".25"/><stop offset="1" stop-color="#C8102E"/></linearGradient><filter id="gl"><feGaussianBlur stdDeviation="10"/></filter></defs>
<path d="M440 260 C 700 260, 760 520, 980 520" stroke="#C8102E" stroke-opacity=".35" stroke-width="5" fill="none"/>
<path d="M440 540 C 700 540, 760 520, 980 520" stroke="#C8102E" stroke-opacity=".35" stroke-width="5" fill="none"/>
<path d="M440 820 C 700 820, 760 520, 980 520" stroke="#C8102E" stroke-opacity=".35" stroke-width="5" fill="none"/>
<path d="M980 520 C 1080 520, %(m)s %(dx).0f,%(dy).0f" stroke="url(#chg)" stroke-width="26" stroke-linecap="round" fill="none" filter="url(#gl)" opacity=".6"/>
<path d="M980 520 C 1080 520, %(m)s %(dx).0f,%(dy).0f" stroke="url(#chg)" stroke-width="12" stroke-linecap="round" fill="none"/></svg>''' % {'m': '%.0f,%.0f' % (DX - 120, DY), 'dx': DX, 'dy': DY}
labels = ''.join('<div class="lbl" style="left:110px;top:%dpx;font-size:30px;width:220px;text-align:center">%s</div>' % (y, t) for y, t in ((360, 'Manufacturer'), (640, 'Wholesaler'), (920, 'Trading company')))
F.append(frame('f7', blobs([(-300, -200, 900, 1200, '#C9D6F2', .8, 150), (1000, 100, 1000, 900, '#E9DDF5', .7, 160), (1500, 700, 700, 500, '#F3CBD2', .6, 150)])
    + '<svg class="abs" style="left:0;top:0;filter:drop-shadow(0 40px 60px rgba(0,36,75,.18))" width="1920" height="1080">%s</svg>' % afr
    + ch + photo_circle(1, 220, 255, 190, '50% 50%', 8) + photo_circle(55, 220, 535, 190, '50% 50%', 8) + photo_circle(39, 220, 815, 190, '50% 50%', 8) + labels
    + pins))

# ================================================================== F8  "Registration is free. Visit www.markpedia.com or WeChat shunlian16886" (73.3-82.3)
glow = lambda x, y, w, h, c, b: '<div class="blob" style="left:%dpx;top:%dpx;width:%dpx;height:%dpx;background:%s;filter:blur(%dpx);opacity:.9"></div>' % (x, y, w, h, c, b)
lineart = '''<svg class="abs" style="left:0;top:0" width="1920" height="1080" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
<g transform="translate(150 330) rotate(-6)"><rect x="0" y="40" width="300" height="170" rx="16"/><rect x="34" y="16" width="44" height="24" rx="5"/><rect x="222" y="16" width="44" height="24" rx="5"/>
<path d="M30 90h90M30 120h60"/><rect x="190" y="80" width="80" height="50" rx="8"/><path d="M150 230 C 210 330, 330 330, 420 300"/></g>
<g transform="translate(560 640) rotate(4)"><path d="M0 70h300l-34 70H34z"/><path d="M50 70V20h200v50"/><path d="M90 20V-14h60v34"/><path d="M-20 170c30 0 30-14 60-14s30 14 60 14 30-14 60-14 30 14 60 14 30-14 60-14"/></g></svg>'''
cta = '''<div class="card" style="left:960px;top:230px;width:800px;height:620px;padding:60px 64px">
<div style="display:flex;align-items:center;gap:22px"><div style="width:96px">%s</div><div style="font-size:46px;font-weight:800;color:#00244B;letter-spacing:-1.2px">Markpedia</div></div>
<div style="margin-top:46px;font-size:64px;font-weight:800;color:#0B1B33;letter-spacing:-2px;line-height:1.05">Registration<br>is <span style="color:#C8102E">free</span></div>
<div style="margin-top:44px;display:flex;align-items:center;gap:18px;font-size:34px;font-weight:600;color:#00244B">
<div style="flex:1;height:84px;border-radius:14px;background:#F2F4F9;display:flex;align-items:center;padding:0 28px">www.markpedia.com<span style="width:3px;height:38px;background:#C8102E;margin-left:6px"></span></div></div>
<div style="margin-top:22px;display:flex;align-items:center;gap:20px;font-size:34px;font-weight:700;color:#0B1B33">
<div style="width:84px;height:84px">%s</div><div><div style="font-size:22px;color:#7C8AA5;font-weight:600">WeChat</div>shunlian16886</div></div></div>''' % (icon.replace('<svg ', '<svg style="width:96px;height:auto" fill="#00244B" '), WECHAT)
F.append(frame('f8', glow(140, 330, 360, 260, '#C8102E', 70) + glow(560, 620, 360, 240, '#3B6AA8', 70) + glow(-200, -200, 900, 700, '#DCE5F5', 140) + glow(1300, 600, 900, 700, '#9DB2DA', 160)
    + lineart + cta + CURSOR % (1640, 640, 54) + burst(1634, 632, 36, 58), ground='#AFC0DC'))

open(H + '/frames.html', 'w').write('<html><head><meta charset="utf-8"><style>%s</style></head><body>%s</body></html>' % (CSS, ''.join(F)))
json.dump(['f1', 'f2', 'f3', 'f5', 'f6', 'f7', 'f8'], open(H + '/frames.json', 'w'))
print('ok')
