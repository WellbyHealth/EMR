"""Composite the screens from capture_app.cjs into Apple's product bezels (MacBook Pro, iPad Pro,
iPhone, iMac, Studio Display) and write the WebP sizes
devices.py serves (website/img/app/<name>-<kind>-<w>.webp).

Bezels: Apple Design Resources (developer.apple.com/design/resources), kept in website-src/bezels/.
The menu bar and status bars are drawn here in SF Pro when its fonts are installed (set SF_FONTS
to the folder holding SF-Pro-Text-*.otf); the fonts themselves are never copied into the site.
"""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "website", "img", "app")
SF = os.environ.get("SF_FONTS", "/Library/Fonts")
BG = (238, 242, 251, 255)
INK = (20, 24, 38, 255)

# kind: bezel file, screen rect in the bezel (x, y, w, h), bar height in px, output widths
DEV = {
    "d": ("macbook-pro-14-space-black.png", (418, 277, 3024, 1986), 74, (1600, 960)),
    "t": ("ipad-pro-13-space-black-landscape.png", (124, 118, 2752, 2064), 48, (1200, 720)),
    "m": ("iphone-18-pro-black.png", (72, 69, 1206, 2622), 186, (1318, 900, 600, 390)),  # 1318: full size, for retina (home tour)
    "i": ("imac-24-blue.png", (140, 150, 4480, 2520), 73, (1400, 900)),
    "s": ("studio-display.png", (140, 140, 5120, 2880), 83, (1400, 900)),
}

def font(weight, size):
    p = os.path.join(SF, f"SF-Pro-Text-{weight}.otf")
    try:
        return ImageFont.truetype(p, size)
    except OSError:
        return ImageFont.truetype("DejaVuSans-Bold.ttf" if weight != "Regular" else "DejaVuSans.ttf", size)

def battery(d, x, y, w, h):
    r = h // 4
    d.rounded_rectangle((x, y, x + w, y + h), radius=r, outline=INK, width=max(2, h // 9))
    p = max(3, h // 6)
    d.rounded_rectangle((x + p, y + p, x + w - p, y + h - p), radius=max(1, r - p // 2), fill=INK)
    d.rounded_rectangle((x + w + 2, y + h * 0.33, x + w + max(4, h // 6), y + h * 0.67), radius=2, fill=INK)

def wifi(d, cx, by, s):
    for i, k in enumerate((1.0, 0.68, 0.36)):
        rr = s * k
        d.pieslice((cx - rr, by - rr, cx + rr, by + rr), 225, 315, fill=INK if i % 2 == 0 else BG)
    d.pieslice((cx - s * 0.18, by - s * 0.18, cx + s * 0.18, by + s * 0.18), 225, 315, fill=INK)

def signal(d, x, by, h):
    bw, gap = h * 0.22, h * 0.12
    for i in range(4):
        bh = h * (0.4 + 0.2 * i)
        d.rounded_rectangle((x + i * (bw + gap), by - bh, x + i * (bw + gap) + bw, by), radius=bw * 0.3, fill=INK)

def bar(kind, w, h, dark=False):
    global INK, BG
    INK, BG = ((245, 245, 247, 255), (28, 28, 30, 255)) if dark else ((20, 24, 38, 255), (238, 242, 251, 255))
    im = Image.new("RGBA", (w, h), BG)
    d = ImageDraw.Draw(im)
    if kind in "dis":   # macOS menu bar with Arrow's menus; no Apple logo
        f, fb = font("Regular", 30), font("Bold", 30)
        x = 44
        d.text((x, h / 2), "Arrow", font=fb, fill=INK, anchor="lm"); x += d.textlength("Arrow", font=fb) + 44
        for m in ("File", "Edit", "View", "Patients", "Window", "Help"):
            d.text((x, h / 2), m, font=f, fill=INK, anchor="lm"); x += d.textlength(m, font=f) + 40
        t = "Thu Dec 3  9:41 AM"
        d.text((w - 44, h / 2), t, font=f, fill=INK, anchor="rm")
        battery(d, w - 44 - d.textlength(t, font=f) - 100, h / 2 - 11, 50, 22)
        wifi(d, w - 44 - d.textlength(t, font=f) - 140, h / 2 + 12, 26)
    elif kind == "t":  # iPadOS status bar
        f = font("Semibold", 26)
        d.text((40, h / 2 + 2), "9:41 AM  Thu Dec 3", font=f, fill=INK, anchor="lm")
        battery(d, w - 100, h / 2 - 10, 46, 21)
        d.text((w - 112, h / 2 + 2), "100%", font=f, fill=INK, anchor="rm")
        wifi(d, w - 112 - d.textlength("100%", font=f) - 30, h / 2 + 12, 24)
    else:             # iOS status bar around the Dynamic Island
        f = font("Semibold", 51)
        d.text((w * 0.19, h * 0.56), "9:41", font=f, fill=INK, anchor="mm")
        battery(d, w - 162, h * 0.56 - 19, 78, 38)
        wifi(d, w - 212, h * 0.56 + 18, 40)
        signal(d, w - 340, h * 0.56 + 17, 36)
    return im

# plain screens: kind -> (file suffix, widths)
FLAT = {"d": ("web", (2400, 1600, 960)), "m": ("mob", (900, 600, 390))}

_MASKS = {}
def screen_mask(key, bezel, center):
    """The see-through screen area: the transparent region connected to the screen's centre,
    grown a little so the bezel's anti-aliased inner edge sits over the screen, not over nothing."""
    if key not in _MASKS:
        m = bezel.getchannel("A").point(lambda a: 255 if a < 250 else 0)
        ImageDraw.floodfill(m, center, 128)
        m = m.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(5))
        _MASKS[key] = m
    return _MASKS[key]

os.makedirs(OUT, exist_ok=True)
SIZES = {}
for f in sorted(sys.argv[1:] or glob.glob("/tmp/ariya-cap/*.png")):  # pass PNGs to composite only those (lets runs go in parallel)
    name, kind = os.path.basename(f)[:-4].rsplit("-", 1)
    if kind in ("f", "fm"):  # single-panel focus shots (capture_focus.cjs): 3x of a 560px panel, and a 360px cut for phones
        raw = Image.open(f).convert("RGB")
        for ow in ((1680, 1120, 560) if kind == "f" else (1080, 720)):
            raw.resize((ow, round(raw.size[1] * ow / raw.size[0])), Image.LANCZOS).save(
                os.path.join(OUT, f"{name}{'-m' if kind == 'fm' else ''}-{ow}.webp"), "WEBP", quality=90, method=6)
        continue
    if kind == "h":  # 4x desktop capture for the home module tour
        raw = Image.open(f).convert("RGB")
        for ow in (2400, 1600, 960):  # 4x source, downsampled, so text stays crisp
            raw.resize((ow, round(raw.size[1] * ow / raw.size[0])), Image.LANCZOS).save(
                os.path.join(OUT, f"{name}-web-{ow}.webp"), "WEBP", quality=88, method=6)
        continue
    bezel_file, (x, y, w, h), bh, widths = DEV[kind]
    bezel = Image.open(os.path.join(HERE, "bezels", bezel_file)).convert("RGBA")
    raw = Image.open(f).convert("RGB")
    if kind in FLAT:  # the screen on its own, for places that show Arrow without a device
        for ow in FLAT[kind][1]:
            raw.resize((ow, round(raw.size[1] * ow / raw.size[0])), Image.LANCZOS).save(
                os.path.join(OUT, f"{name}-{FLAT[kind][0]}-{ow}.webp"), "WEBP", quality=88, method=6)
    if kind == "d": continue  # the sites show the desktop screen on its own, without a MacBook around it
    if "--" in name and kind not in ("d", "m"): continue  # per-practice captures: flat, plus MacBook and iPhone for the specialty pages
    shot = raw.convert("RGBA").resize((w, h - bh), Image.LANCZOS)
    screen = Image.new("RGBA", bezel.size, (0, 0, 0, 0))
    screen.paste(bar(kind, w, bh, "~dark" in name), (x, y))
    screen.paste(shot, (x, y + bh))
    canvas = Image.new("RGBA", bezel.size, (0, 0, 0, 0))
    canvas.paste(screen, (0, 0), screen_mask(bezel_file, bezel, (x + w // 2, y + h // 2)))
    canvas.alpha_composite(bezel)
    canvas = canvas.crop(bezel.getchannel("A").getbbox())
    SIZES[kind] = canvas.size
    for ow in widths:
        canvas.resize((ow, round(canvas.size[1] * ow / canvas.size[0])), Image.LANCZOS).save(
            os.path.join(OUT, f"{name}-{kind}-{ow}.webp"), "WEBP", quality=90 if kind == "m" else 84, method=6)
print(SIZES)
