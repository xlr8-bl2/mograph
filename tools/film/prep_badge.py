# The "verified" badge that sits on each supplier's photo rim: a red disc with a white tick and a white edge.
# Writes animations/Markpedia/film/badge_verified.png (200 px, drawn 4x and scaled down for clean edges).
import os
from PIL import Image, ImageDraw
D = os.path.join(os.path.dirname(__file__), '..', '..', 'animations', 'Markpedia', 'film')
S = 800
im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
d.ellipse([20, 20, S - 20, S - 20], fill=(255, 255, 255, 255))
d.ellipse([84, 84, S - 84, S - 84], fill=(200, 16, 46, 255))
d.line([(250, 410), (355, 515), (560, 300)], fill=(255, 255, 255, 255), width=74, joint='curve')
for p in [(250, 410), (560, 300)]: d.ellipse([p[0] - 37, p[1] - 37, p[0] + 37, p[1] + 37], fill=(255, 255, 255, 255))
im.resize((200, 200), Image.LANCZOS).save(os.path.join(D, 'badge_verified.png'))
print('ok')
