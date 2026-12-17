"""Arrow for Surgery: a one-page site at surgery.runonarrow.com (Dec 11, Yaniv: "a separate website that is our pitch
but tailored only to surgery"). Plan approved by Yaniv on Dec 11.

Reuses the main site's styles, scripts, header look, footer, hero module tour, product layers, sample call, FAQ and
closing band (website-src/), with surgery copy and the app's surgery center and spine-ortho sample screens.
Writes a self-contained static site to surgery/ (its own Vercel project), copying only the files the page uses.

    python3 surgery-src/build.py
"""
import html, os, re, shutil, sys, json, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAIN = os.path.join(ROOT, "website")
OUT = os.path.join(ROOT, "surgery")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "website-src"))

import devices
from devices import KIND, ALT, SHOTS_V, land
from brand import logo_html, word_svg
from book import book_modal
from request_form import request_form
import calls, lp
import tour
from gtag import GTAG
from homeparts import film
import homepage as hpg
import products as prd

E = html.escape
SITE = "https://surgery.runonarrow.com"
MAIN_URL = "https://runonarrow.com"
ARROW = lp.ARROW
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
IMG = os.path.join(MAIN, "img", "app")


def shot(name, kind, sizes, alt_key, eager=False):
    """An app screen by its exact file base (e.g. surgery--surgery-center), as captured from the app's sample data."""
    w, h, ws = KIND[kind]
    fk = devices.FILE_KIND.get(kind, kind)
    ws = [x for x in ws if os.path.exists(os.path.join(IMG, f"{name}-{fk}-{x}.webp"))]
    assert ws, f"missing screen {name}-{fk}"
    srcset = ", ".join(f"/img/app/{name}-{fk}-{x}.webp?v={SHOTS_V} {x}w" for x in ws)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    dev = f' on {devices.DEVICE[kind]}' if kind in devices.DEVICE else ""
    return (f'<img src="/img/app/{name}-{fk}-{ws[0]}.webp?v={SHOTS_V}" srcset="{srcset}" sizes="{sizes}" width="{w}" height="{h}" '
            f'alt="Arrow{dev}: {E(ALT[alt_key])}" {load} decoding="async">')


def win(name, alt_key, sizes="(max-width: 900px) 92vw, 1100px"):
    """A desktop screen, with the app's phone layout on phones (same as devices.screen)."""
    w, h, ws = KIND["mob"]
    mob = ", ".join(f"/img/app/{name}-mob-{x}.webp?v={SHOTS_V} {x}w" for x in ws if os.path.exists(os.path.join(IMG, f"{name}-mob-{x}.webp")))
    src = f'<source media="(max-width: 600px)" srcset="{mob}" sizes="80vw" width="{w}" height="{h}">' if mob else ""
    return f'<div class="shot win"><picture>{src}{shot(name, "web", sizes, alt_key)}</picture></div>'


# ------------------------------------------------------------------ hero
# The main site's module tour (homeparts.hero), told as a surgical practice and surgery center. Every line is something
# the screen beside it shows. The window opens on the surgery film (Dec 11, Yaniv: "make a surgery specific video"):
# a spine case from the referral fax to the surgeon's payout, with the surgery center's board and op note. Still until Play.
SURG_FILM_V = "20261211s"
SC = "surgery-center"
MODULES = [
    ("Before the case", [
        ("Case board", "Every room, surgeon and block on one board, with each case's stage.", f"surgery--{SC}", "surgery"),
        ("Prior auths", "Cases that need a prior auth are caught at booking, with the request drafted from the chart.", "auths--spine-ortho", "auths"),
        ("Scheduling", "Clinic visits and cases on one calendar, booked by staff, Anna or the patient.", f"schedule--{SC}", "schedule"),
    ]),
    ("The case", [
        ("Op notes", "The note drafts from the preference card and the case. The surgeon confirms and signs.", f"visit--{SC}", "visit"),
        ("Patient chart", "History, imaging, consents and the plan for each case, pulled together from your EMR.", f"chart--{SC}", "chart"),
        ("Post-op inbox", "Calls, texts and portal messages after surgery, sorted so nurses see the urgent ones first.", f"inbox--{SC}", "inbox"),
    ]),
    ("Getting paid", [
        ("Claims", "Facility and professional claims built from the signed note, with a fix drafted for each denial.", f"rcm--{SC}", "rcm"),
        ("Physician payouts", "Surgeon, assistant, anesthesia and facility shares, calculated from what was collected.", "payouts", "payouts"),
        ("Owner view", "Cases, collections and margin by surgeon and location.", f"owner--{SC}", "owner"),
    ]),
]

def hero():
    flat = [m for _, mods in MODULES for m in mods]
    groups, i = [], 0
    for g, mods in MODULES:
        items = ""
        for name, line, _, _ in mods:
            items += (f'<li><button type="button" class="hm-i{" on" if i == 0 else ""}" data-i="{i}" aria-pressed="{"true" if i == 0 else "false"}">'
                      f'<span class="hm-n">{E(name)}</span><span class="hm-d"><span>{E(line)}</span></span></button></li>')
            i += 1
        groups.append(f'<li class="hm-g"><p class="hm-gh">{E(g)}</p><ol class="hm-list">{items}</ol></li>')
    screens = film("surgery-tour", "Arrow for Surgery tour: a spine case from the referral fax to the surgeon's payout, and a day at the surgery center", SURG_FILM_V) + "".join(f'<div class="hm-s{" on" if j == 0 else ""}" data-i="{j}">{shot(f, "web", "(max-width: 900px) 100vw, 900px", a, eager=(j == 0))}</div>'
                      for j, (_, _, f, a) in enumerate(flat))
    def phone(f, a, j):
        f2 = f if os.path.exists(os.path.join(IMG, f"{f}-m-1318.webp")) else f.split("--")[0]
        return f'<div class="hm-m{" on" if j == 0 else ""}" data-i="{j}">{shot(f2, "mh", "(max-width: 900px) 24vw, 320px", a, eager=(j == 0))}</div>'
    phones = "".join(phone(f, a, j) for j, (_, _, f, a) in enumerate(flat))
    return f"""<section class="hq" data-hq><div class="hq-w">
<div class="hq-top"><div class="hq-main"><p class="hq-cat">Arrow for Surgery</p><h1 class="hq-h1">The AI operating system for surgery,<br class="hq-br"> inside the EMR you already use</h1></div>
<div class="hq-side"><p class="hq-sub"><b class="hq-lead">Your team keeps the EMR it knows, and Arrow takes on the work around it.</b> Arrow answers the phones, gets each case ready, drafts the op note, checks the coding and follows the claim until it is paid, for surgical practices and surgery centers in any specialty.</p>
<p class="hq-btn"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a></p></div></div></div>
<div class="hq-stage" data-hm style="--n:{len(flat)}"><div class="hm">
<div class="hm-side"><ol class="hm-groups" aria-label="Arrow for surgery">{"".join(groups)}</ol></div>
<div class="hm-dev"><div class="hm-win"><div class="hm-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>
<div class="hm-scr">{screens}</div></div>
<div class="hm-ph" aria-hidden="true"><div class="hm-pf">{phones}</div></div></div>
<figure class="hm-pt"><img src="/img/home/doctor-800.webp" srcset="/img/home/doctor-480.webp 480w, /img/home/doctor-800.webp 800w, /img/home/doctor-1200.webp 1200w" sizes="(max-width: 1100px) 1px, 300px" width="800" height="1067" alt="A surgeon in a navy sweater and glasses, looking off to the side" fetchpriority="high"></figure>
</div></div>
{mobile_tour()}
</section>"""


def mobile_tour():
    """Phones (Dec 11, Yaniv: "optimize for mobile"): the tour's Mac screens are too small to read on an iPhone, so phones
    get the same nine modules as a swipeable row of the app's own phone screens, each with its name and line."""
    cards, n = "", sum(len(m) for _, m in MODULES)
    i = 0
    for g, mods in MODULES:
        for name, line, f, a in mods:
            i += 1
            cards += (f'<li class="sg-mt-c"><p class="sg-mt-g">{E(g)}</p><div class="sg-mt-s">{shot(f, "mob", "(max-width: 700px) 78vw, 1px", a)}</div>'
                      f'<p class="sg-mt-t"><b>{E(name)}</b> {E(line)}</p></li>')
    return (f'<div class="sg-mt" data-mt><div class="sg-mt-hd"><p class="sg-mt-k">The product, screen by screen</p><p class="sg-mt-n" aria-hidden="true"><span>1</span> of {n}</p></div>'
            f'<ol class="sg-mt-row" aria-label="Arrow for Surgery, screen by screen" tabindex="0">{cards}</ol></div>')


# ------------------------------------------------------------------ case readiness across systems (in development)
# Dec 15, Yaniv: ASC cold emails ask how coordinators manage the stack today and link here (/#coordination).
# Being built, not live, so the section says so.
COORD_STACK = [("Surgical platform", "SIS, Provation", "No outbound data"), ("Referring clinic EMR", "athena, eCW, PrognoCIS", "No outbound data"),
               ("Labs and imaging", "", "Fax only"), ("Payer auth portals", "", "Checked by hand"), ("Medical clearances", "", "Fax only")]
COORD_GAPS = ["What documentation this procedure requires", "What this payer and this facility actually need", "What's still outstanding, and when to follow up"]

def coordination():
    """Dec 15, Yaniv: one major product within the platform, not the whole story. Dec 15 later: it's real (built outside this repo), so no 'coming' or 'In development'. It sits after the platform tour.
    Framing is Yaniv's (starting point per case, work queue, AI agents). His 44% unused OR time and 20% cancellation figures could not be verified (published ASC day-of-surgery cancellation rates run about 3-5%), so no numbers here."""
    old = "".join(f'<li><b>{E(a)}{f" <small>({E(b)})</small>" if b else ""}</b><span>{E(c)}</span></li>' for a, b, c in COORD_STACK)
    gaps = "".join(f"<li>{CHK}<span>{E(g)}</span></li>" for g in COORD_GAPS)
    return f'''<section class="sg sg-band" id="coordination"><div class="sg-w"><div class="sg-h"><p class="sg-eye">Case readiness</p><h2>Arrow shows what each case still needs, days before surgery. <span>Missing auths, consents and clearances turn up early.</span></h2></div>
<figure class="sg-fig sg-fig-w">''' + art("readiness", (1000, 1600), "(max-width: 900px) 92vw, 1100px", 1600, 756, "Loose faxes, forms and cards on one side, one ordered stack of cases on the other") + f'''</figure>
<div class="sg-vs"><div class="sg-old"><p class="sg-k">Today</p><ul>{old}</ul><p class="sg-note">None of these talk to each other. Coordinators juggle payer rules, facility requirements, physician preferences and patient calls, and open cases often live in a spreadsheet with no priority and no deadlines. A clearance never ordered, an auth still pending or a lab faxed to the wrong number can cancel a case, and the gap was there days before.</p></div>
<div class="sg-new"><p class="sg-k">With Arrow</p>
<p class="sg-lead">Arrow replaces the spreadsheet with a work queue sorted by day of surgery and urgency, so your team always knows what needs attention right now. For every case it shows:</p>
<ul>{gaps}</ul>
<p class="sg-ask">AI agents do as much of the follow-up as they can. We'd love to learn how your team manages it today.</p>
<p class="sg-cta"><a class="fb fb-white" href="/demo">Talk to us{ARROW}</a></p></div></div></div></section>'''


# ------------------------------------------------------------------ IDR and coding review
# Dec 16, Yaniv: "read through Krystal's workflow and improve our website and app accordingly with IDR", then "with IDR and
# billing optimization". From the call with Krystal (an out-of-network billing consultant who runs IDR for surgeons): the
# clock starts at the EOB, 30 business days of open negotiation, then 4 business days to file; every CPT line is its own
# dispute; the package wins; self-funded vs fully insured decides where it goes; today it lives in a 15-tab spreadsheet.
# Dec 16, Yaniv: don't say In development on these sections.
ALT["idrcase"] = "out-of-network disputes for a spine and orthopedic group, with one case in its four-day filing window, each CPT line's charge, payment and offer, and the evidence package"
IDR_OLD = [("Tracking", "A spreadsheet with a tab for every step"), ("Deadlines", "Counted by hand from each EOB"),
           ("A six-code surgery", "Six separate disputes"), ("Self-funded or fully insured", "Found out after the payment"),
           ("The evidence", "Pulled from three systems")]
IDR_STEPS = [
    ("Before the case", "Arrow checks whether the plan is self-funded or fully insured, whether the facility is in network and whether a consent waiver applies, so you know before surgery if a low payment can go to IDR."),
    ("The EOB posts", "Every out-of-network line paid far under your charge is flagged, and its 30 business days to open negotiation start counting."),
    ("Open negotiation", "The notice goes out with your counteroffer. Arrow logs the plan's response and the day negotiation ends."),
    ("Four days to file", "Lines with the same plan and code are batched into one dispute, and the package is built from the chart, the EOB and the negotiation record."),
    ("The offer", "Each CPT line asks for your full charge, up to the area 80th percentile, with the case's complexity and the surgeon's experience behind it."),
    ("The award", "Arrow watches the 30 days the plan has to pay, posts the award from the ERA and splits it in physician payouts."),
]

def idr():
    old = "".join(f'<li><b>{E(a)}</b><span>{E(b)}</span></li>' for a, b in IDR_OLD)
    steps = "".join(f'<li><span class="sg-n">{i + 1}</span><b>{E(t)}</b><p>{E(d)}</p></li>' for i, (t, d) in enumerate(IDR_STEPS))
    return f'''<section class="sg sg-band" id="idr"><div class="sg-w"><div class="sg-h"><p class="sg-eye">IDR</p><h2>Get paid fairly for out-of-network surgery. <span>Arrow tracks each IDR dispute from the EOB to the award.</span></h2></div>
<div class="sg-vs"><div class="sg-old"><p class="sg-k">Today</p><ul>{old}</ul><p class="sg-note">The No Surprises Act gives surgeons a way to dispute a low out-of-network payment, and every step has a deadline. Miss the four-day filing window and that line can't go to IDR at all.</p></div>
<div class="sg-new"><p class="sg-k">With Arrow</p><p class="sg-lead">Each CPT line is its own dispute with its own clock. Arrow keeps every date, builds the package from the record you already have and tells your team what to do today.</p>
<ol class="sg-idr">{steps}</ol></div></div>
<div class="sg-pic sg-pic-w">{win("idrcase", "idrcase")}</div>
<p class="sg-fine">Disputes are filed in the federal IDR portal, and plans under a state&#39;s own surprise billing law, like fully insured New York plans, are flagged for that process.</p></div></section>'''


CODING = ["Codes the op note supports but the claim left out, like a distal clavicle excision done with a cuff repair",
          "A higher code when the note supports it, like bone graft taken through a separate incision",
          "Lines the note won't hold up, sent back to the surgeon for an addendum while there's still time",
          "An auth that covers one level when two were done, caught while the payer still accepts an update",
          "Unrelated work inside the 90-day global period, billed with the right modifier",
          "Your charges against the area, so a fee schedule nobody has touched in years doesn't cap what you collect"]

def coding():
    li = "".join(f"<li>{CHK}<span>{E(p)}</span></li>" for p in CODING)
    return f'''<section class="sg" id="coding"><div class="sg-w sg-split"><div class="sg-h"><p class="sg-eye">Coding review</p><h2>Bill for all the work that was done. <span>Arrow checks each op note against the codes before the claim goes out.</span></h2>
<ul class="sg-list">{li}</ul><p class="sg-cta"><a class="fb fb-blue" href="/demo">See it on a demo{ARROW}</a></p></div>
<div class="sg-pic">{win("optimize", "optimize", "(max-width: 900px) 92vw, 640px")}</div></div></section>'''


# Dec 15, Yaniv ("use flora to make more graphical"): one matching set of soft 3D illustrations, made in FLORA in Arrow's
# indigo and navy, in website/img/surgery/. Each is decorative next to text that already says the same thing, so alt is empty
# unless the picture carries meaning on its own.
ART_V = "20261215b"
def art(name, widths, sizes, w, h, alt="", cls="sg-art"):
    srcset = ", ".join(f"/img/surgery/{name}-{x}.webp?v={ART_V} {x}w" for x in widths)
    return (f'<img class="{cls}" src="/img/surgery/{name}-{widths[-1]}.webp?v={ART_V}" srcset="{srcset}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="{E(alt)}" loading="lazy" decoding="async">')
def icon(name, cls="sg-ico"):
    return f'<img class="{cls}" src="/img/surgery/{name}-240.webp?v={ART_V}" width="120" height="120" alt="" loading="lazy" decoding="async">'


# ------------------------------------------------------------------ two buyers
BUYERS = [
    ("For surgical practices", "Orthopedics, spine, ENT, plastics, podiatry, ophthalmology and other surgical groups.", [
        "Op notes drafted from the case, signed in two clicks",
        "Cases that need a prior auth caught at booking, with the request drafted",
        "Copays and balances collected by text before the case",
        "Out-of-network benefits checked and each IDR deadline tracked to the award",
        "Payouts split across surgeon, assistant and anesthesia",
        "Integrates with your EMR, such as Epic, athena, ModMed or eClinicalWorks",
    ]),
    ("For surgery centers", "Single and multi-specialty ASCs, including surgeon-owned centers.", [
        "Case board by room, surgeon and block, with open blocks offered to the waitlist",
        "Chart prep that finds a missing H&P, consent or imaging and drafts the request",
        "Preference cards, implant log and cost per case",
        "Facility claim built when the op note is signed",
        "Day-before calls and post-op check-ins handled by Anna",
        "Integrates with the center's software: SIS, HST Pathways or Provation",
    ]),
]

def buyers():
    pics = {"For surgical practices": art("clinic", (640, 1000), "(max-width: 900px) 88vw, 520px", 1000, 682, "", "sg-bimg"),
            "For surgery centers": art("asc", (640, 1000), "(max-width: 900px) 88vw, 520px", 1000, 682, "", "sg-bimg")}
    cols = "".join(f'<div class="sg-b">{pics[t]}<h3>{E(t)}</h3><p class="sg-bs">{E(s)}</p><ul>' + "".join(f"<li>{CHK}<span>{E(x)}</span></li>" for x in xs) + "</ul></div>"
                   for t, s, xs in BUYERS)
    return f'''<section class="sg" id="practices"><div class="sg-w"><div class="sg-h"><h2>For surgical practices and surgery centers. <span>Both work from the same case.</span></h2></div>
<div class="sg-two" id="ascs">{cols}</div></div></section>'''


# ------------------------------------------------------------------ how a surgery center runs
# Dec 17, Yaniv: "think through what the ASC owner at gramercy would want to see and improve it". From his Dec 16 call with
# Gramercy's CEO: two multi-specialty centers, about 200 independent surgeons who can't be made to use a new portal,
# billing outsourced to a company the center oversees with a small internal team, denial trends caught months late,
# denied accounts not worked on a steady 30-day cycle, prior auths done by phone, procedures that change in the room,
# and a worry about what happens when automation breaks. Unbuilt parts carry a Coming tag.
CENTERS = [
    ("j-claim", "Arrow does your billing.", "Arrow replaces the outside billing company, so no share of collections goes to a vendor working from offshore queues. It codes each case from the signed note, builds the facility and professional claims, and works every denial. Your staff still see every claim and can step in on any of them.", ""),
    ("j-surgery", "Your surgeons answer a text, not a login.", "Many surgeons who operate at a center are independent, and nobody can make them learn a new portal. The payer-aware scribe checks each dictated op note against the patient's plan and texts the surgeon a short question when something is missing. The answer goes into the note in SIS or HST Pathways.", ""),
    ("i-denial-240", "A denial pattern is caught at the third denial, not the fifth month.", "Denials are grouped by payer, code and reason as they come in. When the same one repeats, Arrow flags the pattern and the upcoming cases with that payer and code, so the fix reaches scheduling before the next claim goes out. Every denied claim is worked at least every 30 days, and a payer policy change updates the checks for every case after it.", ""),
    ("j-booked", "The procedure changed in the room.", "When the signed op note doesn't match what was authorized, such as an added level or an open repair instead of an arthroscopic one, Arrow flags it the same day and drafts the auth update while the payer still accepts it.", ""),
    ("j-auth", "Prior auths are built from the referral.", "When a referral comes in, Arrow lists what this patient's plan needs for the auth, requests the missing labs or imaging and tracks the request until the payer answers. Calls to payers on your behalf, including the time on hold, are coming.", ""),
    ("j-daybefore", "A person is there when something needs one.", "Escalated calls, paper mail and anything else that needs a human go to a person on our billing team, and every task sits in a queue your staff can open. If your EMR vendor ever shuts out outside software, your claims, payer rules and denial history are still in Arrow.", ""),
]

def centers():
    cards = ""
    for ico, t, d, tag in [CENTERS[i] for i in (0, 1, 2, 5)]:  # the procedure-change and auth cards live on the product pages
        src = f"/img/surgery/{ico}.webp?v={ART_V}"
        badge = f'<span class="sg-tag">{E(tag)}</span>' if tag else ""
        cards += f'<li><img class="sg-tile" src="{src}" width="56" height="56" alt="" loading="lazy" decoding="async"><h3>{E(t)}{badge}</h3><p>{E(d)}</p></li>'
    return f'''<section class="sg" id="centers"><div class="sg-w"><div class="sg-h"><p class="sg-eye">Surgery centers</p><h2>Arrow does the billing for your center, and your surgeons never need a login. <span>It is built for a center where most surgeons don't work for you.</span></h2></div>
<ul class="sg-ctr">{cards}</ul>
<p class="sg-fine">Running more than one center? Case boards, claims and the owner view can be filtered by location, so each site's cases, collections and margin are shown on their own and together.</p>
<p class="sg-cta"><a class="fb fb-blue" href="/demo">See it with your center's cases{ARROW}</a></p></div></section>'''


# ------------------------------------------------------------------ where the money leaks
LEAKS = [
    ("The auth is missing when the claim goes out.", "Arrow catches each case that needs a prior auth when it is booked and drafts the request from the chart, before the denial, not after.", "auths--spine-ortho", "auths", ""),
    ("Implants nobody reconciles.", "Preference cards, the implant log and supply costs sit on the case, so cost per case is known the day it happens.", "inventory", "inventory", ""),
    ("Claims denied for an unspecified diagnosis.", "Every ICD-10 code is checked for side, type and stage before the claim goes out. Arrow swaps in the most specific code the note supports, or asks the surgeon when it doesn't.", "", "", ""),
    ("Medicare was replaced and nobody knew.", "Each case is checked with the payer a week, 72 hours and the morning before. When a Medicare Advantage plan replaced original Medicare, Arrow moves the case to the plan that pays, and the copay is collected before the patient arrives.", "", "", ""),
    ("Post-op visits billed inside the global period.", "Each surgery starts its 10 or 90 day global period, so the follow-ups inside it are flagged before a claim goes out.", "", "", "Coming"),
    ("Out-of-network money arrives months later.", "Out-of-network benefits and the odds a case can go to IDR are checked before surgery. Each underpaid line is tracked against its deadlines to the award, and the award is split in payouts.", "", "", ""),
    ("Underpayments found a year late.", "What each payer pays per CPT code, tracked over time, with short payments gathered into one report per payer.", "", "", "Coming"),
]
ALT["auths"] = "billing and claims for a spine and orthopedic group, filtered to the cases that need a prior auth, each with the request drafted"

LEAK_ICONS = {2: "i-denial", 3: "i-medicare", 4: "i-global", 5: "i-oon", 6: "i-underpay"}

def leaks():
    cards = ""
    for n, (t, d, f, a, tag) in enumerate(LEAKS):
        # phones get the app's phone layout, cropped to its top, instead of a Mac screen too small to read (Dec 11)
        mob = ", ".join(f"/img/app/{f}-mob-{x}.webp?v={SHOTS_V} {x}w" for x in (900, 600, 390) if f and os.path.exists(os.path.join(IMG, f"{f}-mob-{x}.webp")))
        src = f'<source media="(max-width: 700px)" srcset="{mob}" sizes="88vw">' if mob else ""
        pic = f'<div class="sg-lp"><picture>{src}{shot(f, "web", "(max-width: 900px) 90vw, 560px", a)}</picture></div>' if f else ""
        badge = f'<span class="sg-tag">{E(tag)}</span>' if tag else ""
        ico = icon(LEAK_ICONS[n]) if n in LEAK_ICONS else ""
        cards += f'<article class="sg-l{" sg-lx" if not f else ""}">{ico}<h3>{E(t)}{badge}</h3><p>{E(d)}</p>{pic}</article>'
    return f'''<section class="sg sg-band" id="money"><div class="sg-w"><div class="sg-h"><h2>Surgery pays well, <span>but collecting all of it takes a lot of chasing.</span></h2></div>
<div class="sg-leaks">{cards}</div></div></section>'''


# ------------------------------------------------------------------ the case, the claim and the payout (main site's stack)
# Dec 14 (Yaniv, "fix"): a clean app window, whole and undimmed, on a quiet panel like the home page's tour. No meadow photo
# behind it, nothing cropped off the right edge, and the Payout layer shows the month close (the statement capture had a
# drawer open, so the screen behind it was greyed out).
LAYERS = [
    ("Op note", "Drafted from the case", "The preference card and the case record draft the op note: procedure, implants, findings and codes. The surgeon confirms each item and signs. Nothing is filed until then.", f"visit--{SC}", "visit"),
    ("Billing", "Coded and billed from the note", "AI codes the case from the signed note, builds the facility and professional claims, and checks them against payer rules. Each denial comes back with its fix drafted, and IDR cases are tracked to the award.", f"rcm--{SC}", "rcm"),
    ("Payout", "Split from what was collected", "Collections split per patient and CPT across surgeon, assistant, anesthesia and the facility, with salary draws, overhead and IDR shares on each line.", "payouts", "payouts"),
]

def stack():
    items = shots = ""
    for i, (b, s, p, f, a) in enumerate(LAYERS):
        on = i == 0
        items += (f'<div class="stk-i{" on" if on else ""}" data-i="{i}"><button type="button" aria-expanded="{"true" if on else "false"}" aria-controls="stk-p{i}">'
                  f'<b>{E(b)}</b><span>{E(s)}</span></button><div class="stk-p" id="stk-p{i}"{"" if on else " hidden"}><p>{E(p)}</p></div></div>')
        shots += f'<div class="stk-s{" on" if on else ""}" data-i="{i}" aria-hidden="{"false" if on else "true"}">{win(f, a)}</div>'
    return (f'<section class="stk stk-home stk-scroll" id="platform"><div class="stk-w" data-stack><div class="stk-l"><h2>Case scheduling, billing and surgeon pay in the same system</h2>'
            f'<p class="stk-lead">Most groups split these across three systems, an outside billing company and a spreadsheet. In Arrow they all work from the same case, so nobody types it in twice and no payment gets lost between systems.</p>'
            f'<div class="stk-list">{items}</div></div><div class="stk-r"><div class="stk-stage">{shots}</div></div></div></section>')


# ------------------------------------------------------------------ one case, start to finish
CASE = [
    ("Referral", "A fax from the referring office is matched to the patient, and Anna texts them a consult time."),
    ("Consult", "The surgeon talks; the note drafts. Imaging, the plan and consent land on the chart."),
    ("Prior auth", "The auth request is filled from the note and tracked until the payer approves it."),
    ("Booked", "The case goes on the board in a room and block, with the preference card attached."),
    ("Day before", "Chart prep finds anything missing, and Anna calls with arrival time and instructions."),
    ("Surgery", "Time-out, implants and the op note recorded on the case. The surgeon signs."),
    ("Claim", "Facility and professional claims go out from the signed note. The copay was paid before the case."),
    ("After", "Post-op messages reach a nurse, follow-ups are booked, and the payout splits when the money lands."),
]

def case():
    tiles = ["referral", "consult", "auth", "booked", "daybefore", "surgery", "claim", "payout"]
    steps = "".join(f'<li><img class="sg-tile" src="/img/surgery/j-{tiles[i]}.webp?v={ART_V}" width="64" height="64" alt="" loading="lazy" decoding="async"><b>{E(t)}</b><p>{E(d)}</p></li>' for i, (t, d) in enumerate(CASE))
    return f'''<section class="sg"><div class="sg-w"><div class="sg-h"><h2>A knee replacement, from the first fax to the final payout. <span>Your team decides the care, and Arrow does the paperwork.</span></h2></div>
<ol class="sg-case">{steps}</ol></div></section>'''


# ------------------------------------------------------------------ physician payouts
def payouts():
    pts = ["14 contract formulas, from flat percentages to tiered splits", "Primary and assistant surgeon splits, pooled or per case",
           "IDR awards split from the day the dispute opens", "Salary draws carried forward, expenses owed back",
           "Month close with sign-offs, and a statement every surgeon can follow line by line",
           "Runs beside your current EHR from CSV, Excel or 835 files"]
    li = "".join(f"<li>{CHK}<span>{E(p)}</span></li>" for p in pts)
    return f'''<section class="sg sg-band"><div class="sg-w sg-split"><div class="sg-h"><h2>Arrow works out each surgeon's pay from what was actually collected. <span>Nobody has to keep a month-end spreadsheet that only they understand.</span></h2>
<ul class="sg-list">{li}</ul><p class="sg-cta"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a></p></div>
<div class="sg-pic">{win("payouts", "payouts", "(max-width: 900px) 92vw, 640px")}</div></div></section>'''


# ------------------------------------------------------------------ inside your EMR
# Dec 17, Yaniv: "adapt our arrow for surgery page to be this: mirahealth.care ... instead of replacing EMR for now it's a
# solution that directly integrates into those EMRs". Arrow's integrations page lists no live EMR connection yet, so the
# Dec 17 later, Yaniv: "just say we integrate with all the same ones that mira does, because we do and are working on it all now".
# Dec 17, Yaniv: "use logo MCP". Each company's square icon from Brandfetch (brand/marks/brandfetch/), resized only,
# beside its name, in website/img/surgery/emr/.
EMRS = [("Surgical practices", [("Epic", "epic"), ("athenahealth", "athena"), ("ModMed", "modmed"), ("eClinicalWorks", "eclinicalworks"), ("NextGen", "nextgen"), ("DrChrono", "drchrono")]),
        ("Surgery centers", [("SIS", "sis"), ("HST Pathways", "hst"), ("Provation", "provation")])]
EMR_STEPS = [
    ("We connect under a BAA", "We sign a BAA first, then connect Arrow to your EMR and your surgery center's software with the access your administrator approves."),
    ("Arrow reads what it needs", "The schedule, charts, referrals, insurance and preference cards come from your systems, so nobody types a case in twice."),
    ("The work goes back to your EMR", "Signed op notes, documents, appointment changes and claim updates are written back where your staff already look. Your EMR stays the record."),
]

def emr():
    groups = "".join(f'<div class="sg-eg"><p class="sg-k">{E(k)}</p><ul class="sg-chips sg-logos">' + "".join(
        f'<li><img src="/img/surgery/emr/{f}.webp?v=1" width="28" height="28" alt="" loading="lazy" decoding="async">{E(x)}</li>' for x, f in xs) + "</ul></div>" for k, xs in EMRS)
    steps = "".join(f'<li><span class="sg-n">{i + 1}</span><h3>{E(t)}</h3><p>{E(d)}</p></li>' for i, (t, d) in enumerate(EMR_STEPS))
    return f'''<section class="sg sg-band" id="emr"><div class="sg-w"><div class="sg-h"><p class="sg-eye">Your EMR</p><h2>Arrow works inside the EMR you already use. <span>You don't have to move your data or retrain your staff on a new system.</span></h2></div>
<div class="sg-emr"><div class="sg-egs">{groups}<p class="sg-fine">Arrow integrates with these systems. Using something else? Tell us on the demo and we'll tell you what connecting it takes. Product names are trademarks of their owners and don't imply partnership.</p></div>
<ol class="sg-steps">{steps}</ol></div></div></section>'''


SPECIALTIES = ["Orthopedics", "Spine", "Neurosurgery", "ENT", "Plastic surgery", "Podiatry", "Ophthalmology", "GI and endoscopy",
               "General surgery", "Urology", "Pain management", "Gynecologic surgery"]

def specialties():
    chips = "".join(f"<li>{E(x)}</li>" for x in SPECIALTIES)
    return f'''<section class="sg sg-strip"><div class="sg-w"><div class="sg-h"><h2>Arrow is built for every surgical specialty. <span>Most of the examples on this page come from orthopedics and spine.</span></h2></div>
<ul class="sg-chips">{chips}</ul></div></section>'''


# ------------------------------------------------------------------ getting started (replaces "five or more systems")
START = [
    ("Show us a normal week", "We look at how calls, cases, auths and claims move through your practice or center today, and where they get stuck."),
    ("We connect your systems", "We sign a BAA and connect Arrow to your EMR and surgery center software. Your data stays where it is."),
    ("We take over the billing", "If an outside company does your billing today, we plan the handoff with you so no claim or denial is dropped while it moves to Arrow."),
    ("We set it up with your team", "Call scripts, intake forms, preference cards, payer rules and payout contracts are set up with the people who use them."),
    ("Start with one piece", "You can start with the billing, the phones or case readiness at one location, and add the rest once it's working."),
]

def start():
    steps = "".join(f'<li><span class="sg-n">{i + 1}</span><h3>{E(t)}</h3><p>{E(d)}</p></li>' for i, (t, d) in enumerate(START))
    return f'''<section class="sg" id="start"><div class="sg-w"><div class="sg-h"><p class="sg-eye">Getting started</p><h2>You can start without switching systems or moving your data. <span>We do most of the setup work ourselves.</span></h2></div>
<ol class="sg-steps sg-steps-4 sg-steps-5">{steps}</ol><p class="sg-cta"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a></p></div></section>'''


SECURITY = ["We sign a BAA with every practice and surgery center before any patient data is shared",
            "Data is encrypted in transit and at rest",
            "Every view and change is recorded in an audit log",
            "Patient data isn't used to train AI models for anyone else, and a clinician reviews every AI draft"]

def security():
    li = "".join(f"<li>{CHK}<span>{E(x)}</span></li>" for x in SECURITY)
    return f'''<section class="sg sg-band" id="security"><div class="sg-w sg-split"><div class="sg-h"><p class="sg-eye">Security</p><h2>Arrow is HIPAA compliant. <span>Your patients' data stays under your control.</span></h2>
<p><a href="{MAIN_URL}/security">How Arrow protects patient data{ARROW}</a></p></div><ul class="sg-list">{li}</ul></div></section>'''


def full_ehr():
    return f'''<section class="sg"><div class="sg-w sg-ehr"><div class="sg-h"><h2>If you decide to replace your EMR later, Arrow has a full EHR too. <span>We move your charts, schedule and balances over at no cost, and the parts of Arrow you already use carry on as before. A new center can run on it from the first case.</span></h2>
<p class="sg-cta"><a class="fb fb-blue" href="{MAIN_URL}/platform/ehr">See the Arrow EHR{ARROW}</a></p></div></div></section>'''


# ------------------------------------------------------------------ coming next
# Dec 11, Yaniv shared oathsurgical.com/for-surgeons as a roadmap reference. These are on Arrow's surgery roadmap and
# are not built yet, so every card says Coming. Grouped like the case: before, in the OR, after, and the business.
NEXT = [
    ("Before surgery", "Global period tracking", "Each surgery starts its 10 or 90 day global period, so follow-ups inside it are flagged before a claim goes out."),
    ("In the OR", "Op notes drafted live in the OR", "Arrow listens during the case and drafts the op note as it happens, so the surgeon only reviews and signs."),
    ("After surgery", "Recovery and outcomes", "Patient-reported outcomes and recovery check-ins by text, linked back to the procedure that started them."),
    ("The business", "Surgeon scorecards", "Case time, cost per case, complications and readmissions by surgeon and procedure, side by side."),
    ("The business", "Underpayment reports", "What each payer pays per CPT code, tracked over time, with short payments gathered into one report per payer."),
]

def coming():
    ico = {"Global period tracking": "r-global", "Op notes drafted live in the OR": "r-opnote", "Recovery and outcomes": "r-recovery",
           "Surgeon scorecards": "r-scorecard", "Underpayment reports": "i-underpay"}
    cards = "".join(f'<article class="sg-c">{icon(ico[t]) if t in ico else ""}<h3>{E(t)}</h3><p>{E(d)}</p></article>' for k, t, d in NEXT)
    return f'''<section class="sg" id="next"><div class="sg-w"><div class="sg-h"><h2>These surgery features are still in development. <span>Tell us on your demo which one matters most.</span></h2></div>
<div class="sg-next">{cards}</div></div></section>'''


# ------------------------------------------------------------------ founder
def founder():
    # Draft for Yaniv to edit (Dec 11): no claims about customers or results, since Arrow has none to show yet.
    return '''<section class="sg sg-band"><div class="sg-w sg-fd"><blockquote><p>Surgical practices do some of the hardest work in medicine, then lose hours and money to systems that were never built for a case. We're building Arrow to handle the auth, the op note, the claim and the payout inside the systems your practice already runs on, so your staff can spend their day on patients instead of portals.</p>
<footer><b>Yaniv Sadka</b><span>Founder, Arrow</span></footer></blockquote></div></section>'''


# ------------------------------------------------------------------ FAQ
# Dec 17, Yaniv: "Look how they built their pages and q&a we will need to answer much of the same". The questions surgical
# practices and ASCs ask about this kind of product (as mirahealth.care's product, ASC and trust pages answer them), grouped
# by topic and answered from what Arrow does today. Facts come from the main site's own answers (AI receptionist, billing,
# pricing, security and switching pages). Anything not built yet says so.
FAQ = [
    ("Arrow and your EMR", [
        ("Do we have to switch EMRs?", "No. Arrow works with the EMR and surgery center software you use today. Your team keeps logging in to the system it knows, and the notes, documents and claim updates Arrow produces are written back to it."),
        ("Which EMRs does Arrow integrate with?", "Arrow integrates with Epic, athenahealth, ModMed, eClinicalWorks, NextGen and DrChrono for practices, and with SIS, HST Pathways and Provation for surgery centers. If you use something else, tell us on the demo and we'll tell you what connecting it takes."),
        ("What does Arrow read from our EMR, and what does it write back?", "Arrow reads the schedule, charts, referrals, insurance and preference cards. It writes back signed notes, documents, appointment changes and claim updates. We go through the exact list for your system with you before anything is switched on."),
        ("Which surgical specialties is Arrow for?", "Any surgical specialty, including orthopedics, spine, neurosurgery, ENT, plastics, podiatry, ophthalmology, GI, general surgery, urology and pain. Most of the examples on this page come from orthopedics and spine, where coding, global periods and implants take the most work."),
        ("Can we start with one piece?", "Yes. Most groups start with the phones, case readiness or billing at one location. We connect it to your systems, set it up with the people who will use it, and add the rest once it's working."),
        ("How long does it take to go live?", "We agree a go-live date with you on the walkthrough and plan backwards from it. Most of the setup work is ours: connecting your systems, setting up call scripts, forms, payer rules and payout contracts, and testing with your team before anything reaches a patient."),
        ("What does Arrow cost?", "We price Arrow for Surgery by the pieces you use and the number of surgeons, and give you a number on the demo. There are no setup or onboarding fees. The voice agent is billed by usage."),
        ("Can we replace our EMR with Arrow later?", "Yes. Arrow also has a full EHR for practices and surgery centers. If you decide to move, we migrate your patients, charts, appointments and balances at no cost, and the parts of Arrow you already use carry on as before."),
        ("Do we have to join a network or sell to anyone?", "No. Arrow is software. You keep your practice and your surgery center, your payer contracts and your referral relationships. There is no network to join and no ownership to give up."),
    ]),
    ("Phones and the front desk", [
        ("What does Anna do on the phone?", "Anna is Arrow's AI receptionist. She answers your practice number at any hour, books, moves and cancels visits, checks insurance, answers questions about a bill and takes messages. Each call lands in the inbox with a summary and the transcript."),
        ("Can Anna book into our EMR's schedule?", "Yes. Anna books into the same schedule your front desk uses, so a visit she books shows up in your EMR like any other."),
        ("How does Anna handle a post-op call?", "A patient who describes a symptom after surgery goes to your nurses as an urgent conversation, with a summary so they don't have to repeat themselves. Anyone with severe symptoms is told to call 911. Anna doesn't give medical advice."),
        ("Can Anna take over from our after-hours answering service?", "She can take most of its work. Anna answers at any hour, books and moves visits and takes messages, and calls about symptoms reach your nurses as urgent first thing."),
        ("Which languages does Anna speak?", "More than 90, including Spanish, Mandarin, Cantonese, Vietnamese, Filipino, Arabic, Korean and Russian. She answers in the language the caller speaks, and your team reads the summary in English."),
        ("Does Anna work with our phone system?", "Anna answers on your practice's existing number on a real phone line. Tell us your phone provider on the demo and we'll show you how calls reach her."),
    ]),
    ("Referrals, faxes and intake", [
        ("Can Arrow sort the faxes we get?", "Yes. A referral fax is read, matched to the patient and filed on the chart, and Anna texts the patient to book a consult. Records, clearances and labs that arrive by fax are attached to the case they belong to."),
        ("Do patients fill out intake forms online?", "Yes. Patients get a link by text or email for intake, consents and payment, and they can finish it on their phone before the visit."),
        ("Does Arrow check insurance before the case?", "Yes. Each case is checked with the payer a week, 72 hours and the morning before. If a Medicare Advantage plan has replaced original Medicare, Arrow moves the case to the plan that pays and the copay is collected before the patient arrives."),
        ("Does Arrow handle prior auths?", "Arrow catches each case that needs a prior auth when it is booked, drafts the request from the chart and tracks it until the payer answers. If the procedure changes, such as a second level, the auth is flagged while the payer still accepts an update."),
    ]),
    ("Op notes and documentation", [
        ("Does Arrow write op notes?", "Arrow drafts the op note from the preference card and the case record: procedure, implants, findings and codes. The surgeon confirms each item and signs, and the signed note is written back to your EMR. The payer-aware scribe also checks the note against the patient's plan and texts the surgeon when something the payer needs is missing. Op notes drafted live while Arrow listens in the OR are coming too."),
        ("Does Arrow write clinic notes too?", "Yes. In clinic, the note drafts from the conversation in the room, with the exam, imaging and plan, and the surgeon reviews and signs it."),
        ("Who is responsible for what goes in the note?", "The surgeon. Arrow drafts and checks, and nothing is filed or billed until the surgeon signs."),
    ]),
    ("Billing, coding and denials", [
        ("Does Arrow do our billing?", "Yes. Arrow is your billing team. It codes each case from the signed note, builds the facility and professional claims, works every denial at least every 30 days and tracks IDR cases. Your staff can see every claim and step in on any of them."),
        ("We have our own billers. Is this for us?", "Yes. Arrow does the billing either way. If you keep billers on staff, they oversee the queues and make the judgment calls while Arrow does the repetitive work. If you'd rather hand it all off, our billing team works the claims for you."),
        ("How does Arrow reduce denials?", "Each claim is checked before it goes out: the auth, eligibility, the specificity of each diagnosis code, modifiers and the payer's rules. When a denial still comes back, it is sorted by reason with the note and claim side by side, and the correction or appeal is drafted for your biller."),
        ("Does Arrow check our coding?", "Yes. Arrow reads each signed op note against the codes billed and the patient's plan, and flags codes the note supports but the claim left out, notes that won't support a billed line, auth mismatches and charges priced under the area. The surgeon confirms every change, and nothing is billed that the note doesn't support."),
        ("Does Arrow track global periods?", "Global period tracking is coming. Each surgery will start its 10 or 90 day period, and follow-up visits inside it will be flagged before a claim goes out."),
        ("Does Arrow find underpayments?", "Underpayment reports are coming. They will track what each payer pays per CPT code over time and gather short payments into one report per payer."),
        ("How does Arrow handle out-of-network cases and IDR?", "Before the case, Arrow checks out-of-network benefits and whether the plan is self-funded or fully insured, which decides where a dispute goes. When the EOB posts, each underpaid CPT line gets its own clock for open negotiation and the four-day filing window. Arrow builds the evidence package from the chart, batches lines that can go together and tracks the offer and the award, which payouts then split by each physician's contract. Disputes are filed in the federal IDR portal."),
        ("Can Arrow work out what each surgeon is paid?", "Yes. Collections are split per patient and CPT code across surgeon, assistant, anesthesia and the facility, using each physician's contract, with salary draws, overhead and IDR shares on each line and a statement every surgeon can follow."),
        ("Are claims submitted electronically today?", "Claims are built and checked in Arrow today. The clearinghouse connection that submits them and posts remittances is in progress, and we'll walk you through its status on the demo."),
    ]),
    ("Surgery centers", [
        ("Our billing is outsourced today. Can Arrow replace that company?", "Yes. Arrow takes over the billing from the outside company, so no share of collections goes to a vendor. Denial patterns are flagged at the third denial instead of months later, every denied claim is worked at least every 30 days, and your billing manager sees each one, its reason and how long since it was last worked."),
        ("Do our surgeons have to use Arrow?", "No. Arrow works from the op notes and schedule already in your center's software, so independent surgeons don't need a login. The payer-aware scribe texts the surgeon a short question when the op note leaves out something the patient's plan requires, and the answer goes into the note in your EMR."),
        ("We run more than one center. Does Arrow handle that?", "Yes. Case boards, claims and the owner view can be filtered by location, so you see each center on its own and all of them together."),
        ("Can we start a new center on Arrow?", "Yes. If you're opening a new center, you can run it on the Arrow EHR from the first case instead of setting up separate systems for scheduling, charting and billing."),
        ("Does Arrow replace our ASC's software?", "No. Arrow works inside SIS, HST Pathways or Provation. Your staff keep the system they use, and Arrow takes on the billing, case readiness, auths and the follow-up calls."),
        ("What if our EMR vendor blocks outside software?", "Your claims, payer rules, denial history and work queues live in Arrow, so the billing keeps going. If you ever decide to leave the EMR, Arrow has its own EHR and we move your charts over at no cost."),
        ("How is the facility claim different from the professional claim?", "The facility claim covers the center's part of the case: the room, nursing, recovery, supplies and implants. The surgeon and anesthesia bill their professional claims separately. Arrow builds both from the same signed note and keeps them apart."),
        ("How does Arrow handle implants and supplies?", "Preference cards, the implant log and supply costs sit on the case, so implants reach the facility claim and cost per case is known the day of surgery."),
        ("How does Arrow know a case is ready?", "Arrow keeps a work queue sorted by day of surgery and urgency. For every case it shows what this procedure, payer and facility require, what is still outstanding, and when to follow up, so a missing H&P, consent, clearance or auth turns up days before surgery."),
    ]),
    ("Security and privacy", [
        ("Is Arrow HIPAA compliant?", "Yes. We sign a BAA with every practice and surgery center before any patient data is shared."),
        ("How is our data protected?", "Data is encrypted in transit and at rest on HIPAA-eligible hosting, with role-based permissions, two-step sign-in for every user, an audit log of every view and change, and automated backups with tested restores."),
        ("Do you train AI on our patients' data?", "No. Patient data is used to provide the service to your practice and isn't used to train models for anyone else. A clinician reviews every AI draft."),
    ]),
]

# Dec 17 rework: the home page keeps the questions a practice or center owner asks first; each product page has its own.
HOME_FAQ = ["Do we have to switch EMRs?", "Which EMRs does Arrow integrate with?", "Which surgical specialties is Arrow for?",
            "Does Arrow do our billing?", "Our billing is outsourced today. Can Arrow replace that company?", "Do our surgeons have to use Arrow?",
            "What if our EMR vendor blocks outside software?", "Can we start with one piece?", "How long does it take to go live?",
            "What does Arrow cost?", "Is Arrow HIPAA compliant?", "Do you train AI on our patients' data?"]

def home_faq():
    qa = {q: a for _, qs in FAQ for q, a in qs}
    return [("", [(q, qa[q]) for q in HOME_FAQ])]

def faq(groups_=None, title="Questions"):
    groups_ = groups_ or FAQ
    groups = ""
    for g, qs in groups_:
        items = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in qs)
        groups += (f'<h3 class="sg-fq-h">{E(g)}</h3>' if g and len(groups_) > 1 else "") + f'<div class="faq">{items}</div>'
    ld = json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for _, qs in groups_ for q, a in qs]})
    return (f'<section class="lp lp-faq" id="faq"><div class="sx-sec sx-faq"><h2>{E(title)}</h2><div class="sg-fq">{groups}</div></div></section>'
            f'<script type="application/ld+json">{ld.replace("</", "<\\/")}</script>')


def close():
    src = lambda w: lp.close_src(lp.CLOSE_ART, w)
    return f'''<section class="lp lp-close"><div class="frame"><h2>See Arrow on your own cases.</h2>
<p class="lc-btns"><a class="fb fb-dark" href="/demo">Book a demo{ARROW}</a><a class="fb lc-tour" href="/tour">Watch the tour</a></p></div>
<div class="lc-art" aria-hidden="true"><img src="{src(1200)}" srcset="{src(1200)} 1200w, {src(2400)} 2400w, {src(3168)} 3168w" sizes="100vw" width="3168" height="1344" alt="" loading="lazy" decoding="async"></div></section>'''


def call():
    # the main site's links in the call section point back to runonarrow.com
    return calls.spec_section("orthopedics").replace('href="/platform/', f'href="{MAIN_URL}/platform/')


# ------------------------------------------------------------------ page
def V(path):
    return hashlib.md5(open(os.path.join(OUT, path.lstrip("/")), "rb").read()).hexdigest()[:8]

def header():
    # Dec 17, Yaniv: a Products menu with Front office, Visit and Back office, and a page for each product (products.py)
    links = ('<button type="button" data-mega="m-prod" aria-expanded="false" aria-controls="m-prod">Products</button>'
             + "".join(f'<a href="{u}">{t}</a>' for t, u in (("How it works", "/#emr"), ("Tour", "/tour"), ("Questions", "/#faq"))))
    return f'''<header class="hdr sg-hdr"><div class="wrap">
<a class="logo" href="/" aria-label="Arrow for Surgery home">{logo_html()}<span class="sg-for">for Surgery</span></a>
<nav class="nav" aria-label="Main">{links}</nav>
<div class="hdr-cta"><a class="btn btn-cta" href="/demo">Book a demo</a></div>
<button class="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button></div>{prd.menu()}</header>'''

def footer():
    return f'''<footer class="ftr sg-ftr"><div class="wrap">
<div class="stack"><a class="logo" href="/" aria-label="Arrow for Surgery home">{logo_html()}</a><p class="ftr-tag">Arrow for Surgery is the AI operating system for surgical practices and ASCs. It works inside the EMR you already use and does your billing.</p></div>
<div><h2 class="fh">Arrow</h2><ul><li><a href="/demo">Book a demo</a></li><li><a href="{MAIN_URL}">Arrow for every specialty</a></li><li><a href="{MAIN_URL}/security">Security and HIPAA</a></li><li><a href="{MAIN_URL}/company">About and contact</a></li></ul></div>
<div class="legal"><span>© 2026 Arrow. Product screens show sample data. <a href="{MAIN_URL}/privacy">Privacy</a>&ensp;<a href="{MAIN_URL}/terms">Terms</a></span><span>HIPAA compliant, with a BAA for every practice</span></div>
</div></footer>'''

TITLE = "Arrow for Surgery | The AI operating system for surgical practices and ASCs, inside your EMR"
DESC = ("Arrow is the AI operating system for surgical practices and surgery centers in any specialty. It works inside the EMR "
        "you already use, does the billing in place of an outside billing company, and handles the phones, case readiness, op notes, IDR and physician payouts.")

def head(title, desc, path):
    css = "".join(f'<link rel="stylesheet" href="/assets/{c}?v={V("assets/" + c)}">' for c in ("tokens.css", "site.css", "system.css", "book.css", "mobile.css", "surgery.css"))
    # Dec 17, mobile pass: the film's poster is the largest thing on the home page's first screen, so it is fetched early,
    # the 960 px cut on phones and the full one elsewhere (homeparts.film picks the same one).
    if False:  # Dec 17 rework: the home page no longer opens on the film
        pv = f"/img/video/surgery-tour-poster{{}}.webp?v={SURG_FILM_V}"
        css += (f'<link rel="preload" as="image" href="{pv.format("-960")}" media="(max-width: 699px)" fetchpriority="high">'
                f'<link rel="preload" as="image" href="{pv.format("")}" media="(min-width: 700px)">')
    return f'''<!DOCTYPE html><html lang="en"><head>{GTAG}<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><script>/Mac|iPhone|iPad|iPod/.test(navigator.platform)||(document.documentElement.classList.add('nf'),document.documentElement.style.setProperty('--apl','Inter'))</script>
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><meta name="robots" content="noindex,follow"><link rel="canonical" href="{SITE}{path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Arrow for Surgery"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{SITE}{path}"><meta property="og:image" content="{SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{SITE}/og.png">
<meta name="theme-color" content="#FFFFFF"><meta name="color-scheme" content="light only">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=swap" rel="stylesheet"></noscript>
{css}<link rel="icon" href="/assets/arrow-icon.ico?v=a2" sizes="48x48"><link rel="icon" href="/assets/arrow-icon.svg?v=a2" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/arrow-touch-icon.png?v=a4" sizes="180x180"></head>'''

SPECIALTIES = ["Orthopedics", "Spine", "Neurosurgery", "ENT", "Plastic surgery", "Podiatry", "Ophthalmology", "GI and endoscopy",
               "General surgery", "Urology", "Pain management", "Gynecologic surgery", "Oral and maxillofacial surgery", "Multi-specialty surgery center", "Something else"]
BOOK_JS = [('placeholder="Lakeside Dermatology, or lakesidederm.com"', 'placeholder="Midtown Orthopedics, or midtownortho.com"'),
           ('<span>Practice name or website</span>', '<span>Practice or surgery center</span>'),
           ('placeholder="Your EMR and billing, like Epic, athenahealth"', 'placeholder="Your EMR and ASC software, like ModMed or SIS"')]

def surgery_form(h):
    """The demo request form, in surgical terms: surgical specialties, surgeons instead of clinicians, EMR and ASC software."""
    opts = '<option value="">Choose one</option>' + "".join(f'<option>{E(x)}</option>' for x in SPECIALTIES)
    h = re.sub(r'(<select[^>]*name="specialty"[^>]*>).*?(</select>)', lambda m: m.group(1) + opts + m.group(2), h, flags=re.S)
    for old, new in (("Practice name or website", "Practice or surgery center"), (">Clinicians <", ">Surgeons <"),
                     ('placeholder="EHR and billing, e.g. athenahealth, Kareo"', 'placeholder="Your EMR and ASC software, e.g. ModMed, SIS"')):
        h = h.replace(old, new)
    return h

def modal():
    # Demo requests go to the same /api/lead as the main site, marked as coming from the surgery site.
    m = book_modal()
    m = m.replace('<form class="bk-form" novalidate>', '<form class="bk-form" novalidate><input type="hidden" name="site" value="surgery">', 1)
    m = m.replace("A live look at Arrow, set up around how your practice runs.", "A live look at Arrow, set up around your practice or surgery center.")
    m = m.replace('href="/try"', f'href="{MAIN_URL}/try"')
    # Dec 17 (Yaniv): the left panel spoke to the main site's EHR switch. On the surgery site Arrow plugs into the EMR the
    # practice already uses and does the billing, so there is no data migration to promise.
    m = surgery_form(m)
    for old, new in (("See your practice run on Arrow", "See Arrow work inside your EMR"),
                     ("A live walkthrough on your own workflows", "A walkthrough on cases like yours, in the EMR you already use"),
                     ("Your data migrated for you, free", "How Arrow does your billing, from the signed op note to the payment"),
                     ("Live on your date, with training for every role", "No new login for your surgeons or your staff"),
                     ("add a few details about your practice.", "add a few details about your practice or surgery center.")):
        assert old in m, old
        m = m.replace(old, new)
    return m

def scripts():
    return '<script src="/api/ph" async></script>' + "".join(f'<script src="/assets/{j}?v={V("assets/" + j)}" defer></script>' for j in ("site.js", "mobile.js", "book.js"))

def PAGES():
    return ["index.html", "demo/index.html", "tour/index.html"] + [f"{p['slug']}/index.html" for p in prd.PRODUCTS]

LOCAL = "|".join(['demo"', 'tour"'] + [p["slug"] + '"' for p in prd.PRODUCTS])

def write(path, html_):
    fp = os.path.join(OUT, path.strip("/"), "index.html") if path != "/" else os.path.join(OUT, "index.html")
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    # links into the main site's pages (privacy, terms, the AI receptionist page) go to runonarrow.com
    html_ = re.sub(r'href="(/(?!assets/|img/|' + LOCAL + r'|#|")[^"]*)"', lambda m: f'href="{MAIN_URL}{m.group(1)}"', html_)
    open(fp, "w").write(html_)

def fits():
    # Dec 17 clarity pass: a drawing of Arrow sitting on top of the EMR, in place of three numbered paragraphs
    cols = "".join(f'<div class="fit-g"><p class="sg-k">{E(g)}</p>' + "".join(
        f'<a class="fit-p" href="/{x["slug"]}">{prd.icon_img(x, 36)}<span>{E(x["name"])}</span></a>' for x in prd.in_group(g)) + "</div>" for g in prd.GROUPS)
    logos = "".join(f'<li><img src="/img/surgery/emr/{f}.webp?v=1" width="24" height="24" alt="" loading="lazy" decoding="async">{E(x)}</li>' for _, xs in EMRS for x, f in xs)
    up = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M4 7l4-4 4 4"/></svg>'
    dn = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M4 9l4 4 4-4"/></svg>'
    return f'''<section class="sg" id="emr"><div class="sg-w"><div class="sg-h"><p class="sg-eye">How it works</p><h2>Your EMR stays the record, and Arrow works on top of it.</h2></div>
<figure class="fit" aria-label="Arrow's six products sit on top of your EMR. Arrow reads the schedule, charts and insurance from it and writes notes, visits and claims back to it.">
<div class="fit-a"><p class="fit-t">Arrow</p><div class="fit-gs">{cols}</div></div>
<div class="fit-io"><span>{dn}Reads the schedule, charts and insurance</span><span>{up}Writes back notes, visits and claims</span></div>
<div class="fit-e"><p class="fit-t">Your EMR</p><ul class="fit-l">{logos}</ul></div></figure>
<p class="sg-fine">Arrow connects under a BAA. Product names are trademarks of their owners and don't imply partnership.</p></div></section>'''


def biller():
    labels = [("j-claim", "Billing done in Arrow"), ("j-surgery", "Surgeons answer by text"), ("i-denial-240", "Denial patterns caught early"), ("j-daybefore", "A person when you need one")]
    lis = "".join(f'<li><img src="/img/surgery/{i}.webp?v={ART_V}" width="40" height="40" alt="" loading="lazy" decoding="async">{E(t)}</li>' for i, t in labels)
    return f'''<section class="sg sg-band" id="centers"><div class="sg-w"><div class="sg-h"><p class="sg-eye">Billing</p><h2>Arrow does your billing, and your surgeons never need a login.</h2></div>
<figure class="ba"><img src="/img/surgery/readiness-1000.webp?v={ART_V}" srcset="/img/surgery/readiness-1000.webp?v={ART_V} 1000w, /img/surgery/readiness-1600.webp?v={ART_V} 1600w" sizes="(max-width: 1000px) 100vw, 1000px" width="1000" height="472" alt="Loose claim papers on the left and a neat stack of finished claims on the right" loading="lazy" decoding="async">
<figcaption><span>An outside billing company</span><span>Arrow</span></figcaption></figure>
<ul class="ba-l">{lis}</ul></div></section>'''


HOME_H1 = "Arrow runs the front office, the visit and the billing, inside your EMR."
HOME_P = "Arrow answers your phones, gets each case authorized, checks every op note and does your billing."
HOME_FACTS = [("Works inside your EMR", ""), ("Arrow is the biller", ""), ("Every surgical specialty", "")]

def home():
    # Dec 17, Yaniv: "rework our entire surgery site, it's too complicated". One promise, then a few short sections: the
    # hero with the payer-aware scribe playing a case, how Arrow fits your EMR, the products, what changes for a center,
    # questions and the close. The film and click-through demo stay on /tour.
    body = (prd.hero("Arrow for Surgery", HOME_H1, HOME_P, HOME_FACTS, prd.CASE_PANEL) + prd.tiles() + fits() + biller()
            + faq(home_faq()) + close() + prd.PANEL_JS)
    return page_shell(TITLE, DESC, "/", body, "home")

def page_shell(title, desc, path, body, cls=""):
    return (head(title, desc, path) + f'<body class="{cls} sg-site sg-v4"><a class="skip" href="#content">Skip to content</a>' + header()
            + f'<main id="content">{body}</main>' + footer()
            + '<div class="mcta sg-mcta"><a class="btn btn-cta" href="/demo">Book a demo</a></div>' + scripts() + MOBILE_JS + modal() + "</body></html>")

def product_page(slug):
    p = prd.BY[slug]
    return page_shell(f'{p["name"]} | Arrow for Surgery', p["p"], f"/{slug}", prd.page_body(slug, faq, close()))

# Phones (Dec 11): the Book a demo bar shows once the hero's button has scrolled away, and hides again at the closing
# band (which has its own button) and while the menu is open. The tour row counts which screen is showing.
MOBILE_JS = """<script>(function(){var bar=document.querySelector('.sg-mcta');if(bar&&'IntersectionObserver' in window){
var heroIn=true,closeIn=false,b=document.querySelector('.hq-btn'),c=document.querySelector('.lp-close');b=b||document.querySelector('.xh-btn');
function set(){bar.classList.toggle('sg-on',!heroIn&&!closeIn);}
if(b)new IntersectionObserver(function(e){heroIn=e[0].isIntersecting||e[0].boundingClientRect.top>0;set();}).observe(b);
if(c)new IntersectionObserver(function(e){closeIn=e[0].isIntersecting;set();},{rootMargin:'0px 0px 0px 0px'}).observe(c);}
var row=document.querySelector('[data-mt] .sg-mt-row'),num=document.querySelector('[data-mt] .sg-mt-n span');
if(row&&num){var cs=row.children,raf=0;row.addEventListener('scroll',function(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;
var w=cs[0].getBoundingClientRect().width||1,i=Math.round(row.scrollLeft/(w+12));num.textContent=Math.max(1,Math.min(cs.length,i+1));});},{passive:true});}
})();</script>"""

def tour_page():
    """/tour: the surgery center film and click-through demo (tour.py). The header's section links point back to the home page."""
    hdr = header().replace('href="#', 'href="/#')
    return tour.page(head, hdr, footer(), scripts(), modal(), ARROW)


def demo():
    """No-JavaScript fallback for the dialog, which every /demo link opens: the dialog's form, open on the page."""
    body = (f'<section class="sg"><div class="sg-w sg-h"><h1 class="sg-h1">See Arrow on your own cases.</h1>'
            f'<p>Tell us about your practice or surgery center. We\'ll send a 30-minute video call invite, and on the call we\'ll show Arrow working inside the EMR you use and doing your billing, with no new login for your surgeons.</p>'
            f'<p><a class="fb fb-blue" href="/demo" data-bk-open>Open the form{ARROW}</a></p>'
            f'<p>Or email <a href="mailto:team@runonarrow.com">team@runonarrow.com</a>.</p>'
            # the plain form works without JavaScript, for people and for AI agents booking for someone
            f'<h2 class="h4" style="margin-top:28px">Or request a time with this short form</h2>' + surgery_form(request_form(site="surgery", p="sq"))
            + '<ul class="sg-tiles" aria-hidden="true">' + "".join(f'<li><img src="/img/surgery/j-{t}.webp?v={ART_V}" width="56" height="56" alt=""></li>' for t in ("referral", "consult", "auth", "booked", "daybefore", "surgery", "claim", "payout")) + '</ul></div></section>')
    return (head("Book a demo | Arrow for Surgery", DESC, "/demo") + '<body class="sg-site">' + header() + f'<main id="content">{body}</main>' + footer()
            + scripts() + modal() + "</body></html>")


def copy_used():
    """Copy the main site's files that the pages reference, and nothing else."""
    for p in PAGES():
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
    # audio for the sample call, fonts and images referenced from CSS and scripts
    for d in ("audio/calls",):
        for f in os.listdir(os.path.join(MAIN, d)):
            if f.startswith("orthopedics"):
                os.makedirs(os.path.join(OUT, d), exist_ok=True); shutil.copy2(os.path.join(MAIN, d, f), os.path.join(OUT, d, f))
    for css in os.listdir(os.path.join(OUT, "assets")):
        if not css.endswith((".css", ".js")): continue
        for u in re.findall(r"""url\(['"]?(/[^'")]+)""", open(os.path.join(OUT, "assets", css)).read()) + re.findall(r"""['"](/img/[^'"?]+)""", open(os.path.join(OUT, "assets", css)).read()):
            src = os.path.join(MAIN, u.lstrip("/").split("?")[0]); dst = os.path.join(OUT, u.lstrip("/").split("?")[0])
            if os.path.isfile(src) and not os.path.exists(dst):
                os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(src, dst)


def main():
    if os.path.exists(OUT):
        for k in os.listdir(OUT):
            if k in ("api", "vercel.json", "package.json"): continue
            p = os.path.join(OUT, k); shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    os.makedirs(OUT, exist_ok=True)
    shutil.copytree(os.path.join(MAIN, "assets"), os.path.join(OUT, "assets"))
    shutil.copy2(os.path.join(HERE, "surgery.css"), os.path.join(OUT, "assets", "surgery.css"))
    bj = os.path.join(OUT, "assets", "book.js"); b = open(bj).read()  # the booking details step, in surgical terms
    for old, new in BOOK_JS:
        assert old in b, old
        b = b.replace(old, new)
    open(bj, "w").write(b)
    for f in ("tour.css", "tour.js"):
        shutil.copy2(os.path.join(HERE, f), os.path.join(OUT, "assets", f))
    # the surgery center film and its call audio (tour.py); made by film_tour.cjs and kept in surgery-src/media/
    for d, sub in (("video", "img/video"), ("audio", "audio/tour")):
        src = os.path.join(HERE, "media", d)
        if os.path.isdir(src):
            os.makedirs(os.path.join(OUT, sub), exist_ok=True)
            for f in os.listdir(src): shutil.copy2(os.path.join(src, f), os.path.join(OUT, sub, f))
    shutil.copy2(os.path.join(HERE, "og.png"), os.path.join(OUT, "og.png")) if os.path.exists(os.path.join(HERE, "og.png")) else None
    for f in ("favicon.ico", "apple-touch-icon.png", "robots.txt"):
        src = os.path.join(HERE, f) if os.path.exists(os.path.join(HERE, f)) else os.path.join(MAIN, f)
        shutil.copy2(src, os.path.join(OUT, f))
    os.makedirs(os.path.join(OUT, "api"), exist_ok=True)
    shutil.copy2(os.path.join(MAIN, "api", "lead.js"), os.path.join(OUT, "api", "lead.js"))
    shutil.copy2(os.path.join(MAIN, "api", "_mail.js"), os.path.join(OUT, "api", "_mail.js"))  # booker confirmation + lead to team@
    shutil.copy2(os.path.join(MAIN, "api", "ph.js"), os.path.join(OUT, "api", "ph.js"))
    shutil.copy2(os.path.join(HERE, "vercel.json"), os.path.join(OUT, "vercel.json"))
    write("/", home())
    write("/demo", demo())
    write("/tour", tour_page())
    for p in prd.PRODUCTS:
        write(f"/{p['slug']}", product_page(p["slug"]))
    os.makedirs(os.path.join(OUT, "img", "video"), exist_ok=True)
    open(os.path.join(OUT, "img", "video", "surgery-asc.vtt"), "w").write(tour.vtt())
    for p in PAGES():  # no link may lead to a page this site doesn't have
        for u in re.findall(r'href="(/[^"#?]*)', open(os.path.join(OUT, p)).read()):
            assert u in ("/", "/demo", "/tour") or u.strip("/") in prd.BY or u.startswith(("/assets/", "/img/")), f"{p}: link to {u}"
    copy_used()
    n = sum(len(fs) for _, _, fs in os.walk(OUT))
    print(f"surgery site: {n} files in {OUT}")

if __name__ == "__main__":
    main()
