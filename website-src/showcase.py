"""Homepage use-case carousel: pastel pill tabs that slide sideways, each showing a big ARIYA
app window on a tinted block with two floating cards. Sample data only."""
from brand import icon_svg

def _table(cols, rows, hi=0):
    th = "".join(f"<th>{c}</th>" for c in cols)
    # the last two rows fade out as decoration, so they are hidden from screen readers and contrast checks
    tr = "".join(f'<tr{" class=hi" if i == hi else ""}{" aria-hidden=true" if i >= len(rows) - 2 else ""}>' + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for i, r in enumerate(rows))
    return f'<table class="uc-tbl" role="presentation"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table>'

def _pill(t, c="g"):
    return f'<span class="pill {c}">{t}</span>'

def _win(title, count, actions, table):
    acts = "".join(f"<span>{a}</span>" for a in actions)
    return f'''<div class="uc-win"><div class="uc-bar">{icon_svg("uc-mk", 22)}<b>ariya</b><span class="uc-crumb">{title}</span><span class="uc-count">{count}</span><span class="uc-acts">{acts}</span></div>{table}</div>'''

def _card(head, body, cls=""):
    return f'<div class="uc-card {cls}"><div class="uc-ch">{head}</div><div class="uc-cb">{body}</div></div>'

CASES = [
    dict(key="scribe", tab="AI scribe", t="#FDE7F1", a="#F7B6D2",
         lead="The note writes itself while you talk, with codes and orders ready to sign.",
         win=_win("Today's visits", "14 visits", ["Sign all", "Filter"], _table(
             ["Time", "Patient", "Visit", "Note", "Codes", "Orders"],
             [["9:40", "Maya Patel", "Annual wellness", _pill("Drafted by AI", "b"), "99396, Z00.00", "CBC, TSH"],
              ["10:10", "Dan Ruiz", "Follow-up", _pill("Signed"), "99214, E11.9", "A1c"],
              ["10:30", "Kim Lau", "Rash", _pill("Signed"), "99213, L30.9", "Rx sent"],
              ["11:00", "Tom Owens", "Knee pain", _pill("Listening…", "y"), "", ""],
              ["11:30", "Sara Lin", "New patient", _pill("Scheduled", "t"), "", ""],
              ["12:00", "Ana Gomez", "Labs review", _pill("Scheduled", "t"), "", ""]])),
         left=_card("<b>Live transcript</b><span class='uc-live'>● Recording</span>",
                    '<p class="q">"Any chest pain or shortness of breath?"</p><p class="a">"No, just tired in the afternoons."</p><p class="q">"Let\'s check a CBC and a thyroid panel."</p>'),
         right=_card("<b>Visit note</b><span class='muted'>Maya Patel</span>",
                     '<div class="sh">Assessment</div><p>Fatigue, unspecified <mark>R53.83</mark></p><div class="sh">Plan</div><p>CBC and TSH today. Follow up by portal in <mark>2 weeks</mark>.</p><div class="uc-btns"><span class="ghost">Edit</span><span class="go">Sign note</span></div>')),
    dict(key="booking", tab="Booking agent", t="#FDF5D2", a="#F3DE74",
         lead="Voice and text agents book, move and fill visits around the clock.",
         win=_win("Schedule · Tuesday", "Fully booked", ["Waitlist", "Day view"], _table(
             ["Time", "Patient", "Booked by", "Channel", "Status"],
             [["9:00", "Maya Patel", "Front desk", "Phone", _pill("Confirmed")],
              ["9:30", "Dan Ruiz", "ARIYA voice agent", "Call, 11:48 pm", _pill("Moved from Thu", "b")],
              ["10:00", "Sara Lin", "Her AI assistant", "Booking API", _pill("New patient", "p")],
              ["10:30", "Tom Owens", "ARIYA text agent", "SMS waitlist", _pill("Gap filled", "y")],
              ["11:00", "Kim Lau", "Online booking", "Web", _pill("Confirmed")],
              ["11:30", "Ana Gomez", "ARIYA voice agent", "Call", _pill("Confirmed")]], hi=1)),
         left=_card("<b>Text · Dan Ruiz</b><span class='muted'>11:48 pm</span>",
                    '<p class="in">Can I move Thursday to earlier in the week?</p><p class="out">Tuesday at 9:30 am with Dr. Lee is open. Want it?</p><p class="in">Yes please</p><p class="out">Done. See you Tuesday at 9:30.</p>'),
         right=_card("<b>Waitlist offer</b><span class='pill g'>Accepted</span>",
                     '<p>A 10:30 slot opened after a cancellation. ARIYA texted 3 waitlisted patients and <mark>Tom Owens</mark> took it in 4 minutes.</p>')),
    dict(key="claims", tab="Claims and billing", t="#ECE6FB", a="#CDBDF6",
         lead="Codes flow from the note into a scrubbed claim, and denials come back with an appeal drafted.",
         win=_win("Claims", "97.8% clean claim rate", ["Submit batch", "Filter"], _table(
             ["Patient", "Payer", "CPT", "Amount", "Status"],
             [["J. Alvarez", "BCBS", "99214", "$212.00", _pill("Paid")],
              ["M. Chen", "Aetna", "99396", "$148.00", _pill("Submitted", "b")],
              ["L. Brooks", "Cigna", "99215", "$310.00", _pill("Denied, appeal drafted", "r")],
              ["R. Okafor", "UHC", "99213", "$96.00", _pill("Needs info", "y")],
              ["S. Kim", "Medicare", "G0439", "$184.50", _pill("Paid")],
              ["A. Grant", "Humana", "99214", "$201.00", _pill("Paid")]], hi=2)),
         left=_card("<b>Denial · L. Brooks</b><span class='pill r'>CO-50</span>",
                    '<p>Cigna says medical necessity wasn\'t shown. ARIYA pulled the note and drafted an appeal citing <mark>3 visit findings</mark>.</p><div class="uc-btns"><span class="ghost">Review</span><span class="go">Send appeal</span></div>'),
         right=_card("<b>Collected today</b><span class='pill g'>+18%</span>",
                     '<div class="big">$14,820</div><p class="muted">Claims $9,410 · Patients $4,060 · Store $1,350</p>')),
    dict(key="crm", tab="Patient campaigns", t="#FDE8DC", a="#F8C2A2",
         lead="Find patients who are due, overdue or drifting away, and reach them with a compliant message.",
         win=_win("Audience · Overdue annual physical", "212 patients", ["Add filter", "Send"], _table(
             ["Patient", "Last visit", "Reason", "Prefers", "Status"],
             [["Jenna Park", "Oct 2025", "Annual due", "Text", _pill("Booked")],
              ["Leo Grant", "Sep 2025", "Annual due", "Email", _pill("Opened", "b")],
              ["Priya Shah", "Aug 2025", "Annual + labs", "Text", _pill("Booked")],
              ["Omar Haddad", "Jul 2025", "Annual due", "Text", _pill("Sent", "t")],
              ["Grace Wu", "Jun 2025", "A1c overdue", "Call", _pill("Queued", "y")],
              ["Ben Ortiz", "May 2025", "Annual due", "Text", _pill("Sent", "t")]])),
         left=_card("<b>Text message</b><span class='muted'>Preview</span>",
                    '<p class="out">Hi <mark>Jenna</mark>, it\'s Dr. Lee\'s office. You\'re due for your annual physical. Tap to pick a time that works: ariya.link/book</p><p class="muted small">Reply STOP to opt out</p>'),
         right=_card("<b>Campaign results</b><span class='muted'>7 days</span>",
                     '<div class="uc-stats"><div><b>212</b><span>Reached</span></div><div><b>64%</b><span>Opened</span></div><div><b>48</b><span>Booked</span></div></div>')),
    dict(key="inbox", tab="Unified inbox", t="#E3EBFD", a="#AFC6FB",
         lead="Texts, calls, voicemail, portal and email land on one timeline, with replies drafted for you.",
         win=_win("Inbox", "9 open", ["Assign", "Mark done"], _table(
             ["From", "Channel", "Message", "Owner", "Status"],
             [["Maya Patel", "SMS", "When are my labs back?", "Ana", _pill("Reply drafted", "b")],
              ["Dan Ruiz", "Voicemail", "Calling to reschedule Thursday…", "AI agent", _pill("Handled")],
              ["Kim Lau", "Portal", "Is the rash cream safe while nursing?", "Dr. Lee", _pill("Needs provider", "y")],
              ["Tom Owens", "Email", "Receipt for my last visit please", "AI agent", _pill("Handled")],
              ["Aetna", "Fax", "Prior auth approved · 72148", "Billing", _pill("Filed")],
              ["Sara Lin", "SMS", "What should I bring Tuesday?", "AI agent", _pill("Handled")]])),
         left=_card("<b>Maya Patel</b><span class='muted'>SMS</span>",
                    '<p class="in">When are my labs back?</p><p class="out draft">Hi Maya, your CBC and thyroid results came in this morning and look normal. Dr. Lee left a note in your portal.</p><div class="uc-btns"><span class="ghost">Edit</span><span class="go">Send</span></div>'),
         right=_card("<b>Patient timeline</b><span class='muted'>Maya Patel</span>",
                     '<ul class="uc-tl"><li><i class="ai"></i>Note signed<time>9:42</time></li><li><i class="cl"></i>Claim sent · Aetna<time>9:45</time></li><li><i class="pay"></i>Copay paid · $40<time>10:11</time></li><li><i class="msg"></i>Labs question<time>2:05</time></li></ul>')),
    dict(key="dispensing", tab="Dispensing", t="#DCEFD3", a="#A9D69B",
         lead="Send prescriptions, supplement protocols and products from the chart. Patients pay by text.",
         win=_win("Orders", "38 this week", ["New protocol", "Inventory"], _table(
             ["Patient", "Protocol", "Items", "Total", "Status"],
             [["Maya Patel", "Energy reset", "3", "$93.00", _pill("Paid, shipping")],
              ["Leo Grant", "Gut repair", "4", "$128.00", _pill("Awaiting payment", "y")],
              ["Priya Shah", "Vitamin D", "1", "$24.00", _pill("Auto-ship", "b")],
              ["Omar Haddad", "Sleep support", "2", "$57.00", _pill("Paid, shipping")],
              ["Grace Wu", "Metabolic", "5", "$162.00", _pill("Delivered")],
              ["Ben Ortiz", "Recovery", "2", "$61.00", _pill("Auto-ship", "b")]])),
         left=_card("<b>Protocol · Energy reset</b><span class='pill g'>Ordered</span>",
                    '<ul class="uc-list"><li>Vitamin D3 5,000 IU<span>$24.00</span></li><li>Magnesium glycinate<span>$31.00</span></li><li>Omega-3 1,000 mg<span>$38.00</span></li></ul>'),
         right=_card("<b>Text to pay</b><span class='muted'>Maya Patel</span>",
                     '<div class="big">$93.00</div><p class="muted">Card on file ending 4242 · Auto-ship every 60 days</p><div class="uc-btns"><span class="go">Pay now</span></div>')),
    dict(key="finance", tab="Bills and spend", t="#FDE7F1", a="#F5B3C9",
         lead="Vendor bills, cards and budgets live next to every visit and payment.",
         win=_win("Bills", "December", ["Pay run", "Budgets"], _table(
             ["Vendor", "Category", "Due", "Amount", "Status"],
             [["Henry Schein", "Medical supplies", "Dec 6", "$1,284.10", _pill("Approve", "y")],
              ["LabCorp", "Lab services", "Dec 9", "$642.00", _pill("Scheduled", "b")],
              ["Office lease", "Rent", "Dec 1", "$6,500.00", _pill("Autopay")],
              ["Fullscript", "Supplements", "Dec 12", "$2,118.40", _pill("Scheduled", "b")],
              ["Google Ads", "Marketing", "Dec 15", "$900.00", _pill("Card")],
              ["Comcast", "Internet", "Dec 18", "$189.00", _pill("Autopay")]])),
         left=_card("<b>Approve bill</b><span class='muted'>Henry Schein</span>",
                    '<p>Matches PO #1042 and the packing slip. <mark>2 items</mark> back-ordered and left off the bill.</p><div class="uc-btns"><span class="ghost">Hold</span><span class="go">Approve $1,284.10</span></div>'),
         right=_card("<b>Budget used</b><span class='muted'>December</span>",
                     '<div class="uc-bud"><span>Supplies</span><i style="--w:72%"></i><em>72%</em><span>Marketing</span><i style="--w:41%"></i><em>41%</em><span>Software</span><i style="--w:18%"></i><em>18%</em></div>')),
    dict(key="ask", tab="Ask ARIYA", t="#ECE6FB", a="#C9B8F4",
         lead="Ask anything across the chart and the money, and let ARIYA take the next step.",
         win=_win("Ask ARIYA", "Answer · 4 patients", ["Export", "Save view"], _table(
             ["Patient", "Balance", "Next visit", "Payer", "Suggested step"],
             [["L. Brooks", "$480.00", "Tue 9:00", "Cigna", _pill("Text payment link", "b")],
              ["R. Okafor", "$356.00", "Wed 11:30", "UHC", _pill("Text payment link", "b")],
              ["J. Diaz", "$312.00", "Thu 2:00", "Self-pay", _pill("Offer payment plan", "y")],
              ["A. Grant", "$234.00", "Fri 10:30", "Humana", _pill("Text payment link", "b")]])),
         left=_card("<b>You asked</b>",
                    '<p class="out">Who owes over $200 and has a visit next week?</p><p class="in"><b>4 patients, $1,382 total.</b> Want me to text each one a payment link before their visit?</p><div class="uc-btns"><span class="go">Yes, send them</span></div>'),
         right=_card("<b>Sent</b><span class='pill g'>4 of 4</span>",
                     '<p>Payment links went out by text. <mark>2 already paid</mark>, $790 collected before the visits.</p>')),
]

def showcase():
    tabs = "".join(f'<button class="uc-tab" role="tab" id="uct-{c["key"]}" aria-controls="ucp-{c["key"]}" aria-selected="{"true" if i == 0 else "false"}" tabindex="{0 if i == 0 else -1}" style="--a:{c["a"]}">{c["tab"]}</button>' for i, c in enumerate(CASES))
    panels = "".join(f'''<div class="uc-panel" role="tabpanel" id="ucp-{c["key"]}" aria-labelledby="uct-{c["key"]}" style="--t:{c["t"]};--a:{c["a"]}"{"" if i == 0 else " hidden"}>
<p class="uc-lead">{c["lead"]}</p><div class="uc-stage"><div class="uc-block"></div>{c["win"]}<div class="uc-fl l">{c["left"]}</div><div class="uc-fl r">{c["right"]}</div></div></div>''' for i, c in enumerate(CASES))
    return f'''<section class="band usecases"><div class="wrap">
<div class="shead"><p class="tagpill"><span>See it work</span></p><h2>One platform, every job in the practice</h2><p class="lead">Pick a workflow to see how ARIYA runs it. Sample data shown.</p></div>
<div class="uc" data-uc><div class="uc-tabs-wrap"><div class="uc-tabs" role="tablist" aria-label="ARIYA workflows">{tabs}</div></div>{panels}</div>
</div></section>'''

# ---------------------------------------------------------------- platform layers + feature index
def ehr_chart():
    side = "".join(f'<li{" class=on" if i == 0 else ""}>{x}</li>' for i, x in enumerate(["Summary", "Vitals", "Diagnoses", "Medications", "Allergies", "Labs", "Supplements", "Visit notes", "Documents"]))
    vit = "".join(f'<div><span>{a}</span><b>{b}</b><em>{c}</em></div>' for a, b, c in [("BP", "128/80", "mmHg"), ("HR", "70", "bpm"), ("SpO₂", "99", "%"), ("Temp", "98.1", "°F"), ("Weight", "160", "lb"), ("BMI", "26.6", "")])
    dx = "".join(f'<span class="dx{" ai" if ai else ""}">{n}<code>{c}</code></span>' for n, c, ai in [("Fatigue", "R53.83", True), ("Vitamin D deficiency", "E55.9", False), ("Hyperlipidemia", "E78.5", False), ("Subclinical hypothyroidism", "E02", True)])
    return f'''<div class="uc-win chart"><div class="uc-bar">{icon_svg("uc-mk", 22)}<b>ariya</b><span class="uc-crumb">Maya Patel</span><span class="uc-count">42 · MRN 30817</span><span class="uc-acts"><span>Overview</span><span>SOAP note</span><span>Orders</span></span></div>
<div class="ch-body"><ul class="ch-side">{side}</ul><div class="ch-main">
<div class="ch-ai"><b>Review ARIYA's suggestions</b><span>2 diagnoses · 1 order · 3 codes</span><span class="go">Review</span></div>
<div class="ch-sh">Summary</div><p>42-year-old seen for her annual visit with three weeks of afternoon fatigue. No chest pain or shortness of breath. Vitamin D was low in March. TSH is mildly raised at 5.2.</p>
<div class="ch-sh">Vitals</div><div class="ch-vit">{vit}</div>
<div class="ch-sh">Diagnoses</div><div class="ch-dx">{dx}</div>
</div></div></div>'''

LAYERS = [
    ("ehr", "AI EHR", "Electronic health record", "One coded chart per patient. The ambient scribe drafts the note from the visit, suggests diagnoses and codes, and holds anything it adds until a clinician signs."),
    ("rcm", "Revenue cycle", "Billing and claims", "Eligibility runs before the visit, codes come straight from the note, claims go out scrubbed, and denials come back with an appeal already drafted."),
    ("crm", "Patient CRM", "Inbox and campaigns", "Every text, call, voicemail and portal message lands on one timeline. Find patients who are due or drifting away and reach them with a compliant message."),
    ("dispensing", "Prescribing and dispensing", "eRx and dispensary", "Send prescriptions, supplement protocols and products from the chart. Patients check out by text and refills run on auto-ship."),
    ("ops-finance", "Ops and finance", "Bills, cards and budgets", "Vendor bills, purchase orders, cards and budgets sit next to every visit and payment, so you see the whole business in one place."),
    ("ai-assistant", "AI assistant", "Agents across the practice", "Ask anything across the chart and the money, and let ARIYA take the next step: book the visit, send the link, chase the balance."),
]
LAYER_SCREEN = {"rcm": "claims", "crm": "crm", "dispensing": "dispensing", "ops-finance": "finance", "ai-assistant": "ask"}

def layers(backdrop):
    win = {c["key"]: c for c in CASES}
    items, screens = "", ""
    for i, (slug, name, sub, para) in enumerate(LAYERS):
        on = i == 0
        items += f'''<div class="lay-i{" on" if on else ""}" data-i="{i}"><h3><button type="button" aria-expanded="{"true" if on else "false"}" aria-controls="lay-p{i}"><b>{name}</b><span>{sub}</span></button></h3><div class="lay-p" id="lay-p{i}"{"" if on else " hidden"}><p>{para}</p><a class="arrow" href="/platform/{slug}">Explore {name}</a></div></div>'''
        scr = ehr_chart() if slug == "ehr" else win[LAYER_SCREEN[slug]]["win"]
        c = win[LAYER_SCREEN.get(slug, "scribe")]
        screens += f'<div class="lay-s{" on" if on else ""}" data-i="{i}" style="--t:{c["t"]};--a:{c["a"]}" aria-hidden="{"false" if on else "true"}">{scr}</div>'
    return f'''<section class="band layers"><div class="wrap lay" data-layers>
<div class="lay-l"><h2>One roof,<br><em>six layers.</em></h2><p class="lead">ARIYA is your EHR, your revenue cycle, your patient CRM, your dispensary and your back office on one record, so a visit goes from first call to signed note to paid claim without leaving it.</p>
<div class="lay-list">{items}</div></div>
<div class="lay-r"><div class="lay-stage"><img class="lay-bg" src="{backdrop}" alt="" loading="lazy" decoding="async" width="1600" height="680">{screens}</div><p class="lay-note">Sample data shown.</p></div>
</div></section>'''

FEATURES = [
    ("Front desk", [("AI receptionist", "Answers calls and texts, books visits.", "crm"), ("Scheduling and booking", "Team calendars, online and AI-agent booking.", "ai-assistant"), ("Unified inbox", "Texts, calls, email and portal, together.", "crm"), ("Reminders and waitlist", "Confirms visits and fills open slots.", "ai-assistant"), ("Intake and consents", "Forms signed before the visit.", "crm"), ("Eligibility checks", "Coverage verified before arrival.", "rcm")]),
    ("Clinical", [("Patient chart", "One coded record per patient.", "ehr"), ("Ambient AI scribe", "Talk to the patient, the note writes itself.", "ehr"), ("Specialty templates", "Your templates, filled from the visit.", "ehr"), ("Orders and labs", "Order, track and read results.", "ehr"), ("E-prescribing", "Prescriptions and refills from the chart.", "dispensing"), ("Telehealth", "Video visits inside the chart.", "ehr")]),
    ("Care and engagement", [("Patient portal", "Self-service for patients and families.", "ehr"), ("Recall campaigns", "Due and overdue patients, brought back.", "crm"), ("Reviews and reputation", "Happy patients, asked at the right time.", "crm"), ("Protocols", "Plans patients follow between visits.", "dispensing"), ("Supplement dispensary", "Products sent from the chart.", "dispensing"), ("Refills and auto-ship", "Reorders that run themselves.", "dispensing")]),
    ("Revenue", [("AI coding", "Codes suggested from the note.", "rcm"), ("Claims and clearinghouse", "Scrubbed claims, ERAs and status.", "rcm"), ("Denials and appeals", "Appeals drafted from the chart.", "rcm"), ("Patient payments", "Text-to-pay, cards on file, plans.", "rcm"), ("Memberships and packages", "Recurring plans and credits.", "rcm"), ("Practice storefront", "Retail and checkout in one cart.", "dispensing")]),
    ("Practice operations", [("Bills and AP", "Vendor bills approved and paid.", "ops-finance"), ("Cards and spend controls", "Limits per person and category.", "ops-finance"), ("Procurement and inventory", "Purchase orders and stock levels.", "ops-finance"), ("Reporting", "Live dashboards and accounting sync.", "ops-finance"), ("Ask ARIYA", "Answers across the chart and the money.", "ai-assistant"), ("Permissions and audit trail", "Roles, logs and two-step sign-in.", "ai-assistant")]),
]

def feature_index(cls="fx"):
    cols = "".join(f'<div><h5>{g}</h5><ul>' + "".join(f'<li><a href="/platform/{s}"><b>{n}</b><span>{d}</span></a></li>' for n, d, s in items) + "</ul></div>" for g, items in FEATURES)
    return f'<div class="{cls}">{cols}</div>'
