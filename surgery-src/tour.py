"""Arrow for Surgery: the surgery center film and interactive demo (surgery.runonarrow.com/tour).

Dec 17, Yaniv: "create a new separate video and demo now for surgery given what you saw" (mirahealth.care, and what the
owner of an ASC like Gramercy would want to see), then "surgery.runonarrow.com should be the new concept that plugs into
the EMR ... and I want a video and demo on that".

One sample surgery center (Crestline Surgery Center, sample data) through one day, with Arrow working inside the EMR the
center already has: case readiness the day before, Anna's pre-op call, the op note, coding the facility claim, a denial,
the owner view, and how Arrow reads from and writes back to the EMR.

The same page is the demo and the film's source. /tour plays each scene on the page, waiting at the highlighted button.
/tour?film plays the scenes on one 16:9 stage on the film's shorter timeline (FILM), with a cursor pressing each button,
and is filmed by stepping window.__seek(t) (see surgery-src/film_tour.cjs). Every animation is a function of the scene's own time, so a
frame at a given time always looks the same.

Voices (ElevenLabs): narrator Courtney (Friendly & Conversational, the voice of Arrow's other films), Anna is DeeDee,
and Maria is Eryn (trained on a real conversation). All levels normalized to -16 LUFS.
"""
import html, json, os

E = html.escape
FILM_V = "20261217c"

# each scene's start on the demo's own timeline (one long day) and the end of the last scene. Every scene below is
# written against these times, and the demo plays each scene from 0 to its length.
STARTS = {"board": 2.6, "call": 28.6, "note": 77.7, "claim": 93.3, "denial": 105.9, "owner": 121.4, "emr": 131.8, "end": 145.6}
DEMO_END = 153.7

# Dec 17, Yaniv: "the video is a bit long, can we make the whole thing no longer than 70 seconds?", then: "what happened
# to the interactive scribe with real time payer intelligence? And we are the biller. think about what was said to me by
# the ASC". The film follows what Gramercy's owner said on Dec 16: billing is outsourced and slow to catch denial trends,
# denials come from thin op notes, changing payer rules and auths that don't match what was done, and 200 surgeons won't
# use a new portal. So the film skips Anna's call (it stays in the demo) and centres on the payer-aware scribe, with
# Arrow as the biller.
# The film plays the same scenes faster. Each scene has a film start and a few (film seconds into the scene, scene time)
# keyframes, and the frames between them are interpolated, so the film skips ahead or speeds up without changing the demo.
FILM = {
    "board": (0.0, [(0, 1.4), (10.6, 20.0)]),
    "note": (10.6, [(0, 0), (9.6, 7.4), (10.6, 8.8), (19.6, 13.0), (22.4, 15.6)]),
    "claim": (33.0, [(0, 0), (3.6, 7.6), (5.0, 9.4), (9.2, 12.6)]),
    "denial": (42.2, [(0, 0), (8.0, 9.4), (11.8, 15.5)]),
    "owner": (54.0, [(0, 0), (3.6, 7.2)]),
    "emr": (57.6, [(0, 0), (7.0, 12.0)]),
    "end": (64.6, [(0, 0), (5.0, 5.0)]),
}
FILM_END = 69.6

# the film's narration (start, end, text), timed to the recorded lines
NARR = [
    (0.3, 10.04, "Arrow does your surgery center's billing, and it works inside SIS. The day before surgery, it checks every case, and chases the prior auths and clearances that aren't in yet."),
    (10.9, 20.66, "After a knee scope, Dr. Hale dictates a few sentences on his phone. Arrow drafts the op note, checks it against this patient's UnitedHealthcare rules, and texts him what's missing."),
    (21.4, 30.36, "Both menisci were treated, so the case codes as 29880, and Arrow asks UnitedHealthcare to update the auth before the claim goes out."),
    (30.44, 32.95, "He signs, and the note goes back into SIS."),
    (33.3, 41.8, "Then Arrow bills it. Once the auth update is approved, it submits a clean claim, follows it with the payer, and posts the payment back to SIS."),
    (42.5, 47.7, "When denials come back, Arrow catches the pattern at the third one, not months later."),
    (47.78, 53.55, "It fixes the cause on the cases still to come, and follows up on every open denial every thirty days."),
    (54.2, 57.15, "And you see every claim and payment in one place."),
    (57.8, 64.34, "Arrow works inside SIS, HST, and Provation, so your surgeons and staff keep the system they know."),
    (64.8, 69.42, "Arrow does your billing. Book a demo at surgery.runonarrow.com."),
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

# the demo's side panel, one entry per scene
STEPS = [
    ("board", "The day before", "Arrow checks tomorrow's cases", "Arrow reads tomorrow's schedule from the center's EMR and checks every case for its clearance, prior auth, H&P, consents and pre-op call. Three cases aren't ready, and Arrow is already chasing each one, so your team finds out the afternoon before and not at 6 a.m.", "See what Arrow is doing"),
    ("call", "The evening before", "Anna answers a patient's pre-op call", "Maria calls at 7 p.m. to ask when to arrive. Anna, Arrow's receptionist, checks who she is, reads the center's own pre-op instructions, confirms her ride home and texts her the address. Her case moves to ready, and the call is saved to her chart in the EMR.", "Play the call"),
    ("note", "Right after surgery", "The payer-aware scribe asks the surgeon what the claim needs", "Dr. Hale dictates a few sentences on his phone. Arrow drafts the op note from that and his preference card, checks it against this patient's UnitedHealthcare rules, and texts him the one question the code depends on. His answer also shows the auth no longer matches, so Arrow asks the payer to update it. He reviews and signs from the text, with no app to install, and the note goes back into SIS.", "Answer the question"),
    ("claim", "Billing", "Arrow does the billing", "Arrow codes the claim from the signed note, checks each line against the payer's rules, and submits it once the auth update is approved. It follows the claim with the payer and posts the payment back to SIS. There is no outside billing company in the loop.", "Submit the claim"),
    ("denial", "When a denial comes back", "Arrow catches the pattern at the third denial", "Three Aetna shoulder cases were denied this month for the same reason. Arrow flags the pattern, finds the cause, and checks the cases still on the schedule before they are billed. It drafts the appeal for the ones already denied, and every open denial is worked at least every 30 days.", "Review the appeal"),
    ("owner", "Any day", "The owner sees every claim and payment", "Cases, claims out the door, margin per case, and what each payer and each surgeon has collected, on one screen. The numbers here are sample data.", None),
    ("emr", "How it connects", "Arrow works inside the EMR you already use", "Arrow reads the schedule, charts, preference cards and insurance from your EMR and writes notes, documents, case updates and payments back to it. Your surgeons and staff keep the system they know.", None),
    ("end", "Your turn", "See it on your own cases", "On a demo we connect to a copy of your schedule and claims and show you what Arrow would have caught this month.", None),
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


def stack(states):
    """A status that changes over time: [(from, until or None, class, text)], each shown in turn in the same spot."""
    out = ""
    for a, b, cls, txt in states:
        out += f'<span class="pill {cls}" data-t="{a}"{f" data-out={chr(34)}{b}{chr(34)}" if b is not None else ""}>{E(txt)}</span>'
    return f'<span class="sx-st">{out}</span>'


def s_note():
    """The payer-aware scribe: dictation, a texted question, the auth mismatch, and the signature, with the payer's
    checks filling in beside the draft."""
    ask, sign = 8.8, 13.0
    dict_ = "Right knee scope. Partial meniscectomy, trimmed back to a stable rim. Cartilage looked okay. No complications."
    phone = (f'<div class="on-ph sx-ph" data-t="0.3"><p class="on-k"><span class="sx-av">A</span><span><b>Arrow</b>Text message &middot; 9:08 am</span></p>'
             f'<ol class="sx-log">'
             f'<li class="sx-b sx-me" data-t="0.9"><small><i class="tv-rec" data-t="1.0" data-out="5.8"></i>Voice memo, 0:21</small><span data-fx="type" data-t="1.2" data-cps="24">{E(dict_)}</span></li>'
             f'<li class="sx-b" data-t="6.6">Your op note draft is ready. One question first: did you trim the medial meniscus, the lateral, or both? UnitedHealthcare codes them differently.'
             f'<span class="on-opts"><span>Medial</span><span>Lateral</span><button type="button" class="tv-go sm" data-gate-btn="0" data-on="{ask}">Both</button></span></li>'
             f'<li class="sx-b sx-me" data-t="{ask + 0.3}">Both</li>'
             f'<li class="sx-b" data-t="{ask + 1.0}">Thanks. The auth on file is for one meniscus (29881), so I\'ve asked UnitedHealthcare to update it to 29880 before the claim goes out.</li>'
             f'<li class="sx-b" data-t="{ask + 2.2}">The note is ready for you to review and sign.'
             f'<button type="button" class="tv-go sm" data-gate-btn="1" data-on="{sign}" data-out="{sign + 0.3}">{ARR}<span>Review and sign</span></button>'
             f'<span class="sx-ok" data-t="{sign + 0.3}">{CHK} Signed by Dr. Hale, 9:12 am</span></li>'
             f'</ol></div>')
    sec = [("Pre-op diagnosis", "Tears of the medial and lateral meniscus, right knee", 2.6, "From the H&P in SIS"),
           ("Procedure", "", 3.0, ""),
           ("Description", "Standard portals. Diagnostic arthroscopy of all three compartments. Torn meniscus trimmed to a stable rim with a shaver and biter.", 3.4, "Preference card and dictation"),
           ("Findings", "Cartilage intact. No complications.", 4.4, "Dictation")]
    rows = ""
    for k, v, t, src in sec:
        if k == "Procedure":
            v = (f'<span class="on-old" data-out="{ask + 0.4}" data-t="0">Partial meniscectomy, right knee <em class="miss">Which meniscus?</em></span>'
                 f'<span class="on-new" data-t="{ask + 0.4}">Partial medial and lateral meniscectomy, right knee</span>')
            rows += f'<div class="on-s on-proc" data-t="{t}" data-on="{ask + 0.4}"><dt>{k}</dt><dd>{v}</dd></div>'
        else:
            rows += f'<div class="on-s" data-t="{t}"><dt>{k}</dt><dd>{E(v)}<small>{E(src)}</small></dd></div>'
    note = f'<div class="on-note" data-t="2.2"><p class="on-nk">Op note draft &middot; Maria L. &middot; Dec 18, OR 2</p><dl>{rows}</dl></div>'
    rules = [
        ("Knee and side documented", "CPT 29880 and 29881, modifier RT", [(4.0, None, "s-ok", "Done")]),
        ("Which meniscus was treated", "29881 is medial or lateral, 29880 is both", [(4.6, 6.6, "s-bad", "Missing"), (6.6, ask + 0.4, "s-wait", "Asked by text"), (ask + 0.4, None, "s-ok", "Both")]),
        ("Prior auth matches the procedure", "Auth A-48213 in the UnitedHealthcare portal", [(5.2, ask + 0.6, "s-ok", "Matches 29881"), (ask + 0.6, ask + 1.6, "s-bad", "Auth is for 29881"), (ask + 1.6, None, "s-wait", "Update sent to UHC")]),
        ("Signed by the surgeon", "Required before the claim is billed", [(5.8, sign + 0.3, "s-wait", "Waiting"), (sign + 0.3, None, "s-ok", "Signed")]),
    ]
    rl = "".join(f'<li data-t="{st[0][0]}"><span><b>{E(a)}</b><small>{E(b)}</small></span>{stack(st)}</li>' for a, b, st in rules)
    panel = (f'<div class="sx-rules" data-t="3.6"><p class="fc-k">UnitedHealthcare commercial &middot; checked as he dictates</p><ol>{rl}</ol></div>')
    body = f'<div class="on">{phone}<div class="sx-r">{note}{panel}</div></div>{toast(sign + 0.9, "Signed op note written back to the case in SIS", "emr")}'
    return win(body, "Op note", sub="Drafted from his dictation and preference card, and checked against the patient's plan"), [ask, sign]


def s_claim():
    ok = 9.4
    checks = [("Every billed line is supported by the signed note", 3.4), ("Laterality matches: right knee, modifier RT", 4.3),
              ("Prior auth updated to 29880, approved Dec 19", 5.2), ("Checked against UnitedHealthcare's commercial policy", 6.1)]
    ch = "".join(f'<li data-t="{t}">{CHK}<span>{E(x)}</span></li>' for x, t in checks)
    body = (f'<div class="fc"><div class="fc-claim" data-t="0.2"><p class="fc-k">Facility claim &middot; Maria L. &middot; Dec 18 &middot; UnitedHealthcare</p>'
            f'<table><thead><tr><th>Code</th><th>Description</th><th>Diagnoses</th></tr></thead><tbody>'
            f'<tr class="fc-main" data-on="1.6"><td><span class="fc-old" data-t="0.5" data-out="1.6">29881</span><b class="fc-new" data-t="1.6">29880</b><small>RT</small></td>'
            f'<td>Knee arthroscopy with meniscectomy, medial <i data-t="1.6">and</i> lateral</td><td>S83.241A<br>S83.281A</td></tr></tbody></table>'
            f'<p class="fc-why" data-t="2.2">Coded from the signed note, which documents both menisci (Procedure, line 1).</p></div>'
            f'<div class="fc-side"><ul class="fc-checks">{ch}</ul>'
            f'<p class="fc-st"><span class="pill s-wait" data-out="{ok + 0.3}" data-t="7.0">Clean, ready to submit</span><span class="pill s-ok" data-t="{ok + 0.3}">Submitted to UnitedHealthcare</span></p>'
            f'<button type="button" class="tv-go" data-gate-btn="0" data-on="{ok}" data-t="7.4" data-out="{ok + 0.3}">{ARR}<span>Submit the claim</span></button></div></div>')
    tl = [("Dec 9", "Case booked in SIS", 0.8), ("Dec 10", "Prior auth approved", 1.1), ("Dec 18, 9:12 am", "Op note signed, auth update sent", 1.4),
          ("Dec 19", "Auth update approved", 1.7), ("Dec 19", "Claim submitted", ok + 0.6), ("Jan 8", "Paid, and posted to SIS", ok + 1.4)]
    body += ('<div class="fc-tl" data-t="0.6"><p class="fc-k">Maria\'s claim, start to finish</p><ol>'
             + "".join(f'<li data-t="{t}"><b>{E(a)}</b><span>{E(b)}</span></li>' for a, b, t in tl) + '</ol></div>')
    return win(body, "Billing", sub="Arrow codes, checks, submits and follows every claim"), [ok]


def s_denial():
    go = 9.4
    letter = ("Re: Robert K., DOS 12/02, CPT 29827. The claim was denied for a missing prior authorization (CARC 197). "
              "Authorization A-77120 was approved on 11/30 for this procedure and date. The approval is attached. Please reprocess the claim.")
    trend = (f'<div class="dn-t" data-t="0.4"><i class="tv-spark"></i><p><b>Pattern found at the 3rd denial.</b> Aetna denied three shoulder arthroscopies (29827) this month '
             f'for a missing prior auth. Aetna now wants auth for this code at Crestline. <span data-t="1.6">Arrow added the auth check to the 4 Aetna shoulder cases still on the schedule.</span></p></div>')
    body = (trend + f'<div class="dn"><div class="dn-c" data-t="2.6"><p class="fc-k">Denied &middot; Aetna &middot; Robert K. &middot; Shoulder arthroscopy, 29827</p>'
            f'<p class="dn-r"><span class="pill s-bad">CARC 197</span>Precertification or authorization absent</p>'
            f'<p class="dn-f" data-t="3.8"><i class="tv-spark"></i><span><b>Arrow found the approval in the chart.</b> Auth A-77120, approved Nov 30, came in by fax and is filed in SIS.</span></p>'
            f'<div class="dn-att" data-t="4.4"><span class="dn-doc">PDF</span><span>aetna-auth-A-77120.pdf<small>Attached to the appeal</small></span></div></div>'
            f'<div class="dn-l" data-t="5.0"><p class="fc-k">Appeal draft</p><p class="dn-tx" data-fx="type" data-t="5.2" data-cps="70">{E(letter)}</p>'
            f'<button type="button" class="tv-go" data-gate-btn="0" data-on="{go}" data-t="7.8" data-out="{go + 0.3}">{ARR}<span>Review and send</span></button>'
            f'<span class="pill s-ok dn-ok" data-t="{go + 0.3}">Appeal sent, approval attached</span></div></div>')
    more = [("Robert K.", "Aetna", "Missing prior auth", "Appeal sent today", "Next follow-up Jan 16", "s-ok"),
            ("Linda P.", "UnitedHealthcare", "Missing information (CARC 16)", "Corrected claim sent Dec 12", "Next follow-up Jan 11", "s-ok"),
            ("Thomas B.", "Cigna", "Medical necessity (CARC 50)", "Letter sent Nov 18", "Followed up today, day 30", "s-wait")]
    body += ('<div class="dn-q" data-t="10.4"><p class="fc-k">Open denials, each worked at least every 30 days</p><ol>'
             + "".join(f'<li data-t="{round(10.6 + i * .4, 2)}"><b>{E(a)}<small>{E(b)}</small></b><span>{E(c)}<small>{E(d)}</small></span><em class="pill {k}">{E(f)}</em></li>' for i, (a, b, c, d, f, k) in enumerate(more)) + '</ol></div>')
    return win(body, "Denials", sub="Each denial is read, matched to the chart and worked until it is paid"), [go]


def s_owner():
    kpi = [("Cases this week", "108", 0.5), ("Claims out within 2 days", "104", 1.0, "hl"), ("Margin per case", "$1,840", 1.5), ("Collected this week", "$1.31M", 2.0)]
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
    starts = ["Billing", "Prior auth", "Op notes", "Phones"]
    st = "".join(f'<li data-t="{9.8 + i * .3}">{E(s)}</li>' for i, s in enumerate(starts))
    body = (f'<div class="em"><div class="em-col" data-t="0.3"><p class="fc-k">Your surgery center software</p><ul class="em-l">{lg(c, .6)}</ul>'
            f'<p class="fc-k">Your surgeons\' practice EMRs</p><ul class="em-l em-sm">{lg(p, 1.4)}</ul></div>'
            f'<div class="em-mid"><p class="em-ar" data-t="3.0"><b>Arrow reads</b>schedule, charts, preference cards, insurance, faxes{ARR}</p>'
            f'<p class="em-ar back" data-t="5.0">{ARR}<b>Arrow writes back</b>signed op notes, documents, case updates, payments</p></div>'
            f'<div class="em-a" data-t="1.8"><b class="aw-a">A</b><p>Arrow</p><small>Billing, prior auth, op notes, denials, case readiness and phones</small></div></div>'
            f'<p class="em-keep" data-t="7.0">Your staff keep the system they know, and your EMR stays the record.</p>'
            f'<div class="em-start" data-t="9.4"><p class="fc-k">What Arrow takes on for the center</p><ul>{st}</ul></div>')
    return f'<div class="tv-card em-card">{body}</div>', []


def s_end():
    return ('<div class="tv-card tv-end"><p class="tv-eye" data-t="0.2">Arrow for Surgery</p><h2 data-t="0.5">Arrow does your billing.</h2>'
            '<p data-t="1.0">It works inside the EMR your surgery center already uses, for every surgical specialty, and we sign a BAA before any patient data is shared.</p>'
            f'<p data-t="1.5"><a class="tv-book" href="/demo">Book a demo{ARR}</a></p><p class="tv-url" data-t="1.9">surgery.runonarrow.com</p>'
            '<p class="tv-fine" data-t="2.3">Crestline Surgery Center is a sample center. Every patient, surgeon and number is sample data.</p></div>'), []


SCENES = [("board", s_board), ("call", s_call), ("note", s_note), ("claim", s_claim), ("denial", s_denial), ("owner", s_owner), ("emr", s_emr), ("end", s_end)]


def stage():
    keys = list(STARTS)
    out = ""
    for i, (k, fn) in enumerate(SCENES):
        r = fn()
        body, gates = (r, []) if isinstance(r, str) else r
        dur = (STARTS[keys[i + 1]] if i + 1 < len(keys) else DEMO_END) - STARTS[k]
        out += (f'<section class="ts ts-{k}" data-s="{k}" data-start="{STARTS[k]}" data-dur="{round(dur, 2)}" data-gates="{",".join(str(g) for g in gates)}">{body}</section>')
    return f'<div class="tv" data-tv>{out}<div class="tv-cur" aria-hidden="true"></div><p class="tv-cap" aria-hidden="true"></p></div>'


def data_js():
    caps = [[a, b, t] for a, b, t in NARR]
    film = [dict(k=k, start=st, keys=[list(x) for x in ks]) for k, (st, ks) in FILM.items()]
    return json.dumps({"caps": caps, "callAt": CALL_AT, "end": FILM_END, "film": film})


def film_call():
    """The call lines the film plays, at film times: the ones after the film's call scene starts."""
    st, ks = FILM["call"]
    out = []
    for w, g0, d, t in CALL:
        loc = g0 - STARTS["call"]
        if loc >= ks[0][1]:
            out.append((w, round(st + loc - ks[0][1], 2), d, t))
    return out


# The Play the video button (tour.js does this in the filming build).
PLAY_JS = """<script>document.querySelector('[data-play-film]').addEventListener('click',function(){var v=document.querySelector('#film video');setTimeout(function(){v.play()},350)})</script>"""


def page(head, header, footer, scripts, modal, ARROW):
    steps = "".join(f'<li><button type="button" data-go="{k}"><span>{i + 1}</span>{E(t)}</button></li>' for i, (k, _, t, _, _) in enumerate(STEPS))
    hero = (f'<section class="tr-hero"><div class="tr-w"><p class="sg-eye">Arrow for Surgery</p>'
            f'<h1>Watch Arrow run a day at a surgery center, inside the EMR the center already uses.</h1>'
            f'<p class="tr-lead">One sample surgery center, from the afternoon before a full day in four ORs to the claim and the owner\'s numbers. The center keeps SIS, and Arrow does the work around it. The video runs just over a minute.</p>'
            f'<p class="tr-btns"><a class="fb fb-blue" href="#film" data-play-film>Play the video{ARROW}</a><a class="fb fb-white" href="/demo">Book a demo{ARROW}</a></p></div></section>')
    film = (f'<section class="tr-film" id="film"><div class="tr-w"><div class="tr-v"><video controls playsinline preload="none" width="1920" height="1080" '
            f'poster="/img/video/surgery-asc-poster.webp?v={FILM_V}" aria-label="Arrow for Surgery: a day at a surgery center, with Arrow working inside the center\'s EMR. Narrated, with captions.">'
            f'<source src="/img/video/surgery-asc-1080.mp4?v={FILM_V}" type="video/mp4" media="(min-width: 700px)"><source src="/img/video/surgery-asc-720.mp4?v={FILM_V}" type="video/mp4">'
            f'<track kind="captions" src="/img/video/surgery-asc.vtt?v={FILM_V}" srclang="en" label="English"></video></div>'
            f'<p class="tr-fine">Sample surgery center and sample data. The narrator\'s voice is an AI voice.</p></div></section>')
    demo = (f'<section class="tr-demo" id="try"><div class="tr-w"><div class="tr-dh"><h2>Click through the same day yourself. <span>Each step waits for you at the highlighted button.</span></h2></div>'
            f'<div class="tr-g"><aside class="tr-side"><ol class="tr-steps">{steps}</ol>'
            f'<div class="tr-txt" aria-live="polite"><p class="tr-k"></p><h3></h3><p class="tr-p"></p></div>'
            f'<div class="tr-foot"><button type="button" class="tr-hint" aria-live="polite" hidden></button><div class="tr-nav"><button type="button" class="tr-b" data-prev>Back</button><button type="button" class="tr-b" data-replay>Replay</button><button type="button" class="tr-b tr-next" data-next>Next{ARROW}</button></div></div></aside>'
            f'<div class="tr-stage">{stage()}</div></div></div></section>')
    # Jan 1, Yaniv: "no live demo (so AI etc.) doesn't pick it up". The click-through is only the film's source now, so it
    # is left out of the published page: ARROW_FILM=1 builds it back in for film_tour.cjs (don't publish that build).
    filming = os.environ.get("ARROW_FILM") == "1"
    if not filming: demo = ""
    keep = ["Your EMR stays the record, and Arrow writes its work back into it", "We sign a BAA before any patient data is shared",
            "You can start with one piece, like case readiness or the phones, at one location", "Nothing is billed that the signed note doesn't support"]
    close = (f'<section class="sg sg-band"><div class="sg-w sg-split"><div class="sg-h"><h2>What you saw runs on your current systems. <span>You don\'t switch EMRs to use it.</span></h2>'
             f'<p class="sg-cta"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a></p></div><ul class="sg-list">' + "".join(f"<li>{CHK}<span>{E(x)}</span></li>" for x in keep) + '</ul></div></section>')
    desc = "A narrated video of Arrow for Surgery at a sample surgery center: case readiness, Anna's pre-op call, the op note, coding, a denial and the owner view, all inside the center's existing EMR."
    steps_js = json.dumps([dict(k=k, kick=a, title=t, text=p, hint=h) for k, a, t, p, h in STEPS])
    return (head("See Arrow at a surgery center | Arrow for Surgery", desc, "/tour").replace("</head>", f'<link rel="stylesheet" href="/assets/tour.css?v={FILM_V}"></head>')
            + '<body class="sg-site tr-page">' + header + f'<main id="content">{hero}{film}{demo}{close}</main>' + footer
            + (f'<script>window.TOUR={data_js()};window.TOUR.steps={steps_js}</script><script src="/assets/tour.js?v={FILM_V}" defer></script>' if filming else PLAY_JS)
            + scripts + modal + "</body></html>")


def vtt():
    """Captions for the video: the narration and the call."""
    def ts(x):
        return f"{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{x % 60:06.3f}"
    cues = [(a, b, t) for a, b, t in NARR]
    if "call" in FILM:
        cues += [(g, g + d, ("Anna: " if w == "a" else "Maria: ") + t) for w, g, d, t in film_call()]
    cues.sort()
    return "WEBVTT\n\n" + "\n".join(f"{ts(a)} --> {ts(b)}\n{t}\n" for a, b, t in cues)
