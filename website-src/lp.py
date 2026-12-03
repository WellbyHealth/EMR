"""Home page, rebuilt on one framed column (see /mnt/project-files/lupa-study/SPEC.md for the study).
Every section sits in .frame (1248px, hairline edges); one heading scale; one easing; no scroll-jacking.
Sample data follows the app: Rafael Nakamura's diabetes follow-up with Dr. Sarah Lee at Maple Family Health.
Patient messages are scheduling only."""
import html
from devices import screen_img
from brand import word_svg

E = html.escape

def win(name, sizes="(max-width: 900px) 94vw, 820px"):
    return f'<div class="hf-win"><div class="hf-bar"><i></i><i></i><i></i><span>app.ariya.health</span></div>{screen_img(name, "web", sizes)}</div>'

def mwin(name):
    return f'<div class="hf-mwin">{screen_img(name, "mob", "(max-width: 700px) 62vw, 260px")}</div>'

def card(label, body, x, y, w, tone="ok", foot=""):
    return (f'<div class="hc" style="--x:{x}%;--y:{y}%;--w:{w}px"><i class="k k1"></i><i class="k k2"></i><i class="k k3"></i><i class="k k4"></i>'
            f'<p class="hc-l {tone}"><span></span>{label}</p>{body}{foot}</div>')

def btns(*b):
    return '<div class="hc-b">' + "".join(f'<span class="{"go" if i == len(b) - 1 else "gh"}">{t}</span>' for i, t in enumerate(b)) + '</div>'

CHAPTERS = [
    ("The note writes itself while you talk", "visit", [
        card("Listening · 0:11", '<p class="hc-q">“How have you been feeling since we adjusted the metformin?”</p><p class="hc-q a">“Sugars are better. I’m just tired in the afternoons.”</p>', 2, 18, 250, "rec"),
        card("Note drafted · SOAP", '<p class="hc-t">Assessment</p><p class="hc-s">Type 2 diabetes without complications (E11.9), improving. Fatigue (R53.83).</p>', 77, 56, 240),
    ]),
    ("Then the admin is done for you to confirm", "visit", [
        card("2 observations captured", '<div class="hc-p"><span>BP <b>134/84</b></span><span>A1c <b>7.1%</b></span></div>', 1, 8, 230, foot=btns("Accept all")),
        card("2 risks flagged", '<p class="hc-t">Diabetic eye exam due</p><p class="hc-s">Suggested: retinal exam referral, urine microalbumin</p>', 0, 40, 236, "warn", btns("Dismiss", "Add to orders")),
        card("Charge added to the claim", '<p class="hc-t"><code>99214</code> Office visit, established</p><p class="hc-s q">“Good to see you again. How have you been feeling since we adjusted the metformin?”</p>', 2, 72, 250, foot=btns("Apply to claim")),
        card("Booking text ready", '<div class="hc-sms">Hi Rafael, Dr. Lee would like to see you in 3 months. Tap to pick a time.</div>', 78, 10, 236, foot=btns("Skip", "Send")),
        card("3 lab orders queued", '<p class="hc-s">CBC · TSH · Vitamin B12<br>Sent when you sign the note.</p>', 80, 44, 220),
        card("Note ready to sign", '<p class="hc-s">Dr. Sarah Lee · Chronic care follow-up</p>', 79, 74, 230, foot=btns("Review and sign")),
    ]),
    ("Claims go out from the signed note", "rcm", [
        card("Claim scrubbed", '<p class="hc-s">Rafael Nakamura · Aetna Choice<br>99214 · E11.9 · R53.83 · 0 errors</p>', 1, 14, 236, foot=btns("Submit")),
        card("Denial fix drafted", '<p class="hc-t">CO-50 · Cigna Open Access</p><p class="hc-s">Appeal letter written from the chart. Your biller reviews it.</p>', 79, 22, 240, "warn", btns("Review")),
        card("ERA posted", '<p class="hc-s">$168.00 matched to the visit on Dec 3</p>', 2, 66, 220),
    ]),
    ("Every patient message lands in one inbox", "inbox", [
        card("Voicemail transcribed", '<p class="hc-s q">“Hi, this is calling to move my Thursday appointment. Any afternoon next week works.”</p>', 0, 16, 250),
        card("2 afternoon slots found", '<div class="hc-p"><span>Tue <b>2:30 pm</b></span><span>Wed <b>3:15 pm</b></span></div>', 79, 18, 220, foot=btns("Text options")),
        card("Rebooked", '<p class="hc-s">Farah Bauer · Tue Dec 8, 2:30 pm<br>Confirmation text sent</p>', 80, 62, 220),
    ]),
    ("And you see the whole practice at a glance", "owner", [
        card("Collected today", '<p class="hc-n">$5,771</p><p class="hc-s">$33,757 in the last 7 days</p>', 1, 14, 210),
        card("Clean claim rate", '<p class="hc-n">91%</p><p class="hc-s">$4,106 still in A/R</p>', 80, 16, 200),
        card("Booked by AI agents", '<p class="hc-n">179</p><p class="hc-s">By voice, chat and partner AI in 14 days</p>', 2, 64, 220),
    ]),
]

def hero(headline):
    chs = ""
    for i, (cap, shot, cards) in enumerate(CHAPTERS):
        chs += (f'<div class="hf-ch{" on" if i == 1 else ""}" data-i="{i}"><p class="hf-cap">{E(cap)}</p>'
                f'<div class="hf-scene">{win(shot)}{mwin(shot)}<div class="hf-cards">{"".join(cards)}</div></div></div>')
    tabs = "".join(f'<button type="button" class="hf-tab{" on" if i == 1 else ""}" data-i="{i}"><span>{E(t)}</span><i></i></button>'
                   for i, t in enumerate(["Scribe", "Agents", "Billing", "Inbox", "Owner view"]))
    lines = "".join(f'<span class="ln" style="--i:{i}">{E(l)}</span>' for i, l in enumerate(headline))
    return f'''<section class="lp lp-hero"><div class="sky" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="frame">
<div class="lp-hc"><h1 class="lp-h1">{lines}</h1>
<p class="lp-sub rise">ARIYA is practice software for independent clinics: the chart, the inbox and the billing office in one system.</p>
<p class="rise"><a class="lbtn" href="/demo">Book a demo<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></a></p></div>
<div class="hf" data-hf aria-label="ARIYA product tour"><div class="hf-stage">{chs}</div><div class="hf-tabs" role="group" aria-label="Chapters">{tabs}</div></div>
</div></section>'''

def oldway(mess_html):
    lead = ["Ask a front desk how many systems they open before 9 am.",
            "The schedule is in one place, the chart in another and the claims portal in a third.",
            "Every handoff between them is someone retyping a name, a code or a date."]
    words, n = "", 0
    for para in lead:
        ws = para.split()
        words += "<p>" + " ".join(f'<span style="--i:{n + k}">{E(w)}</span>' for k, w in enumerate(ws)) + "</p>"
        n += len(ws)
    body = mess_html[mess_html.index('<div class="cl"'):mess_html.rindex('</div></div></section>')] + "</div>"
    return f'''<section class="lp lp-old"><div class="frame">
<div class="lp-scrub" data-scrub style="--n:{n}">{words}</div>
<div class="lp-head c late"><p class="eyebrow">The old way</p><h2>From chaos to control.</h2></div>
<div class="lp-mess late">{body}</div>
</div></section>'''

def newway(pg):
    h = '''<div class="lp-head"><p class="eyebrow">The new way</p><h2>Meet ARIYA, one system for the whole practice. <span class="mute">The note, the messages, the claim and the bank deposit share one patient record.</span></h2></div>'''
    return f'<section class="lp lp-new"><div class="frame">{pg(head=h, sec="lp-pg", note=False)}</div></section>'

TYPES = [("Primary care", "Chronic care visits, refills and care gaps on one chart.", "/specialties/primary-care", "visit"),
         ("Pediatrics", "Well visits, vaccine schedules and parent messages.", "/specialties/pediatrics", "schedule"),
         ("Dermatology", "Procedures, photos and biopsy results in one place.", "/specialties/dermatology", "chart"),
         ("Behavioral health", "Recurring sessions, telehealth and a quiet inbox.", "/specialties/behavioral-health", "inbox"),
         ("Med spa", "Packages, memberships and products from the chart.", "/specialties/med-spa", "pharmacy"),
         ("Multi-location groups", "Every location's revenue and schedule side by side.", "/platform/ops-finance", "owner")]

ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'

def types(n_spec):
    cards = "".join(f'<a class="ty" href="{u}"><div class="ty-m"><div class="ty-i">{screen_img(s, "web", "(max-width: 760px) 90vw, 400px")}</div></div><h3>{E(t)}{ARROW}</h3><p>{E(d)}</p></a>' for t, d, u, s in TYPES)
    return f'''<section class="lp lp-types"><div class="frame">
<div class="lp-head split"><h2>Set up for the way your practice works.</h2><a class="lnk" href="/specialties">All {n_spec} specialties{ARROW}</a></div>
<div class="ty-g">{cards}</div></div></section>'''

def migr():
    rows = [("Export", "Charts, balances, appointments and documents from your current system"), ("Map", "Templates, fee schedules and payer settings matched to yours"),
            ("Check", "Your team spot-checks patients side by side before go-live"), ("Go live", "Training for each role, then one login for everyone")]
    li = "".join(f'<li><b>{i+1}</b><div><p class="t">{E(a)}</p><p class="s">{E(b)}</p></div></li>' for i, (a, b) in enumerate(rows))
    return f'<div class="mg"><p class="mg-h">Data migration · Maple Family Health</p><ol>{li}</ol><p class="mg-f">Done by the ARIYA team, at no charge</p></div>'

REASONS = [
    ("one", "One chart for everything", "Visits, messages, results and payments land on the same patient record.", "chart",
     [("Results where you chart", "Abnormal values flagged and filed to the right visit.", "results"), ("A schedule that fills itself", "Staff and AI agents book into the same calendar.", "schedule")]),
    ("ai", "AI that does the admin", "The scribe drafts the note and lines up orders, codes and follow-ups for you to confirm.", "visit",
     [("Ask your practice anything", "Questions across charts, claims and money, answered with sources.", "ask"), ("Replies drafted in the inbox", "Scheduling texts go out after one tap.", "inbox")]),
    ("paid", "Gets you paid", "Claims are built from the signed note and scrubbed before they leave.", "rcm",
     [("Denials with fixes ready", "Each denial comes with the appeal or correction drafted.", "rcm"), ("Money in and out", "Deposits, payroll and vendor bills next to revenue.", "finance")]),
    ("switch", "Easy to switch to", "We move your data and train your team before you see a patient on ARIYA.", None,
     [("Your history comes with you", "Past visits, documents and balances arrive before go-live.", None), ("Training for each role", "Front desk, providers and billing each learn their own day.", None)]),
]

def why():
    lst = "".join(f'<li><a href="#why-{k}" data-k="{k}">{E(t)}</a></li>' for k, t, *_ in REASONS)
    body = ""
    for k, t, d, shot, subs in REASONS:
        media = f'<div class="wy-m">{screen_img(shot, "web", "(max-width: 900px) 92vw, 800px")}</div>' if shot else f'<div class="wy-m wy-mg">{migr()}</div>'
        sc = ""
        for st, sd, ss in subs:
            v = f'<div class="wy-sv">{screen_img(ss, "web", "(max-width: 900px) 92vw, 400px")}</div>' if ss else ""
            sc += f'<div class="wy-sc"><h4>{E(st)}</h4><p>{E(sd)}</p>{v}</div>'
        body += f'<article class="wy-r" id="why-{k}" data-k="{k}"><div class="wy-c"><h3>{E(t)}</h3><p>{E(d)}</p></div>{media}<div class="wy-subs">{sc}</div></article>'
    return f'''<section class="lp lp-why" data-dark><div class="frame">
<div class="lp-head"><h2>Why practices choose ARIYA</h2></div>
<div class="wy"><nav class="wy-l" aria-label="Reasons"><ul>{lst}</ul></nav><div class="wy-b">{body}</div></div>
</div></section>'''

def close(h="Run tomorrow's clinic day on ARIYA."):
    return f'''<section class="lp lp-close"><div class="frame"><h2>{E(h)}</h2>
<p class="lp-close-s">See it on your own schedule, payers and templates in a live walkthrough.</p>
<p><a class="lbtn ol" href="/demo">Book a demo{ARROW}</a></p></div></section>'''

def home(pgrid, mess_html, n_spec):
    return (hero(["Finish the note", "before the patient leaves."]) + oldway(mess_html) + newway(pgrid) + types(n_spec) + why() + close())
