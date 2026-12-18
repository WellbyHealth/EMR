"""Home page, rebuilt on one framed column (see /mnt/project-files/lupa-study/SPEC.md for the study).
Every section sits in .frame (1248px, hairline edges); one heading scale; one easing; no scroll-jacking.
Sample data follows the app: Rafael Nakamura's diabetes follow-up with Dr. Sarah Lee at Maple Family Health.
Patient messages are scheduling only."""
import html, os
from devices import screen_img
from brand import word_svg
import practices
from content import HEADLINE_LINES, SUBHEAD, HERO_SUB

E = html.escape

def win(name, live="", sizes="(max-width: 900px) 94vw, 820px"):
    return f'<div class="hf-win"><div class="hf-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div><div class="hf-sc">{screen_img(name, "web", sizes)}{live}</div></div>'

def mwin(name):
    return f'<div class="hf-mwin">{screen_img(name, "m", "(max-width: 700px) 62vw, 280px")}</div>'

def card(done, work, body, side, tone="ok", foot="", ai=False):
    """A result card. It arrives in a working state (present tense, grey pulsing dot, skeleton bars)
    and resolves about 1.2s later to what was done (past tense, green dot). side is "l" or "r"."""
    if ai:
        done += '<em class="aim">' + si("spark") + 'Arrow</em>'
    w = (f'<div class="hc-w" aria-hidden="true"><p class="hc-l t-wk"><span></span>{work}</p><i class="sk"></i><i class="sk s2"></i></div>' if work else "")
    return (f'<div class="hc {side}{"" if work else " now"}{" ai" if ai else ""}"><i class="k k1"></i><i class="k k2"></i><i class="k k3"></i><i class="k k4"></i>{w}'
            f'<div class="hc-r"><p class="hc-l t-{tone}"><span></span>{done}</p>{body}{foot}</div></div>')

def btns(*b):
    return '<div class="hc-b">' + "".join(f'<span class="{"go" if i == len(b) - 1 else "gh"}">{t}</span>' for i, t in enumerate(b)) + '</div>'

def typed(text, base=0):
    """words that type in one after another once their card is on screen; *word* is a value, shown in the brand blue"""
    out = []
    for i, w in enumerate(text.split()):
        v = w.startswith("*")
        w = w.strip("*") if v else w
        out.append(f'<span{" class=v" if v else ""} style="--w:{base + i}">{w}</span>')
    return " ".join(out)

# 16px stroke icons. Colour carries meaning, the same in every card:
# ok green = done, warn amber = due or waiting, bad red = alert or condition, blue = the brand and values, info sky = messages and calls
SI = {
    "pulse": '<path d="M1.5 8h3l1.5-4 3 8 1.5-4h4"/>',
    "pill": '<path d="M3.2 12.8a2.8 2.8 0 0 1 0-4L8.8 3.2a2.8 2.8 0 0 1 4 4L7.2 12.8a2.8 2.8 0 0 1-4 0zM6 6l4 4"/>',
    "drop": '<path d="M8 2s4.5 4.6 4.5 8a4.5 4.5 0 0 1-9 0C3.5 6.6 8 2 8 2z"/>',
    "heart": '<path d="M8 13.5S2 10 2 6.2A3 3 0 0 1 8 4.8a3 3 0 0 1 6 1.4C14 10 8 13.5 8 13.5z"/>',
    "scale": '<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M5.3 6.8a3.6 3.6 0 0 1 5.4 0L8 8.6"/>',
    "person": '<circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.8-2.4 2.6-3.5 5-3.5s4.2 1.1 5 3.5"/>',
    "msg": '<path d="M2.5 3.5h11v7.5H6.5l-3 2.5V11h-1z"/>',
    "eye": '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
    "doc": '<path d="M4 1.5h5.5L12 4v10.5H4zM6 7.5h4M6 10h4"/>',
    "shield": '<path d="M8 1.5l5 2v4c0 3.2-2.1 5.4-5 6.5-2.9-1.1-5-3.3-5-6.5v-4z"/><path d="M5.8 8l1.6 1.6L10.4 6.6"/>',
    "hash": '<path d="M6 2l-1 12M11 2l-1 12M2.5 5.5h11M2 10.5h11"/>',
    "check": '<circle cx="8" cy="8" r="6.5"/><path d="M5.2 8.2l1.9 1.9 3.8-4"/>',
    "alert": '<path d="M8 1.8l6.5 11.7h-13z"/><path d="M8 6.5v3M8 11.6v.1"/>',
    "dollar": '<path d="M8 1.5v13M11 4.6C10.4 3.6 9.3 3 8 3 6.2 3 5 3.9 5 5.3 5 8.5 11 7 11 10.4 11 11.9 9.7 13 8 13c-1.4 0-2.6-.6-3.2-1.7"/>',
    "cal": '<rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3"/>',
    "vm": '<circle cx="4.5" cy="9" r="2.5"/><circle cx="11.5" cy="9" r="2.5"/><path d="M4.5 11.5h7"/>',
    "spark": '<path d="M3 13.5 8 2.5l5 11"/>',
    "list": '<path d="M6 4h8M6 8h8M6 12h5"/><path d="M2.5 4h.01M2.5 8h.01M2.5 12h.01"/>',
    "pct": '<path d="M12.5 3.5l-9 9"/><circle cx="4.5" cy="4.5" r="1.8"/><circle cx="11.5" cy="11.5" r="1.8"/>',
    "flask": '<path d="M6 1.5h4M6.5 1.5V6l-4 6.5a1.3 1.3 0 0 0 1.1 2h8.8a1.3 1.3 0 0 0 1.1-2L9.5 6V1.5"/>',
    "pen": '<path d="M10.5 2.5l3 3-8 8H2.5v-3z"/>',
    "bank": '<path d="M2 6.5L8 3l6 3.5M3.5 7v5M6.5 7v5M9.5 7v5M12.5 7v5M2 13.5h12"/>',
    "send": '<path d="M14 2L7 9M14 2l-4.5 12L7 9 2 6.5z"/>',
}
def tc(tone):
    return " ".join(w if w in ("tile", "rec") else "c-" + w for w in tone.split())
def si(n, tone=""):
    return f'<i class="si {tc(tone)}"><svg viewBox="0 0 16 16" aria-hidden="true">{SI[n]}</svg></i>'
def tag(text, tone="ok", icon=None):
    return f'<span class="tg {tc(tone)}">{si(icon) if icon else ""}{text}</span>'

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

APPBAR = ('<div class="nw-bar"><span class="nw-logo">a</span>' + practices.mark("Maple Family Health", "nw-pmk", 26) + '<span class="nw-org"><b>Maple Family Health</b><small>Primary care</small></span>'
          '<span class="nw-ics">' + ic("cal") + ic("doc", True) + ic("ppl") + ic("msg") + ic("grid") + '</span>'
          '<span class="nw-r">' + ic("bell") + '<span class="nw-av">SL</span></span></div>')

NOTE = [("Subjective", "msg", "note", "<b>History:</b> Follow-up for type 2 diabetes after a metformin adjustment. Fasting glucose mostly in the 120s. Tired in the afternoons."),
        ("Objective", "pulse", "lab", None),
        ("Assessment", "heart", "bad", "Type 2 diabetes without complications (E11.9), improving. Fatigue (R53.83)."),
        ("Plan", "list", "blue", "CBC, TSH and vitamin B12 today. Retinal exam referral. Follow-up in 3 months.")]
VITALS = [("Blood pressure", "134/84", "mmHg"), ("A1c", "7.1%", "(was 7.8%)"), ("Weight", "82.4", "kg"), ("Pulse", "72", "bpm")]

def note_win(typing):
    """the visit note as live UI, so it can write itself on screen"""
    n = 0
    def t(text, cls=""):
        nonlocal n
        if not typing:
            return f'<span class="{cls}">{text}</span>' if cls else text
        out = []
        for w in text.replace("<b>", "\x01").replace("</b>", "\x02").split():
            out.append(f'<span{f" class={cls}" if cls else ""} style="--w:{n}">{w}</span>'); n += 1
        return " ".join(out).replace("\x01", "<b>").replace("\x02", "</b>")
    doc = ""
    for h, icn, tone, body in NOTE:
        doc += f'<h5>{si(icn, tone)}{h}</h5>'
        if body:
            doc += f'<p>{t(body)}</p>'
        else:
            doc += '<p>' + t("<b>Exam:</b> Alert, no distress. Feet: sensation intact.") + '</p><ul>' + "".join(f'<li><b>{k}:</b> {t(v, "v")} {t(u)}</li>' for k, v, u in VITALS) + '</ul>'
    chips = "".join(f'<span class="c-{c}" style="--c:{i}">{si(icn)}{x}</span>' for i, (x, icn, c) in enumerate([("Type 2 diabetes", "heart", "bad"), ("Fatigue", "alert", "warn"), ("Diabetic eye exam due", "eye", "warn")]))
    state = tag("Recording", "bad rec") if typing else tag("Ready to sign", "warn", "pen")
    return (f'<div class="hf-win nw{" typing" if typing else ""}">{APPBAR}<div class="nw-body"><div class="nw-h"><b>Visit note</b><small>Dec 3, 2026 · 10:30 · Dr. Sarah Lee</small>{state}</div>'
            f'<div class="nw-pt"><span class="av">RN</span><p><b>Rafael Nakamura</b><small>80 · M · MRN 10482</small></p>{tag("Insured", "ok", "shield")}{tag("Chronic care", "blue")}{tag("Aetna Choice", "ink")}</div>'
            '<div class="nw-tb"><span>↶</span><span>↷</span><span class="sel">Paragraph ⌄</span><span>−</span><span>13</span><span>+</span><span><b>A</b></span><span>≡</span><span>⌕</span></div>'
            f'<div class="nw-doc">{doc}{"<i class=caret></i>" if typing else ""}</div>'
            f'<div class="nw-hl"><p>{si("spark", "blue")}Suggested problem list</p><div>{chips}</div></div>'
            f'<div class="nw-ft"><span>{si("check", "ok")}All changes saved</span><span>Sign note</span></div></div></div>')

def zwin(name, live, zl, sizes="(max-width: 900px) 94vw, 900px"):
    """a captured screen, zoomed past the sidebar so it reads at this size, with one live action over it"""
    return (f'<div class="hf-win">{APPBAR}<div class="hf-sc" style="--zl:{zl}%">'
            f'<div class="hf-z">{screen_img(name, "web", sizes)}</div>{live}</div></div>')

LIVE = {
    "billing": '<div class="lv lv-chip"><span class="s1">Draft</span><span class="s2">Scrubbed</span><span class="s3">Submitted</span></div>',
    "inbox": '<div class="lv lv-msg"><p><b>Farah Bauer</b><em>now</em></p><p>' + tag("Voicemail", "info", "vm") + tag("Scheduling", "blue", "cal") + '</p><p class="m">Hi, this is calling to move my Thursday appointment…</p></div>',
    "owner": '<div class="lv lv-toast"><span class="ok3">$</span><p><b>Deposit received</b>Aetna Choice · EFT 88213</p><em>+ $181.00</em></div>',
}

OK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg>'
WAVE = '<span class="wave">' + "".join(f'<i style="--a:{a}"></i>' for a in [3, 6, 9, 5, 11, 7, 4, 8, 12, 6, 3, 9, 5, 10, 7, 4, 6, 11, 8, 5, 3, 7, 9, 4]) + '</span>'

def row(icn, tone, label, val):
    return f'<dt>{si(icn, tone)}{label}</dt><dd>{val}</dd>'

# (caption, window html, [(delay s, card)]); cards keep their column order top to bottom.
# ai=True puts the gradient edge on cards Arrow wrote or drafted; a person confirms them.
CHAPTERS = [
    ("The note is drafted while you talk", note_win(True), [
        (1.0, card("Chart summary ready", "Reading the chart",
                   '<div class="hc-who"><span class="av">RN</span><b>Rafael Nakamura</b><small>80 · M · Aetna Choice</small></div>'
                   '<dl class="hc-dl">' + row("heart", "bad", "Problem", 'Type 2 diabetes <span class="tg bad">Chronic</span>')
                   + row("pill", "med", "Medication", 'Metformin <b class="v">1000 mg</b> twice daily')
                   + row("drop", "lab", "Last A1c", '<b class="v">7.8%</b> · Sep 2026') + '</dl>', "l", ai=True)),
        (1.6, card("Arrow listening · 00:11", None,
                   f'<div class="hc-rec">{WAVE}<span class="t">00:11</span><span class="fin">Finish</span></div>'
                   f'<p class="hc-tr"><b class="s1">Dr. Lee</b> {typed("How have you been feeling since we adjusted the *metformin?*")}</p>'
                   f'<p class="hc-tr"><b class="s2">Rafael</b> {typed("Sugars are *better.* I’m just *tired* in the afternoons.", 10)}</p>', "r", "rec")),
    ]),
    ("Then the admin is done for you to confirm", note_win(False), [
        (1.0, card("4 observations added", "Reading the note",
                   '<div class="hc-p"><span>' + si("heart", "lab") + 'BP <b>134/84</b></span><span>' + si("drop", "lab") + 'A1c <b>7.1%</b> <em>↓ 0.7</em></span>'
                   '<span>' + si("scale", "lab") + 'Weight <b>82.4</b> kg</span><span>' + si("pulse", "lab") + 'Pulse <b>72</b></span></div>', "l", ai=True)),
        (2.0, card("Booking text ready", "Drafting a booking text",
                   '<dl class="hc-dl">' + row("person", "blue", "To", "Rafael Nakamura") + row("msg", "info", "By", "Text") + '</dl>'
                   '<div class="hc-sms">Hi Rafael, Dr. Lee would like to see you again in <b class="v">3 months</b>. Tap to pick a time that works.</div>', "r", foot=btns("Cancel", "Confirm"), ai=True)),
        (3.0, card("Care gap flagged", "Checking for care gaps",
                   '<p class="hc-row">' + si("eye", "warn") + '<b>Diabetic eye exam</b>' + tag("Overdue", "warn") + '</p><p class="hc-s">Last retinal exam Mar 2025. A1c <b class="v">7.1%</b> today.</p>'
                   '<div class="hc-act"><span>Retinal exam referral · <u>Ophthalmology</u></span><span class="go">+ Accept</span></div>', "l", "warn", ai=True)),
        (4.0, card("Consent signed by Rafael Nakamura", "Waiting for a signature",
                   '<p class="hc-t">' + si("pen", "note") + 'Visit recording consent</p><p class="hc-s">I agree to have this visit recorded so a draft note can be written for my doctor.</p>'
                   '<div class="hc-sig"><svg viewBox="0 0 120 30" aria-hidden="true"><path d="M4 22c6-14 10-16 11-8s-2 12 3 4 6-12 8-4 3 8 8 0c3-6 6-6 7 0s5 4 9-2 7-6 9 0 6 4 12 0 9-4 12-2"/></svg><span><b>Rafael Nakamura</b> Dec 3, 2026</span></div>', "r")),
        (5.0, card("2 charges added to the claim", "Coding the visit",
                   f'<div class="hc-li">{si("hash", "bill")}<div><b>99214</b> Office visit, established<em>“Good to see you again.”</em></div><span>$168.00</span><span class="ok2">{OK}Added</span></div>'
                   f'<div class="hc-li">{si("flask", "bill")}<div><b>83036</b> Hemoglobin A1c<em>“Let’s check your A1c today.”</em></div><span>$13.00</span><span class="ok2">{OK}Added</span></div>'
                   '<div class="hc-tot"><span>' + si("dollar") + 'Added to the claim</span><b>+ $181.00</b></div>', "l", ai=True)),
        (6.0, card("Saved to Rafael’s documents", "Filing documents",
                   '<table class="hc-tb"><tr><th>Document</th><th>Status</th><th>Date</th></tr>'
                   '<tr><td>' + si("pen", "note") + '<u>Visit recording consent</u></td><td>' + tag("Signed", "ok") + '</td><td>12/03/2026</td></tr>'
                   '<tr><td>' + si("flask", "lab") + '<u>Lab order: CBC, TSH, B12</u></td><td>' + tag("Sent", "info") + '</td><td>12/03/2026</td></tr></table>', "r")),
    ]),
    ("Claims go out from the signed note", zwin("rcm", LIVE["billing"], -24), [
        (1.0, card("Claim scrubbed", "Scrubbing the claim",
                   '<dl class="hc-dl">' + row("shield", "bill", "Payer", 'Aetna Choice ' + tag("Eligible", "ok"))
                   + row("hash", "bill", "Codes", "<code>99214</code> <code>83036</code> <code>E11.9</code>")
                   + row("check", "ok", "Checks", "<b>14 passed</b> · 0 errors") + '</dl>', "l", foot=btns("Submit"))),
        (2.2, card("Denial fix drafted", "Reading the denial",
                   '<p class="hc-row">' + si("alert", "bad") + '<b>CO-50 · Cigna</b>' + tag("Denied", "bad") + '</p><p class="hc-s">Appeal letter written from the chart, with the <b class="v">A1c trend</b> attached. Your biller reviews it before it goes.</p>', "r", "warn", btns("Review"), ai=True)),
        (3.4, card("ERA posted", "Matching the payment",
                   '<div class="hc-li">' + si("bank", "ok") + '<div><b>Rafael Nakamura</b> Dec 3 visit<em>Aetna Choice · EFT 88213</em></div><span>$181.00</span><span class="ok2">' + OK + 'Matched</span></div>', "l")),
    ]),
    ("Every patient message lands in one inbox", zwin("inbox", LIVE["inbox"], -20), [
        (1.4, card("Voicemail transcribed", "Transcribing the voicemail",
                   f'<div class="hc-rec sm">{si("vm", "info")}{WAVE}<span class="t">0:18</span></div><p class="hc-s q">“Hi, this is calling to move my Thursday appointment. Any afternoon next week works.”</p>'
                   '<p class="hc-tags">' + tag("Scheduling", "info", "cal") + tag("Farah Bauer", "ink", "person") + '</p>', "l", ai=True)),
        (2.6, card("2 afternoon slots found", "Checking Dr. Lee’s calendar",
                   '<div class="hc-p">' + f'<span>{si("cal", "blue")}Tue Dec 8 · <b>2:30 pm</b></span><span>{si("cal", "blue")}Wed Dec 9 · <b>3:15 pm</b></span></div>', "r")),
        (3.6, card("Reply ready", "Drafting a reply",
                   '<div class="hc-sms">Hi Farah, we can move you to <b class="v">Tue Dec 8 at 2:30 pm</b> or <b class="v">Wed Dec 9 at 3:15 pm</b>. Reply 1 or 2.</div>', "r", foot=btns("Cancel", "Confirm"), ai=True)),
        (4.8, card("Rebooked", "Waiting for a reply",
                   '<p class="hc-row"><span class="av s">FB</span><b>Farah Bauer</b>' + tag("Confirmed", "ok", "check") + '</p><p class="hc-s">Tue Dec 8, <b class="v">2:30 pm</b> with Dr. Sarah Lee. Confirmation text sent.</p>', "l")),
    ]),
    ("And you see the whole practice at a glance", zwin("owner", LIVE["owner"], -24), [
        (1.0, card("Collected today", "Adding up deposits", '<p class="hc-n">' + si("dollar", "ok tile") + '$5,771</p><p class="hc-s"><b class="up">↑ $33,757</b> in the last 7 days</p>', "l")),
        (2.0, card("Clean claim rate", "Checking claims", '<p class="hc-n">' + si("pct", "blue tile") + '91%</p><p class="hc-s"><b class="due">$4,106</b> still in A/R</p>', "r")),
        (3.0, card("Booked by AI agents", "Counting bookings", '<p class="hc-n">' + si("cal", "info tile") + '179</p><p class="hc-s">By voice, chat and partner AI in 14 days</p>', "l")),
    ]),
]

MIC = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg>'
POINTER = '<svg class="hf-ptr" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 7.5-6.2 1.7L10 18.5z"/></svg>'

def hero_tour(headline):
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
<p class="lp-sub rise">{E(SUBHEAD)}</p>
<p class="rise"><a class="lbtn" href="/demo">Book a demo<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></a></p><p class="lp-alt rise">or <a href="/trial">start a 14-day free trial</a></p></div>
<div class="hf" data-hf role="region" aria-label="Arrow product tour"><div class="hf-stage">{chs}</div>
<button type="button" class="hf-pp" aria-label="Pause the product tour"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="pa" d="M5 3.5v9M11 3.5v9"/><path class="pl" d="M5 3l8 5-8 5z"/></svg></button></div>
</div></section>'''

# Home "From a dozen vendors to one system" (Dec 9, Yaniv: "modernize this section"). App-icon tiles for the tools a
# practice pays for today, each with its typical monthly cost (the ROI calculator's numbers, more.STACK). A segmented
# control (and, once, scrolling it into view) folds every tile into the Arrow icon while the three numbers change.
# With reduced motion nothing plays by itself and the switch is a plain crossfade.
VX_TOOLS = [  # (name, typical $/month from more.STACK or None for the outside biller's share of collections, tile colour, glyph)
    ("EHR", 450, "#9DB4FA", '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>'),
    ("AI scribe", 300, "#F7B6D2", '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
    ("Scheduling", 200, "#CDBDF6", '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
    ("Billing service", None, "#DDE5FD", '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    ("Clearinghouse", 100, "#AFC6FB", '<path d="M5 8h13l-3-3M19 16H6l3 3"/>'),
    ("Card payments", 80, "#A9D69B", '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>'),
    ("Texting", 150, "#F8C2A2", '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),
    ("Phones", 120, "#F3DE74", '<path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/>'),
    ("Online booking", 80, "#CAF1FE", '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 15l2 2 4-4"/>'),
    ("Reviews", 150, "#F7B6D2", '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'),
    ("E\u2011prescribing", 60, "#CDBDF6", '<rect x="4" y="9" width="16" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>'),
    ("Bill pay", 50, "#F8C2A2", '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
]

def oldway(mess_html=None):
    """Dec 9 (later), Yaniv: "combine the vendor consolidation with The whole platform". The twelve tiles fold into
    Arrow, then the whole platform opens underneath, grouped by part of the day (fullplat.TOOLS)."""
    from brand import icon_svg
    n = len(VX_TOOLS); total = sum(c for _, c, _, _ in VX_TOOLS if c)
    # Dec 10, Yaniv: "try to improve the vendor consolidation section". No toggle any more: the two sides sit next to
    # each other, the tools as a calm list on the left, Arrow and what it replaces them with on the right.
    tiles = "".join(
        f'<li><span class="vc-ic" style="--c:{col}"><svg viewBox="0 0 24 24" aria-hidden="true">{g}</svg></span>'
        f'<b>{E(name)}</b><small>{f"${cost}/mo" if cost else "4–10%"}</small></li>' for name, cost, col, g in VX_TOOLS)
    ck = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4l2.6 2.6L12 5.6"/></svg>'
    pts = "".join(f'<li>{ck}{E(t)}</li>' for t in ["EHR, AI scribe and e-prescribing", "Phones, texting, booking and reviews",
                                                  "Claims, payments and bill pay", "Your revenue cycle, from the claim to the payment"])
    return f'''<section class="lp lp-vs" id="all-features"><div class="frame">
<div class="vs-head hq-top"><h2 class="vs-h">Replace the whole stack, not just the EHR</h2>
<div class="hq-side"><p class="hq-cat">The old way, then Arrow</p><p class="hq-sub">Today it's an outdated EHR in the middle, with a scribe, billing, texting, phones and booking bolted on around it, each with its own login and its own bill. Arrow replaces all of it with one platform on one patient record.</p></div></div>
<div class="vc">
<div class="vc-c vc-old"><p class="vc-k">Today</p><p class="vc-t">{n} vendors, each with its own login and bill</p>
<ul class="vc-grid" aria-label="Tools a practice typically pays for">{tiles}</ul>
<dl class="vc-sum"><div><dt>Software</dt><dd>${total:,}<small>/mo</small></dd></div><div><dt>Revenue cycle</dt><dd>4–10%<small> of collections</small></dd></div></dl></div>
<div class="vc-c vc-new"><p class="vc-k">With Arrow</p><p class="vc-t">One system with one login and one bill</p>
<div class="vc-ar"><span class="vc-mk">{icon_svg("vc-a-mk")}</span><p><b>Arrow</b><span>Replaces all twelve, with one patient record</span></p></div>
<ul class="vc-pts">{pts}</ul>
<dl class="vc-sum"><div><dt>Software</dt><dd>$249<small>/clinician/mo</small></dd></div><div><dt>Revenue cycle</dt><dd>Run in Arrow</dd></div></dl></div>
</div>
<p class="vd-note">Typical monthly costs for a small practice, from our <a href="/roi">ROI calculator</a>. Outside billing services usually take 4 to 10% of collections. Arrow is $249 per clinician, per month, and its revenue cycle service is an add-on, <a href="/pricing">priced on request</a>.</p>
</div></div></section>'''

# the "but open" beat: an integrations panel whose switches turn on one by one, ending on the API row.
# Status is honest and matches /integrations: built-in rows switch on, planned rows say Planned.
OPEN_ROWS = [("Ambient AI scribe", "Part of the chart", "spark", "c-blue", "on"),
             ("Patient portal and payments", "Messages, forms, card on file", "person", "c-blue", "on"),
             ("Telehealth video", "From the schedule", "cal", "c-blue", "on"),
             ("Quest and Labcorp", "Lab orders and results", "flask", "c-ink", "planned"),
             ("Clearinghouse", "Claims, eligibility, remittances", "shield", "c-ink", "planned"),
             ("QuickBooks and Xero", "Journal entries", "bank", "c-ink", "planned"),
             ("Booking API for AI assistants", "Patients’ own assistants book a visit", "send", "c-blue", "api")]

def open_panel():
    rows = ""
    for i, (name, sub, icn, tone, st) in enumerate(OPEN_ROWS):
        right = (f'<span class="sw" style="--o:{i}"><i></i></span>' if st != "planned" else tag("Planned", "ink"))
        extra = tag("API · preview", "blue") if st == "api" else ""
        rows += f'<li class="op-r {st}" style="--o:{i}">{si(icn, tone.replace("c-", "") + " tile")}<p><b>{name}</b>{extra}<small>{sub}</small></p>{right}</li>'
    return (f'<div class="op" data-op><div class="op-win"><div class="op-h"><b>Connections</b><small>Maple Family Health · Settings</small>'
            f'<span class="op-n">{tag("4 on", "ok", "check")}</span></div><ul>{rows}</ul></div></div>')

def newway(pg):
    h = ('<div class="lp-head"><h2>Meet Arrow AI. We started with the chart and built the practice around it. '
         '<span class="mute">CRM, EHR and revenue cycle on one record, from the first call to the final payment.</span></h2></div>')
    flex = ('<div class="lp-head split lp-open"><h2>And open by design.</h2>'
            '<p class="lp-osub">Arrow is built API-first, so the tools your practice already uses can connect to the same patient record. '
            'Each connection is marked built in or planned on the <a href="/integrations">integrations page</a>.</p></div>'
            f'<div class="lp-ostage">{open_panel()}</div>')
    return f'<section class="lp lp-new"><div class="frame">{pg(head=h, sec="lp-pg", note=False)}{flex}</div></section>'

TYPES = [("Primary care", "Chronic care visits, refills and care gaps on one chart.", "/specialties/primary-care", "visit"),
         ("Dental", "Treatment plans, hygiene recalls and financing on one chart.", "/specialties/dental", "schedule"),
         ("Surgery centers", "Case board, chart prep and a facility claim from the signed op note.", "/specialties/asc", "surgery"),
         ("Dermatology", "Procedures, photos and biopsy results in one place.", "/specialties/dermatology", "chart"),
         ("Med spa", "Packages, memberships and products from the chart.", "/specialties/med-spa", "pharmacy"),
         ("Multi-site groups", "Every location in one suite, with revenue and schedules side by side.", "/pricing", "owner")]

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
    return f'<div class="mg"><p class="mg-h">Data migration · Maple Family Health</p><ol>{li}</ol><p class="mg-f">Done by the Arrow team, at no charge</p></div>'

REASONS = [
    ("one", "One chart for everything", "Visits, messages, results and payments land on the same patient record.", "chart",
     [("Results where you chart", "Abnormal values flagged and filed to the right visit.", "results"), ("One shared schedule", "Staff and AI agents book into the same calendar.", "schedule")]),
    ("ai", "AI that does the admin", "The scribe drafts the note and lines up orders, codes and follow-ups for you to confirm.", "visit",
     [("Ask your practice anything", "Questions across charts, claims and money, answered with sources.", "ask"), ("Replies drafted in the inbox", "Scheduling texts go out after one tap.", "inbox")]),
    ("paid", "Gets you paid", "Claims are built from the signed note and scrubbed before they leave.", "rcm",
     [("Denials with fixes ready", "Each denial comes with the appeal or correction drafted.", "rcm"), ("Money in and out", "Deposits, payroll and vendor bills next to revenue.", "finance")]),
    ("switch", "Easy to switch to", "We move your data and train your team before you see a patient on Arrow.", None,
     [("Your history comes with you", "Past visits, documents and balances arrive before go-live.", None), ("Training for each role", "Front desk, clinicians and billing each learn their own day.", None)]),
]

# Live product visuals for the Why rows (DESIGN-STYLE-DIFF P4-B): an Arrow pill sends an S-curve beam
# to each card in turn; the card opens, goes from working to done, then its rows rise in.
def lv_card(icon, tone, title, rows, ai=False):
    a = '<em class="aim">' + si("spark") + 'Arrow</em>' if ai else ""
    return (f'<div class="lv-c{" ai" if ai else ""}"><div class="lv-h">{si(icon, tone + " tile")}<b>{title}</b>{a}'
            '<span class="lv-st"><i></i><em class="w">Working</em><em class="d">Done</em></span></div>'
            f'<dl class="hc-dl">{rows}</dl></div>')

LV_WAVE = '<span class="lv-wv" aria-hidden="true">' + "<i></i>" * 22 + '</span>'
LIVE_WHY = {
    "one": ('<span class="av">RN</span><span><b>Rafael Nakamura</b><small>New items for his chart</small></span>', [
        lv_card("flask", "lab", "Lab result filed", row("drop", "lab", "A1c", '<b class="v">7.1%</b> ' + tag("↓ 0.7", "ok"))
                + row("cal", "lab", "Visit", "Dec 3 with Dr. Lee")),
        lv_card("msg", "info", "Text linked to the visit", row("msg", "info", "Rafael", "“Can I come in the afternoon?”")
                + row("cal", "blue", "Booked", '<b class="v">Thu Mar 4 · 2:30 pm</b>')),
        lv_card("dollar", "ok", "Copay posted", row("dollar", "ok", "Paid", '<b class="v">$25.00</b> by card')
                + row("doc", "bill", "Claim", "<code>99214</code> <code>83036</code>")),
    ]),
    "ai": (f'{si("spark", "blue tile")}<span><b>Arrow scribe</b><small>Listening · 04:12</small></span>{LV_WAVE}', [
        lv_card("pen", "note", "Note drafted for review", row("doc", "note", "Subjective", "Sugars better, tired in the afternoons")
                + row("list", "note", "Plan", 'Metformin <b class="v">1000 mg</b>, A1c in 3 months'), ai=True),
        lv_card("flask", "lab", "Orders lined up", row("flask", "lab", "Labs", "CBC, TSH, B12 " + tag("To confirm", "warn"))
                + row("eye", "lab", "Referral", "Retinal exam · Ophthalmology"), ai=True),
        lv_card("hash", "bill", "Codes suggested", row("hash", "bill", "Visit", "<code>99214</code> Established patient")
                + row("heart", "bad", "Problem", "<code>E11.9</code> Type 2 diabetes"), ai=True),
    ]),
    "paid": (f'{si("shield", "blue tile")}<span><b>Arrow billing</b><small>From the signed note</small></span>', [
        lv_card("doc", "bill", "Claim built", row("shield", "bill", "Payer", "Aetna Choice " + tag("Eligible", "ok"))
                + row("hash", "bill", "Codes", "<code>99214</code> <code>83036</code> <code>E11.9</code>")),
        lv_card("check", "ok", "Claim scrubbed", row("check", "ok", "Checks", "<b>14 passed</b> · 0 errors")
                + row("send", "info", "Sent", "To the clearinghouse")),
        lv_card("bank", "ok", "Payment matched", row("bank", "ok", "ERA", "Aetna Choice · EFT 88213")
                + row("dollar", "ok", "Paid", '<b class="v">$181.00</b>')),
    ]),
}

def live_why(k):
    pill, cards = LIVE_WHY[k]
    return (f'<div class="wy-m wy-lv" data-lv aria-hidden="true"><svg class="lv-svg"></svg>'
            f'<div class="lv-p">{pill}</div><div class="lv-cs">{"".join(cards)}</div></div>')

def why():
    lst = "".join(f'<li><a href="#why-{k}" data-k="{k}">{E(t)}</a></li>' for k, t, *_ in REASONS)
    body = ""
    for k, t, d, shot, subs in REASONS:
        media = live_why(k) if k in LIVE_WHY else f'<div class="wy-m">{screen_img(shot, "web", "(max-width: 900px) 92vw, 800px")}</div>' if shot else f'<div class="wy-m wy-mg">{migr()}</div>'
        sc = ""
        for st, sd, ss in subs:
            v = f'<div class="wy-sv">{screen_img(ss, "web", "(max-width: 900px) 92vw, 400px")}</div>' if ss else ""
            sc += f'<div class="wy-sc"><h4>{E(st)}</h4><p>{E(sd)}</p>{v}</div>'
        body += f'<article class="wy-r" id="why-{k}" data-k="{k}"><div class="wy-c"><h3>{E(t)}</h3><p>{E(d)}</p></div>{media}<div class="wy-subs">{sc}</div></article>'
    return f'''<section class="lp lp-why" data-dark><div class="frame">
<div class="lp-head"><h2>Why practices choose Arrow</h2></div>
<div class="wy"><nav class="wy-l" aria-label="Reasons"><ul>{lst}</ul></nav><div class="wy-b">{body}</div></div>
<p class="lp-cta"><a class="lbtn ol" href="/demo">Book a demo{ARROW}</a></p></div></section>'''

# The chart band, drawn the way the study measures it (DESIGN-STYLE-DIFF P4-A), in Arrow blue.
# Numbers are the demo practice's own (Owner view, last 30 days, plus what is booked and due), labelled as sample data.
CH_X = ["Oct 28", "Nov 3", "Nov 9", "Nov 15", "Nov 21", "Nov 27", "Dec 27"]
CH_IN = [0, 21688, 47948, 72928, 97228, 119695, 155014]     # collected, then booked visits (dashed)
CH_OUT = [0, 0, 0, 28861, 29304, 59027, 101901]              # spent, then bills due (dashed)

def chart():
    X0, X1, Y0, Y1, M = 24, 976, 388, 40, 160000
    xs = [X0 + (X1 - X0) * i / (len(CH_X) - 1) for i in range(len(CH_X))]
    y = lambda v: round(Y0 - (Y0 - Y1) * v / M, 1)
    pts = lambda vals: [(round(xs[i], 1), y(v)) for i, v in enumerate(vals)]
    def path(p):
        d = f"M{p[0][0]},{p[0][1]}"
        for (ax, ay), (bx, by) in zip(p, p[1:]):
            mx = round((ax + bx) / 2, 1)
            d += f" C{mx},{ay} {mx},{by} {bx},{by}"
        return d
    pin, pout = pts(CH_IN), pts(CH_OUT)
    act_in, fc_in, act_out, fc_out = path(pin[:6]), path(pin[5:]), path(pout[:6]), path(pout[5:])
    area = act_in + f" L{pin[5][0]},{Y0} L{pin[0][0]},{Y0} Z"
    hatch = "".join(f'<line x1="{x}" y1="{Y1 - 10}" x2="{x}" y2="{Y0}"/>' for x in range(X0, int(pin[5][0]) + 1, 7))
    grid = "".join(f'<line x1="{X0}" y1="{y(v)}" x2="{X1}" y2="{y(v)}"/>' for v in (40000, 80000, 120000, 160000))
    labels = "".join(f'<text x="{round(x, 1)}" y="{Y0 + 26}" text-anchor="middle">{t}</text>' for x, t in zip(xs, CH_X))
    dots = "".join(f'<circle cx="{x}" cy="{yy}" r="5"/>' for x, yy in pin[:6])
    stats = ('<div class="vc-stats"><div><p class="vc-k">Collected, last 30 days</p><p class="vc-n">$119,695</p></div>'
             '<div><p class="vc-k">Spent</p><p class="vc-n2">$59,027</p></div></div>')
    svg = (f'<svg viewBox="0 0 1000 420" role="img" aria-label="Collected rises from $0 to $119,695 over 30 days, against $59,027 spent. Booked visits take it to $155,014 by Dec 27.">'
           f'<defs><linearGradient id="vcg" gradientUnits="userSpaceOnUse" x1="{X0}" y1="0" x2="{X1}" y2="0"><stop offset="0" stop-color="#2B4FB0"/><stop offset=".55" stop-color="#5B7BF0"/><stop offset="1" stop-color="#A9C1FF"/></linearGradient>'
           f'<clipPath id="vca"><path d="{area}"/></clipPath>'
           '<linearGradient id="vcf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient>'
           '<mask id="vcm"><rect x="0" y="0" width="1000" height="420" fill="url(#vcf)"/></mask></defs>'
           f'<g class="vc-grid">{grid}<line x1="{X0}" y1="{Y0}" x2="{X1}" y2="{Y0}"/></g><g class="vc-lb">{labels}</g>'
           f'<g class="vc-data"><g clip-path="url(#vca)" mask="url(#vcm)" class="vc-hatch">{hatch}</g>'
           f'<path class="vc-cmp" d="{act_out}"/><path class="vc-cmp fc" d="{fc_out}"/>'
           f'<path class="vc-glow g2" d="{act_in}"/><path class="vc-glow g1" d="{act_in}"/>'
           f'<path class="vc-line" d="{act_in}"/><path class="vc-line fc" d="{fc_in}"/>'
           f'<g class="vc-pt">{dots}</g><text class="vc-tag" x="{pin[5][0] - 8}" y="{pin[5][1] - 18}" text-anchor="end">today</text></g></svg>')
    pen_path = " ".join(f"{x},{yy}" for x, yy in pin)
    return (f'<div class="vc" data-vc data-pts="{pen_path}">{stats}<div class="vc-plot">{svg}<i class="vc-pen" aria-hidden="true"></i></div>'
            '<div class="vc-lg"><span><i></i>Collected</span><span><i class="c"></i>Spent</span><span><i class="d"></i>Booked and due</span></div>'
            '<p class="vc-src">Maple Family Health, from the Arrow demo. Sample data.</p></div>')

def proof():
    return ('<section class="lp lp-vel" data-nav-dark><div class="frame">'
            '<div class="lp-head roomy"><h2>Know where the practice stands before the month ends. '
            '<span class="mute">Every visit, claim and bill lands on the same ledger, so the numbers are current.</span></h2></div>'
            f'<div class="lp-vcell">{chart()}</div><p class="lp-cta"><a class="lbtn ol" href="/demo">Book a demo{ARROW}</a></p></div></section>')

# Closing band painting (FLORA, same golden-hour style as the old lake valley). Dec 8: Big Sur, California, at Yaniv's request.
CLOSE_ART = "bigsur"

# Dec 9, Yaniv: a Tel Aviv watercolor joins the closing-band set (FLORA run m173q0knmde31p66p9y8mt32y58ksvd0, 21:9 at 6336x2688):
# the Tel Aviv seafront from old Jaffa. Served from FLORA (media.flora.ai resizes with ?tr=w-<width>, like paint.REMOTE)
# until website/img/land/telaviv-<w>.webp is added; then the local files win.
CLOSE_REMOTE = {"telaviv": "https://media.flora.ai/node-inputs/2026/12/9/px7f8y72vp0w6y64bac1g7tfp58gtdrb/gen-m173q0knmde31p66p9y8mt32y58ksvd0-0.png"}
# Dec 10, Yaniv: "use flora to create the tel aviv coastline as one of the images to use at the bottom of the website",
# with photos of the coast for reference. FLORA run m17dsqxs2q6c2cm36jt3dtmhc98ktgm3 (GPT Image 2.6, 21:9, styled on the
# Galilee closing painting, angle from his aerial photo): high over the rainbow-facade hotel looking north up the promenade,
# the beach with its sunshades and the sea on the right. It closes the home page.
_LAND = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "website", "img", "land")

def close_src(a, w):
    if a in CLOSE_REMOTE and not os.path.exists(os.path.join(_LAND, f"{a}-{w}.webp")):
        return f"{CLOSE_REMOTE[a]}?tr=w-{w},f-webp,q-80"
    return f"/img/land/{a}-{w}.webp"

def close(h="Run tomorrow's clinic day on Arrow.", a=CLOSE_ART, quiet_trial=False):
    # Fernand-style closing band: centred two-tone head, two buttons, a painted golden-hour landscape fading up from white.
    src = lambda w: close_src(a, w)
    return f'''<section class="lp lp-close"><div class="frame"><h2>{E(h)}</h2>
<p class="lc-btns"><a class="fb fb-dark" href="/demo">Book a demo{ARROW}</a>{'<a class="hq-link hq-quiet" href="/trial">or start a free trial</a>' if quiet_trial else '<a class="fb fb-white" href="/trial">Start 14-day free trial</a>'}</p></div>
<div class="lc-art" aria-hidden="true"><img src="{src(1200)}" srcset="{src(1200)} 1200w, {src(2400)} 2400w, {src(3168)} 3168w" sizes="100vw" width="3168" height="1344" alt="" loading="lazy" decoding="async"></div></section>'''

def faq(items):
    return f'''<section class="lp lp-faq"><div class="sx-sec sx-faq"><h2>Questions</h2><div class="faq">{items}</div></div></section>'''

def home(pgrid, mess_html, n_spec, faq_html="", stack_html="", calc_html=""):
    # Order set by Yaniv (Dec 4): zoom hero, EHR/RCM/CRM scroll, the old way, the new way grid, everything moving into one system.
    # Dec 7: the AI phone agent's sample calls follow the new way grid.
    # Dec 7: "Arrow, feature by feature" (the platform pages' explorer, one feature per product) follows the sample calls.
    # Dec 7: the whole platform list (fullplat.py) sits near the end, after integrations and before the FAQ (moved down at Yaniv's request).
    from calls import strip as calls, HOME_PICK
    from fullplat import section as fp_section
    # Dec 9 (later), Yaniv: only four calls on the home page (calls.HOME_PICK); the AI receptionist page keeps all thirteen.
    # Dec 8, Yaniv: new patient booking is the first (default) sample call on the home page, prescription refill second. Same audio, just reordered.
    # Dec 9, Yaniv: the calls slide sideways on iPhones as you scroll (calls.strip), all thirteen, same order and audio.
    from fullplat import section as fullplat
    # Dec 8: the animated "With Arrow" demo follows the old way; the new way becomes the Lupa-style feature grid (pgrid.pgrid).
    # The four new-way cards (pgrid.pgroups) and the 17-job hub (integrate) moved to /platform at Yaniv's request.
    from demo_scenes import section as demo
    # Dec 8 (later): Cortea-style reformat. A left-aligned hero with the app panel and a clinician portrait, then the
    # "one patient, one day" scroll, a "Built for" photo row, and tinted feature tiles in place of "feature by feature".
    import homeparts as hp
    # Dec 8 (evening), Yaniv: "just want the order right". The story runs promise, your day, the problem, the answer, proof,
    # the details, who it's for, then everything and the close:
    # hero (the OS, opening straight into the Today dashboard) -> the whole clinic day (clinician and front office) ->
    # the old way -> meet Arrow AI -> one record (chart, claim, conversation) -> the inbox demo -> sample calls ->
    # the admin, handled (tiles) -> built for -> the full platform list -> FAQ -> close.
    # Dec 8 (night), Yaniv: the chart, the claim and the conversation comes straight after the hero; the hub switcher follows it.
    # Dec 8 (design pass, approved by Yaniv): one section per idea. The hubs switcher carries the product tour, so the
    # chart/claim/conversation scroll, the CFO block and the Inbox/Billing/Growth/Ask Anna demo are no longer repeated here
    # (all three still live on /platform and the product pages). The 36-tool list stays.
    # Dec 8 (late), Yaniv: the "admin, handled" six-card watercolor grid is gone; every card's page is still linked
    # from the hubs switcher and the 36-tool list below.
    # Dec 8 (late night), Yaniv: "move explore the hubs to the bottom of the page", so the hub switcher sits just above the close.
    # Dec 9, Yaniv: the chart, the claim and the conversation is back, straight after the hero (stack_html, built in build.py).
    # Dec 9 (afternoon), Yaniv: "From a dozen vendors to one system" moves up to sit right after the module tour in the hero.
    # Dec 9 (evening), Yaniv: the whole platform list is folded into the vendors section at the end (one section).
    # Dec 9 (later), Yaniv: "update slider section to same feel as hero, and move to very end". The slider now uses the
    # hero's layout and type and is the last section before the closing call to action.
    # Dec 9 (night), Yaniv: "for some reason i liked the previous list of features much more". The whole platform list
    # (fullplat.section) is back as its own section after integrations, as before the vendors fold-in.
    # Dec 10, Yaniv: "move the see our hub thing to other pages that it's relevant on". Explore the hubs now lives on
    # /platform (under the six hubs diagram) and /features (under the hero), not on the home page.
    # Dec 9 (night), Yaniv: "Questions, move to bottom". The FAQ is the last section before the closing call to action.
    # Dec 11, Yaniv ("push all" on the August Health review; no proof section until there is traction): the 40-tool list
    # leaves the home page (it stays on /platform and /features), Book a demo is the one button, and a founder line
    # (homeparts.FOUNDER_LINE, hidden until set) sits just above the close.
    # Dec 14, Yaniv: the hero is just the app window, zooming in to the film and then turning into the four sections
    # (EMR, RCM, CRM, Practice Ops & Finance) to scroll through the whole platform (hp.platform_hero). The chart, the
    # claim and the conversation (stack_html) leaves the home page, since the four sections now cover it. Emily's visit
    # moves down to be the last section before the questions.
    # Dec 14 (later), Yaniv: the chart, the claim and the conversation (EMR, RCM, CRM) is back as the second section, with
    # real app windows (stack_html).
    # Dec 17, Yaniv: "put pricing calculator on the home page like ona". It sits after Emily's visit, before the
    # questions, and the hero's See pricing button lands on it (build.home_calc).
    # Dec 17, Yaniv (Lupa's feature grid: "can we bring this to home page too with that feature that when you scroll
    # over a feature it has the animation", "make it for medicine"): the medical feature grid (pgrid.pgrid) comes back
    # right after the chart, the claim and the conversation.
    # Dec 17: the "Built by a team and experts from" ribbon sits right under the hero, as on Ona's page.
    # Dec 18, Yaniv ("Build similar strong and clear home page for web", ona.health as the reference): one promise and one
    # app window in the hero, then the three layers (EMR, RCM, CRM) with a paragraph and a picture each, the sample calls,
    # plain grouped lists of the rest of the platform and of the practices it serves, pricing, questions and the close.
    # The pinned scroll tour, the chart/claim/conversation stack, the feature grid, the old-way comparison and Emily's
    # day leave the home page; each still lives on its own page.
    import home2, features
    h1, _ = hp.HZ_HEAD
    sub = ("Arrow answers your phones, drafts your notes and sends your claims from one patient record, so your team "
           "stops typing the same visit into five systems.")
    # Dec 18 (later), Yaniv: "make it a smaller window that zooms in like before with the phone too". The hero is the
    # pinned scroll tour again (hp.platform_hero): a smaller window under the headline zooms in as you scroll and steps
    # through EMR, RCM and CRM, with the iPhone beside it. Book a demo stays the one button.
    return (hp.platform_hero(with_phone=True, sub=sub, see_pricing=False) + home2.layers() + calls(pick=HOME_PICK, lang=True, one=True)
            + home2.platform_list(features.COUNT) + home2.practices_list(n_spec) + calc_html
            + (faq(faq_html) if faq_html else "") + hp.founder_band() + close(a="santamonica", quiet_trial=True))

# Home "feature by feature": one feature from each product, each swapping in the real app screen for it.
TOUR = [("Ambient AI scribe", "Listens with consent and drafts the note in your template, with codes suggested and orders queued for you to sign.", "visit"),
        ("Scheduling and online booking", "Provider calendars, rooms, waitlists and online booking, with reminders that go out on their own.", "schedule"),
        ("Patient inbox", "Texts, email, calls, voicemail and secure messages on one timeline per patient, with replies drafted for you.", "inbox"),
        ("Claims and billing", "Codes flow from the signed note into a scrubbed claim, tracked on one board from prior auth to paid.", "rcm"),
        ("Prescribing and dispensing", "Send prescriptions from the note with interaction checks, and dispense supplements from the chart.", "pharmacy"),
        ("Ask Anna", "Ask a plain-language question across patients, claims and payments, then turn the answer into a task.", "ask"),
        ("Owner view", "Revenue, margin and payer mix next to every visit, so a payer paying less shows up the week it starts.", "owner")]

def tour():
    from devices import screen
    import fsections as fs
    head = ('<div class="lp-head split tour-head"><div><h2>Arrow, feature by feature. '
            '<span class="mute">From the first call to the deposit, on one patient record.</span></h2></div>'
            f'<a class="fb fb-white" href="/platform">Explore the platform{ARROW}</a></div>')
    ex = fs.explorer([(E(n), E(d), sh) for n, d, sh in TOUR], screen, "Arrow features")
    return f'<section class="lp lp-tour" id="features"><div class="frame">{head}<div class="tour-panel">{ex}</div></div></section>'

PATIENT_FACE = {"Mateo Reyes": "m-08", "Rafael Nakamura": "m-10", "Yolanda Okafor": "f-10", "Omar Murphy": "m-10", "Rajesh Jablonski": "m-02"}

# Dec 17, Yaniv: "add a ribbon to the home page with logos from Cedars-Sinai Medical center, Stony brook medical center,
# Apple, University of Wisconsin Biomedical Engineering, Deloitte, Uber, UCLA medicine, Westchester medical center", like
# Ona's "Built by a team and experts from" strip. Official logo files from Brandfetch in website/img/team/, shown in
# grey. (name, file, height in px so the marks look the same size)
SHOW_BUILT_WITH = False  # 2026-12-17: ribbon taken off the homepage for now; set True to bring it back
BUILT_WITH = [  # health systems alternate with tech and universities, strongest names first; no two of a kind touch, even across the loop
    ("Cedars-Sinai", "cedars-sinai.svg", 38), ("Apple", "apple.svg", 34), ("Novant Health", "novant-health.svg", 28),
    ("UCLA", "ucla.svg", 28), ("Stony Brook Medicine", "stony-brook-medicine.png", 42), ("Uber", "uber.svg", 26),
    ("Westchester Medical Center", "westchester-medical-center.svg", 40), ("Deloitte", "deloitte.svg", 24),
    ("University of Wisconsin-Madison", "uw-madison.svg", 42)]

def built_with():
    """Ribbon under the hero: the places the team and its experts come from, scrolling slowly. The list is drawn twice
    so the loop is seamless; the copy is hidden from screen readers and, with reduced motion, from view."""
    if not (SHOW_BUILT_WITH and BUILT_WITH):
        return ""
    def row(hide):
        lis = "".join(f'<li><img src="/img/team/{f}" alt="{"" if hide else E(n)}" height="{h}" style="height:{h}px" loading="lazy" decoding="async"></li>' for n, f, h in BUILT_WITH)
        return f'<ul class="bw-l"{" aria-hidden=\"true\"" if hide else ""}>{lis}</ul>'
    return (f'<section class="bw" aria-label="Built by a team and experts from"><p class="bw-t">Built by a team and experts from</p>'
            f'<div class="bw-m"><div class="bw-tr">{row(False)}{row(True)}</div></div></section>')

def lhero(top=True):
    """Home hero: dotted page, a big centred headline, one button, then the product. Scrolling zooms the app window
    up to full size while Arrow's result cards rise in around it."""
    from devices import screen_img
    from content import TAGLINE
    chk = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
    badges = "".join(f'<li>{chk}{b}</li>' for b in ["One login, one patient record", "Free data migration", "Built with clinicians"])
    lines = " ".join(f'<span class="ln">{E(l)}</span>' for l in HEADLINE_LINES)
    tag_main = TAGLINE.split(". ", 1)[0]
    # A patient's photo must match the app exactly: these are the app's own demo headshots (app/public/faces, copied to
    # img/faces), picked by the app's facePhoto() for that patient. Look up the face in the running demo before adding a patient.
    who = lambda n, name, meta: (f'<div class="lz-who"><img src="/img/faces/{PATIENT_FACE[name]}.webp" width="96" height="96" alt="" loading="lazy" decoding="async">'
                                 f'<p><b>{name}</b><small>{meta}</small></p></div>')
    mateo = who("mateo", "Mateo Reyes", "62 · New patient")
    def job(when, agent, done, body, face=""):
        return card(done, None, f'<p class="lz-when"><span>{when}</span><b>{agent}</b></p>' + face + f'<p class="hc-s">{body}</p>', "l", ai=True)
    cards = [
        # One patient, one day: five jobs Arrow did for Mateo, in order. (class, target point on the stage in %, card):
        # each card points at the part of the chart or phone it changed.
        ("c1", "2,27.5", job("7:52 AM", "Anna, AI receptionist", "Call answered, visit booked", "Checked his Cigna plan and booked a new patient visit for 1:40 PM.",
              who("mateo", "Mateo Reyes", "62 · New patient"))),
        ("c2", "34.6,39.2", job("1:52 PM", "AI scribe", "Note drafted for review", "Drafted from the visit recording for Dr. Moreno, who edited and signed it.")),
        ("c3", "2,46.9", job("1:58 PM", "Claims agent", "Claim sent", '<code>99204</code> <code>M54.16</code> Eligibility active.')),
        ("c4", "2,50.2", job("2:01 PM", "Payments", "$40 copay collected", "Tap to Pay at checkout, posted to the practice's books.")),
        ("c5", "100.1,51.4", job("6:00 PM", "Owner brief", "Day closed", "38 visits, $12,480 collected, 2 denials fixed. Bank feed reconciled.")),
    ]
    cs = ('<div class="lz-list" role="list" aria-label="One patient, one day: the admin Arrow handled around the visit"><p class="lz-what" aria-hidden="true">One patient, one day</p>'
          + "".join(f'<div class="lz-card {k}" role="listitem" data-to="{t}">{c}</div>' for k, t, c in cards) + '</div><svg class="lz-lines" aria-hidden="true"></svg>')
    top_html = f'''<div class="lh-c">
<p class="lh-eye">{si("spark")}{E(tag_main)}</p>
<h1 class="lh-h1">{lines}</h1>
<p class="lh-sub">{E(HERO_SUB)}</p>
<p class="lh-btn"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="fb fb-white" href="/trial">Start 14-day free trial</a></p>
<ul class="lh-badges">{badges}</ul></div>'''
    return f'''<section class="lh{"" if top else " lh-solo"}">{top_html if top else ""}
<div class="lz" data-lz><div class="lz-pin">
<h2 class="lz-tag">Follow one patient through one day. <span>Dr. Moreno saw Mateo, and Arrow handled the admin around the visit.</span></h2>
<div class="lz-stage"><div class="lz-win"><div class="lz-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div><img src="/img/app/hero-chart-1600.webp?v=20261207c" srcset="/img/app/hero-chart-1600.webp?v=20261207c 1600w, /img/app/hero-chart-2400.webp?v=20261207c 2400w, /img/app/hero-chart-3200.webp?v=20261207c 3200w" sizes="(max-width: 900px) 94vw, 1080px" width="3200" height="1936" alt="Arrow AI: a patient's chart with the full app menu, a signed visit note, the problem list, medications, vitals and an abnormal lab" fetchpriority="high" decoding="async"></div>
<div class="lz-ph">{screen_img("today", "m", "(max-width: 900px) 40vw, 250px")}</div>{cs}</div>
</div></div></section>'''

def newgrid(pg):
    from pgrid import pgrid as grid, pgroups
    h = ('<div class="lp-head"><h2>Meet Arrow AI. <span class="mute">It replaces your stack of tools with one system for the chart, the patient inbox, the AI agents and billing.</span></h2></div>')
    if pg == "cards":  # the four cards with their feature lists, now on /platform
        return f'<section class="lp lp-new lp-new-fit"><div class="frame">{pgroups(head=h)}</div></section>'
    return f'<section class="lp lp-new lp-new-grid"><div class="frame">{grid(head=h, sec="pgrid-sec lp-pgrid")}</div></section>'

# "Everything in one system": the practice's six hubs sit in two calm columns around Arrow, joined to it by hairlines
# (Dec 8, Yaniv: name each function a hub, e.g. a CFO hub for Plaid, an Owner hub; keep it clean and on one screen).
# Hub names match the home hero tabs. Every feature listed is in the app today; icons are pgrid.I keys.
IG = [("Clinical hub", "ehr", "scribe", "The scribe drafts the note and the clinician signs it.",
       [("Ambient scribe", "scribe"), ("E-prescribing", "erx"), ("Lab results", "labs")]),
      ("Front desk hub", "crm", "agent", "Calls answered and visits booked, nights and weekends too.",
       [("AI receptionist", "agent"), ("Online booking", "booking"), ("Texts", "sms")]),
      ("Marketing hub", "mkt", "recall", "Recalls, review requests and reminders for patients who are due back.",
       [("Recall campaigns", "recall"), ("Review requests", "star"), ("Smart audiences", "waitlist")]),
      ("Billing hub", "rcm", "claims", "Claims are built from the signed note, and denials come back with a fix drafted.",
       [("Eligibility", "elig"), ("Claims and ERAs", "claims"), ("Denial queue", "denials")]),
      ("CFO hub", "fin", "bank", "Bank feeds and payments, with your cash position next to them.",
       [("Plaid bank feeds", "bank"), ("Online payments", "pay"), ("Tap to Pay", "tap")]),
      ("Owner hub", "own", "owner", "See how the practice is doing, and ask Anna about any number.",
       [("Owner view", "owner"), ("Ask Anna", "ask"), ("Booking sources", "noshow")])]

def integrate():
    from brand import icon_svg
    from pgrid import _svg
    def hub(i, name, g, icn, line, feats):
        fs = "".join(f'<li>{_svg(k, "ig-fi", 15)}{E(t)}</li>' for t, k in feats)
        return (f'<li class="ig-hub g-{g}" style="--i:{i}"><div class="ig-ht"><span class="ig-hi">{_svg(icn, "ig-ic", 20)}</span>'
                f'<h3>{E(name)}</h3></div><p>{E(line)}</p><ul class="ig-fs">{fs}</ul></li>')
    left = "".join(hub(i, *h) for i, h in enumerate(IG[:3]))
    right = "".join(hub(i + 3, *h) for i, h in enumerate(IG[3:]))
    # hairlines from each card's inner edge to the core; y at the centre of rows 1-3 (rows are equal height)
    def wires(side):
        x0, x1 = (0, 100) if side == "l" else (100, 0)
        d = "".join(f'<path d="M{x0} {y:.3f} H50 V50 H{x1}"/>' for y in (16.667, 50, 83.333))
        return f'<svg class="ig-wire ig-w{side}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{d}</svg>'
    core = (f'<div class="ig-core">{icon_svg("ig-mk")}<b>Arrow</b><span>One patient record</span>'
            '<ul class="ig-rings"><li>EHR</li><li>RCM</li><li>CRM</li></ul></div>')
    return (f'<section class="ig" data-ig><div class="ig-w"><div class="ig-head">'
            '<h2>The app has six hubs, <span class="mute">one for each part of the practice.</span></h2>'
            '<p class="ig-sub">They all read and write the same patient record. AI handles the admin in each hub, and clinicians keep the clinical decisions.</p></div>'
            f'<div class="ig-stage"><ul class="ig-col ig-l" aria-label="Hubs">{left}</ul>{wires("l")}{core}{wires("r")}'
            f'<ul class="ig-col ig-r" aria-label="More hubs">{right}</ul></div>'
            f'<p class="ig-cta"><a class="fb fb-dark" href="/platform">Explore the platform{ARROW}</a></p></div></section>')

# Manifesto: five beats, each a large statement revealed word by word on scroll, then a normal paragraph.
# Every claim here is true of Arrow today (see showcase.LAYER_DESC); keep it that way when editing.
MANIFESTO = [
    ("Most practices are held together by people copying data from one system to the next.",
     "The schedule lives in one product and the chart in another. A scribe was added on top last year, billing runs through a service you reach by email, and the phone line takes messages. None of them were designed to share a record, so your staff become the integration, retyping names, dates and codes from screen to screen."),
    ("Every copy costs a minute. The minutes turn into evenings.",
     "Notes get finished after the kids are asleep. Claims wait because nobody had time to key them, and balances sit because nobody had time to chase them. It never shows up as a line on a report. It shows up as burnout, slower cash, and less attention for the patient in the room."),
    ("Clinicians should spend their judgment on patients, not on software.",
     "So Arrow takes the repetitive work and leaves the decisions with people. The scribe drafts the note, codes are suggested from it, and replies are drafted for your team to send. Nothing Arrow adds to a chart is filed until a clinician signs it."),
    ("So we built one system where there used to be five.",
     "Arrow puts the EHR, the revenue cycle and the patient CRM on a single record. The visit becomes the note, the signed note becomes the claim, and the follow-up text lands on the same timeline. Eligibility checks, an AI receptionist that books visits, and prescriptions and refills sent from the chart all live in that same system, with nothing to retype between them."),
    ("You take care of the patient. Arrow takes care of the rest.",
     "The calls, the notes, the codes, the claims and the follow-ups are ours to carry. What stays with you is the part only a clinician can give: attention, judgment and reassurance. That is the practice we are building for, and we are only getting started."),
]

def manifesto():
    beats = ""
    for i, (big, para) in enumerate(MANIFESTO):
        ws = big.split()
        words = " ".join(f'<span style="--i:{k}">{E(w)}</span>' for k, w in enumerate(ws))
        beats += f'<div class="mf-b" data-mf style="--n:{len(ws)}"><h2 class="mf-s">{words}</h2><p class="mf-p">{E(para)}</p></div>'
    ph = ('<figure class="mf-ph"><img src="/img/land/meadow-960.webp" srcset="/img/land/meadow-960.webp 960w, /img/land/meadow-1800.webp 1800w" '
          'sizes="(max-width: 900px) 100vw, 880px" width="1800" height="1237" alt="A soft meadow of wildflowers in morning light" loading="lazy" decoding="async"></figure>')
    return (f'<section class="mf" aria-label="Why we built Arrow"><div class="mf-w"><p class="mf-eye">Why we built Arrow</p>{ph}{beats}'
            '<p class="mf-sig">The Arrow AI team</p>'
            '<div class="mf-cta"><p>See Arrow on your own workflows in a short live walkthrough.</p>'
            f'<a class="lbtn" href="/demo">Book a demo{ARROW}</a></div></div></section>')

def shipping():
    """Feedback loop: what we ship and how often. Every figure is computed from merged pull requests (releases.py)."""
    import datetime
    from releases import RELEASES, stats
    st = stats()
    fmt = lambda d: datetime.date.fromisoformat(d).strftime("%b %-d") if isinstance(d, str) else d.strftime("%b %-d")
    rows = "".join(f'<li><time datetime="{d}">{fmt(d)}</time><div><p>{E(t)}</p><span class="sh-tag sh-{g.lower()}">{g}</span></div></li>' for d, g, t, _ in RELEASES[:12])
    stat = (f'<div class="sh-st"><p class="sh-k">Since {fmt(st["since"])}</p><p class="sh-v">{st["count"]}<small>releases</small></p></div>'
            f'<div class="sh-st"><p class="sh-k">Between releases</p><p class="sh-v">{st["gap"][0]}<small>{st["gap"][1]} on average</small></p></div>')
    return (f'<section class="sh"><div class="sh-w"><div class="sh-l"><p class="sh-eye">Built with clinicians</p>'
            '<h2>Tell us what’s missing. Watch it ship.</h2>'
            '<p class="sh-p">Arrow is shaped by the practices that use it. Requests go straight to the people building the product, and every change is written up, dated, in the release notes.</p>'
            f'<div class="sh-stats">{stat}</div>'
            f'<p class="sh-btns"><a class="sh-b" href="mailto:team@runonarrow.com?subject=Feature%20request">Request a feature</a><a class="sh-link" href="/releases">All release notes{ARROW}</a></p></div>'
            f'<div class="sh-card" aria-label="Recent releases"><div class="sh-hd"><span><i></i>Shipping</span><span>{st["count"]} releases</span></div><ol class="sh-list">{rows}</ol></div>'
            '</div></section>')
