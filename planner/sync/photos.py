"""Makes the landing page's photos from full-size originals. python3 photos.py FOLDER_OF_ORIGINALS OUT
Reads the file names in js/photos.js, so add a photo there first, then put its original (same name) in the folder."""
import re, sys, os, glob
from PIL import Image, ImageOps
here = os.path.dirname(os.path.abspath(__file__)); src, out = sys.argv[1:3]
for n in re.findall(r"f: '([\w-]+)'", open(os.path.join(here, '../js/photos.js'), encoding='utf8').read()):
    hit = glob.glob(os.path.join(src, n + '.*'))
    if not hit: print('no original for', n); continue
    im = ImageOps.exif_transpose(Image.open(hit[0])).convert('RGB'); im.thumbnail((2200, 1500), Image.LANCZOS)
    p = os.path.join(out, n + '.webp'); im.save(p, quality=74, method=6); print(n, im.size, os.path.getsize(p) // 1024, 'KB')
