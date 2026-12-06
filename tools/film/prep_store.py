# Splits the supplier storefront screenshot into the pieces that build it on screen (flat, like the dashboard in the
# one-platform beat): an empty page, then the top bar, the company band, the menu, the categories panel and the
# product cards. Writes ui_store_base.jpg, ui_store_<piece>.png and store_pieces.json to animations/Markpedia/film.
import json, os
from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(__file__), '..', '..', 'animations', 'Markpedia', 'film')
src = Image.open(os.path.join(D, 'ui_store_products.jpg')).convert('RGB')
assert src.size == (1920, 1080)
band = src.getpixel((1000, 175)); navy = src.getpixel((1000, 230)); white = src.getpixel((300, 600))
P = {   # name: [x0, y0, x1, y1] in page px, the colour behind it
  'top_logo': ([312, 4, 524, 56], white), 'top_user': ([1236, 2, 1606, 52], white),
  'company': ([344, 76, 862, 172], band), 'buttons': ([1294, 100, 1576, 146], band),
  'menu': ([318, 189, 672, 249], navy), 'side': ([340, 281, 637, 1080], white),
}
CW, X = 232, [654, 886, 1118, 1350]
for i, x in enumerate(X): P['card%d' % (4 + i)] = ([x, 800, x + CW, 1080], white)   # second row (the first row is ui_card0-3)
base = src.copy(); d = ImageDraw.Draw(base)
for k, (b, c) in P.items(): d.rectangle([b[0], b[1], b[2] - 1, b[3] - 1], fill=c)
d.rectangle([654, 296, 1580, 1080], fill=white)                    # the first row's place: those cards build in too
base.save(os.path.join(D, 'ui_store_base.jpg'), quality=92)
out = {}
for k, (b, c) in P.items():
    src.crop(b).save(os.path.join(D, 'ui_store_%s.png' % k))
    out[k] = b
json.dump(out, open(os.path.join(D, 'store_pieces.json'), 'w'), indent=1)
print('ok', len(out), 'pieces')
