"""Cut the "Admin work, handled end to end" shot (capture_handled.cjs) into the WebP sizes the home section serves:
website/img/app/handled-<w>.webp, the Billing and claims screen with the finished claim open (Mac and iPad), and
handled-m-<w>.webp, the claim panel alone (iPhone), so its text stays readable on a phone."""
import os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "website", "img", "app")
src = Image.open("/tmp/ariya-cap/handled.png").convert("RGB")  # 1440x900 at 2x
cuts = {"handled": ((448, 0, 2880, 1621), (2400, 1600, 960)),   # 3:2, page title to the claim panel's history
        "handled-m": ((1840, 0, 2880, 1400), (1040, 720))}        # the claim panel alone
for name, (box, widths) in cuts.items():
    im = src.crop(box)
    for w in widths:
        h = round(im.height * w / im.width)
        im.resize((w, h), Image.LANCZOS).save(os.path.join(OUT, f"{name}-{w}.webp"), quality=86, method=6)
        print(name, w, h)
