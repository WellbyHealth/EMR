"""ARIYA brand mark: a roof-shaped A with an arched doorway ("your whole practice, under one roof")."""
import math
MARK_D = "M32 3 L63 31 L54 31 L60 61 L42 61 L42 51 A10 10 0 0 0 22 51 L22 61 L4 61 L10 31 L1 31 Z M32 17 L37.5 31 L26.5 31 Z"

def mark_svg(size=None, fill="#e5131d", cls="mk"):
    s = f' width="{size}" height="{size}"' if size else ""
    return f'<svg class="{cls}" viewBox="0 0 64 64"{s} aria-hidden="true" focusable="false"><path fill="{fill}" fill-rule="evenodd" d="{MARK_D}"/></svg>'

def _outline():
    pts = [(32, 3), (63, 31), (54, 31), (60, 61), (42, 61), (42, 51)]
    for i in range(1, 24):  # arch from (42,51) over the top to (22,51), centre (32,51), r=10
        a = math.pi * i / 24
        pts.append((32 + 10 * math.cos(a), 51 - 10 * math.sin(a)))
    pts += [(22, 51), (22, 61), (4, 61), (10, 31), (1, 31)]
    return pts

def mark_mask(n):
    """Anti-aliased 'L' mask of the mark at n x n pixels (rendered 4x, then downsampled)."""
    from PIL import Image, ImageDraw
    S = n * 4; k = S / 64
    m = Image.new("L", (S, S), 0); d = ImageDraw.Draw(m)
    d.polygon([(x * k, y * k) for x, y in _outline()], fill=255)
    d.polygon([(32 * k, 17 * k), (37.5 * k, 31 * k), (26.5 * k, 31 * k)], fill=0)
    return m.resize((n, n), Image.LANCZOS)

def paste_mark(im, x, y, n, color):
    from PIL import Image
    im.paste(Image.new("RGB", (n, n), color), (int(x), int(y)), mark_mask(n))

FAVICON_SVG = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#e5131d" fill-rule="evenodd" d="{MARK_D}"/></svg>'
