"""Extra marketing pages: ROI calculator, replace-your-stack, comparisons,
security, sample customer stories and integrations. Called from build.py with its globals."""
import json, re

AS_OF = "December 2026"

# --------------------------------------------------------------- the stack Arrow replaces
# (tool category, what it usually is, Arrow module slug, typical monthly cost per practice in USD, editable in the ROI calculator)
STACK = [
    ("EHR", "Charting, orders, labs and the patient chart", "ehr", 450),
    ("AI scribe", "A separate dictation or ambient note tool", "ehr", 300),
    ("Practice management", "Scheduling, registration and front desk", "rcm", 200),
    ("Clearinghouse", "Claim submission and remittances", "rcm", 100),
    ("Billing service portal", "An outsourced biller's separate system", "rcm", 0),
    ("Patient payments", "Card terminal, payment links and statements", "rcm", 80),
    ("Texting and two-way SMS", "Reminders and patient conversations", "crm", 150),
    ("Phone and voicemail", "Calls, voicemail and call routing", "crm", 120),
    ("Online booking", "A booking widget on your website", "ai-assistant", 80),
    ("Intake forms", "New-patient paperwork and consents", "crm", 60),
    ("Reviews and email marketing", "Recalls, campaigns and reputation", "crm", 150),
    ("E-prescribing add-on", "eRx and controlled substances", "dispensing", 60),
    ("Supplement dispensary", "A separate store for supplements and products", "dispensing", 0),
    ("Bill pay and AP", "Paying vendors and approving bills", "ops-finance", 50),
    ("Cards and expenses", "Corporate cards and receipt tracking", "ops-finance", 0),
    ("Inventory spreadsheets", "Supplies and product stock", "ops-finance", 0),
    ("Reporting and spreadsheets", "Exports, merges and dashboards", "ai-assistant", 0),
]

# --------------------------------------------------------------- comparisons (public information only, kept neutral)
COMPARE = [
dict(slug="athenahealth", name="athenahealth", product="athenaOne",
  summary="athenahealth's athenaOne is an established cloud platform for ambulatory practices that combines an EHR, medical billing and practice management, and patient engagement, with services such as coding support and onboarding.",
  fit_them="You're an insurance-based ambulatory practice that wants a long-established vendor, a large connected network and bundled billing services, and percentage-of-collections pricing suits you.",
  fit_us="You want clinical, revenue, patient messaging, dispensing and the business side of the practice (vendor bills, cards and budgets) on one record, you run cash-pay services alongside insurance, or you want AI agents booking around the clock.",
  rows=[
    ("EHR and charting", "AI EHR with a built-in ambient scribe, specialty templates and orders.", "EHR with web, mobile and voice-driven documentation and network-informed insights."),
    ("Billing and RCM", "Eligibility, AI-suggested codes, claim scrubbing, denials and online payments, built from the note.", "Medical billing and practice management with a claims rules engine, coding and authorization support."),
    ("Patient engagement", "Unified inbox for texts, calls, voicemail and portal messages, plus compliant campaigns.", "Patient portal and app, messaging, reminders, payments and embedded telehealth."),
    ("Cash-pay tools", "Memberships, packages, deposits, retail and superbills in one checkout.", "Check with the vendor for membership and package support."),
    ("Supplement and product dispensing", "Built-in dispensary with protocols and auto-ship, sent from the chart.", "Check with the vendor."),
    ("Ops and finance", "Vendor bills and AP, cards, budgets, inventory and banking next to revenue.", "Focused on clinical and revenue workflows; check with the vendor."),
    ("Agentic scheduling", "Voice and chat agents, plus a booking API for patients' own AI assistants.", "Check with the vendor for current AI scheduling features."),
    ("Pricing model", "$149 per practitioner, per month.", "Publicly described as a percentage of collections."),
  ],
  sources=["athenahealth.com/solutions/athenaone"]),
dict(slug="tebra", name="Tebra", product="Tebra (formerly Kareo and PatientPop)",
  summary="Tebra was formed from Kareo and PatientPop and serves independent practices with an EHR, billing and payments, patient engagement such as online scheduling and intake, telehealth, and practice marketing tools such as websites and reviews.",
  fit_them="You're an independent practice that wants billing and EHR together with practice marketing tools such as a website, listings and review management from the same vendor.",
  fit_us="You want an ambient scribe, dispensing and the business side of the practice (AP, cards, budgets, inventory) on the same patient record, or you want AI agents booking and filling your schedule.",
  rows=[
    ("EHR and charting", "AI EHR with a built-in ambient scribe and specialty templates.", "Cloud EHR with templates, including for behavioral health."),
    ("Billing and RCM", "Eligibility, AI-suggested codes, claim scrubbing, denials and online payments, built from the note.", "Medical billing with claim scrubbing and submission, and payment collection."),
    ("Patient engagement", "Unified inbox for texts, calls, voicemail and portal messages, plus compliant campaigns.", "Patient portal, online intake, scheduling and communications."),
    ("Marketing", "Recall and reactivation campaigns with consent tracking.", "Practice websites, listings, reviews and campaign tools."),
    ("Supplement and product dispensing", "Built-in dispensary with protocols and auto-ship.", "Check with the vendor."),
    ("Ops and finance", "Vendor bills and AP, cards, budgets and inventory next to revenue.", "Check with the vendor."),
    ("Agentic scheduling", "Voice and chat agents, plus a booking API for patients' own AI assistants.", "Check with the vendor for current AI scheduling features."),
    ("Telehealth", "Built in.", "Built in."),
  ],
  sources=["g2.com feature listing for Tebra", "tebra.com"]),
dict(slug="ona", name="Ona", product="Ona",
  summary="Ona is a newer practice platform that, like Arrow, puts the EHR, billing and patient relationship management on one patient record, with an AI receptionist, online booking and payment, call transcripts and eligibility checks. It serves cash-pay and insured practices across several specialties.",
  fit_them="You want a one-record practice platform with an AI receptionist and your needs center on clinical, billing and patient communication workflows.",
  fit_us="You also want supplement and product dispensing, the business side of the practice (vendor bills, cards, budgets and inventory), an AI assistant that answers questions across the chart and the money, and a booking API for patients' own AI assistants.",
  rows=[
    ("One patient record", "Yes. EHR, billing, CRM, dispensing and finance share one record.", "Yes. EHR, billing and CRM share one record."),
    ("AI scribe", "Built-in ambient scribe with code suggestions.", "AI-assisted documentation and coding support."),
    ("AI phone and booking", "Voice and chat agents that book, move and fill visits.", "AI receptionist that answers calls and books, reschedules or cancels visits."),
    ("Patients' own AI assistants", "Secure booking API for patients' AI assistants.", "Check with the vendor."),
    ("Supplement and product dispensing", "Built-in dispensary with protocols and auto-ship.", "Check with the vendor."),
    ("Ops and finance", "Vendor bills and AP, cards, budgets, inventory and banking.", "Staff timesheets for payroll export; check with the vendor for AP and spend."),
    ("Cash-pay tools", "Memberships, packages, deposits and retail in one checkout.", "Serves cash-pay practices with online booking and payment."),
  ],
  sources=["Public product listings for Ona (ona.health)"]),
dict(slug="practice-better", name="Practice Better", product="Practice Better",
  summary="Practice Better is a platform for wellness and integrative practitioners such as nutritionists and functional medicine providers, with charting and AI notes, scheduling, telehealth, programs and courses, payments, a client portal and app, and supplement recommendations through its Fullscript integration.",
  fit_them="You run a nutrition, coaching or wellness practice built around programs, courses and group sessions, and you're happy to dispense through a separate supplement partner.",
  fit_us="You're a licensed or hybrid practice that also needs full insurance billing and revenue cycle, a built-in dispensary rather than a separate store, the business side of the practice, and AI agents for scheduling.",
  rows=[
    ("Charting", "AI EHR with ambient scribe, orders, labs and e-prescribing.", "Clinical notes with AI-drafted visit notes."),
    ("Insurance billing and RCM", "Eligibility, coding, claim scrubbing, denials and appeals.", "Insurance claims and billing support."),
    ("Programs and courses", "Memberships and packages; programs on the roadmap.", "Programs, courses and group sessions."),
    ("Supplement dispensing", "Built-in dispensary with protocols and auto-ship from the chart.", "Through the Fullscript integration."),
    ("Client app", "Patient portal with messages, forms and payments.", "Client portal and mobile app."),
    ("Ops and finance", "Vendor bills and AP, cards, budgets and inventory.", "Check with the vendor."),
    ("Agentic scheduling", "Voice and chat agents, plus a booking API for patients' AI assistants.", "Online booking; check with the vendor for AI scheduling."),
  ],
  sources=["practicebetter.io"]),
]

# --------------------------------------------------------------- integrations (status is honest: built in vs planned)
INTEGRATIONS = [
    ("Built into Arrow", "built", [
        ("Ambient AI scribe", "Part of the EHR. No separate tool."), ("Telehealth video", "Visits from the schedule and the patient portal."),
        ("Patient portal", "Messages, forms, payments and records."), ("Online and AI booking", "Booking page, voice and chat agents."),
        ("Supplement dispensary", "Protocols, checkout and auto-ship."), ("Payments and payment links", "Cards on file, links and terminals."),
        ("Bill pay and cards", "AP, approvals, cards and budgets."), ("Booking API for AI assistants", "Authenticated booking for patients' own AI assistants (preview).")]),
    ("Labs and diagnostics", "planned", [("Quest Diagnostics", "Orders and results"), ("Labcorp", "Orders and results"), ("Specialty labs", "Functional and specialty panels"), ("Imaging centers", "Orders and reports")]),
    ("Prescribing and pharmacy", "planned", [("Surescripts network", "eRx, refills and medication history"), ("EPCS", "Electronic prescribing of controlled substances"), ("Compounding pharmacies", "Orders and status")]),
    ("Claims and payers", "planned", [("Clearinghouse connectivity", "Claims, eligibility and remittances"), ("Payer portals", "Authorizations and status")]),
    ("Payments and banking", "planned", [("Stripe", "Card processing and payouts"), ("Bank feeds", "Balances and reconciliation")]),
    ("Accounting", "planned", [("QuickBooks", "Journal entries and sync"), ("Xero", "Journal entries and sync")]),
    ("Calendars and communication", "planned", [("Google Calendar", "Provider calendar sync"), ("Microsoft 365", "Calendar and email"), ("Fax", "Inbound and outbound eFax")]),
    ("Devices and wearables", "planned", [("Apple Health", "Patient-shared data"), ("Continuous glucose monitors", "Patient-shared data"), ("Smart scales and BP cuffs", "Remote monitoring")]),
    ("Interoperability", "planned", [("FHIR API", "Standards-based data access"), ("HIE and record networks", "Outside records and care summaries"), ("CSV and bulk import", "Used for free data migration")]),
]

# --------------------------------------------------------------- sample customer stories (clearly illustrative)
STORIES = [
    dict(slug="functional-medicine", practice="A three-provider functional medicine clinic", where="Sample story", img="functional-medicine",
         before=["EHR, a separate supplement store and a texting app", "Protocols retyped into the store after every visit", "Memberships tracked in a spreadsheet"],
         after=["Protocols sent from the chart with auto-ship", "Memberships and packages billed in one checkout", "Every message on one patient timeline"],
         quote="We stopped copying protocols between systems. The visit ends and the patient already has their order.", who="Clinic director (illustrative)"),
    dict(slug="med-spa", practice="A two-location med spa", where="Sample story", img="med-spa",
         before=["Booking, payments and memberships in three tools", "No-shows on long treatment slots", "Product inventory counted by hand"],
         after=["Deposits taken at booking by the AI agent", "Packages and remaining sessions on the patient record", "Inventory and vendor bills in the same place as sales"],
         quote="The front desk spends its time with clients instead of the phone.", who="Practice owner (illustrative)"),
    dict(slug="primary-care", practice="An eight-provider primary care group", where="Sample story", img="primary-care",
         before=["Charting after hours", "Codes re-keyed into a separate billing system", "Five inboxes for calls, texts and portal messages"],
         after=["Notes drafted by the ambient scribe in the room", "Claims built from the signed note", "One inbox, threaded per patient"],
         quote="Our providers sign notes before they leave the room now.", who="Medical director (illustrative)"),
]


def build(g):
    E, page, ctaband, img, BRAND, CAT, ui, SITE = g["E"], g["page"], g["ctaband"], g["img"], g["BRAND"], g["CAT"], g["ui"], g["SITE"]

    def head(h1, lead, crumbs, extra="", right=""):
        # Same centred hero as the platform and specialty pages; the trail shows as the eyebrow.
        eye = '<span>/</span>'.join([f'<a href="{u}">{E(n)}</a>' if i < len(crumbs) - 1 else E(n) for i, (n, u) in enumerate(crumbs)])
        if extra:
            extra = extra.replace('class="btn-row"', 'class="sx-btns"').replace('class="btn btn-cta"', 'class="lbtn"').replace('class="btn btn-ghost"', 'class="sx-ghost"')
            extra = re.sub(r'(class="lbtn"[^>]*>[^<]*)</a>', lambda m: m.group(1) + g["lp"].ARROW + '</a>', extra)
        return f'<section class="sx-hero sx-hero-solo"><div class="sx-hc"><p class="sx-eye">{eye}</p><h1 class="sx-h1">{h1}</h1><p class="sx-sub">{lead}</p>{extra}</div></section>'

    # ---------------- ROI calculator
    tools = "".join(f'''<label class="roi-tool"><input type="checkbox" data-cost checked><span class="rt-name"><b>{E(n)}</b><small>{E(d)}</small></span><span class="rt-cost">$<input type="number" min="0" step="10" value="{c}" aria-label="{E(n)} monthly cost">/mo</span></label>''' for n, d, _, c in STACK)
    body = head("What would one roof save your practice?", "Add up what your current tools cost, how much time goes to charting after hours and re-keying data, and see an estimate of what changes when everything runs on one platform.", [("ROI calculator", "/roi")]) + f'''
<section class="band"><div class="wrap roi">
<div class="roi-in">
<div class="formcard"><h3>1. Your practice</h3><div class="fgrid" style="margin-top:18px">
<div class="field"><label for="r-prov">Providers</label><input id="r-prov" type="number" min="1" value="3"></div>
<div class="field"><label for="r-staff">Admin and front-desk staff</label><input id="r-staff" type="number" min="0" value="3"></div>
<div class="field full"><label for="r-plan">{BRAND} price per practitioner, per month</label><input id="r-plan" type="number" value="149" readonly></div></div></div>
<div class="formcard"><h3>2. Tools you'd replace</h3><p class="muted small" style="margin-top:6px">Typical costs are filled in. Edit them to match your bills, and untick anything you'd keep.</p><div class="roi-tools">{tools}</div></div>
<div class="formcard"><h3>3. Time</h3><div class="fgrid" style="margin-top:18px">
<div class="field"><label for="r-chart">After-hours charting per provider (hours/week)</label><input id="r-chart" type="number" min="0" step="0.5" value="4"></div>
<div class="field"><label for="r-provrate">Value of a provider hour ($)</label><input id="r-provrate" type="number" min="0" step="10" value="100"></div>
<div class="field"><label for="r-rekey">Re-keying and tool-switching per staff member (hours/week)</label><input id="r-rekey" type="number" min="0" step="0.5" value="4"></div>
<div class="field"><label for="r-staffrate">Staff cost per hour ($)</label><input id="r-staffrate" type="number" min="0" step="1" value="28"></div></div>
<details class="roi-adv"><summary>Assumptions you can change</summary><div class="fgrid" style="margin-top:14px">
<div class="field"><label for="r-chartcut">Charting time saved by the scribe (%)</label><input id="r-chartcut" type="number" min="0" max="100" value="40"></div>
<div class="field"><label for="r-rekeycut">Re-keying time saved by one record (%)</label><input id="r-rekeycut" type="number" min="0" max="100" value="50"></div></div></details></div>
</div>
<aside class="roi-out" aria-live="polite"><div class="roi-card"><span class="ptag" style="background:var(--ariya-blue);color:#fff">Your estimate</span>
<div class="roi-big"><small>Estimated yearly savings</small><b id="o-net">$0</b></div>
<dl><div><dt>Tools you'd replace</dt><dd id="o-tools">$0</dd></div><div><dt>Provider time recovered</dt><dd id="o-prov">$0</dd></div><div><dt>Staff time recovered</dt><dd id="o-staff">$0</dd></div><div><dt>{BRAND} subscription</dt><dd id="o-ariya">$0</dd></div></dl>
<p class="roi-hours"><b id="o-hours">0</b> hours a year back for your team</p>
<a class="btn btn-cta" href="/demo" style="width:100%">Review this with an expert</a>
<p class="note">An estimate based on the numbers and assumptions you enter, not a guarantee. Payment processing fees and one-time costs are not included.</p></div></aside>
</div></section>{ctaband()}'''
    page("/roi", f"Medical practice software ROI calculator | {BRAND}", body, "Estimate what your practice could save by replacing 10 to 20 separate tools with one platform: software costs, after-hours charting and staff time spent re-keying data.", crumbs=[("ROI calculator", "/roi")], priority=0.8)

    # ---------------- replace your stack
    by = {}
    for n, d, k, _ in STACK: by.setdefault(k, []).append((n, d))
    tiles = "".join(f'<li class="rs-tool" style="--i:{i}"><b>{E(n)}</b><small>{E(d)}</small></li>' for i, (n, d, _, _) in enumerate(STACK))
    mods = "".join(f'<a class="rs-mod c-{k}" href="/platform/{k}">{g["dot"](k)}<span><b>{E(CAT[k]["name"])}</b><small>Replaces {", ".join(E(n.lower() if n not in ("EHR",) else n) for n, _ in by.get(k, []))}</small></span></a>' for k in ["ehr", "rcm", "crm", "dispensing", "ops-finance", "ai-assistant"])
    body = head(f"Replace your stack with one roof", f"Most practices run {len(STACK)-2} or more separate tools, each with its own login, its own copy of the patient and its own bill. {BRAND} replaces them with one platform and one patient record.", [("Replace your stack", "/replace-your-stack")],
                '<div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a><a class="btn btn-ghost" href="/roi">Calculate your savings</a></div>') + f'''
<section class="band"><div class="wrap"><div class="rs">
<div><h2 class="rs-h">Today: {len(STACK)} tools</h2><ul class="rs-tools">{tiles}</ul></div>
<div class="rs-arrow" aria-hidden="true"><span></span></div>
<div><h2 class="rs-h">With {BRAND}: one platform</h2><div class="rs-roof"><div class="rs-top">{BRAND}<small>One login for the team</small></div><div class="rs-mods">{mods}</div></div></div>
</div></div></section>
<section class="band cream"><div class="wrap"><div class="shead"><h2>Why one record matters more than one invoice</h2><p class="lead">Bundling separate products behind one bill doesn't remove the re-keying. These are the things to test in any all-in-one demo.</p></div>
<div class="grid g3">{"".join(f'<div class="wcard"><span class="ico">{i+1}</span><h3 class="h4">{E(t)}</h3><p>{E(d)}</p></div>' for i, (t, d) in enumerate([("Codes flow from note to claim", "Sign the note and the claim is already built, with no copy and paste."), ("One timeline per patient", "Visits, texts, calls, payments and orders appear in one place."), ("One login and permission model", "Planned for launch: one login, roles and one audit log for the whole team."), ("Products dispensed from the chart", "Protocols go straight to checkout and auto-ship."), ("Money next to the medicine", "Vendor bills, cards and budgets sit beside revenue."), ("Questions across everything", "Ask about the chart and the money in one sentence.")]))}</div></div></section>{ctaband()}'''
    page("/replace-your-stack", f"Replace 15+ practice tools with one platform | {BRAND}", body, "See the 15+ tools a typical medical practice runs, from the EHR and clearinghouse to texting, dispensing and bill pay, and how Arrow replaces them with one platform.", crumbs=[("Replace your stack", "/replace-your-stack")], priority=0.8)

    # ---------------- comparisons
    disc = f'<p class="note">Competitor information is based on public materials as of {AS_OF} and may have changed. Check each vendor for current features and pricing. All trademarks belong to their owners; {BRAND} is not affiliated with them.</p>'
    cards = "".join(f'<a class="catcard" href="/compare/{c["slug"]}"><span class="ptag">Comparison</span><h3>{BRAND} vs {E(c["name"])}</h3><p>{E(c["summary"].split(". ")[0].rstrip("."))}.</p><span class="arrow">Compare</span></a>' for c in COMPARE)
    body = head(f"How {BRAND} compares", "Honest, side-by-side comparisons with other practice platforms, so you can decide what fits your practice.", [("Compare", "/compare")]) + f'<section class="band"><div class="wrap"><div class="grid g2">{cards}<a class="catcard" href="/replace-your-stack"><span class="ptag">Comparison</span><h3>{BRAND} vs a stack of separate tools</h3><p>The 15+ tools most practices run today, and what changes on one platform.</p><span class="arrow">See the stack</span></a></div>{disc}</div></section>{ctaband()}'
    page("/compare", f"Compare {BRAND} with other practice platforms", body, f"Fair, side-by-side comparisons of {BRAND} with athenahealth, Tebra, Ona and Practice Better, plus the cost of running separate tools.", crumbs=[("Compare", "/compare")], priority=0.7)
    for c in COMPARE:
        rows = "".join(f'<div class="rw"><div class="cap">{E(a)}</div><div><span class="ok"></span>{E(b)}</div><div>{E(x)}</div></div>' for a, b, x in c["rows"])
        others = "".join(f'<a class="chip" href="/compare/{o["slug"]}">{BRAND} vs {E(o["name"])}</a>' for o in COMPARE if o is not c)
        body = head(f"{BRAND} vs {E(c['name'])}", E(c["summary"]), [("Compare", "/compare"), (f"vs {c['name']}", f"/compare/{c['slug']}")],
                    '<div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a><a class="btn btn-ghost" href="/trial">Start 14-day free trial</a></div>') + f'''
<section class="band"><div class="wrap"><div class="grid g2"><div class="wcard"><h3>{E(c["name"])} may be a better fit if</h3><p>{E(c["fit_them"])}</p></div><div class="wcard" style="background:var(--peri3)"><h3>{BRAND} may be a better fit if</h3><p>{E(c["fit_us"])}</p></div></div></div></section>
<section class="band cream"><div class="wrap"><div class="shead"><h2>Side by side</h2></div>
<div class="ctable c3"><div class="hd"><div>&nbsp;</div><div>{BRAND}</div><div>{E(c["product"])}</div></div>{rows}</div>
{disc}<p class="note">Sources: {", ".join(E(s) for s in c["sources"])}.</p></div></section>
<section class="band"><div class="wrap"><h3>More comparisons</h3><div class="chips" style="margin-top:16px">{others}<a class="chip" href="/replace-your-stack">{BRAND} vs separate tools</a></div></div></section>{ctaband()}'''
        page(f"/compare/{c['slug']}", f"{BRAND} vs {c['name']}: side-by-side comparison", body, f"Compare {BRAND} and {c['name']} on EHR, billing, patient engagement, dispensing, finance and AI scheduling, and see which fits your practice.", crumbs=[("Compare", "/compare"), (f"vs {c['name']}", f"/compare/{c['slug']}")], priority=0.7)

    # ---------------- security and HIPAA
    sec = [("BAA with every workspace", "At launch, a Business Associate Agreement is signed when your workspace is created, before any patient data is added."),
           ("Encryption", "Data will be encrypted in transit with TLS and at rest, on HIPAA-eligible hosting."),
           ("Access controls", "Role-based permissions, two-step sign-in and single sign-on for larger groups. The preview has a single demo user and no logins yet."),
           ("Audit logs", "At launch, every view and change to a patient record will be logged and reviewable by your admins."),
           ("Backups and recovery", "At launch, automated backups with tested restore procedures."),
           ("AI and your data", "Patient data is used to provide the service to your practice. It is not used to train models for anyone else, and AI drafts are always reviewed by a clinician."),
           ("Minimum necessary", "Patient messages and campaigns are designed to share only what's needed, with consent and opt-outs tracked."),
           ("Your data is yours", "Export your data at any time, in standard formats.")]
    body = head("Security and HIPAA", f"{BRAND} is in preview and holds sample data only today, so no real patient data should go in yet. This page describes the security program it will launch with, and what we will and won't claim.", [("Security", "/security")]) + f'''
<section class="band"><div class="wrap"><div class="grid g2">{"".join(f'<div class="wcard"><span class="check"></span><h3 class="h4">{E(t)}</h3><p>{E(d)}</p></div>' for t, d in sec)}</div></div></section>
<section class="band cream"><div class="wrap" style="max-width:860px"><h2>Certifications and audits</h2><p class="lead" style="margin-top:14px">{BRAND} is in preview and does not yet hold third-party certifications such as SOC 2 or HITRUST. We'll list each audit here, with its report date, as it's completed. HIPAA has no official certification, so be wary of any vendor that claims to be "HIPAA certified."</p>
<h2 style="margin-top:40px">Report a security issue</h2><p class="lead" style="margin-top:14px">Email <a href="mailto:hello@runonarrow.com">hello@runonarrow.com</a> and we'll respond promptly.</p>
<p class="note">Preview site: this page describes the security program {BRAND} will launch with.</p></div></section>{ctaband()}'''
    page("/security", f"Security and HIPAA compliance | {BRAND}", body, f"How {BRAND} protects patient data: BAAs, encryption, access controls, audit logs, backups and how AI uses your data. Plus our honest certification status.", crumbs=[("Security", "/security")], priority=0.6)

    # ---------------- customers (sample, noindex)
    st = ""
    for s in STORIES:
        st += f'''<article class="story"><div class="story-img">{g["painted"]({"functional-medicine": "card-olive", "med-spa": "feat-sunset", "primary-care": "feat-sky"}.get(s["slug"], "feat-valley"), {"functional-medicine": "pharmacy", "med-spa": "schedule", "primary-care": "visit"}.get(s["slug"], "today"))}</div><div class="story-body"><span class="ptag">Sample story · illustrative</span><h2>{E(s["practice"])}</h2>
<div class="grid g2" style="margin-top:20px"><div><h3 class="h4">Before</h3><ul>{"".join(f"<li>{E(x)}</li>" for x in s["before"])}</ul></div><div><h3 class="h4">With {BRAND}</h3><ul>{"".join(f"<li>{E(x)}</li>" for x in s["after"])}</ul></div></div>
<blockquote>“{E(s["quote"])}”<cite>{E(s["who"])}</cite></blockquote></div></article>'''
    body = head("How practices run on one roof", f"These are illustrative sample stories that show how {BRAND} is designed to work. They are composites, not real customers, and include no real results.", [("Customers", "/customers")]) + f'<section class="band"><div class="wrap stories">{st}</div></section>{ctaband("Be one of our first practices.", "Book a live walkthrough, or start a 14-day free trial.")}'
    page("/customers", f"Sample customer stories | {BRAND}", body, f"Illustrative sample stories showing how practices run on {BRAND}.", noindex=True)

    # ---------------- integrations
    secs = ""
    for name, status, items in INTEGRATIONS:
        badge = '<span class="st built">Built in</span>' if status == "built" else '<span class="st planned">Planned</span>'
        secs += f'<div class="ig"><h3>{E(name)}</h3><div class="ig-grid">{"".join(f"<div class=ig-item><b>{E(n)}</b><small>{E(d)}</small>{badge}</div>" for n, d in items)}</div></div>'
    body = head("Integrations", f"Most of what other platforms integrate is built into {BRAND}. For everything else, here's what's connected and what's planned.", [("Integrations", "/integrations")]) + f'<section class="band"><div class="wrap">{secs}<p class="note">"Planned" integrations are on our roadmap and are not available yet. The roadmap may change. Third-party names are trademarks of their owners and don\'t imply partnership.</p></div></section>{ctaband()}'
    page("/integrations", f"EHR integrations: labs, eRx, payments and more | {BRAND}", body, f"See what's built into {BRAND} and which lab, e-prescribing, clearinghouse, payments, accounting and calendar integrations are planned.", crumbs=[("Integrations", "/integrations")], priority=0.6)


def chat_kb(BRAND, CATEGORIES, SPECIALTIES, POSTS):
    """Knowledge base for the on-site assistant: [keywords, answer, links]."""
    kb = [
        (["price", "pricing", "cost", "how much", "plan", "expensive"], f"$149 per practitioner, per month, for the whole platform. Voice AI is billed by usage in credits. Data migration is free and there's a 14-day free trial.", [("See pricing", "/pricing"), ("ROI calculator", "/roi")]),
        (["trial", "free trial", "try it", "sign up", "signup"], "You can start a self-serve 14-day free trial. Your workspace comes with sample patients so you can explore everything.", [("Start 14-day free trial", "/trial"), ("Try the demo now", "/try")]),
        (["demo", "walkthrough", "talk to", "sales", "meeting", "call me"], "A live walkthrough is 30 minutes with a product expert, on your own workflows. I can take your details here, or you can pick a time on the booking page.", [("Pick a time", "/demo")]),
        (["migrat", "switch", "move my data", "import", "change ehr", "current ehr"], "Switching is free. We export, map and import your patients, charts, documents, balances and appointments, then train your team before go-live. Most small practices switch within a few weeks.", [("How switching works", "/switch"), ("Migration guide", "/blog/switching-ehr-data-migration-plan")]),
        (["hipaa", "secure", "security", "baa", "privacy", "soc", "hitrust", "encrypt"], f"{BRAND} is in preview and holds sample data only today. Before launch, every workspace gets a signed BAA, encrypted hosting, role-based access and audit logs. It doesn't yet hold SOC 2 or HITRUST certification.", [("Security and HIPAA", "/security")]),
        (["scribe", "ambient", "note", "charting", "documentation", "dictation"], "The ambient AI scribe listens to the visit with consent, drafts the note in your specialty's format, suggests codes and queues orders. The clinician reviews and signs, and codes flow into the claim.", [("AI EHR", "/platform/ehr"), ("Scribe buyer's guide", "/blog/ambient-ai-scribe-buyers-guide")]),
        (["billing", "claim", "denial", "rcm", "insurance", "coding", "clearinghouse", "eligibility"], "Revenue cycle is built in: eligibility checks, AI-suggested codes from the note, claim scrubbing, denial management with draft appeals, and online payments for patient balances.", [("Revenue cycle", "/platform/rcm"), ("Denials checklist", "/blog/reduce-claim-denials-checklist")]),
        (["text", "sms", "inbox", "message", "crm", "marketing", "campaign", "reactivat", "recall", "voicemail"], "Every text, call, voicemail and portal message lands in one inbox, threaded per patient. You can run compliant recall and reactivation campaigns with consent tracked.", [("Patient CRM", "/platform/crm")]),
        (["supplement", "fullscript", "dispens", "protocol", "retail", "product"], "You can send supplement protocols straight from the chart. Patients check out and can get auto-ship, all on the same record. No separate store needed.", [("Prescribing and dispensing", "/platform/dispensing")]),
        (["prescri", "erx", "e-prescrib", "pharmacy", "refill"], "E-prescribing is part of the platform, alongside dispensing, so refills and protocols live on the patient record.", [("Prescribing and dispensing", "/platform/dispensing")]),
        (["finance", "vendor", "bill pay", "ap", "accounts payable", "card", "expense", "budget", "inventory", "bank"], "The business side runs in the same place: vendor bills and approvals, cards and budgets, inventory and banking, next to your revenue.", [("Ops and finance", "/platform/ops-finance")]),
        (["schedul", "book", "appointment", "agent", "receptionist", "phone", "voice", "no-show", "waitlist"], "Agentic scheduling: voice and chat agents answer calls and texts around the clock and book, move or fill visits from the waitlist. Patients' own AI assistants can book through a secure API.", [("AI assistant", "/platform/ai-assistant"), ("Agentic scheduling guide", "/blog/agentic-scheduling-ai-agents-book-appointments")]),
        (["assistant", "ask ariya", "question", "report", "analytics", "dashboard"], "Ask Arrow answers questions across the chart and the money, like who owes over $200 and has a visit next week, and can act on the answer.", [("AI assistant", "/platform/ai-assistant")]),
        (["cash", "membership", "package", "med spa", "medspa", "deposit", "superbill", "self-pay"], "Cash-pay practices get memberships, packages, deposits, retail and superbills in one checkout, with remaining sessions on the patient record.", [("Med spa", "/specialties/med-spa"), ("Cash-pay guide", "/blog/cash-pay-clinic-memberships-packages-dispensing")]),
        (["integrat", "lab", "quest", "labcorp", "quickbooks", "stripe", "api", "fhir"], "Much of what other platforms integrate is built in. Lab, eRx network, payments and accounting integrations are on the roadmap, and each one is labeled built in or planned.", [("Integrations", "/integrations")]),
        (["athena", "tebra", "kareo", "ona", "practice better", "compare", "vs", "versus", "competitor", "alternative"], "Here are side-by-side comparisons with athenahealth, Tebra, Ona and Practice Better, based on public information.", [("Compare", "/compare")]),
        (["save", "roi", "return", "worth it", "tools", "stack", "replace"], "Most practices run 15 or more tools. The ROI calculator adds up your current tools and time, and estimates what changes on one platform.", [("ROI calculator", "/roi"), ("Replace your stack", "/replace-your-stack")]),
        (["telehealth", "video", "virtual"], "Telehealth video is built in, from the schedule and the patient portal.", [("Platform", "/platform")]),
        (["mobile", "ipad", "app", "phone app", "tablet"], f"{BRAND} works on desktop, iPad and phone, so you can chart, message and approve bills from anywhere.", [("Try the demo", "/try")]),
        (["who are you", "company", "founder", "about"], f"{BRAND} is building one AI-native platform to replace the 15-tool stack practices run on today.", [("Company", "/company")]),
    ]
    spec = [s for s in SPECIALTIES]
    return {"kb": [{"k": k, "a": a, "l": l} for k, a, l in kb],
            "spec": [{"k": [s["name"].lower()] + [w for w in s["slug"].split("-") if len(w) > 3], "n": s["name"], "u": f"/specialties/{s['slug']}", "h": s["hero"]} for s in spec]}
