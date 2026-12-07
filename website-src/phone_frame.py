"""The empty iPhone 18 Pro bezel the sample calls play in (calls.py, .ac-phone in site.css).
Writes website/img/app/iphone-frame-760.webp. The screen sits at (72, 69, 1206, 2622) in the 1350x2760 bezel."""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
bezel = Image.open(os.path.join(HERE, "bezels", "iphone-18-pro-black.png")).convert("RGBA")
print(bezel.size, bezel.getchannel("A").getbbox())
bezel.resize((760, round(bezel.size[1] * 760 / bezel.size[0])), Image.LANCZOS).save(
    os.path.join(HERE, "..", "website", "img", "app", "iphone-frame-760.webp"), "WEBP", quality=90, method=6)
