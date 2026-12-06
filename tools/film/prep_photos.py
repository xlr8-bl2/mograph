"""Cuts the film's photo and UI assets from the client's Drive resources (and Part 1's last frame).
python3 -I tools/film/prep_photos.py <drive_photos_dir> <out_dir>"""
import sys, json, os
from PIL import Image, ImageDraw
D, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
os.makedirs(OUT, exist_ok=True)
man = {}
def save(key, im, q=92):
    f = key + ('.png' if im.mode == 'RGBA' else '.jpg')
    (im.save(OUT + f) if im.mode == 'RGBA' else im.convert('RGB').save(OUT + f, quality=q))
    man[key] = {'file': f, 'w': im.width, 'h': im.height, 'type': 'image'}
def sq(src, key, cx=.5, cy=.5, z=1.0, size=800):
    im = Image.open(D + src).convert('RGB'); s = int(min(im.size) * z)
    x = int(min(max(0, im.width * cx - s / 2), im.width - s)); y = int(min(max(0, im.height * cy - s / 2), im.height - s))
    save(key, im.crop((x, y, x + s, y + s)).resize((size, size), Image.LANCZOS))
def rounded(im, r):
    im = im.convert('RGBA'); m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), r, fill=255)
    im.putalpha(m); return im
# circle portraits (square crops; the film masks them round)
sq('mpfilm_q/factory1.jpg', 'c_factory', .62, .5)
sq('mpfilm_q/factory2.jpg', 'c_qc', .5, .5)
sq('mp45/stuck.jpg', 'c_supplier', .42, .45, .9)
sq('mpfilm_q/shenzhen.jpg', 'c_shenzhen', .5, .5)
sq('mp45/city4.jpg', 'c_buyer', .5, .45)
sq('mpfilm_q/africa_woman.jpg', 'c_woman', .35, .45)
sq('mpfilm_q/shoppers.jpg', 'c_shoppers', .5, .5)
sq('mp45/city0.jpg', 'c_lagos', .5, .5)
# real Markpedia UI
home = Image.open(D + 'mpfilm_plates/home.jpg').convert('RGB')                       # 3840 x 2160
save('ui_home', home.resize((3200, 1800), Image.LANCZOS))
hero = home.crop((670, 484, 2544, 1204)); save('ui_home_hero', rounded(hero, 4))
st = Image.open(D + 'mpfilm_plates/st1_hero_wide.jpg').convert('RGB'); save('ui_store', st)       # 3200 x 1800
sp = Image.open(D + 'mpfilm_plates/store_products.jpg').convert('RGB'); save('ui_store_products', sp)
for i, x in enumerate([662, 894, 1126, 1358]):
    save('ui_card%d' % i, rounded(sp.crop((x, 306, x + 216, 782)).resize((432, 952), Image.LANCZOS), 18))
no = Image.open(D + 'mpfilm_q/notif_order.png').convert('RGB')
for i, y in enumerate([600, 792, 984]): save('ui_notif%d' % i, rounded(no.crop((28, y, 752, y + 172)), 30))
nc = Image.open(D + 'mpfilm_q/notif_customer.png').convert('RGB')
save('ui_notif_msg', rounded(nc.crop((28, 792, 752, 964)), 30))
save('ui_notif_cust', rounded(nc.crop((28, 600, 752, 772)), 30))
pair = Image.open(D + 'mpfilm_q/neg_pair2.jpg').convert('RGB'); save('ph_meeting', pair)
for k, src in [('ph_office', 'mp45/city6.jpg'), ('ph_team', 'mp45/p2_full.jpg'), ('ph_warehouse', 'supplier_art/t_cow.jpg'), ('ph_truck', 'supplier_art/t_car.jpg'), ('ph_port', 'mp45/city5.jpg')]:
    im = Image.open(D + src).convert('RGB')
    if im.width > 1600: im = im.resize((1600, round(1600 * im.height / im.width)), Image.LANCZOS)
    save(k, im)
json.dump(man, open(OUT + 'manifest_photos.json', 'w'), indent=1)
print(len(man), 'assets')
