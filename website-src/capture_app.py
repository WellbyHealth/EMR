"""Resize the PNGs from capture_app.cjs into the WebP sizes devices.py serves (website/img/app/)."""
import glob, os
from PIL import Image
from devices import KIND

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "img", "app")
os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob("/tmp/ariya-cap/*.png")):
    name, kind = os.path.basename(f)[:-4].rsplit("-", 1)
    im = Image.open(f).convert("RGB")
    for w in KIND[kind][2]:
        im.resize((w, round(im.size[1] * w / im.size[0])), Image.LANCZOS).save(os.path.join(OUT, f"{name}-{kind}-{w}.webp"), "WEBP", quality=82, method=6)
    print(name, kind)
