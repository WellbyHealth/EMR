"""Versus pages: /versus and /versus/<competitor>, laid out like ramp.com/versus and warp.co/versus pages
(a confident hero, the reasons practices switch, an at-a-glance check table, then the fine print).

Rules for this file (false comparative claims are a legal risk, so the site must stay accurate):
- Competitor facts come only from the competitor's own public pages, linked in `sources` with the date checked.
  When their pages don't describe something, the cell says "Not listed", never a cross.
- A cross for a competitor only where their own page shows it (for example, no published price).
- The Arrow column is Arrow as it is today, from compare.A and the Features page. What isn't connected yet
  (clearinghouse, Surescripts, labs, video) has its own rows, marked "Not yet", and every page lists where the
  competitor is ahead. No ratings, quotes, logos or customer numbers for Arrow that we can't back up.
Called from more.build() with build.py's globals. Older /compare URLs redirect here (vercel.json).
"""
from html import escape as E

import compare
from compare import A, C as OLD

CHECKED = "December 9, 2026"

# ------------------------------------------------------------------ competitors added for /versus
NEW = [
dict(slug="eclinicalworks", name="eClinicalWorks", group="medical", checked=CHECKED,
  lead="eClinicalWorks is one of the largest ambulatory EHR vendors, with published per-provider prices, the Sunoh.ai scribe sold separately and the healow patient apps. Arrow is a newer, AI-first platform with the scribe included and the business side of the practice built in.",
  card="A large ambulatory EHR with published per-provider prices.",
  pitch="eClinicalWorks starts at $499 a provider for the EHR, and the AI scribe is extra. Arrow is $249 a clinician with the scribe included.",
  them_if=["You need live claims, labs and e-prescribing on a long-established EHR today.",
           "You want to outsource billing to a service priced on collections.",
           "You want 24/7 phone support and a large vendor behind the product."],
  us_if=["You want the AI scribe in the price instead of a second subscription.",
         "You sell memberships, packages or supplements as well as visits.",
         "You want bills, card spend and the owner view on the same record, and are comfortable with a newer product."],
  ahead=["eClinicalWorks says 180,000+ physicians and NPs use its EHR. Arrow is newer.",
         "Live e-prescribing with formulary checking, a patient portal and referral management are in every plan.",
         "RCM as a service for 2.9% of collections, for practices that want billing handled for them. Arrow has no billing service.",
         "healow TeleVisits for telehealth. Arrow's video visits aren't on a live two-way video service yet.",
         "healow Genie, an AI contact center that answers patient calls around the clock."],
  sources=[("eClinicalWorks pricing", "https://www.eclinicalworks.com/products-services/pricing/"), ("eClinicalWorks home page", "https://www.eclinicalworks.com/"),
           ("Sunoh.ai on eClinicalWorks", "https://www.eclinicalworks.com/sunoh-ai-medical-scribe-technology-for-clinical-documentation/")],
  price_q="eClinicalWorks publishes $499 a month per provider for the EHR and $599 with practice management, and RCM as a service at 2.9% of collections. Its Sunoh.ai scribe is listed separately at $149 per user a month on a limited-time offer, and it says additional charges may apply. Arrow is $249 per clinician a month with the AI scribe included, revenue cycle management as an optional add-on and voice AI billed by usage."),

dict(slug="epic", name="Epic", group="medical", checked=CHECKED,
  lead="Epic is the EHR most large health systems run. Independent practices usually reach it through a hospital's Community Connect program or Epic's Garden Plot hosting for larger groups. Arrow is built for independent practices of any size, with a published price.",
  card="The health-system EHR, reached through a hospital or Garden Plot.",
  pitch="Epic is built for health systems. Arrow is built for the independent practice, with a price on its website and free data migration.",
  them_if=["You're affiliated with a health system that offers Epic through Community Connect.",
           "You need to share one record with a hospital and its referring network.",
           "You're a large group that can take on an Epic implementation."],
  us_if=["You're an independent practice that wants to choose its own software and see the price up front.",
         "You want the phone line, the inbox, payments and the back office in the same system as the chart.",
         "You want to go live with free migration rather than a long implementation, and are comfortable with a newer product."],
  ahead=["Epic is the most widely used EHR among large health systems, so records move easily between Epic organizations.",
         "Epic AI Charting drafts the note and queues orders, and Art, Penny and Emmie add AI for clinicians, billing and patients.",
         "MyChart, the patient app, with Emmie handling scheduling, bills and payment plans by chat and text.",
         "Garden Plot bundles partners such as Availity, Change Healthcare and Surescripts for claims and prescribing. Arrow isn't connected to a clearinghouse or Surescripts yet.",
         "Deep hospital, lab and specialty content built over decades."],
  sources=[("Epic: Garden Plot launch", "https://epic.com/epic/post/epic-launches-garden-plot-a-shared-environment-where-independent-medical-groups-can-grow"),
           ("Epic: AI Charting rollout", "https://www.epic.com/epic/post/epic-ai-charting-rolls-out-alongside-an-expanding-set-of-built-in-ai-capabilities/")],
  price_q="Epic doesn't publish prices. When it launched Garden Plot in 2022, Epic said it was for groups with more than 40 providers; smaller practices usually get Epic through a hospital's Community Connect program, on that hospital's terms. Arrow is $249 per clinician a month for the platform, with revenue cycle management as an optional add-on and voice AI billed by usage."),

dict(slug="nextgen", name="NextGen", group="medical", checked=CHECKED,
  lead="NextGen Office is NextGen Healthcare's cloud EHR and practice management system for independent practices with fewer than 10 providers, with ambient AI notes and optional billing services. Arrow is a newer, AI-first platform that adds the phone, payments and the business side, at a published price.",
  card="Cloud EHR and practice management for small practices.",
  pitch="NextGen Office gives small practices an EHR and billing. Arrow adds an AI receptionist, one inbox and the back office, at a price you can see today.",
  them_if=["You want a long-established, ONC-certified EHR with live claims, labs and e-prescribing now.",
           "You'd like a billing services team to run your revenue cycle.",
           "You need telehealth visits in the patient portal today."],
  us_if=["You want a published price per practitioner, with the AI scribe included.",
         "You want an AI receptionist answering your practice line day and night.",
         "You want bills, card spend and the owner view on the same record, and are comfortable with a newer product."],
  ahead=["NextGen has a long track record with independent practices. Arrow is newer.",
         "ONC-certified EHR with e-prescribing and connections to major labs. Arrow has no lab interfaces yet.",
         "Revenue cycle management with optional expert RCM services. Arrow has no billing service.",
         "Telehealth visits through the patient portal. Arrow's video visits aren't on a live two-way video service yet.",
         "NextGen says training and support come with no hidden charges."],
  sources=[("NextGen Office", "https://www.nextgen.com/products-and-services/nextgen-office"), ("NextGen Office Clinical AI", "https://www.nextgen.com/solutions/provider-experience/office-ambient-assist")],
  price_q="NextGen doesn't publish prices for NextGen Office; its page offers a demo and an ROI calculator. Arrow is $249 per clinician a month for the platform, with revenue cycle management as an optional add-on and voice AI billed by usage."),

dict(slug="practice-fusion", name="Practice Fusion", group="medical", checked=CHECKED,
  lead="Practice Fusion, a Veradigm company, is a cloud EHR for small practices at a published $199 per provider a month on an annual commitment, with e-prescribing and lab connections. Arrow is a newer, AI-first platform with an ambient scribe, an AI receptionist and the business side included.",
  card="A cloud EHR at $199 per provider, from Veradigm.",
  pitch="Practice Fusion is a charting tool. Arrow runs the whole practice, with an AI scribe and an AI receptionist, with the scribe and front desk tools on one record.",
  them_if=["You want a familiar, low-cost EHR with live e-prescribing, EPCS and lab connections today.",
           "You only need charting and prescribing, not the front desk or the back office.",
           "You're happy with an annual commitment."],
  us_if=["You want an ambient AI scribe drafting every note, included in the price.",
         "You want the phone, texts, payments and memberships on the same record as the chart.",
         "You'd rather pay $249 a month per clinician for the whole practice than $199 for charting plus separate tools, and are comfortable with a newer product."],
  ahead=["Practice Fusion has been used by small practices for years. Arrow is newer.",
         "EPCS is included in the provider license. Arrow isn't on Surescripts yet and has no EPCS.",
         "Access to hundreds of lab and imaging centers. Arrow has no lab interfaces yet.",
         "Three signing staff licenses and unlimited non-signing staff come with each provider license.",
         "Billing services and billing software are available now."],
  sources=[("Practice Fusion pricing", "https://www.practicefusion.com/pricing/"), ("Practice Fusion home page", "https://www.practicefusion.com/")],
  price_q="Practice Fusion publishes $199 a month per provider with an annual commitment, including three signing staff and unlimited non-signing staff. Billing services are priced separately. Arrow is $249 per clinician a month with the AI scribe included, staff who don't sign notes not charged, revenue cycle management as an optional add-on and voice AI billed by usage."),
]

PITCH = {
 "modmed": "ModMed built an EHR for each specialty. Arrow runs the whole practice, from the phone line to the bank account, at a price you can see before the demo.",
 "athenahealth": "athenahealth takes a percentage of your collections. Arrow is a flat $249 a clinician, with the AI scribe included.",
 "tebra": "Tebra sells bundles you get a quote for. Arrow is one plan, one price, with the scribe, the inbox and the back office included.",
 "drchrono": "DrChrono sells its scribe as an add-on on most plans. Arrow includes it, with one published price.",
 "elation": "Elation is built for primary care. Arrow runs any practice, front desk to back office, at a price on our website.",
 "jane": "Jane is built around booking. Arrow puts the phone, the chart, payments and the back office on one record.",
 "simplepractice": "SimplePractice charges extra for notes, claims and prescribing. Arrow includes the scribe and e-prescribing in one price.",
 "practice-better": "Practice Better is built for programs and coaching. Arrow is built for medical and hybrid practices.",
 "ona": "Ona and Arrow both put the practice on one record. Arrow adds the money: bills, card spend and an assistant across the chart and the books.",
 "sis": "SIS runs the surgery center. Arrow runs the clinic and the surgery center on one record.",
}

HIDDEN = {"ona"}  # Dec 9, Yaniv: Ona page off for now. Its data stays in compare.py and M below.
ALL = []
for c in OLD:
    if c["slug"] in HIDDEN: continue
    ALL.append(dict(c, checked=compare.CHECKED, pitch=PITCH[c["slug"]]))
ALL += NEW
ORDER = ["modmed", "athenahealth", "eclinicalworks", "epic", "nextgen", "tebra", "drchrono", "elation", "practice-fusion", "jane",
         "simplepractice", "practice-better", "sis"]
ALL.sort(key=lambda c: ORDER.index(c["slug"]))
BY = {c["slug"]: c for c in ALL}

# ------------------------------------------------------------------ the at-a-glance table
# (key, label). The first block is where Arrow leads; the second is where Arrow isn't there yet.
EDGE = [("price", "Price published on the website"), ("scribe", "Ambient AI scribe"), ("phone", "AI receptionist on your phone line"),
        ("inbox", "Calls, texts and voicemail in one inbox per patient"), ("pay", "Patient payments"), ("members", "Memberships and packages"),
        ("dispense", "Supplements sold from the chart"), ("money", "Bills and card spend next to revenue"), ("ask", "Ask questions across the chart and the money"),
        ("migrate", "Free data migration")]
GAPS = [("claims", "Live claims through a clearinghouse"), ("erx", "E-prescribing on Surescripts, with EPCS"), ("labs", "Lab interfaces"), ("video", "Video visits")]

# Y yes · A costs extra · P partly · N no (only when their own page shows it) · X not yet (Arrow) · missing key = not listed
ARROW = dict(
 price=("Y", "$249 per clinician a month"), scribe=("Y", "Included in the $249"), phone=("Y", "Anna answers day and night. Billed by usage"),
 inbox=("Y", "Calls, texts, voicemail and secure messages"), pay=("Y", "Tap to Pay on iPhone, cards on file, text-to-pay links"),
 members=("Y", "Monthly plans and prepaid packages"), dispense=("P", "Protocols, checkout and autoship. Orders simulated until a fulfillment partner is live"),
 money=("Y", "Vendor bills, approvals and card spend. Bank feeds not live yet"), ask=("Y", "Ask Anna, from your own records"),
 migrate=("Y", "Our team moves your charts, patients and balances"),
 claims=("X", "Built in, but not connected to a clearinghouse yet"), erx=("X", "Built in with safety checks. Not on Surescripts yet, no EPCS"),
 labs=("X", "Quest and Labcorp are planned"), video=("P", "Video room with the chart and scribe beside the call. Live two-way video service not connected yet"))

M = {
 "modmed": dict(price=("N", "Quote after a demo"), scribe=("Y", "ModMed Scribe"), phone=("U", "AI scheduling by text"), pay=("Y", "ModMed Pay, text-to-pay links"),
   money=("U", "Analytics for leadership"), claims=("Y", "RCM platform and RCM services team"), erx=("Y", "Prescriptions from the EHR"), labs=("Y", "Labs and interoperability")),
 "athenahealth": dict(price=("N", "A percentage of collections, quoted"), scribe=("Y", "Ambient Notes"), phone=("U", "Voice front desk announced"), inbox=("P", "Portal and app messaging"),
   pay=("Y", "Patient payments"), claims=("Y", "Claims rules engine and coders"), erx=("Y", "Pharmacy connections"), labs=("Y", "277K+ clinical integrations"), video=("Y", "Embedded telehealth")),
 "eclinicalworks": dict(price=("Y", "$499 EHR, $599 with PM, per provider a month"), scribe=("A", "Sunoh.ai, listed at $149 per user a month"), phone=("Y", "healow Genie AI contact center"),
   inbox=("P", "Secure messaging"), ask=("P", "Lists an AI Assistant, not described"), claims=("Y", "PM, or RCM service at 2.9% of collections"), erx=("Y", "With formulary checking"), video=("Y", "healow TeleVisits")),
 "epic": dict(price=("N", "Not published"), scribe=("Y", "Epic AI Charting"), phone=("U", "Emmie chats in MyChart and by text"), pay=("Y", "MyChart bills and payment plans"),
   ask=("P", "Art for clinicians, Penny for billing"), claims=("Y", "Garden Plot partners such as Availity"), erx=("Y", "Surescripts in Garden Plot")),
 "nextgen": dict(price=("N", "Not published"), scribe=("Y", "NextGen Office Clinical AI"), pay=("Y", "Portal payments"), claims=("Y", "RCM, with optional services"),
   erx=("Y", "E-prescribing"), labs=("Y", "Connections to major labs"), video=("Y", "Telehealth in the portal")),
 "tebra": dict(price=("N", "Bundles quoted per practice"), scribe=("Y", "AI Note Assist"), phone=("Y", "AI Voice Assistant: overflow, after-hours or primary"), inbox=("P", "Two-way texting"),
   pay=("Y", "Online payments, card on file"), claims=("Y", "Claims and denial handling"), erx=("Y", "With EPCS, about $75 setup per provider"), labs=("Y", "Electronic labs"), video=("Y", "In EHR+ and All in One")),
 "drchrono": dict(price=("N", "Plans quoted per practice"), scribe=("A", "Add-on on Foundation and Growth"), inbox=("P", "Text, call and fax reminders"), pay=("Y", "Integrated payments"),
   claims=("Y", "On Growth and Premium"), labs=("A", "$30 per provider a month")),
 "elation": dict(price=("N", "Personalized quote"), scribe=("Y", "Note Assist, AI included"), inbox=("P", "Patient Passport messaging"), pay=("Y", "Patient payments"),
   members=("Y", "DPC memberships"), claims=("Y", "Elation Billing"), labs=("P", "300+ integrations"), video=("Y", "Including group visits")),
 "practice-fusion": dict(price=("Y", "$199 per provider a month, annual"), claims=("Y", "Billing services or software"), erx=("Y", "EPCS included"), labs=("Y", "Hundreds of lab and imaging centers")),
 "jane": dict(price=("Y", "From $59 a month"), scribe=("A", "$15 per practitioner a month"), inbox=("P", "SMS reminders"), pay=("Y", "Invoices and payment requests"),
   members=("Y", "Packages and memberships on Thrive"), claims=("A", "Insurance billing add-on, from $20 a month"), video=("Y", "1:1 telehealth included")),
 "simplepractice": dict(price=("Y", "$49, $79 or $99 a month"), scribe=("A", "Note Taker, $35 a month"), inbox=("P", "Client portal"), claims=("A", "$1.79 per claim filed"),
   erx=("A", "$49 a month plus $89 setup"), video=("Y", "Integrated telehealth")),
 "practice-better": dict(price=("Y", "From $35 a month"), scribe=("A", "From $10 a month"), inbox=("P", "Client app"), members=("Y", "Packages and programs"),
   dispense=("Y", "Through Fullscript"), claims=("P", "Superbills and Claim.MD"), erx=("A", "$49 a month plus $99 onboarding"), video=("Y", "In every plan")),
 "ona": dict(price=("Y", "$130 per practitioner, $45 per staff seat"), scribe=("Y", "Ambient AI scribe"), phone=("A", "From $100 a month for 400 minutes"),
   inbox=("Y", "Calls, texts, email and chat"), pay=("Y", "Billing and payments"), members=("Y", "Memberships and packages"), dispense=("Y", "Supplements and inventory"),
   money=("P", "Commissions, timesheets and reports"), claims=("Y", "Clearinghouse or Claim.MD"), erx=("Y", "DoseSpot, with EPCS"), labs=("Y", "Labs and imaging"), video=("Y", "One-on-one video")),
 "sis": dict(price=("N", "Not published"), scribe=("Y", "SIS Scribe"), money=("P", "Inventory and purchase orders"), claims=("Y", "Revenue Cycle Services"), labs=("Y", "150+ third-party interfaces")),
}

TONE = {"Y": ("y", "Yes"), "A": ("a", "Costs extra"), "P": ("p", "Partly"), "N": ("n", "No"), "X": ("x", "Not yet"), "U": ("u", "Not listed")}
ICO = {"y": '<path d="M5 10.4l3.2 3.1L15 6.7"/>', "a": '<text x="10" y="14.6" text-anchor="middle" font-size="12.5" font-weight="700" fill="currentColor" stroke="none" font-family="-apple-system,BlinkMacSystemFont,Inter,sans-serif">$</text>',
       "p": '<path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="6.5"/>', "n": '<path d="M6.5 6.5l7 7M13.5 6.5l-7 7"/>',
       "x": '<circle cx="10" cy="10" r="6.5"/><path d="M10 6.6V10l2.2 1.6"/>', "u": '<path d="M6.5 10h7"/>'}

def mark(state, note):
    cls, word = TONE[state]
    return (f'<span class="vx-m vx-{cls}"><i aria-hidden="true"><svg viewBox="0 0 20 20">{ICO[cls]}</svg></i>'
            f'<span><b>{word}</b>{(" <small>" + E(note) + "</small>") if note else ""}</span></span>')

def cell(slug, key):
    return M[slug].get(key, ("U", ""))

def an(n):
    return "an" if n[0] in "AEIOUaeiou" else "a"


def build(g):
    E_, page, ctaband, BRAND, lp = g["E"], g["page"], g["ctaband"], g["BRAND"], g["lp"]
    import devices
    from devices import desk, phone
    ext = ' rel="noopener" target="_blank"'
    chk = lp.si("check", "ok")

    def btns():
        return f'<p class="vx-btns"><a class="lbtn" href="/demo">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="/trial">Start 14-day free trial</a></p>'

    legend = ('<p class="vx-legend">' + "".join(mark(s, "") for s in "YAPXU") +
              '<span class="vx-lt">“Not listed” means the vendor\'s own public pages don\'t describe it. Ask them.</span></p>')

    def fine(c):
        src = ", ".join(f'<a href="{E(u)}"{ext}>{E(t)}</a>' for t, u in c["sources"])
        return (f'<p class="vx-fine">Sources for {E(c["name"])}: {src}, checked on {c["checked"]}. Details may have changed since, so check with the vendor before you decide. '
                f'{BRAND}: the <a href="/features">features</a>, <a href="/integrations">integrations</a> and <a href="/security">security</a> pages list what\'s built and what\'s planned. '
                f'Trademarks belong to their owners, and {BRAND} isn\'t affiliated with them.</p>')

    # ---------------------------------------------------------------- one page per competitor
    REASONS = [
        ("price", "One price, on the website", "pricing",
         lambda c: f"{BRAND} is $249 per clinician a month, and staff who don't sign notes aren't charged. Billing is an optional add-on and Anna is billed by usage. No percentage of your collections, no bundles to decode."),
        ("phone", "Anna answers the phone at 2 a.m.", "calls",
         lambda c: "Anna, Arrow's AI receptionist, answers your practice line day and night, books and moves visits on the live calendar and sends urgent symptoms to a nurse. Every call lands in the patient's inbox with a summary."),
        ("scribe", "The scribe is part of the chart, not another bill", "visit",
         lambda c: "The ambient scribe listens with the patient's consent, drafts the note in your template, suggests codes and queues orders, and the clinician reviews and signs it. It's included in the $249."),
        ("money", "Payments and the practice finances live next to the chart", "owner",
         lambda c: "Payments with Tap to Pay on iPhone, memberships, vendor bills, card spend and the owner view sit next to the chart. Ask Anna who owes over $200 and has a visit next week, and get the answer from your own records."),
    ]

    for c in ALL:
        n, s = E(c["name"]), c["slug"]
        if s == "modmed": devices.PRACTICE[0] = "dermatology"
        elif s == "sis": devices.PRACTICE[0] = "surgery-center"
        elif s in ("jane", "practice-better"): devices.PRACTICE[0] = "functional-medicine"
        else: devices.PRACTICE[0] = None
        them = cell(s, "price")
        hero = f'''<section class="vx-hero"><div class="vx-hw">
<div class="vx-hl"><p class="sx-eye"><a href="/versus">Versus</a><span>/</span>{BRAND} vs {n}</p>
<h1 class="vx-h1">{BRAND} vs {n}</h1><p class="vx-pitch">{E(c["pitch"])}</p>{btns()}</div>
<div class="vx-card" aria-label="Price at a glance"><div class="vx-side us"><p class="vx-who"><img src="/assets/mark-a.svg" width="28" height="28" alt="">{BRAND}</p>
<p class="vx-big">$249<small>per clinician a month</small></p><ul><li>{chk}AI scribe included</li><li>{chk}Staff who don't sign notes are free</li><li>{chk}Free migration, 14-day trial</li></ul></div>
<span class="vx-vs" aria-hidden="true">vs</span>
<div class="vx-side"><p class="vx-who"><span class="vx-av" aria-hidden="true">{E(c["name"][0])}</span>{n}</p>
<p class="vx-big vx-them">{E(them[1])}</p><p class="vx-cap">From {n}'s own public pages, checked {c["checked"]}.</p></div></div>
</div></section>'''

        # reasons, alternating with real Arrow screens on Apple devices
        rs = ""
        for k, (key, h, shot, txt) in enumerate(REASONS):
            ts, tn = cell(s, key)
            vs = f'<p class="vx-them-line"><b>{n}:</b> {mark(ts, tn)}</p>'
            if key == "price":
                media = ('<div class="vx-price"><p class="vx-pl">Your monthly bill on Arrow</p>'
                         '<dl><dt>3 clinicians × $249</dt><dd>$747</dd><dt>2 front desk staff</dt><dd>$0</dd><dt>Ambient AI scribe</dt><dd>Included</dd><dt>Data migration</dt><dd>$0</dd>'
                         '<dt>Billing add-on</dt><dd>Optional</dd><dt>Anna, AI receptionist</dt><dd>By usage</dd></dl><p class="vx-pt"><span>Platform total</span><b>$747</b></p></div>')
            elif key == "phone":
                media = f'<div class="vx-phones">{phone("inbox", "(max-width: 600px) 46vw, 250px")}{phone("book", "(max-width: 600px) 46vw, 250px")}</div>'
            else:
                media = desk(shot, "(max-width: 900px) 92vw, 640px")  # Dec 12: plain window, no MacBook
            rs += (f'<div class="vx-r{" flip" if k % 2 else ""}"><div class="vx-rt"><p class="vx-num">0{k+1}</p><h3>{E(h)}</h3><p>{E(txt(c))}</p>{vs}</div>'
                   f'<div class="vx-rm">{media}</div></div>')
        reasons = f'<section class="vx-sec"><div class="vx-head"><h2>Why practices choose {BRAND} over {n}</h2></div>{rs}</section>'

        def rows(keys):
            return "".join(f'<div class="vx-tr"><div class="vx-tl">{E(lbl)}</div><div class="vx-tc us">{mark(*ARROW[k])}</div><div class="vx-tc">{mark(*cell(s, k))}</div></div>' for k, lbl in keys)
        table = f'''<section class="vx-sec" id="compare"><div class="vx-head"><h2>How {BRAND} compares</h2><p>{BRAND} as it is today, next to {n} as its own pages describe it. The second part is where {BRAND} isn't there yet.</p></div>
<div class="vx-table" role="table" aria-label="{BRAND} vs {n}"><div class="vx-tr vx-th" role="row"><div></div><div class="us">{BRAND}</div><div>{n}</div></div>
{rows(EDGE)}<div class="vx-tg">Where {BRAND} isn't there yet</div>{rows(GAPS)}</div>{legend}{fine(c)}</section>'''

        fit = f'''<section class="vx-sec"><div class="vx-head"><h2>Which is right for your practice?</h2><p>Looking for {an(c["name"])} {n} alternative? Be honest about what you need this year.</p></div>
<div class="vx-fit"><div class="vx-fc us"><h3>Choose {BRAND} if</h3>{"".join(f"<p>{chk}<span>{E(x)}</span></p>" for x in c["us_if"])}</div>
<div class="vx-fc"><h3>Stay with {n} if</h3>{"".join(f"<p>{chk}<span>{E(x)}</span></p>" for x in c["them_if"])}</div></div>
<div class="vx-ahead"><h3>Where {n} is ahead today</h3><ul>{"".join(f"<li>{E(x)}</li>" for x in c["ahead"])}</ul></div></section>'''

        faq = [
            (f"Is {BRAND} a good {c['name']} alternative?", f"For many independent practices, yes. {BRAND} gives you one record and one published price for the chart, the AI scribe, the phone and inbox, payments and the back office. It's live and HIPAA compliant, but a clearinghouse, lab interfaces and the Surescripts network aren't connected yet. If " + c["them_if"][0][0].lower() + c["them_if"][0][1:].rstrip(".") + f", {c['name']} is the safer choice today."),
            (f"How does {BRAND} pricing compare with {c['name']}?", c["price_q"]),
            (f"Does {BRAND} have an AI receptionist?", "Yes. Anna answers your practice line day and night, books and moves visits on the live calendar, and routes urgent symptoms to a nurse. Calls are filed under the patient with a summary. Anna is an optional add-on billed by usage."),
            (f"Can {BRAND} move my data from {c['name']}?", "Yes, and it's free. Our team exports your patients, charts, documents, balances and appointments, maps them and imports them, then trains each role before go-live. We agree the date with you on a walkthrough."),
            (f"What doesn't {BRAND} do yet?", g["HOME_FAQ"][-1][1]),
        ]
        faqh = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in faq)
        others = "".join(f'<a class="chip" href="/versus/{o["slug"]}">{BRAND} vs {E(o["name"])}</a>' for o in ALL if o is not c)
        body = hero + reasons + table + fit + f'''
<section class="vx-sec vx-faq"><div class="vx-head"><h2>{BRAND} vs {n}: questions</h2></div><div class="faq">{faqh}</div></section>
<section class="vx-sec vx-more"><h2>More comparisons</h2><div class="chips">{others}<a class="chip" href="/replace-your-stack">{BRAND} vs separate tools</a><a class="chip more" href="/versus">All comparisons</a></div></section>
<section class="vx-sec vx-more"><h2>Planning a switch from {n}</h2><div class="chips"><a class="chip" href="/switch">How switching to {BRAND} works</a><a class="chip" href="/blog/switching-ehr-data-migration-plan">EHR data migration plan</a><a class="chip" href="/blog/ehr-migration-checklist-group-practices">Migration checklist for groups</a><a class="chip" href="/blog/questions-to-ask-before-signing-an-ehr-contract">Questions to ask before you sign</a><a class="chip" href="/pricing">Pricing</a></div></section>
{ctaband(f"Make the switch from {c['name']}.", art="compare")}'''
        devices.PRACTICE[0] = None
        title = f"{BRAND} vs {c['name']}: the {c['name']} alternative"
        if len(title) > 60: title = f"{BRAND} vs {c['name']} | {BRAND}"
        page(f"/versus/{s}", title, body,
             f"{BRAND} vs {c['name']}: price, AI scribe, AI receptionist, payments and billing side by side, from {c['name']}'s own pages. Plus where {c['name']} is ahead today.",
             crumbs=[("Versus", "/versus"), (f"vs {c['name']}", f"/versus/{s}")], priority=0.7)

    # ---------------------------------------------------------------- index
    cards = ""
    for c in ALL:
        ps, pn = cell(c["slug"], "price")
        cards += (f'<a class="vx-ic" href="/versus/{c["slug"]}"><p class="vx-who"><span class="vx-av" aria-hidden="true">{E(c["name"][0])}</span>{BRAND} vs {E(c["name"])}</p>'
                  f'<p>{E(c["card"])}</p><p class="vx-ip"><span>Their price</span><b>{E(pn)}</b></p><span class="vx-go">Compare{lp.ARROW}</span></a>')
    keys = [("price", "Price"), ("scribe", "AI scribe"), ("phone", "AI receptionist"), ("money", "Bills and spend"), ("claims", "Live claims")]
    head = "".join(f'<div>{E(l)}</div>' for _, l in keys)
    mrows = f'<div class="vx-mr us"><div class="vx-tl">{BRAND}</div>' + "".join(f'<div>{mark(*ARROW[k])}</div>' for k, _ in keys) + "</div>"
    mrows += "".join(f'<div class="vx-mr"><div class="vx-tl"><a href="/versus/{c["slug"]}">{E(c["name"])}</a></div>' + "".join(f'<div>{mark(*cell(c["slug"], k))}</div>' for k, _ in keys) + "</div>" for c in ALL)
    body = f'''<section class="vx-hero vx-hero-i"><div class="sx-hc"><p class="sx-eye">Versus</p><h1 class="vx-h1">{BRAND} vs the EMR you're using now</h1>
<p class="vx-pitch c">One record for the chart, the phone, payments and the back office, with the AI scribe included and a price on the website: $249 per clinician a month.</p>{btns()}{__import__("adlp").proof()}</div><div class="sx-stage sx-photo">{g["land"]("clouds", eager=True)}{g["screen"]("today", "(max-width: 900px) 94vw, 1100px", "win")}</div></section>
<section class="vx-sec"><div class="vx-head"><h2>Pick the system you're comparing</h2><p>Each page puts {BRAND} next to one competitor, from that competitor's own public pages, and says where they're ahead today.</p></div>
<div class="vx-grid">{cards}<a class="vx-ic" href="/replace-your-stack"><p class="vx-who"><span class="vx-av" aria-hidden="true">+</span>{BRAND} vs separate tools</p><p>The 15+ tools most practices run today, and what changes on one platform.</p><p class="vx-ip"><span>Their price</span><b>One bill per tool</b></p><span class="vx-go">See the stack{lp.ARROW}</span></a></div></section>
{__import__("adlp").cta_row("See Arrow next to the system you use today", "Bring a typical day from your current EHR. On a 30-minute walkthrough we run the same day in Arrow and plan your free data move.", "versus_after_cards")}
<section class="vx-sec"><div class="vx-head"><h2>Everyone at a glance</h2><p>The five questions practices ask first. Tap a name for the full comparison.</p></div>
<div class="vx-mx" role="table" aria-label="{BRAND} and competitors at a glance"><div class="vx-mr vx-th"><div></div>{head}</div>{mrows}</div>{legend}
<p class="vx-fine">Competitor details come from each vendor's own public pages, linked on each comparison with the date we checked them, and may have changed since. If something here is wrong or out of date, tell us on <a href="/demo">the demo page</a> and we'll fix it. Trademarks belong to their owners, and {BRAND} isn't affiliated with them.</p></section>
{ctaband("See Arrow next to your EMR, on your own workflows.", art="compare")}'''
    names = ", ".join(c["name"] for c in ALL[:-1]) + " and " + ALL[-1]["name"]
    page("/versus", f"{BRAND} vs ModMed, athenahealth, Epic and other EHRs", body,
         f"{BRAND} compared with {names}: price, AI scribe, AI receptionist and billing, from each vendor's own pages.",
         crumbs=[("Versus", "/versus")], priority=0.8)
