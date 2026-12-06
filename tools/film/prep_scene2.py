# Scene 2 pictures: real Markpedia screens at 1920x1080, the Orders Trend card split into its card and bars (the bars
# grow), photo panels and supplier slots cut from the film photos, and the logo split into its mark and its wordmark.
# python3 tools/film/prep_scene2.py   (writes into animations/Markpedia/film)
import json, os
from PIL import Image, ImageDraw

MK = os.path.join(os.path.dirname(__file__), '..', '..', 'animations', 'Markpedia')
SC, FD = os.path.join(MK, 'screens'), os.path.join(MK, 'film')
out = {}

def save(im, name, q=90):
    p = os.path.join(FD, name)
    if name.endswith('.jpg'): im.convert('RGB').save(p, quality=q)
    else: im.save(p)
    out[name.rsplit('.', 1)[0]] = [im.size[0], im.size[1], name]

# whole screens, half resolution (they sit at 100 % in the world, 1 px = 1 screen px when framed)
for k, f in [('s2_orders', 's4_seller_orders'), ('s2_details', 's4_seller_order_details'), ('s2_payments', 's4_seller_payments'),
             ('s2_chat', 's3_seller_chat_inquiry'), ('s2_notifs', 's3_seller_notifications'), ('s2_dash', 's4_seller_dashboard'),
             ('s2_home', 's2_home'), ('s2_reg', 's6_start_selling'), ('s2_paid', 's4_order_paid')]:
    save(Image.open(os.path.join(SC, f + '.png')).convert('RGB').resize((1920, 1080), Image.LANCZOS), k + '.jpg')

# Orders Trend: the card without its bars, and each bar (they grow from the baseline)
dash = Image.open(os.path.join(SC, 's4_seller_dashboard.png')).convert('RGBA')
X0, Y0, X1, Y1 = 608, 986, 2410, 2076                      # the card, full resolution
card = dash.crop((X0, Y0, X1, Y1))
BARS = [(828, 1660), (1008, 1540), (1188, 1600), (1368, 1360), (1548, 1180), (1728, 1420), (1908, 1240)]   # left x, top y (full res)
BW, BOT = 144, 1898
bars = []
d = ImageDraw.Draw(card)
for i, (x, top) in enumerate(BARS):
    b = dash.crop((x - 2, top - 2, x + BW + 2, BOT + 1))
    # trim to the red: find the bar's own edges
    px = b.load(); w, h = b.size
    ys = [y for y in range(h) if px[w // 2, y][0] > 120 and px[w // 2, y][1] < 60]
    xs = [x2 for x2 in range(w) if px[x2, h - 4][0] > 120 and px[x2, h - 4][1] < 60]
    bb = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
    b = b.crop(bb)
    save(b, 's2_bar%d.png' % i)
    bars.append([x - 2 + bb[0] - X0, top - 2 + bb[1] - Y0, b.size[0], b.size[1]])
    d.rectangle((x - 2 + bb[0] - X0 - 1, top - 2 + bb[1] - Y0 - 1, x - 2 + bb[2] - X0, top - 2 + bb[3] - Y0), fill=(255, 255, 255, 255))
save(card, 's2_trend.png')

# photo panels (3:4) for "manufacturer, wholesaler, trading company"
def cover(src, w, h, fx=0.5, fy=0.5):
    im = Image.open(os.path.join(FD, src)).convert('RGB'); s = max(w / im.size[0], h / im.size[1])
    im = im.resize((round(im.size[0] * s), round(im.size[1] * s)), Image.LANCZOS)
    x = round((im.size[0] - w) * fx); y = round((im.size[1] - h) * fy)
    return im.crop((x, y, x + w, y + h))
save(cover('p1_factory.jpg', 660, 880, 0.55), 's2_manu.jpg')
save(cover('ph_warehouse.jpg', 660, 880), 's2_whole.jpg')
save(cover('ph_port.jpg', 660, 880, 0.5), 's2_trade.jpg')
# supplier slots (800 x 800, shown as circles)
for k, src, fx in [('s2_slot_factory', 'p1_factory.jpg', 0.6), ('s2_slot_warehouse', 'ph_warehouse.jpg', 0.5), ('s2_slot_port', 'ph_port.jpg', 0.4),
                   ('s2_slot_truck', 'ph_truck.jpg', 0.5), ('s2_slot_office', 'ph_office.jpg', 0.5)]:
    save(cover(src, 800, 800, fx), k + '.jpg')

# the logo: mark (cloud M) and wordmark, from the full lockup
lg = Image.open(os.path.join(FD, 'logo_full.png')).convert('RGBA')
a = lg.split()[3].load(); W, H = lg.size
cols = [any(a[x, y] > 8 for y in range(H)) for x in range(W)]
x = 0
while not cols[x]: x += 1
while cols[x]: x += 1                       # end of the mark
gap0 = x
while not cols[x]: x += 1
save(lg.crop((0, 0, gap0 + 2, H)), 's2_logo_mark.png')
save(lg.crop((gap0 + 2, 0, W, H)), 's2_logo_word.png')
out['logo_split'] = [gap0 + 2, x]

json.dump({'files': out, 'bars': bars, 'trend': [X1 - X0, Y1 - Y0]}, open(os.path.join(FD, 'scene2_pieces.json'), 'w'), indent=1)
print(json.dumps({'bars': bars, 'logo_split': out['logo_split']}))
