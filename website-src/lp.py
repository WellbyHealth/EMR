"""Home page, rebuilt on one framed column (see /mnt/project-files/lupa-study/SPEC.md for the study).
Every section sits in .frame (1248px, hairline edges); one heading scale; one easing; no scroll-jacking.
Sample data follows the app: Rafael Nakamura's diabetes follow-up with Dr. Sarah Lee at Maple Family Health.
Patient messages are scheduling only."""
import html
from devices import screen_img
from brand import word_svg

E = html.escape

def win(name, live="", sizes="(max-width: 900px) 94vw, 820px"):
    return f'<div class="hf-win"><div class="hf-bar"><i></i><i></i><i></i><span>app.ariya.health</span></div><div class="hf-sc">{screen_img(name, "web", sizes)}{live}</div></div>'

def mwin(name):
    return f'<div class="hf-mwin">{screen_img(name, "mob", "(max-width: 700px) 62vw, 260px")}</div>'

def card(done, work, body, side, tone="ok", foot=""):
    """A result card. It arrives in a working state (present tense, grey pulsing dot, skeleton bars)
    and resolves about 1.2s later to what was done (past tense, green dot). side is "l" or "r"."""
    w = (f'<div class="hc-w" aria-hidden="true"><p class="hc-l t-wk"><span></span>{work}</p><i class="sk"></i><i class="sk s2"></i></div>' if work else "")
    return (f'<div class="hc {side}{"" if work else " now"}"><i class="k k1"></i><i class="k k2"></i><i class="k k3"></i><i class="k k4"></i>{w}'
            f'<div class="hc-r"><p class="hc-l t-{tone}"><span></span>{done}</p>{body}{foot}</div></div>')

def btns(*b):
    return '<div class="hc-b">' + "".join(f'<span class="{"go" if i == len(b) - 1 else "gh"}">{t}</span>' for i, t in enumerate(b)) + '</div>'

def typed(text, base=0):
    """words that type in one after another once their card is on screen"""
    return " ".join(f'<span style="--w:{base + i}">{w}</span>' for i, w in enumerate(text.split()))

def caret_lines(lines):
    out, n = "", 0
    for h, t in lines:
        out += f'<p><b>{h}</b> {typed(t, n)}</p>'
        n += len(t.split()) + 2
    return out

IC = {  # small stroke icons for the app bar in the film
    "cal": '<path d="M3 5h14v12H3zM3 8.5h14M7 3v3.5M13 3v3.5"/>',
    "doc": '<path d="M5 2.5h7l3 3v12H5zM8 9h5M8 12h5M8 15h3"/>',
    "ppl": '<circle cx="8" cy="7" r="3"/><path d="M2.5 17c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5M13.5 4.5a3 3 0 0 1 0 5.5M15.5 12.8c1.2.6 2 1.9 2.3 4.2"/>',
    "msg": '<path d="M3 4h14v9.5H8l-4 3.5v-3.5H3z"/>',
    "grid": '<path d="M3 3h5.5v5.5H3zM11.5 3H17v5.5h-5.5zM3 11.5h5.5V17H3zM11.5 11.5H17V17h-5.5z"/>',
    "bell": '<path d="M5 14V9a5 5 0 0 1 10 0v5l1.5 2h-13zM8.5 18h3"/>',
}
def ic(n, on=False):
    return f'<i class="ni{" on" if on else ""}"><svg viewBox="0 0 20 20" aria-hidden="true">{IC[n]}</svg></i>'

APPBAR = ('<div class="nw-bar"><span class="nw-logo">a</span><span class="nw-org"><b>Maple Family Health</b><small>Primary care</small></span>'
          '<span class="nw-ics">' + ic("cal") + ic("doc", True) + ic("ppl") + ic("msg") + ic("grid") + '</span>'
          '<span class="nw-r">' + ic("bell") + '<span class="nw-av">SL</span></span></div>')

NOTE = [("Subjective", "<b>History:</b> Follow-up for type 2 diabetes after a metformin adjustment. Fasting glucose mostly in the 120s. Tired in the afternoons."),
        ("Objective", None),
        ("Assessment", "Type 2 diabetes without complications (E11.9), improving. Fatigue (R53.83)."),
        ("Plan", "CBC, TSH and vitamin B12 today. Retinal exam referral. Follow-up in 3 months.")]
VITALS = [("Blood pressure", "134/84 mmHg"), ("A1c", "7.1% (was 7.8%)"), ("Weight", "82.4 kg"), ("Pulse", "72 bpm")]

def note_win(typing):
    """the visit note as live UI, so it can write itself on screen"""
    n = 0
    def t(text):
        nonlocal n
        if not typing:
            return text
        out = []
        for w in text.replace("<b>", "\x01").replace("</b>", "\x02").split():
            out.append(f'<span style="--w:{n}">{w}</span>'); n += 1
        return " ".join(out).replace("\x01", "<b>").replace("\x02", "</b>")
    doc = ""
    for h, body in NOTE:
        doc += f'<h5>{h}</h5>'
        if body:
            doc += f'<p>{t(body)}</p>'
        else:
            doc += '<p>' + t("<b>Exam:</b> Alert, no distress. Feet: sensation intact.") + '</p><ul>' + "".join(f'<li><b>{k}:</b> {t(v)}</li>' for k, v in VITALS) + '</ul>'
    chips = "".join(f'<span style="--c:{i}">✓ {c}</span>' for i, c in enumerate(["Type 2 diabetes", "Fatigue", "Diabetic eye exam due"]))
    return (f'<div class="hf-win nw{" typing" if typing else ""}">{APPBAR}<div class="nw-body"><div class="nw-h"><b>Visit note</b><small>Rafael Nakamura · Chronic care follow-up</small></div>'
            '<div class="nw-tb"><span>↶</span><span>↷</span><span class="sel">Paragraph ⌄</span><span>−</span><span>13</span><span>+</span><span><b>A</b></span><span>≡</span><span>⌕</span></div>'
            f'<div class="nw-doc">{doc}{"<i class=caret></i>" if typing else ""}</div>'
            f'<div class="nw-hl"><p>Suggested problem list</p><div>{chips}</div></div>'
            '<div class="nw-ft"><span>All changes saved</span><span>Sign note</span></div></div></div>')

def zwin(name, live, zl, sizes="(max-width: 900px) 94vw, 900px"):
    """a captured screen, zoomed past the sidebar so it reads at this size, with one live action over it"""
    return (f'<div class="hf-win">{APPBAR}<div class="hf-sc" style="--zl:{zl}%">'
            f'<div class="hf-z">{screen_img(name, "web", sizes)}</div>{live}</div></div>')

LIVE = {
    "billing": '<div class="lv lv-chip"><span class="s1">Draft</span><span class="s2">Scrubbed</span><span class="s3">Submitted</span></div>',
    "inbox": '<div class="lv lv-msg"><p><b>Farah Bauer</b><em>now</em></p><p><span class="tag">Voicemail</span><span class="tag">Scheduling</span></p><p class="m">Hi, this is calling to move my Thursday appointment…</p></div>',
    "owner": '<div class="lv lv-toast"><span class="ok3">$</span><p><b>Deposit received</b>Aetna Choice · EFT 88213</p><em>+ $181.00</em></div>',
}

OK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg>'
WAVE = '<span class="wave">' + "".join(f'<i style="--a:{a}"></i>' for a in [3, 6, 9, 5, 11, 7, 4, 8, 12, 6, 3, 9, 5, 10, 7, 4, 6, 11, 8, 5, 3, 7, 9, 4]) + '</span>'

# (caption, window html, [(delay s, card)]); cards keep their column order top to bottom
CHAPTERS = [
    ("The note writes itself while you talk", note_win(True), [
        (1.0, card("Chart summary ready", "Reading the chart",
                   '<div class="hc-who"><b>Rafael Nakamura</b> · 60 · M · Aetna Choice</div>'
                   '<dl class="hc-dl"><dt>Problem</dt><dd>Type 2 diabetes without complications</dd><dt>Medication</dt><dd>Metformin 1000 mg twice daily</dd><dt>Last A1c</dt><dd><b>7.8%</b> · Sep 2026</dd></dl>', "l")),
        (1.6, card("ARIYA listening · 00:11", None,
                   f'<div class="hc-rec">{WAVE}<span class="t">00:11</span><span class="fin">Finish</span></div>'
                   f'<p class="hc-tr"><b>Dr. Lee</b> {typed("How have you been feeling since we adjusted the metformin?")}</p>'
                   f'<p class="hc-tr"><b>Rafael</b> {typed("Sugars are better. I’m just tired in the afternoons.", 10)}</p>', "r", "rec")),
    ]),
    ("Then the admin is done for you to confirm", note_win(False), [
        (1.0, card("4 observations added", "Reading the note",
                   '<p class="hc-ai"><span>AI assist</span>4 observations found in today’s note</p>'
                   '<div class="hc-p"><span>BP <b>134/84</b> mmHg</span><span>A1c <b>7.1%</b> <em>↓ 0.7</em></span><span>Weight <b>82.4</b> kg</span><span>Pulse <b>72</b> bpm</span></div>', "l")),
        (2.0, card("Booking text ready", "Drafting a booking text",
                   '<dl class="hc-dl"><dt>To</dt><dd>Rafael Nakamura</dd><dt>By</dt><dd>Text</dd></dl>'
                   '<div class="hc-sms">Hi Rafael, Dr. Lee would like to see you again in 3 months. Tap to pick a time that works.</div>', "r", foot=btns("Cancel", "Confirm"))),
        (3.0, card("Care gap flagged", "Checking for care gaps",
                   '<p class="hc-row"><b>Diabetic eye exam</b><span class="pill warn">Overdue</span></p><p class="hc-s">Last retinal exam Mar 2025. A1c 7.1% today.</p>'
                   '<div class="hc-act"><span>Retinal exam referral · Ophthalmology</span><span class="go">+ Accept</span></div>', "l", "warn")),
        (4.0, card("Consent signed by Rafael Nakamura", "Waiting for a signature",
                   '<p class="hc-t">Visit recording consent</p><p class="hc-s">I agree to have this visit recorded so a draft note can be written for my doctor.</p>'
                   '<div class="hc-sig"><svg viewBox="0 0 120 30" aria-hidden="true"><path d="M4 22c6-14 10-16 11-8s-2 12 3 4 6-12 8-4 3 8 8 0c3-6 6-6 7 0s5 4 9-2 7-6 9 0 6 4 12 0 9-4 12-2"/></svg><span><b>Rafael Nakamura</b> Dec 3, 2026</span></div>', "r")),
        (5.0, card("2 charges added to the claim", "Coding the visit",
                   f'<div class="hc-li"><div><b>99214</b> Office visit, established<em>“Good to see you again.”</em></div><span>$168.00</span><span class="ok2">{OK}Added</span></div>'
                   f'<div class="hc-li"><div><b>83036</b> Hemoglobin A1c<em>“Let’s check your A1c today.”</em></div><span>$13.00</span><span class="ok2">{OK}Added</span></div>'
                   '<div class="hc-tot"><span>Added to the claim</span><b>+ $181.00</b></div>', "l")),
        (6.0, card("Saved to Rafael’s documents", "Filing documents",
                   '<table class="hc-tb"><tr><th>Document</th><th>Status</th><th>Date</th></tr>'
                   '<tr><td><u>Visit recording consent</u></td><td><span class="pill ok">Signed</span></td><td>12/03/2026</td></tr>'
                   '<tr><td><u>Lab order: CBC, TSH, B12</u></td><td><span class="pill ok">Sent</span></td><td>12/03/2026</td></tr></table>', "r")),
    ]),
    ("Claims go out from the signed note", zwin("rcm", LIVE["billing"], -24), [
        (1.0, card("Claim scrubbed", "Scrubbing the claim",
                   '<dl class="hc-dl"><dt>Payer</dt><dd>Aetna Choice</dd><dt>Codes</dt><dd>99214 · 83036 · E11.9 · R53.83</dd><dt>Checks</dt><dd><b>14 passed</b> · 0 errors</dd></dl>', "l", foot=btns("Submit"))),
        (2.2, card("Denial fix drafted", "Reading the denial",
                   '<p class="hc-row"><b>CO-50 · Cigna Open Access</b><span class="pill warn">Denied</span></p><p class="hc-s">Appeal letter written from the chart, with the A1c trend attached. Your biller reviews it before it goes.</p>', "r", "warn", btns("Review"))),
        (3.4, card("ERA posted", "Matching the payment",
                   '<div class="hc-li"><div><b>Rafael Nakamura</b> Dec 3 visit<em>Aetna Choice · EFT 88213</em></div><span>$181.00</span><span class="ok2">' + OK + 'Matched</span></div>', "l")),
    ]),
    ("Every patient message lands in one inbox", zwin("inbox", LIVE["inbox"], -20), [
        (1.4, card("Voicemail transcribed", "Transcribing the voicemail",
                   f'<div class="hc-rec sm">{WAVE}<span class="t">0:18</span></div><p class="hc-s q">“Hi, this is calling to move my Thursday appointment. Any afternoon next week works.”</p>', "l")),
        (2.6, card("2 afternoon slots found", "Checking Dr. Lee’s calendar",
                   '<div class="hc-p"><span>Tue Dec 8 · <b>2:30 pm</b></span><span>Wed Dec 9 · <b>3:15 pm</b></span></div>', "r")),
        (3.6, card("Reply ready", "Drafting a reply",
                   '<div class="hc-sms">Hi Farah, we can move you to Tue Dec 8 at 2:30 pm or Wed Dec 9 at 3:15 pm. Reply 1 or 2.</div>', "r", foot=btns("Cancel", "Confirm"))),
        (4.8, card("Rebooked", "Waiting for a reply",
                   '<p class="hc-row"><b>Farah Bauer</b><span class="pill ok">Confirmed</span></p><p class="hc-s">Tue Dec 8, 2:30 pm with Dr. Sarah Lee. Confirmation text sent.</p>', "l")),
    ]),
    ("And you see the whole practice at a glance", zwin("owner", LIVE["owner"], -24), [
        (1.0, card("Collected today", "Adding up deposits", '<p class="hc-n">$5,771</p><p class="hc-s">$33,757 in the last 7 days</p>', "l")),
        (2.0, card("Clean claim rate", "Checking claims", '<p class="hc-n">91%</p><p class="hc-s">$4,106 still in A/R</p>', "r")),
        (3.0, card("Booked by AI agents", "Counting bookings", '<p class="hc-n">179</p><p class="hc-s">By voice, chat and partner AI in 14 days</p>', "l")),
    ]),
]

MIC = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg>'
POINTER = '<svg class="hf-ptr" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 7.5-6.2 1.7L10 18.5z"/></svg>'

def hero(headline):
    # chapter 0 is the opening beat: one action, the visit starts; then five product chapters
    chs = f'<div class="hf-ch hf-intro on" data-i="0"><div class="hf-go"><span class="hf-pill">{MIC}Start visit</span>{POINTER}</div></div>'
    mob = ["visit", "visit", "rcm", "inbox", "owner"]
    for i, (cap, w, cards) in enumerate(CHAPTERS):
        cols = {"l": "", "r": ""}
        for d, c in cards:
            side = "l" if '"hc l' in c else "r"
            cols[side] += c.replace('<div class="hc ', f'<div style="--d:{d}s" class="hc ', 1)
        chs += (f'<div class="hf-ch" data-i="{i + 1}"><p class="hf-cap">{E(cap)}</p>'
                f'<div class="hf-scene">{w}{mwin(mob[i])}<div class="hf-cards"><div class="hc-col l">{cols["l"]}</div><div class="hc-col r">{cols["r"]}</div></div></div></div>')
    lines = "".join(f'<span class="ln" style="--i:{i}">{E(l)}</span>' for i, l in enumerate(headline))
    return f'''<section class="lp lp-hero"><div class="sky" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="frame">
<div class="lp-hc"><h1 class="lp-h1">{lines}</h1>
<p class="lp-sub rise">ARIYA is practice software for independent clinics: the chart, the inbox and the billing office in one system.</p>
<p class="rise"><a class="lbtn" href="/demo">Book a demo<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></a></p></div>
<div class="hf" data-hf role="region" aria-label="ARIYA product tour"><div class="hf-stage">{chs}</div>
<button type="button" class="hf-pp" aria-label="Pause the product tour"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="pa" d="M5 3.5v9M11 3.5v9"/><path class="pl" d="M5 3l8 5-8 5z"/></svg></button></div>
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
