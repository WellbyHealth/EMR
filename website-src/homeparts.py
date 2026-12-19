"""Home page sections in the calm, editorial layout Yaniv picked on Dec 8 (cortea.ai as the reference):
a left-aligned hero over a wide panel (a real Arrow screen with one admin AI card) beside an iPhone showing the same module,
a "Built for" photo row, and soft tinted feature tiles that each play one small UI moment.
Messaging rule: clinicians do the clinical work; Arrow's AI takes the admin around it. Never "AI does the work"."""
import html
from devices import screen_img, land
from content import HEADLINE_LINES, HERO_SUB, TAGLINE, POSITIONING

E = html.escape
ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
SPARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5 14.5 14.5h-3.3L8 7.6 4.8 14.5H1.5z"/></svg>'
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'


def hero():
    """Home hero (Dec 8, Yaniv: "like how everything is organized" on cortea.ai). Headline left, the line and the buttons right.
    Dec 9, later: Yaniv: "Make the interactive demo not zoom in, and help it moreso show all the modules than specific tasks,
    perhaps use a vertical list/slider or something on the left hand side as you scroll". So under the headline sits a module
    tour: Arrow's modules listed on the left, the real app screen on the right. On wide screens the pair stays pinned and the
    scroll steps down the list, swapping the screen (a crossfade, no zoom or scaling, so screens stay sharp and Safari has
    nothing heavy to composite). Tapping a module jumps to it. Narrow screens get the screen with the list under it, tap to
    switch; without JavaScript the first screen and the whole list still show.
    Then (Yaniv): group the modules ("like 3x3") and bring back the physician portrait. Three groups of three on the left, the
    app in the middle and the portrait on the right; the row is wider than the headline (up to 1440px) to make room."""
    h1, sub = HZ_HEAD
    trio = '<span class="hz-trio" aria-label="EMR, RCM and CRM in one system"><span>EMR</span><i aria-hidden="true">+</i><span>RCM</span><i aria-hidden="true">+</i><span>CRM</span></span>'
    flat = [(g, m) for g, mods in HQ_MODULES for m in mods]
    n = len(flat)
    groups, i = [], 0
    for g, mods in HQ_MODULES:
        items = ""
        for name, line, scr in mods:
            items += (f'<li><button type="button" class="hm-i{" on" if i == 0 else ""}" data-i="{i}" aria-pressed="{"true" if i == 0 else "false"}">'
                      f'<span class="hm-n">{E(name)}</span><span class="hm-d"><span>{E(line)}</span></span></button></li>')
            i += 1
        groups.append(f'<li class="hm-g"><p class="hm-gh">{E(g)}</p><ol class="hm-list">{items}</ol></li>')
    screens = film() + "".join(
        f'<div class="hm-s{" on" if j == 0 else ""}" data-i="{j}">'
        f'{screen_img(scr, "web", "(max-width: 900px) 100vw, 900px", eager=(j == 0))}</div>'
        for j, (g, (name, line, scr)) in enumerate(flat))
    # Dec 9 (Yaniv): the portrait column became an iPhone 18 Pro showing the same module on the phone, so picking
    # "AI scribe" shows the scribe on the Mac window and the iPhone together. Decorative (the window carries the alt text).
    # Dec 9 (Yaniv: "i thought the portrait was going to be where it used to be and then it would transition to the phone"):
    # on wide screens the doctor portrait opens the tour in its old spot right of the Mac window, then hands off to the
    # iPhone (site.js adds .hm-live) once the tour starts or a module is picked. Below 1100px it's the iPhone only.
    phones = "".join(
        f'<div class="hm-m{" on" if j == 0 else ""}" data-i="{j}">'
        f'{screen_img(scr, "mh", "(max-width: 900px) 24vw, 320px", eager=(j == 0))}</div>'
        for j, (g, (name, line, scr)) in enumerate(flat))
    # Dec 10 (Yaniv: "make the header aligned better"): the eyebrow and EMR + RCM + CRM pills sit over the headline, so the
    # copy column (line and buttons) can rest on the headline's baseline, and phones read eyebrow, headline, line, buttons.
    return f"""<section class="hq" data-hq><div class="hq-w">
<div class="hq-top"><div class="hq-main"><p class="hq-cat">{E(HZ_FOR)}</p><h1 class="hq-h1">{E(h1).replace(", and ", ",<br class=\"hq-br\"> and ", 1)}</h1></div>
<div class="hq-side"><p class="hq-sub"><b class="hq-lead">{E(HZ_LEAD)}</b> {E(sub)}</p>
<p class="hq-btn"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a></p></div></div></div>
<div class="hq-stage" data-hm style="--n:{n}"><div class="hm">
<div class="hm-side"><ol class="hm-groups" aria-label="Arrow's modules">{"".join(groups)}</ol></div>
<div class="hm-dev"><div class="hm-win"><div class="hm-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>
<div class="hm-scr">{screens}</div></div>
<div class="hm-ph" aria-hidden="true"><div class="hm-pf">{phones}</div></div></div>
<figure class="hm-pt"><img src="/img/home/doctor-800.webp" srcset="/img/home/doctor-480.webp 480w, /img/home/doctor-800.webp 800w, /img/home/doctor-1200.webp 1200w" sizes="(max-width: 1100px) 1px, 300px" width="800" height="1067" alt="A doctor in a navy sweater and glasses, looking off to the side" fetchpriority="high"></figure>
</div></div>
</section>"""


# The film (Dec 11, Yaniv: "as you scroll turns into a video, then you can click around in this menu" and "you click play
# then after the video you can click through everything"). The one-minute product tour, recorded from the app, sits in the
# tour's app window over the module screens. On wide screens the first stretch of scrolling zooms the window up to fill
# the screen, still on its poster (Yaniv: "it starts moving before I hit play"). Play starts it with the voiceover; when it
# ends, or a module is picked, the window shows the modules. Reduced motion: no zoom, just the still with the play button.
# The surgery site (surgery-src) shows its own film through the same markup.
# Dec 12, Yaniv: "looks low res and wrong font". Re-recorded at 3x with SF Pro (the app's type on a Mac) and rendered at
# 2880 px, so Retina screens get a 2x file (-2880) and smaller screens keep the lighter 1080 and 720 cuts.
FILM_V = "20261217b"
FILM_LABEL = "Arrow product tour: one patient, Emily Carter, from her after-hours call to her paid claim"
FILM_HI = "(min-width: 1100px) and (min-resolution: 2dppx), (min-width: 1100px) and (-webkit-min-device-pixel-ratio: 2)"
def film(name="arrow-tour", label=FILM_LABEL, ver=FILM_V, hi=None):
    v = f"/img/video/{name}"
    if hi is None: hi = name == "arrow-tour"
    hi_src = f'<source src="{v}-2880.mp4?v={ver}" type="video/mp4" media="{FILM_HI}">' if hi else ""
    play = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7.5-4.5z"/></svg>'
    # Dec 17, mobile pass: phones get a 960 px poster (about 35 KB instead of 100 KB), picked before the first paint.
    # The poster is the largest thing on a phone's first screen, so this shortens the wait for it on a slow connection.
    pick = "<script>(function(v){v.poster=innerWidth<700?v.dataset.posterSm:v.dataset.poster})(document.currentScript.previousElementSibling)</script>"
    return (f'<div class="hm-v on" data-hv><video class="hm-vid" muted loop playsinline preload="metadata" data-poster="{v}-poster.webp?v={ver}" data-poster-sm="{v}-poster-960.webp?v={ver}" '
            f'width="1920" height="1214" aria-label="{E(label)}">'
            f'{hi_src}<source src="{v}-1080.mp4?v={ver}" type="video/mp4" media="(min-width: 700px)"><source src="{v}-720.mp4?v={ver}" type="video/mp4"></video>{pick}'
            f'<button type="button" class="hm-play" data-hv-play>{play}<span>Play</span></button></div>')


# The module tour (Dec 9): three groups of three (Yaniv: "categorize those modules ... like 3x3"). Name, one line, and the
# app screen. Every line is something the screen itself shows. The patient app is left out: patient experiences are links.
HQ_MODULES = [
    ("Clinical", [
        ("Charts", "A summary, next steps, vitals with trends and coded diagnoses, at a glance on one patient record.", "patient"),
        ("AI scribe", "The note drafts while you talk. You confirm each item and sign.", "visit"),
        ("Ask Anna", "Ask about patients, claims or the schedule and get answers from your own data.", "ask"),
    ]),
    ("Front office", [
        ("Scheduling", "Staff, AI agents and online booking fill one calendar.", "schedule"),
        ("Inbox and AI receptionist", "Calls, texts, WhatsApp, email and secure messages in one inbox.", "inbox"),
        ("CRM and growth", "Text and email campaigns for recalls, win-backs, new services and reviews, each tied to the visits it books.", "crm"),
    ]),
    ("Business", [
        ("Billing and RCM", "Claims checked and submitted, with a fix drafted for every denial.", "rcm"),
        ("Finance", "Bank accounts, payroll, card spend and bills next to the revenue that pays for them.", "finance"),
        ("Owner view", "Revenue, margin and collections, one question at a time.", "owner"),
    ]),
]


# Hero headline (Dec 8, Yaniv picked): lead with one unified platform. Plain, no slogans.
# Dec 11, Yaniv: "admin work handled end to end is great line ... i dont need that as its own section, just good line".
# It leads the hero line, in place of the separate section that briefly followed the tour.
HZ_LEAD = "Admin work, handled end to end."
# Dec 11, Yaniv ("push all" on the August Health review): the hero leads with the people it helps, names who Arrow is
# for, and keeps one main button. The old headline, "One unified platform for your entire practice", now lives in the
# line under it as "one patient record". Book a demo is the only button; the trial is a quiet text link.
# Dec 12, Yaniv: new eyebrow and headline. Dec 15, Yaniv (full-stack messaging): the line under it names the outdated EHR
# with tools bolted on, and says Arrow replaces the whole stack.
HZ_FOR = "The AI operating system for healthcare and dental practices"
HZ_HEAD = ("Take care of your patients, and let Arrow handle the rest", "Most practices run an outdated EHR with billing, phones, scheduling and texting bolted on around it. Arrow replaces that whole stack with one AI-native platform, where AI agents code the visit, scrub the claim and draft the fix for every denial.")


# Dec 9 (evening), Yaniv: "modernize this section too". The hub list sits left like the hero's module tour (icon, name,
# one line), the real screen and phone sit right on a soft panel. Same tab mechanics as before (site.js [data-hz]).
HUB_META = {"today": ("sun", "Your morning briefing and the day ahead"), "visit": ("scribe", "Notes drafted in the room"),
            "schedule": ("cal", "Calendars, bookings and the waitlist"), "inbox": ("inbox", "Calls, texts and messages on one timeline"),
            "rcm": ("claims", "Every claim from prior auth to paid"), "crm": ("recall", "Campaigns, recalls and reviews"),
            "finance": ("bill", "Cash, bills and margins"), "owner": ("owner", "The whole practice at a glance")}

def hubs():
    """The hub switcher: one tab per role, each showing the real screen and the phone."""
    import fullplat as fp
    views = [v for v in HZ_VIEWS if v[0] == "today"] + [v for v in HZ_VIEWS if v[0] != "today"]
    tabs = "".join(
        f'<button type="button" role="tab" class="hb-t" id="hzt-{k}" aria-controls="hzp-{k}" aria-selected="{str(i == 0).lower()}"'
        f' data-cap="{E(c)}"{"" if i == 0 else " tabindex=\"-1\""}><span class="hb-ti">{fp._svg(HUB_META[k][0])}</span>'
        f'<span class="hb-tt"><b>{E(t)}</b><small>{E(HUB_META[k][1])}</small></span></button>' for i, (k, t, c) in enumerate(views))
    panels = "".join(f'<div class="hz-p" role="tabpanel" id="hzp-{k}" aria-labelledby="hzt-{k}"{"" if i == 0 else " hidden"}>'
                     f'{screen_img(k, "web", "(max-width: 900px) 94vw, 960px")}</div>' for i, (k, t, c) in enumerate(views))
    phones = "".join(f'<div class="hz-pm" data-for="{k}"{"" if i == 0 else " hidden"}>{screen_img(k, "m", "(max-width: 900px) 24vw, 200px")}</div>'
                     for i, (k, t, c) in enumerate(views))
    return f'''<section class="hb" aria-labelledby="hb-h"><div class="hb-w">
<div class="hq-top hb-head"><h2 id="hb-h" class="hb-h">Explore the hubs</h2>
<div class="hq-side"><p class="hq-cat">One app, a hub for each role</p><p class="hq-sub">Clinicians, the front desk, billing and the owner each open Arrow to their own home screen, all on the same patient record.</p></div></div>
<div class="hb-grid"><div class="hb-tabs" role="tablist" aria-label="Arrow hubs" aria-orientation="vertical" data-hz>{tabs}</div>
<div class="hb-main"><div class="hb-stage">
<div class="hb-win"><div class="hb-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>{panels}</div>
<div class="hb-ph" aria-hidden="true">{phones}</div></div>
<p class="hz-cap hb-cap" aria-live="polite">{E(views[0][2])}</p></div></div>
</div></section>'''


# The hero's view tabs (Dec 8, Yaniv): switch the app window between the platform's real screens.
HZ_VIEWS = [
    ("visit", "Clinical hub", "Clinical hub: the SOAP note drafted from the visit, with diagnoses, orders and charges waiting for the clinician to confirm."),
    ("today", "Today", "Today: the morning briefing, what needs you, collections and the day’s schedule."),
    ("schedule", "Front desk hub", "Front desk hub: provider calendars with visits booked by your staff and by AI agents."),
    ("inbox", "Patient inbox", "Patient inbox: calls, texts and secure messages on one timeline, with replies drafted for review."),
    ("rcm", "Billing hub", "Billing hub: every claim from prior auth to paid, with fixes drafted for denials."),
    ("crm", "Marketing hub", "Marketing hub: text and email campaigns built on smart patient audiences, with the visits and revenue each one brought in."),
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
    ("t-stone", "Anna, the AI receptionist", "Answers every call in a natural voice, in the caller’s language, books and reschedules, and hands anything clinical to your team.", "/platform/ai-receptionist",
     '<div class="tm tm-call"><p class="b in">Hi, I need to move my Thursday visit.</p><p class="b out">Sure. Dr. Moreno has Friday at 9:20 or 2:40.</p>'
     '<p class="b in">9:20 works.</p><p class="tm-pill pos">' + CHK + 'Moved to Fri 9:20 AM · Reminder sent</p></div>'),
    ("t-sand", "AI-powered revenue cycle management", "Our RCM runs your full claims cycle in one place, from eligibility through denial management, appeals, and reconciliation.", "/platform/rcm",
     '<div class="tm tm-claims"><p class="hd">Claims ready to send</p>'
     + "".join(f'<p class="r" style="--i:{i}"><span>{n}</span><code>{c}</code><i>{CHK}</i></p>' for i, (n, c) in enumerate([("Mateo Reyes", "99204"), ("Yolanda Okafor", "99214"), ("Omar Murphy", "99213"), ("Rajesh Jablonski", "99395")]))
     + '<p class="tm-pill pos">4 clean · Sent</p></div>'),
    ("t-stone", "Patient inbox", "Texts, calls, voicemail and secure messages on one timeline, with replies drafted for you to send.", "/platform/crm",
     '<div class="tm tm-inbox"><p class="b in">Can I get a copy of my lab results?</p><div class="tm-draft"><p class="k">' + SPARK + 'Draft reply</p>'
     '<p>Hi Rafael, your results are ready. Tap the secure link to read Dr. Lee&rsquo;s note.</p><p class="tm-send">Send</p></div></div>'),
    ("t-sage", "Payments", "Tap to Pay on any phone at the front desk, card on file and text-to-pay links, posted to the right balance.", "/platform/payments",
     '<div class="tm tm-pay"><p class="amt">$40.00</p><p class="lbl">Copay · Mateo Reyes</p><p class="tap"><span></span>Hold near reader</p>'
     '<p class="tm-pill pos">' + CHK + 'Paid · Posted to his balance</p></div>'),
    ("t-stone", "Owner view", "Margin, payer mix and days in A/R next to every visit. When Aetna pays 10% less, the claims behind it are one click away.", "/platform/finance",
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
    ("1:58 PM", "Claims agent", "Claim sent", "Built from the signed note: 99204 and M54.16, coded to the most specific level the note supports. Eligibility active, sent to Cigna.", False),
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
# Dec 10, Yaniv ("more balanced, not overwhelming"): the rail carries one short word per step; the time and the full
# step name live once, in the stage below.
_PJ_SHORT = ["First call", "Forms", "Check-in", "Exam", "Checkout", "Claim", "Follow-up"]
_PJ_STATUS = ["Booked", "Ready for Friday", "Checked in", "In the exam room", "Signed and checked out", "Claim sent", "Paid in full"]
_A_MARK = '<svg class="vj-a" viewBox="-1 -717 734 734" aria-hidden="true"><path fill="currentColor" d="M-1 0L316 -700L415 -700L733 0L628 0L345 -644L385 -644L102 0Z"/></svg>'
_CHK = '<svg class="vj-ck" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4l2.6 2.6L12 5.6"/></svg>'


def shared_day():
    """Emily's visit (Dec 9, third pass, Yaniv: far too tall, go horizontal). A sideways rail of the seven steps; one
    stage shows the selected step: what Arrow did on a brand-blue card, Dr. Patel and the front desk in quiet type,
    and Emily's record filling in beside it. Dec 10, Yaniv: "the animation of the patient should also scroll with time". The steps play on their own while the
    section is on screen (no more scroll pinning), with the progress bar filling as time passes; tapping a step, the
    arrows or Pause stops it. Reduced motion: no autoplay, taps only."""
    people = {"p": "Dr. Patel", "d": "Front desk"}
    n = len(_PJ)
    tabs, panels = [], []
    for i, (t, h, d) in enumerate(_PJ):
        sel = "true" if i == 0 else "false"
        ti = "" if i == 0 else ' tabindex="-1"'
        tabs.append(f'<li role="presentation"><button type="button" role="tab" id="vh-t{i}" aria-controls="vh-p{i}" aria-selected="{sel}"'
                    f'{ti} data-i="{i}"><span class="vh-n">{i + 1}</span>'
                    f'<span class="vh-tt"><b>{E(_PJ_SHORT[i])}</b></span></button></li>')
        rec = "".join(f'<li>{_CHK}<span>{E(l)}</span><b>{E(v)}</b></li>' for l, v in _PJ_REC[i])
        ppl = "".join(f'<li><b>{people[k]}</b>{E(d[k])}</li>' for k in ("p", "d") if k in d)
        panels.append(f'<div class="vh-p{" on" if i == 0 else ""}" role="tabpanel" id="vh-p{i}" aria-labelledby="vh-t{i}">'
                      f'<p class="vh-when"><time>{E(t)}</time></p><h3 class="sr-only">{E(h)}</h3>'
                      f'<div class="vj-ar"><p class="vj-tag">{_A_MARK}Arrow</p><p class="vj-do">{E(d["a"])}</p><ul class="vj-rm">{rec}</ul></div>'
                      + (f'<ul class="vj-ppl">{ppl}</ul>' if ppl else '') + '</div>')
    rows = "".join(f'<li data-s="{i}">{_CHK}<span>{E(l)}</span><b>{E(v)}</b></li>' for i, r in enumerate(_PJ_REC) for l, v in r)
    cu = ' class="cur"'
    status = "".join(f'<span data-s="{i}"{cu if i == 0 else ""}>{E(x)}</span>' for i, x in enumerate(_PJ_STATUS))
    chev = lambda d: f'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="{d}"/></svg>'
    return ('<section class="dln vj vh" aria-labelledby="dln-h"><div class="vh-pin"><div class="dln-c">'
            '<div class="dln-hd"><h2 id="dln-h">Emily’s visit, from first call to follow-up</h2>'
            '<p>Everything in blue is Arrow. Dr. Patel makes every clinical decision and signs what Arrow drafts, '
            'and the front desk has far less to type. Payer connections for eligibility, claims and ERAs are coming soon.</p></div>'
            f'<div class="vh-w" style="--n:{n}"><div class="vh-rw"><ol class="vh-rail" role="tablist" aria-label="Emily’s visit">{"".join(tabs)}</ol>'
            '<span class="vh-bar" aria-hidden="true"><i></i></span></div>'
            f'<div class="vh-st"><div class="vh-l"><div class="vh-ps">{"".join(panels)}</div>'
            '<div class="vh-nav"><button type="button" class="vh-pv" aria-label="Previous step" disabled>' + chev("M10 3.5L5.5 8l4.5 4.5") + '</button>'
            '<button type="button" class="vh-nx" aria-label="Next step">' + chev("M6 3.5L10.5 8 6 12.5") + '</button>'
            '<button type="button" class="vh-pl" aria-label="Pause" hidden><svg viewBox="0 0 16 16" aria-hidden="true"><path class="ps" d="M5.5 3.5v9M10.5 3.5v9"/>'
            '<path class="pl" d="M5 3.2v9.6L12.6 8z"/></svg></button></div></div>'
            '<aside class="vh-rec" aria-label="Emily’s record"><div class="vj-card">'
            '<div class="vj-hd"><img src="/img/faces/f-04.webp" alt="" width="44" height="44" loading="lazy" decoding="async">'
            '<p><b>Emily Carter</b><span>New patient, headaches, Aetna</span></p></div>'
            f'<p class="vj-st"><span class="vj-lv">{_A_MARK}</span><span class="vj-sx">{status}</span></p>'
            f'<p class="vj-earl" hidden>{_CHK}<span></span></p><ul class="vj-rl">{rows}</ul><p class="vj-ft"><span>Every row filled in by Arrow</span><span class="vj-more" hidden></span></p></div></aside></div></div>'
            '</div></div></section>')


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



# Founder line near the close (Dec 11, from the August Health review). Set FOUNDER_LINE to one true sentence about who
# builds Arrow, e.g. "Built by <who> and <who>". Nothing renders until it is set.
FOUNDER_LINE = None
FOUNDER_LINK = ("Our story", "/company")

def founder_band():
    if not FOUNDER_LINE:
        return ""
    t, href = FOUNDER_LINK
    return (f'<section class="fd" aria-label="Who builds Arrow"><div class="fd-w"><p class="fd-t">{E(FOUNDER_LINE)}</p>'
            f'<a class="hq-link" href="{href}">{E(t)}{ARROW}</a></div></section>')


# Dec 14, Yaniv: "on home page, should just be the window of the platform that zooms in and is a video to click play,
# then that turns into 4 sections EMR-RCM-CRM-Practice Ops/Finance (which uses real screenshots), then you can scroll
# through the whole platform". Modelled on the pattern Yaniv pointed to (ona.health): a centred headline that blurs away
# as the app window rises and grows to fill the screen, an iPhone over its corner and one big round play button.
# Once the window fills the screen, a segmented control for the four sections appears above it and the scroll steps
# through every screen of each section (real captures from the app). Tapping a section or a screen name jumps to it.
# Narrow screens, short windows and reduced motion get the same parts unpinned: the window with the film, then the
# segmented control and tap-to-switch screens, with no zoom.
PT_SECTIONS = [
    ("EMR", "emr", [
        ("Charts", "A summary, next steps, vitals with trends and coded diagnoses on one patient record.", "patient"),
        ("AI scribe", "The note drafts while you talk. You confirm each item and sign.", "visit"),
        ("Lab results", "Results arrive with abnormal values flagged, ready for your review.", "results"),
    ]),
    ("RCM", "rcm", [
        ("Claims", "Claims checked and submitted from the signed note, with a fix drafted for every denial.", "rcm"),
        ("Payments", "Card payments, memberships and packages, with each member's next charge.", "members"),
    ]),
    ("CRM", "crm", [
        ("Inbox and AI receptionist", "Calls, texts, WhatsApp, email and secure messages in one inbox.", "inbox"),
        ("Campaigns", "Recalls, win-backs and review requests, each tied to the visits it books.", "crm"),
    ]),
    ("Practice Ops & Finance", "ops", [
        ("Scheduling", "Staff, AI agents and online booking fill one calendar.", "schedule"),
        ("Finance", "Bank accounts, payroll, card spend and bills next to the revenue that pays for them.", "finance"),
        ("Owner view", "Revenue, margin and collections, one question at a time.", "owner"),
    ]),
]


# Dec 18, Yaniv: "Get rid of the videos for now ... go back to scroll down and into the platform, but don't give me all
# overwhelming screens ... just make it the home page EMR + RCM + CRM for now then let people keep scrolling into the
# website." The hero scrolls into one app window with three screens, one per part of the platform, and no film or phone.
PT_HOME = [
    ("EMR", "emr", [("Patient record", "Charts, the AI scribe and lab results on one record for each patient.", "patient")]),
    ("RCM", "rcm", [("Claims and payments", "Claims are checked and sent from the signed note, and Arrow drafts a fix for every denial.", "rcm")]),
    ("CRM", "crm", [("Inbox and AI receptionist", "Calls, texts and email arrive in one inbox, and the AI receptionist answers the phone.", "inbox")]),
]


# Dec 18 (later), Yaniv: "combine that and the next screen so it's like you go down and scroll straight into EMR, RCM,
# and CRM sections". The home hero zooms into one screen (Today, with the iPhone beside it) and then the page carries on
# straight into the EMR, RCM and CRM sections (home2.layers), which show each part with its own screen.
PT_SOLO = [("Arrow", "today", [("Today", "The day at a glance: who is in, what needs you, and what Arrow has drafted.", "today")])]


# Where the film is, second by second, and the phone screen that matches it (patient chart, inbox, today, the visit and
# scribe, lab results, claims, then the morning briefing).
PT_FILM_PHONE = [(0, "patient"), (6, "inbox"), (12, "today"), (16, "visit"), (24, "results"), (28, "rcm"), (42, "today")]

# Dec 14, Yaniv: "too much text in that subheader". One short line under the headline.
# Dec 15, Yaniv (full-stack messaging): the short line names the stack it replaces.
PT_SUB = "One AI-native platform in place of your outdated EHR and everything bolted onto it."



def platform_hero(sections=None, with_film=False, with_phone=False, sub=None, see_pricing=True, solo=False):
    sections = sections or PT_HOME
    h1, _ = HZ_HEAD
    flat = [(si, name, line, scr) for si, (_, _, items) in enumerate(sections) for name, line, scr in items]
    n = len(flat)
    v = f"/img/video/arrow-tour"
    hi_src = f'<source src="{v}-2880.mp4?v={FILM_V}" type="video/mp4" media="{FILM_HI}">'
    play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>'
    film_html = (f'<div class="pt-film on" data-pt-film><video muted playsinline preload="metadata" poster="{v}-poster.webp?v={FILM_V}" '
                 f'width="1920" height="1214" aria-label="{E(FILM_LABEL)}">{hi_src}'
                 f'<source src="{v}-1080.mp4?v={FILM_V}" type="video/mp4" media="(min-width: 700px)"><source src="{v}-720.mp4?v={FILM_V}" type="video/mp4"></video>'
                 f'<button type="button" class="pt-play" data-pt-play aria-label="Play the one-minute product tour, with sound">{play}</button></div>')
    screens = "".join(
        f'<div class="pt-s" data-i="{j}">{screen_img(scr, "web", "(max-width: 900px) 100vw, 1240px", eager=j == 0 and not with_film)}</div>'
        for j, (_, _, _, scr) in enumerate(flat))
    # Dec 15, Yaniv: "iphone needs to update in the video too". While the film runs, the iPhone follows it: each cue is
    # the second the film reaches a part of the app, and the phone shows that same screen.
    phones = ("".join(f'<div class="pt-m pt-mf{" on" if k == 0 else ""}" data-f="{scr}">'
                      f'{screen_img(scr, "mh", "(max-width: 900px) 22vw, 260px", eager=k == 0)}</div>'
                      for k, scr in enumerate(dict.fromkeys(scr for _, scr in PT_FILM_PHONE)))
              + "".join(f'<div class="pt-m" data-i="{j}">{screen_img(scr, "mh", "(max-width: 900px) 22vw, 260px")}</div>'
                        for j, (_, _, _, scr) in enumerate(flat)))
    # Dec 14 (later), Yaniv: "For post-demo flip through should have same side bar as before" and "still want that list of
    # features on the home page". The four sections are the groups of a sidebar left of the window, like the old module
    # tour, with every feature listed under its group. The chosen one opens to its line; tapping any jumps to its screen.
    groups = ""
    for si, (label, _, items) in enumerate(sections):
        lis = "".join(f'<li><button type="button" class="pt-c" data-i="{j}" data-sec="{si}" aria-pressed="false"><b>{E(name)}</b><span>{E(line)}</span></button></li>'
                      for j, (s2, name, line, _) in enumerate(flat) if s2 == si)
        groups += f'<li class="pt-g"><p class="pt-gh">{E(label)}</p><ol>{lis}</ol></li>'
    # Dec 17, Yaniv (Ona's hero as the reference: "their opening image is compelling"; "make it just book demo or see
    # pricing"): the headline and the window sit on one rounded Arrow-blue panel, with Book a demo and See pricing (the
    # calculator further down the page) as the only two buttons, and a short trust row under them.
    return f"""<section class="pt" data-pt{" data-pt-solo" if solo else ""} data-cues="{",".join(f"{t}:{scr}" for t, scr in PT_FILM_PHONE) if with_film else ""}" style="--n:{n}" aria-label="Arrow, the whole platform"><div class="pt-pin">
<div class="pt-copy"><p class="pt-cat">{E(HZ_FOR)}</p><h1 class="pt-h1">{E(h1).replace(", and ", ",<br class=\"pt-br\"> and ", 1)}</h1>
<p class="pt-sub">{E(sub or PT_SUB)}</p>
<p class="pt-btn"><a class="fb pt-go" href="/demo">Book a demo{ARROW}</a>{'<a class="fb pt-see" href="#pricing">See pricing</a>' if see_pricing else ""}</p>
<ul class="pt-trust"><li>HIPAA compliant</li><li>Free data migration</li><li>A signed BAA</li></ul></div>
<div class="pt-dev"><div class="pt-win"><div class="pt-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>
<div class="pt-scr">{screens}{film_html if with_film else ""}</div></div>
{f'<div class="pt-ph" aria-hidden="true"><div class="pt-pf">{phones}</div></div>' if with_phone else ""}</div>
{"" if solo else '<p class="pt-cap" aria-hidden="true"><b></b><span></span></p>'}
<nav class="pt-side" aria-label="Arrow's platform"><ol class="pt-gs">{groups}</ol></nav>
</div></section>"""


# Dec 19, Yaniv: "the home page dashboard you scroll through doesnt have that zoom scroll into and scroll out of, looks
# weird on mobile" and "a carousel you can swipe through left to right to see the EMR as the main piece, CRM and rcm and
# ai ops/admin to left and right of it". The hero is a row of four app screens that snaps card by card. EMR opens in the
# middle with CRM peeking on the left and RCM on the right. Tabs above the row move it on a computer, and phones and
# iPads swipe it. Nothing moves on its own. Phones get the app's own phone layout for each card.
HC_CARDS = [
    ("crm", "CRM", "Calls, texts and email in one inbox, and an AI receptionist that answers the phone.", "inbox"),
    ("emr", "EMR", "The AI scribe drafts the note while you talk, and nothing is filed until you sign it.", "visit"),
    ("rcm", "RCM", "Claims go out from the signed note, and Arrow drafts the fix for every denial.", "rcm"),
    ("ops", "AI Ops", "Each morning Arrow ranks what needs you and drafts the work for your team.", "today"),
]
HC_START = 1


def carousel_hero(sub=None):
    from devices import KIND, SHOTS_V
    h1, _ = HZ_HEAD
    mw, mh, mws = KIND["mob"]
    cards, tabs = "", ""
    for i, (key, label, line, scr) in enumerate(HC_CARDS):
        mob = ", ".join(f"/img/app/{scr}-mob-{x}.webp?v={SHOTS_V} {x}w" for x in mws)
        pic = (f'<picture><source media="(max-width: 600px)" srcset="{mob}" sizes="80vw" width="{mw}" height="{mh}">'
               f'{screen_img(scr, "web", "(max-width: 1100px) 84vw, 1040px", eager=i == HC_START)}</picture>')
        cards += (f'<li class="hcar-c" id="hcar-{key}" data-i="{i}" aria-roledescription="slide" aria-label="{E(label)}, {i + 1} of {len(HC_CARDS)}">'
                  f'<p class="hcar-t"><b>{E(label)}</b> {E(line)}</p>'
                  f'<div class="hcar-w"><div class="hcar-bar" aria-hidden="true"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>{pic}</div></li>')
        tabs += (f'<button type="button" class="hcar-tab" data-i="{i}" aria-controls="hcar-{key}"'
                 + (' aria-current="true"' if i == HC_START else '') + f'>{E(label)}</button>')
    return f"""<section class="hcar" data-hcar data-start="{HC_START}" aria-label="Arrow, the whole platform">
<div class="pt-copy"><p class="pt-cat">{E(HZ_FOR)}</p><h1 class="pt-h1">{E(h1).replace(", and ", ",<br class=\"pt-br\"> and ", 1)}</h1>
<p class="pt-sub">{E(sub or PT_SUB)}</p>
<p class="pt-btn"><a class="fb pt-go" href="/demo">Book a demo{ARROW}</a><a class="hcar-see" href="#pricing">See pricing{ARROW}</a></p>
<ul class="pt-trust"><li>HIPAA compliant</li><li>Free data migration</li><li>A signed BAA</li></ul></div>
<div class="hcar-tabs" role="group" aria-label="Parts of Arrow">{tabs}</div>
<ul class="hcar-row" tabindex="0" aria-label="Arrow's EMR, CRM, RCM and AI Ops. Swipe or use the buttons above to move between them.">{cards}</ul>
</section>"""
