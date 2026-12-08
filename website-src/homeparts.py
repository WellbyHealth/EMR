"""Home page sections in the calm, editorial layout Yaniv picked on Dec 8 (cortea.ai as the reference):
a left-aligned hero over a wide panel (a real Arrow screen with one admin AI card) beside a clinician portrait,
a "Built for" photo row, and soft tinted feature tiles that each play one small UI moment.
Messaging rule: clinicians do the clinical work; Arrow's AI takes the admin around it. Never "AI does the work"."""
import html
from devices import screen_img, land
from content import HEADLINE_LINES, HERO_SUB, TAGLINE, POSITIONING

E = html.escape
ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
SPARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5l1.5 4.6 4.9 1.9-4.9 1.9L8 14.5l-1.5-4.6L1.6 8l4.9-1.9z"/></svg>'
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'


def hero():
    """Home hero (Dec 8, Yaniv): say what Arrow is, then open straight into the platform. The Today dashboard
    rises in big and clear, with the iPhone beside it. No floating cards or lines."""
    chk = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
    badges = "".join(f'<li>{chk}{E(b)}</li>' for b in ["One login, one patient record", "Free data migration", "Built with clinicians"])
    tabs = "".join(f'<button type="button" role="tab" id="hzt-{k}" aria-controls="hzp-{k}" aria-selected="{str(i == 0).lower()}"'
                   f'{"" if i == 0 else " tabindex=\"-1\""} data-cap="{E(c)}">{E(t)}</button>' for i, (k, t, c) in enumerate(HZ_VIEWS))
    panels = "".join(f'<div class="hz-p" role="tabpanel" id="hzp-{k}" aria-labelledby="hzt-{k}"{"" if i == 0 else " hidden"}>'
                     f'{screen_img(k, "web", "(max-width: 900px) 94vw, 1120px", eager=i == 0)}</div>' for i, (k, t, c) in enumerate(HZ_VIEWS))
    phones = "".join(f'<div class="hz-pm" data-for="{k}"{"" if i == 0 else " hidden"}>{screen_img(k, "m", "(max-width: 900px) 24vw, 220px")}</div>'
                     for i, (k, t, c) in enumerate(HZ_VIEWS))
    return f'''<section class="hz"><div class="hz-c">
<h1 class="hz-h1">{E(POSITIONING)}</h1>
<p class="hz-trio" aria-label="EMR, RCM and CRM in one system"><span>EMR</span><i aria-hidden="true">+</i><span>RCM</span><i aria-hidden="true">+</i><span>CRM</span></p>
<p class="hz-sub">{E(HX_SUB)}</p>
<p class="hz-btn"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="fb fb-white" href="/trial">Start 14-day free trial</a></p>
<ul class="hz-badges">{badges}</ul></div>
<p class="hz-pick" id="hz-pick">Explore the platform. Pick a hub to see it live.</p>
<div class="hz-tabs" role="tablist" aria-labelledby="hz-pick" data-hz>{tabs}</div>
<p class="hz-cap" aria-live="polite">{E(HZ_VIEWS[0][2])}</p>
<div class="hz-stage">
<div class="hz-win"><div class="hz-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>{panels}</div>
<div class="hz-ph" aria-hidden="true">{phones}</div></div>
<p class="hz-note">Real Arrow screens with sample data. Patients shown are fictional.</p></section>'''


# The hero's view tabs (Dec 8, Yaniv): switch the app window between the platform's real screens.
HZ_VIEWS = [
    ("today", "Today", "Today: the morning briefing, what needs you, collections and the day’s schedule."),
    ("visit", "Clinical hub", "Clinical hub: the note drafted from the conversation, with each finding waiting for the clinician to confirm."),
    ("schedule", "Front desk hub", "Front desk hub: provider calendars with visits booked by your staff and by AI agents."),
    ("inbox", "Patient inbox", "Patient inbox: calls, texts and portal messages on one timeline, with replies drafted for review."),
    ("rcm", "Billing hub", "Billing hub: every claim from prior auth to paid, with fixes drafted for denials."),
    ("crm", "Marketing hub", "Marketing hub: recall campaigns and smart patient segments, with results for each."),
    ("finance", "CFO hub", "CFO hub: bank balances through Plaid, payroll and vendor bills waiting for approval."),
    ("owner", "Owner hub", "Owner hub: revenue, cash flow and payer mix for the whole practice."),
]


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


_DLN_IC = {
    "inbox": '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 13h4l2 3h4l2-3h4"/>',
    "scribe": '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    "rx": '<path d="M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7z"/><path d="M8.5 8.5l7 7"/>',
    "sched": '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    "bill": '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    "anna": '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    "ben": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    "claims": '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
    "pay": '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>',
    "owner": '<path d="M5 20v-8M11 20V5M17 20v-5M3 20h18"/>',
}
_DLN_TIMES = ["7:45 AM", "9:30 AM", "11:15 AM", "1:00 PM", "2:45 PM", "4:30 PM", "6:15 PM"]
_DLN_ROWS = [
    ("The clinician", "Sees patients and makes every clinical call.", "/img/home/day-clinician.webp", [
        ("inbox", "Overnight messages sorted"), ("scribe", "Note drafted during the visit"),
        ("rx", "Refills queued for one-tap sign"), ("inbox", "Patient questions drafted for review"),
        ("sched", "Follow-up booked before checkout"), ("bill", "Visits coded from the note"),
        ("scribe", "Charts closed before heading home")]),
    ("The front office", "Runs the desk, the phones and the money.", "/img/home/day-front-office.webp", [
        ("anna", "Anna answered the early calls"), ("ben", "Coverage checked for every visit"),
        ("sched", "A no-show slot refilled"), ("bill", "Morning claims submitted"),
        ("claims", "A denial fixed and resubmitted"), ("pay", "Balances collected by text"),
        ("owner", "Day closed, numbers ready")]),
]


def shared_day():
    """The whole clinic day (Dec 8, Yaniv): two straight timelines, the clinician's and the front office's, 7 AM to 7 PM,
    with a clear gap between them. Replaces the C2 circle, which read as crowded. Clinicians do the clinical work; AI supercharges the admin."""
    rows = []
    for who, role, img, items in _DLN_ROWS:
        stops = "".join(
            f'<li class="dln-s" style="--i:{n}"><time>{t}</time><span class="dln-i i-{k}" aria-hidden="true"><svg viewBox="0 0 24 24">{_DLN_IC[k]}</svg></span>'
            f'<span class="dln-l">{E(l)}</span></li>' for n, (t, (k, l)) in enumerate(zip(_DLN_TIMES, items)))
        rows.append(f'<div class="dln-r"><div class="dln-who"><img src="{img}" alt="" width="88" height="88" loading="lazy" decoding="async">'
                    f'<p><b>{who}</b><span>{role}</span></p></div><ol class="dln-t" aria-label="{who}’s day">{stops}</ol></div>')
    return ('<section class="dln" aria-labelledby="dln-h"><div class="dln-c">'
            '<div class="dln-hd"><p class="dln-eye">One clinic, one day</p><h2 id="dln-h">AI supercharges the admin. Your team does the medicine.</h2>'
            '<p>Two days at the same clinic, 7 AM to 7 PM. Arrow takes the admin off both, and every clinical decision stays with the clinician.</p></div>'
            + "".join(rows) + '</div></section>')
