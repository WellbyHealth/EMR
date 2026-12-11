"""Share cards (Dec 11, Yaniv: "use flora to get all needed images"): one 1200x630 card per specialty site, for
iMessage, WhatsApp, Slack, LinkedIn and X previews. Set like the hero: ARROW | for <Specialty>, the big headline and
the two chips on white, with the site's FLORA clinic photo filling the right side. Everything that has to read sits
inside x 64-1136. Written to specialties-src/og/<slug>.png; build.py serves it at <sub>.runonarrow.com/og.png.
Run: SF_FONTS=<folder with SF Pro .otf> python3 specialties-src/og.py [slug ...]"""
import os, re, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "website-src"))
sys.path.insert(0, HERE)
from brand import draw_word
from sites import SITES

SPEC = os.path.join(ROOT, "website", "img", "spec")
OUT = os.path.join(HERE, "og")
INK, MUTE, BLUE, CHIP, LOGO, RULE = (26, 32, 53), (74, 80, 104), (62, 91, 216), (238, 242, 254), (28, 35, 64), (214, 219, 232)


def fonts():
    sf = os.environ.get("SF_FONTS", "/Library/Fonts").rstrip("/") + "/"
    if os.path.exists(sf + "SF-Pro-Display-Semibold.otf"):
        return sf + "SF-Pro-Display-Semibold.otf", sf + "SF-Pro-Text-Regular.otf", sf + "SF-Pro-Text-Medium.otf"
    inter = "/usr/share/fonts/opentype/inter/"
    return inter + "Inter-SemiBold.otf", inter + "Inter-Regular.otf", inter + "Inter-Medium.otf"


def card(S_):
    FH, FS, FM = fonts()
    S = 2; W, H = 1200 * S, 630 * S
    im = Image.new("RGB", (W, H), "white")
    # the FLORA clinic photo on the right, cropped to the site's focal point, with a soft white fade into the text side
    ph = Image.open(os.path.join(SPEC, f'{S_["photo"]}-1800.webp')).convert("RGB")
    pw = 520 * S
    k = H / ph.height; ph = ph.resize((round(ph.width * k), H), Image.LANCZOS)
    fx = float(S_.get("photo_x", "50%").rstrip("%")) / 100
    left = max(0, min(ph.width - pw, round(ph.width * fx - pw / 2)))
    ph = ph.crop((left, 0, left + pw, H))
    im.paste(ph, (W - pw, 0))
    fade = Image.new("L", (W, H), 0); fd = ImageDraw.Draw(fade)
    for i in range(90 * S):
        fd.line((W - pw + i, 0, W - pw + i, H), fill=round(255 * (1 - i / (90 * S)) ** 2))
    im.paste(Image.new("RGB", (W, H), "white"), (0, 0), fade)
    d = ImageDraw.Draw(im)

    def tracked(x, y, text, font, fill, track, draw=True):
        if draw:
            for i, ch in enumerate(text):
                d.text((x + d.textlength(text[:i], font=font) + i * track, y), ch, font=font, fill=fill)
        return d.textlength(text, font=font) + (len(text) - 1) * track

    # ARROW | for <Specialty>, as in the site header
    draw_word(d, 64 * S, 40 * S, 40 * S, LOGO)
    ff = ImageFont.truetype(FS, 24 * S)
    d.line((300 * S, 58 * S, 300 * S, 88 * S), fill=RULE, width=S)
    d.text((316 * S, 73 * S), f'for {S_["label"]}', font=ff, fill=MUTE, anchor="lm")
    # the headline, broken where the hero breaks it, then shrunk to fit the left column
    h1 = re.sub(r"<br[^>]*>", "\n", S_["h1"]).replace("The AI-native operating system\n", "The AI-native\noperating system\n")
    lines = [l.strip() for l in h1.split("\n") if l.strip()]
    size = 60
    while True:
        hf = ImageFont.truetype(FH, size * S); tr = -0.035 * size * S
        if max(tracked(0, 0, l, hf, INK, tr, False) for l in lines) <= 560 * S or size <= 40: break
        size -= 2
    y = 150 * S
    for l in lines:
        tracked(64 * S, y, l, hf, INK, tr); y += round(size * 1.06 * S)
    # the lead line
    sf_ = ImageFont.truetype(FS, 23 * S); words, cur, sl = S_["lead"].split(), "", []
    for w in words:
        if cur and d.textlength(cur + " " + w, font=sf_) > 540 * S: sl.append(cur); cur = w
        else: cur = (cur + " " + w).strip()
    y += 16 * S
    for l in sl + [cur]: d.text((66 * S, y), l, font=sf_, fill=MUTE); y += 33 * S
    # the two chips from the hero
    if S_.get("trio"):
        cf = ImageFont.truetype(FM, 19 * S); x, y = 64 * S, y + 22 * S; h = 40 * S
        for i, c in enumerate(S_["trio"]):
            w = tracked(0, 0, c, cf, BLUE, 0.02 * 19 * S, False) + 32 * S
            d.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=CHIP)
            tracked(x + 16 * S, y + 9 * S, c, cf, BLUE, 0.02 * 19 * S); x += w
            if i == 0: d.text((x + 13 * S, y + h // 2), "+", font=ImageFont.truetype(FM, 20 * S), fill=(154, 160, 178), anchor="mm"); x += 26 * S
    d.text((64 * S, 568 * S), f'{S_["sub"]}.runonarrow.com', font=ImageFont.truetype(FM, 21 * S), fill=MUTE)
    os.makedirs(OUT, exist_ok=True)
    im.resize((1200, 630), Image.LANCZOS).save(os.path.join(OUT, f'{S_["slug"]}.png'), optimize=True)


if __name__ == "__main__":
    want = sys.argv[1:]
    for S_ in SITES:
        if not want or S_["slug"] in want:
            card(S_); print("og", S_["slug"])
