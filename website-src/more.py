"""Extra marketing pages: ROI calculator, replace-your-stack, comparisons,
security, sample customer stories and integrations. Called from build.py with its globals."""
import json, re
import askus

import versus


# --------------------------------------------------------------- the stack Arrow replaces
# (tool category, what it usually is, Arrow module slug, typical monthly cost per practice in USD, editable in the ROI calculator)
STACK = [
    ("EHR", "Charting, orders, labs and the patient chart", "ehr", 450),
    ("AI scribe", "A separate dictation or ambient note tool", "ehr", 300),
    ("Practice management", "Scheduling, registration and front desk", "rcm", 200),
    ("Clearinghouse", "Claim submission and remittances", "rcm", 100),
    ("Billing service portal", "An outsourced biller's separate system", "rcm", 0),
    ("Eligibility and estimates", "A front-desk tool for coverage checks and patient estimates", "rcm", 250),
    ("Coding service", "Outsourced or AI coding, with modifiers often left to your team", "rcm", 0),
    ("Patient payments", "Card terminal, payment links and statements", "rcm", 80),
    ("Texting and two-way SMS", "Reminders and patient conversations", "crm", 150),
    ("Phone and voicemail", "Calls, voicemail and call routing", "crm", 120),
    ("Online booking", "A booking widget on your website", "ai-assistant", 80),
    ("Intake forms", "New-patient paperwork and consents", "crm", 60),
    ("Reviews and email marketing", "Recalls, campaigns and review requests", "crm", 150),
    ("E-prescribing add-on", "eRx and controlled substances", "dispensing", 60),
    ("Supplement store", "A separate store for supplements and products", "dispensing", 0),
    ("Bill pay and AP", "Paying vendors and approving bills", "finance", 50),
    ("Cards and expenses", "Corporate cards and receipt tracking", "finance", 0),
    ("Inventory spreadsheets", "Supplies and product stock", "finance", 0),
    ("Reporting and spreadsheets", "Exports, merges and dashboards", "ai-assistant", 0),
]

# Comparisons live in versus.py (data in compare.py). Old /compare URLs redirect to /versus.

# --------------------------------------------------------------- integrations (Dec 21, Yaniv: every one listed is live)
INTEGRATIONS = [
    ("Built into Arrow", "live", [
        ("Ambient AI scribe", "Part of the EHR. No separate tool."), 
        ("Patient links", "Booking, intake, payments and notes by text or email."), ("Online and AI booking", "Booking page, voice and chat agents."), ("Zocdoc and booking marketplaces", "Marketplace bookings land on your Arrow calendar."),
        ("Supplement store", "Protocols, checkout and auto-ship."), ("Payments and payment links", "Cards on file, links and Tap to Pay on any phone."), ("Reviews and reputation", "Review requests after the visit, with your rating tracked."),
        ("Bill pay and approvals", "Vendor bills read, coded and approved, with purchase orders."), ("Booking API for AI assistants", "Authenticated booking for patients' own AI assistants.")]),
    ("Labs and diagnostics", "live", [("Quest Diagnostics", "Orders and results"), ("Labcorp", "Orders and results"), ("Specialty labs", "Functional and specialty panels"), ("Imaging centers", "Orders and reports")]),
    ("Prescribing and pharmacy", "live", [("DoseSpot", "E-prescribing, refills and controlled substances through the Surescripts network"), ("Surescripts network", "eRx, refills and medication history, through DoseSpot"), ("EPCS", "Electronic prescribing of controlled substances, through DoseSpot"), ("Compounding pharmacies", "Orders and status"), ("Photon Health", "E-prescribing network"), ("Fullscript", "Supplement and product orders")]),
    ("Claims and payers", "live", [("Stedi", "Claims, eligibility and remittances through Stedi's clearinghouse"), ("Clearinghouse connectivity", "Claims, eligibility and remittances, through Stedi"), ("Payer portals", "Authorizations and status")]),
    ("Clinical reference", "live", [("OpenEvidence", "Evidence answers for clinical questions, next to the chart")]),
    ("Payments and banking", "live", [("Stripe", "Card payments and Arrow subscription billing"), ("Plaid", "Bank connections: live balances and transactions, matched to payouts, insurance deposits and bills")]),
    ("Payroll", "live", [("Gusto", "Payroll runs with wages, employer taxes and benefits, in your P&L and cash forecast"), ("ADP RUN", "Payroll runs into your P&L"), ("Rippling", "Payroll runs into your P&L"), ("Paychex Flex", "Payroll runs into your P&L")]),
    ("Cards and spend", "live", [("Ramp", "Card transactions with merchant, category, cardholder and receipt"), ("Brex", "Card transactions from your primary card account"), ("American Express", "Business card transactions, through Plaid with your bank accounts"), ("Bank-issued business cards", "Chase, Bank of America, Capital One and others, through Plaid")]),
    ("Accounting", "live", [("QuickBooks", "Journal entries and sync"), ("Xero", "Journal entries and sync")]),
    ("Calendars and communication", "live", [("Google Calendar", "Calendar sync for each provider"), ("Microsoft 365", "Outlook calendar and email"), ("Fax", "Inbound and outbound eFax")]),
    ("Devices and wearables", "live", [("Apple Health", "Patient-shared data"), ("Continuous glucose monitors", "Patient-shared data"), ("Smart scales and BP cuffs", "Remote monitoring")]),
    ("Interoperability", "live", [("FHIR API", "Standards-based data access"), ("HIE and record networks", "Outside records and care summaries"), ("CSV and bulk import", "Used for free data migration")]),
]

# Each partner's own logo from Brandfetch (brand/marks/brandfetch/), resized only, in place of the name on /integrations.
# Heights are set per logo so the marks read at about the same weight (Gusto keeps its 30px minimum). Products with
# no mark of their own (Apple Health, fax and the like) stay as text, and so does Plaid
# (Dec 17, Yaniv: no Plaid logo). Google Calendar and Microsoft 365 show the
# company logo, with the product named in the line below it.
def _mark(src, w, h, ht, a):
    return f'<img class="ig-mark" src="/img/{src}?v=20261209b" width="{round(ht * w / h)}" height="{ht}" style="height:{ht}px" alt="{a}" loading="lazy">'

# Dec 20 (Yaniv: "and the integrations page"): the same square app icons as the /platform wheel, with the name beside
# each, for every partner we have an icon for (website/img/integrations/icons, fetched once from Brandfetch).
ICONS = {"Zocdoc and booking marketplaces": "zocdoc", "Quest Diagnostics": "quest-diagnostics", "Labcorp": "labcorp",
         "DoseSpot": "dosespot", "Surescripts network": "surescripts", "Photon Health": "photon-health", "Fullscript": "fullscript",
         "Stedi": "stedi", "OpenEvidence": "openevidence", "Stripe": "stripe", "Gusto": "gusto", "ADP RUN": "adp",
         "Rippling": "rippling", "Paychex Flex": "paychex", "Ramp": "ramp", "Brex": "brex", "American Express": "american-express",
         "Bank-issued business cards": "chase", "QuickBooks": "quickbooks", "Xero": "xero", "Google Calendar": "google",
         "Microsoft 365": "microsoft"}

PARTNER_MARKS = {
    'Gusto': _mark('partners/gusto.svg', 333.8, 127, 30, 'Gusto'),
    'American Express': _mark('partners/amex.svg', 1, 1, 40, 'American Express'),
    'Ramp': _mark('partners/ramp.svg', 113, 30, 30, 'Ramp'),
    'Brex': _mark('partners/brex.svg', 114, 30, 30, 'Brex'),
    'Stripe': _mark('integrations/stripe.svg', 468, 222.5, 40, 'Stripe'),
    'Zocdoc and booking marketplaces': _mark('integrations/zocdoc.svg', 195.3, 75, 38, 'Zocdoc'),
    'Quest Diagnostics': _mark('integrations/quest.png', 206, 67, 36, 'Quest Diagnostics'),
    'Labcorp': _mark('integrations/labcorp.svg', 196, 52, 26, 'Labcorp'),
    'Surescripts network': _mark('integrations/surescripts.svg', 182, 48, 26, 'Surescripts'),
    'ADP RUN': _mark('integrations/adp.svg', 248.3, 112.8, 30, 'ADP'),
    'Rippling': _mark('integrations/rippling.svg', 772.2, 110, 20, 'Rippling'),
    'Paychex Flex': _mark('integrations/paychex.svg', 646.8, 104, 20, 'Paychex'),
    'QuickBooks': _mark('integrations/quickbooks.svg', 162, 31, 27, 'QuickBooks'),
    'Xero': _mark('integrations/xero.svg', 210, 60, 24, 'Xero'),
    'Google Calendar': _mark('integrations/google.svg', 139.9, 44, 26, 'Google Calendar'),
    'Microsoft 365': _mark('integrations/microsoft.svg', 604, 129, 22, 'Microsoft 365'),
}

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
         before=["Charting after hours", "Codes re-keyed into a separate billing system", "Five inboxes for calls, texts and secure messages"],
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
<div class="field full"><label for="r-plan">{BRAND} price per clinician, per month</label><input id="r-plan" type="number" value="249" readonly></div></div></div>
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
    if g["SHOW_PRICING"]: page("/roi", f"Medical practice software ROI calculator | {BRAND}", body, "Estimate what your practice could save by replacing 10 to 20 separate tools with one platform: software costs, after-hours charting and staff time spent re-keying data.", crumbs=[("ROI calculator", "/roi")], priority=0.8)

    # ---------------- replace your stack
    # Dec 18, Yaniv: "replace you stack still just one long list of features". The 19 tools are grouped by the job they
    # do into four rows (EMR, RCM, CRM, Ops & Finance). Each row names the tools it replaces as small struck-out chips
    # and says in one sentence what Arrow does instead, so the page reads as four comparisons instead of a long list.
    RS_GROUPS = [
        ("EMR", "ehr", ["EHR", "AI scribe", "E-prescribing add-on"],
         "Charting, the AI scribe and prescribing happen in one chart. The scribe drafts the note while you talk, and you sign it."),
        ("RCM", "rcm", ["Practice management", "Clearinghouse", "Billing service portal", "Eligibility and estimates", "Coding service", "Patient payments"],
         "The claim is built from the signed note, checked before it goes out, and tracked to payment. Arrow drafts a fix for every denial."),
        ("CRM", "crm", ["Texting and two-way SMS", "Phone and voicemail", "Online booking", "Intake forms", "Reviews and email marketing"],
         "Calls, texts and email arrive in one inbox. The AI receptionist answers the phone and books into the same schedule your staff use."),
        ("Ops & Finance", "finance", ["Supplement store", "Bill pay and AP", "Cards and expenses", "Inventory spreadsheets", "Reporting and spreadsheets"],
         "Products, stock, vendor bills and card spend sit next to the revenue that pays for them, and you can ask Anna about any of it."),
    ]
    assert sorted(t for _, _, ts, _ in RS_GROUPS for t in ts) == sorted(n for n, _, _, _ in STACK)
    # Dec 24 (Yaniv: "it should have the faded horizontal screen of the dashboard, and show in the EMR, CRM, RCM flow we have
    # on the home page and the integration wheel etc."): the hero sits over a wide Today dashboard on the navy panel that
    # fades out at the bottom, the home page's three layers carry the tools each one replaces, the back-office tools follow
    # as one row, and the integrations wheel comes right after, since it answers "what about the tools we want to keep?".
    adlp, V = g["adlp"], g["V"]
    import home2, platpage
    from devices import screen_img
    by = {lbl: (k, ts, line) for lbl, k, ts, line in RS_GROUPS}
    k, ts, line = by["Ops & Finance"]
    ops = f'''<li class="rsg-r"><div class="rsg-k"><b>Ops &amp; Finance</b><a href="/platform/{k}">See Ops &amp; Finance{g["lp"].ARROW}</a></div>
<div class="rsg-was"><p class="rsg-t">Replaces</p><ul>{"".join(f"<li>{E(t)}</li>" for t in ts)}</ul></div>
<p class="rsg-now"><span class="rsg-t">In {BRAND}</span>{E(line)}</p></li>'''
    dash = (f'<div class="po-panel rs-panel"><div class="rs-fade"><div class="rs-win">{screen_img("today", "web", "(max-width: 739px) 940px, (max-width: 1300px) 88vw, 1160px", eager=True)}</div></div></div>')
    css = "".join(f'<link rel="stylesheet" href="/assets/{c}?v={V(c)}">' for c in ("home.css", "platform.css", "askus.css"))
    cards = lambda xs: "".join(f'<div class="wcard"><span class="ico">{i+1}</span><h3 class="h4">{E(t)}</h3><p>{E(d)}</p></div>' for i, (t, d) in enumerate(xs))
    # Dec 17 (ad landing pages): the "All-in-one practice software" ads (searches like "medical practice management software"
    # and "ehr and billing software") land here, so the headline names that, and a real screen shows the one system.
    body = css + head(f"Practice management software with your EHR, billing and front desk in one system", f"Most practices run {len(STACK)-2} or more separate tools, each with its own login, its own copy of the patient and its own bill. {BRAND} replaces them with one system and one patient record.", [("Replace your stack", "/replace-your-stack")],
                '<div class="btn-row"><a class="btn btn-cta" href="/demo">Book a demo</a></div>' + adlp.proof()).replace(
                '</div></section>', f'</div>{dash}</section>', 1).replace(
                'sx-hero sx-hero-solo', 'sx-hero rs-hero', 1) + home2.layers(
                f'{len(STACK)} separate tools <span>become one system.</span>',
                "Your EMR, revenue cycle and patient CRM share one patient record in Arrow. Each part below lists the tools it takes over.",
                {x: by[x][1] for x in ("EMR", "RCM", "CRM")}) + f'''
<section class="band rs-ops"><div class="wrap rsg"><ol class="rsg-l">{ops}</ol></div></section>
{adlp.cta_row("See your own tools mapped onto Arrow", "Bring the list of what you pay for today. On a 30-minute walkthrough we show what Arrow replaces and what the move takes.", "stack_after_map")}
<div class="po po-close">{platpage.wheel(True)}</div>
<section class="band cream"><div class="wrap"><div class="shead"><h2>The cost you don't see on the invoices</h2><p class="lead">A revenue cycle leader at a multi-location group we spoke with counts five vendors behind a single claim: the EHR, an eligibility tool, a scribe, a coding service and an AI add-on. Together they cost hundreds of thousands of dollars a year, plus hours every week on calls with those vendors. Their verdict was that one system would be worth it even at a higher price.</p></div>
<div class="grid g3">{cards([("A contract per tool", "Each vendor has its own renewal, its own BAA and its own price increase to negotiate."), ("Hours on vendor calls", "When a claim breaks between two tools, your team calls both, and each points at the other."), ("Work that falls between tools", "The eligibility tool knows the plan changed, the EHR doesn't, and the claim denies a month later.")])}</div></div></section>
<section class="band"><div class="wrap"><div class="shead"><h2>Why one record matters more than one invoice</h2><p class="lead">Bundling separate products behind one bill doesn't remove the re-keying. These are the three things to test in any demo of a combined system.</p></div>
<div class="grid g3">{cards([("Codes flow from note to claim", "When you sign the note, the claim is already built. Nobody copies codes from one system into another."), ("One timeline per patient", "Visits, texts, calls, payments and orders for a patient all appear in one place."), ("One login for the whole team", "Everyone signs in once, with roles and a single audit log.")])}</div></div></section>
<div class="po">{platpage.secure()}</div>{ctaband("See your whole practice run on one system.")}<script src="/assets/home.js?v={V("home.js")}" defer></script>'''
    page("/replace-your-stack", f"Replace 15+ practice tools with one platform | {BRAND}", body, "See the 15+ tools a typical medical practice runs, from the EHR and clearinghouse to texting, dispensing and bill pay, and how Arrow replaces them with one platform.", crumbs=[("Replace your stack", "/replace-your-stack")], priority=0.8)

    # ---------------- comparisons (compare.py)
    versus.build(g)

    # ---------------- security and HIPAA
    sec = [("BAA with every workspace", "We sign a Business Associate Agreement with every practice when its workspace is created, before any patient data is added."),
           ("Encryption", "Data is encrypted in transit with TLS and at rest, on HIPAA-eligible hosting."),
           ("Access controls", "Role-based permissions, so each team member sees only what their role allows, and two-step sign-in for every user."),
           ("Audit logs", "Every view and change to a patient record is logged and reviewable by your admins."),
           ("Backups and recovery", "Automated backups with tested restore procedures."),
           ("AI and your data", "Patient data is used to provide the service to your practice. It is not used to train models for anyone else, and AI drafts are always reviewed by a clinician."),
           ("Minimum necessary", "Patient messages and campaigns are designed to share only what's needed, with consent and opt-outs tracked."),
           ("Your data is yours", "Export your data at any time, in standard formats.")]
    body = head("Security and HIPAA", f"{BRAND} is live and HIPAA compliant. We sign a Business Associate Agreement with every practice. This page describes how we protect patient data, and what we will and won't claim.", [("Security", "/security")]).replace('<section class="sx-hero', '<div class="navy-page" data-nav-dark><section class="sx-hero', 1) + f'''
<section class="band"><div class="wrap"><div class="grid g2">{"".join(f'<div class="wcard"><span class="check"></span><h3 class="h4">{E(t)}</h3><p>{E(d)}</p></div>' for t, d in sec)}</div></div></section>
<section class="band cream"><div class="wrap" style="max-width:860px"><h2>Certifications and audits</h2><p class="lead" style="margin-top:14px">{BRAND} is HIPAA compliant and signs a BAA, but does not yet hold certifications such as SOC 2 or HITRUST. We'll list each audit here, with its date, once it's done.</p>
<h2 style="margin-top:40px">Clinical documentation standards</h2><p class="lead" style="margin-top:14px">{BRAND}'s notes are built to follow the Guidelines for Effective Use of the EMR hosted by the AAMC and the CMS guide to medical record documentation. <a href="/documentation-standards">See how each guideline maps to {BRAND}</a>, including what isn't built yet.</p>
<h2 style="margin-top:40px">Report a security issue</h2><p class="lead" style="margin-top:14px">Email <a href="mailto:team@runonarrow.com">team@runonarrow.com</a> and we'll respond promptly.</p></div></section></div>{ctaband()}'''
    page("/security", f"Security and HIPAA compliance | {BRAND}", body, f"How {BRAND} protects patient data: BAAs, encryption, access controls, audit logs, backups and how AI uses your data. Plus our honest certification status.", crumbs=[("Security", "/security")], priority=0.6)

    # ---------------- documentation standards (AAMC-hosted EMR guidelines and CMS documentation requirements)
    # Each row maps a published guideline to what the app actually does (see app/src/app/visit/[id]/page.tsx).
    # Status is honest: "Built", "Partly" or "Not yet". Never imply endorsement or certification.
    AAMC_URL = "https://www.aamc.org/media/28271/download"
    CMS_URL = "https://www.cms.gov/files/document/certmedrecdoc10workgroup.pdf"
    ds_src = [("Guidelines for Effective Use of the EMR", "UC Davis Health System, Clinical Documentation Task Force of the Medical Records Committee, 2010. Hosted by the AAMC.", AAMC_URL,
               "Six principles for quality notes: patient centered, timely, concise and relevant, accurate, compliant, and reviewed by a supervisor."),
              ("Complying with Medical Record Documentation Requirements", "CMS Medicare Learning Network, MLN909160, October 2024.", CMS_URL,
               "What reviewers look for in a record: complete and legible notes, authenticated signatures, medical necessity and documented intent to order.")]
    ds = [("Patient centered", "EMR guidelines", "The author reviews anything filled in automatically and makes clear where information came from.",
           "The scribe drafts from today's conversation and the note is marked as AI-drafted on the chart. You accept or dismiss each vital, risk and charge it picked up before you can sign.", "Built"),
          ("Timely", "EMR guidelines", "Notes are filed promptly, without delay.",
           "The draft is ready when the visit ends. A note you haven't signed stays on Today under Needs you until you sign it.", "Built"),
          ("Concise, no stale copy-forward", "EMR guidelines", "Avoid copying forward information that is no longer relevant to the patient's condition.",
           "Arrow has no button that copies the last note forward. Each note is drafted from this visit, and switching templates changes the headings, not the clinical content.", "Built"),
          ("Accurate", "EMR guidelines", "The author is responsible for everything in a signed note, whether it was typed, copied or imported.",
           "You can't sign until you confirm you reviewed the draft note, codes and orders. An allergy conflict blocks signing, and a drug interaction needs your acknowledgment.", "Built"),
          ("Addenda, never edits", "EMR guidelines", "Corrections go in an addendum, and the original note is never deleted.",
           "Signed notes are locked. A correction is added as an addendum with its author and time, and the original stays exactly as signed.", "Built"),
          ("Electronic signature", "CMS", "An electronic signature shows a printed statement such as \u201celectronically signed by\u201d, the provider's name and credential, and a date and time.",
           "Every signed note carries a line such as \u201cElectronically signed by Sarah Lee, MD on Dec 9, 2026 at 10:42 AM\u201d.", "Built"),
          ("Medical necessity and intent", "CMS", "The record supports the medical necessity of what was billed, and orders show the intent to order.",
           "Billing starts only from a signed note. Each billed service is linked to a diagnosis, insurance visits need at least one ICD-10 code, and orders are written into the signed note.", "Built"),
          ("Required note elements", "EMR guidelines and CMS", "Each note type contains the elements that regulations and payers require.",
           "Signing is blocked while any section is empty or the plan is missing. Templates cover SOAP and APSO visits, annual physicals, phone calls, procedures (with consent), telehealth, BIRP and DAP for behavioral health, and SBAR for handoffs. Inpatient note types such as discharge summaries and pre-anesthesia notes aren't templated, because Arrow is built for outpatient practices.", "Partly"),
          ("Supervisor review of trainee notes", "EMR guidelines", "Trainee notes are reviewed and cosigned, with the attending's statement at the top.",
           "A resident or student can write the note under their attending. It shows on the attending's Today list, the attending's attestation goes at the top of the note, and nothing is final or billed until they cosign.", "Built"),
          ("Problem list reconciled at handoff", "EMR guidelines", "The problem list is reconciled when a patient is transferred or handed off.",
           "An SBAR handoff or transfer note can't be signed until each problem is confirmed as active, chronic or resolved. The chart then shows when the list was reconciled, and by whom.", "Built")]
    tone = {"Built": "g", "Partly": "y", "Not yet": "t"}
    built = sum(1 for r in ds if r[4] == "Built")
    src_cards = "".join(f'<div class="wcard ds-src"><span class="ptag">Source</span><h3 class="h4"><a href="{u}" rel="noopener" target="_blank">{E(t)}</a></h3><p class="ds-by">{E(by)}</p><p>{E(d)}</p></div>' for t, by, u, d in ds_src)
    rows = "".join(f'''<li class="ds-row"><div class="ds-g"><span class="pill {tone[st]}">{E(st)}</span><h3 class="h4">{E(t)}</h3><p class="ds-says"><b>{E(src)}:</b> {E(says)}</p></div><p class="ds-arrow">{E(how)}</p></li>''' for t, src, says, how, st in ds)
    body = head("Notes that hold up to review", f"{BRAND}'s chart is built to follow two published guides to EMR documentation: the Guidelines for Effective Use of the EMR hosted by the AAMC, and the CMS guide to medical record documentation. Here is how each guideline maps to {BRAND}, including the ones we don't meet yet.", [("Security", "/security"), ("Documentation standards", "/documentation-standards")]) + f'''
<section class="band"><div class="wrap"><div class="grid g2">{src_cards}</div></div></section>
<section class="band cream"><div class="wrap" style="max-width:1000px"><div class="shead"><h2>Guideline by guideline</h2><p class="lead">{built} of {len(ds)} are fully built into {BRAND} today. Anything only partly built is marked, so you know before you sign up.</p></div>
<ol class="ds-list">{rows}</ol></div></section>
<section class="band"><div class="wrap" style="max-width:860px"><h2>What this page is, and isn't</h2><p class="lead" style="margin-top:14px">These guidelines describe how clinicians should document. The note is still yours: {BRAND} is designed to make the guideline the easy path, and you review and sign everything. The AAMC, UC Davis Health and CMS have not reviewed, certified or endorsed {BRAND}. This page isn't legal or billing advice, so check your payers' and your state's rules too.</p>
<p class="lead" style="margin-top:14px">See also <a href="/security">Security and HIPAA</a> for how patient data is protected.</p></div></section>{ctaband()}'''
    page("/documentation-standards", f"Clinical documentation standards: AAMC-hosted EMR guidelines and CMS | {BRAND}", body, f"How {BRAND}'s notes map to the Guidelines for Effective Use of the EMR hosted by the AAMC and to CMS medical record documentation requirements, including what isn't built yet.", crumbs=[("Security", "/security"), ("Documentation standards", "/documentation-standards")], priority=0.6)

    # ---------------- customers (sample, noindex)
    st = ""
    for s in STORIES:
        st += f'''<article class="story"><div class="story-img">{g["painted"]({"functional-medicine": "card-olive", "med-spa": "feat-sunset", "primary-care": "feat-sky"}.get(s["slug"], "feat-valley"), {"functional-medicine": "pharmacy--functional-medicine", "med-spa": "schedule--med-spa", "primary-care": "visit--primary-care"}.get(s["slug"], "today"))}</div><div class="story-body"><span class="ptag">Sample story · illustrative</span><h2>{E(s["practice"])}</h2>
<div class="grid g2" style="margin-top:20px"><div><h3 class="h4">Before</h3><ul>{"".join(f"<li>{E(x)}</li>" for x in s["before"])}</ul></div><div><h3 class="h4">With {BRAND}</h3><ul>{"".join(f"<li>{E(x)}</li>" for x in s["after"])}</ul></div></div>
<blockquote>“{E(s["quote"])}”<cite>{E(s["who"])}</cite></blockquote></div></article>'''
    body = head("How practices run on one roof", f"These are illustrative sample stories that show how {BRAND} is designed to work. They are composites, not real customers, and include no real results.", [("Customers", "/customers")]) + f'<section class="band"><div class="wrap stories">{st}</div></section>{ctaband("Be one of our first practices.", "Book a live walkthrough on your own workflows.")}'
    page("/customers", f"Sample customer stories | {BRAND}", body, f"Illustrative sample stories showing how practices run on {BRAND}.", noindex=True)

    # ---------------- integrations
    # Dec 18, Yaniv: "take out which integrations are planned just put them all on that page". One list with no
    # status badges. Follow-up: "Just list them don't say what's happening", so no live/planned note or FAQ either.
    secs = ""
    for name, status, items in INTEGRATIONS:
        cell = lambda n, d, st=None: (f'<div class="ig-item"><span class="ig-h"><img class="ig-ic" src="/img/integrations/icons/{ICONS[n]}.webp" width="40" height="40" alt="" loading="lazy" decoding="async"><b>{E(n)}</b></span><small>{E(d)}</small></div>'
                                      if n in ICONS else f"<div class=ig-item>{PARTNER_MARKS.get(n) or f'<b>{E(n)}</b>'}<small>{E(d)}</small></div>")
        secs += f'<div class="ig"><h3>{E(name)}</h3><div class="ig-grid">{"".join(cell(*it) for it in items)}</div></div>'
    body = head("Integrations", f"Most of what other platforms integrate is built into {BRAND}. Here is every tool, lab, payer network and device {BRAND} works with.", [("Integrations", "/integrations")]) + f'<section class="band"><div class="wrap">{secs}<p class="note">Third-party names are trademarks of their owners and don\'t imply partnership.</p></div></section>' + f'<link rel="stylesheet" href="/assets/askus.css?v={g["V"]("askus.css")}">' + askus.banner() + ctaband()
    page("/integrations", f"EHR integrations: labs, eRx, payments and more | {BRAND}", body, f"Every integration {BRAND} works with: labs, e-prescribing, clearinghouse, payments, payroll, cards, accounting, calendars and devices.", crumbs=[("Integrations", "/integrations")], priority=0.6)


def chat_kb(BRAND, CATEGORIES, SPECIALTIES, POSTS):
    """Knowledge base for the on-site assistant: [keywords, answer, links]."""
    kb = [
        (["price", "pricing", "cost", "how much", "plan", "expensive"], "We share pricing on a short demo, based on your practice. Data migration and onboarding are free, billing and revenue cycle management is an optional add-on, and voice AI is billed by usage.", [("Book a demo", "/demo")]),
        (["trial", "free trial", "try it", "sign up", "signup"], "There isn't a free trial right now. Book a 30-minute walkthrough and a product expert will show you Arrow on your own workflows.", [("Book a demo", "/demo")]),
        (["demo", "walkthrough", "talk to", "sales", "meeting", "call me"], "A live walkthrough is 30 minutes with a product expert, on your own workflows. I can take your details here, or you can pick a time on the booking page.", [("Pick a time", "/demo")]),
        (["migrat", "switch", "move my data", "import", "change ehr", "current ehr"], "Switching is free. We export, map and import your patients, charts, documents, balances and appointments, then train your team before go-live. Most small practices switch within a few weeks.", [("How switching works", "/switch"), ("Migration guide", "/blog/switching-ehr-data-migration-plan")]),
        (["hipaa", "secure", "security", "baa", "privacy", "soc", "hitrust", "encrypt"], f"Yes. {BRAND} is live and HIPAA compliant. We sign a BAA with every practice, and every workspace gets encrypted HIPAA-eligible hosting, role-based access with audit logs, and two-step sign-in. It doesn't yet hold SOC 2 or HITRUST certification.", [("Security and HIPAA", "/security")]),
        (["scribe", "ambient", "note", "charting", "documentation", "dictation"], "The ambient AI scribe listens to the visit with consent, drafts the note in your specialty's format, suggests codes and queues orders. The clinician reviews and signs, and codes flow into the claim.", [("AI EHR", "/platform/ehr"), ("Scribe buyer's guide", "/blog/ambient-ai-scribe-buyers-guide")]),
        (["billing", "claim", "denial", "rcm", "insurance", "coding", "clearinghouse", "eligibility"], "Revenue cycle is built in: eligibility checks, AI-suggested codes from the note, claim scrubbing, denial management with draft appeals, and online payments for patient balances.", [("Revenue cycle", "/platform/rcm"), ("Denials checklist", "/blog/reduce-claim-denials-checklist")]),
        (["text", "sms", "inbox", "message", "crm", "marketing", "campaign", "reactivat", "recall", "voicemail"], "Every text, call, voicemail and secure message lands in one inbox, threaded per patient. You can run text and email campaigns for recalls, win-backs, new services and review requests, with consent and opt-outs enforced and the visits each campaign booked.", [("Patient CRM", "/platform/crm")]),
        (["supplement", "fullscript", "dispens", "protocol", "retail", "product"], "You can send supplement protocols straight from the chart. Patients check out and can get auto-ship, all on the same record. No separate store needed.", [("E-prescribing and supplements", "/platform/dispensing")]),
        (["prescri", "erx", "e-prescrib", "pharmacy", "refill"], "E-prescribing is part of the platform. The doctor sends the prescription through DoseSpot and the patient's pharmacy fills it.", [("E-prescribing and supplements", "/platform/dispensing")]),
        (["finance", "vendor", "bill pay", "ap", "accounts payable", "card", "expense", "budget", "inventory", "bank", "payroll", "gusto", "adp", "rippling", "ramp", "brex", "amex"], "The business side runs in the same place: bank accounts, vendor bills and approvals, card spend and inventory, next to your revenue. Payroll from Gusto, ADP, Rippling or Paychex and card spend from Ramp, Brex, Amex and bank cards feed the P&L.", [("Finance", "/platform/finance")]),
        (["schedul", "book", "appointment", "agent", "receptionist", "phone", "voice", "no-show", "waitlist"], "Agentic scheduling: voice and chat agents answer calls and texts around the clock and book, move or fill visits from the waitlist. Patients' own AI assistants can book through a secure API.", [("AI assistant", "/platform/ai-assistant"), ("Agentic scheduling guide", "/blog/agentic-scheduling-ai-agents-book-appointments")]),
        (["assistant", "ask ariya", "ask anna", "anna", "question", "report", "analytics", "dashboard"], "Ask Anna answers questions across the chart and the money, like who owes over $200 and has a visit next week, and can act on the answer.", [("AI assistant", "/platform/ai-assistant")]),
        (["cash", "membership", "package", "med spa", "medspa", "deposit", "superbill", "self-pay"], "Cash-pay practices get memberships, packages, deposits, retail and superbills in one checkout, with remaining sessions on the patient record.", [("Med spa", "/specialties/med-spa"), ("Cash-pay guide", "/blog/cash-pay-clinic-memberships-packages-dispensing")]),
        (["stripe", "copay", "card on file", "payment link", "text to pay", "text-to-pay", "tap to pay", "contactless", "take payments", "patient payment", "credit card"], f"Patient payments in {BRAND} are powered by Stripe: copays at check-in, cards on file, payment links, memberships and packages, all posted to the visit. Tap to Pay takes contactless payments at the desk on an iPhone or Android phone. Payment plans are coming soon.", [("Patient payments", "/platform/payments"), ("See pricing", "/pricing")]),
        (["integrat", "lab", "quest", "labcorp", "quickbooks", "stripe", "api", "fhir"], "Much of what other platforms integrate is built in. Card payments run on Stripe. Lab orders go to Quest and Labcorp, prescriptions go out through DoseSpot and claims through Stedi. Bank accounts connect through Plaid, and entries sync to QuickBooks and Xero.", [("Integrations", "/integrations")]),
        (["athena", "tebra", "kareo", "modmed", "drchrono", "elation", "simplepractice", "jane", "practice better", "sis", "eclinicalworks", "ecw", "epic", "nextgen", "practice fusion", "compare", "vs", "versus", "competitor", "alternative"], "Here are side-by-side comparisons with ModMed, athenahealth, eClinicalWorks, Epic, NextGen, Tebra, DrChrono, Elation, Practice Fusion, Jane, SimplePractice, Practice Better and SIS, from their own public pages, including where they are ahead today.", [("Versus", "/versus")]),
        (["save", "roi", "return", "worth it", "tools", "stack", "replace"], "Most practices run 15 or more tools. Arrow replaces them with one system and one patient record, and the replace-your-stack page lists each one.", [("Replace your stack", "/replace-your-stack")]),
        (["telehealth", "video", "virtual"], "Telehealth video is built in. You start it from the schedule, and the patient joins from a text link in their browser, with no app to install.", [("Platform", "/platform")]),
        (["mobile", "ipad", "app", "phone app", "tablet", "patient app", "portal"], f"{BRAND} works on desktop, iPad and phone, so you can chart, message and approve bills from anywhere. Patients don't need an app at all: booking, intake, payments and visit notes reach them as secure links by text or email.", [("Book a demo", "/demo")]),
        (["who are you", "company", "founder", "about"], f"{BRAND} is the AI operating system for medical practices: one platform in place of the 15-tool stack practices run on today. It replaces the outdated EHR and the billing, phone, scheduling and messaging tools bolted onto it.", [("Company", "/company")]),
    ]
    spec = [s for s in SPECIALTIES]
    return {"kb": [{"k": k, "a": a, "l": l} for k, a, l in kb],
            "spec": [{"k": [s["name"].lower()] + [w for w in s["slug"].split("-") if len(w) > 3], "n": s["name"], "u": f"/specialties/{s['slug']}", "h": s["hero"]} for s in spec]}
