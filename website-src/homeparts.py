"""Home page sections in the calm, editorial layout Yaniv picked on Dec 8 (cortea.ai as the reference):
a left-aligned hero over a wide panel (a real Arrow screen with one admin AI card) beside a clinician portrait,
a "Built for" photo row, and soft tinted feature tiles that each play one small UI moment.
Messaging rule: clinicians do the clinical work; Arrow's AI takes the admin around it. Never "AI does the work"."""
import html
from devices import screen_img, land, SHOTS_V
from content import HEADLINE_LINES, HERO_SUB, TAGLINE, POSITIONING

E = html.escape
ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
SPARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5l1.5 4.6 4.9 1.9-4.9 1.9L8 14.5l-1.5-4.6L1.6 8l4.9-1.9z"/></svg>'
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'


def hero():
    """Home hero (Dec 8, latest, Yaniv: "like how everything is organized" on cortea.ai, with a picture of a doctor).
    Calm editorial layout: headline left, the line and the button right, then a wide watercolor panel holding the real
    Arrow app beside a clinician portrait. As you scroll, the panel grows to the full width (the portrait slides away)
    and the app zooms in.
    Dec 9, Yaniv: "maybe this can just be a walk through demo as you scroll?" The sidebar clicking is gone. Once the app is
    full width it stays pinned and the scroll steps through one visit (HQ_STEPS): the view moves to each part of the
    screen with a short caption beside it. Later the same day, Yaniv (Ona's hero as the reference): the iPhone shows the
    day's schedule and the desktop opens on the patient's overview, then steps into the visit. Narrow screens and reduced motion get the same steps as a row of cards
    under the still app."""
    h1, sub = HZ_HEAD
    trio = '<span class="hz-trio" aria-label="EMR, RCM and CRM in one system"><span>EMR</span><i aria-hidden="true">+</i><span>RCM</span><i aria-hidden="true">+</i><span>CRM</span></span>'
    n = len(HQ_STEPS)
    steps = "".join(
        f'<li data-v="{v}" data-r="{" ".join(str(x) for x in r)}"><span class="hq-k">{i + 1} of {n}<b>{E(lbl)}</b></span>'
        f'<h3>{E(t)}</h3><p>{E(body)}</p><span class="hq-pg" aria-hidden="true">'
        + "".join(f'<i{" class=on" if j <= i else ""}></i>' for j in range(n)) + '</span></li>'
        for i, (v, lbl, t, body, r) in enumerate(HQ_STEPS))
    screens = "".join(f'<div class="hq-s{" on" if k == "patient" else ""}" data-v="{k}">'
                      f'{screen_img(k, "web", "(max-width: 900px) 120vw, 2400px", eager=(k == "patient")).replace("<img ", f'<img data-hi="/img/app/{k}-web-4800.webp?v={SHOTS_V}" ', 1)}</div>' for k in ("patient", "visit"))
    return f'''<section class="hq" data-hq><div class="hq-w">
<div class="hq-top"><h1 class="hq-h1">{E(h1)}</h1>
<div class="hq-side"><p class="hq-cat">{E(POSITIONING)}{trio}</p><p class="hq-sub">{E(sub)}</p>
<p class="hq-btn"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="hq-link" href="/trial">Start 14-day free trial{ARROW}</a></p></div></div>
<div class="hq-stage"><div class="hq-row">
<div class="hq-panel">
<div class="hq-app"><div class="hq-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>
<div class="hq-scr"><div class="hq-z">{screens}</div><span class="hq-spot" aria-hidden="true"></span></div></div>
<div class="hq-ph" aria-hidden="true">{screen_img("schedule", "m", "(max-width: 900px) 22vw, 200px")}</div></div>
<figure class="hq-pt"><img src="/img/home/doctor-800.webp" srcset="/img/home/doctor-480.webp 480w, /img/home/doctor-800.webp 800w, /img/home/doctor-1200.webp 1200w" sizes="(max-width: 900px) 92vw, 420px" width="800" height="1067" alt="A doctor in a navy sweater and glasses, looking off to the side" fetchpriority="high"></figure>
<ol class="hq-steps" aria-label="One visit in Arrow, step by step">{steps}</ol></div></div>
</div></section>'''


# The hero walkthrough (Dec 9): one visit, in the order a clinician meets it. Screen, label, caption title, caption line, and the
# part of the visit screen to frame (left, top, right, bottom, in % of the screenshot). Arrow drafts; the clinician
# confirms and signs. Every detail here is on the screen itself.
HQ_STEPS = [
    ("patient", "Patient overview", "The whole patient, on one page.",
     "Problems, allergies, medications and preventive care sit beside every visit, message and claim. The visit starts from here.",
     (16.4, 31.1, 34.4, 100)),
    ("visit", "Visit note", "The note is drafted while you talk.",
     "Subjective, objective, assessment and plan fill in from the conversation. Edit any line before you sign.",
     (71.6, 37.2, 98.8, 100)),
    ("visit", "To confirm", "What was said comes back as items to check.",
     "Blood pressure, A1c, weight, temperature and heart rate, each with a check or a cross. Nothing is filed until you accept it.",
     (17.2, 44.6, 43.6, 76.8)),
    ("visit", "Flagged for you", "Care gaps come with suggested orders.",
     "A1c above goal, and fatigue on long-term metformin. You add the orders or dismiss them.",
     (43.8, 44.6, 70.2, 76.8)),
    ("visit", "Charges", "Every charge shows what triggered it.",
     "99214 and 36415 each quote the line from the visit behind them, so you can check the code before it is billed.",
     (17.2, 77.6, 43.6, 100)),
    ("visit", "Follow-up", "The follow-up is ready when you sign.",
     "A visit in 3 months with an A1c, and a booking text to Rafael. It goes out only after you sign the note.",
     (43.8, 77.6, 70.2, 100)),
]


# Hero headline (Dec 8, Yaniv picked): lead with one unified platform. Plain, no slogans.
HZ_HEAD = ("One unified platform for your entire practice", "Charts, calls, claims and payments share one patient record.")


def hubs():
    """The hub switcher (moved out of the hero, Dec 8): one tab per role, each showing the real screen and the phone."""
    views = [v for v in HZ_VIEWS if v[0] == "today"] + [v for v in HZ_VIEWS if v[0] != "today"]
    tabs = "".join(f'<button type="button" role="tab" id="hzt-{k}" aria-controls="hzp-{k}" aria-selected="{str(i == 0).lower()}"'
                   f'{"" if i == 0 else " tabindex=\"-1\""}>{E(t)}</button>' for i, (k, t, c) in enumerate(views))
    panels = "".join(f'<div class="hz-p" role="tabpanel" id="hzp-{k}" aria-labelledby="hzt-{k}"{"" if i == 0 else " hidden"}>'
                     f'{screen_img(k, "web", "(max-width: 900px) 94vw, 1120px")}</div>' for i, (k, t, c) in enumerate(views))
    phones = "".join(f'<div class="hz-pm" data-for="{k}"{"" if i == 0 else " hidden"}>{screen_img(k, "m", "(max-width: 900px) 24vw, 220px")}</div>'
                     for i, (k, t, c) in enumerate(views))
    return f'''<section class="hb" aria-labelledby="hb-h"><div class="dln-hd"><p class="dln-eye">One app, a hub for each role</p><h2 id="hb-h">Explore the hubs</h2></div>
<div class="hz-tabs" role="tablist" aria-labelledby="hb-h" data-hz>{tabs}</div>
<div class="hb-stage">
<div class="hz-win"><div class="hz-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>{panels}</div>
<div class="hz-ph" aria-hidden="true">{phones}</div></div></section>'''


# The hero's view tabs (Dec 8, Yaniv): switch the app window between the platform's real screens.
HZ_VIEWS = [
    ("visit", "Clinical hub", "Clinical hub: the SOAP note drafted from the visit, with diagnoses, orders and charges waiting for the clinician to confirm."),
    ("today", "Today", "Today: the morning briefing, what needs you, collections and the day’s schedule."),
    ("schedule", "Front desk hub", "Front desk hub: provider calendars with visits booked by your staff and by AI agents."),
    ("inbox", "Patient inbox", "Patient inbox: calls, texts and portal messages on one timeline, with replies drafted for review."),
    ("rcm", "Billing hub", "Billing hub: every claim from prior auth to paid, with fixes drafted for denials."),
    ("crm", "Marketing hub", "Marketing hub: recall campaigns and smart patient segments, with results for each."),
    ("finance", "CFO hub", "CFO hub: bank balances through Plaid, bills waiting for approval, and what moved since last month, from margin to the payer that paid less."),
    ("owner", "Owner hub", "Owner hub: revenue, cash flow and payer mix for the whole practice."),
]


HX_SUB = "Charts, phones, claims and payments for your practice, in one app."


BUILT_FOR = [
    ("primary-care", "Primary care", "Notes drafted for review, recalls that book themselves, and claims built from the signed visit.", "/specialties/primary-care"),
    ("orthopedics", "Specialty clinics", "Referrals, prior auth and imaging orders in one place, with templates for over 40 specialties.", "/specialties"),
    ("dental", "Dental", "Recalls, treatment plans and patient balances on the same record as the schedule and the phones.", "/specialties/dental"),
    ("internal-medicine", "Multi-location groups", "Every site in one suite: switch locations or see them all at once, on one shared patient record.", "/pricing"),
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
    ("t-sand", "AI-powered revenue cycle management", "Our RCM runs your full claims cycle in one place, from eligibility through denial management, appeals, and reconciliation.", "/platform/rcm",
     '<div class="tm tm-claims"><p class="hd">Claims ready to send</p>'
     + "".join(f'<p class="r" style="--i:{i}"><span>{n}</span><code>{c}</code><i>{CHK}</i></p>' for i, (n, c) in enumerate([("Mateo Reyes", "99204"), ("Yolanda Okafor", "99214"), ("Omar Murphy", "99213"), ("Rajesh Jablonski", "99395")]))
     + '<p class="tm-pill pos">4 clean · Sent</p></div>'),
    ("t-stone", "Patient inbox", "Texts, calls, voicemail and portal messages on one timeline, with replies drafted for you to send.", "/platform/crm",
     '<div class="tm tm-inbox"><p class="b in">Can I get a copy of my lab results?</p><div class="tm-draft"><p class="k">' + SPARK + 'Draft reply</p>'
     '<p>Hi Rafael, your results are in the portal now. Dr. Lee added a note for you.</p><p class="tm-send">Send</p></div></div>'),
    ("t-sage", "Payments", "Tap to Pay on any phone at the front desk, card on file and text-to-pay links, posted to the right balance.", "/platform/payments",
     '<div class="tm tm-pay"><p class="amt">$40.00</p><p class="lbl">Copay · Mateo Reyes</p><p class="tap"><span></span>Hold near reader</p>'
     '<p class="tm-pill pos">' + CHK + 'Paid · Posted to his balance</p></div>'),
    ("t-stone", "Owner view", "Margin, payer mix and days in A/R next to every visit. When Aetna pays 10% less, the claims behind it are one click away.", "/platform/ops-finance",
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
            f'</div></section>')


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


# One patient through her whole visit (Dec 9, Yaniv): replaces the separate clinician and front office days.
# Emily is the new patient from the sample calls (Aetna, $25 copay, Friday 10:15 with Dr. Patel).
# Each step says what Dr. Patel, the front desk and Arrow do; clinicians decide, review and sign.
_PJ_LANES = [("p", "Dr. Patel"), ("d", "Front desk"), ("a", "Arrow")]
_PJ = [
    ("Tue 7:12 AM", "She calls before the office opens",
     {"a": "Anna answers, checks her Aetna benefits and books Friday 10:15", "d": "Finds her on Friday’s schedule, no voicemail to return"}),
    ("Thu 9:00 AM", "Before the visit",
     {"p": "Reads her history in a minute", "d": "Opens a chart that’s already complete", "a": "Texts her intake forms and a reminder"}),
    ("Fri 10:05 AM", "Check-in",
     {"d": "Greets her by name", "a": "Rechecks coverage, collects the $25 copay and saves her card"}),
    ("Fri 10:15 AM", "The exam",
     {"p": "Examines her, makes the diagnosis and decides the plan", "a": "The scribe drafts the note as they talk"}),
    ("Fri 10:40 AM", "Note and checkout",
     {"p": "Reviews, edits and signs the note and prescription", "d": "Nothing left to key in", "a": "Suggests codes, books her follow-up, texts a summary"}),
    ("Fri 2:00 PM", "The claim",
     {"d": "Reviews it and submits in one click", "a": "Builds the claim from the signed note and scrubs it before it goes"}),
    ("Two weeks later", "Paid and followed up",
     {"p": "Reads her reply and decides next steps", "d": "Sees the visit paid in full",
      "a": "Posts Aetna’s payment, charges her $18 balance to her card and checks in on her headaches"}),
]


# What Arrow writes onto Emily's record at each step (Dec 9, Yaniv: make Arrow the visible hero).
# (label, value) rows; the record fills in as the visitor scrolls, with a status line per step.
_PJ_REC = [
    [("Booked", "Fri 10:15 with Dr. Patel"), ("Benefits", "Aetna, in network, $25 copay")],
    [("Intake forms", "Complete"), ("Reminder", "Texted")],
    [("Eligibility", "Rechecked at check-in"), ("Copay", "$25 paid, card saved")],
    [("Visit note", "Drafted by the scribe")],
    [("Note and Rx", "Signed by Dr. Patel"), ("Follow-up", "Booked in two weeks")],
    [("Claim", "Scrubbed and sent to Aetna")],
    [("Aetna payment", "Posted"), ("Balance", "$18 charged to her card"), ("Check-in", "Her reply sent to Dr. Patel")],
]
_PJ_STATUS = ["Booked", "Ready for Friday", "Checked in", "In the exam room", "Signed and checked out", "Claim sent", "Paid in full"]
_A_MARK = '<svg class="vj-a" viewBox="-1 -717 734 734" aria-hidden="true"><path fill="currentColor" d="M-1 0L316 -700L415 -700L733 0L628 0L345 -644L385 -644L102 0Z"/></svg>'
_CHK = '<svg class="vj-ck" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4l2.6 2.6L12 5.6"/></svg>'


def shared_day():
    """Emily's visit (Dec 9, second pass): Arrow is the hero. Each step leads with what Arrow did, on a brand-blue card;
    Dr. Patel and the front desk sit underneath in quiet type. On wide screens Emily's record sits beside the steps and
    fills in as you scroll; on iPad and iPhone each step carries its own record rows. Clinicians decide and sign."""
    people = {"p": "Dr. Patel", "d": "Front desk"}
    steps = []
    for i, (t, h, d) in enumerate(_PJ):
        rec = "".join(f'<li>{_CHK}<span>{E(l)}</span><b>{E(v)}</b></li>' for l, v in _PJ_REC[i])
        ppl = "".join(f'<li><b>{people[k]}</b>{E(d[k])}</li>' for k in ("p", "d") if k in d)
        steps.append(
            f'<li class="vj-s" data-i="{i}"><span class="vj-dot" aria-hidden="true"></span>'
            f'<p class="vj-when"><time>{E(t)}</time></p><h3>{E(h)}</h3>'
            f'<div class="vj-ar"><p class="vj-tag">{_A_MARK}Arrow</p><p class="vj-do">{E(d["a"])}</p><ul class="vj-rm">{rec}</ul></div>'
            + (f'<ul class="vj-ppl">{ppl}</ul>' if ppl else '') + '</li>')
    rows = "".join(f'<li data-s="{i}">{_CHK}<span>{E(l)}</span><b>{E(v)}</b></li>' for i, r in enumerate(_PJ_REC) for l, v in r)
    status = "".join(f'<span data-s="{i}">{E(x)}</span>' for i, x in enumerate(_PJ_STATUS))
    return ('<section class="dln vj" aria-labelledby="dln-h"><div class="dln-c">'
            '<div class="dln-hd"><p class="dln-eye">One patient, start to finish</p><h2 id="dln-h">Emily’s visit, from first call to follow-up</h2>'
            '<p>Everything in blue is Arrow. Dr. Patel makes every clinical decision and signs what Arrow drafts, '
            'and the front desk gets its day back.</p></div>'
            f'<div class="vj-w"><ol class="vj-t" aria-label="Emily’s visit">{"".join(steps)}</ol>'
            '<aside class="vj-rec" aria-hidden="true"><div class="vj-card">'
            '<div class="vj-hd"><img src="/img/faces/f-04.webp" alt="" width="52" height="52" loading="lazy" decoding="async">'
            '<p><b>Emily Carter</b><span>New patient, headaches, Aetna</span></p></div>'
            f'<p class="vj-st"><span class="vj-lv">{_A_MARK}</span><span class="vj-sx">{status}</span></p>'
            f'<ul class="vj-rl">{rows}</ul><p class="vj-ft">Every row filled in by Arrow</p></div></aside></div>'
            '</div></section>')


def cfo():
    """CFO hub (Dec 8, Yaniv): a cash flow forecast with scenarios next to the business intelligence the hub gives an owner.
    Light Apple style, sample data. Profitability by CPT code isn't built yet, so it says so."""
    mo = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    act = [182, 196, 214]                       # actual monthly cash in, $K (Jul to Sep)
    base = [214, 221, 232, 246]                 # from Sep
    tgt = [214, 230, 248, 268]
    worst = [214, 203, 196, 201]
    W, H, L, B, T = 640, 300, 48, 262, 18
    x = lambda i: L + i * (W - L - 16) / 5
    y = lambda v: B - (v - 150) / (290 - 150) * (B - T)
    pts = lambda vals, o: " ".join(f"{x(i + o):.0f},{y(v):.0f}" for i, v in enumerate(vals))
    area = lambda vals, o: f"M{x(o):.0f},{B} L" + " L".join(f"{x(i + o):.0f},{y(v):.0f}" for i, v in enumerate(vals)) + f" L{x(o + len(vals) - 1):.0f},{B} Z"
    grid = "".join(f'<line x1="{L}" x2="{W - 16}" y1="{y(v):.0f}" y2="{y(v):.0f}"/><text x="{L - 10}" y="{y(v) + 4:.0f}" text-anchor="end">${v}K</text>' for v in (150, 185, 220, 255, 290))
    xs = "".join(f'<text x="{x(i):.0f}" y="{B + 24}" text-anchor="middle">{m}</text>' for i, m in enumerate(mo))
    dots = lambda vals, o, c: "".join(f'<circle class="{c}" cx="{x(i + o):.0f}" cy="{y(v):.0f}" r="4"/>' for i, v in enumerate(vals))
    svg = (f'<svg class="cfo-ch" viewBox="0 0 {W} {H}" role="img" aria-label="Cash flow forecast, sample data: actual cash in rose from $182K in July to $214K in September. '
           f'By December the base case reaches $246K, the target $268K and the worst case $201K.">'
           f'<defs><linearGradient id="cfoA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B7BF0" stop-opacity=".22"/><stop offset="1" stop-color="#5B7BF0" stop-opacity="0"/></linearGradient>'
           f'<linearGradient id="cfoB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2BA88A" stop-opacity=".16"/><stop offset="1" stop-color="#2BA88A" stop-opacity="0"/></linearGradient></defs>'
           f'<g class="g">{grid}</g><g class="x">{xs}</g>'
           f'<path d="{area(act, 0)}" fill="url(#cfoA)"/><path d="{area(tgt, 2)}" fill="url(#cfoB)"/>'
           f'<polyline class="l-t" points="{pts(tgt, 2)}"/><polyline class="l-b" points="{pts(base, 2)}"/><polyline class="l-w" points="{pts(worst, 2)}"/>'
           f'<polyline class="l-a" points="{pts(act, 0)}"/>'
           f'{dots(tgt[1:], 3, "d-t")}{dots(base[1:], 3, "d-b")}{dots(worst[1:], 3, "d-w")}{dots(act, 0, "d-a")}</svg>')
    legend = "".join(f'<li><i class="k-{k}"></i>{t}</li>' for k, t in [("a", "Actuals"), ("b", "Base case"), ("t", "Target"), ("w", "Worst case")])
    rows = [("Cash flow forecasting", "Booked visits, memberships and bills due roll into a 30, 60 and 90 day forecast, with a base case, a target and a worst case.", ""),
            ("Revenue cycle intelligence", "Clean claim rate, days in A/R and denials by reason, with the claims that need a fix today.", ""),
            ("Revenue by payer", "What each payer pays, how fast, and how that changed, so a drop like Aetna’s shows up the week it starts.", ""),
            ("Revenue by provider", "Visits, revenue and revenue per visit for each provider, next to the schedule that drives them.", ""),
            ("Profitability by CPT code", "Margin for each code after payer rates, supplies and time.", "Coming soon")]
    acc = "".join(f'<details class="cfo-r"{" open" if i == 0 else ""}><summary><span class="cfo-pl" aria-hidden="true"></span>{t}'
                  f'{f"<em>{tag}</em>" if tag else ""}</summary><p>{d}</p></details>' for i, (t, d, tag) in enumerate(rows))
    return ('<section class="cfo" aria-labelledby="cfo-h"><div class="cfo-c">'
            '<div class="cfo-hd"><p class="cfo-eye">CFO hub</p><h2 id="cfo-h">Cash flow, payers and providers in one view</h2>'
            '<p>Bank feeds through Plaid, payments and claims sit on the same record, so the forecast uses what is actually booked and billed.</p></div>'
            '<div class="cfo-g"><figure class="cfo-card"><figcaption><b>Cash flow forecast</b><span>Sample data</span></figcaption>'
            f'<ul class="cfo-lg">{legend}</ul>{svg}</figure><div class="cfo-acc">{acc}</div></div></div></section>')
