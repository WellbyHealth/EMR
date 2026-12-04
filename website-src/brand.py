"""Arrow brand, in the calm Fernand-style system (Dec 2026): flat colour, one blue, navy ink, Inter everywhere.
The mark is an upward arrowhead with a notched base and softly rounded corners, folded down its spine into two flat
planes: ARIYA blue #5B7BF0 on the lit side, action blue #3E5BD8 on the other. No gradients, no tile. The wordmark is
"Arrow" in Inter Display SemiBold, kerned and converted to outlines, in navy ink #1C2340 (white on dark). Its viewBox
is 1918 units tall with the capitals centred vertically, so it lines up with the centre of the mark in a row.
History: ARIYA "a" on a red tile, flat blue arrowhead, gem arrow with Fredoka (PR 66), then this."""
import math

# The mark, in a 64x64 box: apex, right corner, notch, left corner.
APEX, RIGHT, NOTCH, LEFT = (32, 2), (59, 60), (32, 47), (5, 60)
RADII = [5.5, 6, 3.5, 6]  # corner rounding of the silhouette, per vertex (apex, right, notch, left)
# Four planes, light to dark: (points, gradient start, gradient end, gradient line x1 y1 x2 y2).
FACETS = [
    ([APEX, NOTCH, LEFT], "#5B7BF0", "#5B7BF0", (0, 0, 0, 64)),   # left plane, lit
    ([APEX, RIGHT, NOTCH], "#3E5BD8", "#3E5BD8", (0, 0, 0, 64)),  # right plane, action blue
]
FLAT = ["#5B7BF0", "#3E5BD8"]
MARK_BLUE = "#3E5BD8"  # the mark's single-colour fallback

def _rounded(pts, radii):
    out = []
    for i, p1 in enumerate(pts):
        p0, p2 = pts[i - 1], pts[(i + 1) % len(pts)]
        v1 = (p0[0] - p1[0], p0[1] - p1[1]); v2 = (p2[0] - p1[0], p2[1] - p1[1])
        l1, l2 = math.hypot(*v1), math.hypot(*v2); r = min(radii[i], l1 / 2.2, l2 / 2.2)
        a = (p1[0] + v1[0] / l1 * r, p1[1] + v1[1] / l1 * r); b = (p1[0] + v2[0] / l2 * r, p1[1] + v2[1] / l2 * r)
        out.append((a, p1, b))
    return out
_CORNERS = _rounded([APEX, RIGHT, NOTCH, LEFT], RADII)
SIL_D = "".join(("L" if i else "M") + f"{a[0]:.2f} {a[1]:.2f}Q{p[0]:.2f} {p[1]:.2f} {b[0]:.2f} {b[1]:.2f}" for i, (a, p, b) in enumerate(_CORNERS)) + "Z"
def _poly(pts): return "M" + "L".join(f"{x:g} {y:g}" for x, y in pts) + "Z"
FACET_D = [_poly(f[0]) for f in FACETS]

WORD_D = "M13 0H297L419 -356H997L1116 0H1407L877 -1490H545ZM493 -573 565 -783C610 -920 655 -1063 711 -1251C767 -1063 811 -920 855 -783L925 -573ZM1532 0H1784V-598C1784 -763 1877 -846 1997 -846C2047 -846 2097 -841 2116 -838V-1062C2096 -1064 2068 -1066 2034 -1066C1898 -1066 1817 -1002 1778 -881H1775V-1056H1532ZM2272 0H2524V-598C2524 -763 2617 -846 2737 -846C2787 -846 2837 -841 2856 -838V-1062C2836 -1064 2808 -1066 2774 -1066C2638 -1066 2557 -1002 2518 -881H2515V-1056H2272ZM3460 24C3771 24 3981 -199 3981 -527C3981 -855 3771 -1080 3460 -1080C3149 -1080 2939 -855 2939 -527C2939 -199 3149 24 3460 24ZM3460 -187C3297 -187 3194 -316 3194 -527C3194 -739 3298 -869 3460 -869C3621 -869 3725 -738 3725 -527C3725 -317 3622 -187 3460 -187ZM4356 0H4616L4746 -440C4775 -538 4801 -641 4827 -744C4854 -641 4880 -538 4908 -440L5036 0H5298L5625 -1056H5357L5248 -655C5215 -530 5184 -396 5154 -265C5121 -396 5089 -530 5055 -655L4944 -1056H4711L4599 -655C4564 -529 4532 -394 4499 -263C4467 -394 4437 -529 4404 -655L4295 -1056H4030Z"
WORD_VB = "13 -1692 5612 1918"
WORD_W, WORD_H = 5612, 1918
INK = "#1C2340"
SKY = "#5B7BF0"
RED = "#e5131d"  # legacy ARIYA red, kept for reference only
G1, G2, G3 = "#9DB8FF", "#C9B6F5", "#FFB8D2"  # sky, lavender, pink

_n = [0]
def mark_inner(uid):
    """The mark as SVG children of a 0 0 64 64 box. uid keeps the clip id unique on a page."""
    body = "".join(f'<path fill="{a}" d="{FACET_D[i]}"/>' for i, (_, a, _b, _v) in enumerate(FACETS))
    return f'<defs><clipPath id="c{uid}"><path d="{SIL_D}"/></clipPath></defs><g clip-path="url(#c{uid})">{body}</g>'

def icon_svg(cls="mk", size=None):
    s = f' width="{size}" height="{size}"' if size else ""
    _n[0] += 1
    return f'<svg class="{cls}" viewBox="0 0 64 64"{s} aria-hidden="true" focusable="false">{mark_inner("m" + str(_n[0]))}</svg>'

def word_svg(cls="wm"):
    return f'<svg class="{cls}" viewBox="{WORD_VB}" aria-hidden="true" focusable="false"><path fill="currentColor" d="{WORD_D}"/></svg>'

def logo_html():
    return icon_svg() + word_svg()

def _lockup(color):
    k = 64 * .8 / WORD_H  # wordmark box 80% of the icon's height
    w = 64 + 16 + WORD_W * k
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} 64">{mark_inner("l")}<g transform="translate(80 6.4) scale({k:.6f}) translate(-13 1692)"><path fill="{color}" d="{WORD_D}"/></g></svg>'
FAVICON_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{mark_inner("f")}</svg>'
LOGO_SVG = _lockup(INK)
LOGO_WHITE_SVG = _lockup("#FFFFFF")
WORD_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{WORD_VB}"><path fill="{INK}" d="{WORD_D}"/></svg>'

import os
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf"

def _sil_points(k, steps=10):
    pts = []
    for a, p, b in _CORNERS:
        for j in range(steps + 1):
            t = j / steps
            pts.append(tuple((1 - t) ** 2 * a[i] + 2 * (1 - t) * t * p[i] + t * t * b[i] for i in (0, 1)))
    return [(x * k, y * k) for x, y in pts]

def draw_icon(im, x, y, n, radius=None, pad=2.0):
    """Paste the gem arrow (n x n box, transparent around it) onto a PIL image. pad is in 64ths of the box
    (the mark's own artwork already has 2 units of air top and bottom)."""
    from PIL import Image, ImageDraw, ImageChops
    S = n * 4; inner = S * (64 - 2 * (pad - 2)) / 64; off = (S - inner) / 2; k = inner / 64
    ramp = Image.new("L", (1, 768)); ramp.putdata([0] * 256 + list(range(256)) + [255] * 256)
    sil = Image.new("L", (S, S), 0); ImageDraw.Draw(sil).polygon([(px + off, py + off) for px, py in _sil_points(k)], fill=255)
    t = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    for pts, c0, c1, (x1, y1, x2, y2) in FACETS:
        x1, y1, x2, y2 = (v * k + off for v in (x1, y1, x2, y2)); dx, dy = x2 - x1, y2 - y1; L2 = dx * dx + dy * dy
        g = ramp.transform((S, S), Image.AFFINE, (0, 0, 0, 255 * dx / L2, 255 * dy / L2, 256 - 255 * (x1 * dx + y1 * dy) / L2), resample=Image.BILINEAR)
        fill = Image.composite(Image.new("RGBA", (S, S), c1), Image.new("RGBA", (S, S), c0), g)
        m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).polygon([(px * k + off, py * k + off) for px, py in pts], fill=255)
        m = m.filter(__import__("PIL.ImageFilter", fromlist=["MaxFilter"]).MaxFilter(3))  # close hairline seams between planes
        t.paste(fill, (0, 0), ImageChops.multiply(m, sil))
    t = t.resize((n, n), Image.LANCZOS)
    im.paste(t, (int(x), int(y)), t)

def draw_word(d, x, y, size, color):
    from PIL import ImageFont
    d.text((x, y), "Arrow", font=ImageFont.truetype(FONT, size), fill=color)
