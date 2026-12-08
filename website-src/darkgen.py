"""Dark mode for the marketing site, generated from the light stylesheets.

The site's colours live in thousands of rules across tokens.css, site.css and system.css. Rather than hand-copy each one,
this reads every rule that sets a colour and writes the same selector again inside @media (prefers-color-scheme: dark),
with the colour moved to its dark counterpart. Same selectors, same order, so the cascade behaves exactly as in light mode.

How colours move:
- backgrounds and borders that are light become dark surfaces; dark ones (ink bands, buttons) stay as they are
- text, icon fills and strokes that are dark become light; light text (white on a button) stays
- saturated brand colours (Arrow blue, status colours) keep their hue and are only lifted a little for contrast
- custom properties follow whichever way the property that uses them most points (text or surface)
Hand-written fixes for the few places the rules can't infer go in DARK_EXTRA at the end.
"""
import colorsys, re

HEX = re.compile(r"#([0-9a-fA-F]{3,8})\b")
RGB = re.compile(r"rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)")
NAMED = {"white": "#ffffff", "#fff": "#ffffff", "black": "#000000"}
BG_PROPS = {"background", "background-color", "background-image", "border", "border-color", "border-top", "border-bottom",
            "border-left", "border-right", "border-top-color", "border-bottom-color", "outline", "outline-color", "box-shadow",
            "--bg", "caret-color", "column-rule", "text-decoration-color", "accent-color"}
FG_PROPS = {"color", "fill", "stroke", "-webkit-text-fill-color"}
SURF_BG = (0.075, 0.08, 0.10)  # page base in dark: #131419-ish


def _parse(m_hex=None, m_rgb=None):
    if m_hex:
        h = m_hex.group(1)
        if len(h) in (3, 4): h = "".join(c * 2 for c in h)
        r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        a = int(h[6:8], 16) / 255 if len(h) == 8 else None
        return r, g, b, a
    r, g, b = (float(m_rgb.group(i)) / 255 for i in (1, 2, 3))
    a = m_rgb.group(4)
    if a is not None: a = float(a[:-1]) / 100 if a.endswith("%") else float(a)
    return r, g, b, a


def _fmt(r, g, b, a):
    r, g, b = (max(0, min(255, round(x * 255))) for x in (r, g, b))
    return f"rgba({r},{g},{b},{a:.3g})" if a is not None and a < 1 else f"#{r:02x}{g:02x}{b:02x}"


def _move(rgba, kind):
    """kind 'bg': light surfaces go dark. kind 'fg': dark ink goes light."""
    r, g, b, a = rgba
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if a is not None and a < 1 and l < 0.35 and kind == "bg":
        # translucent dark lines and shades on light (rgba(43,27,6,.12)) become translucent light lines on dark
        return _fmt(1, 1, 1, min(1, a * 0.9), )
    if a is not None and a < 1 and l > 0.85 and kind == "fg":
        return _fmt(r, g, b, a)
    vivid = s > 0.35 and 0.25 < l < 0.75
    if vivid:  # brand and status colours keep their hue; lift dark ones so they read on a dark page
        if kind == "fg" and l < 0.5: l = min(0.72, l + 0.22)
        return _fmt(*colorsys.hls_to_rgb(h, l, s), a)
    if kind == "bg":
        if l < 0.5: return _fmt(r, g, b, a)  # already dark: ink bands, dark buttons
        # 1.0 -> base surface, 0.9 -> a slightly raised surface, tints keep a whisper of their hue
        nl = 0.075 + (1 - l) * 0.55
        return _fmt(*colorsys.hls_to_rgb(h, nl, min(s, 0.25)), a)
    if l > 0.5: return _fmt(r, g, b, a)  # already light text
    nl = 0.96 - l * 0.55
    return _fmt(*colorsys.hls_to_rgb(h, nl, min(s, 0.2)), a)


def _recolor(value, kind):
    value = re.sub(r"(?<![\w-])white(?![\w-])", "#ffffff", value)
    value = re.sub(r"(?<![\w-])black(?![\w-])", "#000000", value)
    value = HEX.sub(lambda m: _move(_parse(m_hex=m), kind), value)
    value = RGB.sub(lambda m: _move(_parse(m_rgb=m), kind), value)
    return value


def _has_color(v):
    return bool(HEX.search(v) or RGB.search(v) or re.search(r"(?<![\w-])(white|black)(?![\w-])", v))


def _blocks(css):
    """Yield (prelude, body) for each rule, flattening one level of @media (kept as prelude)."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    i, n = 0, len(css)
    out = []
    while i < n:
        j = css.find("{", i)
        if j < 0: break
        pre = css[i:j].strip()
        depth, k = 1, j + 1
        while k < n and depth:
            if css[k] == "{": depth += 1
            elif css[k] == "}": depth -= 1
            k += 1
        body = css[j + 1:k - 1]
        if pre.startswith("@media") or pre.startswith("@supports"):
            for p2, b2 in _blocks(body): out.append(((pre,) + (p2 if isinstance(p2, tuple) else (p2,)), b2))
        elif not pre.startswith("@"):
            out.append(((pre,), body))
        i = k
    return out


def _decls(body):
    for d in re.split(r";(?![^(]*\))", body):
        if ":" not in d: continue
        p, v = d.split(":", 1)
        yield p.strip(), v.strip()


def _var_kinds(css):
    """Decide per custom property whether it is mostly used as text (fg) or as a surface (bg)."""
    votes = {}
    for pre, body in _blocks(css):
        for p, v in _decls(body):
            for name in re.findall(r"var\((--[\w-]+)", v):
                k = "fg" if p in FG_PROPS else "bg" if (p in BG_PROPS or p.startswith("border") or p.startswith("background")) else None
                if k: votes.setdefault(name, {"fg": 0, "bg": 0})[k] += 1
    return {n: ("fg" if c["fg"] > c["bg"] else "bg") for n, c in votes.items()}


def generate(*sheets):
    css = "\n".join(sheets)
    kinds = _var_kinds(css)
    rules = []
    for pre, body in _blocks(css):
        out = []
        for p, v in _decls(body):
            if not _has_color(v): continue
            if p.startswith("--"):
                k = kinds.get(p)
                if not k: continue
            elif p in FG_PROPS: k = "fg"
            elif p in BG_PROPS or p.startswith("border") or p.startswith("background"): k = "bg"
            else: continue
            nv = _recolor(v, k)
            if nv != v: out.append(f"{p}:{nv}")
        if out:
            sel = pre[-1]
            media = [m for m in pre[:-1]]
            rule = f"{sel}{{{';'.join(out)}}}"
            for m in reversed(media): rule = f"{m}{{{rule}}}"
            rules.append(rule)
    return ("/* Generated by website-src/darkgen.py from tokens.css, site.css and system.css. Do not edit; edit DARK_EXTRA. */\n"
            "@media (prefers-color-scheme: dark){\n:root{color-scheme:dark}\n" + "\n".join(rules) + "\n" + DARK_EXTRA + "\n}\n")


DARK_EXTRA = """
/* hero app panel: a quiet slate wash instead of the light grey-blue */
.hq-panel{background:linear-gradient(160deg,#2A3038 0%,#20252C 55%,#1A1E24 100%)}
.hq-pt{background:#1F2329}
/* hero sky: a deeper night version of the same mesh, text stays white */
.hz{background:#131419}
.hz-sky{--sk-base:linear-gradient(165deg,#121A4A 0%,#18225E 50%,#1C2A72 100%);--sk-1:#3550CC;--sk-2:#4B36A8;--sk-3:#1B6A9A;--sk-4:#5B7BF0;--sk-5:#9A4C88;--sk-o4:.35;--sk-o5:.32}
.hz-sky::after{background:radial-gradient(ellipse 46% 44% at 50% 36%,rgba(8,10,40,.45),transparent 100%)}
.hz .hz-h1{color:#fff}.hz .hz-cat,.hz .hz-sub{color:#DDE3F7}
.hz .hz-btn .fb-blue{background:#fff!important;border-color:#fff!important;color:#1A2035!important}
.hz .hz-btn .fb-white{background:rgba(255,255,255,.1);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.4)}
.hz .hz-cat .hz-trio span{background:rgba(255,255,255,.12);color:#fff}
.hz-sky-b .hz-sky{--sk-base:linear-gradient(165deg,#161A2C 0%,#1A1A30 55%,#14202C 100%);--sk-1:#3E5BD8;--sk-2:#6A55C8;--sk-3:#2B7FA8;--sk-4:#B0638E;--sk-5:#A8704E;--sk-o4:.32;--sk-o5:.26}
.hz-sky-b .hz-h1{color:#F2F3F7}.hz-sky-b .hz-cat,.hz-sky-b .hz-sub{color:#D6D9E4}
.hz-sky-b .hz-cat .hz-trio span{background:rgba(255,255,255,.1);color:#C9D4FB;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.hz-sky-b .hz-btn .fb-white{background:rgba(255,255,255,.1);color:#F2F3F7;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
.hz-sky-b .hz-sky::after{background:radial-gradient(ellipse 46% 44% at 50% 36%,rgba(10,12,24,.5),transparent 100%)}
.hz-sky-b .hz-btn .fb-blue{background:#3E5BD8!important;border-color:#3E5BD8!important;color:#fff!important}
html,body{background:#131419}
img{color-scheme:light}
.ftr-word{opacity:.35}
/* watercolor washes behind product shots read as a spotlight on dark: keep them as a soft hint */
.hz-wash,[class*="-wash"]{opacity:.28}
/* watercolor cards keep their light-mode ink, since the paint behind them stays light */
.ft-c .ft-t h3,.ft-c .ft-t b{color:#1A2035}
.ft-c .ft-t p{color:#4A5068}
.ft-c .ft-t a,.ft-c .bf-more{color:#1A2035}
.chat-h{background:#23252E!important}
.chat-f button[type=submit],.chat-f button:last-child{background:#3E5BD8!important;color:#fff!important}
.chat-fab{background:#2A2C35!important;color:#F2F3F7!important;box-shadow:0 12px 32px -8px rgba(0,0,0,.6)!important}
"""
