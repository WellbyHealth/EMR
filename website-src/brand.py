"""Arrow brand: a sky blue rounded-square app icon with a white arrowhead mark (an upward arrow with a notched base; replaced the single-storey "a" in Dec 2026), and an "Arrow" wordmark (the company was renamed from ARIYA to Arrow in Dec 2026).
The wordmark is Inter Display SemiBold, kerned and converted to outlines. Its viewBox is 1918 units tall with the
capitals centred vertically, so the wordmark lines up with the centre of the icon when both share a row."""
# The mark, in the icon's 64x64 box: apex, right corner, notch, left corner. Drawn from the reference
# (height 36, width 28.4, notch 6.4 deep, so the proportions of the supplied shape), centred in the tile.
MARK_PTS = [(32, 13.5), (46.2, 49.5), (32, 43.1), (17.8, 49.5)]
MARK_D = "M32 13.5L46.2 49.5L32 43.1L17.8 49.5Z"
WORD_D = "M13 0H297L419 -356H997L1116 0H1407L877 -1490H545ZM493 -573 565 -783C610 -920 655 -1063 711 -1251C767 -1063 811 -920 855 -783L925 -573ZM1532 0H1784V-598C1784 -763 1877 -846 1997 -846C2047 -846 2097 -841 2116 -838V-1062C2096 -1064 2068 -1066 2034 -1066C1898 -1066 1817 -1002 1778 -881H1775V-1056H1532ZM2272 0H2524V-598C2524 -763 2617 -846 2737 -846C2787 -846 2837 -841 2856 -838V-1062C2836 -1064 2808 -1066 2774 -1066C2638 -1066 2557 -1002 2518 -881H2515V-1056H2272ZM3460 24C3771 24 3981 -199 3981 -527C3981 -855 3771 -1080 3460 -1080C3149 -1080 2939 -855 2939 -527C2939 -199 3149 24 3460 24ZM3460 -187C3297 -187 3194 -316 3194 -527C3194 -739 3298 -869 3460 -869C3621 -869 3725 -738 3725 -527C3725 -317 3622 -187 3460 -187ZM4356 0H4616L4746 -440C4775 -538 4801 -641 4827 -744C4854 -641 4880 -538 4908 -440L5036 0H5298L5625 -1056H5357L5248 -655C5215 -530 5184 -396 5154 -265C5121 -396 5089 -530 5055 -655L4944 -1056H4711L4599 -655C4564 -529 4532 -394 4499 -263C4467 -394 4437 -529 4404 -655L4295 -1056H4030Z"
WORD_VB = "13 -1692 5612 1918"
WORD_W, WORD_H = 5612, 1918
RED = "#e5131d"  # legacy brand red, kept for reference only
G1, G2, G3 = "#9DB8FF", "#C9B6F5", "#FFB8D2"  # sky, lavender, pink
INK = "#1A2035"
_n = [0]
def _grad(uid):
    return f'<defs><linearGradient id="ag{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{G1}"/><stop offset=".55" stop-color="{G2}"/><stop offset="1" stop-color="{G3}"/></linearGradient></defs>'
SKY = "#5B7BF0"
def _tile(uid):
    return f'<rect width="64" height="64" rx="15" fill="{SKY}"/><path fill="#fff" d="{MARK_D}"/>'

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
LOGO_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {64 + 18 + int(64 * WORD_W / WORD_H * .8)} 64">{_tile("l")}<g transform="translate(82 6) scale({64*.8/WORD_H:.6f}) translate(-13 1692)"><path fill="{INK}" d="{WORD_D}"/></g></svg>'

def draw_icon(im, x, y, n, radius=.234):
    """Paste the app icon (n x n) onto a PIL image: sky tile, white arrowhead."""
    from PIL import Image, ImageDraw, ImageFont
    S = n * 4
    hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
    g = Image.new("RGBA", (S, S), hx(SKY) + (255,))
    m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, S - 1, S - 1), radius=int(S * radius), fill=255)
    t = Image.new("RGBA", (S, S), (0, 0, 0, 0)); t.paste(g, (0, 0), m); d = ImageDraw.Draw(t)
    d.polygon([(x0 * S / 64, y0 * S / 64) for x0, y0 in MARK_PTS], fill="white")
    t = t.resize((n, n), Image.LANCZOS)
    im.paste(t, (int(x), int(y)), t)

def draw_word(d, x, y, size, color):
    from PIL import ImageFont
    d.text((x, y), "Arrow", font=ImageFont.truetype(FONT, size), fill=color)
