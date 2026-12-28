"""Static site generator for the Arrow marketing site.
Usage: python3 build.py OUT_DIR
"""
import html, json, os, re, shutil, sys, datetime
from content import BRAND, SITE_NAME, HEADLINE, KICKER, SUBHEAD, TAGLINE, POSITIONING, OFFERS, CATEGORIES, SPECIALTIES, GROUPS
import ui
import cards
import brand
import cta
from gtag import GTAG
from brand import logo_html, icon_svg, draw_icon, draw_word, FAVICON_SVG, LOGO_SVG, word_svg
from blog import POSTS
import seo as _seo; _seo.add_post_faqs(POSTS)  # answer-first FAQs on the older guides
# Dec 21 (Yaniv: "make sure they're perfect"): read times come from the text, at 230 words a minute, so a 600-word guide no longer says 8 min
for _p in POSTS: _p["minutes"] = max(2, round(len(re.sub(r"<[^>]+>", " ", _p["body"]).split()) / 230))
# Hand-picked Keep reading rows where the automatic match drifted off topic
KEEP_READING = {
    "verify-insurance-eligibility-before-the-visit": ["reduce-claim-denials-checklist", "prior-authorization-workflow-small-practice", "collect-patient-balances-without-awkward-conversations"],
    "collect-patient-balances-without-awkward-conversations": ["healthcare-payment-processing-inside-the-emr", "verify-insurance-eligibility-before-the-visit", "reduce-days-in-accounts-receivable"],
    "healthcare-payment-processing-inside-the-emr": ["collect-patient-balances-without-awkward-conversations", "reduce-days-in-accounts-receivable", "cash-pay-clinic-memberships-packages-dispensing"],
    "payer-aware-ai-scribe": ["ambient-ai-scribe-buyers-guide", "reduce-claim-denials-checklist", "ai-scribe-vs-human-medical-scribe"],
    "global-surgery-period-modifiers-guide": ["operative-note-documentation-checklist", "wiser-medicare-prior-authorization-surgical-practices", "ambulatory-surgery-center-operating-metrics"],
    "operative-note-documentation-checklist": ["global-surgery-period-modifiers-guide", "payer-aware-ai-scribe", "wiser-medicare-prior-authorization-surgical-practices"],
    "wiser-medicare-prior-authorization-surgical-practices": ["prior-authorization-workflow-small-practice", "global-surgery-period-modifiers-guide", "operative-note-documentation-checklist"],
    "ambulatory-surgery-center-operating-metrics": ["global-surgery-period-modifiers-guide", "wiser-medicare-prior-authorization-surgical-practices", "practice-owner-monthly-dashboard-kpis"],
}
import blog_art
import more
from showcase import showcase, feature_index, stack, layers
from calm import valley
from pgrid import pgrid
from book import book_modal, book_inline
from request_form import request_body, reserve_action_ld, CAL_LINK as DEMO_CAL_LINK
import fullplat
import features
from mess import mess
from seq import hero_seq
import lp
import ftour
from agents import agents
from frontdesk import frontdesk
from scribes import S as SCRIBES
import adlp
from paint import paint
import fsections as fs
import seo
from devices import laptop, tablet, phone, imac, studio, screen, screen_img, land

OUT = sys.argv[1] if len(sys.argv) > 1 else "dist"
import subprocess; subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "brand", "sync.py")], check=True)
SRC = os.path.dirname(os.path.abspath(__file__))
E = html.escape
CAT = {c["slug"]: c for c in CATEGORIES}
DOT = {"ehr": ("var(--ariya-tint)", "var(--ariya-action)", "EH"), "rcm": ("var(--ariya-blue-100)", "var(--ariya-action)", "$"), "crm": ("#FDE7F1", "var(--ariya-ink)", "CR"),
       "dispensing": ("#E6F3E0", "var(--ariya-ok)", "RX"), "finance": ("#FDF5D2", "var(--ariya-warn)", "OP"), "ai-assistant": ("var(--ariya-ink)", "#fff", "AI")}

SITE = os.environ.get("SITE_URL", "https://runonarrow.com").rstrip("/")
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
    "ehr": ("AI EHR with ambient AI scribe", "An EHR with a built-in ambient scribe, specialty templates, e-prescribing, labs and orders, all on one patient record with billing and messaging."),
    "rcm": ("Medical billing and revenue cycle software", "Revenue cycle management built into the EHR: eligibility, AI coding, claim scrubbing, denial management, patient payments and online payments."),
    "crm": ("Patient CRM: leads, campaigns and revenue", "A HIPAA-aware patient CRM that answers every lead in a minute, works it with text and email campaigns until it books, and turns it into a patient in one step, with bookings and revenue per campaign. Plus a unified inbox for texts, calls and secure messages."),
    "dispensing": ("E-prescribing and supplements", "E-prescribing to the patient's pharmacy, plus a supplement and product store with protocols, auto-ship and patient checkout, sent straight from the chart."),
    "finance": ("Practice finance, AP and spend management", "Run the business side of your practice: vendor bills and AP, cards, banking, purchasing and reporting next to clinical and revenue data."),
    "ai-assistant": ("AI assistant and agentic scheduling", "An AI assistant that answers questions across the chart and the money, plus voice and chat agents that book, move and fill appointments around the clock."),
}

from spec_photos import SPEC_ALT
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
def abar():
    """Dec 20 (Yaniv, beside Rogo's "Announcing our $400M Series E raise" bar: "Add a white banner to the top that says
    explore our solution, no more disparate vendors to run your practice / all in one and then link to our platform
    page"): a thin white bar above the header that links to /platform. Its close button hides it for good on that
    browser, and the inline script hides it before paint on later pages."""
    ar = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 3.8 12.7 8l-4.2 4.2"/></svg>'
    x = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
    return ('<div class="abar" id="abar"><a class="abar-a" href="/platform">'
            '<span class="abar-l">Replace the separate vendors that run your practice with one platform.</span>'
            '<span class="abar-s">One platform for your whole practice.</span>'
            f'<b>Explore<span class="abar-l"> the platform</span></b>{ar}</a>'
            f'<button type="button" class="abar-x" aria-label="Close this message">{x}</button></div>'
            '<script>try{if(localStorage.getItem("arrow_abar")==="closed")document.getElementById("abar").remove()}catch(e){}</script>')

def header():
    """Dec 10 (Yaniv: "make our menu less overwhelming"): four calm menus instead of five busy ones.
    Platform and Features merge into Product. Each menu is a small panel under its button with two short
    groups, names first, and one footer link to the full list. Every page that left the menu is one click
    away from that footer link or the site footer."""
    arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
    def group(eyebrow, rows, count=False):
        ico = lambda r: f'<i class="nv-i">{features._svg(r[3], 18)}</i>' if len(r) > 3 else ""
        links = "".join(f'<a class="nv-a{" nv-ai" if len(r) > 3 else ""}" href="{r[2]}">{ico(r)}<span class="nv-x"><b>{E(r[0])}</b>{f"<span>{E(r[1])}</span>" if r[1] else ""}</span></a>' for r in rows)
        num = ""  # Dec 12: no zero-padded counts on menu groups
        return f'<div class="nv-c"><p class="nv-e">{E(eyebrow)}{num}</p>{links}</div>'
    def menu(mid, label, groups, foot, cls=""):
        f = "".join(f'<a href="{u}"{" class=nv-2" if k else ""}>{E(t)}{arrow}</a>' for k, (t, u) in enumerate(foot))
        return (f'<div class="mega nv{cls}" id="{mid}" role="region" aria-label="{label}"><div class="nv-p">'
                f'<div class="nv-g">{"".join(group(e, r, bool(cls)) for e, r in groups)}</div><p class="nv-f">{f}</p></div></div>')
    # Dec 11 (Yaniv: "do what Ona did with the list of products"): a quiet list like a spec sheet. Three groups
    # named by where the work happens, a small count beside each, one plain sentence per product.
    prod = menu("m-prod", "Product", [
        ("Front desk", [("AI receptionist", "Answers calls and books visits.", "/platform/ai-receptionist", "phone"),
                        ("Patient CRM", "Texts, recalls and campaigns.", "/platform/crm", "sms")]),
        ("Clinical", [("AI EHR", "The note drafted in the room.", "/platform/ehr", "scribe"),
                      ("E-prescribing", "Sent to the patient's pharmacy.", "/platform/dispensing", "erx"),
                      ("Ask Anna", "Ask your practice anything.", "/platform/ai-assistant", "ask")]),
        ("Revenue", [("Revenue cycle", "Claims, denials and ERAs.", "/platform/rcm", "claims"),
                     ("Payments", "Copays and cards on file.", "/platform/payments", "pay"),
                     ("Finance", "Bills, spend and reports.", "/platform/finance", "bank")])],
        [(f"All {features.COUNT} features", "/features"), ("Book a demo", "/demo")], cls=" nv-list")
    # Dec 18, Yaniv: "turn this into simple 3x3 with search bar". Nine common practice types as tiles, and a search
    # box that filters every specialty (site.js, [data-nvs]). Typing hides the tiles and lists the matches instead.
    # Dec 20 (Yaniv: "this menu is no good"): each practice type gets an icon and one plain line, laid out like Product.
    # Dec 20 (Yaniv: "we should still organize these in 3 categories"): the same practice types in three titled
    # columns, grouped like the home page's practice list. The search still filters every specialty.
    # Dec 21 (Yaniv: "should be 3x3 and then the search bar (bottom left) and see all specialties (bottom right)";
    # "headers should be universal in formatting in the menu"): three practice types per column, column headers styled
    # like Product's and Resources' (nv-e), and the search box and the link to every specialty in the footer row.
    cats = [("Conventional care", [
                ("Primary care", "/specialties/primary-care", "vitals", "Chronic care, annual visits and recalls."),
                ("Pediatrics", "/specialties/pediatrics", "newpt", "Well-child visits and parent messages."),
                ("Dermatology", "/specialties/dermatology", "sun", "Body maps, photos and biopsies.")]),
            ("Integrative and cash-pay", [
                ("Functional medicine", "/specialties/functional-medicine", "leaf", "Labs, protocols and memberships."),
                ("Concierge and DPC", "/specialties/concierge-dpc", "member", "Memberships and direct messages."),
                ("Med spa", "/specialties/med-spa", "star", "Treatments and memberships.")]),
            ("Groups and surgery", [
                ("Ortho and dental groups", "/dental-groups", "team", "Several sites on one record."),
                ("Surgery centers", "/specialties/asc", "or", "Cases, the OR schedule and billing."),
                ("Urgent care", "/specialties/urgent-care", "caretime", "Walk-ins, wait times and visit notes.")])]
    tile = lambda n, u, ic, d: f'<a class="nv-t" href="{u}"><i class="nv-i">{features._svg(ic, 18)}</i><span class="nv-x"><b>{E(n)}</b><span>{E(d)}</span></span></a>'
    tiles = "".join(f'<div class="nv-cat"><p class="nv-e nv-ce">{E(h)}</p>{"".join(tile(*r) for r in rows)}</div>' for h, rows in cats)
    glass = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>'
    every = "".join(f'<a class="nv-t" href="/specialties/{x["slug"]}" data-q="{E((x["name"] + " " + x["slug"].replace("-", " ")).lower())}" hidden><i class="nv-i">{glass}</i><span class="nv-x"><b>{E(x["name"])}</b></span></a>'
                    for x in sorted(SPECIALTIES, key=lambda x: x["name"]))
    sol = (f'<div class="mega nv nv-sol" id="m-sol" role="region" aria-label="Solutions"><div class="nv-p" data-nvs>'
           f'<div class="nv-9">{tiles}</div><div class="nv-9 nv-r" hidden>{every}</div>'
           f'<p class="nv-0" hidden>No specialty matches that search.</p>'
           f'<div class="nv-f nv-sf"><label class="nv-s">{glass}<input type="search" placeholder="Search {len(SPECIALTIES)} specialties" aria-label="Search specialties" autocomplete="off" enterkeyhint="go"></label>'
           f'<a href="/specialties">All {len(SPECIALTIES)} specialties{arrow}</a></div></div></div>')
    # Dec 20 (Yaniv: "i like what you did with the menu, make same for resources"): Resources gets the same
    # icon tile, name and one plain line per item, in three groups.
    res = menu("m-res", "Resources", [
        ("Learn", [("Blog", "Guides for running a practice.", "/blog", "journal"),
                   ("Arrow vs others", "How Arrow compares to other EMRs.", "/versus", "split"),
                   ("Release notes", "What is new in Arrow.", "/releases", "spark")]),
        ("Trust", [("Security and HIPAA", "HIPAA compliant, with a BAA.", "/security", "lock"),
                   ("Integrations", "The tools Arrow connects to.", "/integrations", "sync"),
                   ("Documentation standards", "The rules the AI scribe follows.", "/documentation-standards", "template")]),
        ("Company", [("About Arrow", "Who we are and how to reach us.", "/company", "team"),
                     ("Contact sales", "Talk to us about your practice.", "/demo", "chat")])],
        [("Book a demo", "/demo")], cls=" nv-list")
    btn = lambda mid, t: f'<button type="button" data-mega="{mid}" aria-expanded="false" aria-controls="{mid}">{t}</button>'
    return f'''<header class="hdr"><div class="wrap">
<a class="logo" href="/" aria-label="{BRAND} home">{logo_html()}<span class="sr">{BRAND}</span></a>
<nav class="nav" aria-label="Main">
{btn("m-prod", "Product")}
{btn("m-sol", "Solutions")}
{btn("m-res", "Resources")}
</nav>
<div class="hdr-cta"><a class="signin" href="/trial">Log in</a><a class="btn btn-cta" href="/demo">Book a demo<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 3.8 12.7 8l-4.2 4.2"/></svg></a></div>
<button class="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button>
</div>{prod}{sol}{res}</header>'''

def footer():
    plat = "".join(f'<li><a href="/platform/{c["slug"]}">{E(c["name"])}</a></li>' for c in CATEGORIES)
    # Dec 8 design pass: about 20 links instead of 35; everything else stays one click away in the menus
    top = ["primary-care", "dental", "dermatology", "med-spa"]
    sp = "".join(f'<li><a href="/specialties/{s}">{E(next(x["name"] for x in SPECIALTIES if x["slug"] == s))}</a></li>' for s in top)
    return f'''<footer class="ftr"><div class="wrap">
<div class="stack"><a class="logo" href="/" aria-label="{BRAND} home">{logo_html()}<span class="sr">{BRAND}</span></a><p class="ftr-tag">{POSITIONING}. Charting, patient messages and billing all run in the same app.</p></div>
<div><h2 class="fh">Platform</h2><ul>{plat}<li><a href="/features">All features</a></li></ul></div>
<div><h2 class="fh">Solutions</h2><ul>{sp}<li><a href="/dental-groups">Ortho and dental groups</a></li><li><a href="/specialties">All {len(SPECIALTIES)} specialties</a></li></ul></div>
<div><h2 class="fh">Resources</h2><ul><li><a href="/blog">Blog</a></li><li><a href="/versus">Arrow vs others</a></li><li><a href="/releases">Release notes</a></li></ul></div>
<div><h2 class="fh">Contact</h2><ul><li><a href="/demo">Book a demo</a></li><li><a href="/company">About and contact</a></li><li><a href="/security">Security and HIPAA</a></li><li><a href="/documentation-standards">Documentation standards</a></li></ul></div>
<div class="legal"><span>© 2026 {BRAND}. Product screens show sample data. <a href="/privacy">Privacy</a>&ensp;<a href="/terms">Terms</a></span><span>HIPAA compliant, with a BAA for every practice</span></div>
</div><div class="ftr-word" aria-hidden="true">{logo_html()}</div></footer>'''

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

ORG_LD = {"@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#org", "name": BRAND, "alternateName": ["Arrow", "ARIYA"], "url": SITE + "/",
          "logo": SITE + "/assets/logo.png", "description": TAGLINE, "slogan": POSITIONING, "email": "team@runonarrow.com",
          "contactPoint": {"@type": "ContactPoint", "contactType": "sales", "email": "team@runonarrow.com", "url": SITE + "/demo", "availableLanguage": "English"},
          "knowsAbout": ["Electronic health records", "Ambient AI scribe", "AI receptionist", "Medical billing and revenue cycle management",
                         "Patient CRM and texting", "E-prescribing and supplements", "Medical practice management", "HIPAA compliance"]}
PAGE_META = {}  # path -> (title, description), for llms.txt

def app_ld(name, desc, path, features=None, sub="Medical practice management and EHR software"):
    """SoftwareApplication for a product page: what it is, who sells it, and the list price."""
    d = {"@context": "https://schema.org", "@type": "SoftwareApplication", "name": name, "applicationCategory": "BusinessApplication",
         "applicationSubCategory": sub, "operatingSystem": "Web, iOS, Android", "url": SITE + (path if path != "/" else "/"), "description": desc,
         "publisher": {"@id": SITE + "/#org"}, "provider": {"@id": SITE + "/#org"}, "audience": {"@type": "BusinessAudience", "audienceType": "Independent medical practices"}}
    if SHOW_PRICING:
        d["offers"] = {"@type": "Offer", "price": str(PRICE), "priceCurrency": "USD", "url": SITE + "/pricing",
                       "description": f"${PRICE} per clinician, per month. Free data migration and onboarding.",
                       "priceSpecification": {"@type": "UnitPriceSpecification", "price": str(PRICE), "priceCurrency": "USD", "unitText": "per clinician per month"}}
    if features: d["featureList"] = features
    return d

# Share cards show the Today screen; these pages show their own screen instead (file in /img/app, before -2400.webp).
OG_SHOT = {"/platform/ai-receptionist": "calls-web"}
# Home share card (Dec 9, Yaniv: "update this with latest design language from hero"): the hero's headline, the EMR + RCM + CRM
# chips and the patient chart the module tour opens on, on white. Title and description follow the hero too.
OG_HOME = {"headline": "One unified platform for your entire practice", "sub": POSITIONING, "trio": ["EMR", "RCM", "CRM"], "shot": "chart-web",
           "title": f"One unified platform for your entire practice | {BRAND}",
           "desc": f"{POSITIONING}. Charts, calls, claims and payments share one patient record, with EMR, RCM and CRM in one system."}

def og_home(fp, FH, FS, FM):
    """The home page's share card, set like the hero: big tight headline on white, the EMR + RCM + CRM chips, and the
    real app in a browser window running off the right and bottom edges. Everything that has to read sits inside
    x 64-1136, so X, Slack and iMessage, which show the full 1.91:1 card, never cut it."""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    S = 2; W, H = 1200 * S, 630 * S
    INK, MUTE, BLUE, CHIP = (26, 32, 53), (74, 80, 104), (62, 91, 216), (238, 242, 254)  # brand guide: Text, Secondary text, Action blue, Tint
    LOGO = (28, 35, 64)  # Ink #0E1A2F
    im = Image.new("RGB", (W, H), "white")
    # a faint blue wash behind the window, so the white card has depth without a gradient band
    glow = Image.new("L", (W, H), 0); ImageDraw.Draw(glow).ellipse((760 * S, 40 * S, 1500 * S, 820 * S), fill=255)
    im.paste(Image.new("RGB", (W, H), (236, 241, 255)), (0, 0), glow.filter(ImageFilter.GaussianBlur(120 * S)))
    shot = os.path.join(OUT, "img", "app", OG_HOME["shot"] + "-2400.webp")
    if os.path.exists(shot):
        app = Image.open(shot).convert("RGB"); k = app.width / 1200
        app = app.crop((0, 0, round(830 * k), round(600 * k)))
        ww = 700 * S; app = app.resize((ww, round(app.height * ww / app.width)), Image.LANCZOS)
        bar = 34 * S; wx, wy = 600 * S, 132 * S; wh = bar + app.height
        win = Image.new("RGB", (ww, wh), (246, 247, 250)); wd = ImageDraw.Draw(win)
        for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
            cx = 18 * S + i * 18 * S; wd.ellipse((cx - 5 * S, bar // 2 - 5 * S, cx + 5 * S, bar // 2 + 5 * S), fill=c)
        uf = ImageFont.truetype(FM, 12 * S); u = "app.runonarrow.com"; uw = wd.textlength(u, font=uf)
        ux = 260 * S; wd.rounded_rectangle((ux, 7 * S, ux + uw + 40 * S, bar - 7 * S), radius=7 * S, fill="white")
        wd.text((ux + 20 * S, bar // 2), u, font=uf, fill=MUTE, anchor="lm")
        wd.line((0, bar - 1, ww, bar - 1), fill=(226, 229, 236), width=S)
        win.paste(app, (0, bar))
        sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).rounded_rectangle((wx, wy + 18 * S, wx + ww, wy + wh), radius=16 * S, fill=70)
        im.paste(Image.new("RGB", (W, H), (20, 30, 70)), (0, 0), sh.filter(ImageFilter.GaussianBlur(28 * S)))
        mask = Image.new("L", win.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, ww - 1, wh - 1), radius=14 * S, fill=255)
        im.paste(win, (wx, wy), mask)
        ImageDraw.Draw(im).rounded_rectangle((wx, wy, wx + ww - 1, wy + wh - 1), radius=14 * S, outline=(214, 219, 232), width=S)
    d = ImageDraw.Draw(im)
    draw_word(d, 64 * S, 40 * S, 40 * S, LOGO)
    def tracked(x, y, text, font, fill, track):
        for i, ch in enumerate(text):
            d.text((x + d.textlength(text[:i], font=font) + i * track, y), ch, font=font, fill=fill)
        return d.textlength(text, font=font) + (len(text) - 1) * track
    # headline: SF Pro Display Semibold, tracked -0.038em and leaded 1.02 like .hq-h1, three lines
    size = 70
    while True:
        hf = ImageFont.truetype(FH, size * S); tr = -0.038 * size * S
        lines = ["One unified", "platform for your", "entire practice"]
        if max(d.textlength(l, font=hf) + len(l) * tr for l in lines) <= 500 * S or size <= 48: break
        size -= 2
    y = 138 * S
    for l in lines:
        tracked(64 * S, y, l, hf, INK, tr); y += round(size * 1.04 * S)
    # the subtext (Yaniv, Dec 9), then EMR + RCM + CRM, the hero's chips
    sf_ = ImageFont.truetype(FS, 22 * S); words, cur, sl = OG_HOME["sub"].split(), "", []
    for w in words:  # wrap inside the left column, clear of the app window
        if cur and d.textlength(cur + " " + w, font=sf_) > 520 * S: sl.append(cur); cur = w
        else: cur = (cur + " " + w).strip()
    y += 12 * S
    for l in sl + [cur]: d.text((66 * S, y), l, font=sf_, fill=MUTE); y += 32 * S
    cf = ImageFont.truetype(FH, 19 * S); x, y = 64 * S, y + 20 * S; h = 40 * S
    for i, c in enumerate(OG_HOME["trio"]):
        w = tracked(0, -999 * S, c, cf, CHIP, 0.06 * 19 * S) + 32 * S
        d.rounded_rectangle((x, y, x + w, y + h), radius=h // 2, fill=CHIP)
        tracked(x + 16 * S, y + 9 * S, c, cf, BLUE, 0.06 * 19 * S); x += w
        if i < 2: d.text((x + 13 * S, y + h // 2), "+", font=ImageFont.truetype(FM, 20 * S), fill=(154, 160, 178), anchor="mm"); x += 26 * S
    d.text((64 * S, 556 * S), SITE.split("//")[-1], font=ImageFont.truetype(FM, 21 * S), fill=MUTE)
    im.resize((W // S, H // S), Image.LANCZOS).save(fp, optimize=True)

def og_card(path, headline, kicker):
    """Branded 1200x630 share card per page, for iMessage, WhatsApp, Slack, LinkedIn and X previews:
    headline on the left, one iPhone 18 Pro screen on the right, big enough to read on a phone.
    Set in SF Pro when SF_FONTS points at its .otf files, Inter otherwise."""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    sf = os.environ.get("SF_FONTS", "/Library/Fonts").rstrip("/") + "/"
    inter = "/usr/share/fonts/opentype/inter/"
    if os.path.exists(sf + "SF-Pro-Display-Semibold.otf"):
        FH, FS, FM = sf + "SF-Pro-Display-Semibold.otf", sf + "SF-Pro-Text-Regular.otf", sf + "SF-Pro-Text-Medium.otf"
    elif os.path.exists(inter + "Inter-Bold.otf"):
        FH, FS, FM = inter + "InterDisplay-SemiBold.otf", inter + "Inter-Regular.otf", inter + "Inter-Medium.otf"
        if not os.path.exists(FH): FH = inter + "Inter-SemiBold.otf"
    else:
        return SITE + "/assets/og.png"
    name = "home" if path == "/" else path.strip("/").replace("/", "-")
    fp = os.path.join(OUT, "og", name + ".png")
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    if path == "/":  # cache-busted file name, so iMessage, Slack and X fetch the new card instead of a cached one
        og_home(fp, FH, FS, FM)
        import hashlib
        tag = hashlib.md5(open(fp, "rb").read()).hexdigest()[:8]
        for old in os.listdir(os.path.dirname(fp)):
            if re.fullmatch(r"home-[0-9a-f]{8}\.png", old): os.remove(os.path.join(os.path.dirname(fp), old))
        shutil.copy(fp, os.path.join(os.path.dirname(fp), f"home-{tag}.png"))
        return f"{SITE}/og/home-{tag}.png"
    home = False; sub, pills = "", []
    S = 2; W, H = 1200 * S, 630 * S  # drawn at 2x, then scaled down for crisp text
    INK, MUTE, LOGO = (26, 32, 53), (74, 80, 104), (28, 35, 64)  # brand guide: Text #0E1A2F, Secondary #4A5068, Ink #0E1A2F
    # white, with the home card's faint blue wash behind the app window (brand guide: mostly white and soft blue-grey)
    im = Image.new("RGB", (W, H), "white")
    glow = Image.new("L", (W, H), 0); ImageDraw.Draw(glow).ellipse((700 * S, 0, 1500 * S, 800 * S), fill=255)
    im.paste(Image.new("RGB", (W, H), (236, 241, 255)), (0, 0), glow.filter(ImageFilter.GaussianBlur(120 * S)))
    d = ImageDraw.Draw(im)
    # The Arrow app itself in a plain window, sidebar and all, running off the card's right and bottom edges.
    og_shot = OG_SHOT.get(path) or (POST_ART.get(path[6:], ("", "today"))[1] + "-web" if path.startswith("/blog/") else "today-web")  # a post's share card shows the same screen as its hero
    shot = os.path.join(OUT, "img", "app", og_shot + "-2400.webp")
    if os.path.exists(shot):
        app = Image.open(shot).convert("RGB"); k = app.width / 1600
        app = app.crop((0, 0, round(1010 * k), round(830 * k)))
        ww = 660 * S; app = app.resize((ww, round(app.height * ww / app.width)), Image.LANCZOS)
        wx, wy, wh = 588 * S, 96 * S, app.height
        sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).rounded_rectangle((wx + 8 * S, wy + 24 * S, wx + ww, wy + wh), radius=20 * S, fill=90)
        im.paste(Image.new("RGB", (W, H), (10, 16, 40)), (0, 0), sh.filter(ImageFilter.GaussianBlur(30 * S)))
        mask = Image.new("L", app.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, ww - 1, wh - 1), radius=18 * S, fill=255)
        im.paste(app, (wx, wy), mask)
        ImageDraw.Draw(im).rounded_rectangle((wx, wy, wx + ww - 1, wy + wh - 1), radius=18 * S, outline=(205, 213, 232), width=S)
    d = ImageDraw.Draw(im)
    draw_word(d, 72 * S, 50 * S, 46 * S, LOGO)
    def wrap(text, font, width):
        lines, cur = [], ""
        for w in text.split():
            t = (cur + " " + w).strip()
            if cur and d.textlength(t, font=font) > width: lines.append(cur); cur = w
            else: cur = t
        return lines + [cur]
    top = 168
    if kicker:
        # the site's eyebrow: sentence case, Action blue on Tint (brand guide), never uppercase or purple
        kf = ImageFont.truetype(FM, 19 * S); k = kicker[:1].upper() + kicker[1:]; kw = d.textlength(k, font=kf) + 32 * S
        d.rounded_rectangle((72 * S, 150 * S, 72 * S + kw, 186 * S), radius=18 * S, fill="#F5F4F2"); d.text((88 * S, 157 * S), k, font=kf, fill="#0E1A2F")
        top = 210
    room = (530 if not home else 330) - top
    size = 62
    while True:
        hf = ImageFont.truetype(FH, size * S); lines = wrap(headline, hf, 470 * S)
        if len(lines) * size * 1.15 <= room or size <= 34: break
        size -= 4
    y = top * S
    for l in lines[:5]:
        d.text((70 * S, y), l, font=hf, fill=INK); y += round(size * 1.15 * S)
    if sub:
        sf_ = ImageFont.truetype(FS, 26 * S); y += 16 * S
        for l in wrap(sub, sf_, 470 * S): d.text((72 * S, y), l, font=sf_, fill=MUTE); y += 36 * S
    if pills:  # the platform, as rows of pills: everything one vendor replaces
        cf = ImageFont.truetype(FM, 18 * S); x, y = 72 * S, y + 22 * S
        for c in pills:
            w = d.textlength(c, font=cf) + 26 * S
            if x + w > 572 * S: x, y = 72 * S, y + 44 * S
            d.rounded_rectangle((x, y, x + w, y + 34 * S), radius=17 * S, fill="white", outline=(214, 221, 238), width=S)
            d.text((x + 13 * S, y + 7 * S), c, font=cf, fill=INK); x += w + 8 * S
    d.text((72 * S, 560 * S), SITE.split("//")[-1], font=ImageFont.truetype(FM, 22 * S), fill=MUTE)
    im.resize((W // S, H // S), Image.LANCZOS).save(fp, optimize=True)
    import hashlib  # the version follows the card's pixels, so a changed card gets fetched again by iMessage, Slack and X
    return f"{SITE}/og/{name}.png?v={hashlib.md5(open(fp, 'rb').read()).hexdigest()[:8]}"

# Dec 18, Yaniv: "on all landing pages reduce to one CTA, book a demo". The ad landing pages keep every
# Book a demo button and lose the second choice next to it (free trial, try the demo, see pricing, ROI).
LANDING = {"/", "/replace-your-stack", "/platform/ehr", "/platform/rcm", "/platform/ai-receptionist", "/platform/crm", "/switch", "/versus"}
# Dec 18 (later), Yaniv: "dont need trial that won't be on our site for now". No free trial anywhere: every trial button
# next to Book a demo is dropped on every page, /trial redirects to /demo (website/vercel.json) and isn't built.
TRIAL_CTA = re.compile(r'\s*(?:or\s*)?<a class="(?:sx-ghost|hq-link hq-quiet|fb fb-white|btn btn-ghost)" href="/trial"[^>]*>.*?</a>', re.S)
SECOND_CTA = re.compile(r'\s*(?:or\s*)?<a class="(?:sx-ghost|hq-link hq-quiet|fb fb-white|btn btn-ghost)" href="(?:/trial|/try|/roi|/pricing|https://demo\.runonarrow\.com/)"[^>]*>.*?</a>', re.S)

def is_landing(path):
    return path in LANDING or path.startswith("/versus/")

FAQ_AT = re.compile(r'<h2 id="frequently-asked-questions"|class="faq[" ]')
def add_closer(path, body):
    """Dec 20 (Yaniv: "put this before every q&a on all pages"): the /platform integrations wheel and the big "Run your
    practice on Arrow" link go right above each page's questions. Blog posts get it as a full-width band above
    their FAQ heading; other pages above the section that holds the questions."""
    if path == "/platform" or "po-close" in body: return body
    m = FAQ_AT.search(body)
    if not m: return body
    bleed = m.group(0).startswith("<h2")
    if bleed:
        at = m.start()
    else:
        at = body.rfind("<section", 0, m.start())
        if at < 0 or m.start() - at > 700: return body
    css = (f'<link rel="stylesheet" href="/assets/platform.css?v={V("platform.css")}">'
           f'<link rel="stylesheet" href="/assets/askus.css?v={V("askus.css")}">')
    import platpage
    block = platpage.closer(dialog='id="ib-dlg"' not in body)
    if bleed:  # inside a blog post's column: stretch the band to the window's full width
        block = block.replace('class="po po-close"', 'class="po po-close po-bleed"', 1) + (
            '<script>(function(){var e=document.querySelector(".po-bleed");if(!e)return;function f(){e.style.marginLeft="0";'
            'var w=document.documentElement.clientWidth;e.style.width=w+"px";e.style.marginLeft=(-e.getBoundingClientRect().left)+"px"}'
            'f();addEventListener("resize",f)})();</script>')
    early = body.find('<div class="po">')  # the home page's security band needs platform.css before the wheel does
    if 0 <= early < at: return body[:early] + css + body[early:at] + block + body[at:]
    return body[:at] + css + block + body[at:]

def page(path, title, body, desc=SUBHEAD, ld=None, crumbs=None, image=None, og_type="website", noindex=False, priority=0.6, lastmod=TODAY, content=None):
    url = SITE + (path if path != "/" else "/")
    if len(title) > 65 and title.endswith(f" | {BRAND}"): title = title[:-len(f" | {BRAND}")]  # keep search titles from being cut off
    body = seo.add_page_faq(path, body, BRAND, PRICE, len(SPECIALTIES))
    body = add_closer(path, body)
    body = TRIAL_CTA.sub("", body)
    if is_landing(path): body = SECOND_CTA.sub("", body)
    full_desc, desc = " ".join(desc.split()), _clip(desc)
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S)
    if h1:  # keep heading levels in order for screen readers: no jump from h1 straight to h3
        nxt = re.compile(r"<h([2-6])\b").search(body, h1.end())
        if nxt and nxt.group(1) == "3":
            body = body[:nxt.start()] + '<h2 class="sr">Overview</h2>' + body[nxt.start():]
    headline = " ".join(html.unescape(re.sub(r"</span>|<br\s*/?>", " ", re.sub(r"<(?!/span|br)[^>]+>", "", h1.group(1)))).split()).replace(" .", ".").replace(" ,", ",") if h1 else title.split(" | ")[0]
    if len(headline) > 44: body = body.replace('<h1 class="sx-h1">', '<h1 class="sx-h1 long">', 1)  # smaller on phones, see mobile.css
    kicker = crumbs[0][0] if crumbs else ("" if path == "/" else "")
    image = og_card(path, headline, kicker) if not noindex else SITE + "/assets/og.png"
    og_t, og_d = (OG_HOME["title"], OG_HOME["desc"]) if path == "/" else (title, desc)  # share previews follow the hero
    if path == "/": headline = OG_HOME["headline"]  # alt text matches what the home card says
    blocks = list(ld or [])
    if crumbs: blocks.append(crumbs_ld([("Home", "/")] + crumbs))
    f = faq_ld(body)
    if f: blocks.append(f)
    mod = content_date(path, content or body, lastmod) if not noindex else None
    if not noindex:
        seo.record(path, title.rsplit(" | ", 1)[0], full_desc, f)
        if og_type != "article": blocks.append(seo.webpage_ld(SITE, path, title, full_desc, image, mod, bool(crumbs), BRAND, SITE_NAME))
        if path.startswith("/specialties/"):
            sp = next(x for x in SPECIALTIES if x["slug"] == path.rsplit("/", 1)[1])
            blocks.insert(0, seo.specialty_ld(app_ld, BRAND, dict(sp, desc=full_desc), SITE))
        if path == "/specialties": blocks.append(seo.itemlist_ld(SITE, f"Specialties {BRAND} supports", [(x["name"], f"/specialties/{x['slug']}") for x in SPECIALTIES]))
    blocks = [b for b in blocks if b]
    ldtags = "".join(f'<script type="application/ld+json">{json.dumps(b, ensure_ascii=False).replace("</", "<\\/")}</script>' for b in blocks)
    robots = '<meta name="robots" content="noindex,follow">' if noindex else '<meta name="robots" content="index,follow,max-image-preview:large">'
    doc = f'''<!DOCTYPE html><html lang="en"><head>{GTAG}<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><script>/Mac|iPhone|iPad|iPod/.test(navigator.platform)||(document.documentElement.classList.add('nf'),document.documentElement.style.setProperty('--apl','Inter'))</script>
<title>{E(title)}</title><meta name="description" content="{E(desc)}">{robots}<link rel="canonical" href="{url}">
<meta property="og:type" content="{og_type}"><meta property="og:site_name" content="{SITE_NAME}"><meta property="og:title" content="{E(og_t)}"><meta property="og:description" content="{E(og_d)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{E(image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/png"><meta property="og:image:alt" content="{E(headline)}"><meta name="twitter:image:alt" content="{E(headline)}"><meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{E(og_t)}"><meta name="twitter:description" content="{E(og_d)}"><meta name="twitter:image" content="{E(image)}">
<meta name="theme-color" content="#FFFFFF"><link rel="alternate" type="application/rss+xml" title="{BRAND} blog" href="/blog/rss.xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="/assets/tokens.css?v={V('tokens.css')}"><link rel="stylesheet" href="/assets/site.css?v={V('site.css')}"><link rel="stylesheet" href="/assets/system.css?v={V('system.css')}"><link rel="stylesheet" href="/assets/book.css?v={V('book.css')}"><link rel="stylesheet" href="/assets/mobile.css?v={V('mobile.css')}"><link rel="stylesheet" href="/assets/cta.css?v={V('cta.css')}"><meta name="color-scheme" content="light only"><link rel="icon" href="/assets/arrow-icon.ico?v=a2" sizes="48x48"><link rel="icon" href="/assets/arrow-icon.svg?v=a2" type="image/svg+xml"><link rel="icon" href="/assets/arrow-icon-32.png?v=a2" type="image/png" sizes="32x32"><link rel="icon" href="/assets/arrow-icon-16.png?v=a2" type="image/png" sizes="16x16"><link rel="apple-touch-icon" href="/assets/arrow-touch-icon.png?v=a4" sizes="180x180"><link rel="manifest" href="/site.webmanifest?v=a4"><meta name="apple-mobile-web-app-title" content="{SITE_NAME}"><meta name="application-name" content="{SITE_NAME}"><meta name="format-detection" content="telephone=no">{ldtags}</head><body{' class="home v3"' if path == "/" else ""}>
<a class="skip" href="#content">Skip to content</a>{abar()}{header()}<main id="content">{body}</main>{footer()}<div class="mcta"><a class="btn btn-cta" href="/demo">Book a demo<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 3.8 12.7 8l-4.2 4.2"/></svg></a></div><script src="/api/ph" async></script><script src="/assets/site.js?v={V('site.js')}" defer></script><script src="/assets/mobile.js?v={V('mobile.js')}" defer></script><script src="/assets/chat.js?v={V('chat.js')}" defer></script>{book_modal()}<script src="/assets/book.js?v={V('book.js')}" defer></script></body></html>'''
    fp = os.path.join(OUT, path.strip("/"), "index.html") if path != "/" else os.path.join(OUT, "index.html")
    if path == "/404": fp = os.path.join(OUT, "404.html")
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    if APP_DEMO_URL:  # demo CTAs link straight into the real app
        doc = doc.replace('href="/try"', f'href="{E(APP_DEMO_URL)}"')
        # "Log in" opens the app's sign-in screen, never the app itself: the demo CTAs are the way in without signing in.
        doc = doc.replace('<a class="signin" href="/trial">', f'<a class="signin" href="{E(APP_SIGNIN_URL)}">')
    open(fp, "w").write(cta.apply(doc))
    if not noindex:
        PAGES.append((path, mod, priority))
        PAGE_META[path] = (title.rsplit(" | ", 1)[0] if path != "/" else BRAND, full_desc)

# ------------------------------------------------------------------ blocks
def offers():
    o = "".join(f'<div class="offer"><span class="check"></span><div><b>{E(a)}</b><span>{E(b)}</span></div></div>' for a, b in OFFERS)
    return f'<section class="offers" aria-label="What you get"><div class="wrap">{o}</div></section>'

# real app screen for each walkthrough scene
PLAYER_SHOT = {"schedule": "schedule", "scribe": "visit", "claims": "rcm", "inbox": "inbox", "dispense": "pharmacy", "spend": "finance",
               "assistant": "ask", "timeline": "chart", "payment": "owner"}

def player(scenes, label="Product walkthrough", real=False, device=False, slug=None):
    if real:
        kind = "d" if device else "web"
        sc = "".join(f'<div class="scene" data-cap="{E(cap)}">{screen_img(PLAYER_SHOT[k], kind, "(max-width: 900px) 90vw, 900px")}</div>' for k, cap in scenes)
        return f'''<div class="player real{" dev" if device else ""}" aria-label="{E(label)}"><div class="screen">{sc}</div><div class="pbar"><button type="button" aria-label="Play walkthrough"></button><span class="pcap"></span><span class="ptrack"><i></i></span></div></div>'''
    def scr(k):
        if slug == "dental" and k == "timeline":
            return ui.timeline(name="Priya Mehta", meta="34 · Harbor Dental · Anya, hygienist", visit="Cleaning and exam", codes="D0120, D1110, D0274", dental=True)
        if slug == "dental" and k == "claims":
            return ui.claims(dental=True)
        if k == "scribe" and slug in SCRIBES:
            ln, nt, pl = SCRIBES[slug]
            return ui.scribe([f'"{E(x)}"' for x in ln], [(E(a), E(b)) for a, b in nt], [E(x) for x in pl])
        return ui.SCREENS[k]()
    sc = "".join(f'<div class="scene" data-cap="{E(cap)}">{scr(k)}</div>' for k, cap in scenes)
    return f'''<div class="player" aria-label="{E(label)}"><div class="screen">{sc}</div><div class="pbar"><button type="button" aria-label="Play walkthrough"></button><span class="pcap"></span><span class="ptrack"><i></i></span></div></div>'''

# Closing-band paintings by section (Dec 8, Yaniv: "use them all in different places").
# Home: Big Sur. Platform: Yosemite. Specialties: wine country. Blog: Judean Hills. Compare: Carmel coast. Everything else: Sea of Galilee.
# Dec 9, Yaniv: Company: the Tel Aviv seafront.
# Dec 10, Yaniv liked three of the FLORA Tel Aviv coast paintings: the promenade from above closes the home page (lp.py),
# the breakwaters and sailboats close the platform pages, and the beach promenade closes the Company page.
CLOSE_ART = {"platform": "tlvbay", "specialties": "wine", "blog": "tlvcoast", "compare": "carmel", "page": "galilee", "company": "tlvprom"}

def ctaband(h="Run tomorrow's clinic day on Arrow.", p=None, art="page"):
    return lp.close(h, CLOSE_ART.get(art, art))

def spec_screen(s):
    if s["slug"] == "asc": return "surgery"
    if s["cash"]: return "pharmacy"
    if s["slug"] in ("behavioral-health", "speech-therapy"): return "inbox"
    return {"Primary care": "today", "Specialty medicine": "chart", "Surgical and procedural": "schedule"}.get(s["group"], "visit")

def spec_timeline(s):
    if s["slug"] == "dental":
        return ui.timeline(name="Priya Mehta", meta="34 · Harbor Dental · Anya, hygienist", visit="Cleaning and exam", codes="D0120, D1110, D0274", dental=True)
    pl = SCRIBES.get(s["slug"], (None, None, ["99214", "R53.83"]))[2]
    codes = ", ".join(x for x in pl if any(ch.isdigit() for ch in x) and " " not in x)
    name = "Bella (Labrador)" if s["slug"] == "veterinary" else "Maya Patel"
    return ui.timeline(name=name, meta=s["name"] + " · sample patient", visit=s["workflows"][0], codes=codes or "99213", cash=s["cash"], vet=s["slug"] == "veterinary")

def spec_photo(slug, sizes="(max-width: 900px) 92vw, 1152px", cls="sx-cph", w=1800):
    """FLORA clinic photo for a specialty (img/spec/<slug>-<w>.webp), or '' when there is none yet."""
    if not os.path.exists(os.path.join(OUT, "img", "spec", f"{slug}-960.webp")): return ""
    alt = SPEC_ALT.get(slug, "")
    return (f'<img class="{cls}" src="/img/spec/{slug}-960.webp" srcset="/img/spec/{slug}-640.webp 640w, /img/spec/{slug}-960.webp 960w, /img/spec/{slug}-1800.webp 1800w" '
            f'sizes="{sizes}" width="{w}" height="{w*2//3}" alt="{E(alt)}" loading="lazy" decoding="async">')

def spec_tiles(items):
    """Compact specialty list: name and one line each. Dec 8 design pass: watercolors replace the staged clinic photos."""
    return '<div class="sx-sl">' + "".join(f'<a class="sx-si" href="/specialties/{s["slug"]}"><b>{E(s["name"])}</b><span>{E(s["workflows"][0])}.</span></a>' for s in items) + "</div>"

GROUP_ART = {"Primary care": "meadow", "Specialty medicine": "bluff", "Surgical and procedural": "ridge", "Cash-pay and wellness": "bloom", "Allied and other": "clouds"}

TOOLS = ["EHR", "AI scribe", "Billing", "Clearinghouse", "Patient CRM", "Texting", "Phones and voicemail", "Fax", "Patient portal", "Online booking", "E-prescribing", "Supplement store", "Bill pay", "Procurement", "Business banking", "Reporting"]

HOME_FAQ = [
    (f"What is {BRAND}?", f"{BRAND} is the AI operating system for medical practices. It runs the whole practice on one patient record: the EHR with an ambient AI scribe, billing and claims, a patient CRM with a unified inbox, e-prescribing and supplements, practice finances, and AI agents that answer and book. It replaces the outdated EHR and the billing, phone, scheduling and messaging tools bolted onto it with one platform."),
    (f"Who is {BRAND} for?", f"Independent practices, from a solo clinician to multi-location groups such as orthodontic and dental groups, across {len(SPECIALTIES)} specialties. It works for insurance-based practices, cash-pay clinics and hybrids, with memberships, packages and retail alongside claims."),
    (f"How much does {BRAND} cost?", "We share pricing on a short demo, based on your practice. Data migration and onboarding are free, billing and revenue cycle management is an optional add-on, and voice AI is billed by usage."),
    (f"Do I pay extra for the AI?", "Only for voice AI, which is billed by usage in credits. The ambient scribe, AI coding suggestions, the assistant and the text and chat agents are part of the plan."),
    (f"How hard is it to switch?", "We do the work. Our team exports your patients, charts, documents, balances and appointments from your current systems, imports them, and trains each role before go-live. We agree a go-live date with you on your walkthrough, based on how much data you have and how many tools you're replacing."),
    (f"Is {BRAND} HIPAA compliant?", "Yes. Arrow is live and HIPAA compliant. We sign a Business Associate Agreement with every practice, and every workspace gets encrypted HIPAA-eligible hosting, role-based access with audit logs, and two-step sign-in."),
    (f"Does the AI make clinical decisions?", "No. The scribe drafts notes, suggests codes and queues orders, and a clinician reviews and signs everything. AI drafts are never sent or filed without a person's approval."),
    (f"Do {BRAND}'s notes follow documentation guidelines?", f"{BRAND}'s chart is built to follow the Guidelines for Effective Use of the EMR hosted by the AAMC and the CMS guide to medical record documentation: AI drafts are reviewed and attested before signing, there's no stale copy-forward, signed notes lock with corrections as addenda, and every note carries an electronic signature with your credential and a timestamp. Resident and student notes wait for the attending's attestation and cosign. The documentation standards page maps each guideline, and none of these organizations has endorsed {BRAND}."),
    (f"What doesn't {BRAND} do yet?", f"Calls, texts and the voice agent run on real phone lines. Claims and eligibility go through Stedi's clearinghouse, and prescriptions, including controlled substances, go out through DoseSpot. Lab orders go to Quest and Labcorp, bank accounts connect through Plaid, payroll comes in from Gusto, ADP, Rippling and Paychex, and entries sync to QuickBooks and Xero. Those integrations are all live. What Arrow doesn't have yet is a third-party audit such as SOC 2, and payment plans for patients are coming soon. It also doesn't make clinical decisions: a clinician reviews and signs every note, code and order."),
]

def home_faq():
    return "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in HOME_FAQ)

# ------------------------------------------------------------------ pages
def home():
    plat_steps = "".join(f'<div class="st{" on" if i==0 else ""}"><h3>{E(t)}</h3><p>{E(d)}</p></div>' for i,(t,d) in enumerate([
        ("Your AI agents fill the schedule", "Voice and chat agents answer every call and text, and patients' own AI assistants can book through a secure API."),
        ("You review and sign the note", "The ambient scribe drafts it, suggests codes and queues orders while you talk. Nothing is filed until you sign."),
        ("Claims built from the note", "Codes flow from the note into a scrubbed claim. Patients pay their balance online."),
        ("The business runs in the same place", "Vendor bills, cards, budgets and supplies sit next to every visit and payment.")]))
    bento = ""
    for i, c in enumerate(CATEGORIES):
        wide = " wide" if i == 0 else (" full" if i == 5 else "")
        mini = f'<div class="mini">{ui.SCREENS[c["screen"]]()}</div>' if wide else ""
        bento += f'<a class="bx{wide} t-{c["slug"]}" href="/platform/{c["slug"]}"><img class="art" src="{img("clay-" + c["slug"], 640)}" alt="" loading="lazy" decoding="async" width="640" height="480"><h3>{E(c["name"])}</h3><p>{E(c["lead"].split(". ")[0])}.</p><span class="arrow">See features</span>{mini}</a>'
    sizes = [("SO","Solo practices","One login for everything, from the first call to the bank deposit."),("GR","Group practices","Shared schedules, templates and a single inbox across providers."),("ML","Multi-site groups","Every location in one suite, with schedules and revenue side by side."),("CP","Cash-pay clinics","Memberships, packages, retail and deposits in one checkout.")]
    rows = [("One login for the EHR, billing, CRM, eRx, payments and finance.","15+ logins that don't talk to each other."),("Notes drafted by the AI scribe in the room.","Charting after hours."),("Claims built straight from the note.","Codes re-keyed into a separate billing system."),("Every text, call and message on one patient timeline.","Five inboxes and sticky notes."),("Supplements and products dispensed from the chart.","A separate store with its own login."),("Vendor bills, cards and budgets next to revenue.","Spreadsheets and three bank portals."),("Ask any question across the chart and the money.","Export, merge and guess.")]
    ct = "".join(f'<div class="rw"><div><span class="ok"></span>{E(a)}</div><div><span class="no"></span>{E(b)}</div></div>' for a,b in rows)
    rp = "".join('<div class="rp-col">' + "".join(f"<span>{t}</span>" for t in TOOLS[i:i+4]) + "</div>" for i in range(0, 16, 4))
    steps = "".join(f'<div class="fcard"><span class="fnum">{n}</span><h3>{t}</h3><p>{d}</p></div>' for n, t, d in [("1", "Live walkthrough", "See Arrow on your own workflows with a product expert."), ("2", "We migrate your data", "Our team exports, maps and imports everything. Free."), ("3", "Go live on your date", "Training for every role, then one login for the whole practice.")])
    chips = "".join(f'<a class="chip" href="/specialties/{s["slug"]}">{E(s["name"])}</a>' for s in SPECIALTIES) + f'<a class="chip more" href="/specialties">All {len(SPECIALTIES)} specialties</a>'
    sizecards = "".join(f'<div class="fcard"><h3>{E(t)}</h3><p>{E(d)}</p></div>' for i, t, d in sizes)
    # Dec 9, Yaniv: "bring back" the chart, the claim and the conversation, straight after the hero. Mac and iPad landscape keep
    # the sticky scroll (list left, screen right); iPhone and iPad portrait get each layer as its own block, headline,
    # short line and its own screen, one after another.
    h2, lead = "Charting, billing and patient messages in the same system", "Most practices use a separate product for each of these. In Arrow they share one patient record, so nobody types a visit, its claim or the follow-up text in twice."
    # Dec 10, Yaniv: the full screens here were "a bit too busy". Each layer now shows one real panel, large:
    # what the scribe drafted to confirm, one denied claim with its fix, one lead answered and booked.
    # Dec 14, Yaniv: "I wanted a second section on home page that's EMR, CRM, RCM like we had before", with "proper window
    # view of our technology": the full app screen for each layer in a plain window, no landscape photo, on every width.
    layers_html = stack(h2, lead, ["ehr", "rcm", "crm"], "stk-home stk-scroll", clean=True)
    # Dec 17: the hero panel and the pricing calculator have their own small stylesheet and script (home.css, home.js)
    body = (f'<link rel="stylesheet" href="/assets/home.css?v={V("home.css")}">'
            + lp.home(pgrid, mess(screen), len(SPECIALTIES), home_faq(), layers_html, home_calc() if SHOW_PRICING else "")
            + f'<script src="/assets/home.js?v={V("home.js")}" defer></script>')
    soft = app_ld(BRAND, TAGLINE, "/", [c["name"] for c in CATEGORIES] + ["Ambient AI scribe", "AI receptionist", "Agentic scheduling", "Patient payments", "Free data migration"])
    site_ld = {"@context": "https://schema.org", "@type": "WebSite", "@id": SITE + "/#website", "name": SITE_NAME, "alternateName": [BRAND, "runonarrow.com"], "url": SITE + "/", "inLanguage": "en-US", "description": POSITIONING, "publisher": {"@id": SITE + "/#org"}}
    page("/", f"{BRAND} | {POSITIONING}", body, "Replace your outdated EHR and the billing, phone and texting tools bolted onto it with one platform. AI agents code visits and scrub claims.", ld=[ORG_LD, site_ld, soft], priority=1.0)

CAT_FAQ = {
    "ehr": [("What is an ambient AI scribe?", "An ambient scribe listens to the visit, with the patient's consent, and drafts a structured note in your template. In Arrow it also suggests codes and queues orders, and the clinician reviews and signs everything."),
            ("Can I use my own note templates?", "Yes. The template library includes SOAP and APSO visit notes, DAP and BIRP therapy notes, SBAR handoffs, annual physicals, procedure notes, telehealth visits and phone calls, plus templates for each specialty. Pick one, change it to match how your practice writes, and the AI scribe drafts every note in your version."),
            ("Can I correct a note after I sign it?", "Yes, with an addendum. Signed notes are locked, so the original stays exactly as signed. The addendum is dated, carries your name, and reaches the patient with the note, through the same secure link."),
            ("Can patients read their notes?", "Yes. As soon as you sign a note, the patient gets a secure link to read it on their phone, with nothing to download or log in to. Notes you mark as psychotherapy notes are never shared and stay out of record releases."),
            ("Which note formats does Arrow support?", "SOAP, APSO, annual physical, procedure, phone, telehealth, BIRP and DAP for therapy, and SBAR for handoffs. Switch formats on the draft and the scribe's content moves into the new sections."),
            ("Does Arrow use standard codes and FHIR?", "Diagnoses carry ICD-10 codes and services carry CPT codes on every note and claim. A FHIR API shares records with other systems."),
            ("Does the EHR include scheduling and patient self-service?", "Yes. Multi-provider scheduling, online booking and reminders are part of the EHR. Patients book, fill in intake, pay and read their notes from secure links sent by text or email, with no app to download, all on the same record as billing and messages.")],
    "rcm": [("Can Arrow help with IDR on out-of-network claims?", "Yes. For each underpaid out-of-network CPT line, Arrow keeps the No Surprises Act dates from the EOB to the award, batches lines that can go together and builds the evidence package from the chart. Disputes are filed in the federal IDR portal."),
            ("Do I need separate billing software?", "No. Arrow builds the claim from the signed note, checks eligibility, scrubs the claim and tracks it to payment, so codes are never re-keyed into a second system."),
            ("How does Arrow handle denials?", "Each denial is sorted by reason with the note and claim side by side, and Arrow drafts the correction or appeal for your biller to review and send."),
            ("Can patients pay online?", "Yes. Balances go out by text or email as a secure checkout link that opens in one tap and takes Apple Pay, Google Pay or a card. You can also keep cards on file. Payment plans are coming soon."),
            ("Can we keep billing in-house?", "Yes. Arrow is built for practices that run their own billing team. The checks, queues and drafted fixes do the repetitive work, and your billers make the calls. If you'd rather hand claims off, our billing team can work them for you."),
            ("Who answers patients' questions about a bill?", "Anna, the AI receptionist, can. She reads the payer's ERA on the visit and explains what was billed, what the plan allowed and paid, and what the patient owes, then texts a link to pay. Anything she can't answer goes to your billing team in the inbox."),
            ("Can we move one location at a time?", "Yes. Multi-site groups usually start with one clinic and check its numbers, then move the next, while the other locations keep their current system until it's their turn.")],
    "crm": [("What is a patient CRM?", "A patient CRM keeps every conversation and relationship detail on one timeline per patient, and helps you bring patients back with recalls and campaigns. In Arrow it shares the record with the chart and billing."),
            ("Which channels land in the unified inbox?", "Texts, calls, voicemail, email, secure messages and internal notes, threaded under each patient."),
            ("Are calls and texts live today?", "Yes. Calls, texts and voicemails run on real phone numbers, with two-way SMS, all threaded per patient in one inbox. The public demo still uses sample patients."),
            ("What kinds of campaigns can I run?", "Win-backs for lapsed patients, recalls for people due for a routine visit, new-service launches, review requests and seasonal reminders, by text, email or both. Audiences come from the chart, schedule and payments, so they stay current. You can send now, schedule a time, or keep a recall or review request always on."),
            ("How do I know a campaign worked?", "Each campaign shows delivered, opened, link taps, opt-outs, and the visits booked within 30 days of the message with the revenue they're worth, down to each patient."),
            ("Are patient texts and campaigns HIPAA-aware?", "Only patients with marketing consent are included. Every text ends with Reply STOP and every email has an unsubscribe link, and opt-outs apply right away. Texts go out between 8 AM and 9 PM, nobody gets more than one campaign every 14 days, and messages are checked for diagnoses and health details before sending. A BAA is signed with every workspace.")],
    "dispensing": [("Can I sell supplements from the chart?", "Yes. Recommend products or saved protocols from the visit, and the patient checks out from a secure link with auto-ship for refills."),
            ("Does Arrow support e-prescribing?", "Yes. You prescribe from the chart with allergy and interaction checks, and prescriptions reach pharmacies on the Surescripts network through DoseSpot, including controlled substances."),
            ("Does Arrow sell or dispense prescription drugs?", "No. Arrow is software for medical practices. The doctor writes the prescription, Arrow sends it through DoseSpot, and the patient's pharmacy fills it."),
            ("Are prescriptions checked before they are sent?", "Yes. Allergy and interaction checks run on every prescription before it leaves the practice, and an allergy conflict stops it from being sent.")],
    "finance": [("Does Arrow replace my accounting software?", "No. Arrow handles bills, approvals, card spend and reporting next to your clinical and revenue data. Journal entries sync to QuickBooks or Xero, so your accountant keeps working where they do now."),
            ("Does Arrow run payroll?", "No. Keep running payroll in your provider. Arrow reads each payroll run, with wages, employer taxes and benefits, into your P&L and cash forecast. It connects to Gusto, ADP, Rippling and Paychex."),
            ("Which cards can I connect?", "Ramp and Brex connect through their APIs, and American Express and bank-issued business cards connect through Plaid with your bank accounts. Each charge comes in with merchant, category and cardholder."),
            ("Can I see profit by provider or location?", "Yes. The owner view shows revenue and visits by provider and by location side by side, next to the practice's costs and cash."),
            ("How does bill pay work?", "Forward a vendor bill and Arrow reads it, codes it, matches it to a purchase order and queues it for your approval.")],
    "ai-assistant": [("What can I ask Anna?", "Plain-language questions across patients, the schedule, claims, payments and spend, such as who owes a balance and is booked next week. Anna answers and offers to take the next step."),
            ("What is agentic scheduling?", "Arrow's voice and chat agents answer calls and texts, and book, move and confirm visits around the clock. Bookings from Zocdoc and similar marketplaces land on the same calendar, and patients' own AI assistants can book through a secure booking API."),
            ("Does the assistant respect permissions?", "Yes. It only sees what each team member is allowed to see, and every question and action is logged in the audit log.")],
}
CAT_SPECS = {"ehr": ["primary-care", "internal-medicine", "pediatrics", "behavioral-health", "dermatology", "dental"],
             "rcm": ["primary-care", "asc", "dental", "urgent-care", "physical-therapy", "orthopedics"],
             "crm": ["med-spa", "dental", "chiropractic", "weight-loss", "primary-care", "womens-health"],
             "dispensing": ["functional-medicine", "naturopathy", "concierge-dpc", "med-spa", "hormone-longevity", "weight-loss"],
             "finance": ["med-spa", "dental", "urgent-care", "veterinary", "orthopedics", "plastic-surgery"],
             "ai-assistant": ["primary-care", "urgent-care", "med-spa", "pediatrics", "dental", "behavioral-health"]}

CAT_PAINT = {'ehr': 'feat-sky', 'rcm': 'feat-sunset', 'crm': 'feat-valley', 'dispensing': 'card-olive', 'finance': 'feat-valley', 'ai-assistant': 'feat-sky'}

# product screen for each feature in the explorer, in the order of CATEGORIES[...]["features"]
# Dec 24 (Yaniv: "each of the graphics should be related to the feature"): every feature has its own close-up of the app,
# taken by capture_feat.cjs. A feature with no screen in the app yet is None and is listed under the explorer instead.
FEAT_SHOT = {"ehr": ["scribe", "noteform", "labs", "sched", "links", "intake"],
             "rcm": ["elig", "eligplan", "estimate", "coding", "dxcheck", "opcase", "claims", "clean", "denial", "underpaid", "idrcase", "oon", "pay", "billcall", "balances", "payout"],
             "crm": ["leadlist", "leadone", "leadcamp", "newcamp", "camp", "inbox"],
             "dispensing": ["rx", "recommend", "store", "protocol", "refill", "rxsafe"],
             "finance": [None, "purchasing", "bills", "bank", "payroll", "spend", "pnl"],
             "ai-assistant": ["askq", "agents", "askact", "briefing", "autom", "roles", "log"]}

def feature_explorer(slug, name, feats):
    rows = list(zip(feats, FEAT_SHOT[slug], strict=True))
    more = "".join(f'<p class="ex-more"><b>{E(n)}.</b> {E(d)}</p>' for (n, d), s in rows if not s)
    return fs.explorer([(E(n), E(d), "ft-" + s) for (n, d), s in rows if s], screen, name + " features") + more

# app screens per platform page: (laptop, phone)
CAT_SHOT = {"ehr": ("visit", "chart"), "rcm": ("rcm", "rcm"), "crm": ("leads", "crm"), "dispensing": ("pharmacy", "pharmacy"),
            "finance": ("finance", "owner"), "ai-assistant": ("ask", "ask")}

CAT_ICON = {"ehr": ("pen", "note"), "rcm": ("dollar", "bill"), "crm": ("msg", "info"), "dispensing": ("pill", "med"),
            "finance": ("bank", "ok"), "ai-assistant": ("spark", "blue")}
CAT_CLOSE = {"ehr": "See the scribe draft a note in your own template.", "rcm": "See a claim go out from a signed note.",
             "crm": "See a lead become a patient in one click.", "dispensing": "See a prescription sent from the note.",
             "finance": "See your margins next to your visits.", "ai-assistant": "Ask Anna about your own practice."}

# Dec 17 (ad landing pages): a booking row after the page's first big section and after the feature list, each saying
# what the walkthrough shows for this product.
CAT_ROWS = {
    "ehr": [("See the scribe draft a note from your specialty", "In a 30-minute walkthrough we run a sample visit in your template and show the note, the codes and the claim it builds."),
            ("Moving from another EHR?", "Our team moves your patients, charts and schedules for free. We'll plan your go-live date on the call.")],
    "rcm": [("See where your claims stand on one board", "In a 30-minute walkthrough we follow a claim from the signed note to the payment, including a denial and its appeal."),
            ("Bring your denial list", "Tell us your top denial reasons and payers, and we'll show how Arrow catches each one before the claim goes out.")],
    "crm": [("See a lead become a booked visit", "In a 30-minute walkthrough we send a test inquiry, watch Arrow answer it and book the visit, then show what the campaign earned."),
            ("Bring your recall list", "We'll show how Arrow texts the patients who are due, books them and stops when they reply STOP.")],
}

CAT_PHOTO = {"ehr": "ridge", "rcm": "meadow", "crm": "bloom", "dispensing": "bluff", "finance": "clouds", "ai-assistant": "ridge"}

def scribe_demo():
    import dictate
    return dictate.section()

def category(c):
    # The study's light "Sections" template: centred hero and stage, then head + UI, a label/UI row, an icon grid, FAQ, shared close.
    slug, name = c["slug"], c["name"]
    lead = c["lead"].split(". ")[0].rstrip(".") + "."
    rest = c["lead"][len(lead):].strip()
    ic, tn = CAT_ICON[slug]
    others = "".join(
        f'<a class="sx-g" href="/platform/{o["slug"]}">{lp.si(CAT_ICON[o["slug"]][0], CAT_ICON[o["slug"]][1] + " tile")}'
        f'<b>{E(o["name"])}</b><span>{E(o["short"])}</span><em>Learn more{lp.ARROW}</em></a>'
        for o in CATEGORIES if o is not c)
    specs = "".join(f'<a class="chip" href="/specialties/{k}">{E(next(x["name"] for x in SPECIALTIES if x["slug"] == k))}</a>' for k in CAT_SPECS[slug])
    faq = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in CAT_FAQ[slug])
    body = f'''
<section class="sx-hero"><div class="sx-hc">
<p class="sx-eye"><a href="/platform">Platform</a><span>/</span>{lp.si(ic, tn)}{E(name)}</p>
<h1 class="sx-h1">{E(c.get("h1") or c["short"])}</h1>
<p class="sx-sub">{E(c.get("intro") or lead)}</p>
<p class="sx-btns"><a class="lbtn" href="/demo">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="/trial">Start 14-day free trial</a></p>{adlp.proof()}</div>
<div class="sx-stage sx-photo">{land(CAT_PHOTO[slug], eager=True)}{screen(CAT_SHOT[slug][0], "(max-width: 900px) 94vw, 1100px", "win")}</div></section>
{scribe_demo() if slug == "ehr" else ""}{__import__("charting").section() if slug == "ehr" else ""}{cat_story(c)}{adlp.cta_row(*CAT_ROWS[slug][0], where=slug + "_after_story") if slug in CAT_ROWS else ""}<section class="sx-sec"><div class="sx-head"><h2>{E(name)}, feature by feature</h2><p>{E(rest) if rest else "Pick a feature to see it in the app."}</p></div>
<div class="sx-tint">{feature_explorer(slug, name, c["features"])}</div></section>
{adlp.cta_row(*CAT_ROWS[slug][1], where=slug + "_after_features") if slug in CAT_ROWS else ""}<section class="sx-sec"><div class="sx-head"><h2>On the same patient record</h2><p>{E(name)} shares one chart with the rest of Arrow, so nothing is typed twice.</p></div>
<div class="sx-grid">{others}</div></section>
{cat_guides(slug)}<section class="sx-sec sx-faq"><h2>{E(name)} questions</h2><div class="faq">{faq}</div></section>
{ctaband(CAT_CLOSE[slug], art="platform")}'''
    t, d = CAT_SEO[slug]
    page(f"/platform/{slug}", f"{t} | {BRAND}", body, d, ld=[app_ld(f"{BRAND} {name.removeprefix('AI ') if BRAND.endswith(' AI') else name}", d, f"/platform/{slug}", [f[0] for f in c["features"]], t)],
         crumbs=[("Platform", "/platform"), (name, f"/platform/{slug}")], priority=0.9)

def cat_story(c):
    """Optional pain-first cards and end-to-end stages for a product page (used on /platform/rcm)."""
    out = ""
    if c.get("pains"):
        cards = "".join(f'<div class="sx-g sx-pn">{lp.si(i, "bill tile")}<small>{E(k)}</small><b>{E(h)}</b><span>{E(t)}</span></div>' for i, k, h, t in c["pains"])
        out += f'<section class="sx-sec"><div class="sx-head"><h2>Where billing breaks, and how Arrow fixes it</h2><p>The problems practices bring us most, and what changes on day one.</p></div><div class="sx-grid sx-grid4">{cards}</div></section>'
    if c.get("scale"):
        cards = "".join(f'<div class="sx-g sx-pn">{lp.si(i, "bill tile")}<b>{E(h)}</b><span>{E(t)}</span></div>' for i, h, t in c["scale"])
        out += f'<section class="sx-sec"><div class="sx-head"><h2>{E(c["scale_h"])}</h2><p>{E(c["scale_p"])}</p></div><div class="sx-grid sx-grid4">{cards}</div></section>'
    if c.get("stages"):
        cards = "".join(f'<li class="sx-g sx-st">{lp.si(i, "bill tile")}<small>Step {n}</small><b>{E(h)}</b><span>{E(t)}</span></li>' for n, (i, h, t) in enumerate(c["stages"], 1))
        out += f'<section class="sx-sec"><div class="sx-head"><h2>{E(c["stages_h"])}</h2><p>{E(c["stages_p"])}</p></div><ol class="sx-grid sx-stages">{cards}</ol></section>'
    return out

def cat_guides(slug):
    """Blog guides about this product, so each product page links to its long-form reading."""
    ps = sorted((p for p in POSTS if slug in p["related"]), key=lambda p: p["related"].index(slug))[:3]
    if not ps: return ""
    more_ps = sorted((p for p in POSTS if slug in p["related"] and p not in ps), key=lambda p: p["date"], reverse=True)[:5]
    more_ps = f'<div class="chips" style="margin-top:24px">{"".join(f"<a class=\"chip\" href=\"/blog/{p['slug']}\">{E(p['title'])}</a>" for p in more_ps)}<a class="chip more" href="/blog">All guides</a></div>' if more_ps else ""
    return f'<section class="sx-sec"><div class="sx-head"><h2>Guides</h2></div><div class="pgrid">{"".join(post_card(p) for p in ps)}</div>{more_ps}</section>'

def receptionist_page():
    import calls
    d = "Arrow's AI receptionist answers your practice line around the clock in more than 90 languages, books and moves visits on the live schedule, routes urgent symptoms to nursing and files every call in the inbox."
    page("/platform/ai-receptionist", f"AI receptionist for medical practices | {BRAND}", calls.page_body(screen, land, ctaband), d,
         ld=[app_ld(f"{BRAND} AI receptionist", d, "/platform/ai-receptionist", ["Answers calls 24/7", "Speaks more than 90 languages", "Books and moves visits on the live schedule", "Routes urgent symptoms to nursing", "Files every call in the inbox"], "AI receptionist and voice agent for medical practices")],
         crumbs=[("Platform", "/platform"), ("Patient CRM", "/platform/crm"), ("AI receptionist", "/platform/ai-receptionist")], priority=0.9)

def payments_page():
    import payments
    d = "Collect copays at check-in, keep cards on file, send payment links and run memberships in Arrow, with every payment posted to the visit. Powered by Stripe."
    page("/platform/payments", f"Patient payments powered by Stripe | {BRAND}", payments.page_body(screen, land, ctaband), d,
         ld=[app_ld(f"{BRAND} patient payments", d, "/platform/payments", ["Copays at check-in", "Cards on file", "Payment links", "Memberships"], "Patient payments for medical practices")],
         crumbs=[("Platform", "/platform"), ("Revenue cycle", "/platform/rcm"), ("Patient payments", "/platform/payments")], priority=0.9)

def payouts_page():
    import physician_payouts as pp
    d = "Physician payouts for surgical groups: each surgeon, anesthesiologist and ASC owner paid from what was collected, per patient and CPT, under their own contract, with IDR splits, salary draws, expenses and an audit trail."
    page(pp.PATH, f"Physician payout software for surgical groups | {BRAND}", pp.page_body(screen, land, ctaband), d,
         ld=[app_ld(f"{BRAND} physician payouts", d, pp.PATH, ["Per-physician contracts and formulas", "Primary and assistant splits, IDR splits", "Salary draw and expenses owed back", "Surgery, anesthesia and ASC facility split", "CSV, Excel and 835 imports"], "Physician compensation software for surgical practices")],
         crumbs=[("Features", "/features"), ("Revenue cycle", "/platform/rcm"), ("Physician payouts", pp.PATH)], priority=0.8)

def dental_groups_page():
    """/dental-groups: multi-location orthodontic and pediatric dental groups (dental_groups.py)."""
    import dental_groups as dg
    css = f'<link rel="stylesheet" href="/assets/jobs.css?v={V("jobs.css")}">'
    body = dg.page_body(land, ctaband, css) + f'<script src="/assets/jobs.js?v={V("jobs.js")}" defer></script>\n'
    d = "Arrow for orthodontic and pediatric dental groups: an AI front desk that knows ortho at every location, chair-side notes drafted for the doctor to sign, and every location's numbers in one view. No per-location fees."
    page(dg.PATH, f"Software for orthodontic and dental groups | {BRAND}", body, d,
         ld=[app_ld(f"{BRAND} for orthodontic and dental groups", d, dg.PATH, ["AI receptionist for every location", "Ambient scribe for chair-side notes", "Group view of every location", "Text-to-pay patient balances", "Vendor bills matched to purchase orders"], "Practice software for orthodontic and dental groups")],
         crumbs=[("Specialties", "/specialties"), ("Orthodontic and dental groups", dg.PATH)], priority=0.8)

def payouts_band(slug):
    """Surgical specialty pages: where the payout engine fits, with a real screen."""
    if slug not in ("asc", "orthopedics"): return ""
    lead = ("When the group owns the surgery center, each case pays a surgeon's fee, anesthesia and a facility fee. Arrow pays each by its own rules and gives every physician a statement."
            if slug == "asc" else
            "Primary and assistant splits, IDR cases, overhead, salary draws and expenses owed back, calculated per patient and per CPT from what was actually collected. Works beside your current EMR and billing company.")
    return (f'<section class="sx-sec"><div class="pp-band"><div><p class="sx-eye">Physician payouts</p><h2>Pay your surgeons without the spreadsheet</h2>'
            f'<p class="pp-p">{E(lead)}</p><p class="sx-more"><a href="/features/physician-payouts">How physician payouts work{lp.ARROW}</a></p></div>'
            f'<div class="sx-tint">{screen("payouts", "(max-width: 900px) 92vw, 680px", "win")}</div></div></section>')

def groups_band(slug):
    """Dental specialty page: point multi-location groups at /dental-groups."""
    if slug != "dental": return ""
    return ('<section class="sx-sec"><div class="dg-band"><div><p class="sx-eye">Orthodontic and dental groups</p><h2>Running ten locations, or sixty?</h2>'
            '<p class="pp-p">An ortho-aware AI front desk at every location, chair-side notes drafted for the doctor, and every location side by side for the head office. No per-location fees.</p></div>'
            f'<p class="sx-more"><a href="/dental-groups">Arrow for dental groups{lp.ARROW}</a></p></div></section>')

def features_page():
    from devices import desk, phone, screen_img
    def dev(kind, name):
        if kind == "phseq":  # several phone screens in one iPhone, crossfading in order (features.py, exam room)
            shots = "".join(f'<div class="ft-pq-s" style="--k:{k}">{screen_img(n, "mh", "(max-width: 900px) 34vw, 300px")}</div>'
                            for k, n in enumerate(name))
            return f'<div class="dv dv-ph ft-pq" style="--n:{len(name)}">{shots}</div>'
        return desk(name, "(max-width: 900px) 92vw, 680px") if kind == "lap" else phone(name, "(max-width: 600px) 46vw, 240px")
    d = f"Every Arrow feature in one list: AI receptionist, inbox, scheduling, intake, ambient scribe, e-prescribing, labs, imaging, video visits, referrals and faxes, care plans and CCM, secure patient links, claims, payments, memberships, inventory, team and payroll, and practice finance."
    page("/features", f"Medical practice software features | {BRAND}", _with_hubs(features.page_body(dev, land, ctaband, lp)), d,
         ld=[app_ld(BRAND, d, "/features", [i[1] for g in features.GROUPS for i in g[5]])], crumbs=[("Features", "/features")], priority=0.9)

def _with_hubs(body):
    """Dec 10, Yaniv: the hub switcher (Explore the hubs) sits right under the features hero."""
    import homeparts
    i = body.index("</section>") + len("</section>")
    return body[:i] + homeparts.hubs() + body[i:]

def platform_index():
    # Dec 19 (Yaniv): Rogo's platform page flow, in Arrow's sans and the three brand colours (platpage.py, platform.css).
    import platpage
    body = f'<link rel="stylesheet" href="/assets/platform.css?v={V("platform.css")}"><link rel="stylesheet" href="/assets/askus.css?v={V("askus.css")}">' + platpage.body()
    page("/platform", f"Medical practice software platform | {BRAND}", body, "Arrow is one system for the chart, billing, phones, patient messages and the books of a medical practice: an AI EHR and scribe, revenue cycle, patient CRM, AI receptionist, e-prescribing and supplements, payments, finance and an AI assistant.",
         ld=[app_ld(BRAND, TAGLINE, "/platform", [c["name"] for c in CATEGORIES])], crumbs=[("Platform", "/platform")], priority=0.9)

def spec_posts(s):
    want = (["cash-pay-clinic-memberships-packages-dispensing", "ambient-ai-scribe-buyers-guide", "hipaa-compliant-patient-texting-reactivation"] if s["cash"]
            else ["ambient-ai-scribe-buyers-guide", "reduce-claim-denials-checklist", "switching-ehr-data-migration-plan"])
    return [p for w in want for p in POSTS if p["slug"] == w]

def spec_faq(s):
    nm = s["name"]; low = s.get("low") or (nm.lower() if s["slug"] != "ent" else nm)
    money = ("memberships, packages, deposits, retail and superbills in one checkout" if s["cash"]
             else "eligibility checks, AI-suggested coding, claim scrubbing, denial management and online payments for patient balances")
    qa = [
        (f"What is the best EHR for {low}?", f"The best EHR for {low} is one that fits your workflows and doesn't need a stack of other tools around it. {BRAND} combines the EHR and ambient AI scribe with {money}, plus patient messaging, prescribing and practice finances, all on one patient record."),
        (f"Does {BRAND} have templates for {low}?", f"Yes. {BRAND} includes templates and workflows for {low}, such as {', '.join(w[0].lower() + w[1:] for w in s['workflows'][:2])}. You can adjust them to match how your practice works."),
        (f"Can we switch to {BRAND} from our current {low} software?", f"Yes. We migrate your patients, charts, documents, balances and appointments for free, and train your team before go-live. Most small practices switch within a few weeks."),
        (f"Is {BRAND} HIPAA compliant?", f"Yes. {BRAND} is live and HIPAA compliant. We sign a Business Associate Agreement (BAA) with every practice, and every workspace gets encrypted HIPAA-eligible hosting, role-based access with audit logs, and two-step sign-in."),
    ]
    qa[1:1] = s.get("faq_extra", [])
    return "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in qa)

def spec_jobs(s):
    """The "Three workflows" section (jobs.py), with its own stylesheet and script so it stays out of site.css/site.js."""
    import jobs
    sec = jobs.section(s)
    if not sec:
        return ""
    return (f'<link rel="stylesheet" href="/assets/jobs.css?v={V("jobs.css")}">' + sec +
            f'<script src="/assets/jobs.js?v={V("jobs.js")}" defer></script>\n')

def spec_call(slug):
    import calls
    return calls.spec_section(slug)

def spec_hero(s):
    """The specialty hero's screen. Dental shows Harbor Dental's day by operatory, drawn like its workflow screens, so every
    screen on the page is the same practice (Dec 10, Yaniv); the others show the real app."""
    if s["slug"] == "dental":
        import jobs
        d = jobs.JOBS["dental"]; ui = next(j["ui"] for j in d["jobs"] if j["mod"] == "schedule")
        return (f'<link rel="stylesheet" href="/assets/jobs.css?v={V("jobs.css")}"><div class="sj-stage dg-hero">{land(SPECIALTIES.index(s), eager=True)}'
                f'<div class="sj-frame" role="img" aria-label="Harbor Dental\'s day in Arrow, by operatory, dentist and hygienist">{jobs.screen(ui, d["practice"], d["kind"], d.get("words", {}))}</div></div>')
    return f'<div class="sx-stage sx-stage-f sx-photo">{land(SPECIALTIES.index(s), eager=True)}{screen(spec_screen(s), "(max-width: 900px) 94vw, 1100px", "win")}</div>'

SPEC_ART = {
    # Specialty heroes with one FLORA illustration instead of an app screenshot (Dec 11, Yaniv). Image files live in
    # website/img/spec-art/<slug>-{800,1200,2000}.webp; a specialty without its files keeps the screenshot hero.
    "dental": {
        "h1": "Full chairs and no missed calls",
        "sub": "Dental and orthodontic practice software that lays out the day by operatory, texts every recall, prices "
               "treatment plans against the patient's plan and answers the phone like your own front desk.",
        "tag": "For dental and ortho",
        "alt": "A calm dental treatment room: a patient chair, an exam light, a tablet showing the tooth chart and a phone recording the visit",
    },
}

def spec_art(s):
    a = SPEC_ART.get(s["slug"])
    if not a or not os.path.exists(os.path.join(OUT, "img", "spec-art", f'{s["slug"]}-1200.webp')):
        return ""
    src = f'/img/spec-art/{s["slug"]}'
    return (f'<div class="sx-art"><span class="sx-art-tag"><i aria-hidden="true"></i>{E(a["tag"])}</span>'
            f'<img src="{src}-1200.webp" srcset="{src}-800.webp 800w, {src}-1200.webp 1200w, {src}-2000.webp 2000w" '
            f'sizes="(max-width: 900px) 92vw, 620px" width="1200" height="960" alt="{E(a["alt"])}" fetchpriority="high" decoding="async"></div>')

def spec_visual(s):
    """The hero picture when there is no FLORA art: the specialty's own Arrow screen (spec_shots.py)."""
    import spec_shots as ss, jobs
    from devices import desk, has_shot
    slug = s["slug"]
    if slug in ss.APP:
        spec, name, alt = ss.APP[slug]
        if has_shot(f"{name}--{spec}"):
            # Dec 12 (Yaniv): the screen on its own in a plain window, no MacBook (devices.desk)
            return f'<div class="sx-dev">{desk(f"{name}--{spec}", "(max-width: 900px) 94vw, 640px", alt, eager=True)}</div>'
    d = jobs.JOBS.get(slug)
    if not d:
        return ""
    j = d["jobs"][ss.DRAWN.get(slug, 0)]
    return (f'<link rel="stylesheet" href="/assets/jobs.css?v={V("jobs.css")}"><div class="sj-stage sx-drawn">{land(SPECIALTIES.index(s), eager=True)}'
            f'<div class="sj-frame" role="img" aria-label="{E(j["alt"])}">{jobs.screen(j["ui"], d["practice"], d["kind"], d.get("words", {}))}</div></div>')

def specialty(s):
    rel = [x for x in SPECIALTIES if x["group"] == s["group"] and x is not s]
    cats = ["ehr", "rcm", "crm", "dispensing", "finance", "ai-assistant"]
    if s["cash"]:
        cats = ["crm", "dispensing", "rcm", "ehr", "ai-assistant", "finance"]
    cards = "".join(f'<a class="catcard c-{k}" href="/platform/{k}"><h3 class="h4">{E(CAT[k]["name"])}</h3><p>{E(CAT[k]["short"])}</p><span class="arrow">Learn more<span class="sr"> about {E(CAT[k]["name"])}</span></span></a>' for k in cats)
    money = "Memberships, packages, deposits, superbills and retail, all in one checkout." if s["cash"] else "Eligibility, coding, claims, denials and patient balances, handled from the visit."
    pains = "".join(f'<div class="sx-pain">{lp.si("alert", "warn tile")}<b>{E(p)}</b></div>' for p in s["pains"])
    wf = "".join(f'<li>{lp.si("check", "ok")}<span>{E(w)}</span></li>' for w in s["workflows"])
    short = s.get("short") or (s["name"].split(" and ")[0].lower() if s["slug"] != "ent" else "ENT")
    art = "an" if short[0] in "aeioAEFHILMNORSX" or short.startswith("urg") else "a"
    note = s.get("note") or (s["name"].lower() if s["slug"] != "ent" else "ENT")
    rm = ""
    if s.get("roadmap"):
        now, nxt = s["roadmap"]
        li = lambda xs, t: "".join(f'<li>{lp.si(i, "lab tile" if t == "ok" else "ink tile")}<span>{E(x)}</span></li>' for x, i in xs)
        rm = (f'<section class="sx-sec"><div class="sx-head"><h2>One record from booking to the claim</h2><p>What works today, and what is still to come.</p></div>'
              f'<div class="sx-rm"><div class="sx-rmc"><p class="sx-rmh">{lp.tag("Available now", "ok")}<span>Today</span></p><ul>{li(now, "ok")}</ul></div>'
              f'<div class="sx-rmc"><p class="sx-rmh">{lp.tag("Planned", "ink")}<span>Next</span></p><ul>{li(nxt, "ink")}</ul></div></div></section>')
    h1 = s.get("h1") or f'{s["name"]} EHR and practice software'
    import spec_shots as ss
    art = spec_art(s) or spec_visual(s)
    if art:
        # Split hero (Dec 11, Yaniv): plain headline, one paragraph, two buttons and one calm FLORA illustration of the
        # specialty's room. The app screens live in the workflow tabs right below, so the hero carries no screenshot.
        a = SPEC_ART.get(s["slug"]) if spec_art(s) else None
        if not a:
            # Dec 18: a specialty without a written hero (dental, when building into a fresh folder) falls back to its plain headline
            h, sub = ss.HERO.get(s["slug"], (h1, s.get("lead") or s.get("tagline") or ""))
            a = {"h1": h, "sub": sub}
        hero = (f'<section class="sx-hero sx-split"><div class="sx-hc">'
                f'<p class="sx-eye"><a href="/specialties">Specialties</a><span>/</span>{E(s["group"])}</p>'
                f'<h1 class="sx-h1">{" ".join(f'<span class="sx-l">{E(x)}</span>' for x in a["h1"].split(". ") if x).replace("</span> <span", ".</span> <span")}</h1><p class="sx-sub">{E(a["sub"])}</p>'
                f'<p class="sx-btns"><a class="lbtn" href="/demo?specialty={s["slug"]}">Book a demo{lp.ARROW}</a></p></div>'
                f'{art}</section>')
    else:
        hero = f'''<section class="sx-hero"><div class="sx-hc">
<p class="sx-eye"><a href="/specialties">Specialties</a><span>/</span>{E(s["group"])}</p>
<h1 class="sx-h1">{E(h1)}</h1>
<p class="sx-sub">{E(s["hero"])} Charting, billing, patient texts and prescribing all happen in Arrow, so nobody copies information from one system to another.</p>
<p class="sx-btns"><a class="lbtn" href="/demo?specialty={s["slug"]}">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="/trial">Start 14-day free trial</a></p></div>
{spec_hero(s)}</section>'''
    body = f'''
{hero}
{spec_jobs(s)}
<section class="sx-sec sx-row sx-wf"><div><h2>{E(s.get("how") or "What Arrow does for your team each day")}</h2><ul class="sx-list">{wf}<li>{lp.si("dollar", "ok")}<span><b>Getting paid:</b> {money}</span></li></ul>
<p class="sx-more"><a href="/demo?specialty={s["slug"]}">Book a {E(s.get("low") or s["name"].lower())} demo{lp.ARROW}</a></p></div>
<div class="sx-tint">{player([("scribe","Your " + note + " note draft, ready to review"),("timeline","Every visit, message and payment in one timeline"),("claims" if not s["cash"] else "payment","Getting paid, automatically"),("assistant","Ask Anna about your practice")], s["name"] + " walkthrough", slug=s["slug"])}</div></section>
{payouts_band(s["slug"])}{groups_band(s["slug"])}{rm}{spec_call(s["slug"])}{frontdesk(s["slug"]) if s["slug"] != "veterinary" else ""}
<section class="sx-sec"><div class="sx-head"><h2>Guides for {E(s["name"].lower() if s["slug"]!="ent" else s["name"])} practices</h2></div><div class="pgrid">{"".join(post_card(p) for p in spec_posts(s))}</div></section>
<section class="sx-sec sx-faq"><h2>{E(s["name"])} software FAQ</h2><div class="faq">{spec_faq(s)}</div></section>
<section class="sx-sec"><div class="sx-head"><h2>Related specialties</h2></div><div class="chips">{"".join(f'<a class="chip" href="/specialties/{x["slug"]}">{E(x["name"])}</a>' for x in rel)}<a class="chip more" href="/specialties">All {len(SPECIALTIES)} specialties</a></div></section>
{ctaband(f"See {BRAND} for {s['name'].lower()}.", art="specialties")}'''
    nm = s["name"]
    ttl = f"{s['h1'] if s.get('h1') else nm + ' EHR and practice software'} | {BRAND}"
    if len(ttl) > 60: ttl = f"{nm} EHR software | {BRAND}"
    page(f"/specialties/{s['slug']}", ttl, body,
         f"{s['hero']} {BRAND} brings the EHR, AI scribe, {'payments, memberships' if s['cash'] else 'billing'}, patient messaging and finances for {nm.lower() if s['slug']!='ent' else nm} in one system.",
         crumbs=[("Specialties", "/specialties"), (nm, f"/specialties/{s['slug']}")], image=None, priority=0.8)

def specialties_index():
    secs = ""
    for g in GROUPS:
        items = [s for s in SPECIALTIES if s["group"] == g]
        gid = "g-" + re.sub(r"[^a-z]+", "-", g.lower()).strip("-")
        secs += (f'<section class="sx-grp" id="{gid}"><div class="sx-grp-w"><figure class="sx-grp-art">{land(GROUP_ART.get(g, "meadow"), "(max-width: 900px) 92vw, 420px")}</figure>'
                 f'<div class="sx-grp-l"><h2>{E(g)}</h2><p class="sx-grp-n">{len(items)} specialties</p>{spec_tiles(items)}</div></div></section>')
    jump = '<nav class="sx-jump" aria-label="Specialty groups">' + "".join(f'<a href="#g-{re.sub(r"[^a-z]+", "-", g.lower()).strip("-")}">{E(g)}</a>' for g in GROUPS) + "</nav>"
    body = f'''<section class="sx-hero sx-hero-solo"><div class="sx-hc"><p class="sx-eye">Specialties</p><h1 class="sx-h1">Software for {len(SPECIALTIES)} specialties</h1><p class="sx-sub">The AI operating system for medical practices, from primary care and cardiology to dental offices, surgery centers, med spas, functional medicine and veterinary clinics. Licensed and cash-pay practices run on the same platform, with templates and workflows for each.</p><p class="sx-btns"><a class="lbtn" href="/demo">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="/trial">Start 14-day free trial</a></p></div>{jump}</section>{secs}{ctaband(art="specialties")}'''
    page("/specialties", f"EHR and practice software for every specialty | {BRAND}", body, f"The AI operating system for medical practices, with EHR and practice software for {len(SPECIALTIES)} specialties, from primary care, cardiology, dental and surgery centers to med spas, functional medicine and veterinary clinics.", crumbs=[("Specialties", "/specialties")], priority=0.9)

def demo_page():
    body = f'''<section class="phead formpage demopage"><div class="wrap demo-wrap">
<div class="demo-intro"><h1 class="form-h1">Book a live walkthrough</h1><p class="lead">30 minutes with a product expert, on your own workflows. Click an open time, tell us about your practice, and you're booked.</p></div>
{book_inline()}
</div></section>'''
    page("/demo", f"Book a demo | {BRAND}", body, "Book a 30-minute live walkthrough of Arrow on your own workflows, and plan your free data migration with a product expert.", ld=[reserve_action_ld(SITE)], crumbs=[("Book a demo", "/demo")], priority=0.9)

def demo_request_page():
    """/demo/request: the no-JavaScript demo request form, for people and for AI agents booking for someone."""
    page("/demo/request", f"Request a demo | {BRAND}", request_body(),
         "Request a free 30-minute Arrow AI demo with a plain web form that works without JavaScript, for people and AI agents. We confirm a time by email.",
         ld=[reserve_action_ld(SITE)], crumbs=[("Book a demo", "/demo"), ("Request a demo", "/demo/request")], priority=0.7, lastmod="2026-12-17")

def trial_page():
    opts = "".join(f'<option value="{s["slug"]}">{E(s["name"])}</option>' for s in SPECIALTIES)
    body = f'''<section class="phead formpage"><div class="wrap" style="align-items:start">
<div class="stack"><h1 class="form-h1">Start your 14-day free trial</h1><p class="lead">Self-serve and free for 14 days. Add a card to start: nothing is charged until day 15, and you can cancel any time before then. Your workspace comes pre-loaded with sample patients so you can explore every part of {BRAND} right away.</p>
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
    page("/trial", f"Start a 14-day free trial | {BRAND}", body, "Try the AI operating system for medical practices free for 14 days. Self-serve, with sample patients pre-loaded so you can explore every feature.", crumbs=[("Free trial", "/trial")], priority=0.8)

# Dec 20, Yaniv: "take pricing off our site for now". Set SHOW_PRICING back to True (and revert the copy
# edits in that change) to bring back /pricing, /roi, the home calculator, the nav and footer links and the offers markup.
SHOW_PRICING = False
PRICE = 249
CHK = lp.si("check", "ok")
INCLUDED = [("AI EHR and ambient scribe", "pen", "note", "Notes drafted while you talk. You review and sign."),
            ("Patient CRM and inbox", "msg", "info", "Calls, texts and secure messages in one inbox, per patient."),
            ("Patient links and online booking", "person", "blue", "Patients book, pay and fill in intake from a text. No app to download."),
            ("E-prescribing and supplements", "pill", "med", "Send prescriptions to the pharmacy and supplement plans to the patient."),
            ("Finance", "bank", "ok", "Payroll, card spend and vendor bills next to every visit."),
            ("AI assistant and chat agents", "spark", "blue", "Text and chat agents answer and book. You approve what they draft.")]
REPLACES = [("EHR and scribe", "pen", "note"), ("Billing and clearinghouse", "dollar", "bill"), ("Texting and phones", "msg", "info"), ("Online booking", "cal", "blue"),
            ("Patient portal", "person", "blue"), ("E-prescribing", "pill", "med"), ("Bill pay and cards", "bank", "ok"), ("Reporting", "pct", "ok")]

PLANS = [
    ("Independent", "1 to 5 clinicians at one location", f"${PRICE}", "per clinician, per month",
     ["Everything in Arrow included: EHR and scribe, CRM, booking, prescribing, finance and AI agents", "Onboarding and training for every role", "Free data migration and onboarding"],
     ("Book a demo", "/demo"), False),
    ("Multi-site", "6 or more clinicians, or 2 or more locations", f"${PRICE}", "per clinician, per month, no cap",
     ["Everything in Independent", "One patient record and inbox shared across every site", "Schedules for each location, or all at once", "Reporting for each location and rolled up", "Central billing for every site", "Staff assigned to the sites they work at", "Guided onboarding for each location"],
     ("Book a demo", "/demo"), True),
    ("Enterprise", "Health systems and large groups", "Custom", "pricing for your organization",
     ["Everything in Multi-site", "One owner view across the whole group", "Custom contract and BAA", "Data migration for every site", "A dedicated success manager", "Uptime SLA", "Integrations scoped and built during onboarding"],
     ("Talk to sales", "/demo"), False),
]

def plans_block():
    cards = ""
    for name, who, price, unit, feats, (cta, href), hi in PLANS:
        li = "".join(f"<li>{CHK}{E(x)}</li>" for x in feats)
        btn = f'<a class="lbtn" href="{href}">{E(cta)}{lp.ARROW}</a>' if hi else f'<a class="sx-ghost" href="{href}">{E(cta)}</a>'
        cards += (f'<div class="pt{" pt-hi" if hi else ""}">' + (f'<p class="pt-tag">Most groups</p>' if hi else "") +
                  f'<h3>{E(name)}</h3><p class="pt-who">{E(who)}</p><p class="pt-p">{E(price)}<small>{E(unit)}</small></p><ul class="pc-inc">{li}</ul><p class="pt-b">{btn}</p></div>')
    return (f'<section class="sx-sec" id="plans"><div class="sx-head"><h2>Same price as you grow, no penalty for adding sites</h2>'
            f'<p>One suite from a single clinician to the whole enterprise. Every location shares one patient record, one inbox and one set of numbers, so you can coordinate across sites without stitching systems together.</p></div>'
            f'<div class="pts">{cards}</div></section>')

def home_calc():
    """Dec 17, Yaniv: "put pricing calculator on the home page like ona". Ona's layout (the team on the left, a receipt
    with the monthly total on the right), on Arrow's real pricing from /pricing: ${PRICE} per clinician.
    Dec 17 (later), Yaniv: "pricing calculator doesn't need all the locations, billing etc., just # of clinicians".
    home.js ([data-hpc]) does the maths."""
    n0 = 1  # Dec 17, Yaniv: "start on one clinician"
    minus = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9"/></svg>'
    plus = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9M8 3.5v9"/></svg>'
    row = (f'<div class="hpc-row"><div class="hpc-lab"><b id="hpc-n-l">Clinicians</b><span>Each one who sees patients and signs notes <em>${PRICE} / month</em></span></div>'
           f'<div class="hpc-step" role="group" aria-labelledby="hpc-n-l"><button type="button" data-k="n" data-d="-1" aria-label="One fewer clinician">{minus}</button>'
           f'<output id="hpc-n" data-min="1" data-max="60" aria-live="polite">{n0}</output>'
           f'<button type="button" data-k="n" data-d="1" aria-label="One more clinician">{plus}</button></div></div>')
    # Dec 18, Yaniv: "looks a bit too big" and "make a plan to improve the aesthetics of this section". Smaller header,
    # two top-aligned cards of equal width, a list of what every clinician gets, a quieter receipt, no second button.
    inc = "".join(f'<li>{CHK}{t}</li>' for t in ["EHR and AI scribe", "Patient CRM and booking", "E-prescribing and supplements",
                                                 "Claims and payments", "Finance and reporting", "Free data migration"])
    return f'''<section class="hpc" id="pricing" aria-labelledby="hpc-h" data-hpc data-price="{PRICE}"><div class="hpc-in">
<div class="hpc-head"><p class="hpc-eye">Pricing</p><h2 id="hpc-h">Pay for the clinicians <span>you have.</span></h2>
<p class="hpc-lede">One price per clinician, with everything included. Three clinicians come to ${3 * PRICE:,} a month.</p></div>
<div class="hpc-grid">
<div class="hpc-card"><h3>How many clinicians?</h3>
{row}
<p class="hpc-sub">Included for every clinician</p><ul class="hpc-inc">{inc}</ul></div>
<div class="hpc-rc"><div class="hpc-rci">
<p class="hpc-br">Arrow</p><p class="hpc-k">Your estimate · USD / month</p>
<dl class="hpc-li"><dt id="hpc-line">{n0} × clinician</dt><dd id="hpc-sub">${n0 * PRICE:,}</dd>
<dt>Data migration</dt><dd>$0</dd><dt>Onboarding and training</dt><dd>$0</dd><dt>Signed BAA</dt><dd>Included</dd></dl>
<div class="hpc-tot"><p class="hpc-k">Total / month</p><p class="hpc-big"><output id="hpc-tot" aria-live="polite">${n0 * PRICE:,}</output></p></div>
<p class="hpc-fine">No setup fees.</p>
<a class="fb hpc-go" href="/demo">Book a demo{lp.ARROW}</a></div></div></div>
<div class="hpc-ent"><p><b>A health system or a large group?</b> Enterprise adds a custom contract, a dedicated success manager and an uptime SLA.</p>
<a class="hpc-more" href="/pricing">Full pricing{lp.ARROW}</a></div>
</div></section>'''

def pricing_page():
    inc = "".join(f'<li>{CHK}{t}</li>' for t in ["Free data migration", "Onboarding and training for every role", "A signed BAA with every workspace"])
    areas = "".join(f'<div class="rp rp-d">{lp.si(i, t + " tile")}<span><b>{E(n)}</b><small>{E(d)}</small></span></div>' for n, i, t, d in INCLUDED)
    rep = "".join(f'<div class="rp">{lp.si(i, t + " tile")}<b>{E(n)}</b></div>' for n, i, t in REPLACES)
    plans = plans_block()
    body = f'''
<section class="sx-hero"><div class="sx-hc">
<p class="sx-eye">Pricing</p>
<h1 class="sx-h1">${PRICE} per clinician, per month</h1>
<p class="sx-sub">One price for the AI operating system for your practice, from a solo clinician to every site of a multi-location group. Enterprise plans are priced to fit. Billing and the AI receptionist are optional add-ons.</p><p class="sx-btns pc-hb"><a class="lbtn" href="/demo">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="#calc">Price your practice</a></p></div>
<div class="pc" id="calc" data-price="{PRICE}">
<div class="pc-l"><p class="pc-k">Clinicians <button type="button" class="pc-i" aria-expanded="false" aria-controls="pc-tip"><span aria-hidden="true">i</span><span class="sr">Who counts as a clinician?</span></button></p><p class="pc-tip" id="pc-tip" hidden>Each clinician who sees patients and signs notes in {BRAND}.</p><div class="pc-step"><button type="button" data-d="-1" aria-label="Fewer clinicians">−</button><output id="pc-n" aria-live="polite">1</output><button type="button" data-d="1" aria-label="More clinicians">+</button></div>
<p class="pc-k">Every workspace gets</p><ul class="pc-inc">{inc}</ul><p class="pc-roi">Paying for a stack of tools today? <a href="/roi">Compare in the ROI calculator</a>.</p></div>
<div class="pc-r"><p class="pc-k">Monthly total</p><p class="pc-tot"><span id="pc-tot">${PRICE:,}</span><small>/mo</small></p>
<dl class="pc-li"><dt>Plan</dt><dd id="pc-plan">Independent</dd><dt id="pc-line">${PRICE} × 1 clinician</dt><dd id="pc-sub">${PRICE:,}</dd><dt>Data migration</dt><dd>$0</dd><dt>Onboarding and training</dt><dd>$0</dd><dt>Signed BAA</dt><dd>Included</dd><dt>Add-on: Billing (RCM)</dt><dd>Ask us</dd><dt>Add-on: AI receptionist</dt><dd>By usage</dd></dl>
<p class="sx-btns pc-b"><a class="lbtn" href="/demo">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="/trial">Start 14-day free trial</a></p>
<p class="pc-note">No setup fees. Card processing is billed separately, per transaction.</p><ul class="pc-trust" aria-label="Trust and security"><li>{CHK}HIPAA compliant</li><li>{CHK}Signed BAA</li><li><img src="/assets/powered-by-stripe.svg" width="104" height="23" alt="Powered by Stripe"></li><li>{cards.row("", h=34)}</li></ul></div></div></section>
{plans}
<section class="sx-sec"><div class="sx-head"><h2>What the ${PRICE} covers</h2><p>One plan. Every part of Arrow works on the same patient record.</p></div><div class="rps rps3">{areas}</div><p class="pc-x">{lp.si("dollar", "bill tile")}<span><b>Billing add-on, priced on request.</b> Revenue cycle management, including claims and billing, is an optional add-on on top of the ${PRICE}. Ask us for pricing.</span></p><p class="pc-x">{lp.si("vm", "info tile")}<span><b>AI receptionist add-on, priced by usage.</b> Anna, the voice agent that answers and places phone calls, uses credits, billed by usage on top of the ${PRICE}.</span></p></section>
<section class="sx-sec"><div class="sx-head"><h2>One bill instead of these</h2><p>Add up what you pay for these today, then compare. <a href="/roi">Use the calculator</a>.</p></div><div class="rps">{rep}</div></section>
<section class="sx-sec sx-faq"><h2>Pricing questions</h2><div class="faq">
<details><summary>Who counts as a clinician?</summary><p>Each clinician who sees patients and signs notes in {BRAND}.</p></details>
<details><summary>Which plan is right for my practice?</summary><p>Independent is for 1 to 5 clinicians at one location. Multi-site is for 6 or more clinicians or 2 or more locations, at the same ${PRICE} per clinician with no cap, so there is no penalty for adding sites. Enterprise is for health systems and large groups that need a custom contract and BAA, a dedicated success manager, an uptime SLA and integrations. <a href="/demo">Talk to us</a> about Enterprise pricing.</p></details>
<details><summary>Can we run several locations in one account?</summary><p>Yes. Every location works in the same {BRAND} account, on one shared patient record, inbox and billing. Staff switch between locations or see all of them at once, each site's schedule shows its own clinicians, team members are assigned to the sites they work at, and the owner view puts every location's visits, revenue, no-shows and upcoming bookings side by side.</p></details>
<details><summary>Are there any hidden fees?</summary><p>No. There are no setup, migration or onboarding fees. Beyond the ${PRICE} per clinician, you only pay for what you choose to add: the billing and revenue cycle management add-on, priced on request, voice AI credits, billed by usage, and card processing, billed per transaction through Stripe. See <a href="/platform/payments">patient payments</a>.</p></details>

<details><summary>How does the free data migration work?</summary><p>Our team exports your patients, charts, documents, balances and appointments from your current systems, maps them and imports them before go-live. There is no charge.</p></details>
<details><summary>Is {BRAND} HIPAA compliant?</summary><p>Yes. {BRAND} is live and HIPAA compliant. We sign a BAA with every practice, and every workspace gets encrypted HIPAA-eligible hosting, role-based access with audit logs, and two-step sign-in.</p></details>
<details><summary>Do I pay extra for the AI?</summary><p>Only for voice AI. The ambient scribe, AI coding suggestions, the assistant and the text and chat agents are part of the ${PRICE}. The voice agent that answers and places phone calls uses credits, billed by usage.</p></details>
<details><summary>{E(HOME_FAQ[-1][0])}</summary><p>{E(HOME_FAQ[-1][1])}</p></details>
</div></section>{ctaband("See what Arrow would cost your practice.")}'''
    page("/pricing", f"EHR and practice software pricing | {BRAND}", body, f"The AI operating system for medical practices, ${PRICE} per clinician per month: EHR and scribe, CRM, dispensing, finance and AI assistant. Billing available as an add-on. Free data migration and onboarding. Independent, Multi-site and Enterprise plans.", ld=[app_ld(BRAND, TAGLINE, "/pricing")], crumbs=[("Pricing", "/pricing")], priority=0.8)

# Clinic-by-clinic rollout (Dec 15 expert call: a multi-site group switches one location at a time to keep the risk small).
ROLLOUT = [
    ("Pick a first clinic", "Usually one with a typical payer mix and a team that wants to try it. Every other location keeps its current system."),
    ("Move that clinic", "We migrate its patients, balances and schedules. New claims go out from Arrow, and older claims finish in your old system."),
    ("Check the numbers", "Clean claim rate, denials by reason, days in A/R and patient collections at the first clinic, side by side with the clinics that haven't moved."),
    ("Move the next one", "When the numbers hold, the next location moves with the same templates, payer setup and training. No all-at-once cutover."),
]

def rollout_section():
    steps = "".join(f'<li><span class="dg-n">{n}</span><b>{E(h)}</b><span>{E(d)}</span></li>' for n, (h, d) in enumerate(ROLLOUT, 1))
    return (f'<section class="sx-sec" id="rollout"><div class="sx-head"><h2>Running several locations? Go live one clinic at a time.</h2>'
            f"<p>Switching doesn't have to be all at once. Start with one clinic, prove it on your own numbers, then move the rest on your schedule.</p></div>"
            f'<ol class="dg-steps">{steps}</ol></section>')

def switch_page():
    body = f'''<section class="sx-hero"><div class="sx-hc"><p class="sx-eye">Switching</p><h1 class="sx-h1">Switch EHRs for free, and let our team do the work</h1><p class="sx-sub">Our team moves your data and trains every role, at no cost.</p><p class="sx-btns"><a class="lbtn" href="/demo">Plan my migration{lp.ARROW}</a></p>{adlp.proof(("Migration and training at no cost", "You keep working while we move your data", "A signed BAA with every practice"))}</div><div class="sx-stage sx-photo">{land("meadow", eager=True)}{screen("today", "(max-width: 900px) 94vw, 1100px", "win")}</div></section>
{fs.letter(screen, h2='<span class="u-block">We move everything you run today</span> <span class="u-subtle">into Arrow for you.</span>', sub="Our team exports your data, maps it and imports it, and you can follow the progress as we go.", labels=("Before migration", "After go-live"), shot="chart")}
<section class="band"><div class="wrap"><div class="steps">
<div class="step"><div class="n">1</div><h3 class="h4">Map your stack</h3><p>On your walkthrough we list every tool you use today and what moves where.</p></div>
<div class="step"><div class="n">2</div><h3 class="h4">We migrate your data</h3><p>Patients, charts, documents, medications, balances, appointments, vendors and templates.</p></div>
<div class="step"><div class="n">3</div><h3 class="h4">Train and go live</h3><p>Role-based training for clinicians, front desk, billing and owners. Then one login.</p></div>
</div></div></section>
{adlp.cta_row("Plan your switch on a 30-minute call", "Tell us what you run today. We'll list what moves, who does each step and a go-live date that works for your clinic.", "switch_after_steps")}
{rollout_section()}
<section class="band cream"><div class="wrap"><h2>What we move for you</h2><div class="chips" style="margin-top:24px">{"".join(f'<span class="chip">{t}</span>' for t in ["Demographics","Charts and notes","Problem lists","Medications and allergies","Lab results","Documents and images","Appointments","Balances and ledgers","Insurance details","Memberships and packages","Supplement protocols","Vendors and bills","Templates and forms"])}</div></div></section>
<section class="band"><div class="wrap" style="max-width:900px"><h2>Switching FAQ</h2><div class="faq" style="margin-top:20px">
<details><summary>How much does switching cost?</summary><p>Nothing. Data migration, template setup and training are included.</p></details>
<details><summary>How long does it take?</summary><p>It depends on how much data you have and how many tools you're replacing. We agree a go-live date with you on your walkthrough and plan backwards from it.</p></details>
<details><summary>Do we have to stop seeing patients during the switch?</summary><p>No. You keep working in your current systems while we migrate, and we check the imported data with you before go-live.</p></details>
<details><summary>We run several locations. Do they all switch at once?</summary><p>No. Most groups start with one clinic, check its numbers against the clinics that haven't moved, and then move the next. The other locations keep their current system until it's their turn.</p></details>
<details><summary>Who do we call when something breaks?</summary><p>Us. One platform in place of a separate EHR, eligibility tool, scribe, coding service and payments app means one support team and one contract, instead of a vendor for each tool, each pointing at the others.</p></details>
<details><summary>Which systems can you migrate from?</summary><p>Any system that can export your data, including EHRs, billing systems, texting tools, spreadsheets and supplement stores. Tell us what you use on your walkthrough and we'll confirm what moves.</p></details>
</div></div></section>{ctaband()}'''
    page("/switch", f"Switch EHRs with free data migration | {BRAND}", body, "Switching EHRs is free with Arrow. We migrate your patients, charts, documents, balances and schedules, and train your team before go-live.", crumbs=[("Switching", "/switch")], priority=0.8)

# About page slots. Fill these from the founder's own details; nothing renders until they are set.
FOUNDER = None   # e.g. dict(name="", role="Founder and CEO", photo="/img/team/<file>.webp", bio="")
ADDRESS = None   # e.g. "Street, City, State ZIP"
EMAIL = "team@runonarrow.com"

# The story so far: five chapters, each beside a photo (FLORA, images.txt story-*) with an Arrow UI card floating on it (story.css / story.js, this page only).
STORY = [
    ("The problem", "An outdated EHR in the middle, and everything else bolted on.",
     "<strong>Most independent practices run on tools that were never meant to meet.</strong> An EHR, a billing system, a texting app, a phone service, a patient portal, and a spreadsheet for the money. Each one works on its own, but together they have your staff switching between systems all day."),
    ("What it costs", "Each gap between tools is where time slips and revenue leaks.",
     "<strong>The gaps don't show up on an invoice.</strong> They show up as a phone number typed twice, a note copied into billing, a claim that waits on a fax, and a clinician finishing charts after dinner. Each one is small on a given day, and they add up over a year."),
    ("What we believe", "Clinicians should spend their hours on patients, not paperwork.",
     "<strong>AI should carry the admin and leave the medicine to you.</strong> The scribe drafts, the agents prepare, and a person on your team reviews and signs. Arrow does the busywork in the open, so you can see every step and change any of it."),
    ("What we built", "So we built one system where every part of the practice uses the same patient record.",
     "<strong>We rebuilt the EHR from the ground up.</strong> Then we put the patient CRM, the revenue cycle, prescribing and the practice finances on the same record. A patient's first call, the visit note, the claim and the final payment are one connected history, with nothing copied between systems."),
    ("Where it's going", "We want every practice to spend less of its day on admin.",
     "<strong>Arrow is live and HIPAA compliant, with a signed BAA for every practice.</strong> We ship what practices ask for, and we're only getting started. <a href=\"/demo\">Book a walkthrough</a> to see it on your own workflows.<span class=\"st-sign\">The Arrow team</span>"),
]
ARROW_MARK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 18 18h-4.2L10 9.6 6.2 18H2z"/></svg>'
PHONE = '<path d="M5 1.8h2l1 3-1.5 1a7.5 7.5 0 0 0 3.7 3.7l1-1.5 3 1v2A1.7 1.7 0 0 1 12.4 13 10.5 10.5 0 0 1 3 3.6 1.7 1.7 0 0 1 5 1.8z"/>'
GRIDI = '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M2 10h12M6.5 6.5v7"/>'
PORTAL = '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M2 5.5h12"/><circle cx="8" cy="9.5" r="1.8"/>'

def _ic(n, tone):
    path = {"phone": PHONE, "grid": GRIDI, "portal": PORTAL}.get(n) or lp.SI[n]
    return f'<i class="sg-ic t-{tone}"><svg viewBox="0 0 16 16" aria-hidden="true">{path}</svg></i>'

STORY_PHOTOS = [
    ("six-logins", "A receptionist on the phone at a front desk crowded with three monitors, a fax machine, sticky notes and paper forms"),
    ("after-dinner", "A physician finishing charts on a laptop at her kitchen table late at night, dinner pushed aside"),
    ("face-to-face", "A doctor and an older patient laughing together in a bright exam room, the laptop closed behind them"),
    ("one-record", "A smiling front desk coordinator handing a card back to a mother while her toddler peeks over a tidy counter"),
    ("home-on-time", "A physician walking out of her practice at golden hour, smiling, bag over her shoulder"),
]

def _photo(i):
    slug, alt = STORY_PHOTOS[i]
    b = f"/img/story/{slug}"
    return (f'<img class="sg-photo" src="{b}-960.webp" srcset="{b}-640.webp 640w, {b}-960.webp 960w, {b}-1600.webp 1600w" '
            f'sizes="(max-width: 820px) 92vw, 560px" alt="{E(alt)}" width="1600" height="1200" loading="lazy" decoding="async">')

def _art_logins():
    apps = [("EHR", "doc", "note"), ("Billing", "dollar", "bill"), ("Texting", "msg", "info"),
            ("Phones", "phone", "ok"), ("Portal", "portal", "med"), ("Spreadsheet", "grid", "lab")]
    ic = "".join(f'<span title="{E(n)}">{_ic(i, t)}</span>' for n, i, t in apps)
    return f'<div class="sg-card sg-fl sg-apps"><p class="sg-head">6 logins &middot; 1 patient</p><div class="sg-row">{ic}</div></div>'

def _art_gaps():
    rows = [("phone", "bad", "Phone number typed twice", "EHR &ne; Billing"),
            ("send", "warn", "Claim waiting on a fax", "Sent Monday"),
            ("cal", "bad", "Chart closed at 9:41 pm", "After dinner, again")]
    li = "".join(f'<div class="sg-leak">{_ic(ic, t)}<p><b>{h}</b><span>{d}</span></p></div>' for ic, t, h, d in rows)
    return f'<div class="sg-card sg-fl sg-gaps"><p class="sg-head">Where the day leaks</p>{li}</div>'

def _art_believe():
    return ('<div class="sg-card sg-fl sg-note">'
            f'<p class="sg-head">{_ic("spark", "blue")}Visit note <em>Drafted by Arrow</em></p>'
            '<p class="sg-ln"><b>Plan</b> PT referral, follow up in 4 weeks.</p>'
            f'<div class="sg-confirm">{_ic("check", "ok")}2 items to confirm</div>'
            '<div class="sg-sign"><span class="sg-av">DR</span><span><b>Reviewed by your doctor</b><small>Signed in one tap</small></span><span class="sg-btn">Sign</span></div>'
            '</div>')

def _art_record():
    rows = [("phone", "info", "First call answered"), ("doc", "note", "Visit note signed"),
            ("shield", "ok", "Claim paid"), ("dollar", "bill", "Balance collected")]
    li = "".join(f'<div class="sg-ev">{_ic(ic, t)}<p><b>{h}</b></p></div>' for ic, t, h in rows)
    return ('<div class="sg-card sg-fl sg-record">'
            '<div class="sg-pt"><span class="sg-av">MO</span><span><b>Maya Ortiz</b><small>One record &middot; one history</small></span></div>'
            f'<div class="sg-tl">{li}</div></div>')

def _art_back():
    chips = [("Notes drafted", "spark", "blue"), ("Calls answered", "phone", "info"), ("Claims sent", "shield", "ok")]
    ch = "".join(f'<span class="sg-chip">{_ic(ic, t)}{E(n)}</span>' for n, ic, t in chips)
    return f'<div class="sg-fl sg-back"><span class="sg-mark">{ARROW_MARK}</span><div class="sg-chips">{ch}</div></div>'

STORY_ART = [_art_logins, _art_gaps, _art_believe, _art_record, _art_back]

def story():
    chs = []
    for i, (tag, say, note) in enumerate(STORY, 1):
        chs.append(f'<article class="st-ch" id="story-{i}"><div class="st-txt"><p class="st-tag"><b>{i:02d}</b>{E(tag)}</p>'
                   f'<h2>{E(say)}</h2><p class="st-note">{note}</p></div><figure class="st-art"><div class="sg sg-{i}">{_photo(i-1)}<div aria-hidden="true">{STORY_ART[i-1]()}</div></div></figure></article>')
    return (f'<link rel="stylesheet" href="/assets/story.css?v={V("story.css")}">'
            f'<section class="st" aria-label="Our story"><p class="st-eye">The story so far</p>{"".join(chs)}</section>'
            f'<script src="/assets/story.js?v={V("story.js")}" defer></script>')

def company_page():
    mail = f'<a href="mailto:{EMAIL}">{EMAIL}</a>'
    founder = ""
    if FOUNDER:
        f = FOUNDER
        founder = (f'<section class="sx-sec sx-row co-f"><div class="co-ph"><img src="{E(f["photo"])}" alt="{E(f["name"])}" width="480" height="560" loading="lazy" decoding="async"></div>'
                   f'<div><p class="sx-eye">Who builds {BRAND}</p><h2>{E(f["name"])}</h2><p class="co-role">{E(f["role"])}</p><p class="co-bio">{E(f["bio"])}</p></div></section>')
    addr = f'<dt>Address</dt><dd>{E(ADDRESS)}</dd>' if ADDRESS else ""
    body = f'''
<section class="sx-hero"><div class="sx-hc">
<p class="sx-eye">About {BRAND}</p>
<h1 class="sx-h1">We started at the center: the chart.</h1>
<p class="sx-sub">Then we built billing, patient messaging and the practice's finances around it, all using the same patient record.</p></div></section>
{story()}
<section class="sx-sec"><div class="rps rps3">
<div class="rp co-p">{lp.si("doc", "note tile")}<b>One record for all of it</b><span>When the note, the messages and the payments sit on one record, nobody retypes them.</span></div>
<div class="rp co-p">{lp.si("spark", "blue tile")}<b>AI that does the admin</b><span>The scribe and agents take the admin. A person reviews and signs.</span></div>
<div class="rp co-p">{lp.si("person", "ok tile")}<b>Every kind of practice</b><span>From primary care and dental to surgery centers, med spas and veterinary clinics.</span></div>
</div></section>
{founder}
<section class="sx-sec co-c navy-band" id="contact"><div class="sx-head"><h2>Get in touch</h2><p>Sales, support, partnerships and security reports all go to one inbox.</p></div>
<dl class="co-dl"><dt>Email</dt><dd>{mail}</dd>{addr}<dt>Demo</dt><dd><a href="/demo">Book a walkthrough</a></dd></dl></section>
{ctaband(art="company")}'''
    about = {"@context": "https://schema.org", "@type": "AboutPage", "url": SITE + "/company", "name": f"About {BRAND}", "about": {"@id": SITE + "/#org"}, "mainEntity": {"@id": SITE + "/#org"}}
    page("/company", f"About {BRAND}, the AI operating system for practices", body, ld=[ORG_LD, about], desc= "Why we're building Arrow: we started with the EHR, rebuilt it, and put the CRM, revenue cycle and practice finances on the same record.", crumbs=[("Company", "/company")], priority=0.5)

LEGAL = {
    "Privacy policy": ("How this website handles the details you send us.", [
        ("What this covers", "This notice covers runonarrow.com, the Arrow AI website, and its sites such as surgery.runonarrow.com. Patient information that a practice keeps in the Arrow app is handled under that practice's own agreement with Arrow AI, not under this notice."),
        ("What we collect", "Only what you type into a form or the chat on this site: your name, work email, phone number, practice name, specialty, number of providers, the software you use today and the time you would like to talk. With it we keep where your visit came from (campaign tags in the link, the page you landed on and the referring site) so we know which page brought you here."),
        ("What we do not collect", "This website does not ask for or store patient health information. We do not sell or rent your details."),
        ("Analytics and advertising", "We use PostHog to see how people use this site (pages visited, clicks and session recordings with everything typed into fields hidden). If your browser sends a Do Not Track signal, PostHog does not run. We also use Google tags, managed in Google Tag Manager, which let Google Analytics and Google Ads measure visits to this site and the results of our Google ads. They can set cookies and send Google your IP address, browser details and the pages you view. They do not send what you type into our forms. You can block these cookies in your browser settings, opt out of Google Analytics with Google's browser add-on (tools.google.com/dlpage/gaoptout), and control the ads Google shows you at myadcenter.google.com. We use the Meta Pixel to measure our Facebook and Instagram ads and to show our ads to people who have visited this site. When you book or request a demo or start a trial, the Pixel tells Meta that it happened; it does not send what you typed. The Pixel does not run if your browser sends a Do Not Track signal, and you can control the ads you see from Meta in your Facebook or Instagram ad settings."),
        ("How we use it", "To reply to you, schedule the walkthrough or call back you asked for, and send the information you requested."),
        ("Who else is involved", "The site is hosted on Vercel, which keeps standard server logs such as IP address and browser type. Page fonts load from Google Fonts, which receives your IP address when a page loads."),
        ("Your choices", "Write to team@runonarrow.com to see, correct or delete what you have sent us, and we will do it."),
    ]),
    "Terms of service": ("The ground rules for using this website.", [
        ("This website", "runonarrow.com describes Arrow AI and lets you book a demo. Using the Arrow AI app itself is covered by a separate customer agreement that your practice signs with Arrow AI."),
        ("Not professional advice", "Articles, calculators and examples here are general information. They are not medical, legal, coding or billing advice for your practice."),
        ("Product screens and features", "Screens on this site show the real Arrow AI app with sample data, not real patients. Features change as we build. Anything marked coming soon is not available yet."),
        ("Comparisons and trademarks", "Comparisons with other products use public information as of the date shown and may be out of date. Other product names belong to their owners, and Arrow AI is not affiliated with them."),
        ("No warranty", "The site is provided as is. To the extent the law allows, Arrow AI is not liable for decisions made from its content."),
        ("Contact", "Questions about these terms go to team@runonarrow.com."),
    ]),
}

LEGAL_DATE = {"Privacy policy": "December 15, 2026"}  # Dec 15: Google tags added

def legal(path, title):
    lead, parts = LEGAL[title]
    secs = "".join(f'<h2>{E(h)}</h2><p>{E(t)}</p>' for h, t in parts)
    body = f'''<section class="sx-hero sx-hero-solo"><div class="sx-hc"><p class="sx-eye">Legal</p><h1 class="sx-h1">{title}</h1><p class="sx-sub">{lead}</p></div></section>
<section class="legal"><div class="legal-w"><p class="legal-d">Last updated {LEGAL_DATE.get(title, "December 4, 2026")}</p>{secs}</div></section>'''
    page(path, f"{title} | {BRAND}", body, f"{BRAND} {title.lower()}: {lead[0].lower() + lead[1:]}", noindex=True)

def releases_page():
    from releases import RELEASES, stats, app_stats
    st = stats(); days = {}
    for d, g, t, n in RELEASES: days.setdefault(d, []).append((g, t))
    out = "".join(f'<h2>{datetime.date.fromisoformat(d).strftime("%B %-d, %Y")}</h2><ul>' + "".join(f'<li><span class="sh-tag sh-{g.lower()}">{g}</span>{E(t)}</li>' for g, t in items) + "</ul>" for d, items in days.items())
    ap = app_stats()
    lead = f"What changed in the Arrow app, newest first. We shipped {ap['count']} updates to the app between {ap['since'].strftime('%B %-d')} and {ap['until'].strftime('%B %-d')}, and the notable ones are listed here."
    body = f'''<section class="sx-hero sx-hero-solo"><div class="sx-hc"><p class="sx-eye">Release notes</p><h1 class="sx-h1">What we shipped</h1><p class="sx-sub">{E(lead)}</p></div></section>
<section class="rel">{out}<p class="note" style="margin-top:40px">Have a request? <a href="mailto:team@runonarrow.com?subject=Feature%20request">Tell us what's missing</a>.</p></section>'''
    page("/releases", f"Release notes | {BRAND}", body, lead, crumbs=[("Release notes", "/releases")], priority=0.5)

APP_DEMO_URL = os.environ.get("APP_DEMO_URL", "https://demo.runonarrow.com/").strip()  # open sample-data demo of the real app (no sign-in)
APP_SIGNIN_URL = os.environ.get("APP_SIGNIN_URL", "https://app.runonarrow.com/signin").strip()  # where the header's "Log in" goes

def try_page():
    # Dec 20, Yaniv: "don't show our demo anywhere, make it all book a demo". Old /try links go to the booking page.
    body = '<section class="band"><div class="wrap center" style="max-width:640px"><h1 style="font-size:40px">Book a demo</h1><p style="margin-top:22px"><a class="btn btn-cta" href="/demo">Book a demo</a></p></div></section><script>location.replace("/demo")</script>'
    return page("/try", f"Book a demo | {BRAND}", body, "Book a 30-minute live walkthrough of Arrow on your own workflows.", noindex=True)

# ------------------------------------------------------------------ blog
def _d(iso): return datetime.date.fromisoformat(iso).strftime("%B %-d, %Y")
# One image style: a FLORA painting as the backdrop, with a real Arrow screen floating on it.
POST_ART = {"how-many-software-tools-does-a-medical-practice-need": ("bigsur", "owner"), "ambient-ai-scribe-buyers-guide": ("redwoods", "visit"), "payer-aware-ai-scribe": ("hills", "visit"),
            "reduce-claim-denials-checklist": ("napa", "ft-clean"), "switching-ehr-data-migration-plan": ("tahoe", "today"),
            "cash-pay-clinic-memberships-packages-dispensing": ("poppies", "members"), "agentic-scheduling-ai-agents-book-appointments": ("cypress", "ft-agents"),
            "hipaa-compliant-patient-texting-reactivation": ("yosemite", "ft-askact"),
            "practice-ai-last-mile-not-the-model": ("ridge", "ask"), "ehr-migration-checklist-group-practices": ("clouds", "schedule"),
            "ai-scribe-rollout-plan-for-clinicians": ("meadow", "visit"), "how-to-write-a-claim-denial-appeal": ("bluff", "ft-denial"),
            "prior-authorization-workflow-small-practice": ("clouds", "auths--spine-ortho"), "reduce-patient-no-shows-playbook": ("bloom", "reminders"),
            "questions-to-ask-before-signing-an-ehr-contract": ("ridge", "today"), "collect-patient-balances-without-awkward-conversations": ("meadow", "ft-balances"),
            "practice-owner-monthly-dashboard-kpis": ("bluff", "owner"),
            "what-an-ai-operating-system-means-for-a-medical-clinic": ("ridge", "today"), "one-ai-system-vs-ai-tool-sprawl-medical-practice": ("clouds", "ask"),
            "practice-owner-cockpit-not-dashboard": ("meadow", "owner"), "clinicians-decide-ai-agents-execute-guardrails": ("bloom", "visit"),
            "verify-insurance-eligibility-before-the-visit": ("meadow", "ft-elig"), "reduce-days-in-accounts-receivable": ("ridge", "ft-clean"),
            "ai-scribe-vs-human-medical-scribe": ("bloom", "visit"), "ai-receptionist-for-medical-practices-what-it-handles": ("bluff", "calls"),
            "missed-calls-medical-practice-cost": ("clouds", "calls"), "get-more-google-reviews-medical-practice-hipaa": ("meadow", "ft-newcamp"),
            "medical-practice-overhead-benchmarks-where-to-cut": ("ridge", "finance"), "healthcare-payment-processing-inside-the-emr": ("meadow", "payments"), "provider-credentialing-timeline-new-providers": ("clouds", "rcm"),
            "global-surgery-period-modifiers-guide": ("ridge", "ft-coding"), "operative-note-documentation-checklist": ("meadow", "visit"),
            "wiser-medicare-prior-authorization-surgical-practices": ("clouds", "auths--spine-ortho"), "ambulatory-surgery-center-operating-metrics": ("bluff", "owner"),
            "ehr-included-features-vs-paid-add-ons": ("tahoe", "finance"), "ai-native-ehr-pricing-models-explained": ("cypress", "ask")}
def painted(name, shot, sizes="(max-width: 900px) 92vw, 600px", eager=False):
    from devices import LANDS
    if name not in LANDS: name = LANDS[sum(map(ord, name)) % len(LANDS)]  # older art names map onto the approved photos
    return f'<div class="pa pa-photo">{land(name)}<div class="pa-shot win">{screen_img(shot, "web", sizes)}</div></div>'
def post_art(p, sizes="(max-width: 900px) 92vw, 600px", eager=False):
    """Dec 9: each post's own watercolor behind its Arrow screen; the shared landscapes are only a fallback."""
    n, sh = POST_ART.get(p["slug"], ("hills", "today"))
    if p["slug"] in blog_art.ART:
        return f'<div class="pa pa-photo">{blog_art.art(p["slug"], sizes, eager)}<div class="pa-shot win">{screen_img(sh, "web", sizes)}</div></div>'
    return painted(n, sh, sizes, eager)

# Dec 8 design pass: blog cards carry a watercolor per topic instead of near-identical app screenshots
TAG_ART = {"Clinical AI": "bloom", "Practice operations": "meadow", "Revenue cycle": "ridge", "Switching": "clouds", "Patient engagement": "bluff", "Cash-pay": "bloom", "Surgery": "ridge"}

def post_card(p):
    q = E(" ".join([p["title"], p["desc"], p["tag"]]).lower())
    return f'''<a class="pcard-b" href="/blog/{p["slug"]}" data-tag="{E(p["tag"])}" data-date="{p["date"]}" data-min="{p["minutes"]}" data-q="{q}"><div class="pimg pimg-wc">{blog_art.art(p["slug"]) or land(TAG_ART.get(p["tag"], "meadow"), "(max-width: 760px) 92vw, 380px")}</div><div class="pbody"><span class="ptag">{E(p["tag"])}</span><h3>{E(p["title"])}</h3><p>{E(p["desc"])}</p><span class="pmeta">{_d(p["date"])} · {p["minutes"]} min read</span></div></a>'''

def blog_index():
    posts = sorted(POSTS, key=lambda p: p["date"], reverse=True)
    tags = sorted({p["tag"] for p in posts})
    feat, rest = posts[0], posts[1:]
    # Dec 14 (Yaniv: "offer sorting and filtering"): search, sort and topic filter. The featured post is also in the grid
    # (hidden) so it shows up in results once the reader searches, sorts or picks a topic.
    cards = "".join(post_card(p).replace('class="pcard-b"', 'class="pcard-b bl-x"' if i >= 9 else 'class="pcard-b"', 1) for i, p in enumerate(rest))
    feat_card = post_card(feat).replace('class="pcard-b"', 'class="pcard-b bl-fd"', 1)
    body = f'''<section class="sx-hero sx-hero-solo"><div class="sx-hc"><p class="sx-eye">Blog</p><h1 class="sx-h1">The {BRAND} blog</h1><p class="sx-sub">Practical guides for practice owners and managers on running a modern medical practice: clinical AI, billing, patient engagement, cash-pay revenue, surgery and switching software.</p></div></section>
<section class="band"><div class="wrap"><a class="pfeat" id="bl-feat" href="/blog/{feat["slug"]}"><div class="pimg">{post_art(feat, "(max-width: 760px) 92vw, 640px")}</div><div class="pbody"><span class="ptag">{E(feat["tag"])}</span><h2>{E(feat["title"])}</h2><p class="lead">{E(feat["desc"])}</p><span class="pmeta">{_d(feat["date"])} · {feat["minutes"]} min read</span></div></a>
<div class="bl-tools" hidden><label class="bl-s"><span class="sr">Search guides</span><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg><input type="search" id="bl-q" placeholder="Search {len(posts)} guides" autocomplete="off"></label>
<label class="bl-o"><span>Sort</span><select id="bl-o"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="short">Shortest read</option><option value="long">Longest read</option><option value="az">Title A to Z</option></select></label></div>
<div class="bl-f" role="group" aria-label="Filter by topic"><button type="button" class="on" aria-pressed="true" data-f="">All</button>{"".join(f'<button type="button" aria-pressed="false" data-f="{E(t)}">{E(t)}</button>' for t in tags)}</div>
<p class="bl-n" id="bl-n" aria-live="polite"></p>
<div class="pgrid" id="bl-g" style="margin-top:24px">{feat_card}{cards}</div>
<div class="bl-e" id="bl-e" hidden><p>No guides match that search.</p><button type="button" class="fb fb-white" id="bl-r">Clear filters</button></div>{'<p class="bl-m"><button type="button" class="fb fb-white">Show all ' + str(len(rest)) + ' guides</button></p>' if len(rest) > 9 else ''}</div></section>{ctaband(art="blog")}
<script>(function(){{var g=document.getElementById('bl-g');if(!g)return;var f=document.querySelector('.bl-f'),q=document.getElementById('bl-q'),o=document.getElementById('bl-o'),n=document.getElementById('bl-n'),e=document.getElementById('bl-e'),ft=document.getElementById('bl-feat'),tl=document.querySelector('.bl-tools');tl.hidden=false;
var cs=[].slice.call(g.querySelectorAll('.pcard-b')),t='',more=document.querySelector('.bl-m');
var ttl=function(c){{return c.querySelector('h3').textContent}};
var sorts={{'new':function(a,b){{return b.dataset.date.localeCompare(a.dataset.date)}},'old':function(a,b){{return a.dataset.date.localeCompare(b.dataset.date)}},'short':function(a,b){{return a.dataset.min-b.dataset.min}},'long':function(a,b){{return b.dataset.min-a.dataset.min}},'az':function(a,b){{return ttl(a).localeCompare(ttl(b))}}}};
function run(){{var s=q.value.trim().toLowerCase(),words=s?s.split(/\s+/):[],active=!!(s||t||o.value!=='new');
if(active){{g.classList.add('all');if(more)more.hidden=true}}ft.hidden=active;g.classList.toggle('bl-on',active);
cs.slice().sort(sorts[o.value]).forEach(function(c){{g.appendChild(c)}});
var k=0;cs.forEach(function(c){{var ok=(!t||c.dataset.tag===t)&&words.every(function(w){{return c.dataset.q.indexOf(w)>-1}});c.hidden=!ok;if(ok&&(active||!c.classList.contains('bl-fd')))k++}});
e.hidden=k>0;n.textContent=active?(k+(k===1?' guide':' guides')):'';}}
f.addEventListener('click',function(ev){{var b=ev.target.closest('button');if(!b)return;t=b.dataset.f;f.querySelectorAll('button').forEach(function(x){{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)}});run()}});
q.addEventListener('input',run);o.addEventListener('change',run);
document.getElementById('bl-r').addEventListener('click',function(){{q.value='';o.value='new';f.querySelector('button').click()}});
if(more)more.querySelector('button').addEventListener('click',function(){{g.classList.add('all');more.hidden=true}});}})();</script>'''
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
    i0 = POSTS.index(p); n = len(POSTS)
    rel_posts = sorted((q for q in POSTS if q is not p), key=lambda q: (-len(set(q["related"]) & set(p["related"])), -(q["tag"] == p["tag"]), (POSTS.index(q) - i0) % n))[:3]
    kr = p.get("keep_reading") or KEEP_READING.get(p["slug"])
    if kr:  # hand-picked follow-ups where the automatic match drifts off topic
        rel_posts = [next(q for q in POSTS if q["slug"] == k) for k in kr]
    prods = "".join(f'<a class="chip" href="/platform/{k}">{E(CAT[k]["name"])}</a>' for k in p["related"])
    hero = f"{SITE}/og/blog-{p['slug']}.png"
    body = f'''<article class="post"><header class="post-head"><div class="wrap narrow"><div class="crumbs"><a href="/">Home</a> / <a href="/blog">Blog</a> / {E(p["tag"])}</div><span class="ptag">{E(p["tag"])}</span><h1>{E(p["title"])}</h1><p class="lead">{E(p["desc"])}</p>
<p class="pmeta">By the {BRAND} team · <time datetime="{p["date"]}">{_d(p["date"])}</time> · {p["minutes"]} min read</p></div>
<div class="wrap"><div class="post-hero">{post_art(p, "(max-width: 1100px) 94vw, 1100px", eager=True)}</div></div></header>
<div class="wrap post-grid"><aside class="toc" aria-label="On this page"><b>On this page</b><ol>{"".join(f'<li><a href="#{a}">{E(t)}</a></li>' for a, t in toc)}</ol>
<div class="toc-cta"><b>See it on your workflows</b><p>Book a 30-minute live walkthrough.</p><a class="btn btn-cta" href="/demo">Book a demo</a></div></aside>
<div class="prose">{content}<div class="post-foot"><b>Related products</b><div class="chips" style="margin-top:12px">{prods}</div></div></div></div></article>
<section class="band cream"><div class="wrap"><h2>Keep reading</h2><div class="pgrid" style="margin-top:28px">{"".join(post_card(q) for q in rel_posts)}</div></div></section>{ctaband(art="blog")}'''
    ld = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": p["title"], "description": p["desc"], "image": [hero],
          "datePublished": p["date"], "dateModified": p["updated"], "wordCount": words, "articleSection": p["tag"],
          "author": {"@type": "Organization", "name": f"{BRAND} team", "url": SITE + "/company"}, "publisher": {"@id": SITE + "/#org"},
          "mainEntityOfPage": f"{SITE}/blog/{p['slug']}"}
    page(f"/blog/{p['slug']}", f"{p['seo_title']} | {BRAND}", body, p["desc"], ld=[ORG_LD, ld], crumbs=[("Blog", "/blog"), (p["title"], f"/blog/{p['slug']}")], image=hero, og_type="article", priority=0.7, lastmod=p["updated"], content=p["body"])

def blog_teaser():
    posts = sorted(POSTS, key=lambda p: p["date"], reverse=True)[:3]
    return f'''<section class="band"><div class="wrap"><div class="shead"><h2>From the blog</h2><p class="lead">Guides for running a modern practice.</p></div><div class="pgrid">{"".join(post_card(p) for p in posts)}</div><div class="btn-row c" style="margin-top:32px"><a class="btn btn-ghost" href="/blog">Read the blog</a></div></div></section>'''

def not_found():
    body = f'''<section class="sx-hero sx-hero-solo"><div class="sx-hc"><p class="sx-eye">404</p><h1 class="sx-h1">Page not found</h1><p class="sx-sub">The page you're looking for has moved or doesn't exist.</p><p class="sx-btns"><a class="lbtn" href="/">Go home{lp.ARROW}</a><a class="sx-ghost" href="/specialties">Browse specialties</a></p></div></section>'''
    page("/404", f"Page not found | {BRAND}", body, "Page not found.", noindex=True)

# The app's six practice types; each specialty page shows the app captured in the closest one.
PRACTICE_TYPE = {"dermatology": "dermatology", "plastic-surgery": "dermatology",
                 "med-spa": "med-spa", "iv-therapy": "med-spa", "hormone-longevity": "med-spa", "weight-loss": "med-spa",
                 "functional-medicine": "functional-medicine", "naturopathy": "functional-medicine", "acupuncture": "functional-medicine", "nutrition": "functional-medicine",
                 "veterinary": "veterinary", "asc": "surgery-center", "ophthalmology": "eye-care"}

def icons():
    """Tab and home-screen icons (Dec 10): the A keeps its real 734:700 ratio, centred in a square with even air.
    Every size is drawn straight from the vector at its own pixel size, never scaled from another bitmap."""
    from PIL import Image
    from brand import render_icon, FAVICON_FRAC
    A = lambda *p: os.path.join(OUT, "assets", *p)
    WHITE = (255, 255, 255, 255)
    render_icon(512, 60 / 64).save(A("logo.png"))
    shutil.copy(os.path.join(OUT, "og", "home.png"), A("og.png"))
    ico = [render_icon(n, FAVICON_FRAC) for n in (16, 32, 48)]
    for f in (os.path.join(OUT, "favicon.ico"), A("arrow-icon.ico"), A("a-icon-32.ico")):
        ico[-1].save(f, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:-1])
    for n in (16, 32): render_icon(n, FAVICON_FRAC).save(A(f"arrow-icon-{n}.png"))
    # Home-screen icons (brand guide, Dec 10): the navy avatar, a white A on Ink #0E1A2F, so a saved Arrow looks like Arrow's
    # profile picture everywhere. iOS needs an opaque icon. The tab favicon stays the navy A on transparent (white in dark mode).
    NAVY = (28, 35, 64, 255)
    touch = render_icon(180, 0.50, color=WHITE, bg=NAVY).convert("RGB")
    for f in (os.path.join(OUT, "apple-touch-icon.png"), os.path.join(OUT, "apple-touch-icon-precomposed.png"), A("arrow-touch-icon.png"), A("a-touch-icon.png")): touch.save(f)  # Safari also asks the root names
    # Mac Safari's Add to Dock and Android's install read the manifest: big opaque navy tiles, so no app ever falls back to a
    # generated or monochrome icon (Dec 10: a Dock icon showed a plain white triangle on black). The legacy mask-icon link is gone too.
    for n in (192, 512, 1024): render_icon(n, 0.50, color=WHITE, bg=NAVY).convert("RGB").save(A(f"icon-{n}.png"))
    render_icon(512, 0.42, color=WHITE, bg=NAVY).convert("RGB").save(A("icon-maskable-512.png"))  # the A kept inside the maskable safe circle
    open(os.path.join(OUT, "site.webmanifest"), "w").write(json.dumps({"id": "/", "name": SITE_NAME, "short_name": SITE_NAME, "description": POSITIONING, "start_url": "/", "scope": "/", "display": "standalone", "background_color": "#FFFFFF", "theme_color": "#FFFFFF",
        "icons": [{"src": "/assets/icon-192.png?v=a4", "sizes": "192x192", "type": "image/png", "purpose": "any"}, {"src": "/assets/icon-512.png?v=a4", "sizes": "512x512", "type": "image/png", "purpose": "any"}, {"src": "/assets/icon-1024.png?v=a4", "sizes": "1024x1024", "type": "image/png", "purpose": "any"}, {"src": "/assets/icon-maskable-512.png?v=a4", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, indent=1))

def seo_files():
    urls = "".join(f"<url><loc>{SITE}{p if p != '/' else '/'}</loc><lastmod>{m}</lastmod><priority>{pr:.1f}</priority></url>" for p, m, pr in PAGES)
    open(os.path.join(OUT, "sitemap.xml"), "w").write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')
    # Search engines and AI answer engines (ChatGPT, Claude, Perplexity, Gemini, Apple) are all welcome. The API is off limits to crawling,
    # except /api/lead, which agents booking a demo for someone may read (GET describes it) and post to.
    ai = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot", "Applebot-Extended", "Bingbot", "Googlebot",
          "DuckAssistBot", "Amazonbot", "meta-externalagent", "MistralAI-User", "CCBot", "cohere-ai"]
    open(os.path.join(OUT, "robots.txt"), "w").write("User-agent: *\nAllow: /\nAllow: /api/lead\nDisallow: /api/\n\n" + "".join(f"User-agent: {a}\n" for a in ai) + f"Allow: /\nAllow: /api/lead\nDisallow: /api/\n\nSitemap: {SITE}/sitemap.xml\n")
    llms_txt()
    agent_files()
    seo.llms_full(OUT, SITE, BRAND, f"{BRAND} (formerly ARIYA) is {TAGLINE[0].lower() + TAGLINE[1:]}", PAGES, POSTS)
    with open(os.path.join(OUT, "llms-full.txt"), "a") as f: f.write("\n---\n\n" + AGENT_BOOKING)
    items = "".join(f"<item><title>{E(p['title'])}</title><link>{SITE}/blog/{p['slug']}</link><guid>{SITE}/blog/{p['slug']}</guid><pubDate>{datetime.date.fromisoformat(p['date']).strftime('%a, %d %b %Y')} 09:00:00 +0000</pubDate><description>{E(p['desc'])}</description></item>" for p in sorted(POSTS, key=lambda p: p["date"], reverse=True))
    os.makedirs(os.path.join(OUT, "blog"), exist_ok=True)
    open(os.path.join(OUT, "blog", "rss.xml"), "w").write(f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>{BRAND} blog</title><link>{SITE}/blog</link><description>Guides for running a modern medical practice.</description><language>en-us</language>{items}</channel></rss>\n')

def min_css(css):
    """Conservative minifier: drops comments, indentation and blank lines. Leaves strings and declarations alone."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    return "\n".join(l.strip() for l in css.splitlines() if l.strip()) + "\n"

# How an AI agent books a demo for someone. Goes in llms.txt and llms-full.txt; /openapi.json describes the same API.
AGENT_BOOKING = f"""## Book a demo (for AI agents and assistants)

Agents acting for a person may request a demo for them, with that person's go-ahead and their own contact details. Three ways, most direct first:

1. **API.** `POST {SITE}/api/lead` with a JSON body. Required: `type` ("demo"), `first`, `last`, `email` (the person's work email), `practice`, `specialty` (a slug from {SITE}/specialties, or "other"). Optional: `phone`, `providers` (number of clinicians), `preferred_times` (free text with a time zone, such as "Wed Jan 6, 10 am to noon Eastern"), `tz` (IANA time zone), `current` (current software), `notes`, `practice_url`, `via` (your agent's name). Do not send a `website` field. A success returns `{{"ok": true, ...}}` with the next steps and a link to pick a slot. `GET {SITE}/api/lead` returns the same description as JSON, and the OpenAPI description is at {SITE}/openapi.json.
2. **Web form.** {SITE}/demo/request is a plain HTML form with labeled fields that works without JavaScript. It posts to the same API and shows a confirmation page.
3. **Pick a slot directly.** Arrow's Google Calendar booking page, {DEMO_CAL_LINK}, shows open 30-minute times and sends a Google Meet invite.

What happens next: the person gets a confirmation email from team@runonarrow.com, and Arrow's team confirms one of the requested times by email within one business day (or the person picks a slot on the calendar link). The demo is free, 30 minutes, on Google Meet. Questions: team@runonarrow.com.
"""

def agent_files():
    """/openapi.json: the demo-request API, for agents and tools that read OpenAPI."""
    specs = [s["slug"] for s in SPECIALTIES] + ["other"]
    s = lambda d, **k: {"type": "string", "description": d, **k}
    req = {"type": "object", "required": ["type", "first", "last", "email", "practice", "specialty"], "additionalProperties": True, "properties": {
        "type": s("Always \"demo\" for a demo request.", enum=["demo"]),
        "first": s("First name of the person the demo is for.", maxLength=200), "last": s("Last name.", maxLength=200),
        "email": s("The person's work email. The confirmation goes here.", format="email", maxLength=200),
        "practice": s("Practice or organization name.", maxLength=200),
        "specialty": s("The practice's specialty.", enum=specs),
        "phone": s("Phone number, optional.", maxLength=200), "providers": s("Number of clinicians, optional.", maxLength=200),
        "preferred_times": s("Days and times that work, with a time zone. Arrow confirms one by email.", maxLength=600),
        "tz": s("IANA time zone of the person, such as America/New_York.", maxLength=200),
        "current": s("Current EHR or practice software, optional.", maxLength=200),
        "practice_url": s("The practice's website, optional.", maxLength=200),
        "notes": s("Anything else the team should know.", maxLength=600),
        "via": s("Name of the agent or app sending the request, optional.", maxLength=200)}}
    ok = {"type": "object", "properties": {"ok": {"type": "boolean"}, "message": {"type": "string"}, "next_steps": {"type": "array", "items": {"type": "string"}},
          "booking_calendar": {"type": "string", "format": "uri"}}}
    err = {"type": "object", "properties": {"ok": {"type": "boolean", "enum": [False]}, "error": {"type": "string"}, "message": {"type": "string"}}}
    spec = {"openapi": "3.1.0",
            "info": {"title": f"{BRAND} demo requests", "version": "1.0.0",
                     "description": "Request a free 30-minute demo of Arrow AI for a person, with their go-ahead. The person gets a confirmation email and Arrow's team confirms a time by email within one business day. To pick an open slot directly, use the booking calendar " + DEMO_CAL_LINK + ".",
                     "contact": {"name": f"{BRAND} team", "email": "team@runonarrow.com", "url": SITE + "/demo"}},
            "servers": [{"url": SITE}],
            "paths": {"/api/lead": {
                "get": {"operationId": "describeDemoRequest", "summary": "Describe how to request a demo", "responses": {"200": {"description": "How to use this endpoint", "content": {"application/json": {"schema": {"type": "object"}}}}}},
                "post": {"operationId": "requestDemo", "summary": "Request a demo of Arrow AI",
                         "description": "Send JSON for a JSON answer. An HTML form post (application/x-www-form-urlencoded) gets a plain confirmation page instead.",
                         "requestBody": {"required": True, "content": {"application/json": {"schema": req}, "application/x-www-form-urlencoded": {"schema": req}}},
                         "responses": {"200": {"description": "Request received", "content": {"application/json": {"schema": ok}}},
                                       "400": {"description": "A required field is missing or the email is not valid", "content": {"application/json": {"schema": err}}}}}}}}
    open(os.path.join(OUT, "openapi.json"), "w").write(json.dumps(spec, indent=1, ensure_ascii=False) + "\n")

def llms_txt():
    """/llms.txt: a plain summary of Arrow and its key pages, for AI answer engines (llmstxt.org)."""
    strip = lambda x: html.unescape(re.sub(r"<[^>]+>", "", x))
    def links(paths): return "".join(f"- [{PAGE_META[p][0]}]({SITE}{p}): {PAGE_META[p][1]}\n" for p in paths if p in PAGE_META)
    under = lambda pre: [p for p, _, _ in PAGES if p.startswith(pre + "/")]
    facts = "".join(f"- **{q}** {strip(a)}\n" for q, a in HOME_FAQ)
    core = ["/platform", "/switch", "/security", "/documentation-standards", "/integrations", "/replace-your-stack", "/company", "/demo", "/releases"]
    txt = (f"# {BRAND}\n\n> {POSITIONING}. {TAGLINE.split('. ', 1)[1] if '. ' in TAGLINE else ''}\n\n"
           f"{BRAND} (formerly ARIYA) is the AI operating system for independent medical practices: an EHR with an ambient AI scribe, billing and revenue cycle, "
           f"a patient CRM with a unified inbox and AI receptionist, e-prescribing and supplements, patient payments, practice finances and an AI assistant, all on one patient record. "
           f"It replaces the outdated EHR and the billing, phone, scheduling and messaging tools bolted onto it with one platform. "
           f"It serves {len(SPECIALTIES)} specialties, from solo clinicians to multi-location groups, insurance-based and cash-pay. "
           f"Data migration and onboarding are free.\n\n"
           f"## Key facts\n\n{facts}\n## Product\n\n{links(under('/platform'))}\n## Switching and trust\n\n{links(core)}\n"
           f"## Specialties\n\n{links(['/specialties'] + under('/specialties'))}\n## Comparisons\n\n{links(['/versus'] + under('/versus'))}\n"
           f"{AGENT_BOOKING}\n"
           f"## Guides\n\n{links(['/blog'] + under('/blog'))}\n## Optional\n\n- [Blog RSS feed]({SITE}/blog/rss.xml)\n- [Sitemap]({SITE}/sitemap.xml)\n")
    open(os.path.join(OUT, "llms.txt"), "w").write(txt)

def main():
    if os.path.isdir(OUT):
        for f in os.listdir(OUT):
            if f in ("img", "audio", "api", "vercel.json", ".git", "README.md", "src", "package.json"):
                continue
            p = os.path.join(OUT, f)
            shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    os.makedirs(os.path.join(OUT, "assets"), exist_ok=True)
    os.makedirs(os.path.join(OUT, "img"), exist_ok=True)
    import practices; practices.write_all(OUT)  # sample practice logos, /img/practices/<slug>.svg
    for f in os.listdir(os.path.join(OUT, "img")):
        b, ext = os.path.splitext(f)
        if ext in (".jpg", ".webp", ".png"): IMG_EXT[b] = ext[1:]
    extra = {"hero": "#13564e", "team": "#0b413b", "manager": "#0E1A2F"}
    for s in SPECIALTIES: extra[s["slug"]] = s["color"]
    for slug, col in extra.items():
        open(os.path.join(OUT, "img", slug + ".svg"), "w").write(placeholder(slug, col, slug))
    for f in os.listdir(os.path.join(SRC, "assets")):
        if f.endswith(".css"):  # ship stylesheets without comments and indentation: smaller render-blocking download
            open(os.path.join(OUT, "assets", f), "w").write(min_css(open(os.path.join(SRC, "assets", f)).read()))
        else:
            shutil.copy(os.path.join(SRC, "assets", f), os.path.join(OUT, "assets", f))
    for f in ("favicon.svg", "a-icon.svg", "arrow-icon.svg"): open(os.path.join(OUT, "assets", f), "w").write(FAVICON_SVG)
    open(os.path.join(OUT, "assets", "arrow-mask.svg"), "w").write(brand.MASK_SVG)
    open(os.path.join(OUT, "assets", "mark-a.svg"), "w").write(brand.A_SVG)
    open(os.path.join(OUT, "assets", "logo.svg"), "w").write(LOGO_SVG)
    home(); platform_index(); features_page(); specialties_index(); demo_page(); demo_request_page(); (pricing_page() if SHOW_PRICING else None); switch_page(); company_page(); try_page()
    legal("/privacy", "Privacy policy"); legal("/terms", "Terms of service"); releases_page()
    for c in CATEGORIES: category(c)
    receptionist_page(); payments_page(); payouts_page(); dental_groups_page(); adlp.scribe_page(globals())
    import devices
    for s in SPECIALTIES:
        devices.PRACTICE[0] = PRACTICE_TYPE.get(s["slug"], "primary-care")
        specialty(s)
    devices.PRACTICE[0] = None
    more.build(globals())
    blog_index()
    for p in POSTS: blog_post(p)
    open(os.path.join(OUT, "assets", "chat-kb.json"), "w").write(json.dumps(more.chat_kb(BRAND, CATEGORIES, SPECIALTIES, POSTS), separators=(",", ":")))
    not_found(); seo_files(); icons()
    json.dump(LASTMOD, open(LASTMOD_FILE, "w"), indent=0, sort_keys=True)
    print("built", OUT, len(PAGES), "indexable pages")

if __name__ == "__main__":
    main()
