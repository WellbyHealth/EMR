"""Arrow for Surgery: the surgery center film and interactive demo (surgery.runonarrow.com/tour).

Dec 17, Yaniv: "create a new separate video and demo now for surgery given what you saw" (mirahealth.care, and what the
owner of an ASC like Gramercy would want to see), then "surgery.runonarrow.com should be the new concept that plugs into
the EMR ... and I want a video and demo on that".

One sample surgery center (Crestline Surgery Center, sample data) through one day, with Arrow working inside the EMR the
center already has: case readiness the day before, Anna's pre-op call, the op note, coding the facility claim, a denial,
the owner view, and how Arrow reads from and writes back to the EMR.

The same page is the demo and the film's source. /tour plays each scene on the page, waiting at the highlighted button.
/tour?film plays the whole timeline on one 16:9 stage, with a cursor pressing each button, and is filmed by
stepping window.__seek(t) (see surgery-src/film_tour.cjs). Every animation is a function of the scene's own time, so a
frame at a given time always looks the same.

Voices (ElevenLabs): narrator Courtney (Friendly & Conversational, the voice of Arrow's other films), Anna is DeeDee,
and Maria is Eryn (trained on a real conversation). All levels normalized to -16 LUFS.
"""
import html, json, os

E = html.escape
FILM_V = "20261217a"

# global start of each scene in the film, and each scene's length (the next start, or the end)
STARTS = {"title": 0.0, "board": 2.6, "call": 28.6, "note": 77.7, "claim": 96.0, "denial": 107.6, "owner": 116.2, "emr": 126.6, "end": 140.4}
FILM_END = 148.5

# narration (global start, text) for the film's captions and the demo's side panel
NARR = [
    (2.8, 10.91, "It's Tuesday afternoon at Crestline Surgery Center. Arrow reads tomorrow's schedule from the center's EMR, and checks every case for what it still needs."),
    (11.4, 28.06, "Nineteen cases are ready, and three aren't. One is missing a cardiac clearance, one has a prior auth that's still pending, and one has an H&P that's more than 30 days old. Arrow is already following up on all three, so your team finds out today, instead of at six tomorrow morning."),
    (29.0, 35.0, "That evening, a patient calls with a question about her surgery. Anna, Arrow's receptionist, picks up."),
    (73.2, 77.01, "Maria's ride home is on her chart now, and her case moves to ready."),
    (78.2, 91.14, "The next morning, after Maria's knee scope, Dr. Hale dictates a few sentences on his phone. Arrow drafts the op note from his preference card, and asks about the one thing he left out: whether he treated one meniscus or both."),
    (92.4, 106.91, "He answers, signs, and the note goes back into the EMR. Because both were treated, Arrow codes the case as 29880, not 29881, and checks the facility claim against the payer's rules before your biller ever sees it."),
    (108.0, 115.43, "When a payer denies a claim anyway, Arrow reads the reason, finds the missing piece in the chart, and drafts the appeal for your team to send."),
    (116.6, 125.94, "And as the owner, you see the whole center in one place: this week's cases, the ones that were fixed ahead of time, and what each payer and each surgeon has collected."),
    (127.0, 139.75, "Arrow works inside SIS, HST Pathways, Provation, and the EMRs your surgeons already use, so your staff keep the system they know. Most centers start with one piece, like case readiness or the phones."),
    (140.9, 145.76, "See it on your own cases. Book a demo at surgery.runonarrow.com."),
]
# the call, in the order it plays (speaker, global start, length in seconds, text). Times are where each line sits in
# audio/tour/call.mp3 plus the call's start (CALL_AT).
CALL_AT = 35.5
CALL = [
    ("a", 35.5, 3.08, "Crestline Surgery Center, this is Anna. How can I help?"),
    ("p", 38.9, 5.81, "Hi, um, I'm having my knee done tomorrow, and I totally forgot what time I'm supposed to get there."),
    ("a", 45.0, 3.15, "No problem. Can I have your first name and date of birth?"),
    ("p", 48.45, 3.41, "It's Maria. June 2nd, 1968."),
    ("a", 52.2, 10.36, "Thanks, Maria. You're with Dr. Hale at 7:30, so please be here by 6:15, and nothing to eat or drink after midnight. Who's driving you home afterward?"),
    ("p", 62.9, 1.74, "Oh, my husband, Tom."),
    ("a", 64.95, 5.29, "Great. I've added Tom as your ride, and I'm texting you the address and parking details now."),
    ("p", 70.55, 2.11, "Perfect. Thank you so much."),
]

# the demo's side panel, one entry per scene that the demo shows (the film's title card is film only)
STEPS = [
    ("board", "The day before", "Arrow checks tomorrow's cases", "Arrow reads tomorrow's schedule from the center's EMR and checks every case for its clearance, prior auth, H&P, consents and pre-op call. Three cases aren't ready, and Arrow is already following up on each one, so your team finds out the afternoon before and not at 6 a.m.", "See what Arrow is doing"),
    ("call", "The evening before", "Anna answers a patient's pre-op call", "Maria calls at 7 p.m. to ask when to arrive. Anna, Arrow's receptionist, checks who she is, reads the center's own pre-op instructions, confirms her ride home and texts her the address. Her case moves to ready, and the call is saved to her chart in the EMR.", "Play the call"),
    ("note", "Surgery day", "The op note drafts itself, and Arrow asks what's missing", "After the case, Dr. Hale dictates a few sentences on his phone. Arrow drafts the op note from his preference card and asks the one thing the coding depends on. He answers, signs, and the note is written back to the center's EMR.", "Answer the question"),
    ("claim", "Surgery day", "Arrow codes the facility claim from the signed note", "Because both menisci were treated, the case codes as 29880 and not 29881. Arrow checks the claim against the payer's rules, matches the prior auth and the laterality, and your biller reviews it instead of keying it in.", "Approve the claim"),
    ("denial", "Two weeks later", "A denial comes back with the fix already found", "A payer denies a shoulder case for a missing prior auth. Arrow reads the denial, finds the approval that was faxed in on November 30, and drafts the appeal with it attached for your team to send.", "Review the appeal"),
    ("owner", "Any day", "The owner sees the whole center", "Cases, cancellations caught ahead of time, and what each payer and each surgeon has collected, on one screen. The numbers here are sample data.", None),
    ("emr", "How it connects", "Arrow works inside the EMR you already use", "Arrow reads the schedule, charts, preference cards and insurance from your EMR and writes notes, documents and case updates back to it. Your staff keep the system they know, and most centers start with one piece, like case readiness or the phones.", None),
    ("end", "Your turn", "See it on your own cases", "On a demo we connect to a copy of your schedule and show you what Arrow would have flagged this week.", None),
]

CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
ARR = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>'


def L(scene, g):
    """A global film time as the scene's own time."""
    return round(g - STARTS[scene], 2)


def sync(emr="SIS"):
    return (f'<span class="tv-sync"><i></i>Connected to {E(emr)}<b>synced 2 min ago</b></span>')


def win(body, title, emr="SIS", sub=""):
    return (f'<div class="aw"><div class="aw-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>'
            f'<div class="aw-body"><div class="aw-rail" aria-hidden="true"><b class="aw-a">A</b><span class="is-on"></span><span></span><span></span><span></span><span></span></div>'
            f'<div class="aw-main"><div class="aw-hd"><div><p class="aw-k">Crestline Surgery Center</p><h3>{E(title)}</h3>{f"<p class=aw-sub>{E(sub)}</p>" if sub else ""}</div>{sync(emr)}</div>{body}</div></div></div>')


def toast(t, text, cls=""):
    return f'<p class="tv-toast {cls}" data-t="{t}">{CHK}<span>{E(text)}</span></p>'


# ------------------------------------------------------------------ scenes
def s_title():
    return ('<div class="tv-card"><p class="tv-eye" data-t="0.2">Arrow for Surgery</p>'
            '<h2 data-t="0.5">A day at a surgery center, with Arrow working inside the EMR it already has</h2>'
            '<p class="tv-fine" data-t="1.0">Crestline Surgery Center is a sample center. Every patient, surgeon and number is sample data.</p></div>')


BOARD = [
    ("7:00", "OR 1", "Daniel R.", "Lumbar microdiscectomy", "Dr. Osei", "Aetna", "ok", "Ready", None),
    ("7:30", "OR 2", "Maria L.", "Right knee arthroscopy", "Dr. Hale", "UnitedHealthcare", "wait", "Pre-op call not done", None),
    ("7:45", "OR 3", "Helen W.", "Laparoscopic cholecystectomy", "Dr. Reyes", "Medicare Advantage", "bad", "No cardiac clearance",
     "Clearance request faxed to Dr. Lin's cardiology office at 2:14 pm. Arrow calls the office at 4:00 if it isn't back."),
    ("8:00", "OR 4", "Kevin M.", "ACL reconstruction", "Dr. Hale", "Cigna", "bad", "Prior auth pending",
     "Cigna portal checked at 2:16 pm: in clinical review. The MRI report and PT notes are attached to the request."),
    ("8:30", "OR 1", "Grace T.", "Carpal tunnel release", "Dr. Osei", "BlueCross BlueShield", "bad", "H&P is 41 days old",
     "Updated H&P requested from Dr. Osei's office, with a visit slot held for Thursday morning."),
    ("9:15", "OR 2", "Robert K.", "Shoulder arthroscopy", "Dr. Hale", "Aetna", "ok", "Ready", None),
]


def s_board():
    g = L("board", 2.6 + 15.6)  # the gate: when "Arrow is already following up" is said
    rows = ""
    for i, (tm, room, pt, proc, dr, payer, st, label, act) in enumerate(BOARD):
        t = round(1.6 + i * 0.28, 2)
        res = round(4.2 + i * 0.32, 2)
        flag = ' data-on="9.6"' if st == "bad" else ""
        rows += (f'<li class="bd-r bd-{st}" data-t="{t}"{flag}><span class="bd-tm">{tm}<small>{room}</small></span>'
                 f'<span class="bd-pt"><b>{E(pt)}</b>{E(proc)}</span><span class="bd-dr">{E(dr)}<small>{E(payer)}</small></span>'
                 f'<span class="bd-st"><em class="chk" data-out="{res}" data-t="{t}">Checking</em><em class="st" data-t="{res}">{E(label)}</em></span>')
        if act:
            k = [r for r in BOARD if r[8]].index(BOARD[i])
            rows += f'<span class="bd-act" data-t="{round(g + 0.5 + k * 0.9, 2)}"><i class="tv-spark"></i>{E(act)}</span>'
        rows += "</li>"
    stats = ('<div class="bd-stats">'
             '<div data-t="0.9"><b data-fx="count" data-n="23" data-t="0.9">23</b><span>cases tomorrow in 4 ORs</span></div>'
             '<div class="s-ok" data-t="4.4"><b data-fx="count" data-n="19" data-t="4.4">19</b><span>ready</span></div>'
             '<div class="s-bad" data-t="9.6"><b>3</b><span>need attention</span></div>'
             '<div class="s-wait" data-t="6.2"><b>1</b><span>waiting on the patient</span></div></div>')
    body = (stats + f'<ol class="bd">{rows}</ol><p class="bd-more" data-t="4.0">17 more cases, all ready</p>'
            f'<p class="tv-cta" data-t="{round(g - 3.4, 2)}"><button type="button" class="tv-go" data-gate-btn="0" data-on="{g}">{ARR}<span>See what Arrow is doing</span></button></p>')
    return win(body, "Tomorrow, Wednesday, December 18", sub="Case readiness: clearances, prior auths, H&Ps, consents and pre-op calls"), [g]


def s_call():
    play = L("call", CALL_AT)  # the gate: the call starts
    bubbles = ""
    for who, g0, d, text in CALL:
        t0 = L("call", g0)
        name = "Anna" if who == "a" else "Maria"
        bubbles += (f'<li class="cl-b cl-{who}" data-t="{t0}"><small>{name}</small>'
                    f'<span data-fx="type" data-t="{t0}" data-cps="{round(len(text) / max(d - 0.2, 0.6), 1)}">{E(text)}</span></li>')
    phone = (f'<div class="cl-ph"><div class="cl-top"><span class="cl-av">A</span><div><b>Anna</b><small>Arrow receptionist</small></div>'
             f'<span class="cl-live" data-t="{play}"><i></i>On a call</span></div>'
             f'<div class="cl-ring" data-out="{play}" data-t="0.3"><span class="cl-ico">&#9742;</span><b>Incoming call</b><small>(917) 555-0143 &middot; 7:04 pm</small>'
             f'<button type="button" class="tv-go" data-gate-btn="0" data-on="{play}">{ARR}<span>Play the call</span></button></div>'
             f'<ol class="cl-log">{bubbles}</ol></div>')
    def fld(k, v, t=None, cls=""):
        return f'<div class="cs-f {cls}"{f" data-on={chr(34)}{t}{chr(34)}" if t else ""}><dt>{E(k)}</dt><dd>{v}</dd></div>'
    ride_t = L("call", 66.3)
    card = ('<div class="cs" data-t="1.0"><p class="cs-k">Case &middot; tomorrow 7:30 am &middot; OR 2</p><h4>Maria L., 58</h4><p class="cs-p">Right knee arthroscopy with Dr. Hale</p><dl>'
            + fld("Arrive", "6:15 am", L("call", 54.6), "hl")
            + fld("Eat or drink", "Nothing after midnight", L("call", 57.6), "hl")
            + fld("Prior auth", f'{CHK} UHC approved, ref A-48213')
            + fld("Consent", f'{CHK} Signed in portal, Dec 12')
            + f'<div class="cs-f hl" data-on="{ride_t}"><dt>Ride home</dt><dd><span class="cs-q" data-out="{ride_t}" data-t="0">Not confirmed</span><span data-t="{ride_t}">Tom (husband)</span></dd></div>'
            + '</dl>'
            + f'<p class="cs-st"><span class="pill s-wait" data-out="{L("call", 73.6)}" data-t="0">Pre-op call not done</span><span class="pill s-ok" data-t="{L("call", 73.6)}">Ready</span></p></div>')
    side = (card + toast(L("call", 69.4), "Text sent: arrival time, address and parking")
            + toast(L("call", 74.4), "Call note and ride home saved to Maria's chart in SIS", "emr"))
    return win(f'<div class="cl">{phone}<div class="cl-side">{side}</div></div>', "Calls", sub="Anna answers when the front desk has gone home"), [play]


def s_note():
    ask, sign = L("note", 90.9), L("note", 94.0)
    dict_ = "Right knee scope. Partial meniscectomy, trimmed back to a stable rim. Cartilage looked okay. No complications."
    phone = (f'<div class="on-ph" data-t="0.4"><p class="on-k"><i class="tv-rec" data-t="1.0" data-out="6.4"></i>Dr. Hale is dictating</p>'
             f'<p class="on-d" data-fx="type" data-t="1.2" data-cps="22">{E(dict_)}</p>'
             f'<div class="on-q" data-t="{L("note", 87.6)}"><p><b>One question before you sign</b>Did you trim the medial meniscus, the lateral, or both? It changes the code.</p>'
             f'<div class="on-opts"><span>Medial</span><span>Lateral</span><button type="button" class="tv-go sm" data-gate-btn="0" data-on="{ask}">Both</button></div></div></div>')
    sec = [("Pre-op diagnosis", "Tears of the medial and lateral meniscus, right knee", 3.0, "From the H&P in SIS"),
           ("Procedure", "", 3.6, ""),
           ("Anesthesia", "General, with a local block", 4.2, "Preference card"),
           ("Description", "Anterolateral and anteromedial portals. Diagnostic arthroscopy of all three compartments. Torn meniscus trimmed to a stable rim with a shaver and biter. Portals closed with 3-0 nylon.", 4.8, "Preference card and dictation"),
           ("Findings", "Cartilage intact. No loose bodies.", 6.0, "Dictation"),
           ("Complications", "None", 6.4, "Dictation")]
    rows = ""
    for k, v, t, src in sec:
        if k == "Procedure":
            v = (f'<span class="on-old" data-out="{ask + 0.4}" data-t="0">Partial meniscectomy, right knee <em class="miss">Which meniscus?</em></span>'
                 f'<span class="on-new" data-t="{ask + 0.4}">Partial medial and lateral meniscectomy, right knee</span>')
            rows += f'<div class="on-s on-proc" data-t="{t}" data-on="{ask + 0.4}"><dt>{k}</dt><dd>{v}</dd></div>'
        else:
            rows += f'<div class="on-s" data-t="{t}"><dt>{k}</dt><dd>{E(v)}<small>{E(src)}</small></dd></div>'
    note = (f'<div class="on-note" data-t="2.4"><p class="on-nk">Op note draft &middot; Maria L. &middot; Dec 18, OR 2</p><dl>{rows}</dl>'
            f'<p class="on-sign"><span class="on-signed" data-t="{sign + 0.3}">{CHK} Signed by Dr. Hale at 9:12 am</span>'
            f'<button type="button" class="tv-go" data-gate-btn="1" data-on="{sign}" data-t="{ask + 0.9}" data-out="{sign + 0.3}">{ARR}<span>Sign the note</span></button></p></div>')
    return (win(f'<div class="on">{phone}{note}</div>{toast(sign + 0.9, "Signed op note written back to the case in SIS", "emr")}', "Op note", sub="Drafted from the preference card and a few spoken sentences"), [ask, sign])


def s_claim():
    ok = L("claim", 96.0 + 9.4)
    checks = [("Every billed line is supported by the signed note", 3.4), ("Laterality matches: right knee, modifier RT", 4.3),
              ("Prior auth A-48213 matches the CPT code billed", 5.2), ("Checked against UnitedHealthcare's commercial policy", 6.1)]
    ch = "".join(f'<li data-t="{t}">{CHK}<span>{E(x)}</span></li>' for x, t in checks)
    body = (f'<div class="fc"><div class="fc-claim" data-t="0.2"><p class="fc-k">Facility claim &middot; Maria L. &middot; Dec 18 &middot; UnitedHealthcare</p>'
            f'<table><thead><tr><th>Code</th><th>Description</th><th>Diagnoses</th></tr></thead><tbody>'
            f'<tr class="fc-main" data-on="1.6"><td><span class="fc-old" data-t="0.5" data-out="1.6">29881</span><b class="fc-new" data-t="1.6">29880</b><small>RT</small></td>'
            f'<td>Knee arthroscopy with meniscectomy, medial <i data-t="1.6">and</i> lateral</td><td>S83.241A<br>S83.281A</td></tr></tbody></table>'
            f'<p class="fc-why" data-t="2.2">Changed from 29881 because the signed note documents both menisci (Procedure, line 1).</p></div>'
            f'<div class="fc-side"><ul class="fc-checks">{ch}</ul>'
            f'<p class="fc-st"><span class="pill s-wait" data-out="{ok + 0.3}" data-t="7.0">Ready for your biller</span><span class="pill s-ok" data-t="{ok + 0.3}">Approved for submission</span></p>'
            f'<button type="button" class="tv-go" data-gate-btn="0" data-on="{ok}" data-t="7.4" data-out="{ok + 0.3}">{ARR}<span>Approve the claim</span></button></div></div>')
    tl = [("Dec 9", "Case booked in SIS"), ("Dec 10", "Prior auth approved"), ("Dec 17", "Pre-op call by Anna"), ("Dec 18, 7:30", "Surgery, OR 2"),
          ("9:12 am", "Op note signed"), ("9:13 am", "Claim coded and checked")]
    body += ('<div class="fc-tl" data-t="0.6"><p class="fc-k">Maria\'s case, start to finish</p><ol>'
             + "".join(f'<li data-t="{round(0.8 + i * .35, 2)}"><b>{E(a)}</b><span>{E(b)}</span></li>' for i, (a, b) in enumerate(tl)) + '</ol></div>')
    return win(body, "Billing", sub="Coded from the signed note, then checked before anyone submits it"), [ok]


def s_denial():
    go = L("denial", 107.6 + 7.7)
    letter = ("Re: Robert K., DOS 12/02, CPT 29827. The claim was denied for a missing prior authorization (CARC 197). "
              "Authorization A-77120 was approved on 11/30 for this procedure and date. The approval is attached. Please reprocess the claim.")
    body = (f'<div class="dn"><div class="dn-c" data-t="0.2"><p class="fc-k">Denied &middot; Aetna &middot; Robert K. &middot; Shoulder arthroscopy, 29827</p>'
            f'<p class="dn-r"><span class="pill s-bad">CARC 197</span>Precertification or authorization absent</p>'
            f'<p class="dn-f" data-t="2.6"><i class="tv-spark"></i><span><b>Arrow found the approval in the chart.</b> Auth A-77120, approved Nov 30, came in by fax and is filed in SIS (page 2 of the fax).</span></p>'
            f'<div class="dn-att" data-t="3.4"><span class="dn-doc">PDF</span><span>aetna-auth-A-77120.pdf<small>Attached to the appeal</small></span></div></div>'
            f'<div class="dn-l" data-t="4.0"><p class="fc-k">Appeal draft</p><p class="dn-tx" data-fx="type" data-t="4.2" data-cps="70">{E(letter)}</p>'
            f'<button type="button" class="tv-go" data-gate-btn="0" data-on="{go}" data-t="6.4" data-out="{go + 0.3}">{ARR}<span>Review and send</span></button>'
            f'<span class="pill s-ok dn-ok" data-t="{go + 0.3}">Appeal ready, approval attached</span></div></div>')
    more = [("Robert K.", "Aetna", "Missing prior auth", "Appeal drafted, approval attached", "s-ok"),
            ("Linda P.", "UnitedHealthcare", "Missing information (CARC 16)", "Corrected claim ready for review", "s-ok"),
            ("Thomas B.", "Cigna", "Medical necessity (CARC 50)", "Letter drafted for Dr. Osei to sign", "s-wait")]
    body += ('<div class="dn-q" data-t="1.4"><p class="fc-k">Open denials this week</p><ol>'
             + "".join(f'<li data-t="{round(1.6 + i * .3, 2)}"><b>{E(a)}<small>{E(b)}</small></b><span>{E(c)}</span><em class="pill {k}">{E(d)}</em></li>' for i, (a, b, c, d, k) in enumerate(more)) + '</ol></div>')
    return win(body, "Denials", sub="Each denial is read, matched to the chart and answered"), [go]


def s_owner():
    kpi = [("Cases this week", "108", 0.5), ("Caught a day or more ahead", "9", 1.0, "hl"), ("Cancelled on the day", "2", 1.5), ("Collected this week", "$1.31M", 2.0)]
    k = "".join(f'<div class="ow-k {x[3] if len(x) > 3 else ""}" data-t="{x[2]}"><b>{x[1]}</b><span>{x[0]}</span></div>' for x in kpi)
    pay = [("UnitedHealthcare", 92, "$402K"), ("Aetna", 74, "$318K"), ("Medicare and Medicare Advantage", 61, "$262K"), ("Cigna", 44, "$188K"), ("BlueCross BlueShield", 33, "$140K")]
    bars = "".join(f'<li data-t="{3 + i * .3}"><span>{E(n)}</span><i><b data-bar="{3 + i * .3},{4.2 + i * .3}" style="--w:{w}%"></b></i><em>{v}</em></li>' for i, (n, w, v) in enumerate(pay))
    surg = [("Dr. Hale", "Orthopedics", "31 cases", "$412K"), ("Dr. Osei", "Spine and hand", "24 cases", "$356K"), ("Dr. Reyes", "General surgery", "29 cases", "$298K"), ("Dr. Park", "Ophthalmology", "24 cases", "$244K")]
    sl = "".join(f'<li data-t="{5.4 + i * .3}"><b>{a}<small>{b}</small></b><span>{c}</span><em>{d}</em></li>' for i, (a, b, c, d) in enumerate(surg))
    body = (f'<div class="ow-ks">{k}</div><div class="ow"><div class="ow-p" data-t="2.6"><p class="fc-k">Collected by payer</p><ol class="ow-bars">{bars}</ol></div>'
            f'<div class="ow-p" data-t="5.0"><p class="fc-k">By surgeon</p><ol class="ow-s">{sl}</ol></div></div>')
    return win(body, "Owner view", sub="This week, Dec 15 to 19. Sample data."), []


def s_emr():
    c = ["sis", "hst", "provation"]
    n = {"sis": "SIS", "hst": "HST Pathways", "provation": "Provation", "epic": "Epic", "athena": "athenahealth", "modmed": "ModMed",
         "eclinicalworks": "eClinicalWorks", "nextgen": "NextGen", "drchrono": "DrChrono"}
    p = ["epic", "athena", "modmed", "eclinicalworks", "nextgen", "drchrono"]
    lg = lambda fs, t0: "".join(f'<li data-t="{round(t0 + i * .18, 2)}"><img src="/img/surgery/emr/{f}.webp?v=1" width="28" height="28" alt="">{n[f]}</li>' for i, f in enumerate(fs))
    starts = ["Case readiness", "Phones", "Op notes", "Coding and claims"]
    st = "".join(f'<li data-t="{9.8 + i * .3}">{E(s)}</li>' for i, s in enumerate(starts))
    body = (f'<div class="em"><div class="em-col" data-t="0.3"><p class="fc-k">Your surgery center software</p><ul class="em-l">{lg(c, .6)}</ul>'
            f'<p class="fc-k">Your surgeons\' practice EMRs</p><ul class="em-l em-sm">{lg(p, 1.4)}</ul></div>'
            f'<div class="em-mid"><p class="em-ar" data-t="3.0"><b>Arrow reads</b>schedule, charts, preference cards, insurance, faxes{ARR}</p>'
            f'<p class="em-ar back" data-t="5.0">{ARR}<b>Arrow writes back</b>signed op notes, documents, case updates, claim status</p></div>'
            f'<div class="em-a" data-t="1.8"><b class="aw-a">A</b><p>Arrow</p><small>Phones, case readiness, op notes, coding, claims, denials, payouts</small></div></div>'
            f'<p class="em-keep" data-t="7.0">Your staff keep the system they know, and your EMR stays the record.</p>'
            f'<div class="em-start" data-t="9.4"><p class="fc-k">Most centers start with one piece</p><ul>{st}</ul></div>')
    return f'<div class="tv-card em-card">{body}</div>', []


def s_end():
    return ('<div class="tv-card tv-end"><p class="tv-eye" data-t="0.2">Arrow for Surgery</p><h2 data-t="0.5">See it on your own cases.</h2>'
            '<p data-t="1.0">Arrow works inside the EMR your surgery center already uses.</p>'
            f'<p data-t="1.5"><a class="tv-book" href="/demo">Book a demo{ARR}</a></p><p class="tv-url" data-t="1.9">surgery.runonarrow.com</p></div>'), []


SCENES = [("title", s_title), ("board", s_board), ("call", s_call), ("note", s_note), ("claim", s_claim), ("denial", s_denial), ("owner", s_owner), ("emr", s_emr), ("end", s_end)]


def stage():
    keys = list(STARTS)
    out = ""
    for i, (k, fn) in enumerate(SCENES):
        r = fn()
        body, gates = (r, []) if isinstance(r, str) else r
        dur = (STARTS[keys[i + 1]] if i + 1 < len(keys) else FILM_END) - STARTS[k]
        out += (f'<section class="ts ts-{k}" data-s="{k}" data-start="{STARTS[k]}" data-dur="{round(dur, 2)}" data-gates="{",".join(str(g) for g in gates)}"'
                f'{" aria-hidden=true" if k == "title" else ""}>{body}</section>')
    return f'<div class="tv" data-tv>{out}<div class="tv-cur" aria-hidden="true"></div><p class="tv-cap" aria-hidden="true"></p></div>'


def data_js():
    caps = [[a, b, t] for a, b, t in NARR]
    return json.dumps({"caps": caps, "callAt": CALL_AT, "end": FILM_END})


def page(head, header, footer, scripts, modal, ARROW):
    steps = "".join(f'<li><button type="button" data-go="{k}"><span>{i + 1}</span>{E(t)}</button></li>' for i, (k, _, t, _, _) in enumerate(STEPS))
    hero = (f'<section class="tr-hero"><div class="tr-w"><p class="sg-eye">Arrow for Surgery</p>'
            f'<h1>Watch Arrow run a day at a surgery center, inside the EMR the center already uses.</h1>'
            f'<p class="tr-lead">One sample surgery center, from the afternoon before a full day in four ORs to the claim and the owner\'s numbers. The center keeps SIS, and Arrow does the work around it. Watch the two-and-a-half-minute video, or click through it yourself below.</p>'
            f'<p class="tr-btns"><a class="fb fb-blue" href="#film" data-play-film>Play the video{ARROW}</a><a class="fb fb-white" href="#try">Try the demo{ARROW}</a></p></div></section>')
    film = (f'<section class="tr-film" id="film"><div class="tr-w"><div class="tr-v"><video controls playsinline preload="none" width="1920" height="1080" '
            f'poster="/img/video/surgery-asc-poster.webp?v={FILM_V}" aria-label="Arrow for Surgery: a day at a surgery center, with Arrow working inside the center\'s EMR. Narrated, with captions.">'
            f'<source src="/img/video/surgery-asc-1080.mp4?v={FILM_V}" type="video/mp4" media="(min-width: 700px)"><source src="/img/video/surgery-asc-720.mp4?v={FILM_V}" type="video/mp4">'
            f'<track kind="captions" src="/img/video/surgery-asc.vtt?v={FILM_V}" srclang="en" label="English" default></video></div>'
            f'<p class="tr-fine">Sample surgery center and sample data. Voices are AI voices: the narrator, Anna, and the patient.</p></div></section>')
    demo = (f'<section class="tr-demo" id="try"><div class="tr-w"><div class="tr-dh"><h2>Click through the same day yourself. <span>Each step waits for you at the highlighted button.</span></h2></div>'
            f'<div class="tr-g"><aside class="tr-side"><ol class="tr-steps">{steps}</ol>'
            f'<div class="tr-txt" aria-live="polite"><p class="tr-k"></p><h3></h3><p class="tr-p"></p><p class="tr-hint"></p></div>'
            f'<div class="tr-nav"><button type="button" class="tr-b" data-prev>Back</button><button type="button" class="tr-b" data-replay>Replay</button><button type="button" class="tr-b tr-next" data-next>Next{ARROW}</button></div></aside>'
            f'<div class="tr-stage">{stage()}</div></div></div></section>')
    keep = ["Your EMR stays the record, and Arrow writes its work back into it", "We sign a BAA before any patient data is shared",
            "You can start with one piece, like case readiness or the phones, at one location", "Nothing is billed that the signed note doesn't support"]
    close = (f'<section class="sg sg-band"><div class="sg-w sg-split"><div class="sg-h"><h2>What you saw runs on your current systems. <span>You don\'t switch EMRs to use it.</span></h2>'
             f'<p class="sg-cta"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a></p></div><ul class="sg-list">' + "".join(f"<li>{CHK}<span>{E(x)}</span></li>" for x in keep) + '</ul></div></section>')
    desc = "A narrated video and a click-through demo of Arrow for Surgery at a sample surgery center: case readiness, Anna's pre-op call, the op note, coding, a denial and the owner view, all inside the center's existing EMR."
    steps_js = json.dumps([dict(k=k, kick=a, title=t, text=p, hint=h) for k, a, t, p, h in STEPS])
    return (head("See Arrow at a surgery center | Arrow for Surgery", desc, "/tour").replace("</head>", f'<link rel="stylesheet" href="/assets/tour.css?v={FILM_V}"></head>')
            + '<body class="sg-site tr-page">' + header + f'<main id="content">{hero}{film}{demo}{close}</main>' + footer
            + f'<script>window.TOUR={data_js()};window.TOUR.steps={steps_js}</script><script src="/assets/tour.js?v={FILM_V}" defer></script>'
            + scripts + modal + "</body></html>")


def vtt():
    """Captions for the video: the narration and the call."""
    def ts(x):
        return f"{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{x % 60:06.3f}"
    cues = [(a, b, t) for a, b, t in NARR] + [(g, g + d, ("Anna: " if w == "a" else "Maria: ") + t) for w, g, d, t in CALL]
    cues.sort()
    return "WEBVTT\n\n" + "\n".join(f"{ts(a)} --> {ts(b)}\n{t}\n" for a, b, t in cues)
