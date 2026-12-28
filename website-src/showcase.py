"""Homepage use-case carousel: pastel pill tabs that slide sideways, each showing a real Arrow
screen with one story card (the phone screen on phones). Fictional sample data only."""
from devices import screen, mscreen, land, focus as focus_panel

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
    dict(key="claims", tab="Claims and billing", t="#F5F4F2", a="#F5F4F2",
         lead="Codes flow from the note into a scrubbed claim, and denials come back with an appeal drafted.",
         left=_card("<b>Denial · Nora Lau</b><span class='pill r'>CO-4</span>",
                    '<p>Aetna denied the office visit billed with a knee injection (20610). The note documents a separate problem, so Arrow <mark>suggests modifier 25</mark> on 99213. Your biller approves before it resubmits.</p><div class="uc-btns"><span class="ghost">Review</span><span class="go">Approve and resubmit</span></div>')),
    dict(key="crm", tab="Patient campaigns", t="#FDE8DC", a="#F8C2A2",
         lead="Find patients who are due, overdue or drifting away, and reach them with a compliant message.",
         left=_card("<b>Text message</b><span class='muted'>Preview</span>",
                    '<p class="out">Hi <mark>Jenna</mark>, it\'s Dr. Lee\'s office. It\'s time to book your yearly checkup. Tap to pick a time that works: runonarrow.com/book</p><p class="muted small">Reply STOP to opt out</p>')),
    dict(key="inbox", tab="Unified inbox", t="#F5F4F2", a="#9AA3B5",
         lead="Texts, calls, voicemail, secure messages and email land on one timeline. Replies are drafted for staff to edit and send, and clinical questions go to a clinician.",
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
    dict(key="ask", tab="Ask Anna", t="#F5F4F2", a="#F5F4F2",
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
<div class="uc ux" data-uc><div class="ux-head"><h2 data-words>Eight jobs from a normal clinic day.</h2></div><div class="uc-tabs-wrap"><div class="uc-tabs" role="tablist" aria-label="Arrow workflows">{tabs}</div></div>{panels}</div>

</div></section>'''

# ---------------------------------------------------------------- platform layers + feature index
LAYERS = [
    ("ehr", "AI EHR", "Charting and the scribe", "The scribe listens to the visit and drafts the note in your template. Diagnoses, orders and codes it suggests wait for a clinician to confirm before anything is filed."),
    ("rcm", "Revenue cycle", "Claims and payments", "Coverage is checked when the visit is booked. The claim is built from the signed note, checked before it leaves, and a denial comes back with the fix drafted."),
    ("crm", "Patient CRM", "Leads and campaigns", "Every inquiry becomes a lead that Arrow answers in a minute. Campaigns work leads by text and email until they book, and show the revenue each one brought in."),
    ("dispensing", "E-prescribing and supplements", "eRx and supplements", "Prescriptions, supplement protocols and retail products go out from the chart. The pharmacy fills the prescription, and supplement reorders ship on a schedule."),
    ("finance", "Finance", "Payroll, cards and bills", "Payroll, card spend, vendor bills and purchase orders sit beside visits and payments, so the owner sees margins without a spreadsheet."),
    ("ai-assistant", "AI assistant", "Ask and act", "Ask a question across charts and money and get an answer with sources. Then let Anna book the visit, send the link or follow up on the balance."),
]
LAYER_TAB = {"ehr": "visit", "rcm": "rcm", "crm": "leads", "dispensing": "pharmacy", "finance": "finance", "ai-assistant": "ask"}
LAYER_SCREEN = {"rcm": "claims", "crm": "crm", "dispensing": "dispensing", "finance": "finance", "ai-assistant": "ask"}

FEATURES = [
    ("Before the visit", [("Leads", "Every inquiry answered in a minute and followed up until it books.", "crm"), ("Voice and chat agents", "Pick up calls and web chats, and book the visit.", "ai-assistant"), ("Online booking", "Patients pick a time from your live calendar.", "ai-assistant"), ("One inbox", "Texts, WhatsApp, email, calls and secure messages, per patient.", "crm"), ("Reminders and waitlist", "Visits confirmed by text, cancellations refilled.", "crm"), ("Intake and consent", "Forms and signatures done on the patient's phone.", "crm"), ("Coverage checks", "Eligibility verified before the patient arrives.", "rcm")]),
    ("In the room", [("Patient record", "History, meds, results and visits on one timeline.", "ehr"), ("Ambient scribe", "Record the visit, review the drafted note.", "ehr"), ("Confirm before filing", "Nothing the AI finds is charted until you accept it.", "ehr"), ("Orders and lab results", "Send orders, see results land in the chart.", "ehr"), ("E-prescribing", "Prescriptions and refill requests from the chart.", "dispensing"), ("Video visits", "Telehealth run from the same visit screen.", "ehr")]),
    ("Between visits", [("Patient links", "Booking, intake, notes and payments by text. Nothing to download.", "crm"), ("Recall campaigns", "Patients who are due, reached on their channel.", "crm"), ("Supplement protocols", "Plans sent from the chart, paid from a link.", "dispensing"), ("Refills on auto-ship", "Repeat orders that ship on a schedule.", "dispensing"), ("Drafted replies", "Arrow writes the answer, staff send it.", "crm")]),
    ("Getting paid", [("Coding from the note", "ICD-10 and CPT suggested from what was charted.", "rcm"), ("Claims and ERAs", "Scrubbed before sending, posted when paid.", "rcm"), ("Denials and appeals", "The fix and the appeal letter drafted for you.", "rcm"), ("Prior authorization", "Auths tracked and attached to the claim.", "rcm"), ("Patient payments", "Payment links, cards on file and superbills.", "rcm"), ("Memberships and packages", "Recurring plans billed every month.", "rcm")]),
    ("Running the practice", [("Vendor bills", "Approved and paid next to your revenue.", "finance"), ("Card spend", "Practice cards with spend tracked by category.", "finance"), ("Purchasing and stock", "Reorders suggested from stock levels.", "finance"), ("Owner view", "Revenue, A/R and margins on one screen.", "finance"), ("Ask Anna", "Questions about patients and money, answered.", "ai-assistant"), ("Surgery centers", "Case board, chart prep, preference cards and op notes.", "/specialties/asc")]),
]

def feature_index(cls="fx"):
    cols = "".join(f'<div><h3 class="fx-h">{g}</h3><ul>' + "".join(f'<li><a href="{s if s.startswith("/") else "/platform/" + s}"><b>{n}</b><span>{d}</span></a></li>' for n, d, s in items) + "</ul></div>" for g, items in FEATURES)
    return f'<div class="{cls}" id="features">{cols}</div>'


# Short name, full name and what the layer concretely does, for the stacked layers section.
LAYER_DESC = {
    "ehr": ("EHR", "Electronic health record", "The ambient scribe records the visit with consent, drafts the note in your template and suggests billing codes for the clinician to confirm. Nothing it adds is filed until a clinician signs, and signing sends the charges to billing."),
    "rcm": ("RCM", "Revenue cycle management", "Codes come from the signed note, claims are scrubbed and tracked in one queue, and each denial arrives with an appeal drafted. Eligibility checks, claim submission and ERA posting run through Stedi's clearinghouse."),
    "crm": ("CRM", "Patient relationship management", "Every call, form, chat and ad inquiry becomes a lead that Arrow answers in a minute. Campaigns work it by text and email until it books, one click makes it a patient, and you see the revenue each campaign brings in."),
    "dispensing": ("Rx", "E-prescribing and supplements", "Prescriptions, supplement protocols and retail products go out from the chart. The pharmacy fills the prescription. Patients pay for supplements from a link, and reorders ship on a schedule."),
    "finance": ("Finance", "Practice finance", "Payroll from your payroll provider, card spend, vendor bills and purchase orders sit beside visits and payments. Bills are approved and paid in the same place, so the owner sees margins without a spreadsheet."),
    "ai-assistant": ("AI", "Ask Anna", "Ask a question across charts, claims and money and get an answer with its sources. Then let Anna book the visit, send the payment link or follow up on the balance."),
}

def layers(h2, lead, keys=None, cls="", photos=False, focus=False):
    """Product layers stacked down the page: short name with full name, what it does, then the real screen on a landscape photo."""
    rows = [l for l in LAYERS if keys is None or l[0] in keys]
    out = ""
    for i, (slug, name, sub, para) in enumerate(rows):
        ab, full, desc = LAYER_DESC[slug]
        more = {"ehr": "See the EHR", "rcm": "See billing and RCM", "crm": "See the patient CRM", "dispensing": "See e-prescribing and supplements",
                "finance": "See finance", "ai-assistant": "See the AI assistant"}[slug]
        out += (f'<article class="lyr-i" id="layer-{slug}"><div class="lyr-t"><h3><b>{ab}</b><span>{full}</span></h3><p>{desc}</p>'
                f'<a href="/platform/{slug}">{more}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></a></div>'
                + (f'<div class="lyr-ph{" lyr-fx" if focus else ""}">{land(i)}' if i == 0 or photos else '<div class="lyr-ph plain">')
                + (focus_panel(slug, "(max-width: 600px) 84vw, 520px") if focus else screen(LAYER_TAB[slug], "(max-width: 900px) 92vw, 1200px", "win")) + '</div></article>')
    return (f'<section class="lyr {cls}"><div class="lyr-w"><div class="lyr-h"><h2>{h2}</h2><p>{lead}</p></div>{out}'
            f'</div></section>')

def stack(h2, lead, keys=None, cls="", focus=False, clean=False):
    """Product layers: a list on the left, the real screen for the chosen layer large on the right.
    clean (Dec 14, home page): the whole app window on a quiet panel, no landscape photo behind it."""
    rows = [l for l in LAYERS if keys is None or l[0] in keys]
    items, shots = "", ""
    for i, (slug, name, sub, para) in enumerate(rows):
        on = i == 0
        if slug in LAYER_DESC: sub, para = LAYER_DESC[slug][1], LAYER_DESC[slug][2]; label = LAYER_DESC[slug][0]
        else: label = name
        items += (f'<div class="stk-i{" on" if on else ""}" data-i="{i}"><button type="button" aria-expanded="{"true" if on else "false"}" aria-controls="stk-p{slug}">'
                  f'<b>{label}</b><span>{sub}</span></button><div class="stk-p" id="stk-p{slug}"{"" if on else " hidden"}><p>{para}</p>'
                  f'<a href="/platform/{slug}">See {name.split(" and ")[0] if slug != "ai-assistant" else "the AI assistant"}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></a></div></div>')
        shots += f'<div class="stk-s{" on" if on else ""}" data-i="{i}" aria-hidden="{"false" if on else "true"}">{focus_panel(slug, "(max-width: 900px) 84vw, 540px") if focus else screen(LAYER_TAB[slug], "(max-width: 900px) 92vw, 1100px", "win")}</div>'
    return (f'<section class="stk {cls}{" stk-focus" if focus else ""}{" stk-clean" if clean else ""}"><div class="stk-w" data-stack><div class="stk-l"><h2>{h2}</h2><p class="stk-lead">{lead}</p>'
            f'<div class="stk-list">{items}</div></div><div class="stk-r"><div class="stk-stage{" stk-fx" if focus else ""}">{"" if clean else land(0)}{shots}</div>'
            f'</div></div></section>')
