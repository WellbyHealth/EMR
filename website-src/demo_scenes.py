"""Home "With Arrow" demo: four pinned scenes. Each one shows a real Arrow app screen in the middle while the jobs
Arrow did pop in around it, then a cursor presses one action on the screen and its result card lands.
Names, numbers and claims match the sample practice in the app screens (Maple Family Health), so a card never
says something the screen behind it contradicts. Kept apart from the hero (one patient's day: booking call, scribe
note, claim sent, Tap to Pay, owner brief): these scenes are the inbox, denials, win-backs and Ask Anna."""
from html import escape as E
from devices import screen_img, KIND, SHOTS_V
from lp import si, ARROW

def _c(label, body, tone="ok", ai=True, cls=""):
    mark = f'<em class="ds-ai">{si("spark")}Arrow</em>' if ai else ""
    return (f'<div class="ds-c {cls}"><p class="ds-l t-{tone}"><span></span>{label}{mark}</p>{body}</div>')

def _who(ini, name, meta):
    return f'<div class="ds-who"><span class="ds-av">{ini}</span><p><b>{name}</b><small>{meta}</small></p></div>'

def _dl(*rows):
    return '<dl class="ds-dl">' + "".join(f"<dt>{a}</dt><dd>{b}</dd>" for a, b in rows) + "</dl>"

def _btn(*b):
    return '<div class="ds-b">' + "".join(f'<span class="{"go" if i == len(b) - 1 else "gh"}">{t}</span>' for i, t in enumerate(b)) + "</div>"

# (tab, headline, sub, screen, cursor target "x,y" in % of the window, button label pressed,
#  [(x%, y%, width%, card)] around the window; the last card is the result of the click)
SCENES = [
    ("Inbox", "Your inbox, sorted before you open it.", "Arrow reads texts, calls, voicemail and secure messages, routes each one and drafts the reply. Your team checks it and sends.",
     "inbox", "76.8,81.5", "Draft reply", [
        (0, 6, 24, _c("Refill ready to sign", _who("WT", "Whitney Thibodeaux", "Secure message · Rx refill")
                     + _dl(("Medication", "Lisinopril <b>10 mg</b> · 90 days"), ("Last BP", "128/80 · Nov 12")) + _btn("Review", "Sign"))),
        (0, 55, 24, _c("Reschedule ready", _who("FB", "Farah Bauer", "Voicemail · 0:38")
                      + '<p class="ds-q">“Hi, this is Farah, I need to move my Thursday appointment…”</p>'
                      + '<p class="ds-sm"><b>Thu 3:40 PM</b> held. Confirm to move it and text her.</p>')),
        (76, 2, 23, _c("Message routed", _who("GH", "Gwen Hargrove", "Secure message · Results question")
                      + '<p class="ds-sm">Sent to <b>Dr. Sarah Lee</b> with her CMP attached. Due today.</p>', tone="warn")),
        (77, 52, 23, _c("Reply drafted", _who("JR", "Josephine Rossi", "WhatsApp · Travel visit")
                       + '<p class="ds-bub">Hi Josephine, we have Dec 4 at 9:50 AM with Dr. Lee. Want it?</p>' + _btn("Edit", "Send"), cls="res")),
     ]),
    ("Billing", "Every denial comes with its fix.", "Arrow reads each denial and drafts the appeal or rebill. Your biller reviews it and sends.",
     "rcm", "93.5,11.2", "Submit all ready (2)", [
        (0, 8, 24, _c("Appeal drafted", _who("IW", "Ingrid Wojcik", "CLM-2468 · Medicare Part B")
                     + _dl(("Denial", '<span class="tg c-bad">CO-50</span> Not medically necessary'), ("Fix", "Clinical notes + guideline citation")))),
        (0, 56, 24, _c("Secondary payer found", _who("PB", "Priya Brooks", "CLM-2592 · Medicare Part B")
                      + '<p class="ds-sm"><span class="tg c-bad">CO-22</span> Rebill to secondary ready · <b>$168</b></p>')),
        (76, 30, 23, _c("Prior auth drafted", _who("OM", "Omar Murphy", "CLM-2400 · UnitedHealthcare")
                       + '<p class="ds-sm">Request drafted from chart excerpts for the doctor to approve.</p>', tone="warn")),
        (77, 63, 23, _c("2 clean claims sent", '<p class="ds-n">$355</p><p class="ds-sm">Scrubbed, no errors. Tracked to paid on the billing board.</p>', cls="res")),
     ]),
    ("Growth", "Patients come back on their own.", "Arrow finds who is overdue and drafts the outreach. You approve it and see what it books.",
     "crm", "94.5,11.2", "New campaign", [
        (0, 6, 24, _c("Campaign sent", '<p class="ds-t">Overdue annual wellness</p>'
                     + _dl(("Reached", "27 patients"), ("Booked", "5 visits"), ("Revenue", "<b>$1,257</b>")))),
        (0, 54, 24, _c("Voice agent bookings", '<p class="ds-n">61</p><p class="ds-sm">Visits booked by phone in the past and next 14 days, on the same calendar.</p>')),
        (76, 30, 23, _c("Recall ready to send", '<p class="ds-t">Diabetes, no A1c in 6 months</p><p class="ds-sm">137 patients · Text and email · Consent checked</p>', tone="warn")),
        (77, 62, 23, _c("Campaign drafted", _who("3", "Lapsed: no visit in 6+ months", "3 patients · Text")
                       + '<p class="ds-bub">Hi {first name}, it has been a while. Book your check-up with Dr. Lee here.</p>'
                       + '<p class="ds-sm">About <b>$566</b> in visits</p>', cls="res")),
     ]),
    ("Ask Anna", "Ask your practice anything.", "Anna answers from the chart, claims, schedule and bank feed, then turns the answer into a task for your team.",
     "ask", "78.5,82", "Who's on today's schedule?", [
        (0, 6, 24, _c("Answered", '<p class="ds-me">What did we collect this week, and how?</p>'
                     + _dl(("Last 7 days", "<b>$32,856</b>"), ("Today", "$1,797"), ("Open A/R", "$4,709")))),
        (0, 56, 24, _c("Task created", _who("YO", "Yolanda Okafor", "Urgent · chest tightness")
                      + '<p class="ds-sm">Call back assigned to <b>Nursing</b>, due in 30 min.</p>', tone="warn")),
        (76, 4, 23, _c("Answered", '<p class="ds-me">Which patients are lapsed and worth re-engaging?</p>'
                      + '<p class="ds-sm">3 patients, about $566 in visits. Win-back texts drafted.</p>')),
        (77, 52, 23, _c("Today at a glance", _dl(("Visits", "38 · 10 done"), ("In the clinic", "5 now"), ("Needs you", "9 open")), cls="res")),
     ]),
]

CURSOR = ('<svg class="ds-cur" viewBox="0 0 28 28" aria-hidden="true"><path d="M5 3l17 9.2-7.4 1.9L11 21z" fill="#1A2035" stroke="#fff" '
          'stroke-width="1.6" stroke-linejoin="round"/></svg>')

def _shot(name, i):
    w, h, ws = KIND["web"]
    mw, mh, mws = KIND["mob"]
    srcset = ", ".join(f"/img/app/{name}-web-{x}.webp?v={SHOTS_V} {x}w" for x in ws)
    msrc = ", ".join(f"/img/app/{name}-mob-{x}.webp?v={SHOTS_V} {x}w" for x in mws)
    return (f'<picture><source media="(max-width: 760px)" srcset="{msrc}" sizes="80vw" width="{mw}" height="{mh}">'
            f'{screen_img(name, "web", "(max-width: 1200px) 60vw, 820px")}</picture>')

def section():
    n = len(SCENES)
    tabs = "".join(f'<li><button type="button" data-go="{i}" aria-label="Scene {i + 1}: {E(t)}"><span>{E(t)}</span></button></li>'
                   for i, (t, *_rest) in enumerate(SCENES))
    scenes = ""
    for i, (tab, h, sub, shot, tgt, press, cards) in enumerate(SCENES):
        tx, ty = tgt.split(",")
        cs = "".join(f'<div class="ds-p" style="--x:{x};--y:{y};--w:{w};--k:{k}">{c}</div>' for k, (x, y, w, c) in enumerate(cards))
        scenes += (f'<article class="ds-s{" on" if i == 0 else ""}" data-i="{i}" aria-label="{E(tab)}">'
                   f'<header class="ds-h"><p class="ds-ey">{i + 1:02d} · {E(tab)}</p><h2>{E(h)}</h2><p>{E(sub)}</p></header>'
                   f'<div class="ds-st"><div class="ds-win">{_shot(shot, i)}'
                   f'</div><div class="ds-ov" aria-hidden="true"><span class="ds-hot" style="--tx:{tx};--ty:{ty}"><i></i></span>'
                   f'<span class="ds-cw{" lft" if float(tx) > 60 else ""}" style="--tx:{tx};--ty:{ty}">{CURSOR}<em>{E(press)}</em></span></div>'
                   f'<div class="ds-cards">{cs}</div></div></article>')
    return f'''<section class="lp ds" id="with-arrow" data-ds style="--n:{n}"><div class="ds-track"><div class="ds-pin">
<div class="ds-top"><p class="eyebrow">With Arrow · you do the medicine, Arrow handles the admin</p>
<ol class="ds-tabs" aria-label="Demo scenes">{tabs}</ol></div>
<div class="ds-scenes">{scenes}</div>
<p class="ds-foot"><a class="fb fb-white" href="/platform">See every feature{ARROW}</a><small>Sample practice and data. Every action shown is in the app today.</small></p>
</div></div></section>'''
