"""Home page sections in the calm, editorial layout Yaniv picked on Dec 8 (cortea.ai as the reference):
a left-aligned hero over a wide panel (a real Arrow screen with one admin AI card) beside a clinician portrait,
a "Built for" photo row, and soft tinted feature tiles that each play one small UI moment.
Messaging rule: clinicians do the clinical work; Arrow's AI takes the admin around it. Never "AI does the work"."""
import html
from devices import screen_img, land
from content import HEADLINE_LINES, HERO_SUB, TAGLINE

E = html.escape
ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
SPARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5l1.5 4.6 4.9 1.9-4.9 1.9L8 14.5l-1.5-4.6L1.6 8l4.9-1.9z"/></svg>'
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'


def hero():
    """Home hero (Dec 8, Yaniv): say what Arrow is, then open straight into the platform. The Today dashboard
    rises in big and clear, with the iPhone beside it. No floating cards or lines."""
    chk = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
    badges = "".join(f'<li>{chk}{E(b)}</li>' for b in ["One login, one patient record", "Free data migration", "Built with clinicians"])
    return f'''<section class="hz"><div class="hz-c">
<h1 class="hz-h1">The AI-powered operating system for medical clinics</h1>
<p class="hz-sub">{E(HX_SUB)}</p>
<p class="hz-btn"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="fb fb-white" href="/trial">Start 14-day free trial</a></p>
<ul class="hz-badges">{badges}</ul></div>
<div class="hz-stage">{land("clouds", "100vw", eager=True)}
<div class="hz-win"><div class="hz-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>{screen_img("today", "web", "(max-width: 900px) 94vw, 1120px", eager=True)}</div>
<div class="hz-ph">{screen_img("today", "m", "(max-width: 900px) 30vw, 230px")}</div></div>
<p class="hz-note">Real Arrow screens with sample data. Patients shown are fictional.</p></section>'''


HX_SUB = ("Arrow answers the phones, drafts your notes and files the claims, so the admin is done before you leave the clinic. "
          "Every clinical decision stays yours.")


BUILT_FOR = [
    ("primary-care", "Primary care", "Notes drafted for review, recalls that book themselves, and claims built from the signed visit.", "/specialties/primary-care"),
    ("orthopedics", "Specialty clinics", "Referrals, prior auth and imaging orders in one place, with templates for over 40 specialties.", "/specialties"),
    ("dental", "Dental", "Recalls, treatment plans and patient balances on the same record as the schedule and the phones.", "/specialties/dental"),
    ("internal-medicine", "Multi-location groups", "One system across sites, with schedules, permissions and reporting per location, rolled up.", "/pricing"),
]


def built_for():
    cards = "".join(
        f'<a class="bf-c" href="{u}"><span class="bf-ph"><img src="/img/spec/{s}-640.webp" srcset="/img/spec/{s}-640.webp 640w, /img/spec/{s}-960.webp 960w" '
        f'sizes="(max-width: 700px) 80vw, (max-width: 1100px) 45vw, 300px" width="640" height="426" alt="" loading="lazy" decoding="async"></span>'
        f'<h3>{E(t)}</h3><p>{E(d)}</p><span class="bf-more">Learn more{ARROW}</span></a>'
        for s, t, d, u in BUILT_FOR)
    return f'<section class="bf"><div class="bf-w"><h2 class="bf-h">Built for every kind of practice</h2><div class="bf-g">{cards}</div></div></section>'


def _bars(vals):
    return "".join(f'<i style="--h:{v}%;--i:{i}"></i>' for i, v in enumerate(vals))


TILES = [
    ("t-sky", "Ambient AI scribe", "Listens with consent and drafts the note in your template. You review, edit and sign.", "/platform/ehr",
     '<div class="tm tm-scribe"><p class="tm-rec"><span class="dot"></span>Recording · 12:04<span class="wv">' + _bars([30, 70, 45, 90, 55, 80, 35, 60, 40, 75]) + '</span></p>'
     '<div class="tm-note"><p class="l1"><b>Subjective</b> Low back pain, two weeks, worse after lifting.</p><p class="l2"><b>Plan</b> PT referral, follow up in 4 weeks.</p>'
     '<p class="tm-pill">Draft ready for your review</p></div></div>'),
    ("t-stone", "Anna, the AI receptionist", "Answers every call in a natural voice, books and reschedules, and hands anything clinical to your team.", "/platform/ai-receptionist",
     '<div class="tm tm-call"><p class="b in">Hi, I need to move my Thursday visit.</p><p class="b out">Sure. Dr. Moreno has Friday at 9:20 or 2:40.</p>'
     '<p class="b in">9:20 works.</p><p class="tm-pill pos">' + CHK + 'Moved to Fri 9:20 AM · Reminder sent</p></div>'),
    ("t-sand", "Claims and billing", "Codes come from the signed note. Arrow checks eligibility, scrubs the claim and chases denials.", "/platform/rcm",
     '<div class="tm tm-claims"><p class="hd">Claims ready to send</p>'
     + "".join(f'<p class="r" style="--i:{i}"><span>{n}</span><code>{c}</code><i>{CHK}</i></p>' for i, (n, c) in enumerate([("Mateo Reyes", "99204"), ("Yolanda Okafor", "99214"), ("Omar Murphy", "99213"), ("Rajesh Jablonski", "99395")]))
     + '<p class="tm-pill pos">4 clean · Sent</p></div>'),
    ("t-stone", "Patient inbox", "Texts, calls, voicemail and portal messages on one timeline, with replies drafted for you to send.", "/platform/crm",
     '<div class="tm tm-inbox"><p class="b in">Can I get a copy of my lab results?</p><div class="tm-draft"><p class="k">' + SPARK + 'Draft reply</p>'
     '<p>Hi Rafael, your results are in the portal now. Dr. Lee added a note for you.</p><p class="tm-send">Send</p></div></div>'),
    ("t-sage", "Payments", "Tap to Pay at the front desk, card on file and text-to-pay links, posted to the right balance.", "/platform/payments",
     '<div class="tm tm-pay"><p class="amt">$40.00</p><p class="lbl">Copay · Mateo Reyes</p><p class="tap"><span></span>Hold near reader</p>'
     '<p class="tm-pill pos">' + CHK + 'Paid · Posted to his balance</p></div>'),
    ("t-stone", "Owner view", "Collections, cash flow and payer mix next to every visit, with your bank feed reconciled.", "/platform/ops-finance",
     '<div class="tm tm-own"><p class="hd">Collected this week</p><p class="n">$48,210</p><div class="ch-bars">' + _bars([42, 55, 48, 66, 72, 61, 84]) + '</div>'
     '<p class="ft"><span>Mon</span><span>Sun</span></p></div>'),
]


def tiles():
    t = "".join(f'<article class="ft-c {k}"><div class="ft-v" aria-hidden="true">{m}</div><div class="ft-t"><h3>{E(h)}</h3><p>{E(d)}</p>'
                f'<a href="{u}">Learn more{ARROW}</a></div></article>' for k, h, d, u, m in TILES)
    return (f'<section class="ft" id="features" data-ft><div class="ft-w"><div class="ft-hd"><div><p class="ft-eye">The admin, handled</p>'
            f'<h2>Everything your front desk and billing office need, on one record</h2></div>'
            f'<a class="fb fb-white" href="/platform">Explore the platform{ARROW}</a></div><div class="ft-g">{t}</div></div></section>')


# "One patient, one day" as a calm list instead of cards and connector lines over the app (Yaniv, Dec 8).
# The visit itself is the clinician's row; every other row is admin that Arrow handled around it.
DAY = [
    ("7:52 AM", "Anna, AI receptionist", "Call answered, visit booked", "Mateo called about back pain. Anna checked his Cigna plan and booked a new patient visit for 1:40 PM.", False),
    ("1:40 PM", "Dr. Jess Moreno", "The visit", "Dr. Moreno examines Mateo, makes the diagnosis and decides the plan.", True),
    ("1:52 PM", "AI scribe", "Note drafted for review", "Drafted from the visit recording. Dr. Moreno edits and signs it.", False),
    ("1:58 PM", "Claims agent", "Claim sent", "Built from the signed note: 99204, M54.50. Eligibility active, sent to Cigna.", False),
    ("2:01 PM", "Payments", "$40 copay collected", "Tap to Pay at checkout, posted to his balance.", False),
    ("6:00 PM", "Owner brief", "Day closed", "38 visits, $12,480 collected, 2 denials fixed. Bank feed reconciled.", False),
]


def day():
    rows = "".join(
        f'<li class="od-r{" hu" if hu else ""}"><span class="od-t">{t}</span><div class="od-m"><p class="od-h">{E(h)}</p><p class="od-d">{E(d)}</p></div>'
        f'<span class="od-a">{E(a)}</span></li>' for t, a, h, d, hu in DAY)
    return (f'<section class="od"><div class="od-w"><div class="ch-split od-hd"><h2>One patient, one day.</h2>'
            f'<p>Dr. Moreno saw Mateo. Arrow handled the admin around the visit, and every step is on his record.</p></div>'
            f'<div class="od-p"><ol class="od-l">{rows}</ol>'
            f'<div class="od-ph">{land("meadow", "(max-width: 900px) 100vw, 480px")}<div class="od-phone">{screen_img("today", "m", "(max-width: 900px) 60vw, 260px")}</div></div></div>'
            f'<p class="od-note">Real Arrow screens with sample data. Patients shown are fictional.</p></div></section>')


SD_SUB = [
    # The clinician's day: what's waiting for them, ready to review, decide and sign.
    "Urgent ones flagged first, the rest with replies drafted.",
    "You edit and sign it. Codes are suggested from what you wrote.",
    "Checked against the chart and waiting for your OK.",
    "Answers drafted from the chart. You send or edit them.",
    "Booked from the plan in your note, before the patient leaves.",
    "Codes match what you documented, ready to bill.",
    "Every note signed by you, with no charting at night.",
    # The front office's day: the admin Arrow handles alongside the team.
    "Booked, rescheduled, and anything clinical routed to your team.",
    "Eligibility and copays known before patients arrive.",
    "The waitlist got a text and the slot was taken.",
    "Scrubbed against payer rules before they went out.",
    "The reason found, the claim corrected and sent back.",
    "Text-to-pay links, posted to the right balance.",
    "Collections, denials and tomorrow's schedule in one brief.",
]


def shared_day():
    """The whole clinic day (Dec 8, Yaniv): the clinician's day and the front office's day as two timelines on one
    shared clock, matched row by row. Replaces the C2 circle, whose two arcs read as confusing together."""
    import json, os
    here = os.path.dirname(os.path.abspath(__file__))
    items = json.load(open(os.path.join(here, "parts", "c2-items.json")))
    doc, desk = items[:7], items[7:]
    sub_doc, sub_desk = SD_SUB[:7], SD_SUB[7:]
    def cell(it, sub, side, who):
        return (f'<div class="dy-cell {side}"><span class="dy-who">{who}</span>{it["icon"]}'
                f'<p><b>{E(it["x"])}</b><span>{E(sub)}</span></p></div>')
    rows = "".join(
        f'<li class="dy-r" style="--i:{k}">{cell(d, sd, "l", "Clinician")}'
        f'<span class="dy-t">{E(d["t"])}</span>{cell(f, sf, "r", "Front office")}</li>'
        for k, (d, f, sd, sf) in enumerate(zip(doc, desk, sub_doc, sub_desk)))
    head = lambda img, t, s, side: (f'<div class="dy-h {side}"><img src="/img/home/day-{img}.webp" width="240" height="240" alt="" loading="lazy" decoding="async">'
                                    f'<p><b>{t}</b><span>{s}</span></p></div>')
    vars_css = open(os.path.join(here, "parts", "c2-vars.css")).read()
    return (f'<section class="dy" aria-labelledby="dy-h"><style>{vars_css}</style>'
            '<div class="dy-hd"><p class="dy-eye">One system, two days</p><h2 id="dy-h">The whole clinic day, handled.</h2>'
            '<p>Your day and your front office\u2019s day, side by side on the same clock. You make every clinical call. '
            'Arrow keeps the admin moving in both.</p></div>'
            '<div class="dy-w" data-dy>'
            '<div class="dy-seg" role="group" aria-label="Show whose day"><button type="button" data-side="l" aria-pressed="true">Your day</button>'
            '<button type="button" data-side="r" aria-pressed="false">Front office</button></div>'
            '<div class="dy-heads">' + head("clinician", "Your day", "The clinician", "l") + '<span class="dy-clock" aria-hidden="true">7 AM</span>'
            + head("front-office", "Your front office\u2019s day", "Front desk and billing", "r") + '</div>'
            f'<ol class="dy-l">{rows}</ol><p class="dy-end" aria-hidden="true"><span>7 PM</span></p></div></section>')
