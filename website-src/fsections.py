"""Home page sections in the calm (Fernand-style) system: small UI drawings for cards,
channel-style product cards, and the icon set. All copy is ARIYA's own."""
from calm import valley

ICON = {
    "ehr": '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
    "rcm": '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>',
    "crm": '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    "dispensing": '<rect x="7" y="3" width="10" height="4" rx="1"/><path d="M8 7h8v13a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"/><path d="M10 13h4M12 11v4"/>',
    "ops-finance": '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    "ai-assistant": '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',
}

def icon(k):
    return f'<svg class="fi" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[k]}</svg>'

def channels(cats, E):
    cards = "".join(
        f'<a class="ch-card" href="/platform/{c["slug"]}"><span class="ch-ico">{icon(c["slug"])}</span><h3>{E(c["name"])}</h3>'
        f'<p>{E(c["lead"].split(". ")[0])}.</p><span class="ch-more">See features</span></a>' for c in cats)
    return f'''<section class="fsec"><div class="wrap">
<h2>Everything the practice runs on,<br class="m-hide"> on one patient record</h2>
<p class="subtext">Chart, bill, message, prescribe, dispense and pay vendors from the same place. Six products that would each be a company on their own, sharing one patient, one record and one AI.</p>
<div class="ch-wrap" data-rail><button class="ch-arrow l" type="button" aria-label="Scroll left">‹</button><div class="ch-rail">{cards}</div><button class="ch-arrow r" type="button" aria-label="Scroll right">›</button></div>
</div></section>'''

TOOLS15 = [("EHR", "#5B7BF0"), ("AI scribe", "#F7B6D2"), ("Billing system", "#CDBDF6"), ("Clearinghouse", "#AFC6FB"), ("Texting app", "#F8C2A2"),
           ("Phone lines", "#F3DE74"), ("Fax", "#DDE5FD"), ("Patient portal", "#A9D69B"), ("Online booking", "#F7B6D2"), ("Intake forms", "#CAF1FE"),
           ("E‑prescribing", "#CDBDF6"), ("Supplement store", "#A9D69B"), ("Bill pay", "#F8C2A2"), ("Business bank", "#AFC6FB"), ("Spreadsheets", "#A9D69B")]

def letter(screen, h2='<span class="u-block">Run your practice.</span> <span class="u-subtle">Not fifteen tools.</span>', sub="Every tool below is another login, another copy of the patient and another bill.", labels=("Today: 15 tools", "With ARIYA: one"), shot="today"):
    import math
    tiles = ""
    n = len(TOOLS15)
    for i, (t, c) in enumerate(TOOLS15):
        ang = -math.pi / 2 + 2 * math.pi * i / n
        x = 50 + 44 * math.cos(ang); y = 50 + 41 * math.sin(ang)
        r = ((i * 37) % 13) - 6
        mx = (18, 50, 82)[i % 3]; my = 8 + 21 * (i // 3)
        tiles += f'<li class="cl-t" style="--x:{x:.1f}%;--y:{y:.1f}%;--mx:{mx}%;--my:{my}%;--r:{r}deg;--i:{i};--c:{c}"><i aria-hidden="true"></i>{t}</li>'
    return f'''<section class="fsec collapse-sec center"><div class="wrap">
<h2>{h2}</h2>
<p class="subtext">{sub}</p>
<div class="cl" data-collapse>
<div class="cl-seg" role="group" aria-label="Compare"><button type="button" class="cl-b" data-s="0" aria-pressed="true">{labels[0]}</button><button type="button" class="cl-b" data-s="1" aria-pressed="false">{labels[1]}</button></div>
<div class="cl-stage"><ul class="cl-tiles" aria-label="Tools a typical practice runs today">{tiles}</ul><div class="cl-win">{screen(shot, "(max-width: 900px) 80vw, 680px")}</div></div>
<ul class="cl-out" aria-label="With ARIYA"><li>One login</li><li>One patient record</li><li>One bill</li></ul>
</div></div></section>'''

def _mini_note():
    return '''<div class="mui"><div class="mui-h"><span class="mav">EG</span><b>Eli Gomez</b><span class="mt">Sick visit · Room 3</span></div>
<p class="mq">“No chest pain. Just tired in the afternoons.”</p>
<div class="mrow"><span class="mk">Assessment</span>Other fatigue (R53.83)</div>
<div class="mtag">Drafted by the scribe · ready to sign</div></div>'''

def _mini_claim():
    return '''<div class="mui"><div class="mui-h"><b>Claim CLM-2404</b><span class="mpill good">Scrubbed</span></div>
<div class="mrow"><span class="mk">99213</span>Office visit, est. patient<span class="mamt">$132</span></div>
<div class="mrow"><span class="mk">R53.83</span>From the signed note</div>
<div class="mtag">Sent to UnitedHealthcare · no errors</div></div>'''

def _mini_pay():
    return '''<div class="mui"><div class="mui-h"><span class="mav b">MP</span><b>Maya Patel</b><span class="mt">Text</span></div>
<div class="mbub">Your balance of $40.00 is ready. Pay securely here.</div>
<div class="mbub me">Paid, thank you!</div>
<div class="mtag">Copay paid by text · $40.00</div></div>'''

def _chip_emr():
    return '''<div class="f3-ui"><div class="fchip"><span class="av b">AO</span><div><b>Andre Okafor</b><small>Annual wellness · Room 1</small></div></div>
<div class="frow"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#E5F4EC"/><path d="M5 8.2l2 2 4-4.4" fill="none" stroke="#1F7A4D" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Scribe note signed by Dr. Lee</span><i aria-hidden="true">›</i></div></div>'''

def _chip_crm():
    rows = [("JR", "p", "Jenna Ruiz", "Due Dec 9"), ("MP", "y", "Maya Patel", "3 months overdue"), ("DR", "g", "Dan Ruiz", "Booked Tue 9:30")]
    li = "".join(f'<li><span class="av {c}">{a}</span><b>{n}</b><small>{d}</small></li>' for a, c, n, d in rows)
    return f'''<div class="f3-ui"><div class="fpick-h">Annual physical recall…</div><ul class="fpick">{li}</ul></div>'''

def _chip_rcm():
    return '''<div class="f3-ui"><div class="fchip"><span class="av p">NL</span><div><b>Claim CLM-2460 · $110</b><small>Nora Lau · 99213-25</small></div></div>
<div class="frow"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="#666B7E" stroke-width="1.5" stroke-dasharray="2.4 1.6"/></svg><span>Tracked under Aetna payer ID 60054</span><i aria-hidden="true">›</i></div></div>'''

def feat3():
    from paint import paint
    cards = [
        ("feat-sky", "dawn", _chip_emr(), "/platform/ehr", "EHR", "An EHR that writes the note", "The ambient scribe drafts the visit note, codes and orders while you talk. You review and sign."),
        ("feat-valley", "day", _chip_crm(), "/platform/crm", "patient CRM", "A CRM that brings patients back", "Find patients who are due or drifting away and reach them by text, with replies on one timeline."),
        ("feat-sunset", "dusk", _chip_rcm(), "/platform/rcm", "revenue cycle", "Billing that follows the visit", "Codes flow from the signed note into a scrubbed claim, tracked with the payer until it's paid."),
    ]
    html = "".join(f'''<div class="f3-card"><div class="f3-art">{paint(img, valley("f3" + m, house=False, h=700, mood=m), "f3-bg", sizes="(max-width: 900px) 92vw, 400px")}{ui}</div><div class="f3-body"><h3>{t}</h3><p>{d}</p><a class="f3-more" href="{href}">Learn more<span class="sr"> about the {sr}</span> <span aria-hidden="true">→</span></a></div></div>''' for img, m, ui, href, sr, t, d in cards)
    return f'''<section class="fsec"><div class="wrap">
<span class="stag"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M2 6.5h12M6 6.5v7"/></svg>One record</span>
<h2>Your EHR, CRM and RCM finally<br class="m-hide"> work from the same record</h2>
<div class="f3-grid">{html}</div>
</div></section>'''

def statement():
    return '''<section class="fsec statement"><div class="wrap"><p>“Why run your practice on 15 platforms when you can run it on one?”</p><span>The question ARIYA was built to answer</span></div></section>'''

def ai_cards():
    items = [("Ambient scribe", "Records the visit with consent and drafts a structured note in your template, in seconds."),
             ("AI coding", "Suggests codes from the note and flags what a payer will reject before the claim goes out."),
             ("Booking agents", "Voice and chat agents answer every call and text and fill the schedule around the clock."),
             ("Ask ARIYA", "Answers questions across the chart and the money, then offers to act on them.")]
    return '<div class="crow">' + "".join(f'<div class="fcard"><h3>{t}</h3><p>{d}</p></div>' for t, d in items) + "</div>"

def calm_cards():
    one = '<div class="ci ci-one"><i></i><i class="on"></i><i></i></div>'
    needs = '<div class="ci ci-needs"><div><small>NEEDS YOU</small><b>7</b></div><div><small>VISITS LEFT</small><b>19</b></div><div><small>DENIALS</small><b class="good">0</b></div></div>'
    prog = '<div class="ci ci-prog"><small>18 OF 37 VISITS SIGNED</small><span><i style="width:49%"></i></span></div>'
    cards = [(one, "One patient at a time", "Each visit opens on one patient timeline, so nobody hunts across tabs for what happened last."),
             (needs, "A Needs-you list", "Every morning ARIYA lists what actually needs a person today, and drafts the rest."),
             (prog, "Progress you can see", "Signed notes, sent claims and paid balances add up through the day, so the team knows where it stands.")]
    row = "".join(f'<div class="fcard c">{i}<h3>{t}</h3><p>{d}</p></div>' for i, t, d in cards)
    keys = f'''<div class="krow"><div class="fcard kbig"><div class="keys"><span class="key">⌘</span><span class="key">K</span></div><h3>Find any patient in a keystroke</h3><p>Search every chart, claim and conversation from anywhere in ARIYA.</p></div>
<div class="fcard ksmall"><div class="keys sm"><span class="kl">Press</span><span class="key">⌘</span><span class="key">J</span><span class="kl">to ask</span></div><h3>Ask ARIYA from any screen</h3><p>Open the assistant over whatever you're working on, and keep your place.</p></div></div>'''
    return f'''<section class="fsec center"><div class="wrap">
<h2><span class="u-block">ARIYA is built to be calm.</span><span class="u-subtle">Fewer tabs, fewer clicks, nothing typed twice.</span></h2>
<p class="subtext">The front desk, the exam room and the back office see the same record, so the day has fewer handoffs and fewer surprises.</p>
<div class="crow three">{row}</div>{keys}
</div></section>'''

ROLES = [
    ("owner", "Owners and managers", "owner", "Know where the practice stands without asking anyone.",
     "Revenue lives in the billing system, costs in three bank portals, the schedule in the EHR, and the bookkeeper sees it all a month late.",
     ["A morning briefing: today's open slots, balances to collect and claims at risk",
      "One subscription in place of a dozen, with one login to manage",
      "A live P&L by provider and location, next to vendor bills and card spend",
      "Ask \u201cwho owes over $200 and is booked next week?\u201d and get the list"]),
    ("providers", "Providers", "visit", "Leave when the last patient leaves.",
     "Notes typed after dinner, orders entered twice, and results scattered across tabs and faxes.",
     ["The ambient scribe drafts the note in your template while you talk",
      "Codes and orders are suggested from the conversation. Nothing is filed until you sign",
      "Out-of-range results are flagged on the chart, not buried in a fax queue",
      "Only messages that need a clinician reach you. The rest are handled or drafted"]),
    ("front", "Front desk", "inbox", "Answer every patient without juggling five inboxes.",
     "The phone rings over the patient at the counter, texts are in one app, voicemail in another, and portal messages wait for whoever remembers to check.",
     ["Calls, texts, voicemail, email and portal messages on one timeline per patient",
      "AI agents answer calls and texts after hours, and book or move visits",
      "Reminders, intake forms and consents go out on their own",
      "Balances are collected by text before the visit, not chased after it"]),
    ("billing", "Billing", "rcm", "Claims that come from the note, not from retyping it.",
     "Codes are re-keyed from the chart, denials surface weeks later, and patient balances are chased by phone.",
     ["Eligibility is checked at booking and again the day before the visit",
      "Claims are built from the signed note and scrubbed before they go",
      "Denials are sorted by reason, with an appeal drafted and ready to send",
      "Text-to-pay, cards on file and payment plans for patient balances"]),
]

ROLES = [ROLES[1], ROLES[2], ROLES[3], ROLES[0]]  # clinician first, then the day: front desk, billing, owner

def control():
    """Clinician-in-control section: what the scribe drafts, what the doctor changes, what gets signed."""
    note = '''<div class="ctl-note"><div class="ctl-h"><span class="mav">OK</span><div><b>Omar Kim</b><small>Follow-up · type 2 diabetes</small></div><span class="ctl-ai">Drafted by ARIYA</span></div>
<div class="ctl-sec"><span class="mk">Assessment</span><p>1. Type 2 diabetes without complications (E11.9), improving. A1c 7.1%, down from 7.8%.</p><p>2. Fatigue (R53.83). <del>Start vitamin B12 1,000 mcg daily.</del> <ins>Check B12 first, on metformin.</ins></p></div>
<div class="ctl-sec"><span class="mk">Orders</span><p class="ctl-chips"><span>CBC</span><span>TSH</span><span>Vitamin B12</span></p></div>
<div class="ctl-sec"><span class="mk">Rx</span><p>Metformin ER 500 mg, 2 tablets with dinner <small>· you pick the dose</small></p></div>
<div class="ctl-sign"><span class="ctl-edit">Edited by Dr. Haddad</span><span class="go">Sign note</span></div></div>'''
    steps = [("Drafted", "The scribe drafts the note in your template from what was said in the room, with the patient's consent to record."),
             ("Yours to change", "Every section, code, order and prescription is editable. Delete what's wrong, add what it missed."),
             ("Nothing filed until you sign", "Orders, prescriptions and the claim wait for your signature. AI drafts are never sent on their own."),
             ("On the record", "The signed note shows it was AI-drafted, and every view and change is logged.")]
    li = "".join(f'<li><span class="ctl-n">{i+1}</span><div><b>{t}</b><p>{d}</p></div></li>' for i, (t, d) in enumerate(steps))
    return f'''<section class="fsec ctl"><div class="wrap fsplit">
<div><span class="stag">You stay the doctor</span><h2>ARIYA drafts.<br class="m-hide"> You decide and sign.</h2>
<ol class="ctl-steps">{li}</ol></div>
<div class="ctl-art">{note}</div>
</div></section>'''

def roles(screen):
    tabs = "".join(f'<button class="rl-tab" role="tab" id="rlt-{k}" aria-controls="rlp-{k}" aria-selected="{"true" if i == 0 else "false"}" tabindex="{0 if i == 0 else -1}">{n}</button>' for i, (k, n, *_ ) in enumerate(ROLES))
    panels = ""
    for i, (k, n, shot, h, now, items) in enumerate(ROLES):
        li = "".join(f"<li><span class=\"check\"></span>{x}</li>" for x in items)
        panels += f'''<div class="rl-panel" role="tabpanel" id="rlp-{k}" aria-labelledby="rlt-{k}"{"" if i == 0 else " hidden"}><div class="rl-copy"><h3>{h}</h3><ul>{li}</ul></div><div class="rl-shot">{screen(shot, "(max-width: 900px) 92vw, 620px")}</div></div>'''
    return f'''<section class="fsec roles"><div class="wrap">
<div class="center-head"><span class="stag">Built for your whole team</span><h2>Everyone in the practice gets their day back</h2><p class="subtext">Pick a role and see their screen.</p></div>
<div class="rl" data-roles><div class="rl-tabs" role="tablist" aria-label="Roles in the practice">{tabs}</div>{panels}</div>
</div></section>'''

def explorer(items, screen, label="Features"):
    """Feature list that drives a product screen: click (or let it auto-advance) to swap the screen."""
    shots = []
    for _, _, sh in items:
        if sh not in shots: shots.append(sh)
    btns = "".join(f'<li><button type="button" class="ex-i" aria-pressed="{"true" if i == 0 else "false"}" data-shot="{sh}"><b>{n}</b><span>{d}</span><i class="ex-prog" aria-hidden="true"></i></button></li>' for i, (n, d, sh) in enumerate(items))
    scr = "".join(f'<div class="ex-s{" on" if sh == items[0][2] else ""}" data-shot="{sh}">{screen(sh, "(max-width: 900px) 92vw, 680px")}</div>' for sh in shots)
    return f'<div class="ex" data-explore><ul class="ex-list" aria-label="{label}">{btns}</ul><div class="ex-stage">{scr}</div></div>'
