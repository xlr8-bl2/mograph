# Scene 2 (v2) pictures. python3 -I tools/film/prep_scene2b.py <onep last frame .jpg> <qr .png>
#  - the paid order row exactly as scene 1's last frame shows it (the camera carries it on; After Effects uses the
#    real row comp, the preview this crop)
#  - the three "who it's for" cards with a soft shade at the foot for their labels
#  - the registration form card, the WeChat QR code (re-encoded)
import os, sys
from PIL import Image, ImageDraw, ImageFilter
FD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'animations', 'Markpedia', 'film')
frame, qr = sys.argv[1], sys.argv[2]

def rounded(im, r):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.size[0] - 1, im.size[1] - 1), r, fill=255)
    out = im.convert('RGBA'); out.putalpha(m); return out

# the row: screen box (413.39, 686.39) - (1402.85, 840.85) in the last frame, corner radius 18 x 1.2067
f = Image.open(frame).convert('RGB')
row = f.crop((413, 687, 1403, 841))
rounded(row, 22).save(os.path.join(FD, 's2_hero_row.png'))

for k in ['manu', 'whole', 'trade']:
    im = Image.open(os.path.join(FD, 's2_%s.jpg' % k)).convert('RGB'); w, h = im.size
    sh = Image.new('L', (w, h), 0); d = ImageDraw.Draw(sh)
    for y in range(h):
        u = max(0.0, (y - h * 0.55) / (h * 0.45)); d.line((0, y, w, y), fill=int(175 * u ** 1.6))
    dark = Image.new('RGB', (w, h), (8, 14, 28)); im = Image.composite(dark, im, sh)
    im.save(os.path.join(FD, 's2_card_%s.jpg' % k), quality=92)

Image.open(os.path.join(FD, 's2_reg.jpg')).convert('RGB').crop((1222, 66, 1662, 962)).save(os.path.join(FD, 's2_regcard.jpg'), quality=94)
q = Image.open(qr).convert('RGB'); q.save(os.path.join(FD, 's2_qr.png'))
print('ok', row.size, q.size)
