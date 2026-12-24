"""Writes the feature shots from capture_feat.cjs (/tmp/ariya-cap/feat) into website/img/app as ft-<name>-<kind>-<w>.webp,
the same widths and shapes as the full screens, so devices.screen("ft-<name>") serves them."""
import glob, os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
IN, OUT = "/tmp/ariya-cap/feat", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "img", "app")
SIZES = {"web": (3024, 1912, (2400, 1600, 960)), "mob": (1206, 2436, (900, 600, 390))}
def one(f):
    name, kind = os.path.basename(f)[:-4].rsplit("-", 1)
    W, H, ws = SIZES[kind]
    im = Image.open(f).convert("RGB")
    for w in ws:
        im.resize((w, round(w * H / W)), Image.LANCZOS).save(os.path.join(OUT, f"ft-{name}-{kind}-{w}.webp"), quality=86, method=5)
only = sys.argv[1].split(",") if len(sys.argv) > 1 else None
fs = [f for f in glob.glob(f"{IN}/*.png") if not only or os.path.basename(f).rsplit("-", 1)[0] in only]
list(ThreadPoolExecutor(4).map(one, fs)); print(len(fs), "feature shots")
