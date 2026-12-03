"""Painted backdrops generated with FLORA (original ARIYA scenes).
Each painting lives at website/img/paint/<name>-<w>.webp; prepare_paint.py makes those sizes.
Until a painting's files exist, the page falls back to the drawn SVG scene passed in."""
import os
DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "website", "img", "paint")
WIDTHS = {"hero-bg": (1280, 1920, 2560), "hero-fg": (1280, 1920, 2560), "footer": (1280, 1920, 2560), "pagehead": (1280, 1920, 2560),
          "landscape": (960, 1600, 2400), "feat-sky": (480, 800, 1200), "feat-valley": (480, 800, 1200), "feat-sunset": (480, 800, 1200), "card-olive": (480, 800, 1200)}
RATIO = {"hero-bg": (21, 9), "hero-fg": (21, 9), "footer": (21, 9), "pagehead": (21, 9), "landscape": (16, 9)}

def have(name):
    return all(os.path.exists(os.path.join(DIR, f"{name}-{w}.webp")) for w in WIDTHS[name])

def paint(name, fallback="", cls="", sizes="100vw", eager=False):
    """An <img> of the painting, or the fallback HTML when the painting isn't in the repo yet."""
    if not have(name):
        return f'<div class="{cls}">{fallback}</div>' if fallback else ""
    ws = WIDTHS[name]; rw, rh = RATIO.get(name, (1, 1))
    srcset = ", ".join(f"/img/paint/{name}-{w}.webp {w}w" for w in ws)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return f'<img class="{cls} painted-img" src="/img/paint/{name}-{ws[1]}.webp" srcset="{srcset}" sizes="{sizes}" width="{ws[-1]}" height="{ws[-1] * rh // rw}" alt="" {load} decoding="async">'
