# Background texture for the film: a dot grid that fades out at its edges, and a soft orb for out-of-focus depth.
# python3 tools/film/prep_bg.py <outDir>
import sys, numpy as np
from PIL import Image
out = sys.argv[1]
N, step, r = 2400, 56, 3.4
y, x = np.mgrid[0:N, 0:N].astype(np.float32)
gx = (x + step / 2) % step - step / 2; gy = (y + step / 2) % step - step / 2
dot = np.clip(r + 0.5 - np.hypot(gx, gy), 0, 1)                       # anti-aliased dots
d = np.hypot(x - N / 2, y - N / 2) / (N / 2)
fade = np.clip(1 - d, 0, 1) ** 1.6                                   # gone well before the edge
a = (dot * fade * 150).astype(np.uint8)
img = np.zeros((N, N, 4), np.uint8); img[..., 0], img[..., 1], img[..., 2], img[..., 3] = 120, 145, 205, a
Image.fromarray(img).save(out + '/bg_dots.png', optimize=True)
M = 400
y, x = np.mgrid[0:M, 0:M].astype(np.float32)
d = np.hypot(x - M / 2, y - M / 2) / (M / 2)
a = np.clip((1 - d) / 0.25, 0, 1) * (0.55 + 0.45 * np.clip(1 - d, 0, 1))
img = np.zeros((M, M, 4), np.uint8); img[..., 0], img[..., 1], img[..., 2], img[..., 3] = 255, 255, 255, (a * 235).astype(np.uint8)
Image.fromarray(img).save(out + '/bg_orb.png', optimize=True)
for name, col in (('bg_orb_blue', (150, 172, 228)), ('bg_orb_pink', (240, 176, 190))):
    img[..., 0], img[..., 1], img[..., 2] = col
    Image.fromarray(img).save(out + '/' + name + '.png', optimize=True)
print('ok')
