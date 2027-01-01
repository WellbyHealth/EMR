"""Arrow for every specialty: one "Arrow for <specialty>" site per specialty, each on its own subdomain
(dental.runonarrow.com, ortho.runonarrow.com, ...). Dec 11, Yaniv: "add that 'for surgery' for every specialty, build
same website and landing page for each".

One template, one content file. Every site has the same sections as Arrow for Surgery (surgery-src/build.py): the
module tour hero on the specialty's own sample practice in the app, who it is for, where the money leaks, the visit,
the billing and the follow-through, one patient start to finish, a spotlight, the sample call, five vendors or one,
why we're building it, questions, and the closing band. The words and screens come from sites.py.

All sites are built into one static folder, specialties/, served by one Vercel project (arrow-specialties). Shared
files (assets, images, audio) sit at the root once; each site's pages sit under /<slug>/, and vercel.json maps each
subdomain to its folder. Adding a specialty is one entry in sites.py plus its subdomain.

    python3 specialties-src/build.py
"""
import html, os, re, shutil, sys, json, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAIN = os.path.join(ROOT, "website")
OUT = os.path.join(ROOT, "specialties")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "website-src"))
sys.path.insert(0, HERE)

import devices
from devices import KIND, ALT, SHOTS_V, land
from brand import logo_html, word_svg
from book import book_modal
import calls, cta, lp
from sites import SITES, DOMAIN

E = html.escape
MAIN_URL = "https://runonarrow.com"
ARROW = lp.ARROW
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
IMG = os.path.join(MAIN, "img", "app")


def has(name, kind="web"):
    w, h, ws = KIND[kind]
    w, h = devices.SIZE.get((name, kind), (w, h))
    fk = devices.FILE_KIND.get(kind, kind)
    return any(os.path.exists(os.path.join(IMG, f"{name}-{fk}-{x}.webp")) for x in ws)


def shot(name, kind, sizes, alt, eager=False):
    """An app screen by its exact file base (e.g. tooth--dental), as captured from the app's sample practice."""
    w, h, ws = KIND[kind]
    w, h = devices.SIZE.get((name, kind), (w, h))
    fk = devices.FILE_KIND.get(kind, kind)
    ws = [x for x in ws if os.path.exists(os.path.join(IMG, f"{name}-{fk}-{x}.webp"))]
    assert ws, f"missing screen {name}-{fk}"
    srcset = ", ".join(f"/img/app/{name}-{fk}-{x}.webp?v={SHOTS_V} {x}w" for x in ws)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    dev = f' on {devices.DEVICE[kind]}' if kind in devices.DEVICE else ""
    return (f'<img src="/img/app/{name}-{fk}-{ws[0]}.webp?v={SHOTS_V}" srcset="{srcset}" sizes="{sizes}" width="{w}" height="{h}" '
            f'alt="Arrow{dev}: {E(alt)}" {load} decoding="async">')


def win(name, alt, sizes="(max-width: 900px) 92vw, 1100px"):
    """A desktop screen, with the app's phone layout on phones."""
    w, h, ws = KIND["mob"]
    mob = ", ".join(f"/img/app/{name}-mob-{x}.webp?v={SHOTS_V} {x}w" for x in ws if os.path.exists(os.path.join(IMG, f"{name}-mob-{x}.webp")))
    src = f'<source media="(max-width: 600px)" srcset="{mob}" sizes="80vw" width="{w}" height="{h}">' if mob else ""
    return f'<div class="shot win"><picture>{src}{shot(name, "web", sizes, alt)}</picture></div>'


def scr(S, screen):
    """A screen name in sites.py ("visit") is the app capture of that screen in the site's sample practice."""
    return screen if "--" in screen else f"{screen}--{S['app']}"


# ------------------------------------------------------------------ hero: the module tour
def hero(S):
    flat = [m for _, mods in S["modules"] for m in mods]
    groups, i = [], 0
    for g, mods in S["modules"]:
        items = ""
        for name, line, _, _ in mods:
            items += (f'<li><button type="button" class="hm-i{" on" if i == 0 else ""}" data-i="{i}" aria-pressed="{"true" if i == 0 else "false"}">'
                      f'<span class="hm-n">{E(name)}</span><span class="hm-d"><span>{E(line)}</span></span></button></li>')
            i += 1
        groups.append(f'<li class="hm-g"><p class="hm-gh">{E(g)}</p><ol class="hm-list">{items}</ol></li>')
    screens = "".join(f'<div class="hm-s{" on" if j == 0 else ""}" data-i="{j}">{shot(scr(S, f), "web", "(max-width: 900px) 100vw, 900px", a, eager=(j == 0))}</div>'
                      for j, (_, _, f, a) in enumerate(flat))
    phones = "".join(f'<div class="hm-m{" on" if j == 0 else ""}" data-i="{j}">{shot(scr(S, f), "mh", "(max-width: 900px) 24vw, 320px", a, eager=(j == 0))}</div>'
                     for j, (_, _, f, a) in enumerate(flat))
    trio = ""
    if S.get("trio"):
        a, b = S["trio"]
        trio = f'<span class="hz-trio" aria-label="For {E(a.lower())} and {E(b.lower())}"><span>{E(a)}</span><i aria-hidden="true">+</i><span>{E(b)}</span></span>'
    ph = S["photo"]
    src = lambda w: f"/img/spec/{ph}-{w}.webp"
    return f"""<section class="hq" data-hq><div class="hq-w">
<div class="hq-top"><div class="hq-main"><p class="hq-cat">Arrow for {E(S["label"])}</p><h1 class="hq-h1">{S["h1"]}</h1></div>
<div class="hq-side"><p class="hq-sub"><b class="hq-lead">{E(S["lead"])}</b> {E(S["para"])}</p>
<p class="hq-btn"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a></p></div></div></div>
<div class="hq-stage" data-hm style="--n:{len(flat)}"><div class="hm">
<div class="hm-side"><ol class="hm-groups" aria-label="Arrow for {E(S["label"].lower())}">{"".join(groups)}</ol></div>
<div class="hm-dev"><div class="hm-win"><div class="hm-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>
<div class="hm-scr">{screens}</div></div>
<div class="hm-ph" aria-hidden="true"><div class="hm-pf">{phones}</div></div></div>
<figure class="hm-pt sp-pt" style="--px:{S.get("photo_x", "50%")}"><img src="{src(960)}" srcset="{src(640)} 640w, {src(960)} 960w, {src(1800)} 1800w" sizes="(max-width: 1100px) 1px, 300px" width="960" height="640" alt="{E(S["photo_alt"])}" fetchpriority="high"></figure>
</div></div>
{mobile_tour(S)}
</section>"""


def mobile_tour(S):
    """Phones (from the surgery site's mobile pass): the tour's Mac screens are too small to read on an iPhone, so phones
    get the same modules as a swipeable row of the app's own phone screens, each with its name and line."""
    cards, n = "", sum(len(m) for _, m in S["modules"])
    for g, mods in S["modules"]:
        for name, line, f, a in mods:
            cards += (f'<li class="sg-mt-c"><p class="sg-mt-g">{E(g)}</p><div class="sg-mt-s">{shot(scr(S, f), "mob", "(max-width: 700px) 78vw, 1px", a)}</div>'
                      f'<p class="sg-mt-t"><b>{E(name)}</b> {E(line)}</p></li>')
    return (f'<div class="sg-mt" data-mt><div class="sg-mt-hd"><p class="sg-mt-k">The product, screen by screen</p><p class="sg-mt-n" aria-hidden="true"><span>1</span> of {n}</p></div>'
            f'<ol class="sg-mt-row" aria-label="Arrow for {E(S["label"])}, screen by screen" tabindex="0">{cards}</ol></div>')


# ------------------------------------------------------------------ who it is for
def buyers(S):
    cols = "".join(f'<div class="sg-b"><h3>{E(t)}</h3><p class="sg-bs">{E(s)}</p><ul>' + "".join(f"<li>{CHK}<span>{E(x)}</span></li>" for x in xs) + "</ul></div>"
                   for t, s, xs in S["buyers"])
    h, span = S["buyers_h"]
    return f'''<section class="sg" id="practices"><div class="sg-w"><div class="sg-h"><h2>{E(h)} <span>{E(span)}</span></h2></div>
<div class="sg-two">{cols}</div></div></section>'''


# ------------------------------------------------------------------ where the money leaks
def leaks(S):
    cards = ""
    for t, d, f, a in S["leaks"]:
        # phones get the app's phone layout, cropped to its top, instead of a Mac screen too small to read
        n = scr(S, f) if f else ""
        mob = ", ".join(f"/img/app/{n}-mob-{x}.webp?v={SHOTS_V} {x}w" for x in (900, 600, 390) if f and os.path.exists(os.path.join(IMG, f"{n}-mob-{x}.webp")))
        src = f'<source media="(max-width: 700px)" srcset="{mob}" sizes="88vw">' if mob else ""
        pic = f'<div class="sg-lp"><picture>{src}{shot(n, "web", "(max-width: 900px) 90vw, 560px", a)}</picture></div>' if f else ""
        cards += f'<article class="sg-l{" sg-lx" if not f else ""}"><h3>{E(t)}</h3><p>{E(d)}</p>{pic}</article>'
    h, span = S["leaks_h"]
    return f'''<section class="sg sg-band" id="money"><div class="sg-w"><div class="sg-h"><h2>{E(h)} <span>{E(span)}</span></h2></div>
<div class="sg-leaks">{cards}</div></div></section>'''


# ------------------------------------------------------------------ the visit, the billing and the follow-through
def stack(S):
    items = shots = ""
    for i, (b, s, p, f, a) in enumerate(S["layers"]):
        on = i == 0
        items += (f'<div class="stk-i{" on" if on else ""}" data-i="{i}"><button type="button" aria-expanded="{"true" if on else "false"}" aria-controls="stk-p{i}">'
                  f'<b>{E(b)}</b><span>{E(s)}</span></button><div class="stk-p" id="stk-p{i}"{"" if on else " hidden"}><p>{E(p)}</p></div></div>')
        shots += f'<div class="stk-s{" on" if on else ""}" data-i="{i}" aria-hidden="{"false" if on else "true"}">{win(scr(S, f), a)}</div>'
    h, lead = S["layers_h"]
    return (f'<section class="stk stk-home stk-scroll" id="platform"><div class="stk-w" data-stack><div class="stk-l"><h2>{E(h)}</h2>'
            f'<p class="stk-lead">{E(lead)}</p>'
            f'<div class="stk-list">{items}</div></div><div class="stk-r"><div class="stk-stage">{land(S.get("land", "meadow"))}{shots}</div></div></div></section>')


# ------------------------------------------------------------------ one patient, start to finish
def case(S):
    steps = "".join(f'<li><b>{E(t)}</b><p>{E(d)}</p></li>' for i, (t, d) in enumerate(S["case"]))
    h, span = S["case_h"]
    return f'''<section class="sg"><div class="sg-w"><div class="sg-h"><h2>{E(h)} <span>{E(span)}</span></h2></div>
<ol class="sg-case">{steps}</ol></div></section>'''


# ------------------------------------------------------------------ the specialty's spotlight
def spotlight(S):
    eye, h, span, pts, f, a = S["spot"]
    li = "".join(f"<li>{CHK}<span>{E(p)}</span></li>" for p in pts)
    return f'''<section class="sg sg-band"><div class="sg-w sg-split"><div class="sg-h"><h2>{E(h)} <span>{E(span)}</span></h2>
<ul class="sg-list">{li}</ul><p class="sg-cta"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a></p></div>
<div class="sg-pic">{win(scr(S, f), a, "(max-width: 900px) 92vw, 640px")}</div></div></section>'''


# ------------------------------------------------------------------ the sample call (main site's, where the specialty has one)
def call(S):
    if not S.get("call"):
        return ""
    return calls.spec_section(S["call"]).replace('href="/platform/', f'href="{MAIN_URL}/platform/')


# ------------------------------------------------------------------ five or more vendors, or one
def vendors(S):
    old = "".join(f'<li><b>{E(a)}</b><span>{E(b)}</span></li>' for a, b in S["stack"])
    new = "".join(f"<li>{CHK}<span>{E(x)}</span></li>" for x in S["one"])
    h, span = S["stack_h"]
    return f'''<section class="sg"><div class="sg-w"><div class="sg-h"><h2>{E(h)} <span>{E(span)}</span></h2></div>
<div class="sg-vs"><div class="sg-old"><p class="sg-k">Today</p><ul>{old}</ul></div>
<div class="sg-new"><p class="sg-k">With Arrow</p><div class="sg-wm">{word_svg("sg-wmk")}</div><ul>{new}</ul></div></div></div></section>'''


# ------------------------------------------------------------------ founder
def founder(S):
    # Same draft as the surgery site, told for the specialty: no claims about customers or results.
    return f'''<section class="sg sg-band"><div class="sg-w sg-fd"><blockquote><p>{E(S["why"])}</p>
<footer><b>Yaniv Sadka</b><span>Founder, Arrow</span></footer></blockquote></div></section>'''


# ------------------------------------------------------------------ FAQ (specialty questions first, then the shared ones)
def shared_faq(S):
    ins = S.get("insurance", True)
    qa = [(f"We use {S['incumbent']} today. What does switching look like?",
           "We export your data, map it and import it into Arrow at no cost: patients, charts, appointments and balances. "
           "Your team is trained by role, and most practices are live in under a week."),
          ("Is Arrow HIPAA compliant?", "Yes. We sign a BAA with every practice, data is encrypted in transit and at rest, and every action is recorded in an audit log.")]
    if ins:
        qa.insert(1, ("Are claims submitted electronically today?",
                      "Claims are built and checked in Arrow today. The clearinghouse connection that submits them and posts remittances is in progress, and we'll walk you through its status on the demo."))
    return qa

def faq(S):
    items = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in S["faq"] + shared_faq(S))
    return f'<section class="lp lp-faq" id="faq"><div class="sx-sec sx-faq"><h2>Questions</h2><div class="faq">{items}</div></div></section>'


def close(S):
    src = lambda w: lp.close_src(lp.CLOSE_ART, w)
    return f'''<section class="lp lp-close"><div class="frame"><h2>{E(S["close"])}</h2>
<p class="lc-btns"><a class="fb fb-dark" href="/demo">Book a demo{ARROW}</a></p></div>
<div class="lc-art" aria-hidden="true"><img src="{src(1200)}" srcset="{src(1200)} 1200w, {src(2400)} 2400w, {src(3168)} 3168w" sizes="100vw" width="3168" height="1344" alt="" loading="lazy" decoding="async"></div></section>'''


# ------------------------------------------------------------------ page
def V(path):
    return hashlib.md5(open(os.path.join(OUT, path.lstrip("/")), "rb").read()).hexdigest()[:8]

def site_url(S):
    return f"https://{S['sub']}.{DOMAIN}"

def header(S):
    links = "".join(f'<a href="{u}">{t}</a>' for t, u in (("Who it's for", "#practices"), ("Where money leaks", "#money"), ("Platform", "#platform"), ("Questions", "#faq")))
    return f'''<header class="hdr sg-hdr"><div class="wrap">
<a class="logo" href="/" aria-label="Arrow for {E(S["label"])} home">{logo_html()}<span class="sg-for">for {E(S["label"])}</span></a>
<nav class="nav" aria-label="Main">{links}</nav>
<div class="hdr-cta"><a class="btn btn-cta" href="/demo">Book a demo<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 3.8 12.7 8l-4.2 4.2"/></svg></a></div>
<button class="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button></div></header>'''

def footer(S):
    return f'''<footer class="ftr sg-ftr"><div class="wrap">
<div class="stack"><a class="logo" href="/" aria-label="Arrow for {E(S["label"])} home">{logo_html()}</a><p class="ftr-tag">Arrow for {E(S["label"])}. {E(S["tagline"])}</p></div>
<div><h2 class="fh">Arrow</h2><ul><li><a href="/demo">Book a demo</a></li><li><a href="{MAIN_URL}">Arrow for every specialty</a></li><li><a href="{MAIN_URL}/security">Security and HIPAA</a></li><li><a href="{MAIN_URL}/company">About and contact</a></li></ul></div>
<div class="legal"><span>© 2026 Arrow. Product screens show sample data. <a href="{MAIN_URL}/privacy">Privacy</a>&ensp;<a href="{MAIN_URL}/terms">Terms</a></span><span>HIPAA compliant, with a BAA for every practice</span></div>
</div></footer>'''

def head(S, title, desc, path):
    css = "".join(f'<link rel="stylesheet" href="/assets/{c}?v={V("assets/" + c)}">' for c in ("tokens.css", "site.css", "system.css", "book.css", "mobile.css", "surgery.css", "specialty.css", "cta.css"))
    url = site_url(S)
    og = f'/og/{S["slug"]}.png'
    ogm = (f'<meta property="og:image" content="{url}{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:image" content="{url}{og}">'
           if os.path.exists(os.path.join(HERE, "og", f'{S["slug"]}.png')) else "")
    return f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><script>/Mac|iPhone|iPad|iPod/.test(navigator.platform)||(document.documentElement.classList.add('nf'),document.documentElement.style.setProperty('--apl','Inter'))</script>
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><meta name="robots" content="noindex,follow"><link rel="canonical" href="{url}{path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Arrow for {E(S["label"])}"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{url}{path}">{ogm}<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FFFFFF"><meta name="color-scheme" content="light only">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=swap" rel="stylesheet"></noscript>
{css}<link rel="icon" href="/assets/arrow-icon.ico?v=a2" sizes="48x48"><link rel="icon" href="/assets/arrow-icon.svg?v=a2" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/arrow-touch-icon.png?v=a4" sizes="180x180"></head>'''

def modal(S):
    # Demo requests go to the same /api/lead as the main site, marked with the site they came from.
    m = book_modal()
    m = m.replace('<form class="bk-form" novalidate>', f'<form class="bk-form" novalidate><input type="hidden" name="site" value="{S["slug"]}">', 1)
    m = re.sub(r'(<option value="{}")'.format(re.escape(S.get("demo_spec", S["slug"]))), r'\1 selected', m, count=1)
    m = m.replace('href="/try"', f'href="{MAIN_URL}/try"')
    return m

def scripts():
    return "".join(f'<script src="/assets/{j}?v={V("assets/" + j)}" defer></script>' for j in ("site.js", "mobile.js", "book.js"))

def write(path, html_):
    fp = os.path.join(OUT, path.strip("/"), "index.html")
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    # links into the main site's pages go to runonarrow.com
    html_ = re.sub(r'href="(/(?!assets/|img/|demo"|")[^"]*)"', lambda m: f'href="{MAIN_URL}{m.group(1)}"', html_)
    open(fp, "w").write(cta.apply(html_))

def title(S):
    return f"Arrow for {S['label']} | {S['tagline'].rstrip('.')}"

def home(S):
    body = hero(S) + buyers(S) + leaks(S) + stack(S) + case(S) + spotlight(S) + call(S) + vendors(S) + founder(S) + faq(S) + close(S)
    return (head(S, title(S), S["desc"], "/") + f'<body class="home v3 sg-site sp-{S["slug"]}"><a class="skip" href="#content">Skip to content</a>' + header(S)
            + f'<main id="content">{body}</main>' + footer(S)
            + '<div class="mcta sg-mcta"><a class="btn btn-cta" href="/demo">Book a demo<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 3.8 12.7 8l-4.2 4.2"/></svg></a></div>' + scripts() + MOBILE_JS + modal(S) + "</body></html>")

# Phones (as on the surgery site): the Book a demo bar shows once the hero's button has scrolled away, and hides again
# at the closing band (which has its own button). The tour row counts which screen is showing.
MOBILE_JS = """<script>(function(){var bar=document.querySelector('.sg-mcta');if(bar&&'IntersectionObserver' in window){
var heroIn=true,closeIn=false,b=document.querySelector('.hq-btn'),c=document.querySelector('.lp-close');
function set(){bar.classList.toggle('sg-on',!heroIn&&!closeIn);}
if(b)new IntersectionObserver(function(e){heroIn=e[0].isIntersecting||e[0].boundingClientRect.top>0;set();}).observe(b);
if(c)new IntersectionObserver(function(e){closeIn=e[0].isIntersecting;set();},{rootMargin:'0px 0px 0px 0px'}).observe(c);}
var row=document.querySelector('[data-mt] .sg-mt-row'),num=document.querySelector('[data-mt] .sg-mt-n span');
if(row&&num){var cs=row.children,raf=0;row.addEventListener('scroll',function(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;
var w=cs[0].getBoundingClientRect().width||1,i=Math.round(row.scrollLeft/(w+12));num.textContent=Math.max(1,Math.min(cs.length,i+1));});},{passive:true});}
})();</script>"""

def demo(S):
    """No-JavaScript fallback for the dialog, which every /demo link opens: the dialog's form, open on the page."""
    body = (f'<section class="sg"><div class="sg-w sg-h"><h1 class="sg-h1">See Arrow on your own {E(S["own"])}.</h1>'
            f'<p>Tell us about your practice. We\'ll send a 30-minute video call invite.</p>'
            f'<p><a class="fb fb-blue" href="/demo" data-bk-open>Open the form{ARROW}</a></p>'
            f'<p>Or email <a href="mailto:team@runonarrow.com">team@runonarrow.com</a>.</p></div></section>')
    return (head(S, f"Book a demo | Arrow for {S['label']}", S["desc"], "/demo") + '<body class="sg-site">' + header(S) + f'<main id="content">{body}</main>' + footer(S)
            + scripts() + modal(S) + "</body></html>")

def index():
    """The project's own URL (previews): a plain list of the sites, served at / by a rewrite. Each subdomain opens its site at /."""
    li = "".join(f'<li><a href="/{S["slug"]}/"><b>Arrow for {E(S["label"])}</b></a><span>{E(S["sub"])}.{DOMAIN}</span></li>' for S in SITES)
    return f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Arrow for every specialty</title>
<style>body{{font:16px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,sans-serif;color:#1A2035;max-width:720px;margin:64px auto;padding:0 24px}}h1{{font-weight:600;letter-spacing:-.02em}}ul{{list-style:none;padding:0}}li{{display:flex;justify-content:space-between;padding:14px 0;border-bottom:1px solid #E4E7EF}}a{{color:#3E5BD8;text-decoration:none}}span{{color:#6B7185}}</style></head>
<body><h1>Arrow for every specialty</h1><ul>{li}<li><a href="https://surgery.{DOMAIN}"><b>Arrow for Surgery</b></a><span>surgery.{DOMAIN}</span></li></ul></body></html>'''


def vercel_json():
    # open demo times and bookings come from the main site's booker, so every site follows the same closed days
    rewrites = [{"source": "/api/booking", "destination": "https://www.runonarrow.com/api/booking"}]
    for S in SITES:
        for host in (f"{S['sub']}.{DOMAIN}",):
            hv = [{"type": "host", "value": host}]
            rewrites += [{"source": "/", "has": hv, "destination": f"/{S['slug']}/"},
                         {"source": "/demo", "has": hv, "destination": f"/{S['slug']}/demo/"},
                         {"source": "/og.png", "has": hv, "destination": f"/og/{S['slug']}.png"}]
    # Without a subdomain (the project's own URL, previews), / lists the sites and /demo opens the first site's form.
    # Nothing may sit at the root as /index.html or /demo/index.html: Vercel serves a real file before any rewrite,
    # so a root page would win over every subdomain's rewrite (Dec 15: dental. and eye. showed this list).
    rewrites += [{"source": "/", "destination": "/sites/"},
                 {"source": "/demo", "destination": f"/{SITES[0]['slug']}/demo/"}]
    base = json.load(open(os.path.join(HERE, "vercel.base.json")))
    base["rewrites"] = rewrites
    return json.dumps(base, indent=2)


def copy_used(pages):
    """Copy the main site's files that the pages reference, and nothing else."""
    for p in pages:
        doc = open(os.path.join(OUT, p)).read()
        refs = set(re.findall(r'(?:src|href|srcset|poster)="([^"]+)"', doc))
        refs |= set(u for s in re.findall(r'srcset="([^"]+)"', doc) for u in re.findall(r"(/[^\s,]+)", s))
        refs |= set(re.findall(r'"(/(?:audio|img)/[^"?]+)', doc))
        for r in refs:
            for u in r.split(","):
                u = u.strip().split(" ")[0].split("?")[0]
                if not u.startswith("/") or u.startswith("//"): continue
                src = os.path.join(MAIN, u.lstrip("/"))
                dst = os.path.join(OUT, u.lstrip("/"))
                if os.path.isfile(src) and not os.path.exists(dst):
                    os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(src, dst)
    calls_used = {S["call"] for S in SITES if S.get("call")}
    for f in os.listdir(os.path.join(MAIN, "audio", "calls")):
        if any(f.startswith(c + "-") for c in calls_used):
            os.makedirs(os.path.join(OUT, "audio", "calls"), exist_ok=True); shutil.copy2(os.path.join(MAIN, "audio", "calls", f), os.path.join(OUT, "audio", "calls", f))
    for css in os.listdir(os.path.join(OUT, "assets")):
        if not css.endswith((".css", ".js")): continue
        t = open(os.path.join(OUT, "assets", css)).read()
        for u in re.findall(r"""url\(['"]?(/[^'")]+)""", t) + re.findall(r"""['"](/img/[^'"?]+)""", t):
            src = os.path.join(MAIN, u.lstrip("/").split("?")[0]); dst = os.path.join(OUT, u.lstrip("/").split("?")[0])
            if os.path.isfile(src) and not os.path.exists(dst):
                os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(src, dst)


def check(S):
    """Every screen a site shows must come from its own sample practice (no primary care faxes in a spine site)."""
    names = [f for _, mods in S["modules"] for _, _, f, _ in mods] + [f for *_, f, _ in S["leaks"] if f] + [l[3] for l in S["layers"]] + [S["spot"][4]]
    for n in names:
        full = scr(S, n)
        assert full.endswith("--" + S["app"]), f"{S['slug']}: {full} is not from {S['app']}"
        assert has(full) and has(full, "mh") and has(full, "mob"), f"{S['slug']}: missing capture {full} (web and iPhone)"


def main():
    only = sys.argv[1:]
    if os.path.exists(OUT):
        for k in os.listdir(OUT):
            if k in ("api", "package.json"): continue
            p = os.path.join(OUT, k); shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    os.makedirs(OUT, exist_ok=True)
    shutil.copytree(os.path.join(MAIN, "assets"), os.path.join(OUT, "assets"))
    shutil.copy2(os.path.join(ROOT, "surgery-src", "surgery.css"), os.path.join(OUT, "assets", "surgery.css"))
    shutil.copy2(os.path.join(HERE, "specialty.css"), os.path.join(OUT, "assets", "specialty.css"))
    if os.path.isdir(os.path.join(HERE, "og")):
        shutil.copytree(os.path.join(HERE, "og"), os.path.join(OUT, "og"))
    for f in ("favicon.ico", "apple-touch-icon.png"):
        shutil.copy2(os.path.join(MAIN, f), os.path.join(OUT, f))
    shutil.copy2(os.path.join(HERE, "robots.txt"), os.path.join(OUT, "robots.txt"))
    os.makedirs(os.path.join(OUT, "api"), exist_ok=True)
    shutil.copy2(os.path.join(MAIN, "api", "lead.js"), os.path.join(OUT, "api", "lead.js"))
    shutil.copy2(os.path.join(MAIN, "api", "_mail.js"), os.path.join(OUT, "api", "_mail.js"))  # booker confirmation + lead to team@
    open(os.path.join(OUT, "vercel.json"), "w").write(vercel_json() + "\n")
    os.makedirs(os.path.join(OUT, "sites"), exist_ok=True)
    open(os.path.join(OUT, "sites", "index.html"), "w").write(index())
    pages = []
    for S in SITES:
        if only and S["slug"] not in only: continue
        check(S)
        write(f"/{S['slug']}", home(S))
        write(f"/{S['slug']}/demo", demo(S))
        pages += [f"{S['slug']}/index.html", f"{S['slug']}/demo/index.html"]
    for p in pages:  # no link may lead to a page these sites don't have
        for u in re.findall(r'href="(/[^"#?]*)', open(os.path.join(OUT, p)).read()):
            assert u in ("/", "/demo") or u.startswith(("/assets/", "/img/")), f"{p}: link to {u}"
    copy_used(pages)
    n = sum(len(fs) for _, _, fs in os.walk(OUT))
    print(f"specialty sites: {len(pages) // 2} sites, {n} files in {OUT}")

if __name__ == "__main__":
    main()
