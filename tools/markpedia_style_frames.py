import json, math, os
H = os.path.dirname(os.path.abspath(__file__))
icon = open(H + '/../pack/brand/markpedia_icon.svg').read()

NAVY, RED, LB, PB, GROUND = '#00244B', '#C8102E', '#8FA6D8', '#C9D6F2', '#F4F5F8'

# ---------------------------------------------------------------- Africa outline (lon, lat), simplified
AF = [(-5.8,35.8),(-2,35.1),(3,36.8),(10.2,37.2),(11.1,35.2),(10.3,33.6),(15.2,32.3),(19.0,30.3),(20.1,32.1),(23.1,32.6),(29.9,31.2),(32.3,31.3),
      (32.6,29.9),(34.0,26.6),(35.6,23.9),(37.2,19.6),(38.6,17.6),(39.7,15.1),(41.7,13.4),(43.3,11.9),(44.6,10.4),(47.5,11.1),(51.2,11.9),(51.1,10.4),
      (50.4,8.0),(48.6,5.2),(46.1,2.3),(43.6,0.0),(41.6,-1.7),(39.7,-4.1),(38.9,-6.4),(39.4,-8.5),(40.5,-10.6),(40.6,-14.6),(39.2,-16.8),(36.8,-18.6),
      (35.3,-21.3),(35.5,-24.1),(32.6,-25.9),(32.8,-28.6),(31.0,-29.9),(28.3,-32.6),(25.6,-33.9),(22.6,-33.9),(20.0,-34.8),(18.4,-34.1),(17.9,-32.4),
      (16.5,-28.6),(15.2,-26.7),(14.5,-22.9),(13.4,-20.9),(11.8,-17.6),(11.8,-15.8),(13.6,-12.3),(13.2,-8.8),(12.2,-6.0),(11.1,-3.9),(9.3,-1.1),(9.5,1.0),
      (9.8,3.1),(9.6,4.0),(8.5,4.6),(6.0,4.3),(4.5,6.2),(2.7,6.3),(0.0,5.6),(-2.0,4.8),(-4.0,5.2),(-7.5,4.4),(-9.3,5.4),(-11.4,6.9),(-13.2,8.4),
      (-14.6,10.2),(-16.7,12.4),(-17.4,14.7),(-16.5,16.2),(-16.1,18.5),(-17.0,21.0),(-15.7,23.5),(-14.5,26.1),(-13.1,27.7),(-11.4,28.1),(-9.8,29.6),
      (-9.6,31.0),(-7.6,33.6)]
MAD = [(49.3,-12.0),(50.4,-15.5),(49.6,-17.0),(47.1,-24.9),(45.2,-25.6),(43.6,-23.3),(43.3,-21.4),(44.4,-19.0),(44.0,-16.8),(46.3,-15.7),(48.0,-13.5)]
CITIES = {'Douala': (9.7, 4.05), 'Lagos': (3.4, 6.45), 'Abidjan': (-4.0, 5.35), 'Kinshasa': (15.3, -4.3), 'Accra': (-0.2, 5.6)}

def proj(lon, lat, cx, cy, s):
    # equirectangular around Africa's centre (lon 17, lat 2), y down
    return (cx + (lon - 17) * s * math.cos(math.radians(5)), cy - (lat - 2) * s)

def africa(cx, cy, s, fill, stroke, sw=3):
    d = 'M' + ' L'.join('%.1f,%.1f' % proj(a, b, cx, cy, s) for a, b in AF) + ' Z'
    m = 'M' + ' L'.join('%.1f,%.1f' % proj(a, b, cx, cy, s) for a, b in MAD) + ' Z'
    return '<path d="%s %s" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round"/>' % (d, m, fill, stroke, sw)

# ---------------------------------------------------------------- line icons, drawn on a 100 x 100 box, navy, round caps
ICON = {
 'factory': '<path d="M14 84V46l20 12V46l20 12V46l20 12V24h12v60z"/><path d="M14 84h72"/><path d="M28 70h8M46 70h8M64 70h8"/>',
 'shop': '<path d="M18 44v40h64V44"/><path d="M12 44l8-24h60l8 24z"/><path d="M12 44c0 6 6 10 12 10s12-4 13-10c1 6 7 10 13 10s12-4 13-10c1 6 7 10 13 10s12-4 12-10"/><path d="M42 84V64h16v20"/>',
 'office': '<path d="M22 86V18h40v68"/><path d="M62 40h18v46"/><path d="M14 86h74"/><path d="M33 30h6M45 30h6M33 44h6M45 44h6M33 58h6M45 58h6"/><path d="M38 86V72h8v14"/>',
 'team': '<circle cx="50" cy="36" r="11"/><path d="M30 80c0-12 9-20 20-20s20 8 20 20"/><circle cx="24" cy="44" r="8"/><path d="M8 78c0-9 6-15 15-15"/><circle cx="76" cy="44" r="8"/><path d="M92 78c0-9-6-15-15-15"/>',
 'truck': '<path d="M10 30h46v40H10z"/><path d="M56 44h18l14 14v12H56"/><circle cx="26" cy="74" r="7"/><circle cx="72" cy="74" r="7"/>',
 'clipboard': '<rect x="22" y="18" width="56" height="70" rx="8"/><path d="M38 18v-4h24v4"/><path d="M34 42l5 5 9-10M56 43h12M34 62l5 5 9-10M56 63h12"/>',
 'card': '<rect x="10" y="24" width="80" height="54" rx="9"/><path d="M10 40h80"/><path d="M22 62h18"/>',
 'ship': '<path d="M12 62h76l-10 20H22z"/><path d="M26 62V44h48v18"/><path d="M40 44V32h20v12"/><path d="M8 90c8 0 8-4 16-4s8 4 16 4 8-4 16-4 8 4 16 4 8-4 16-4"/>',
 'warehouse': '<path d="M10 86V40l40-22 40 22v46"/><path d="M26 86V54h48v32"/><path d="M26 66h48M26 76h48"/>',
 'globe': '<circle cx="50" cy="50" r="36"/><path d="M14 50h72M50 14c-12 12-12 60 0 72M50 14c12 12 12 60 0 72"/>',
 'handshake': '<path d="M8 48l16-14 14 6 12-6 14 6 14-6 14 14"/><path d="M24 34v24l18 18c3 3 7 3 10 0l20-20"/><path d="M42 56l10 10M50 50l10 10"/>',
 'box': '<path d="M50 12l36 18v40L50 88 14 70V30z"/><path d="M14 30l36 18 36-18M50 48v40"/>',
}
def ic(name, x, y, size, col=NAVY, sw=6, op=1):
    return '<g transform="translate(%s %s) scale(%s)" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round" opacity="%s">%s</g>' % (
        x - size / 2, y - size / 2, size / 100, col, sw * 100 / size * (size / 100) if False else sw, op, ICON[name])

def tile(name, x, y, s=150, col=NAVY, extra=''):
    return '<div class="tile" style="left:%spx;top:%spx;width:%spx;height:%spx;border-radius:%spx;%s"><svg viewBox="0 0 100 100" width="%s" height="%s"><g fill="none" stroke="%s" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">%s</g></svg></div>' % (
        x - s / 2, y - s / 2, s, s, s * 0.26, extra, s * 0.56, s * 0.56, col, ICON[name])

TICK = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="%s"/><path d="M11 20.5l6 6 12-13" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' % RED
CURSOR = '<svg viewBox="-2 -2 22 31" class="cur" style="left:%spx;top:%spx;width:%spx;transform:rotate(%sdeg)"><path d="M0 0v23.5l5.6-5.4 3.8 8.9 3.8-1.6-3.7-8.6H17z" fill="#0A0A0C" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg>'
def cursor(x, y, w=52, rot=0): return CURSOR % (x, y, w, rot)

BATTERY = '''<svg viewBox="0 0 200 130"><defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f36"/><stop offset="1" stop-color="#0f1115"/></linearGradient></defs>
<rect x="10" y="20" width="180" height="92" rx="10" fill="url(#bg1)"/><rect x="10" y="20" width="180" height="10" rx="5" fill="#3a3f48"/>
<rect x="24" y="44" width="46" height="28" rx="4" fill="#0b2a3f"/><text x="47" y="63" fill="#5fd3ff" font-size="13" text-anchor="middle" font-family="JetBrains Mono">51.2V</text>
<rect x="80" y="46" width="10" height="10" rx="2" fill="#C8102E"/><rect x="96" y="46" width="10" height="10" rx="2" fill="#1fbf6a"/>
<rect x="150" y="40" width="24" height="56" rx="4" fill="#1a1d22" stroke="#444a54"/><circle cx="162" cy="54" r="5" fill="#C8102E"/><circle cx="162" cy="76" r="5" fill="#555"/>
<rect x="24" y="86" width="110" height="6" rx="3" fill="#2a2e35"/></svg>'''

CSS = '''
*{box-sizing:border-box;margin:0;padding:0}
body{background:#888;font-family:"Inter Display","Inter",sans-serif;color:%(navy)s;-webkit-font-smoothing:antialiased}
.f{position:relative;width:1920px;height:1080px;overflow:hidden;background:%(ground)s;margin-bottom:20px}
.blob{position:absolute;border-radius:50%%;filter:blur(120px)}
.tile{position:absolute;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 30px 60px -20px rgba(0,36,75,.22),0 6px 14px rgba(0,36,75,.06)}
.card{position:absolute;background:#fff;border-radius:28px;box-shadow:0 40px 80px -30px rgba(0,36,75,.28),0 8px 18px rgba(0,36,75,.06)}
.bar{position:absolute;border-radius:7px;background:#E6EAF2}
.cur{position:absolute;filter:drop-shadow(0 6px 8px rgba(0,0,0,.25))}
.label{position:absolute;font-weight:600;letter-spacing:-.02em}
.pill{display:inline-flex;align-items:center;gap:10px;border-radius:999px;font-weight:600}
svg.abs{position:absolute;left:0;top:0}
.sub{color:#6B7A90;font-weight:500}
.tag{position:absolute;font-size:20px;font-weight:600;color:#6B7A90;letter-spacing:.08em;text-transform:uppercase}
''' % {'navy': NAVY, 'ground': GROUND}

def bg(warm=True, extra=''):
    s = '<div class="blob" style="left:-260px;top:-300px;width:1100px;height:900px;background:%s;opacity:.85"></div>' % PB
    if warm: s += '<div class="blob" style="right:-300px;bottom:-380px;width:1000px;height:820px;background:#F3C9CF;opacity:.7"></div>'
    return s + extra

def bars(x, y, ws, gap=26, h=14, op=1, blur=0):
    out = ''
    for i, w in enumerate(ws):
        out += '<div class="bar" style="left:%spx;top:%spx;width:%spx;height:%spx;opacity:%s"></div>' % (x, y + i * gap, w, h, op)
    return out

frames = {}

# ================================================================== A: Beat 1, "connects ... directly"
mid = ''
import random
random.seed(4)
dots = ''
for i in range(16):
    x = 760 + random.random() * 400; y = 380 + random.random() * 420 + (i % 4) * 30
    r = 9 + random.random() * 8; op = 0.15 + random.random() * 0.35
    dots += '<circle cx="%.0f" cy="%.0f" r="%.1f" fill="%s" opacity="%.2f"/>' % (x, y, r, '#9AA6B8', op)
tangle = ''
for i in range(9):
    x1, y1 = 700 + random.random() * 80, 420 + random.random() * 300
    x2, y2 = 1140 + random.random() * 80, 420 + random.random() * 300
    tangle += '<path d="M%.0f %.0f C %.0f %.0f, %.0f %.0f, %.0f %.0f" stroke="#B5BFCD" stroke-width="3" fill="none" opacity="%.2f"/>' % (
        x1, y1 + 40, 880 + random.random() * 100, 300 + random.random() * 600, 1000 + random.random() * 100, 300 + random.random() * 600, x2, y2 + 60, 0.18 + random.random() * 0.25)
frames['A_beat1_direct'] = bg() + '''
<svg class="abs" width="1920" height="1080"><g style="filter:blur(2.5px)">%s%s</g>
<defs><linearGradient id="ln" gradientUnits="userSpaceOnUse" x1="705" y1="0" x2="1215" y2="0"><stop offset="0" stop-color="%s" stop-opacity=".35"/><stop offset=".85" stop-color="%s"/></linearGradient>
<filter id="gl" x="-50%%" y="-50%%" width="200%%" height="200%%"><feGaussianBlur stdDeviation="10"/></filter></defs>
<path d="M705 540 L 1215 540" stroke="%s" stroke-width="14" opacity=".25" filter="url(#gl)"/>
<path d="M705 540 L 1215 540" stroke="url(#ln)" stroke-width="6" stroke-linecap="round"/>
<circle cx="1215" cy="540" r="11" fill="%s"/><circle cx="1215" cy="540" r="26" fill="%s" opacity=".15"/></svg>
<div class="card" style="left:200px;top:430px;width:505px;height:220px;padding:34px 36px">
  <div style="display:flex;gap:24px;align-items:center">
   <div style="width:96px;height:96px;border-radius:24px;background:#EEF2FA;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 100 100" width="62"><g fill="none" stroke="%s" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">%s</g></svg></div>
   <div><div style="font-size:30px;font-weight:700;letter-spacing:-.02em">Foshan Sunrise Solar</div><div class="sub" style="font-size:22px;margin-top:6px">Shenzhen, China</div></div></div>
  %s
  <div style="position:absolute;right:-22px;top:-22px;width:62px;height:62px">%s</div></div>
<div class="card" style="left:1215px;top:430px;width:505px;height:220px;padding:34px 36px">
  <div style="display:flex;gap:24px;align-items:center">
   <div style="width:96px;height:96px;border-radius:24px;background:#EEF2FA;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 100 100" width="62"><g fill="none" stroke="%s" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">%s</g></svg></div>
   <div><div style="font-size:30px;font-weight:700;letter-spacing:-.02em">Nkeng Energy</div><div class="sub" style="font-size:22px;margin-top:6px">Douala, Cameroon</div></div></div>
  %s</div>
''' % (tangle, dots, RED, RED, RED, RED, RED, NAVY, ICON['factory'], bars(36, 166, [210], 0, 14), TICK, NAVY, ICON['shop'], bars(36, 166, [250], 0, 14))

# ================================================================== B: Beat 4, overseas costs drop to zero
def costcol(x, name, h, state):
    col = NAVY if state == 'full' else ('#9AA6B8' if state == 'gone' else NAVY)
    barc = '#DDE3EE' if state == 'gone' else (RED if state == 'falling' else '#C9D6F2')
    top = 860 - h
    s = tile(name, x, 300, 170, col, 'opacity:%s;' % (0.55 if state == 'gone' else 1))
    s += '<div style="position:absolute;left:%spx;top:%spx;width:120px;height:%spx;border-radius:18px 18px 6px 6px;background:%s"></div>' % (x - 60, top, h, barc)
    if state == 'falling':
        s += '<div style="position:absolute;left:%spx;top:%spx;width:120px;height:120px;border-radius:18px;background:%s;opacity:.18;filter:blur(8px)"></div>' % (x - 60, top - 90, RED)
    return s
frames['B_beat4_no_overseas_costs'] = bg() + '''
<div style="position:absolute;left:180px;top:880px;width:760px;height:3px;background:#D5DCE8;left:1040px"></div>
%s%s%s
<div class="card" style="left:220px;top:250px;width:640px;height:580px;padding:44px">
  <div style="height:300px;border-radius:20px;background:linear-gradient(160deg,#F1F4FA,#E3E9F4);display:flex;align-items:center;justify-content:center">%s</div>
  <div style="font-size:34px;font-weight:700;letter-spacing:-.02em;margin-top:34px">48V 200Ah LiFePO4</div>
  <div style="display:flex;align-items:center;gap:16px;margin-top:22px">
    <span class="pill" style="background:#FBE8EB;color:%s;font-size:22px;padding:10px 20px">$1,038 / unit</span>
    <span style="width:40px;height:40px;display:inline-block">%s</span><span class="sub" style="font-size:22px">Verified supplier</span></div></div>
''' % (costcol(1170, 'office', 40, 'gone'), costcol(1440, 'team', 150, 'falling'), costcol(1710, 'truck', 430, 'full'), BATTERY.replace('<svg ', '<svg width="420" '), RED, TICK)

# ================================================================== C: Beat 6, tools orbit the platform
cx, cy = 960, 560
orbit = '<svg class="abs" width="1920" height="1080"><ellipse cx="%s" cy="%s" rx="470" ry="300" fill="none" stroke="#C9D6F2" stroke-width="3" stroke-dasharray="2 16" stroke-linecap="round"/>' % (cx, cy)
orbit += '<ellipse cx="%s" cy="%s" rx="300" ry="190" fill="none" stroke="#DCE3EF" stroke-width="2"/></svg>' % (cx, cy)
pay = ''
for i, (n, c, t) in enumerate([('WeChat Pay', '#1AAD19', -6), ('Alipay', '#1677FF', 0), ('UnionPay', '#D6182A', 6)]):
    pay += '<div class="card" style="left:%spx;top:%spx;padding:14px 22px;border-radius:16px;font-size:21px;font-weight:600;transform:rotate(%sdeg);display:flex;gap:10px;align-items:center"><span style="width:16px;height:16px;border-radius:5px;background:%s"></span>%s</div>' % (1440 + i * 26, 205 + i * 74, t, c, n)
frames['C_beat6_orbit'] = bg() + orbit + pay + '''
<div style="position:absolute;left:%spx;top:%spx;width:260px;height:260px;border-radius:50%%;background:radial-gradient(circle,#fff 0,#fff 55%%,rgba(255,255,255,0) 72%%)"></div>
<div style="position:absolute;left:%spx;top:%spx;width:150px">%s</div>
%s%s%s
<div style="position:absolute;left:1350px;top:258px;width:74px;height:74px;border-radius:50%%;background:%s;color:#fff;font-size:30px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 20px rgba(200,16,46,.3)">¥→$</div>

<div class="tag" style="left:395px;top:745px">Orders</div><div class="tag" style="left:1215px;top:420px">Payments</div><div class="tag" style="left:1215px;top:930px">Logistics</div>
''' % (cx - 130, cy - 130, cx - 75, cy - 62, icon.replace('<svg ', '<svg width="150" '),
       tile('clipboard', 510, 600, 190), tile('card', 1310, 330, 190), tile('ship', 1300, 840, 190), RED)

# ================================================================== D: Beat 6 resolve, one dashboard, hero row forward
rows = ''
for i in range(7):
    y = 330 + i * 86
    rows += '<div style="position:absolute;left:460px;top:%spx;width:1280px;height:70px;border-bottom:2px solid #EEF1F6"></div>' % y
    rows += bars(470, y + 26, [60], 0, 18) + bars(580, y + 26, [260 - (i * 37) % 90], 0, 18) + bars(980, y + 26, [140], 0, 18) + bars(1230, y + 22, [110], 0, 26) + bars(1480, y + 26, [150], 0, 18)
side = ''
for i, n in enumerate(['clipboard', 'card', 'ship']):
    side += '<div style="position:absolute;left:52px;top:%spx;width:104px;height:104px;border-radius:26px;background:%s;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 100 100" width="58"><g fill="none" stroke="%s" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">%s</g></svg></div>' % (
        210 + i * 140, 'rgba(255,255,255,.12)' if i else '#fff', NAVY if not i else '#C9D6F2', ICON[n])
frames['D_beat6_one_platform'] = bg() + '''
<div class="card" style="left:210px;top:110px;width:1500px;height:880px;overflow:hidden;filter:blur(3px);opacity:.92">
  <div style="position:absolute;left:0;top:0;width:210px;height:880px;background:%s"><div style="position:absolute;left:58px;top:58px;width:92px">%s</div>%s</div>
  <div style="position:absolute;left:250px;top:56px;font-size:38px;font-weight:700;letter-spacing:-.02em">Orders</div>
  %s
  <div style="position:absolute;left:250px;top:150px;display:flex;gap:24px">%s</div>
  <div style="position:absolute;left:-210px;top:0">%s</div>
</div>
<div class="card" style="left:330px;top:452px;width:1300px;height:150px;border-radius:26px;display:flex;align-items:center;padding:0 44px;gap:34px;box-shadow:0 60px 90px -30px rgba(0,36,75,.38),0 10px 24px rgba(0,36,75,.08)">
  <div style="width:110px;height:84px;border-radius:16px;background:#EEF2FA;display:flex;align-items:center;justify-content:center">%s</div>
  <div style="width:360px"><div style="font-size:30px;font-weight:700;letter-spacing:-.01em">MKO-24117</div><div class="sub" style="font-size:21px;margin-top:6px">20 × 48V 200Ah LiFePO4</div></div>
  <div style="width:300px"><div style="font-size:24px;font-weight:600">Nkeng Energy</div><div class="sub" style="font-size:21px;margin-top:6px">Douala, Cameroon</div></div>
  <div style="font-size:32px;font-weight:700;letter-spacing:-.02em;width:210px">$20,774.20</div>
  <span class="pill" style="background:#E3F6EC;color:#13804A;font-size:23px;padding:12px 24px"><span style="width:11px;height:11px;border-radius:50%%;background:#1FAE62"></span>Paid</span>
</div>
%s
''' % (NAVY, icon.replace('#B60022', '#ffffff').replace('<svg ', '<svg width="92" '), side.replace('top:210', 'top:200'),
       '', ''.join('<div style="width:250px;height:100px;border-radius:20px;background:#F4F6FA"></div>' for _ in range(4)), rows,
       BATTERY.replace('<svg ', '<svg width="96" '), cursor(1545, 560, 50, -8))

# ================================================================== E: Beat 7, paid -> shipped, Shenzhen -> Douala
SZ = (114.1, 22.5); DLA = CITIES['Douala']
def wp(lon, lat): return (300 + (lon + 20) * 9.6, 540 - (lat - 5) * 9.6)
x1, y1 = wp(*SZ); x2, y2 = wp(*DLA)
# africa drawn in the same world projection
afd = 'M' + ' L'.join('%.1f,%.1f' % wp(a, b) for a, b in AF) + 'Z'
mad = 'M' + ' L'.join('%.1f,%.1f' % wp(a, b) for a, b in MAD) + 'Z'
qx, qy = (x1 + x2) / 2, min(y1, y2) - 260
def qpt(t): return ((1 - t) ** 2 * x1 + 2 * (1 - t) * t * qx + t * t * x2, (1 - t) ** 2 * y1 + 2 * (1 - t) * t * qy + t * t * y2)
sx, sy = qpt(0.42); ax, ay = qpt(0.47)
ang = math.degrees(math.atan2(ay - sy, ax - sx))
frames['E_beat7_paid_shipped'] = bg() + '''
<svg class="abs" width="1920" height="1080">
 <path d="%s %s" fill="#E3E9F4" stroke="#C9D6F2" stroke-width="3"/>
 <path d="M%.0f %.0f Q %.0f %.0f %.0f %.0f" fill="none" stroke="#C9D6F2" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round"/>
 <path d="M%.0f %.0f Q %.0f %.0f %.0f %.0f" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="58"/>
 <circle cx="%.0f" cy="%.0f" r="12" fill="%s"/><circle cx="%.0f" cy="%.0f" r="30" fill="%s" opacity=".14"/>
 <circle cx="%.0f" cy="%.0f" r="12" fill="%s"/><circle cx="%.0f" cy="%.0f" r="34" fill="%s" opacity=".12"/>
</svg>
<div class="tag" style="left:%.0fpx;top:%.0fpx">Shenzhen</div><div class="tag" style="left:%.0fpx;top:%.0fpx">Douala</div>
<div style="position:absolute;left:%.0fpx;top:%.0fpx;width:116px;height:116px;transform:rotate(%.0fdeg)">%s</div>
<div class="card" style="left:1240px;top:560px;width:560px;height:300px;padding:40px 44px">
  <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:30px;font-weight:700">MKO-24117</div>
  <span class="pill" style="background:#E8EEFB;color:#1F4FBF;font-size:22px;padding:10px 22px"><span style="width:11px;height:11px;border-radius:50%%;background:#2F6BFF"></span>Shipped</span></div>
  <div class="sub" style="font-size:20px;margin-top:8px">20 × 48V 200Ah LiFePO4</div>
  <div style="display:flex;align-items:center;gap:16px;margin-top:44px"><span style="width:46px;height:46px">%s</span>
   <div><div class="sub" style="font-size:19px">Payment received</div><div style="font-size:44px;font-weight:700;letter-spacing:-.03em">$20,774.20</div></div></div>
</div>
<div class="card" style="left:1300px;top:890px;width:420px;height:96px;padding:0 30px;display:flex;align-items:center;gap:18px;opacity:.9">
  <span style="width:36px;height:36px;border-radius:50%%;background:#E3F6EC;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 20 20" width="20"><path d="M4 10.5l4 4 8-9" stroke="#1FAE62" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg></span>
  <div style="font-size:22px;font-weight:600">Paid</div>%s</div>
''' % (afd, mad, x1, y1, qx, qy, x2, y2, x1, y1, qx, qy, x2, y2, RED, x1, y1, NAVY, x1, y1, NAVY, x2, y2, RED, x2, y2, RED,
       x1 - 70, y1 + 34, x2 - 160, y2 - 20, sx - 58, sy - 58, ang if abs(ang) < 90 else ang - 180,
       '<div class="tile" style="left:0;top:0;width:116px;height:116px;border-radius:32px"><svg viewBox="0 0 100 100" width="70"><g fill="none" stroke="%s" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">%s</g></svg></div>' % (NAVY, ICON['ship']),
       TICK, bars(150, 41, [170], 0, 14).replace('position:absolute;', 'position:relative;margin-left:auto;'))

# ================================================================== F: Beat 8, three kinds of supplier -> one channel into Africa
srcs = [('factory', 330, 270), ('warehouse', 330, 540), ('handshake', 330, 810)]
paths = ''
for n, x, y in srcs:
    paths += '<path d="M%s %s C 720 %s, 760 540, 980 540" fill="none" stroke="%s" stroke-width="8" stroke-linecap="round" opacity=".9"/>' % (x + 95, y, y, RED)
chan = '<path d="M980 540 L 1240 540" stroke="%s" stroke-width="34" stroke-linecap="round"/><path d="M980 540 L 1240 540" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 30" opacity=".8"/>' % RED
afr = africa(1530, 560, 9.2, '#FBE8EB', RED, 4)
pins = ''
for n, (lo, la) in CITIES.items():
    px, py = proj(lo, la, 1530, 560, 9.2)
    pins += '<circle cx="%.0f" cy="%.0f" r="9" fill="%s"/><circle cx="%.0f" cy="%.0f" r="22" fill="%s" opacity=".16"/>' % (px, py, RED, px, py, RED)
frames['F_beat8_your_channel'] = bg() + '<svg class="abs" width="1920" height="1080"><defs><filter id="sg"><feGaussianBlur stdDeviation="24"/></filter></defs><g filter="url(#sg)" opacity=".35">%s</g>%s%s%s%s</svg>' % (
    africa(1530, 560, 9.2, RED, 'none'), paths, chan, afr, pins) + ''.join(tile(n, x, y, 180) for n, x, y in srcs) + \
    '<div class="tag" style="left:250px;top:375px">Manufacturer</div><div class="tag" style="left:260px;top:645px">Wholesaler</div><div class="tag" style="left:200px;top:915px">Trading company</div>'

html = '<!doctype html><html><head><meta charset="utf-8"><style>%s</style></head><body>' % CSS
for k, v in frames.items(): html += '<section class="f" id="%s">%s</section>' % (k, v)
html += '</body></html>'
open(H + '/frames.html', 'w').write(html)
json.dump(list(frames), open(H + '/frames.json', 'w'))
print('ok', list(frames))
