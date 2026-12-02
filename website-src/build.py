"""Static site generator for the ARIYA marketing site.
Usage: python3 build.py OUT_DIR
"""
import html, os, shutil, sys
from content import BRAND, HEADLINE, KICKER, SUBHEAD, OFFERS, CATEGORIES, SPECIALTIES, GROUPS
import ui

OUT = sys.argv[1] if len(sys.argv) > 1 else "dist"
SRC = os.path.dirname(os.path.abspath(__file__))
E = html.escape
CAT = {c["slug"]: c for c in CATEGORIES}
DOT = {"ehr": ("var(--mint2)", "var(--teal)", "EH"), "rcm": ("var(--peri2)", "#4544b8", "$"), "crm": ("var(--blush)", "var(--plum)", "CR"),
       "dispensing": ("#f3ead8", "#7a5a1e", "RX"), "ops-finance": ("#e6efe1", "#3d6b2f", "OP"), "ai-assistant": ("var(--ink)", "#fff", "AI")}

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
    return f'<span class="dot" style="background:{bg};color:{fg};font:700 10px Inter,sans-serif">{t}</span>'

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
    plat = f'''<div class="mega mega-plat" id="m-plat"><div class="wrap">{pc}<div class="mega-foot"><span class="muted small">Everything under one roof: one login, one patient timeline, one bill.</span><span class="btn-row"><a class="arrow" href="/try">Try the interactive demo</a></span></div></div></div>'''
    return f'''<header class="hdr"><div class="wrap">
<a class="logo" href="/" aria-label="{BRAND} home">{BRAND}</a>
<nav class="nav" aria-label="Main">
<button type="button" data-mega="m-plat" aria-expanded="false" aria-controls="m-plat">Platform</button>
<button type="button" data-mega="m-spec" aria-expanded="false" aria-controls="m-spec">Specialties</button>
<a href="/try">Try the demo</a><a href="/pricing">Pricing</a><a href="/switch">Switching</a><a href="/company">Company</a>
</nav>
<div class="hdr-cta"><a class="signin" href="/trial">Sign in</a><a class="btn btn-ghost" href="/trial">Start free trial</a><a class="btn btn-cta" href="/demo">Book a demo</a></div>
<button class="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button>
</div>{plat}{spec}</header>'''

def footer():
    plat = "".join(f'<li><a href="/platform/{c["slug"]}">{E(c["name"])}</a></li>' for c in CATEGORIES)
    top = ["primary-care", "functional-medicine", "dermatology", "med-spa", "behavioral-health", "veterinary"]
    sp = "".join(f'<li><a href="/specialties/{s}">{E(next(x["name"] for x in SPECIALTIES if x["slug"] == s))}</a></li>' for s in top)
    return f'''<footer class="ftr"><div class="wrap">
<div class="stack"><a class="logo" href="/">{BRAND}</a><p style="font-size:20px;color:#d8d1c8;max-width:20ch">The AI-native operating system for medical practices.</p></div>
<div><h6>Platform</h6><ul>{plat}</ul></div>
<div><h6>Specialties</h6><ul>{sp}<li><a href="/specialties">All specialties</a></li></ul></div>
<div><h6>Get started</h6><ul><li><a href="/demo">Book a demo</a></li><li><a href="/trial">14-day free trial</a></li><li><a href="/try">Interactive demo</a></li><li><a href="/switch">Free data migration</a></li><li><a href="/pricing">Pricing</a></li></ul></div>
<div><h6>Company</h6><ul><li><a href="/company">About</a></li><li><a href="/company#contact">Contact</a></li><li><a href="/privacy">Privacy</a></li><li><a href="/terms">Terms</a></li></ul></div>
<div class="legal"><span>© 2026 {BRAND} (placeholder name). Product screens show sample data.</span><span>HIPAA-ready · BAA with every workspace</span></div>
</div></footer>'''

def page(path, title, body, desc=SUBHEAD):
    doc = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{E(desc)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css"><link rel="icon" href="/assets/favicon.svg"></head><body>
{header()}<main>{body}</main>{footer()}<script src="/assets/site.js"></script></body></html>'''
    fp = os.path.join(OUT, path.strip("/"), "index.html") if path != "/" else os.path.join(OUT, "index.html")
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    open(fp, "w").write(doc)

# ------------------------------------------------------------------ blocks
def offers():
    o = "".join(f'<div class="offer"><span class="check"></span><div><b>{E(a)}</b><span>{E(b)}</span></div></div>' for a, b in OFFERS)
    return f'<section class="offers" aria-label="What you get"><div class="wrap">{o}</div></section>'

def player(scenes, label="Product walkthrough"):
    sc = "".join(f'<div class="scene" data-cap="{E(cap)}">{ui.SCREENS[k]()}</div>' for k, cap in scenes)
    return f'''<div class="player" aria-label="{E(label)}"><div class="screen">{sc}</div><div class="pbar"><button type="button" aria-label="Play walkthrough"></button><span class="pcap"></span><span class="ptrack"><i></i></span></div></div>'''

def ctaband(h="Run your whole practice under one roof.", p="Book a live walkthrough on your own workflows, or start a 14-day free trial today."):
    li = "".join(f'<li><span class="check"></span>{E(a)}</li>' for a, _ in OFFERS)
    return f'''<section class="ctawrap"><div class="wrap"><div class="ctaband"><h2>{E(h)}</h2><p class="lead">{E(p)}</p><div class="btn-row"><a class="btn btn-ghost" href="/trial">Start free trial</a><a class="btn btn-cta" href="/demo">Book a demo</a></div><ul>{li}</ul></div></div></section>'''

def spec_tiles(items):
    return '<div class="spec-grid">' + "".join(f'<a class="spec" href="/specialties/{s["slug"]}"><img src="{img(s["slug"])}" alt="" loading="lazy"><span>{E(s["name"])}<small>{E(s["hero"][:60].rsplit(" ",1)[0])}…</small></span></a>' for s in items) + "</div>"

TOOLS = ["EHR", "AI scribe", "Billing", "Clearinghouse", "Patient CRM", "Texting", "Phones and voicemail", "Fax", "Patient portal", "Online booking", "E-prescribing", "Supplement dispensary", "Bill pay", "Procurement", "Business banking", "Reporting"]

# ------------------------------------------------------------------ pages
def home():
    plat_steps = "".join(f'<div class="st{" on" if i==0 else ""}"><h4>{E(t)}</h4><p>{E(d)}</p></div>' for i,(t,d) in enumerate([
        ("Your AI agents fill the schedule", "Voice and chat agents answer every call and text, and patients' own AI assistants can book through a secure API."),
        ("The scribe writes the note", "Ambient AI drafts the chart, suggests codes and queues orders while you talk."),
        ("The claim builds itself", "Codes flow from the note into a scrubbed claim. Patients pay their balance by text."),
        ("The business runs in the same place", "Vendor bills, cards, budgets and supplies sit next to every visit and payment.")]))
    bento = ""
    for i, c in enumerate(CATEGORIES):
        wide = " wide" if i == 0 else (" full" if i == 5 else "")
        mini = f'<div class="mini">{ui.SCREENS[c["screen"]]()}</div>' if wide else ""
        bento += f'<a class="bx{wide}" href="/platform/{c["slug"]}"><span class="ico">{DOT[c["slug"]][2]}</span><h3>{E(c["name"])}</h3><p>{E(c["lead"].split(". ")[0])}.</p><span class="arrow" style="color:#fff">See features</span>{mini}</a>'
    sizes = [("SO","Solo practices","One login for everything, from the first call to the bank deposit."),("GR","Group practices","Shared schedules, templates and a single inbox across providers."),("ML","Multi-location","Budgets, reporting and permissions per location, rolled up."),("CP","Cash-pay clinics","Memberships, packages, retail and deposits in one checkout.")]
    rows = [("One login for the EHR, billing, CRM, eRx, payments and finance.","15+ logins that don't talk to each other."),("Notes drafted by the AI scribe in the room.","Charting after hours."),("Claims built straight from the note.","Codes re-keyed into a separate billing system."),("Every text, call and message on one patient timeline.","Five inboxes and sticky notes."),("Supplements and products dispensed from the chart.","A separate store with its own login."),("Vendor bills, cards and budgets next to revenue.","Spreadsheets and three bank portals."),("Ask any question across the chart and the money.","Export, merge and guess.")]
    ct = "".join(f'<div class="rw"><div><span class="ok"></span>{E(a)}</div><div><span class="no"></span>{E(b)}</div></div>' for a,b in rows)
    body = f'''
<section class="hero"><div class="wrap">
<h1>{E(HEADLINE)}</h1><p class="kicker">{E(KICKER)}</p><p class="lead">{E(SUBHEAD)}</p>
<div class="btn-row"><a class="btn btn-ghost" href="/try">Try the demo</a><a class="btn btn-cta" href="/demo">Book a demo</a></div>
<p class="note">Live walkthrough · Free data migration · 14-day free trial</p></div>
<div class="wrap"><div class="hero-art"><div class="hero-photo"><img src="{img('hero', 2000)}" alt="A physician using ARIYA in her clinic"></div>
<div class="float f1">{ui.timeline()}</div><div class="float f2">{ui.assistant("Who owes over $200 and has a visit next week?")}</div><div class="float f3">{ui.payment()}</div></div></div>
</section>
<section class="strip"><div class="wrap"><p class="eyebrow">One platform replaces</p><div class="row">{"".join(f"<span>{t}</span>" for t in TOOLS)}</div></div></section>
<section class="band cream"><div class="wrap">
<div class="shead"><h2>Everything under one roof, from first call to paid claim</h2><p class="lead">ARIYA replaces the stack of disconnected tools with one AI-native platform and one patient timeline.</p></div>
<div class="split"><div class="pcard">{ui.schedule()}{ui.scribe()}</div><div class="stepper">{plat_steps}<p style="margin-top:26px"><a class="btn btn-ghost" href="/try">See how it works</a></p></div></div>
</div></section>
<section class="band"><div class="wrap">
<div class="shead"><h2>Switch without the risk</h2><p class="lead">See it live, move your data for free, and try everything for 14 days.</p></div>
</div>{offers()}<div class="wrap">
<div class="feat" style="margin-top:96px"><div class="stack"><h3 style="font-size:clamp(28px,2.6vw,36px)">Ready for agentic scheduling</h3><p class="lead">ARIYA's voice and chat agents book, move and confirm visits around the clock. Outside AI assistants can book for patients through a secure booking API.</p><p><a class="btn btn-ghost" href="/platform/ai-assistant">Learn more</a></p></div><div class="pcard blush">{ui.schedule()}</div></div>
<div class="feat rev"><div class="stack"><h3 style="font-size:clamp(28px,2.6vw,36px)">The record and the money, together</h3><p class="lead">Codes come from the note, claims come from the codes, and balances get collected by text. No re-keying, no separate billing system.</p><p><a class="btn btn-ghost" href="/platform/rcm">Learn more</a></p></div><div class="pcard mint">{ui.claims()}</div></div>
<div class="feat"><div class="stack"><h3 style="font-size:clamp(28px,2.6vw,36px)">Prescribe and dispense in one click</h3><p class="lead">Send prescriptions, supplement protocols and products from the chart. Patients check out by text and refills run on auto-ship.</p><p><a class="btn btn-ghost" href="/platform/dispensing">Learn more</a></p></div><div class="pcard sand">{ui.dispense()}</div></div>
</div></section>
<section class="band dark"><div class="wrap">
<div class="shead"><h2>Six products. One roof.</h2><p class="lead">Each would be a company on its own. Together they share one patient, one record and one AI.</p></div>
<div class="bento">{bento}</div>
</div></section>
<section class="band cream"><div class="wrap">
<div class="shead"><h2>Watch a day run itself</h2><p class="lead">From the first call to the paid claim and the paid vendor, every step happens in ARIYA.</p></div>
<div style="max-width:1000px;margin:0 auto">{player([("schedule","8:00 am · AI agents booked and filled the day overnight"),("scribe","9:40 am · The scribe drafts the note while you talk"),("claims","9:45 am · Codes and claim go out from the visit"),("inbox","11:00 am · Every text, call and message in one inbox"),("dispense","11:20 am · Supplements ordered in one click"),("spend","4:00 pm · Bills approved, budgets on track"),("assistant","5:00 pm · Ask ARIYA anything about the day")])}<p class="note center">Animated walkthrough with sample data.</p></div>
</div></section>
<section class="band"><div class="wrap">
<div class="shead"><h2>Built for every specialty</h2><p class="lead">Licensed medical practices and cash-pay clinics on one platform, with templates, workflows and billing rules for each.</p></div>
{spec_tiles([s for s in SPECIALTIES if s["slug"] in ["primary-care","functional-medicine","dermatology","med-spa","pediatrics","behavioral-health","weight-loss","veterinary"]])}
<div class="chips c chips-all" style="margin-top:28px">{"".join(f'<a class="chip" href="/specialties/{s["slug"]}">{E(s["name"])}</a>' for s in SPECIALTIES)}<a class="chip more" href="/specialties">All {len(SPECIALTIES)} specialties</a></div>
</div></section>
<section class="band cream"><div class="wrap">
<div class="shead" style="margin-bottom:40px"><h2>Better for practices of every size</h2></div>
<div class="grid g4">{"".join(f'<div class="wcard"><span class="ico">{i}</span><h4>{E(t)}</h4><p>{E(d)}</p></div>' for i,t,d in sizes)}</div>
</div></section>
<section class="band"><div class="wrap">
<div class="shead"><h2>How {BRAND} compares to the 15-tool stack</h2><p class="lead">The way most practices run today wasn't built for practices.</p></div>
<div class="ctable"><div class="hd"><div>{BRAND}</div><div>Today's tool stack</div></div>{ct}</div>
<div class="btn-row c" style="margin-top:36px"><a class="btn btn-cta" href="/demo">Book a demo</a></div>
</div></section>
<section class="band cream"><div class="wrap">
<div class="shead"><h2>Switching is free. We do the work.</h2><p class="lead">We migrate your patients, charts, documents, balances and schedules, then train your team before go-live.</p></div>
<div class="steps"><div class="step"><div class="n">1</div><h4>Live walkthrough</h4><p>See ARIYA on your own workflows with a product expert.</p></div><div class="step"><div class="n">2</div><h4>We migrate your data</h4><p>Our team exports, maps and imports everything. Free.</p></div><div class="step"><div class="n">3</div><h4>Go live in weeks</h4><p>Training for every role, then one login for the whole practice.</p></div></div>
</div></section>
{ctaband()}'''
    page("/", f"{BRAND} · Your whole practice, under one roof", body)

def category(c):
    others = "".join(f'<a class="chip" href="/platform/{o["slug"]}">{E(o["name"])}</a>' for o in CATEGORIES if o is not c)
    shots = [c["screen"]] + [s for s in ["timeline", "assistant", "inbox", "claims", "schedule", "spend", "dispense", "scribe"] if s != c["screen"]][:2]
    feats = ""
    for i, (n, d) in enumerate(c["features"]):
        feats += f'<div class="pain"><h4>{E(n)}</h4><p class="muted" style="margin-top:8px">{E(d)}</p></div>'
    body = f'''
<section class="phead"><div class="wrap"><div><div class="crumbs"><a href="/">Home</a> / Platform</div><h1 style="font-size:clamp(38px,5vw,60px)">{E(c["name"])}</h1><p class="kicker" style="font-size:22px;color:var(--teal2);margin-top:14px">{E(c["short"])}</p><p class="lead">{E(c["lead"])}</p>
<div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a><a class="btn btn-ghost" href="/try">Try the demo</a></div></div>
<div>{ui.SCREENS[c["screen"]]()}</div></div></section>
<section class="band"><div class="wrap"><div class="feat"><div class="stack"><h2>The problem</h2><p class="lead">{E(c["problem"])}</p><p class="lead">In {BRAND}, {E(c["name"].lower() if c["slug"]!="ehr" else "the EHR")} shares one patient record with everything else, so nothing is re-keyed and nothing falls through the cracks.</p></div>
<div>{player([(s, cap) for s, cap in zip(shots, ["See it in action", "Connected to the patient timeline", "Ask ARIYA about it"])], c["name"] + " walkthrough")}</div></div></div></section>
<section class="band cream"><div class="wrap"><h2>What's included</h2><div class="pains" style="margin-top:32px">{feats}</div></div></section>
<section class="band"><div class="wrap"><div class="feat rev"><div class="stack"><h2>Under one roof with the rest</h2><p class="lead">{E(c["name"])} is one part of {BRAND}. Every other part sees the same patient and the same data.</p><div class="chips" style="margin-top:18px">{others}</div></div><div>{ui.timeline()}</div></div></div></section>
{ctaband()}'''
    page(f"/platform/{c['slug']}", f"{c['name']} · {BRAND}", body, c["lead"])

def platform_index():
    body = f'''<section class="phead"><div class="wrap"><div><div class="crumbs"><a href="/">Home</a> / Platform</div><h1 style="font-size:clamp(38px,5vw,60px)">One platform for the whole practice</h1><p class="lead">Six products that would each be a company on their own, built as one.</p><div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a><a class="btn btn-ghost" href="/try">Try the demo</a></div></div><div>{ui.timeline()}</div></div></section>
<section class="band"><div class="wrap"><div class="grid g3">{"".join(f'<a class="catcard c-{c["slug"]}" href="/platform/{c["slug"]}"><h3>{E(c["name"])}</h3><p>{E(c["short"])}</p><ul class="small" style="margin:0;padding-left:18px;color:var(--ink2)">{"".join(f"<li>{E(f[0])}</li>" for f in c["features"])}</ul><span class="arrow">See features</span></a>' for c in CATEGORIES)}</div></div></section>{ctaband()}'''
    page("/platform", f"Platform · {BRAND}", body)

def specialty(s):
    pains = "".join(f'<div class="pain"><s>Today</s><h4>{E(p)}</h4></div>' for p in s["pains"])
    wf = "".join(f"<li><span>{E(w)}</span></li>" for w in s["workflows"])
    rel = [x for x in SPECIALTIES if x["group"] == s["group"] and x is not s][:4]
    cats = ["ehr", "rcm", "crm", "dispensing", "ops-finance", "ai-assistant"]
    if s["cash"]:
        cats = ["crm", "dispensing", "rcm", "ehr", "ai-assistant", "ops-finance"]
    cards = "".join(f'<a class="catcard c-{k}" href="/platform/{k}"><h4>{E(CAT[k]["name"])}</h4><p>{E(CAT[k]["short"])}</p><span class="arrow">Learn more</span></a>' for k in cats)
    money = "Memberships, packages, deposits, superbills and retail, all in one checkout." if s["cash"] else "Eligibility, coding, claims, denials and patient balances, handled from the visit."
    body = f'''
<section class="phead"><div class="wrap"><div><div class="crumbs"><a href="/">Home</a> / <a href="/specialties">Specialties</a> / {E(s["group"])}</div>
<h1 style="font-size:clamp(36px,5vw,58px)">{BRAND} for {E(s["name"].lower() if s["slug"] not in ("ent",) else s["name"])}</h1><p class="lead">{E(s["hero"])} Your EHR, billing, patient messages, prescribing, payments and finances, all under one roof.</p>
<div class="btn-row"><a class="btn btn-cta" href="/demo?specialty={s["slug"]}">Book a demo</a><a class="btn btn-ghost" href="/trial">Start free trial</a></div></div>
<div class="phead-img"><img src="{img(s["slug"])}" alt="{E(s["name"])} practice using {BRAND}"><div class="float">{ui.timeline(meta=s["name"] + " · sample patient", visit=s["workflows"][0])}</div></div></div></section>
<section class="band"><div class="wrap"><h2>What gets in the way</h2><div class="pains" style="margin-top:28px">{pains}</div></div></section>
<section class="band cream"><div class="wrap"><div class="feat"><div class="stack"><h2>Built for how {E(s["name"].split(" and ")[0].lower())} works</h2><ul>{wf}<li><span><b>Getting paid:</b> {money}</span></li></ul><p style="margin-top:20px"><a class="arrow" href="/try">Try the {E(s["name"].lower())} demo</a></p></div>
<div>{player([("scribe","The scribe writes your " + s["name"].lower() + " note"),("timeline","Every visit, message and payment in one timeline"),("claims" if not s["cash"] else "payment","Getting paid, automatically"),("assistant","Ask ARIYA about your practice")], s["name"] + " walkthrough")}</div></div></div></section>
<section class="band"><div class="wrap"><h2>Everything under one roof</h2><div class="grid g3" style="margin-top:28px">{cards}</div></div></section>
<section class="band cream"><div class="wrap"><h3>Related specialties</h3><div style="margin-top:22px">{spec_tiles(rel)}</div></div></section>
{ctaband(f"See {BRAND} for {s['name'].lower()}.")}'''
    page(f"/specialties/{s['slug']}", f"{s['name']} · {BRAND}", body, s["hero"])

def specialties_index():
    secs = ""
    for g in GROUPS:
        items = [s for s in SPECIALTIES if s["group"] == g]
        secs += f'<section class="band {"cream" if GROUPS.index(g)%2 else ""}"><div class="wrap"><h2 style="font-size:clamp(28px,3vw,40px)">{E(g)}</h2><div style="margin-top:24px">{spec_tiles(items)}</div></div></section>'
    body = f'''<section class="phead"><div class="wrap"><div><div class="crumbs"><a href="/">Home</a> / Specialties</div><h1 style="font-size:clamp(38px,5vw,60px)">Every specialty, under one roof</h1><p class="lead">From primary care and cardiology to med spas, functional medicine and veterinary clinics. Licensed and cash-pay practices run on the same platform, with templates and workflows for each.</p><div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a></div></div><div class="phead-img"><img src="{img("team")}" alt=""></div></div></section>{secs}{ctaband()}'''
    page("/specialties", f"Specialties · {BRAND}", body)

def demo_page():
    opts = "".join(f'<option value="{s["slug"]}">{E(s["name"])}</option>' for s in SPECIALTIES)
    body = f'''<section class="phead formpage"><div class="wrap" style="align-items:start">
<div class="stack"><h1 style="font-size:clamp(38px,5vw,58px)">Book a live walkthrough</h1><p class="lead">30 minutes with a product expert, on your own workflows. We'll show you your whole practice under one roof, and plan your free data migration.</p>
<ul class="after" style="padding:0;list-style:none;display:grid;gap:14px;margin-top:24px">{"".join(f'<li style="display:flex;gap:12px"><span class="check"></span><div><b>{E(a)}</b><div class="muted">{E(b)}</div></div></li>' for a,b in OFFERS)}</ul>
<p class="muted after" style="margin-top:24px">Prefer to explore alone? <a href="/try">Try the interactive demo</a> or <a href="/trial">start a free trial</a>.</p></div>
<div class="formcard"><form id="book-form" class="stack" novalidate>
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
<p id="book-msg" class="small" style="color:var(--bad)" hidden></p>
<button class="btn btn-cta" type="submit" style="width:100%">Book my walkthrough</button>
<label class="small muted" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="b-callback" name="callback" style="width:20px;height:20px"> Call me back instead</label>
</form>
<div id="book-ok" class="ok-msg stack" hidden><h3>You're booked</h3><p>Your walkthrough is set for <b data-when></b>. A calendar invite is on its way to <b data-who></b>.</p><p>In the meantime, <a href="/try">try the interactive demo</a>.</p></div>
</div></div></section>
<script>{{const s=new URLSearchParams(location.search).get('specialty');if(s){{const o=document.querySelector('#b-spec option[value="'+s.replace(/[^a-z-]/g,'')+'"]');if(o)o.selected=true}}}}</script>'''
    page("/demo", f"Book a demo · {BRAND}", body)

def trial_page():
    opts = "".join(f'<option value="{s["slug"]}">{E(s["name"])}</option>' for s in SPECIALTIES)
    body = f'''<section class="phead formpage"><div class="wrap" style="align-items:start">
<div class="stack"><h1 style="font-size:clamp(38px,5vw,58px)">Start your 14-day free trial</h1><p class="lead">Self-serve and free for 14 days. No credit card. Your workspace comes pre-loaded with sample patients so you can explore every part of {BRAND} right away.</p>
<div class="steps after" style="grid-template-columns:minmax(0,1fr);margin-top:24px"><div class="step"><div class="n">1</div><h4>Create your workspace</h4><p>Takes about two minutes. Your BAA is signed on creation.</p></div><div class="step"><div class="n">2</div><h4>Explore with sample data</h4><p>Chart a visit with the scribe, send a claim, run a campaign.</p></div><div class="step"><div class="n">3</div><h4>Bring your data when ready</h4><p>We migrate it for free when you decide to switch.</p></div></div></div>
<div class="formcard"><form id="trial-form" class="stack">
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
<div id="trial-ok" class="ok-msg stack" hidden><h3>Check your inbox</h3><p>We sent a link to <b data-who></b> to finish setting up your workspace.</p><p>Want a guided tour instead? <a href="/demo">Book a live walkthrough</a>.</p></div>
</div></div></section>'''
    page("/trial", f"Free trial · {BRAND}", body)

def pricing_page():
    body = f'''<section class="phead"><div class="wrap"><div><h1 style="font-size:clamp(38px,5vw,60px)">One price for everything under one roof</h1><p class="lead">Per provider, per month. Every plan includes free data migration, onboarding, a signed BAA and a 14-day free trial.</p></div>
<div class="formcard" id="est"><h3>Estimate your price</h3><div class="field" style="margin-top:18px"><label for="prov">Providers: <span id="provout"></span></label><input id="prov" type="range" min="1" max="40" value="3" style="min-height:44px;padding:0;accent-color:var(--teal)"></div><div class="field" style="margin-top:12px"><label for="planpick">Plan</label><select id="planpick"><option value="199">Essentials</option><option value="349" selected>Practice</option><option value="499">Complete</option></select></div><div style="margin-top:18px;font:500 44px/1 'Inter Tight',Inter,sans-serif;letter-spacing:-.03em" id="estout"></div><p class="note">Sample pricing for this preview. Payment processing billed separately.</p></div></div></section>
<section class="band"><div class="wrap"><div class="plans">
<div class="plan"><h3>Essentials</h3><div class="price">$199<small> /provider/mo</small></div><p class="muted">For solo and small practices.</p><ul><li>AI EHR and ambient scribe</li><li>Scheduling and patient portal</li><li>Unified inbox</li><li>E-prescribing and dispensing</li></ul><a class="btn btn-ghost" href="/trial">Start free trial</a></div>
<div class="plan hot"><h3>Practice</h3><div class="price">$349<small> /provider/mo</small></div><p class="muted">Most popular. Everything to run and grow.</p><ul><li>Everything in Essentials</li><li>Revenue cycle and claims</li><li>CRM, re-engagement and campaigns</li><li>AI receptionist and agentic scheduling</li></ul><a class="btn btn-cta" href="/demo">Book a demo</a></div>
<div class="plan"><h3>Complete</h3><div class="price">$499<small> /provider/mo</small></div><p class="muted">The whole practice under one roof.</p><ul><li>Everything in Practice</li><li>Ops and finance: AP, cards, spend</li><li>Procurement and vendor management</li><li>Multi-location reporting</li></ul><a class="btn btn-ghost" href="/demo">Talk to us</a></div>
</div><p class="note">Sample pricing for this preview; final pricing to be confirmed.</p></div></section>
<section class="band cream"><div class="wrap"><h2>Questions</h2><div class="faq" style="margin-top:20px">
<details><summary>Is {BRAND} HIPAA compliant?</summary><p>Yes. Data is encrypted in transit and at rest, access is role-based with audit logs and two-step sign-in, and a BAA is signed when your workspace is created.</p></details>
<details><summary>How does the free data migration work?</summary><p>Our team exports your patients, charts, documents, balances and appointments from your current systems, maps them and imports them before go-live. There is no charge.</p></details>
<details><summary>Do I need a credit card for the trial?</summary><p>No. The 14-day trial is self-serve and free. You only add payment details if you decide to continue.</p></details>
<details><summary>How do payments and processing work?</summary><p>Patient payments, claims and vendor payments run through {BRAND}. Card processing is billed at a transparent per-transaction rate.</p></details>
<details><summary>Can I use only part of the platform?</summary><p>Yes. Start with the parts you need and turn on the rest when you're ready. It's all already under one roof.</p></details>
</div></div></section>{ctaband()}'''
    page("/pricing", f"Pricing · {BRAND}", body)

def switch_page():
    body = f'''<section class="phead"><div class="wrap"><div><h1 style="font-size:clamp(38px,5vw,60px)">Switching is free. We do the work.</h1><p class="lead">Moving off your EHR, billing service and a dozen other tools sounds hard. Our migration team handles it, at no cost, and trains your team before go-live.</p><div class="btn-row"><a class="btn btn-cta" href="/demo">Plan my migration</a></div></div><div class="phead-img"><img src="{img("manager")}" alt=""></div></div></section>
<section class="band"><div class="wrap"><div class="steps">
<div class="step"><div class="n">1</div><h4>Map your stack</h4><p>On your walkthrough we list every tool you use today and what moves where.</p></div>
<div class="step"><div class="n">2</div><h4>We migrate your data</h4><p>Patients, charts, documents, medications, balances, appointments, vendors and templates.</p></div>
<div class="step"><div class="n">3</div><h4>Train and go live</h4><p>Role-based training for providers, front desk, billing and owners. Then one login.</p></div>
</div></div></section>
<section class="band cream"><div class="wrap"><h2>What we move for you</h2><div class="chips" style="margin-top:24px">{"".join(f'<span class="chip">{t}</span>' for t in ["Demographics","Charts and notes","Problem lists","Medications and allergies","Lab results","Documents and images","Appointments","Balances and ledgers","Insurance details","Memberships and packages","Supplement protocols","Vendors and bills","Templates and forms"])}</div></div></section>{ctaband()}'''
    page("/switch", f"Free data migration · {BRAND}", body)

def company_page():
    body = f'''<section class="phead"><div class="wrap"><div><h1 style="font-size:clamp(38px,5vw,60px)">Why we're building {BRAND}</h1><p class="lead">Practices run on 10 to 20 disconnected tools. Every handoff between them costs time, money and attention that should go to patients. We believe a practice should run on one platform, with one record and one AI that sees it all.</p></div><div class="phead-img"><img src="{img("team")}" alt=""></div></div></section>
<section class="band"><div class="wrap grid g3">
<div class="stack"><h3>Everything under one roof</h3><p class="muted">The clinical record, the patient relationship and the money belong in one system.</p></div>
<div class="stack"><h3>AI-native from day one</h3><p class="muted">Not AI added to old software. ARIYA is built around agents that do the work.</p></div>
<div class="stack"><h3>Every kind of practice</h3><p class="muted">From primary care and specialty medicine to med spas, wellness clinics and veterinary.</p></div>
</div></section>
<section class="band cream" id="contact"><div class="wrap"><div class="feat"><div class="stack"><h2>Get in touch</h2><p class="lead">The fastest way to reach us is to book a walkthrough. We reply to every request within one business day.</p><div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a></div></div><div class="formcard"><p class="muted">Sales and partnerships</p><p style="font-size:20px;margin-top:6px">hello@ariya.example</p><p class="muted" style="margin-top:16px">Support for customers</p><p style="font-size:20px;margin-top:6px">support@ariya.example</p><p class="note">Placeholder addresses until the domain is set.</p></div></div></div></section>'''
    page("/company", f"Company · {BRAND}", body)

def legal(path, title):
    body = f'''<section class="band"><div class="wrap" style="max-width:780px"><h1 style="font-size:44px">{title}</h1><p class="lead" style="margin-top:18px">This page is a placeholder for the preview site. The final {title.lower()} will be published before launch.</p><p style="margin-top:18px">{BRAND} collects only the business contact details you submit in our forms, to respond to your request. We do not collect patient data on this website.</p></div></section>'''
    page(path, f"{title} · {BRAND}", body)

def try_page():
    body = f'''<section style="background:var(--cream);padding:28px 0 12px"><div class="wrap" style="display:flex;flex-wrap:wrap;gap:16px;align-items:end;justify-content:space-between"><div><h1 style="font-size:clamp(30px,4vw,44px)">Try {BRAND} yourself</h1><p class="muted" style="margin-top:8px">A working demo practice with sample patients. Click anything.</p></div>
<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><label class="small" for="dspec">Practice type</label><select id="dspec" class="btn btn-ghost" style="padding:0 16px"></select><button type="button" class="btn btn-ghost" id="tourbtn">Take the tour</button><a class="btn btn-cta" href="/demo">Book a demo</a></div></div></section>
<section style="background:var(--cream);padding:8px 0 56px"><div class="wrap"><div id="app" class="app"><div class="formcard center" style="padding:60px 20px"><h3>The interactive demo is being built</h3><p class="muted" style="margin-top:10px">Check back shortly, or book a live walkthrough.</p></div></div><p class="note">Demo with sample data. Nothing you do here is saved or sent.</p></div></section>
<link rel="stylesheet" href="/assets/demo.css"><script src="/assets/demo.js" defer></script>'''
    page("/try", f"Interactive demo · {BRAND}", body)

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
    home(); platform_index(); specialties_index(); demo_page(); trial_page(); pricing_page(); switch_page(); company_page(); try_page()
    legal("/privacy", "Privacy policy"); legal("/terms", "Terms of service")
    for c in CATEGORIES: category(c)
    for s in SPECIALTIES: specialty(s)
    print("built", OUT)

if __name__ == "__main__":
    main()
