"""Cut the 3840x2160 seller dashboard screen into separate layers (PNG with rounded alpha) + layers.json.
The holes left in the base are filled, so every card can lift out of the dashboard in After Effects or in the HTML previews."""
import json, os
from PIL import Image, ImageDraw
SRC = '/home/user/mograph/animations/Markpedia/screens/s4_seller_dashboard.png'
OUT = '/home/user/mograph/animations/Markpedia/layers/dashboard/'
WHITE, PAGE, BAR = (255, 255, 255), (232, 234, 237), (161, 7, 16)
im = Image.open(SRC).convert('RGB')
L = {}  # name -> [x, y, w, h] in 3840 space
for i, x in enumerate((652, 1420, 2188, 2954)): L['kpi%d' % i] = [x, 356, 734, 296]
for i, x in enumerate((652, 1266, 1880, 2494, 3108)): L['status%d' % i] = [x, 702, 580, 176]
L['chart'] = [608, 986, 1802, 1090]; L['stock'] = [2460, 986, 612, 1090]; L['payout'] = [3120, 986, 612, 1090]
L['alert0'] = [2460 + 66, 986 + 190, 478, 350]; L['alert1'] = [2460 + 66, 986 + 566, 478, 364]
BARS = [(829, 971), (1009, 1151), (1189, 1331), (1369, 1511), (1549, 1692), (1730, 1872), (1910, 2052)]
VALUES = [4, 6, 5, 9, 12, 8, 11]; BASE_Y, UNIT = 1898, (1898 - 1204) / 12.0
NETVAL = [1640, 490, 520, 80]   # 'Net Profit' value area inside kpi1, replaced by animated text
def rounded(crop, r):
    m = Image.new('L', crop.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, crop.size[0] - 1, crop.size[1] - 1], r, fill=255)
    c = crop.convert('RGBA'); c.putalpha(m); return c
work = im.copy(); d = ImageDraw.Draw(work)
for x0, x1 in BARS: d.rectangle([x0, BASE_Y - 12 * UNIT - 4, x1, BASE_Y], fill=WHITE)   # bars become separate animated layers
x, y, w, h = NETVAL; d.rectangle([x, y, x + w, y + h], fill=WHITE)
stock_src = work.copy()
for n in ('alert0', 'alert1'):
    x, y, w, h = L[n]; d.rectangle([x, y, x + w, y + h], fill=WHITE)
for n, (x, y, w, h) in L.items():
    src = stock_src if n.startswith('alert') else work
    rounded(src.crop((x, y, x + w, y + h)), 22 if n.startswith('alert') else 28).save(OUT + n + '.png')
base = work.copy(); d = ImageDraw.Draw(base)
for n, (x, y, w, h) in L.items():
    if n.startswith('alert'): continue
    d.rounded_rectangle([x, y, x + w, y + h], 28, fill=WHITE if n.startswith(('kpi', 'status')) else PAGE)
base.save(OUT + 'base.png')
L['bars'] = [[x0, int(BASE_Y - v * UNIT), x1 - x0, int(v * UNIT)] for (x0, x1), v in zip(BARS, VALUES)]
L['bar_colour'] = '#%02X%02X%02X' % BAR; L['bar_base_y'] = BASE_Y; L['bar_unit'] = UNIT; L['net_value'] = NETVAL
json.dump(L, open(OUT + 'layers.json', 'w'), indent=1)
print('ok', len(L))
