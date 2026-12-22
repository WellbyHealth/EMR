"""One button style for the three sites (Dec 22, Yaniv: "our pills and arrows should be just like theirs").

apply() runs on every finished page. It gives each call to action the same markup, `<a class="go">Label<svg class="go-a"></a>`,
whatever the section that built it used before, and swaps every chevron arrow for the same drawn arrow. The look is in
assets/cta.css:
  go            text, then an arrow in a soft gray circle (white backgrounds)
  go go-inv     the same in white, on navy
  go go-glass   a frosted pill, with the arrow in a soft circle (the home hero, and buttons on navy cards)
  go go-2       a quieter link: gray text and a bare arrow
The header's own Book a demo keeps its btn-cta class and is a small solid pill.
"""
import re

PATHS = '<path d="M14 6l6 6-6 6"/><path d="M19 12H4"/>'
ARW = f'<svg class="go-a" viewBox="0 0 24 24" aria-hidden="true">{PATHS}</svg>'
OLD = {"btn", "btn-cta", "lbtn", "fb", "fb-dark", "fb-blue", "fb-white", "sx-ghost", "h2-b", "h2-go1", "h2-more", "cs-more",
       "po-go", "po-sm", "po-inv", "pt-go", "ib-btn", "mp-lite"}
PRIMARY = {"btn-cta", "lbtn", "fb-dark", "fb-blue", "h2-go1", "po-go"}
SECOND = {"sx-ghost", "fb-white", "h2-more", "cs-more", "po-sm", "mp-lite"}
GLASS = {"pt-go", "ib-btn"}
_AR = re.compile(r'<svg class="ar"[^>]*>.*?</svg>', re.S)
_NV = re.compile(r'(<svg )(?:viewBox="0 0 16 16")( aria-hidden="true">)<path d="M6 4l4 4-4 4"/></svg>')
_TAG = re.compile(r'<(a|button)\b([^>]*)>((?:(?!</?(?:a|button)\b).)*)</\1>', re.S)
_SKIP = re.compile(r'<(script|style|header)\b.*?</\1>|<div class="mcta.*?</div>', re.S)


def _one(m):
    tag, attrs, inner = m.groups()
    cm = re.search(r'\bclass=(?:"([^"]*)"|([^\s">]+))', attrs)
    cls = ((cm[1] if cm[1] is not None else cm[2]) if cm else "").split()
    has = set(cls)
    arrow = 'class="ar"' in inner
    if tag == "button" and not has & (GLASS | {"fb-white"}): return m[0]  # form buttons and controls keep their own style
    text = re.sub(r"<[^>]+>", "", inner).strip()
    if has & GLASS: kind = "go go-glass"
    elif has & SECOND and not (has & {"fb-white"} and text == "Book a demo"): kind = "go go-2"
    elif has & PRIMARY or has & {"fb-white"}: kind = "go"
    elif not cls and arrow: kind = "go go-2"
    else: return m[0]
    if "po-inv" in has: kind += " go-inv"
    label = re.sub(r"<i>\s*<svg.*?</svg>\s*</i>|<svg.*?</svg>", "", inner, flags=re.S).strip()
    keep = " ".join([kind] + [c for c in cls if c not in OLD])
    attrs = attrs.replace(cm[0], f'class="{keep}"', 1) if cm else f'{attrs} class="{keep}"'
    return f"<{tag}{attrs}>{label}{'' if tag == 'button' and 'go-2' in kind else ARW}</{tag}>"


def apply(doc):
    out, i = [], 0
    for s in _SKIP.finditer(doc):  # the header, the floating bar and scripts are left as they are, apart from their arrows
        out += [_TAG.sub(_one, doc[i:s.start()]), s[0]]
        i = s.end()
    out.append(_TAG.sub(_one, doc[i:]))
    doc = "".join(out)
    doc = _AR.sub(f'<svg class="ar" viewBox="0 0 24 24" aria-hidden="true">{PATHS}</svg>', doc)
    return doc
