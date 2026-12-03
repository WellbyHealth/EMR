"""Turn the FLORA originals (PNG) into the WebP sizes paint.py serves.
Usage: python3 website-src/prepare_paint.py /path/to/originals   (files named <name>.png, e.g. hero-bg.png)"""
import os, sys
from PIL import Image
from paint import DIR, WIDTHS
src = sys.argv[1]
os.makedirs(DIR, exist_ok=True)
for name, ws in WIDTHS.items():
    p = os.path.join(src, name + ".png")
    if not os.path.exists(p): print("missing", name); continue
    im = Image.open(p)
    im = im.convert("RGBA") if name == "hero-fg" else im.convert("RGB")
    for w in ws:
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(os.path.join(DIR, f"{name}-{w}.webp"), quality=80 if name != "hero-fg" else 85, method=6)
    print("ok", name, im.size)
