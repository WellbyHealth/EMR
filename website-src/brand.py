"""Arrow brand. The mark is the "gem arrow" (Dec 2026): an upward arrowhead with a notched base, cut into four
soft-gradient blue planes along its spine and a crease, with rounded outer corners. The wordmark is "Arrow" in
Fredoka SemiBold (a rounded, friendly sans), kerned and converted to outlines. Its viewBox is 901 units tall with
the capitals centred vertically, so the wordmark lines up with the centre of the icon when both share a row.
History: single-storey "a" on a red tile (ARIYA), then a flat blue arrowhead, then this gem arrow."""
import math

# The mark, in a 64x64 box: apex, right corner, notch, left corner, and the crease point on the spine.
APEX, RIGHT, NOTCH, LEFT, CREASE = (32, 2), (59, 60), (32, 47), (5, 60), (32, 33)
RADII = [5.5, 6, 3.5, 6]  # corner rounding of the silhouette, per vertex (apex, right, notch, left)
# Four planes, light to dark: (points, gradient start, gradient end, gradient line x1 y1 x2 y2).
FACETS = [
    ([APEX, CREASE, LEFT], "#B6CBFF", "#86A3FB", (24, 4, 14, 52)),    # upper left, catches the light
    ([APEX, RIGHT, CREASE], "#5F7FF0", "#4463DF", (36, 6, 54, 52)),   # upper right
    ([LEFT, CREASE, NOTCH], "#86A3FB", "#6283F2", (10, 58, 30, 40)),  # lower left
    ([CREASE, RIGHT, NOTCH], "#4463DF", "#2D47BE", (36, 40, 56, 60)), # lower right, in shadow
]
# Flat tone per plane (the middle of each gradient), for places that can't use gradients.
FLAT = ["#9EB7FD", "#5271E8", "#7493F7", "#3955CE"]
MARK_BLUE = "#4463DF"  # the mark's single-colour fallback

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

WORD_D = "M688 -97Q700 -72 701.0 -54.5Q702 -37 690.5 -23.5Q679 -10 653 3Q613 22 591.0 14.5Q569 7 550 -33L354 -443L159 -33Q139 6 117.5 13.5Q96 21 56 2Q30 -10 18.5 -23.5Q7 -37 8.0 -55.5Q9 -74 22 -99L285 -646Q295 -666 314.5 -678.0Q334 -690 355 -690Q370 -690 383.0 -684.5Q396 -679 406.5 -669.0Q417 -659 424 -645ZM186 -154 248 -283H461L523 -154ZM825 9Q788 9 772.5 -1.5Q757 -12 753.5 -30.0Q750 -48 750 -67V-416Q750 -436 754.0 -453.0Q758 -470 773.5 -480.5Q789 -491 826 -491Q861 -491 876.5 -481.5Q892 -472 896.0 -459.5Q900 -447 900 -438L888 -432Q890 -436 898.5 -446.5Q907 -457 922.0 -468.5Q937 -480 958.5 -488.0Q980 -496 1008 -496Q1019 -496 1032.5 -494.5Q1046 -493 1060.5 -488.5Q1075 -484 1087.0 -476.5Q1099 -469 1106.5 -458.0Q1114 -447 1114 -431Q1114 -390 1095.0 -361.5Q1076 -333 1047 -333Q1030 -333 1023.0 -336.0Q1016 -339 1011.5 -342.0Q1007 -345 1001.0 -347.5Q995 -350 979 -350Q964 -350 950.5 -346.0Q937 -342 925.5 -333.5Q914 -325 907.5 -312.5Q901 -300 901 -285V-65Q901 -46 897.5 -28.5Q894 -11 878.0 -1.0Q862 9 825 9ZM1248 9Q1211 9 1195.5 -1.5Q1180 -12 1176.5 -30.0Q1173 -48 1173 -67V-416Q1173 -436 1177.0 -453.0Q1181 -470 1196.5 -480.5Q1212 -491 1249 -491Q1284 -491 1299.5 -481.5Q1315 -472 1319.0 -459.5Q1323 -447 1323 -438L1311 -432Q1313 -436 1321.5 -446.5Q1330 -457 1345.0 -468.5Q1360 -480 1381.5 -488.0Q1403 -496 1431 -496Q1442 -496 1455.5 -494.5Q1469 -493 1483.5 -488.5Q1498 -484 1510.0 -476.5Q1522 -469 1529.5 -458.0Q1537 -447 1537 -431Q1537 -390 1518.0 -361.5Q1499 -333 1470 -333Q1453 -333 1446.0 -336.0Q1439 -339 1434.5 -342.0Q1430 -345 1424.0 -347.5Q1418 -350 1402 -350Q1387 -350 1373.5 -346.0Q1360 -342 1348.5 -333.5Q1337 -325 1330.5 -312.5Q1324 -300 1324 -285V-65Q1324 -46 1320.5 -28.5Q1317 -11 1301.0 -1.0Q1285 9 1248 9ZM1812 17Q1765 17 1718.5 -1.5Q1672 -20 1634.0 -54.0Q1596 -88 1574.0 -135.5Q1552 -183 1552 -241Q1552 -295 1572.0 -341.5Q1592 -388 1628.0 -424.0Q1664 -460 1710.5 -480.5Q1757 -501 1810 -501Q1882 -501 1940.5 -466.5Q1999 -432 2034.0 -373.0Q2069 -314 2069 -242Q2069 -181 2046.5 -133.5Q2024 -86 1986.5 -52.0Q1949 -18 1903.5 -0.5Q1858 17 1812 17ZM1810 -134Q1834 -134 1859.0 -146.0Q1884 -158 1901.0 -182.0Q1918 -206 1918 -243Q1918 -275 1904.0 -299.0Q1890 -323 1865.5 -336.5Q1841 -350 1809 -350Q1779 -350 1755.5 -336.0Q1732 -322 1717.5 -297.5Q1703 -273 1703 -242Q1703 -206 1719.5 -181.5Q1736 -157 1761.0 -145.5Q1786 -134 1810 -134ZM2304 10Q2277 10 2262.5 0.0Q2248 -10 2241.5 -24.0Q2235 -38 2231 -48L2090 -397Q2083 -421 2083.5 -437.5Q2084 -454 2095.5 -465.5Q2107 -477 2132 -486Q2170 -502 2194.0 -495.0Q2218 -488 2230 -454L2304 -253L2370 -438Q2374 -448 2381.0 -460.5Q2388 -473 2402.5 -483.0Q2417 -493 2442 -493Q2469 -493 2484.0 -483.0Q2499 -473 2506.5 -460.0Q2514 -447 2517 -438L2583 -253L2653 -442Q2667 -479 2690.0 -492.0Q2713 -505 2751 -489Q2786 -474 2799.0 -452.0Q2812 -430 2796 -396L2655 -48Q2651 -37 2644.0 -23.0Q2637 -9 2623.0 0.5Q2609 10 2584 10Q2558 10 2544.0 1.5Q2530 -7 2522.5 -21.0Q2515 -35 2510 -49L2443 -233L2377 -49Q2370 -31 2364.0 -17.5Q2358 -4 2344.5 3.0Q2331 10 2304 10Z"
WORD_VB = "8 -800 2797 901"
WORD_W, WORD_H = 2797, 901
INK = "#1A2035"
SKY = "#5B7BF0"
RED = "#e5131d"  # legacy ARIYA red, kept for reference only
G1, G2, G3 = "#9DB8FF", "#C9B6F5", "#FFB8D2"  # sky, lavender, pink

_n = [0]
def mark_inner(uid):
    """The gem arrow as SVG children of a 0 0 64 64 box. uid keeps gradient ids unique on a page."""
    g = "".join(f'<linearGradient id="g{uid}{i}" gradientUnits="userSpaceOnUse" x1="{v[0]}" y1="{v[1]}" x2="{v[2]}" y2="{v[3]}"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>' for i, (_, a, b, v) in enumerate(FACETS))
    body = "".join(f'<path fill="url(#g{uid}{i})" d="{FACET_D[i]}"/>' for i in range(len(FACETS)))
    return f'<defs><clipPath id="c{uid}"><path d="{SIL_D}"/></clipPath>{g}</defs><g clip-path="url(#c{uid})">{body}</g>'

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
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} 64">{mark_inner("l")}<g transform="translate(80 6.4) scale({k:.6f}) translate(-8 800)"><path fill="{color}" d="{WORD_D}"/></g></svg>'
FAVICON_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{mark_inner("f")}</svg>'
LOGO_SVG = _lockup(INK)
LOGO_WHITE_SVG = _lockup("#FFFFFF")
WORD_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{WORD_VB}"><path fill="{INK}" d="{WORD_D}"/></svg>'

import os
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "Fredoka-SemiBold.ttf")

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
