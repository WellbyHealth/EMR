"""ARIYA brand: a pastel (sky to lavender to pink) rounded-square app icon with a dark ink single-storey "a" (was red until the Dec 2026 clay refresh), and a lowercase "ariya" wordmark.
Wordmark and icon letter are Inter Display SemiBold (single-storey a, cv11), converted to outlines."""
ICON_A = "M520 21C658 21 773 -39 839 -159H842V0H1089V-1056H842V-909H838C773 -1021 655 -1077 518 -1077C247 -1077 63 -854 63 -529C63 -200 244 21 520 21ZM579 -190C423 -190 318 -310 318 -529C318 -747 423 -868 579 -868C744 -868 852 -734 852 -529C852 -323 744 -190 579 -190Z"
ICON_T = "translate(14.89 47.69) scale(0.02971)"
WORD_D = "M520 21C658 21 773 -39 839 -159H842V0H1089V-1056H842V-909H838C773 -1021 655 -1077 518 -1077C247 -1077 63 -854 63 -529C63 -200 244 21 520 21ZM579 -190C423 -190 318 -310 318 -529C318 -747 423 -868 579 -868C744 -868 852 -734 852 -529C852 -323 744 -190 579 -190ZM1303 0H1555V-598C1555 -763 1648 -846 1768 -846C1818 -846 1868 -841 1887 -838V-1062C1867 -1064 1839 -1066 1805 -1066C1669 -1066 1588 -1002 1549 -881H1546V-1056H1303ZM2022 0H2274V-1056H2022ZM2148 -1213C2234 -1213 2299 -1275 2299 -1357C2299 -1438 2234 -1500 2148 -1500C2062 -1500 1997 -1438 1997 -1357C1997 -1275 2062 -1213 2148 -1213ZM2507 418H2672C2825 418 2929 339 2992 174L3464 -1056H3200L3007 -506C2980 -428 2955 -350 2931 -272C2907 -350 2881 -428 2855 -506L2661 -1056H2394L2801 -6L2762 96C2732 179 2700 213 2632 213H2507ZM3992 21C4130 21 4245 -39 4311 -159H4314V0H4561V-1056H4314V-909H4310C4245 -1021 4127 -1077 3990 -1077C3719 -1077 3535 -854 3535 -529C3535 -200 3716 21 3992 21ZM4051 -190C3895 -190 3790 -310 3790 -529C3790 -747 3895 -868 4051 -868C4216 -868 4324 -734 4324 -529C4324 -323 4216 -190 4051 -190Z"
WORD_VB = "63 -1500 4498 1918"
RED = "#e5131d"  # legacy brand red, kept for reference only
G1, G2, G3 = "#9DB8FF", "#C9B6F5", "#FFB8D2"  # sky, lavender, pink
INK = "#1C2340"
_n = [0]
def _grad(uid):
    return f'<defs><linearGradient id="ag{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{G1}"/><stop offset=".55" stop-color="{G2}"/><stop offset="1" stop-color="{G3}"/></linearGradient></defs>'
def _tile(uid):
    return f'{_grad(uid)}<rect width="64" height="64" rx="15" fill="url(#ag{uid})"/><path fill="{INK}" transform="{ICON_T}" d="{ICON_A}"/>'

FONT = "/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf"

def icon_svg(cls="mk", size=None):
    s = f' width="{size}" height="{size}"' if size else ""
    _n[0] += 1
    return f'<svg class="{cls}" viewBox="0 0 64 64"{s} aria-hidden="true" focusable="false">{_tile(_n[0])}</svg>'

def word_svg(cls="wm"):
    return f'<svg class="{cls}" viewBox="{WORD_VB}" aria-hidden="true" focusable="false"><path fill="currentColor" d="{WORD_D}"/></svg>'

def logo_html():
    return icon_svg() + word_svg()

FAVICON_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{_tile("f")}</svg>'
LOGO_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {64 + 18 + int(64 * (4498) / (1918) * .8)} 64">{_tile("l")}<g transform="translate(82 6) scale({64*.8/(1918):.6f}) translate(-63 1500)"><path fill="{INK}" d="{WORD_D}"/></g></svg>'

def draw_icon(im, x, y, n, radius=.234):
    """Paste the app icon (n x n) onto a PIL image."""
    from PIL import Image, ImageDraw, ImageFont
    S = n * 4
    hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
    c1, c2, c3 = hx(G1), hx(G2), hx(G3)
    g = Image.new("RGBA", (S, S))
    gp = g.load()
    for yy in range(S):
        for xx in range(S):
            k = (xx + yy) / (2 * S - 2)
            a, b, f = (c1, c2, k / .55) if k < .55 else (c2, c3, (k - .55) / .45)
            gp[xx, yy] = tuple(int(a[i] + (b[i] - a[i]) * f) for i in range(3)) + (255,)
    m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, S - 1, S - 1), radius=int(S * radius), fill=255)
    t = Image.new("RGBA", (S, S), (0, 0, 0, 0)); t.paste(g, (0, 0), m); d = ImageDraw.Draw(t)
    f = ImageFont.truetype(FONT, int(S * .69))
    bb = d.textbbox((0, 0), "a", font=f, features=["cv11"])
    d.text(((S - (bb[2] - bb[0])) / 2 - bb[0], (S - (bb[3] - bb[1])) / 2 - bb[1]), "a", font=f, fill=INK, features=["cv11"])
    t = t.resize((n, n), Image.LANCZOS)
    im.paste(t, (int(x), int(y)), t)

def draw_word(d, x, y, size, color):
    from PIL import ImageFont
    d.text((x, y), "ariya", font=ImageFont.truetype(FONT, size), fill=color, features=["cv11"])
