"""Homepage use-case carousel: pastel pill tabs that slide sideways, each showing a real Arrow
screen with one story card (the phone screen on phones). Fictional sample data only."""
from devices import screen, mscreen, land

def _card(head, body, cls=""):
    return f'<div class="uc-card {cls}"><div class="uc-ch">{head}</div><div class="uc-cb">{body}</div></div>'

CASES = [
    dict(key="scribe", tab="AI scribe", t="#FDE7F1", a="#F7B6D2",
         lead="The scribe drafts the note while you talk. Codes and orders wait for your signature.",
         left=_card("<b>Live transcript</b><span class='uc-live'>● Recording</span>",
                    '<p class="q">"Any dizziness, chest pain, or shortness of breath?"</p><p class="a">"No, nothing like that. I\'m sleeping okay, maybe six hours."</p><p class="q">"For the fatigue, let\'s check a CBC, TSH and B12."</p>')),
    dict(key="booking", tab="Booking agent", t="#FDF5D2", a="#F3DE74",
         lead="A patient texts at midnight to move a visit, and gets an answer before they put the phone down.",
         left=_card("<b>Text · Dan Whitaker</b><span class='muted'>11:48 pm</span>",
                    '<p class="in">Can I move Thursday to earlier in the week?</p><p class="out">Tuesday at 9:30 am with Dr. Lee is open. Want it?</p><p class="in">Yes please</p><p class="out">Done. See you Tuesday at 9:30.</p>')),
    dict(key="claims", tab="Claims and billing", t="#ECE6FB", a="#CDBDF6",
         lead="Codes flow from the note into a scrubbed claim, and denials come back with an appeal drafted.",
         left=_card("<b>Denial · Nora Lau</b><span class='pill r'>CO-4</span>",
                    '<p>Aetna denied the office visit billed with a knee injection (20610). The note documents a separate problem, so Arrow <mark>suggests modifier 25</mark> on 99213. Your biller approves before it resubmits.</p><div class="uc-btns"><span class="ghost">Review</span><span class="go">Approve and resubmit</span></div>')),
    dict(key="crm", tab="Patient campaigns", t="#FDE8DC", a="#F8C2A2",
         lead="Find patients who are due, overdue or drifting away, and reach them with a compliant message.",
         left=_card("<b>Text message</b><span class='muted'>Preview</span>",
                    '<p class="out">Hi <mark>Jenna</mark>, it\'s Dr. Lee\'s office. It\'s time to book your yearly checkup. Tap to pick a time that works: runonarrow.com/book</p><p class="muted small">Reply STOP to opt out</p>')),
    dict(key="inbox", tab="Unified inbox", t="#E3EBFD", a="#AFC6FB",
         lead="Texts, calls, voicemail, portal and email land on one timeline. Replies are drafted for staff to edit and send, and clinical questions go to a clinician.",
         left=_card("<b>Maya Patel</b><span class='muted'>SMS</span>",
                    '<p class="in">Running about 15 minutes late, sorry!</p><p class="out draft">No problem, Maya. We have moved you to 2:45 with Dr. Lee. See you soon.</p><div class="uc-btns"><span class="ghost">Edit</span><span class="go">Send</span></div>')),
    dict(key="dispensing", tab="Dispensing", t="#DCEFD3", a="#A9D69B",
         lead="Send prescriptions, supplement protocols and products from the chart, and track what was dispensed.",
         left=_card("<b>Protocol · Energy reset</b><span class='pill g'>Ordered</span>",
                    '<ul class="uc-list"><li>Vitamin D3 5,000 IU<span>$23.40</span></li><li>Magnesium glycinate<span>$31.95</span></li><li>Omega-3 1,000 mg<span>$37.50</span></li></ul>')),
    dict(key="finance", tab="Bills and spend", t="#FDE7F1", a="#F7B6D2",
         lead="Vendor bills, cards and budgets live next to every visit and payment.",
         left=_card("<b>Approve bill</b><span class='muted'>Tri-County Medical Supply</span>",
                    '<p>Matches PO #1042 and the packing slip. <mark>2 items</mark> back-ordered and left off the bill.</p><div class="uc-btns"><span class="ghost">Hold</span><span class="go">Approve $1,284.10</span></div>')),
    dict(key="ask", tab="Ask Arrow", t="#ECE6FB", a="#CDBDF6",
         lead="Ask anything across the chart and the money, and let Arrow take the next step.",
         left=_card("<b>You asked</b>",
                    '<p class="out">Who is booked next week and has not confirmed?</p><p class="in"><b>11 patients, 4 of them new.</b> Want me to text each one a reminder to confirm their visit?</p><div class="uc-btns"><span class="go">Yes, send reminders</span></div>')),
]

# app screens per workflow: (laptop, phone)
UC_SHOT = {"scribe": ("visit", "visit"), "booking": ("schedule", "book"), "claims": ("rcm", "rcm"), "crm": ("crm", "crm"),
           "inbox": ("inbox", "inbox"), "dispensing": ("pharmacy", "pharmacy"), "finance": ("finance", "finance"), "ask": ("ask", "ask")}

# tab order follows the patient: recalled, booked, seen, prescribed, messaged after the visit, billed;
# then the back office. Unified inbox, the default, stays in the middle of the row
ORDER = ["crm", "booking", "scribe", "dispensing", "inbox", "claims", "finance", "ask"]
DEFAULT = "inbox"

def showcase():
    cases = sorted(CASES, key=lambda c: ORDER.index(c["key"]))
    tabs = "".join(f'<button class="uc-tab" role="tab" id="uct-{c["key"]}" aria-controls="ucp-{c["key"]}" aria-selected="{"true" if c["key"] == DEFAULT else "false"}" tabindex="{0 if c["key"] == DEFAULT else -1}" style="--a:{c["a"]}"><i class="uc-dot" aria-hidden="true"></i>{c["tab"]}</button>' for c in cases)
    panels = "".join(f'''<div class="uc-panel" role="tabpanel" id="ucp-{c["key"]}" aria-labelledby="uct-{c["key"]}" style="--t:{c["t"]};--a:{c["a"]}"{"" if c["key"] == DEFAULT else " hidden"}>
<div class="uc-copy"><h3 class="uc-name">{c["tab"]}</h3><p class="uc-lead">{c["lead"]}</p></div><div class="uc-stage"><div class="uc-dev">{screen(UC_SHOT[c["key"]][0], "(max-width: 600px) 1px, (max-width: 900px) 92vw, 1000px")}</div><div class="uc-ph">{mscreen(UC_SHOT[c["key"]][1], "(max-width: 600px) 72vw, 1px")}</div><div class="uc-fl l">{c["left"]}</div></div></div>''' for c in cases)
    return f'''<section class="fsec usecases fuc ux-sec"><div class="wrap">
<div class="uc ux" data-uc><div class="ux-head"><p class="tagpill"><span>See it work</span></p><h2 data-words>Eight jobs from a normal clinic day.</h2></div><div class="uc-tabs-wrap"><div class="uc-tabs" role="tablist" aria-label="Arrow workflows">{tabs}</div></div>{panels}</div>
<p class="ux-note">Real Arrow screens with fictional sample data.</p>
</div></section>'''

# ---------------------------------------------------------------- platform layers + feature index
LAYERS = [
    ("ehr", "AI EHR", "Charting and the scribe", "The scribe listens to the visit and drafts the note in your template. Diagnoses, orders and codes it suggests wait for a clinician to confirm before anything is filed."),
    ("rcm", "Revenue cycle", "Claims and payments", "Coverage is checked when the visit is booked. The claim is built from the signed note, checked before it leaves, and a denial comes back with the fix drafted."),
    ("crm", "Patient CRM", "Inbox and outreach", "Texts, calls, voicemail and portal messages share one inbox, threaded by patient. Recall lists show who is due, and replies are drafted for staff to send."),
    ("dispensing", "Prescribing and dispensing", "eRx and dispensary", "Prescriptions, supplement protocols and retail products go out from the chart. Patients pay in the app, and refills ship on a schedule."),
    ("ops-finance", "Ops and finance", "Bills, cards and budgets", "Vendor bills, purchase orders and card spend sit beside visits and payments, so the owner sees margins without a spreadsheet."),
    ("ai-assistant", "AI assistant", "Ask and act", "Ask a question across charts and money and get an answer with sources. Then let Arrow book the visit, send the link or follow up on the balance."),
]
LAYER_TAB = {"ehr": "chart", "rcm": "rcm", "crm": "inbox", "dispensing": "pharmacy", "ops-finance": "finance", "ai-assistant": "ask"}
LAYER_SCREEN = {"rcm": "claims", "crm": "crm", "dispensing": "dispensing", "ops-finance": "finance", "ai-assistant": "ask"}

FEATURES = [
    ("Front desk", [("AI receptionist", "Answers calls and texts, books visits.", "crm"), ("Scheduling and booking", "Team calendars, online and AI-agent booking.", "ai-assistant"), ("Unified inbox", "Texts, calls, email and portal, together.", "crm"), ("Reminders and waitlist", "Confirms visits and fills open slots.", "ai-assistant"), ("Intake and consents", "Forms signed before the visit.", "crm"), ("Eligibility checks", "Coverage verified before arrival.", "rcm")]),
    ("Clinical", [("Patient chart", "One coded record per patient.", "ehr"), ("Ambient AI scribe", "The note is drafted while you talk.", "ehr"), ("Specialty templates", "Your templates, filled from the visit.", "ehr"), ("Orders and labs", "Order, track and read results.", "ehr"), ("E-prescribing", "Prescriptions and refills from the chart.", "dispensing"), ("Telehealth", "Video visits inside the chart.", "ehr")]),
    ("Care and engagement", [("Patient portal", "Self-service for patients and families.", "ehr"), ("Recall campaigns", "Due and overdue patients, brought back.", "crm"), ("Reviews and reputation", "Happy patients, asked at the right time.", "crm"), ("Protocols", "Plans patients follow between visits.", "dispensing"), ("Supplement dispensary", "Products sent from the chart.", "dispensing"), ("Refills and auto-ship", "Reorders that run themselves.", "dispensing")]),
    ("Revenue", [("AI coding", "Codes suggested from the note.", "rcm"), ("Claims and clearinghouse", "Scrubbed claims, ERAs and status.", "rcm"), ("Denials and appeals", "Appeals drafted from the chart.", "rcm"), ("Patient payments", "Online payment links, cards on file, plans.", "rcm"), ("Memberships and packages", "Recurring plans and credits.", "rcm"), ("Practice storefront", "Retail and checkout in one cart.", "dispensing")]),
    ("Practice operations", [("Bills and AP", "Vendor bills approved and paid.", "ops-finance"), ("Cards and spend controls", "Limits per person and category.", "ops-finance"), ("Procurement and inventory", "Purchase orders and stock levels.", "ops-finance"), ("Reporting", "Live dashboards and accounting sync.", "ops-finance"), ("Ask Arrow", "Answers across the chart and the money.", "ai-assistant"), ("Permissions and audit trail", "Roles, logs and two-step sign-in, planned for launch.", "ai-assistant")]),
]

def feature_index(cls="fx"):
    cols = "".join(f'<div><h3 class="fx-h">{g}</h3><ul>' + "".join(f'<li><a href="/platform/{s}"><b>{n}</b><span>{d}</span></a></li>' for n, d, s in items) + "</ul></div>" for g, items in FEATURES)
    return f'<div class="{cls}">{cols}</div>'


def stack(h2, lead, keys=None, cls=""):
    """Product layers: a list on the left, the real screen for the chosen layer large on the right."""
    rows = [l for l in LAYERS if keys is None or l[0] in keys]
    items, shots = "", ""
    for i, (slug, name, sub, para) in enumerate(rows):
        on = i == 0
        items += (f'<div class="stk-i{" on" if on else ""}" data-i="{i}"><button type="button" aria-expanded="{"true" if on else "false"}" aria-controls="stk-p{slug}">'
                  f'<b>{name}</b><span>{sub}</span></button><div class="stk-p" id="stk-p{slug}"{"" if on else " hidden"}><p>{para}</p>'
                  f'<a href="/platform/{slug}">See {name.split(" and ")[0] if slug != "ai-assistant" else "the AI assistant"}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></a></div></div>')
        shots += f'<div class="stk-s{" on" if on else ""}" data-i="{i}" aria-hidden="{"false" if on else "true"}">{land(i)}{screen(LAYER_TAB[slug], "(max-width: 900px) 92vw, 1100px", "win")}</div>'
    return (f'<section class="stk {cls}"><div class="stk-w" data-stack><div class="stk-l"><h2>{h2}</h2><p class="stk-lead">{lead}</p>'
            f'<div class="stk-list">{items}</div></div><div class="stk-r"><div class="stk-stage">{shots}</div>'
            f'<p class="stk-note">Real Arrow screens with sample data.</p></div></div></section>')
