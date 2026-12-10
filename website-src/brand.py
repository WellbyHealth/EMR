"""Arrow brand, in the calm Fernand-style system (Dec 2026): flat colour, one blue, navy ink, Inter everywhere.
The mark is an upward arrowhead with a notched base and softly rounded corners, folded down its spine into two flat
planes: ARIYA blue #5B7BF0 on the lit side, action blue #3E5BD8 on the other. No gradients, no tile. The wordmark is
"ARROW" in Montserrat Medium capitals, tracked +70 and converted to outlines, with one custom letter: the A has no
crossbar, so it reads as an arrowhead. Navy ink #1C2340 (white on dark). Its viewBox is 901 units tall with the capitals centred vertically, so it lines up with the centre of the mark in a row.
The logo is the wordmark alone (Dec 2026). Since Dec 9 the mark is the wordmark's A on its own (A_SVG), used for the favicon, app icons and in-page icons; the gem arrowhead is kept as gem_* for reference.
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

WORD_D = "M-1 0L316 -700L415 -700L733 0L628 0L345 -644L385 -644L102 0ZM907 0L907 -700L1180 -700Q1316 -700 1394 -636Q1472 -571 1472 -456Q1472 -380 1437 -326Q1402 -271 1337 -242Q1272 -213 1180 -213L962 -213L1007 -259L1007 0ZM1375 0L1197 -254L1304 -254L1484 0ZM1007 -249L962 -298L1177 -298Q1273 -298 1322 -340Q1372 -381 1372 -456Q1372 -531 1322 -572Q1273 -613 1177 -613L962 -613L1007 -663ZM1704 0L1704 -700L1977 -700Q2113 -700 2191 -636Q2269 -571 2269 -456Q2269 -380 2234 -326Q2199 -271 2134 -242Q2069 -213 1977 -213L1759 -213L1804 -259L1804 0ZM2172 0L1994 -254L2101 -254L2281 0ZM1804 -249L1759 -298L1974 -298Q2070 -298 2120 -340Q2169 -381 2169 -456Q2169 -531 2120 -572Q2070 -613 1974 -613L1759 -613L1804 -663ZM2817 8Q2737 8 2668 -19Q2600 -46 2550 -94Q2500 -143 2472 -208Q2444 -273 2444 -350Q2444 -427 2472 -492Q2500 -557 2550 -606Q2600 -654 2668 -681Q2736 -708 2817 -708Q2897 -708 2964 -682Q3032 -655 3082 -606Q3133 -558 3160 -493Q3188 -428 3188 -350Q3188 -272 3160 -207Q3133 -142 3082 -94Q3032 -45 2964 -18Q2897 8 2817 8ZM2817 -81Q2875 -81 2924 -101Q2974 -121 3010 -158Q3047 -194 3068 -243Q3088 -292 3088 -350Q3088 -408 3068 -457Q3047 -506 3010 -542Q2974 -579 2924 -599Q2875 -619 2817 -619Q2758 -619 2708 -599Q2659 -579 2622 -542Q2585 -506 2564 -457Q2544 -408 2544 -350Q2544 -292 2564 -243Q2585 -194 2622 -158Q2659 -121 2708 -101Q2758 -81 2817 -81ZM3550 0L3316 -700L3419 -700L3634 -54L3582 -54L3805 -700L3897 -700L4115 -54L4065 -54L4283 -700L4378 -700L4144 0L4039 0L3835 -599L3862 -599L3657 0Z"
WORD_VB = "-1 -800 4379 901"
WORD_W, WORD_H = 4379, 901
INK = "#1C2340"
SKY = "#5B7BF0"
RED = "#e5131d"  # legacy ARIYA red, kept for reference only
G1, G2, G3 = "#9DB8FF", "#C9B6F5", "#FFB8D2"  # sky, lavender, pink

_n = [0]
def mark_inner(uid):
    """The mark as SVG children of a 0 0 64 64 box. uid keeps the clip id unique on a page."""
    body = "".join(f'<path fill="{a}" d="{FACET_D[i]}"/>' for i, (_, a, _b, _v) in enumerate(FACETS))
    return f'<defs><clipPath id="c{uid}"><path d="{SIL_D}"/></clipPath></defs><g clip-path="url(#c{uid})">{body}</g>'

def gem_icon_svg(cls="mk", size=None):
    s = f' width="{size}" height="{size}"' if size else ""
    _n[0] += 1
    return f'<svg class="{cls}" viewBox="0 0 64 64"{s} aria-hidden="true" focusable="false">{mark_inner("m" + str(_n[0]))}</svg>'

def word_svg(cls="wm"):
    return f'<svg class="{cls}" viewBox="{WORD_VB}" aria-hidden="true" focusable="false"><path fill="currentColor" d="{WORD_D}"/></svg>'

def logo_html():
    """Site logo: the ARROW wordmark on its own (the mark stays only as the favicon and app icon)."""
    return word_svg()

def _lockup(color):
    """The logo is the wordmark alone, in a tight box."""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{WORD_VB}"><path fill="{color}" d="{WORD_D}"/></svg>'
GEM_FAVICON_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{mark_inner("f")}</svg>'
LOGO_SVG = _lockup(INK)
LOGO_WHITE_SVG = _lockup("#FFFFFF")
WORD_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{WORD_VB}"><path fill="{INK}" d="{WORD_D}"/></svg>'

# The A on its own (Dec 9, Yaniv): the wordmark's crossbar-less A, as a square mark in navy ink.
A_D = "M-1 0L316 -700L415 -700L733 0L628 0L345 -644L385 -644L102 0Z"
A_VB = "-1 -717 734 734"
A_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{A_VB}"><path fill="{INK}" d="{A_D}"/></svg>'

# The A's own box: 734 wide, 700 tall (x -1..733, y -700..0). Every icon keeps that ratio and is never squeezed to a square.
A_X, A_Y, A_W, A_H = -1, -700, 734, 700

def a_square_vb(frac):
    """A square viewBox that centres the A with its real aspect ratio, the A filling frac of the width."""
    s = round(A_W / frac); cx, cy = A_X + A_W / 2, A_Y + A_H / 2
    return f"{cx - s / 2:g} {cy - s / 2:g} {s} {s}"

# The tab icon (Dec 10): the A at 82% of the square with even air around it, so it sits like other sites' tab icons
# instead of running edge to edge. It turns white when the browser's tabs are dark, so the navy A never disappears.
FAVICON_FRAC = 0.82
FAVICON_VB = a_square_vb(FAVICON_FRAC)
FAVICON_SVG = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{FAVICON_VB}"><style>path{{fill:{INK}}}@media (prefers-color-scheme:dark){{path{{fill:#fff}}}}</style>'
               f'<path d="{A_D}"/></svg>')

# Safari's pinned-tab and favourites mask: one flat shape, no colour (Safari paints it with the link's color).
MASK_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{FAVICON_VB}"><path d="{A_D}"/></svg>'

def icon_svg(cls="mk", size=None):
    s = f' width="{size}" height="{size}"' if size else ""
    return f'<svg class="{cls}" viewBox="{A_VB}"{s} aria-hidden="true" focusable="false"><path fill="currentColor" d="{A_D}"/></svg>'

def render_icon(n, frac, color=INK, bg=None):
    """An n x n PIL image of the A, filling frac of the width at its real 734:700 ratio, centred, drawn straight at n
    pixels (no resampling, so small sizes stay crisp)."""
    import io, cairosvg
    from PIL import Image
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{n}" height="{n}" viewBox="{a_square_vb(frac)}">'
           f'<path fill="#000" d="{A_D}"/></svg>')
    a = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(), output_width=n, output_height=n))).getchannel("A")
    im = Image.new("RGBA", (n, n), bg or (0, 0, 0, 0))
    im.paste(Image.new("RGBA", (n, n), color), (0, 0), a)
    return im

def draw_icon(im, x, y, n, radius=None, pad=2.0, color=INK):
    """Paste the A (n x n box, transparent around it) onto a PIL image. pad is in 64ths of the box."""
    t = render_icon(n, (64 - 2 * pad) / 64, color)
    im.paste(t, (int(x), int(y)), t)

import os

def _sil_points(k, steps=10):
    pts = []
    for a, p, b in _CORNERS:
        for j in range(steps + 1):
            t = j / steps
            pts.append(tuple((1 - t) ** 2 * a[i] + 2 * (1 - t) * t * p[i] + t * t * b[i] for i in (0, 1)))
    return [(x * k, y * k) for x, y in pts]

def draw_gem_icon(im, x, y, n, radius=None, pad=2.0):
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
    """Draw the ARROW wordmark onto the image behind ImageDraw d. size is a font size: caps are 0.72*size tall
    and their top sits at y + 0.24*size, matching where Inter text drawn at (x, y) would put them."""
    import io, cairosvg
    from PIL import Image
    im = d._image; capH = 0.72 * size; x0 = int(WORD_VB.split()[0])
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} -700 {WORD_W} 700"><path fill="#000" d="{WORD_D}"/></svg>'
    w = round(WORD_W * capH / 700); h = round(capH)
    a = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(), output_width=w, output_height=h))).getchannel("A")
    im.paste(Image.new(im.mode, a.size, color), (int(x), int(y + 0.24 * size)), a)
