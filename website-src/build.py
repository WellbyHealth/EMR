"""Static site generator for the ARIYA marketing site.
Usage: python3 build.py OUT_DIR
"""
import html, json, os, re, shutil, sys, datetime
from content import BRAND, HEADLINE, KICKER, SUBHEAD, OFFERS, CATEGORIES, SPECIALTIES, GROUPS
import ui
from brand import logo_html, icon_svg, draw_icon, draw_word, FAVICON_SVG, LOGO_SVG
from blog import POSTS
import more
from showcase import showcase, layers, feature_index
from calm import valley
from pgrid import pgrid
from mess import mess
from paint import paint
import fsections as fs
from devices import laptop, tablet, phone, imac, studio, screen, screen_img

OUT = sys.argv[1] if len(sys.argv) > 1 else "dist"
import subprocess; subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "brand", "sync.py")], check=True)
SRC = os.path.dirname(os.path.abspath(__file__))
E = html.escape
CAT = {c["slug"]: c for c in CATEGORIES}
DOT = {"ehr": ("var(--ariya-tint)", "var(--ariya-action)", "EH"), "rcm": ("var(--ariya-blue-100)", "var(--ariya-action)", "$"), "crm": ("#FDE7F1", "var(--ariya-ink)", "CR"),
       "dispensing": ("#E6F3E0", "var(--ariya-ok)", "RX"), "ops-finance": ("#FDF5D2", "var(--ariya-warn)", "OP"), "ai-assistant": ("var(--ariya-ink)", "#fff", "AI")}

SITE = os.environ.get("SITE_URL", "https://ariya-website-three.vercel.app").rstrip("/")
TODAY = "2026-12-02"
PAGES = []  # (path, lastmod, priority) for sitemap.xml
# Sitemap dates: each page keeps the date its content last changed, tracked by a hash of its body.
LASTMOD_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lastmod.json")
try: LASTMOD = json.load(open(LASTMOD_FILE))
except (OSError, ValueError): LASTMOD = {}
def content_date(path, body, floor):
    import hashlib
    h = hashlib.sha1(body.encode()).hexdigest()[:16]
    old = LASTMOD.get(path)
    if old and old[0] == h: return max(old[1], floor)
    d = max(datetime.date.today().isoformat(), floor) if old else floor
    LASTMOD[path] = [h, d]
    return d
CAT_SEO = {
    "ehr": ("AI EHR with ambient AI scribe", "An AI-native EHR with a built-in ambient scribe, specialty templates, e-prescribing, labs and orders, all on one patient record with billing and messaging."),
    "rcm": ("Medical billing and revenue cycle software", "Revenue cycle management built into the EHR: eligibility, AI coding, claim scrubbing, denial management, patient payments and text-to-pay."),
    "crm": ("Patient CRM, texting and unified inbox", "A HIPAA-ready patient CRM with a unified inbox for texts, calls, voicemail and portal messages, plus compliant reactivation and recall campaigns."),
    "dispensing": ("E-prescribing and supplement dispensing", "E-prescribing plus an integrated supplement and product dispensary with protocols, auto-ship and patient checkout, sent straight from the chart."),
    "ops-finance": ("Practice finance, AP and spend management", "Run the business side of your practice: vendor bills and AP, cards, budgets, banking, inventory and reporting next to clinical and revenue data."),
    "ai-assistant": ("AI assistant and agentic scheduling", "An AI assistant that answers questions across the chart and the money, plus voice and chat agents that book, move and fill appointments around the clock."),
}

IMG_EXT = {}  # slug -> ext, filled in main() from what exists in OUT/img

REMOTE = {}
_imf = os.path.join(SRC, "images.txt")
if os.path.exists(_imf):
    for _l in open(_imf):
        if _l.strip():
            _k, _u = _l.split()
            REMOTE[_k] = _u

def img(slug, w=1200):
    if slug in IMG_EXT:
        return f"/img/{slug}.{IMG_EXT[slug]}"
    if slug in REMOTE:
        return f"{REMOTE[slug]}?tr=w-{w},q-80,f-auto"
    return f"/img/{slug}.svg"

def placeholder(slug, color, label):
    """Warm abstract placeholder art until FLORA photography is generated."""
    import random
    r = random.Random(slug)
    arcs = "".join(f'<circle cx="{r.randint(0,800)}" cy="{r.randint(0,660)}" r="{r.randint(90,260)}" fill="#fff" opacity="{r.choice([.06,.09,.12])}"/>' for _ in range(5))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 660" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{color}"/><stop offset="1" stop-color="#1c1918"/></linearGradient></defs><rect width="800" height="660" fill="url(#g)"/>{arcs}<path d="M190 430 L400 250 L610 430 Z" fill="#f8f4ee" opacity=".16"/><rect x="250" y="430" width="300" height="150" rx="14" fill="#f8f4ee" opacity=".16"/><rect x="370" y="490" width="60" height="90" rx="8" fill="#f8f4ee" opacity=".22"/></svg>'''

def dot(slug):
    bg, fg, t = DOT[slug]
    return f'<span class="dot" style="background:{bg};color:{fg};font:700 10px Inter,system-ui,-apple-system,sans-serif">{t}</span>'

# ------------------------------------------------------------------ chrome
def header():
    cols = ""
    for g in GROUPS:
        items = "".join(f'<li><a href="/specialties/{s["slug"]}">{E(s["name"])}{"<span class=tag>Cash-pay</span>" if s["cash"] and g != "Cash-pay and wellness" else ""}</a></li>' for s in SPECIALTIES if s["group"] == g)
        cols += f"<div><h5>{E(g)}</h5><ul>{items}</ul></div>"
    spec = f'''<div class="mega mega-spec" id="m-spec"><div class="wrap">{cols}<div class="mega-foot"><span class="muted small">Licensed medical practices and cash-pay clinics, on one platform.</span><a class="arrow" href="/specialties">All specialties</a></div></div></div>'''
    pc = ""
    for c in CATEGORIES:
        feats = " · ".join(f[0] for f in c["features"])
        pc += f'<a class="pcat" href="/platform/{c["slug"]}"><b>{dot(c["slug"])}{E(c["name"])}</b><span>{E(c["short"])}</span><em>{E(feats)}</em></a>'
    plat = f'''<div class="mega mega-plat" id="m-plat"><div class="wrap">{feature_index("fx fx-mega")}<div class="mega-foot"><span class="muted small">All six products share one login and one patient chart.</span><span class="btn-row"><a class="arrow" href="/replace-your-stack">What it replaces</a><a class="arrow" href="/roi">ROI calculator</a><a class="arrow" href="/try">Try the interactive demo</a></span></div></div></div>'''
    return f'''<header class="hdr"><div class="wrap">
<a class="logo" href="/" aria-label="{BRAND} home">{logo_html()}<span class="sr">{BRAND}</span></a>
<nav class="nav" aria-label="Main">
<button type="button" data-mega="m-plat" aria-expanded="false" aria-controls="m-plat">Platform</button>
<button type="button" data-mega="m-spec" aria-expanded="false" aria-controls="m-spec">Specialties</button>
<a href="/try">Try the demo</a><a href="/pricing">Pricing</a><a href="/switch">Switching</a><a href="/blog">Blog</a><a href="/company">Company</a>
</nav>
<div class="hdr-cta"><a class="signin" href="/trial">Sign in</a><a class="btn btn-ghost" href="/trial">Start free trial</a><a class="btn btn-cta" href="/demo">Book a demo</a></div>
<button class="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button>
</div>{plat}{spec}</header>'''

def footer():
    plat = "".join(f'<li><a href="/platform/{c["slug"]}">{E(c["name"])}</a></li>' for c in CATEGORIES)
    top = ["primary-care", "functional-medicine", "dermatology", "med-spa", "behavioral-health", "veterinary"]
    sp = "".join(f'<li><a href="/specialties/{s}">{E(next(x["name"] for x in SPECIALTIES if x["slug"] == s))}</a></li>' for s in top)
    return f'''<footer class="ftr"><div class="wrap">
<div class="stack"><a class="logo" href="/" aria-label="{BRAND} home">{logo_html()}<span class="sr">{BRAND}</span></a><p style="font-size:20px;color:#d8d1c8;max-width:20ch">The AI-native operating system for medical practices.</p></div>
<div><h2 class="fh">Platform</h2><ul>{plat}</ul></div>
<div><h2 class="fh">Specialties</h2><ul>{sp}<li><a href="/specialties">All specialties</a></li></ul></div>
<div><h2 class="fh">Get started</h2><ul><li><a href="/demo">Book a demo</a></li><li><a href="/trial">14-day free trial</a></li><li><a href="/try">Interactive demo</a></li><li><a href="/switch">Free data migration</a></li><li><a href="/pricing">Pricing</a></li></ul></div>
<div><h2 class="fh">Resources</h2><ul><li><a href="/blog">Blog</a></li><li><a href="/roi">ROI calculator</a></li><li><a href="/replace-your-stack">Replace your stack</a></li><li><a href="/compare">Compare</a></li><li><a href="/integrations">Integrations</a></li><li><a href="/customers">Sample stories</a></li></ul></div>
<div><h2 class="fh">Company</h2><ul><li><a href="/company">About</a></li><li><a href="/security">Security and HIPAA</a></li><li><a href="/company#contact">Contact</a></li><li><a href="/privacy">Privacy</a></li><li><a href="/terms">Terms</a></li></ul></div>
<div class="legal"><span>© 2026 {BRAND} (placeholder name). Product screens show sample data.</span><span>HIPAA-ready · BAA with every workspace</span></div>
</div></footer>'''

import hashlib
def V(name):
    """Cache-busting version for an asset, from its content."""
    return hashlib.md5(open(os.path.join(SRC, "assets", name), "rb").read()).hexdigest()[:8]

def _clip(t, n=158):
    t = " ".join(t.split())
    return t if len(t) <= n else t[:n-1].rsplit(" ", 1)[0].rstrip(",.;:") + "…"

def crumbs_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + (u if u != "/" else "")} for i, (n, u) in enumerate(items)]}

def faq_ld(body):
    qa = re.findall(r"<details><summary>(.*?)</summary><p>(.*?)</p></details>", body, re.S)
    if not qa: return None
    strip = lambda x: html.unescape(re.sub(r"<[^>]+>", "", x)).strip()
    return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in qa]}

ORG_LD = {"@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#org", "name": BRAND, "url": SITE + "/",
          "logo": SITE + "/assets/logo.png", "description": "The AI-native operating system for medical practices."}

def og_card(path, headline, kicker):
    """Branded 1200x630 share card per page, for iMessage, WhatsApp, Slack, LinkedIn and X previews."""
    from PIL import Image, ImageDraw, ImageFont
    F = "/usr/share/fonts/opentype/inter/"
    name = "home" if path == "/" else path.strip("/").replace("/", "-")
    fp = os.path.join(OUT, "og", name + ".png")
    if not os.path.exists(F + "Inter-Bold.otf"):
        return SITE + "/assets/og.png"
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    W, H = 1200, 630
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H; d.line([(0, y), (W, y)], fill=tuple(int(a * (1 - t) + b * t) for a, b in zip((221, 231, 253), (240, 246, 236))))
    draw_icon(im, 80, 56, 56); d = ImageDraw.Draw(im)
    draw_word(d, 150, 50, 50, "#1A2035")
    if kicker:
        kf = ImageFont.truetype(F + "Inter-SemiBold.otf", 22); kw = d.textlength(kicker.upper(), font=kf) + 36
        d.rounded_rectangle((80, 138, 80 + kw, 180), radius=21, fill="#ECE6FB"); d.text((98, 146), kicker.upper(), font=kf, fill="#5B3FA8")
    size = 76
    while True:
        f = ImageFont.truetype(F + "InterDisplay-Medium.otf", size); words, lines, cur = headline.split(), [], ""
        for w in words:
            tryl = (cur + " " + w).strip()
            if d.textlength(tryl, font=f) > 1000: lines.append(cur); cur = w
            else: cur = tryl
        lines.append(cur)
        if len(lines) <= 3 or size <= 48: break
        size -= 6
    d.multiline_text((80, 214), "\n".join(lines[:4]), font=f, fill="#1A2035", spacing=int(size * .16))
    d.rounded_rectangle((80, 520, 330, 580), radius=30, fill="#1A2035")
    bf = ImageFont.truetype(F + "Inter-Medium.otf", 24); d.text((205 - d.textlength("Book a demo", font=bf) / 2, 535), "Book a demo", font=bf, fill="white")
    d.text((360, 535), "EHR, billing and patient messaging in one system." if path != "/" else "AI EHR, billing, CRM, dispensing and finance in one.", font=ImageFont.truetype(F + "Inter-Regular.otf", 26), fill="#4A5272")
    im.save(fp, optimize=True)
    return f"{SITE}/og/{name}.png"

def page(path, title, body, desc=SUBHEAD, ld=None, crumbs=None, image=None, og_type="website", noindex=False, priority=0.6, lastmod=TODAY):
    url = SITE + (path if path != "/" else "/")
    desc = _clip(desc)
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S)
    if h1:  # keep heading levels in order for screen readers: no jump from h1 straight to h3
        nxt = re.compile(r"<h([2-6])\b").search(body, h1.end())
        if nxt and nxt.group(1) == "3":
            body = body[:nxt.start()] + '<h2 class="sr">Overview</h2>' + body[nxt.start():]
    headline = html.unescape(re.sub(r"<[^>]+>", "", h1.group(1))).strip() if h1 else title.split(" | ")[0]
    kicker = crumbs[0][0] if crumbs else ("" if path == "/" else "")
    image = og_card(path, headline, kicker) if not noindex else SITE + "/assets/og.png"
    blocks = list(ld or [])
    if crumbs: blocks.append(crumbs_ld([("Home", "/")] + crumbs))
    f = faq_ld(body)
    if f: blocks.append(f)
    ldtags = "".join(f'<script type="application/ld+json">{json.dumps(b, ensure_ascii=False).replace("</", "<\\/")}</script>' for b in blocks)
    robots = '<meta name="robots" content="noindex,follow">' if noindex else '<meta name="robots" content="index,follow,max-image-preview:large">'
    doc = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{E(desc)}">{robots}<link rel="canonical" href="{url}">
<meta property="og:type" content="{og_type}"><meta property="og:site_name" content="{BRAND}"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{E(image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/png"><meta property="og:image:alt" content="{E(headline)}"><meta name="twitter:image:alt" content="{E(headline)}"><meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{E(title)}"><meta name="twitter:description" content="{E(desc)}"><meta name="twitter:image" content="{E(image)}">
<meta name="theme-color" content="#F6F8FC"><link rel="alternate" type="application/rss+xml" title="{BRAND} blog" href="/blog/rss.xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preconnect" href="https://media.flora.ai">
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="/assets/tokens.css?v={V('tokens.css')}"><link rel="stylesheet" href="/assets/site.css?v={V('site.css')}"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest"><meta name="apple-mobile-web-app-title" content="{BRAND}"><meta name="application-name" content="{BRAND}"><meta name="format-detection" content="telephone=no">{ldtags}</head><body{" class=home" if path == "/" else ""}>
<a class="skip" href="#content">Skip to content</a>{header()}<main id="content">{body}</main>{footer()}<div class="mcta"><a class="btn btn-ghost" href="/try">Try the demo</a><a class="btn btn-cta" href="/demo">Book a demo</a></div><script src="/assets/site.js?v={V('site.js')}" defer></script><script src="/assets/chat.js?v={V('chat.js')}" defer></script></body></html>'''
    fp = os.path.join(OUT, path.strip("/"), "index.html") if path != "/" else os.path.join(OUT, "index.html")
    if path == "/404": fp = os.path.join(OUT, "404.html")
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    if APP_DEMO_URL:  # demo CTAs link straight into the real app
        doc = doc.replace('href="/try"', f'href="{E(APP_DEMO_URL)}"')
        doc = doc.replace('<a class="signin" href="/trial">', f'<a class="signin" href="{E(APP_DEMO_URL)}">')
    open(fp, "w").write(doc)
    if not noindex: PAGES.append((path, content_date(path, body, lastmod), priority))

# ------------------------------------------------------------------ blocks
def offers():
    o = "".join(f'<div class="offer"><span class="check"></span><div><b>{E(a)}</b><span>{E(b)}</span></div></div>' for a, b in OFFERS)
    return f'<section class="offers" aria-label="What you get"><div class="wrap">{o}</div></section>'

# real app screen for each walkthrough scene
PLAYER_SHOT = {"schedule": "schedule", "scribe": "visit", "claims": "rcm", "inbox": "inbox", "dispense": "pharmacy", "spend": "finance",
               "assistant": "ask", "timeline": "chart", "payment": "owner"}

def player(scenes, label="Product walkthrough", real=False, device=False):
    if real:
        kind = "d" if device else "web"
        sc = "".join(f'<div class="scene" data-cap="{E(cap)}">{screen_img(PLAYER_SHOT[k], kind, "(max-width: 900px) 90vw, 900px")}</div>' for k, cap in scenes)
        return f'''<div class="player real{" dev" if device else ""}" aria-label="{E(label)}"><div class="screen">{sc}</div><div class="pbar"><button type="button" aria-label="Play walkthrough"></button><span class="pcap"></span><span class="ptrack"><i></i></span></div></div>'''
    sc = "".join(f'<div class="scene" data-cap="{E(cap)}">{ui.SCREENS[k]()}</div>' for k, cap in scenes)
    return f'''<div class="player" aria-label="{E(label)}"><div class="screen">{sc}</div><div class="pbar"><button type="button" aria-label="Play walkthrough"></button><span class="pcap"></span><span class="ptrack"><i></i></span></div></div>'''

def ctaband(h="See it on your own schedule and payers.", p="Book a live walkthrough on your own workflows, or start a 14-day free trial today."):
    li = "".join(f'<li><span class="check"></span>{E(a)}</li>' for a, _ in OFFERS)
    return f'''<section class="ctawrap"><div class="wrap"><div class="ctaband"><h2>{E(h)}</h2><p class="lead">{E(p)}</p><div class="btn-row"><a class="btn btn-ghost" href="/trial">Start free trial</a><a class="btn btn-cta" href="/demo">Book a demo</a></div><ul>{li}</ul></div></div>{paint("footer", valley("cv"), "cta-scene")}</section>'''

def spec_screen(s):
    if s["cash"]: return "pharmacy"
    if s["slug"] in ("behavioral-health", "speech-therapy"): return "inbox"
    return {"Primary care": "today", "Specialty medicine": "chart", "Surgical and procedural": "schedule"}.get(s["group"], "visit")

def spec_tiles(items):
    return '<div class="spec-grid">' + "".join(f'<a class="spec" href="/specialties/{s["slug"]}"><span class="spec-shot">{screen_img(spec_screen(s), "web", "(max-width: 640px) 90vw, 300px")}</span><span>{E(s["name"])}<small>{E(s["hero"][:60].rsplit(" ",1)[0])}…</small></span></a>' for s in items) + "</div>"

TOOLS = ["EHR", "AI scribe", "Billing", "Clearinghouse", "Patient CRM", "Texting", "Phones and voicemail", "Fax", "Patient portal", "Online booking", "E-prescribing", "Supplement dispensary", "Bill pay", "Procurement", "Business banking", "Reporting"]

HOME_FAQ = [
    (f"What is {BRAND}?", f"{BRAND} is an AI-native platform that runs a medical practice on one patient record: the EHR with an ambient AI scribe, billing and claims, a patient CRM with a unified inbox, e-prescribing and dispensing, practice finances, and AI agents that answer and book."),
    (f"Who is {BRAND} for?", f"Independent practices, from a solo provider to multi-location groups, across {len(SPECIALTIES)} specialties. It works for insurance-based practices, cash-pay clinics and hybrids, with memberships, packages and retail alongside claims."),
    (f"How much does {BRAND} cost?", "Pricing is per provider, per month, with free data migration and onboarding included. During the preview we show sample pricing on the pricing page, and final pricing will be confirmed before launch."),
    (f"Do I pay extra for the AI?", "The ambient scribe and AI coding suggestions come with every plan. The AI receptionist and booking agents are part of the Practice plan and above."),
    (f"How hard is it to switch?", "We do the work. Our team exports your patients, charts, documents, balances and appointments from your current systems, imports them, and trains each role before go-live. We agree a go-live date with you on your walkthrough, based on how much data you have and how many tools you're replacing."),
    (f"Is {BRAND} HIPAA compliant?", "A Business Associate Agreement is signed with every workspace. Data is encrypted in transit and at rest, access is role-based, and every view and change to a record is logged."),
    (f"Does the AI make clinical decisions?", "No. The scribe drafts notes, suggests codes and queues orders, and a clinician reviews and signs everything. AI drafts are never sent or filed without a person's approval."),
    (f"What doesn't {BRAND} do yet?", f"{BRAND} is in preview. Some connections are still on the roadmap, including lab interfaces such as Quest and Labcorp, the Surescripts network, clearinghouse connectivity, accounting sync and a FHIR API, and there are no third-party audits such as SOC 2 yet. The integrations and security pages list what's built and what's planned."),
]

def home_faq():
    return "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in HOME_FAQ)

# ------------------------------------------------------------------ pages
def home():
    plat_steps = "".join(f'<div class="st{" on" if i==0 else ""}"><h3>{E(t)}</h3><p>{E(d)}</p></div>' for i,(t,d) in enumerate([
        ("Your AI agents fill the schedule", "Voice and chat agents answer every call and text, and patients' own AI assistants can book through a secure API."),
        ("The scribe writes the note", "Ambient AI drafts the chart, suggests codes and queues orders while you talk."),
        ("The claim builds itself", "Codes flow from the note into a scrubbed claim. Patients pay their balance by text."),
        ("The business runs in the same place", "Vendor bills, cards, budgets and supplies sit next to every visit and payment.")]))
    bento = ""
    for i, c in enumerate(CATEGORIES):
        wide = " wide" if i == 0 else (" full" if i == 5 else "")
        mini = f'<div class="mini">{ui.SCREENS[c["screen"]]()}</div>' if wide else ""
        bento += f'<a class="bx{wide} t-{c["slug"]}" href="/platform/{c["slug"]}"><img class="art" src="{img("clay-" + c["slug"], 640)}" alt="" loading="lazy" decoding="async" width="640" height="480"><h3>{E(c["name"])}</h3><p>{E(c["lead"].split(". ")[0])}.</p><span class="arrow">See features</span>{mini}</a>'
    sizes = [("SO","Solo practices","One login for everything, from the first call to the bank deposit."),("GR","Group practices","Shared schedules, templates and a single inbox across providers."),("ML","Multi-location","Budgets, reporting and permissions per location, rolled up."),("CP","Cash-pay clinics","Memberships, packages, retail and deposits in one checkout.")]
    rows = [("One login for the EHR, billing, CRM, eRx, payments and finance.","15+ logins that don't talk to each other."),("Notes drafted by the AI scribe in the room.","Charting after hours."),("Claims built straight from the note.","Codes re-keyed into a separate billing system."),("Every text, call and message on one patient timeline.","Five inboxes and sticky notes."),("Supplements and products dispensed from the chart.","A separate store with its own login."),("Vendor bills, cards and budgets next to revenue.","Spreadsheets and three bank portals."),("Ask any question across the chart and the money.","Export, merge and guess.")]
    ct = "".join(f'<div class="rw"><div><span class="ok"></span>{E(a)}</div><div><span class="no"></span>{E(b)}</div></div>' for a,b in rows)
    rp = "".join('<div class="rp-col">' + "".join(f"<span>{t}</span>" for t in TOOLS[i:i+4]) + "</div>" for i in range(0, 16, 4))
    steps = "".join(f'<div class="fcard"><span class="fnum">{n}</span><h3>{t}</h3><p>{d}</p></div>' for n, t, d in [("1", "Live walkthrough", "See ARIYA on your own workflows with a product expert."), ("2", "We migrate your data", "Our team exports, maps and imports everything. Free."), ("3", "Go live on your date", "Training for every role, then one login for the whole practice.")])
    chips = "".join(f'<a class="chip" href="/specialties/{s["slug"]}">{E(s["name"])}</a>' for s in SPECIALTIES) + f'<a class="chip more" href="/specialties">All {len(SPECIALTIES)} specialties</a>'
    sizecards = "".join(f'<div class="fcard"><h3>{E(t)}</h3><p>{E(d)}</p></div>' for i, t, d in sizes)
    body = f'''
<section class="fhero">{paint("hero-bg", valley("hv", house=True, mood="day"), "fhero-art", eager=True)}<div class="wrap">
<a class="annc" href="/platform/ai-assistant"><b>New</b><span>Patients' AI assistants can book with you</span></a>
<h1>{E(HEADLINE)}<br class="m-hide"> <span class="u-subtle">{E(KICKER)}</span></h1>
<p class="hero-sub">{E(SUBHEAD)}</p>
<div class="hero-ctas"><a class="btn btn-cta" href="/demo">Book a demo <span class="kchip" aria-hidden="true">D</span></a><a class="btn btn-ghost" href="/try">Try the demo</a><a class="btn btn-text" href="/trial">Start free trial</a></div>
<ul class="hero-trust"><li>Free data migration</li><li>14-day trial, no card</li><li>BAA included</li></ul>
<div class="hero-demo"><a class="hd-frame" href="/try" aria-label="Try the live ARIYA demo"><video class="hd-vid" autoplay loop muted playsinline preload="auto" poster="/img/video/hero-demo-poster.webp" width="1280" height="721" aria-label="ARIYA's AI scribe listening to a visit and drafting the note"><source src="/img/video/hero-demo.mp4" type="video/mp4"></video><span class="hd-cta"><span class="hd-btn"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M2.25 12a9.75 9.75 0 1 1 19.5 0 9.75 9.75 0 0 1-19.5 0Zm14.02-.98a1.13 1.13 0 0 1 0 1.96l-5.6 3.12A1.13 1.13 0 0 1 9 15.11V8.89c0-.86.92-1.4 1.67-.99l5.6 3.12Z" clip-rule="evenodd"/></svg>Try the live demo</span></span></a></div>
</div>{paint("hero-fg", "", "fhero-fg")}</section>
{mess(screen)}
{showcase()}
{pgrid()}
{fs.control()}
{fs.roles(screen)}
<section class="fsec center"><div class="wrap">
<h2>Pick your specialty</h2>
<p class="subtext">Each page shows the templates and billing rules we set up for it.</p>
<div class="chips c chips-all">{chips}</div>
<div class="crow four">{sizecards}</div>
</div></section>
<section class="fsec"><div class="wrap">
<h2>We move your data for you</h2>
<p class="subtext">Charts, balances and appointments come across before go-live, at no charge. You keep seeing patients that week.</p>
<div class="crow three">{steps}</div>
<p style="margin-top:36px"><a class="btn btn-ghost" href="/switch">How switching works</a></p>
</div></section>
<section class="fsec price-tease"><div class="wrap fsplit">
<div><span class="stag">Pricing</span><h2>One bill, per provider</h2><p class="subtext">Migration, onboarding and the AI scribe are included.</p>
<p><a class="btn btn-cta" href="/pricing">See pricing</a> <a class="btn btn-ghost" href="/roi">Compare with your tools today</a></p></div>
<div class="pt-card"><small>Example: a 3-provider practice on the Practice plan</small><b>$1,047<span>/month</span></b><ul><li><span class="check"></span>EHR and ambient AI scribe</li><li><span class="check"></span>Billing, claims and denials</li><li><span class="check"></span>Unified inbox and patient campaigns</li><li><span class="check"></span>AI receptionist and booking agents</li></ul><p class="note">Sample pricing for this preview. Final pricing to be confirmed.</p></div>
</div></section>
<section class="fsec home-faq"><div class="wrap" style="max-width:900px">
<h2 style="text-align:center">Questions practice owners ask</h2>
<div class="faq" style="margin-top:28px">{home_faq()}</div>
</div></section>
{ctaband("Try it on a real day in your clinic.", "Book a 30-minute walkthrough on your own workflows. We'll map the tools you use today, show you what moves, and plan your free migration.")}'''
    soft = {"@context": "https://schema.org", "@type": "SoftwareApplication", "name": BRAND, "applicationCategory": "BusinessApplication", "applicationSubCategory": "Medical practice management and EHR software", "operatingSystem": "Web, iOS, Android", "url": SITE + "/", "description": SUBHEAD, "publisher": {"@id": SITE + "/#org"},
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD", "description": "14-day free trial"}, "featureList": [c["name"] for c in CATEGORIES] + ["Agentic scheduling", "Free data migration"]}
    site_ld = {"@context": "https://schema.org", "@type": "WebSite", "name": BRAND, "url": SITE + "/", "publisher": {"@id": SITE + "/#org"}}
    page("/", f"{BRAND}: AI EHR, billing and patient CRM in one platform", body, SUBHEAD, ld=[ORG_LD, site_ld, soft], priority=1.0)

CAT_FAQ = {
    "ehr": [("What is an ambient AI scribe?", "An ambient scribe listens to the visit, with the patient's consent, and drafts a structured note in your template. In ARIYA it also suggests codes and queues orders, and the clinician reviews and signs everything."),
            ("Can I use my own templates?", "Yes. ARIYA comes with templates for each specialty, and you can edit them or build your own. The scribe writes into whichever template the visit uses."),
            ("Does the EHR include scheduling and a patient portal?", "Yes. Multi-provider scheduling, online booking, reminders, telehealth and a patient portal are part of the EHR, on the same record as billing and messages.")],
    "rcm": [("Do I need separate billing software?", "No. ARIYA builds the claim from the signed note, checks eligibility, scrubs the claim and tracks it to payment, so codes are never re-keyed into a second system."),
            ("How does ARIYA handle denials?", "Each denial is sorted by reason with the note and claim side by side, and ARIYA drafts the correction or appeal for your biller to review and send."),
            ("Can patients pay by text?", "Yes. Balances go out as a secure text-to-pay link, and you can keep cards on file and set up payment plans.")],
    "crm": [("What is a patient CRM?", "A patient CRM keeps every conversation and relationship detail on one timeline per patient, and helps you bring patients back with recalls and campaigns. In ARIYA it shares the record with the chart and billing."),
            ("Which channels land in the unified inbox?", "Texts, calls, voicemail, email, portal messages and internal notes, threaded under each patient."),
            ("Are patient texts and campaigns HIPAA-aware?", "Campaigns track consent and opt-outs, and messages are designed to share only what's needed. A BAA is signed with every workspace.")],
    "dispensing": [("Can I sell supplements from the chart?", "Yes. Recommend products or saved protocols from the visit, and the patient checks out by text with auto-ship for refills."),
            ("Does ARIYA support e-prescribing?", "ARIYA's prescribing screens sit in the chart with interaction checks. Connection to the Surescripts network is on the roadmap, and our integrations page shows its current status."),
            ("Can I track in-office inventory?", "Yes. Stock, lots and expiry dates are tracked for what you dispense on site.")],
    "ops-finance": [("Does ARIYA replace my accounting software?", "No. ARIYA handles bills, approvals, cards, budgets and reporting next to your clinical and revenue data. Sync with QuickBooks and Xero is on the roadmap."),
            ("Can I see profit by provider or location?", "Yes. Revenue from visits and payments sits next to costs, so you can see margins by provider and location."),
            ("How does bill pay work?", "Forward a vendor bill and ARIYA reads it, codes it, matches it to a purchase order and queues it for your approval.")],
    "ai-assistant": [("What can I ask ARIYA?", "Plain-language questions across patients, the schedule, claims, payments and spend, such as who owes a balance and is booked next week. ARIYA answers and offers to take the next step."),
            ("What is agentic scheduling?", "ARIYA's voice and chat agents answer calls and texts, and book, move and confirm visits around the clock. Patients' own AI assistants can book through a secure booking API."),
            ("Does the assistant respect permissions?", "Yes. It only sees what each team member is allowed to see, and every question and action is logged.")],
}
CAT_SPECS = {"ehr": ["primary-care", "internal-medicine", "pediatrics", "behavioral-health", "dermatology", "cardiology"],
             "rcm": ["primary-care", "urgent-care", "physical-therapy", "orthopedics", "gastroenterology", "family-medicine"],
             "crm": ["med-spa", "dental", "chiropractic", "weight-loss", "primary-care", "womens-health"],
             "dispensing": ["functional-medicine", "naturopathy", "concierge-dpc", "med-spa", "hormone-longevity", "weight-loss"],
             "ops-finance": ["med-spa", "dental", "urgent-care", "veterinary", "orthopedics", "plastic-surgery"],
             "ai-assistant": ["primary-care", "urgent-care", "med-spa", "pediatrics", "dental", "behavioral-health"]}

CAT_PAINT = {'ehr': 'feat-sky', 'rcm': 'feat-sunset', 'crm': 'feat-valley', 'dispensing': 'card-olive', 'ops-finance': 'feat-valley', 'ai-assistant': 'feat-sky'}

# product screen for each feature in the explorer, in the order of CATEGORIES[...]["features"]
FEAT_SHOT = {"ehr": ["visit", "chart", "chart", "schedule", "today", "visit"],
             "rcm": ["schedule", "rcm", "rcm", "rcm", "inbox", "owner"],
             "crm": ["inbox", "inbox", "crm", "crm", "crm", "chart"],
             "dispensing": ["pharmacy", "pharmacy", "pharmacy", "chart", "pharmacy", "finance"],
             "ops-finance": ["finance", "finance", "finance", "finance", "owner", "owner"],
             "ai-assistant": ["ask", "schedule", "ask", "today", "ask", "owner", "owner"]}

# app screens per platform page: (laptop, phone)
CAT_SHOT = {"ehr": ("visit", "chart"), "rcm": ("rcm", "rcm"), "crm": ("inbox", "crm"), "dispensing": ("pharmacy", "pharmacy"),
            "ops-finance": ("finance", "owner"), "ai-assistant": ("ask", "ask")}

def category(c):
    others = "".join(f'<a class="chip" href="/platform/{o["slug"]}">{E(o["name"])}</a>' for o in CATEGORIES if o is not c)
    shots = [c["screen"]] + [s for s in ["timeline", "assistant", "inbox", "claims", "schedule", "spend", "dispense", "scribe"] if s != c["screen"]][:2]
    feats = ""
    for i, (n, d) in enumerate(c["features"]):
        feats += f'<div class="pain"><h3 class="h4">{E(n)}</h3><p class="muted" style="margin-top:8px">{E(d)}</p></div>'
    body = f'''
<section class="phead"><div class="wrap"><div><div class="crumbs"><a href="/">Home</a> / Platform</div><h1 style="font-size:clamp(38px,5vw,60px)">{E(c["name"])}</h1><p class="kicker" style="font-size:22px;color:var(--teal2);margin-top:14px">{E(c["short"])}</p><p class="lead">{E(c["lead"].split(". ")[0])}.</p>
<div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a><a class="btn btn-ghost" href="/try">Try the demo</a></div></div>
<div class="stage shot-stage t-{c["slug"]}">{paint(CAT_PAINT[c["slug"]], "", "stage-art", sizes="(max-width: 860px) 92vw, 640px", eager=True)}{screen(CAT_SHOT[c["slug"]][0], "(max-width: 860px) 86vw, 560px")}</div></div></section>
<section class="fsec center"><div class="wrap"><span class="stag">What's included</span><h2>{E(c["short"])}, feature by feature</h2><p class="subtext">Pick a feature to see it in the app.</p>{fs.explorer([(E(n), E(d), FEAT_SHOT[c["slug"]][k]) for k, (n, d) in enumerate(c["features"])], screen, c["name"] + " features")}</div></section>
<section class="band"><div class="wrap"><h2>Popular with</h2><p class="lead" style="margin-top:10px">Specialties that lean on {E(c["name"].lower() if c["slug"] != "ehr" else "the EHR")} every day.</p><div class="chips" style="margin-top:20px">{"".join(f'<a class="chip" href="/specialties/{k}">{E(next(x["name"] for x in SPECIALTIES if x["slug"] == k))}</a>' for k in CAT_SPECS[c["slug"]])}<a class="chip more" href="/specialties">All specialties</a></div></div></section>
<section class="band"><div class="wrap"><div class="feat rev"><div class="stack"><h2>Under one roof with the rest</h2><p class="lead">Same patient, same record, no re-keying.</p><div class="chips" style="margin-top:18px">{others}</div></div><div class="dv-pad">{screen("chart", "(max-width: 860px) 86vw, 560px")}</div></div></div></section>
<section class="band cream"><div class="wrap" style="max-width:900px"><h2>{E(c["name"])} FAQ</h2><div class="faq" style="margin-top:20px">{"".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in CAT_FAQ[c["slug"]])}</div></div></section>
{ctaband()}'''
    t, d = CAT_SEO[c["slug"]]
    page(f"/platform/{c['slug']}", f"{t} | {BRAND}", body, d, crumbs=[("Platform", "/platform"), (c["name"], f"/platform/{c['slug']}")], priority=0.9)

def platform_index():
    body = f'''<section class="phead"><div class="wrap"><div><div class="crumbs"><a href="/">Home</a> / Platform</div><h1 style="font-size:clamp(38px,5vw,60px)">One platform for the whole practice</h1><p class="lead">Six products that would each be a company on their own, built as one.</p><div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a><a class="btn btn-ghost" href="/try">Try the demo</a></div></div><div class="studio-stage">{studio("owner")}</div></div></section>
{layers(valley('lv', house=False))}<section class="band cream fx-band"><div class="wrap"><div class="shead"><h2>Every feature, by team</h2></div>{feature_index()}</div></section>
<section class="band"><div class="wrap"><div class="grid g3">{"".join(f'<a class="catcard c-{c["slug"]}" href="/platform/{c["slug"]}"><h3>{E(c["name"])}</h3><p>{E(c["short"])}</p><ul class="small" style="margin:0;padding-left:18px;color:var(--ink2)">{"".join(f"<li>{E(f[0])}</li>" for f in c["features"])}</ul><span class="arrow">See features</span></a>' for c in CATEGORIES)}</div></div></section>{ctaband()}'''
    page("/platform", f"All-in-one medical practice software platform | {BRAND}", body, "One platform for the whole medical practice: AI EHR and scribe, billing and RCM, patient CRM, e-prescribing and dispensing, ops and finance, and an AI assistant.", crumbs=[("Platform", "/platform")], priority=0.9)

def spec_posts(s):
    want = (["cash-pay-clinic-memberships-packages-dispensing", "ambient-ai-scribe-buyers-guide", "hipaa-compliant-patient-texting-reactivation"] if s["cash"]
            else ["ambient-ai-scribe-buyers-guide", "reduce-claim-denials-checklist", "switching-ehr-data-migration-plan"])
    return [p for w in want for p in POSTS if p["slug"] == w]

def spec_faq(s):
    nm = s["name"]; low = nm.lower() if s["slug"] != "ent" else nm
    money = ("memberships, packages, deposits, retail and superbills in one checkout" if s["cash"]
             else "eligibility checks, AI-suggested coding, claim scrubbing, denial management and text-to-pay for patient balances")
    qa = [
        (f"What is the best EHR for {low}?", f"The best EHR for {low} is one that fits your workflows and doesn't need a stack of other tools around it. {BRAND} combines the EHR and ambient AI scribe with {money}, plus patient messaging, prescribing and practice finances, all on one patient record."),
        (f"Does {BRAND} have templates for {low}?", f"Yes. {BRAND} includes templates and workflows for {low}, such as {', '.join(w[0].lower() + w[1:] for w in s['workflows'][:2])}. You can adjust them to match how your practice works."),
        (f"Can we switch to {BRAND} from our current {low} software?", f"Yes. We migrate your patients, charts, documents, balances and appointments for free, and train your team before go-live. Most small practices switch within a few weeks."),
        (f"Is {BRAND} HIPAA compliant?", f"Yes. Data is encrypted in transit and at rest, access is role-based with audit logs, and a Business Associate Agreement (BAA) is signed with every workspace."),
    ]
    return "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in qa)

def specialty(s):
    pains = "".join(f'<div class="pain"><s>Today</s><h3 class="h4">{E(p)}</h3></div>' for p in s["pains"])
    wf = "".join(f"<li><span>{E(w)}</span></li>" for w in s["workflows"])
    rel = [x for x in SPECIALTIES if x["group"] == s["group"] and x is not s][:4]
    cats = ["ehr", "rcm", "crm", "dispensing", "ops-finance", "ai-assistant"]
    if s["cash"]:
        cats = ["crm", "dispensing", "rcm", "ehr", "ai-assistant", "ops-finance"]
    cards = "".join(f'<a class="catcard c-{k}" href="/platform/{k}"><h3 class="h4">{E(CAT[k]["name"])}</h3><p>{E(CAT[k]["short"])}</p><span class="arrow">Learn more<span class="sr"> about {E(CAT[k]["name"])}</span></span></a>' for k in cats)
    money = "Memberships, packages, deposits, superbills and retail, all in one checkout." if s["cash"] else "Eligibility, coding, claims, denials and patient balances, handled from the visit."
    body = f'''
<section class="phead"><div class="wrap"><div><div class="crumbs"><a href="/">Home</a> / <a href="/specialties">Specialties</a> / {E(s["group"])}</div>
<h1 style="font-size:clamp(36px,5vw,58px)">{E(s["name"])} EHR and practice software <span class="u-subtle">for the whole practice</span></h1><p class="lead">{E(s["hero"])} The chart, billing, patient texts and prescribing share one record.</p>
<div class="btn-row"><a class="btn btn-cta" href="/demo?specialty={s["slug"]}">Book a demo</a><a class="btn btn-ghost" href="/trial">Start free trial</a></div></div>
<div class="phead-img painted">{paint("pagehead", valley("sp", house=True, mood="day"), "ph-bg", sizes="(max-width: 900px) 100vw, 640px")}<div class="float">{ui.timeline(meta=s["name"] + " · sample patient", visit=s["workflows"][0])}</div></div></div></section>
<section class="band"><div class="wrap"><h2>Where the time goes now</h2><div class="pains" style="margin-top:28px">{pains}</div></div></section>
<section class="band cream"><div class="wrap"><div class="feat"><div class="stack"><h2>Built for how {E(s["name"].split(" and ")[0].lower())} works</h2><ul>{wf}<li><span><b>Getting paid:</b> {money}</span></li></ul><p style="margin-top:20px"><a class="arrow" href="/try">Try the {E(s["name"].lower())} demo</a></p><p class="muted" style="margin-top:8px">Switching from another system? See <a href="/switch">how free migration works</a> or <a href="/compare">compare {BRAND} with other platforms</a>.</p></div>
<div>{player([("scribe","The scribe writes your " + s["name"].lower() + " note"),("timeline","Every visit, message and payment in one timeline"),("claims" if not s["cash"] else "payment","Getting paid, automatically"),("assistant","Ask ARIYA about your practice")], s["name"] + " walkthrough")}</div></div></div></section>
<section class="fsec center"><div class="wrap"><span class="stag">The rest of ARIYA</span><h2>Everything else your {E(s["name"].split(" and ")[0].lower() if s["slug"] != "ent" else "ENT")} practice runs on</h2>{fs.explorer([(E(CAT[k]["name"]), E(CAT[k]["short"]), CAT_SHOT[k][0]) for k in cats], screen, "ARIYA products")}<div class="chips c" style="margin-top:32px">{"".join(f'<a class="chip" href="/platform/{k}">{E(CAT[k]["name"])}</a>' for k in cats)}</div></div></section>
<section class="band cream"><div class="wrap"><h3>Related specialties</h3><div style="margin-top:22px">{spec_tiles(rel)}</div></div></section>
<section class="band"><div class="wrap"><h2>Guides for {E(s["name"].lower() if s["slug"]!="ent" else s["name"])} practices</h2><div class="pgrid" style="margin-top:24px">{"".join(post_card(p) for p in spec_posts(s))}</div></div></section>
<section class="band cream"><div class="wrap" style="max-width:900px"><h2>{E(s["name"])} software FAQ</h2><div class="faq" style="margin-top:20px">{spec_faq(s)}</div></div></section>
{ctaband(f"See {BRAND} for {s['name'].lower()}.")}'''
    nm = s["name"]
    ttl = f"{nm} EHR and practice software | {BRAND}"
    if len(ttl) > 60: ttl = f"{nm} EHR software | {BRAND}"
    page(f"/specialties/{s['slug']}", ttl, body,
         f"{s['hero']} {BRAND} brings the EHR, AI scribe, {'payments, memberships' if s['cash'] else 'billing'}, patient messaging and finances for {nm.lower() if s['slug']!='ent' else nm} in one system.",
         crumbs=[("Specialties", "/specialties"), (nm, f"/specialties/{s['slug']}")], image=None, priority=0.8)

def specialties_index():
    secs = ""
    for g in GROUPS:
        items = [s for s in SPECIALTIES if s["group"] == g]
        secs += f'<section class="band {"cream" if GROUPS.index(g)%2 else ""}"><div class="wrap"><h2 style="font-size:clamp(28px,3vw,40px)">{E(g)}</h2><div style="margin-top:24px">{spec_tiles(items)}</div></div></section>'
    body = f'''<section class="phead"><div class="wrap"><div><div class="crumbs"><a href="/">Home</a> / Specialties</div><h1 style="font-size:clamp(38px,5vw,60px)">Software for 41 specialties</h1><p class="lead">From primary care and cardiology to med spas, functional medicine and veterinary clinics. Licensed and cash-pay practices run on the same platform, with templates and workflows for each.</p><div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a></div></div><div class="phead-img painted">{paint("pagehead", valley("tm", house=True, mood="dawn"), "ph-bg", sizes="(max-width: 900px) 100vw, 640px")}</div></div></section>{secs}{ctaband()}'''
    page("/specialties", f"EHR and practice software for every specialty | {BRAND}", body, "Practice management and EHR software for 41 specialties, from primary care, cardiology and dermatology to med spas, functional medicine and veterinary clinics.", crumbs=[("Specialties", "/specialties")], priority=0.9)

def demo_page():
    opts = "".join(f'<option value="{s["slug"]}">{E(s["name"])}</option>' for s in SPECIALTIES)
    body = f'''<section class="phead formpage"><div class="wrap" style="align-items:start">
<div class="stack"><h1 style="font-size:clamp(38px,5vw,58px)">Book a live walkthrough</h1><p class="lead">30 minutes with a product expert, on your own workflows. We'll walk through a day in your practice, and plan your free data migration.</p>
<ul class="after" style="padding:0;list-style:none;display:grid;gap:14px;margin-top:24px">{"".join(f'<li style="display:flex;gap:12px"><span class="check"></span><div><b>{E(a)}</b><div class="muted">{E(b)}</div></div></li>' for a,b in OFFERS)}</ul>
<p class="muted after" style="margin-top:24px">Prefer to explore alone? <a href="/try">Try the interactive demo</a> or <a href="/trial">start a free trial</a>.</p></div>
<div class="formcard"><form id="book-form" class="stack" novalidate><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="fgrid">
<div class="field"><label for="b-name">Full name</label><input id="b-name" name="name" required autocomplete="name"></div>
<div class="field"><label for="b-email">Work email</label><input id="b-email" name="email" type="email" required autocomplete="email"></div>
<div class="field"><label for="b-phone">Phone</label><input id="b-phone" name="phone" type="tel" autocomplete="tel"></div>
<div class="field"><label for="b-practice">Practice name</label><input id="b-practice" name="practice" required></div>
<div class="field"><label for="b-spec">Specialty</label><select id="b-spec" name="specialty">{opts}</select></div>
<div class="field"><label for="b-prov">Providers</label><select id="b-prov" name="providers"><option>1</option><option>2–5</option><option>6–15</option><option>16–50</option><option>50+</option></select></div>
<div class="field full"><label for="b-ehr">Current EHR or systems</label><input id="b-ehr" name="current" placeholder="e.g. athenahealth, Practice Better, spreadsheets"></div>
</div>
<div class="field"><label>Pick a day</label><div class="days" id="days"></div></div>
<div class="field"><label>Pick a time (your local time)</label><div class="slots" id="slots"></div></div>
<p id="book-msg" class="small" role="alert" style="color:var(--bad)" hidden></p>
<button class="btn btn-cta" type="submit" style="width:100%">Book my walkthrough</button>
<label class="small muted" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="b-callback" name="callback" style="width:24px;height:24px"> Call me back instead</label>
</form>
<div id="book-ok" class="ok-msg stack" hidden><h3>Request received</h3><p>We've received your request for <b data-when></b>. We'll email <b data-who></b> to confirm the time.</p><p>In the meantime, <a href="/try">try the interactive demo</a>.</p></div>
</div></div></section>
<script>{{const s=new URLSearchParams(location.search).get('specialty');if(s){{const o=document.querySelector('#b-spec option[value="'+s.replace(/[^a-z-]/g,'')+'"]');if(o)o.selected=true}}}}</script>'''
    page("/demo", f"Book a demo | {BRAND}", body, "Book a 30-minute live walkthrough of ARIYA on your own workflows, and plan your free data migration with a product expert.", crumbs=[("Book a demo", "/demo")], priority=0.9)

def trial_page():
    opts = "".join(f'<option value="{s["slug"]}">{E(s["name"])}</option>' for s in SPECIALTIES)
    body = f'''<section class="phead formpage"><div class="wrap" style="align-items:start">
<div class="stack"><h1 style="font-size:clamp(38px,5vw,58px)">Start your 14-day free trial</h1><p class="lead">Self-serve and free for 14 days. No credit card. Your workspace comes pre-loaded with sample patients so you can explore every part of {BRAND} right away.</p>
<div class="steps after" style="grid-template-columns:minmax(0,1fr);margin-top:24px"><div class="step"><div class="n">1</div><h3 class="h4">Create your workspace</h3><p>Takes about two minutes. Your BAA is signed on creation.</p></div><div class="step"><div class="n">2</div><h3 class="h4">Explore with sample data</h3><p>Chart a visit with the scribe, send a claim, run a campaign.</p></div><div class="step"><div class="n">3</div><h3 class="h4">Bring your data when ready</h3><p>We migrate it for free when you decide to switch.</p></div></div></div>
<div class="formcard"><form id="trial-form" class="stack"><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="fgrid">
<div class="field"><label for="t-first">First name</label><input id="t-first" name="first" required autocomplete="given-name"></div>
<div class="field"><label for="t-last">Last name</label><input id="t-last" name="last" required autocomplete="family-name"></div>
<div class="field full"><label for="t-email">Work email</label><input id="t-email" name="email" type="email" required autocomplete="email"></div>
<div class="field full"><label for="t-practice">Practice name</label><input id="t-practice" name="practice" required></div>
<div class="field full"><label for="t-spec">Specialty</label><select id="t-spec" name="specialty">{opts}</select></div>
</div>
<button class="btn btn-cta" type="submit" style="width:100%">Start free trial</button>
<p class="small muted">By starting a trial you agree to the <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>.</p>
</form>
<div id="trial-ok" class="ok-msg stack" hidden><h3>Thanks, you're on the list</h3><p>We'll email <b data-who></b> with access to your 14-day trial workspace.</p><p>Want a guided tour instead? <a href="/demo">Book a live walkthrough</a>.</p></div>
</div></div></section>'''
    page("/trial", f"Start a 14-day free trial | {BRAND}", body, "Try the AI-native practice platform free for 14 days. Self-serve, no credit card, with sample patients pre-loaded so you can explore every feature.", crumbs=[("Free trial", "/trial")], priority=0.8)

def pricing_page():
    body = f'''<section class="phead"><div class="wrap"><div><h1 style="font-size:clamp(38px,5vw,60px)">One bill for the whole practice</h1><p class="lead">Per provider, per month, instead of a dozen separate subscriptions. Every plan includes free data migration, onboarding, a signed BAA and a 14-day free trial.</p></div>
<div class="formcard" id="est"><h3>Estimate your price</h3><div class="field" style="margin-top:18px"><label for="prov">Providers: <span id="provout"></span></label><input id="prov" type="range" min="1" max="40" value="3" style="min-height:44px;padding:0;accent-color:var(--act)"></div><div class="field" style="margin-top:12px"><label for="planpick">Plan</label><select id="planpick"><option value="199">Essentials</option><option value="349" selected>Practice</option><option value="499">Complete</option></select></div><div style="margin-top:18px;font:500 44px/1 Inter,system-ui,-apple-system,sans-serif;letter-spacing:-.03em" id="estout"></div><p class="note">Sample pricing for this preview. Payment processing billed separately.</p></div></div></section>
<section class="band"><div class="wrap"><div class="plans">
<div class="plan"><h3>Essentials</h3><div class="price">$199<small> /provider/mo</small></div><p class="muted">For solo and small practices.</p><ul><li>AI EHR and ambient scribe</li><li>Scheduling and patient portal</li><li>Unified inbox</li><li>E-prescribing and dispensing</li></ul><a class="btn btn-ghost" href="/trial">Start free trial</a></div>
<div class="plan hot"><h3>Practice</h3><div class="price">$349<small> /provider/mo</small></div><p class="muted">Most popular. Everything to run and grow.</p><ul><li>Everything in Essentials</li><li>Revenue cycle and claims</li><li>CRM, re-engagement and campaigns</li><li>AI receptionist and agentic scheduling</li></ul><a class="btn btn-cta" href="/demo">Book a demo</a></div>
<div class="plan"><h3>Complete</h3><div class="price">$499<small> /provider/mo</small></div><p class="muted">For groups that also want AP and purchasing in ARIYA.</p><ul><li>Everything in Practice</li><li>Ops and finance: AP, cards, spend</li><li>Procurement and vendor management</li><li>Multi-location reporting</li></ul><a class="btn btn-ghost" href="/demo">Talk to us</a></div>
</div><p class="note">Sample pricing for this preview; final pricing to be confirmed.</p></div></section>
<section class="band cream"><div class="wrap"><div class="feat"><div class="stack"><h2>What a practice like yours would pay</h2><p class="lead">A three-provider practice on the Practice plan pays $1,047 a month for the EHR and ambient scribe, billing and claims, the unified inbox and campaigns, and the AI receptionist and booking agents. Add up what you pay today for those tools, then compare.</p><p><a class="btn btn-ghost" href="/roi">Compare with your current tools</a></p><p class="note">Sample pricing for this preview.</p></div>
<div class="wcard"><h3>Included in every plan</h3><ul class="incl">{"".join(f'<li><span class="check"></span>{t}</li>' for t in ["Free data migration from your current systems", "Onboarding and training for every role", "A signed BAA with every workspace", "Sample-data workspace to explore before you switch", "14-day free trial, no credit card"])}</ul></div></div></div></section>
<section class="band cream"><div class="wrap"><h2>Questions</h2><div class="faq" style="margin-top:20px">
<details><summary>Is {BRAND} HIPAA compliant?</summary><p>Yes. Data is encrypted in transit and at rest, access is role-based with audit logs and two-step sign-in, and a BAA is signed when your workspace is created.</p></details>
<details><summary>How does the free data migration work?</summary><p>Our team exports your patients, charts, documents, balances and appointments from your current systems, maps them and imports them before go-live. There is no charge.</p></details>
<details><summary>Do I need a credit card for the trial?</summary><p>No. The 14-day trial is self-serve and free. You only add payment details if you decide to continue.</p></details>
<details><summary>How do payments and processing work?</summary><p>Patient payments, claims and vendor payments run through {BRAND}. Card processing is billed at a transparent per-transaction rate.</p></details>
<details><summary>Do I pay extra for the AI?</summary><p>The ambient scribe and AI coding suggestions are in every plan. The AI receptionist and booking agents are part of the Practice plan and above.</p></details>
<details><summary>Can I use only part of the platform?</summary><p>Yes. Start with the parts you need and turn on the rest when you're ready. Everything is already on the same chart, so nothing needs migrating later.</p></details>
</div></div></section>{ctaband()}'''
    page("/pricing", f"EHR and practice software pricing | {BRAND}", body, "Simple per-provider pricing for the whole practice platform: EHR and scribe, billing, CRM, dispensing, finance and AI assistant. Free migration and a 14-day trial.", crumbs=[("Pricing", "/pricing")], priority=0.8)

def switch_page():
    body = f'''<section class="phead"><div class="wrap"><div><h1 style="font-size:clamp(38px,5vw,60px)">Switch EHRs for free. We do the work.</h1><p class="lead">Our team moves your data and trains every role, at no cost.</p><div class="btn-row"><a class="btn btn-cta" href="/demo">Plan my migration</a></div></div><div class="phead-img painted">{paint("pagehead", valley("mg", house=True, mood="dusk"), "ph-bg", sizes="(max-width: 900px) 100vw, 640px")}</div></div></section>
{fs.letter(screen, h2='<span class="u-block">Everything you run today,</span> <span class="u-subtle">moved into one place.</span>', sub="We export, map and import it all. Watch it happen.", labels=("Before migration", "After go-live"), shot="chart")}
<section class="band"><div class="wrap"><div class="steps">
<div class="step"><div class="n">1</div><h3 class="h4">Map your stack</h3><p>On your walkthrough we list every tool you use today and what moves where.</p></div>
<div class="step"><div class="n">2</div><h3 class="h4">We migrate your data</h3><p>Patients, charts, documents, medications, balances, appointments, vendors and templates.</p></div>
<div class="step"><div class="n">3</div><h3 class="h4">Train and go live</h3><p>Role-based training for providers, front desk, billing and owners. Then one login.</p></div>
</div></div></section>
<section class="band cream"><div class="wrap"><h2>What we move for you</h2><div class="chips" style="margin-top:24px">{"".join(f'<span class="chip">{t}</span>' for t in ["Demographics","Charts and notes","Problem lists","Medications and allergies","Lab results","Documents and images","Appointments","Balances and ledgers","Insurance details","Memberships and packages","Supplement protocols","Vendors and bills","Templates and forms"])}</div></div></section>
<section class="band"><div class="wrap" style="max-width:900px"><h2>Switching FAQ</h2><div class="faq" style="margin-top:20px">
<details><summary>How much does switching cost?</summary><p>Nothing. Data migration, template setup and training are included.</p></details>
<details><summary>How long does it take?</summary><p>It depends on how much data you have and how many tools you're replacing. We agree a go-live date with you on your walkthrough and plan backwards from it.</p></details>
<details><summary>Do we have to stop seeing patients during the switch?</summary><p>No. You keep working in your current systems while we migrate, and we check the imported data with you before go-live.</p></details>
<details><summary>Which systems can you migrate from?</summary><p>Any system that can export your data, including EHRs, billing systems, texting tools, spreadsheets and supplement stores. Tell us what you use on your walkthrough and we'll confirm what moves.</p></details>
</div></div></section>{ctaband()}'''
    page("/switch", f"Switch EHRs with free data migration | {BRAND}", body, "Switching EHRs is free with ARIYA. We migrate your patients, charts, documents, balances and schedules, and train your team before go-live.", crumbs=[("Switching", "/switch")], priority=0.8)

def company_page():
    body = f'''<section class="phead"><div class="wrap"><div><h1 style="font-size:clamp(38px,5vw,60px)">Why we're building {BRAND}</h1><p class="lead">Practices run on 10 to 20 disconnected tools. Every handoff between them costs time, money and attention that should go to patients. We believe a practice should run on one platform, with one record and one AI that sees it all.</p></div><div class="phead-img painted">{paint("pagehead", valley("tm", house=True, mood="dawn"), "ph-bg", sizes="(max-width: 900px) 100vw, 640px")}</div></div></section>
<section class="band"><div class="wrap grid g3">
<div class="stack"><h3>One chart for all of it</h3><p class="muted">When the note, the messages and the payments sit on one record, nobody copies them between systems.</p></div>
<div class="stack"><h3>AI-native from day one</h3><p class="muted">Not AI added to old software. ARIYA is built around agents that do the work.</p></div>
<div class="stack"><h3>Every kind of practice</h3><p class="muted">From primary care and specialty medicine to med spas, wellness clinics and veterinary.</p></div>
</div></section>
<section class="band cream" id="contact"><div class="wrap"><div class="feat"><div class="stack"><h2>Get in touch</h2><p class="lead">The fastest way to reach us is to book a walkthrough. We reply to every request within one business day.</p><div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a></div></div><div class="formcard"><p class="muted">Sales and partnerships</p><p style="font-size:20px;margin-top:6px">hello@ariya.example</p><p class="muted" style="margin-top:16px">Support for customers</p><p style="font-size:20px;margin-top:6px">support@ariya.example</p><p class="note">Placeholder addresses until the domain is set.</p></div></div></div></section>'''
    page("/company", f"About {BRAND}", body, "Why we're building ARIYA: one AI-native platform that replaces the 15-tool stack medical practices run on today.", crumbs=[("Company", "/company")], priority=0.5)

def legal(path, title):
    body = f'''<section class="band"><div class="wrap" style="max-width:780px"><h1 style="font-size:44px">{title}</h1><p class="lead" style="margin-top:18px">This page is a placeholder for the preview site. The final {title.lower()} will be published before launch.</p><p style="margin-top:18px">{BRAND} collects only the business contact details you submit in our forms, to respond to your request. We do not collect patient data on this website.</p></div></section>'''
    page(path, f"{title} | {BRAND}", body, f"{BRAND} {title.lower()}.", noindex=True)

APP_DEMO_URL = os.environ.get("APP_DEMO_URL", "https://ariya-app.vercel.app/").strip()  # public demo deployment of the real app, once approved

def try_page():
    if APP_DEMO_URL:  # old /try links hand off to the live demo app
        u = E(APP_DEMO_URL)
        body = f'''<section class="band"><div class="wrap center" style="max-width:640px"><h1 style="font-size:40px">Opening the {BRAND} demo</h1><p class="lead" style="margin-top:14px">The real {BRAND} app, running a demo practice with sample patients.</p><p style="margin-top:22px"><a class="btn btn-cta" href="{u}">Open the demo</a></p></div></section>
<script>location.replace({json.dumps(APP_DEMO_URL)})</script>'''
        return page("/try", f"Interactive demo | {BRAND}", body, "Open the ARIYA demo app with sample patients.", noindex=True)
    body = f'''<section style="background:var(--cream);padding:28px 0 12px"><div class="wrap" style="display:flex;flex-wrap:wrap;gap:16px;align-items:end;justify-content:space-between"><div><h1 style="font-size:clamp(30px,4vw,44px)">Try {BRAND} yourself</h1><p class="muted" style="margin-top:8px">A working demo practice with sample patients. Click anything.</p></div>
<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><label class="small" for="dspec">Practice type</label><select id="dspec" class="btn btn-ghost" style="padding:0 16px"></select><button type="button" class="btn btn-ghost" id="tourbtn">Take the tour</button><a class="btn btn-cta" href="/demo">Book a demo</a></div></div></section>
<section style="background:var(--cream);padding:8px 0 56px"><div class="wrap"><div id="app" class="app"><div class="formcard center" style="padding:60px 20px"><h3>The interactive demo is being built</h3><p class="muted" style="margin-top:10px">Check back shortly, or book a live walkthrough.</p></div></div><p class="note">Demo with sample data. Nothing you do here is saved or sent.</p></div></section>
<link rel="stylesheet" href="/assets/demo.css?v={V('demo.css')}"><script src="/assets/demo.js?v={V('demo.js')}" defer></script>'''
    page("/try", f"Interactive demo: try the practice platform | {BRAND}", body, "Click through a working demo practice with sample patients: AI scribe, claims, unified inbox, dispensing, bills and the AI assistant. No sign-up needed.", crumbs=[("Interactive demo", "/try")], priority=0.9)

# ------------------------------------------------------------------ blog
def _d(iso): return datetime.date.fromisoformat(iso).strftime("%B %-d, %Y")
# One image style: a FLORA painting as the backdrop, with a real ARIYA screen floating on it.
POST_ART = {"how-many-software-tools-does-a-medical-practice-need": ("feat-valley", "owner"), "ambient-ai-scribe-buyers-guide": ("feat-sky", "visit"),
            "reduce-claim-denials-checklist": ("feat-sunset", "rcm"), "switching-ehr-data-migration-plan": ("landscape", "today"),
            "cash-pay-clinic-memberships-packages-dispensing": ("card-olive", "pharmacy"), "agentic-scheduling-ai-agents-book-appointments": ("feat-sky", "schedule"),
            "hipaa-compliant-patient-texting-reactivation": ("feat-valley", "inbox")}
def painted(name, shot, sizes="(max-width: 900px) 92vw, 600px", eager=False):
    return f'<div class="pa">{paint(name, valley("pa" + shot, house=False, mood="day"), "pa-bg", sizes=sizes, eager=eager)}<div class="pa-shot">{screen_img(shot, "web", sizes)}</div></div>'
def post_art(p, sizes="(max-width: 900px) 92vw, 600px", eager=False):
    n, sh = POST_ART.get(p["slug"], ("feat-sky", "today"))
    return painted(n, sh, sizes, eager)

def post_card(p):
    return f'''<a class="pcard-b" href="/blog/{p["slug"]}"><div class="pimg">{post_art(p, "(max-width: 760px) 92vw, 380px")}</div><div class="pbody"><span class="ptag">{E(p["tag"])}</span><h3>{E(p["title"])}</h3><p>{E(p["desc"])}</p><span class="pmeta">{_d(p["date"])} · {p["minutes"]} min read</span></div></a>'''

def blog_index():
    posts = sorted(POSTS, key=lambda p: p["date"], reverse=True)
    tags = sorted({p["tag"] for p in posts})
    feat, rest = posts[0], posts[1:]
    body = f'''<section class="phead"><div class="wrap" style="grid-template-columns:minmax(0,1fr)"><div><div class="crumbs"><a href="/">Home</a> / Blog</div><h1 style="font-size:clamp(38px,5vw,60px)">The {BRAND} blog</h1><p class="lead">Practical guides for practice owners and managers on running a modern medical practice: clinical AI, billing, patient engagement, cash-pay revenue and switching software.</p>
<div class="chips" style="margin-top:22px">{"".join(f'<span class="chip">{E(t)}</span>' for t in tags)}</div></div></div></section>
<section class="band"><div class="wrap"><a class="pfeat" href="/blog/{feat["slug"]}"><div class="pimg">{post_art(feat, "(max-width: 760px) 92vw, 640px")}</div><div class="pbody"><span class="ptag">{E(feat["tag"])}</span><h2>{E(feat["title"])}</h2><p class="lead">{E(feat["desc"])}</p><span class="pmeta">{_d(feat["date"])} · {feat["minutes"]} min read</span></div></a>
<div class="pgrid" style="margin-top:28px">{"".join(post_card(p) for p in rest)}</div></div></section>{ctaband()}'''
    ld = {"@context": "https://schema.org", "@type": "Blog", "name": f"{BRAND} blog", "url": SITE + "/blog", "publisher": {"@id": SITE + "/#org"},
          "blogPost": [{"@type": "BlogPosting", "headline": p["title"], "url": f"{SITE}/blog/{p['slug']}", "datePublished": p["date"]} for p in posts]}
    page("/blog", f"Blog: guides for running a modern medical practice | {BRAND}", body, "Practical guides for practice owners on clinical AI, AI scribes, billing and denials, patient texting, cash-pay revenue, agentic scheduling and switching EHRs.", ld=[ld], crumbs=[("Blog", "/blog")], priority=0.8, lastmod=posts[0]["updated"])

def blog_post(p):
    toc, n = [], 0
    def anchor(m):
        nonlocal n
        n += 1; t = m.group(1); a = re.sub(r"[^a-z0-9]+", "-", html.unescape(re.sub(r"<[^>]+>", "", t)).lower()).strip("-")
        toc.append((a, re.sub(r"<[^>]+>", "", t))); return f'<h2 id="{a}">{t}</h2>'
    content = re.sub(r"<h2>(.*?)</h2>", anchor, p["body"])
    words = len(re.sub(r"<[^>]+>", " ", p["body"]).split())
    rel_posts = [q for q in POSTS if q is not p and (set(q["related"]) & set(p["related"]))][:3]
    if len(rel_posts) < 3: rel_posts += [q for q in POSTS if q is not p and q not in rel_posts][:3 - len(rel_posts)]
    prods = "".join(f'<a class="chip" href="/platform/{k}">{E(CAT[k]["name"])}</a>' for k in p["related"])
    hero = f"{SITE}/og/blog-{p['slug']}.png"
    body = f'''<article class="post"><header class="post-head"><div class="wrap narrow"><div class="crumbs"><a href="/">Home</a> / <a href="/blog">Blog</a> / {E(p["tag"])}</div><span class="ptag">{E(p["tag"])}</span><h1>{E(p["title"])}</h1><p class="lead">{E(p["desc"])}</p>
<p class="pmeta">By the {BRAND} team · <time datetime="{p["date"]}">{_d(p["date"])}</time> · {p["minutes"]} min read</p></div>
<div class="wrap"><div class="post-hero">{post_art(p, "(max-width: 1100px) 94vw, 1100px", eager=True)}</div></div></header>
<div class="wrap post-grid"><aside class="toc" aria-label="On this page"><b>On this page</b><ol>{"".join(f'<li><a href="#{a}">{E(t)}</a></li>' for a, t in toc)}</ol>
<div class="toc-cta"><b>See it on your workflows</b><p>Book a 30-minute live walkthrough.</p><a class="btn btn-cta" href="/demo">Book a demo</a></div></aside>
<div class="prose">{content}<div class="post-foot"><b>Related products</b><div class="chips" style="margin-top:12px">{prods}</div></div></div></div></article>
<section class="band cream"><div class="wrap"><h2>Keep reading</h2><div class="pgrid" style="margin-top:28px">{"".join(post_card(q) for q in rel_posts)}</div></div></section>{ctaband()}'''
    ld = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": p["title"], "description": p["desc"], "image": [hero],
          "datePublished": p["date"], "dateModified": p["updated"], "wordCount": words, "articleSection": p["tag"],
          "author": {"@type": "Organization", "name": f"{BRAND} team", "url": SITE + "/company"}, "publisher": {"@id": SITE + "/#org"},
          "mainEntityOfPage": f"{SITE}/blog/{p['slug']}"}
    page(f"/blog/{p['slug']}", (f"{p['seo_title']} | {BRAND}" if len(p['seo_title']) <= 52 else p['seo_title']), body, p["desc"], ld=[ORG_LD, ld], crumbs=[("Blog", "/blog"), (p["title"], f"/blog/{p['slug']}")], image=hero, og_type="article", priority=0.7, lastmod=p["updated"])

def blog_teaser():
    posts = sorted(POSTS, key=lambda p: p["date"], reverse=True)[:3]
    return f'''<section class="band"><div class="wrap"><div class="shead"><h2>From the blog</h2><p class="lead">Guides for running a modern practice.</p></div><div class="pgrid">{"".join(post_card(p) for p in posts)}</div><div class="btn-row c" style="margin-top:32px"><a class="btn btn-ghost" href="/blog">Read the blog</a></div></div></section>'''

def not_found():
    body = f'''<section class="phead"><div class="wrap" style="grid-template-columns:minmax(0,1fr)"><div><h1 style="font-size:clamp(38px,5vw,60px)">Page not found</h1><p class="lead">The page you're looking for has moved or doesn't exist.</p><div class="btn-row"><a class="btn btn-cta" href="/">Go home</a><a class="btn btn-ghost" href="/specialties">Browse specialties</a><a class="btn btn-ghost" href="/blog">Read the blog</a></div></div></div></section>'''
    page("/404", f"Page not found | {BRAND}", body, "Page not found.", noindex=True)

def icons():
    from PIL import Image, ImageDraw, ImageFont
    F = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"
    def mk(n, r):
        im = Image.new("RGBA", (n, n), (0, 0, 0, 0)); draw_icon(im, 0, 0, n, r); return im
    mk(512, .22).save(os.path.join(OUT, "assets", "logo.png"))
    shutil.copy(os.path.join(OUT, "og", "home.png"), os.path.join(OUT, "assets", "og.png"))
    mk(180, 0).convert("RGB").save(os.path.join(OUT, "apple-touch-icon.png"))
    for n in (192, 512): mk(n, .22).save(os.path.join(OUT, "assets", f"icon-{n}.png"))
    mk(512, 0).convert("RGB").save(os.path.join(OUT, "assets", "icon-maskable-512.png"))
    mk(64, .22).save(os.path.join(OUT, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
    open(os.path.join(OUT, "site.webmanifest"), "w").write(json.dumps({"name": f"{BRAND}: your whole practice, under one roof", "short_name": BRAND, "start_url": "/", "display": "browser", "background_color": "#F6F8FC", "theme_color": "#F6F8FC",
        "icons": [{"src": "/assets/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/assets/icon-512.png", "sizes": "512x512", "type": "image/png"}, {"src": "/assets/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, indent=1))

def seo_files():
    urls = "".join(f"<url><loc>{SITE}{p if p != '/' else '/'}</loc><lastmod>{m}</lastmod><priority>{pr:.1f}</priority></url>" for p, m, pr in PAGES)
    open(os.path.join(OUT, "sitemap.xml"), "w").write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')
    open(os.path.join(OUT, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE}/sitemap.xml\n")
    items = "".join(f"<item><title>{E(p['title'])}</title><link>{SITE}/blog/{p['slug']}</link><guid>{SITE}/blog/{p['slug']}</guid><pubDate>{datetime.date.fromisoformat(p['date']).strftime('%a, %d %b %Y')} 09:00:00 +0000</pubDate><description>{E(p['desc'])}</description></item>" for p in sorted(POSTS, key=lambda p: p["date"], reverse=True))
    os.makedirs(os.path.join(OUT, "blog"), exist_ok=True)
    open(os.path.join(OUT, "blog", "rss.xml"), "w").write(f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>{BRAND} blog</title><link>{SITE}/blog</link><description>Guides for running a modern medical practice.</description><language>en-us</language>{items}</channel></rss>\n')

def main():
    if os.path.isdir(OUT):
        for f in os.listdir(OUT):
            if f in ("img", "api", "vercel.json", ".git", "README.md", "src", "package.json"):
                continue
            p = os.path.join(OUT, f)
            shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    os.makedirs(os.path.join(OUT, "assets"), exist_ok=True)
    os.makedirs(os.path.join(OUT, "img"), exist_ok=True)
    for f in os.listdir(os.path.join(OUT, "img")):
        b, ext = os.path.splitext(f)
        if ext in (".jpg", ".webp", ".png"): IMG_EXT[b] = ext[1:]
    extra = {"hero": "#13564e", "team": "#0b413b", "manager": "#3a6b8c"}
    for s in SPECIALTIES: extra[s["slug"]] = s["color"]
    for slug, col in extra.items():
        open(os.path.join(OUT, "img", slug + ".svg"), "w").write(placeholder(slug, col, slug))
    for f in os.listdir(os.path.join(SRC, "assets")):
        shutil.copy(os.path.join(SRC, "assets", f), os.path.join(OUT, "assets", f))
    open(os.path.join(OUT, "assets", "favicon.svg"), "w").write(FAVICON_SVG)
    open(os.path.join(OUT, "assets", "logo.svg"), "w").write(LOGO_SVG)
    home(); platform_index(); specialties_index(); demo_page(); trial_page(); pricing_page(); switch_page(); company_page(); try_page()
    legal("/privacy", "Privacy policy"); legal("/terms", "Terms of service")
    for c in CATEGORIES: category(c)
    for s in SPECIALTIES: specialty(s)
    more.build(globals())
    blog_index()
    for p in POSTS: blog_post(p)
    open(os.path.join(OUT, "assets", "chat-kb.json"), "w").write(json.dumps(more.chat_kb(BRAND, CATEGORIES, SPECIALTIES, POSTS), separators=(",", ":")))
    not_found(); seo_files(); icons()
    json.dump(LASTMOD, open(LASTMOD_FILE, "w"), indent=0, sort_keys=True)
    print("built", OUT, len(PAGES), "indexable pages")

if __name__ == "__main__":
    main()
