"""Painted backdrops generated with FLORA (original ARIYA scenes).
Each painting lives at website/img/paint/<name>-<w>.webp; prepare_paint.py makes those sizes.
Until a painting's files exist, the page falls back to the drawn SVG scene passed in."""
import os
DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "website", "img", "paint")
WIDTHS = {"hero-bg": (1280, 1920, 2560), "hero-fg": (1280, 1920, 2560), "footer": (1280, 1920, 2560), "pagehead": (1280, 1920, 2560),
          "landscape": (960, 1600, 2400), "feat-sky": (480, 800, 1200), "feat-valley": (480, 800, 1200), "feat-sunset": (480, 800, 1200), "card-olive": (480, 800, 1200)}
RATIO = {"hero-bg": (21, 9), "hero-fg": (21, 9), "footer": (21, 9), "pagehead": (21, 9), "landscape": (16, 9)}

# FLORA-hosted originals (project "ARIYA website paintings"). media.flora.ai resizes on the fly
# with ?tr=w-<width>, so the site hotlinks them like its other FLORA images.
_B = "https://media.flora.ai/node-inputs/2026/12/3/px7f8y72vp0w6y64bac1g7tfp58gtdrb/gen-"
REMOTE = {"hero-bg": _B + "m171dn32bzk55q4n3pkzyr7xd58kcmq6-0.png", "feat-sky": _B + "m17372z9tkf44pmqnffy1vv3r58kczjs-0.png",
          "feat-valley": _B + "m17fjyycjqwgr5xyjp6a58c1ph8kdf8n-0.png", "feat-sunset": _B + "m179h5gc2z46s7f8syvr3dper18kdjhp-0.png",
          "landscape": _B + "m17a3ej47s33d27g90pe6kbgmh8kdzk7-0.png", "footer": _B + "m17df9q4jnna8fn8n8r6trk8cd8kdmxj-0.png",
          "pagehead": _B + "m174qw2cyvnpmk8tbwrzraa0858kds7h-0.png", "card-olive": _B + "m17ep0jmfydfgxrd4jgvw16yes8kc9g3-0.png",
          "hero-fg": _B + "m17a8tznm5hd0x3d7gxxm337858kcckq-0.png"}

def _src(name, w):
    if name in REMOTE and not _local(name):
        return f"{REMOTE[name]}?tr=w-{w}" + ""
    return f"/img/paint/{name}-{w}.webp"

def _local(name):
    return all(os.path.exists(os.path.join(DIR, f"{name}-{w}.webp")) for w in WIDTHS[name])

def have(name):
    return _local(name) or name in REMOTE

def _old_have(name):
    return all(os.path.exists(os.path.join(DIR, f"{name}-{w}.webp")) for w in WIDTHS[name])

def paint(name, fallback="", cls="", sizes="100vw", eager=False):
    """An <img> of the painting, or the fallback HTML when the painting isn't in the repo yet."""
    if not have(name):
        return f'<div class="{cls}">{fallback}</div>' if fallback else ""
    ws = WIDTHS[name]; rw, rh = RATIO.get(name, (1, 1))
    srcset = ", ".join(f"{_src(name, w)} {w}w" for w in ws)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return f'<img class="{cls} painted-img" src="{_src(name, ws[1])}" srcset="{srcset}" sizes="{sizes}" width="{ws[-1]}" height="{ws[-1] * rh // rw}" alt="" {load} decoding="async">'
