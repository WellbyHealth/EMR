"""surgery.runonarrow.com home sections modelled on runonarrow.com's home page (Dec 17, Yaniv: "Use and adapt the main
home page features ... to be on surgery.runonarrow.com as its own home page", and "we do Mira and more").

Same parts and order as the main home page, told for surgical practices and surgery centers that keep their EMR:
the centred hero that opens into the platform tour (homeparts.platform_hero), the feature grid (pgrid), the "old way"
comparison (lp.oldway) and the one-patient journey (homeparts.shared_day). The markup and class names are the main
site's, so site.js and home.css drive them unchanged. The pricing calculator is left out: surgery pricing is quoted on
the demo.

Video and demo spot: the hero window plays HERO_FILM. When the surgery product video is ready, put its files in
website/img/video/<name>-1080.mp4, -720.mp4, -poster.webp and -poster-960.webp and set HERO_FILM and HERO_FILM_V. When an
interactive demo has a link, set DEMO_URL and the hero's second button becomes "Try the demo"."""
import html, os
import pgrid as pg
from tour import FILM_V as HERO_FILM_V

E = html.escape
ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'

# Dec 17, Yaniv: "make sure video on surgery.runonarrow.com is updated". The hero plays the same film as /tour (tour.py),
# a day at a surgery center. It is 16:9 and the window is a little taller, so it is fitted inside on the film's own background
# rather than cropped. Its captions are part of the picture, so the caption track is there for players but is off by default.
HERO_FILM = "surgery-asc"
HERO_FILM_LABEL = "Arrow for Surgery: a day at a surgery center, with Arrow working inside the center's EMR. Narrated, with captions."
DEMO_URL = "/tour"  # Dec 17: the surgery center video and click-through demo (tour.py)


# ------------------------------------------------------------------ hero (homeparts.platform_hero, for surgery)
HERO_FOR = "The AI operating system for surgical practices and surgery centers"
HERO_H1 = "Focus on the surgery,<br class=\"pt-br\"> and let Arrow handle the rest"
HERO_SUB = "Arrow works inside the EMR you already use and does your billing. It answers the phones, gets each case ready, drafts the op note, checks the coding and follows every claim until it is paid."
HERO_TRUST = ["HIPAA compliant", "Works inside your EMR", "Every surgical specialty"]


def hero(modules, shot, img_dir):
    """modules: [(group, [(name, line, screen file, alt key)])], the same tour the old surgery hero used."""
    flat = [(si, name, line, f, a) for si, (_, items) in enumerate(modules) for name, line, f, a in items]
    n = len(flat)
    v = f"/img/video/{HERO_FILM}"
    play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>'
    pick = "<script>(function(v){v.poster=innerWidth<700?v.dataset.posterSm:v.dataset.poster})(document.currentScript.previousElementSibling)</script>"
    film = (f'<div class="pt-film on" data-pt-film><video muted playsinline preload="metadata" data-poster="{v}-poster.webp?v={HERO_FILM_V}" '
            f'data-poster-sm="{v}-poster-960.webp?v={HERO_FILM_V}" width="1920" height="1080" style="object-fit:contain;background:#F0F5FA" aria-label="{E(HERO_FILM_LABEL)}">'
            f'<source src="{v}-1080.mp4?v={HERO_FILM_V}" type="video/mp4" media="(min-width: 700px)"><source src="{v}-720.mp4?v={HERO_FILM_V}" type="video/mp4">'
            f'<track kind="captions" src="/img/video/surgery-asc.vtt?v={HERO_FILM_V}" srclang="en" label="English"></video>{pick}'
            f'<button type="button" class="pt-play" data-pt-play aria-label="Play the product tour">{play}</button></div>')
    screens = "".join(f'<div class="pt-s" data-i="{j}">{shot(f, "web", "(max-width: 900px) 100vw, 1240px", a)}</div>' for j, (_, _, _, f, a) in enumerate(flat))

    def ph(f):  # the app's phone layout of the same screen, or its plain version when that practice has none
        return f if os.path.exists(os.path.join(img_dir, f"{f}-m-1318.webp")) else f.split("--")[0]
    first = flat[0][3]
    phones = (f'<div class="pt-m pt-mf on" data-f="tour">{shot(ph(first), "mh", "(max-width: 900px) 22vw, 260px", flat[0][4], eager=True)}</div>'
              + "".join(f'<div class="pt-m" data-i="{j}">{shot(ph(f), "mh", "(max-width: 900px) 22vw, 260px", a)}</div>' for j, (_, _, _, f, a) in enumerate(flat)))
    groups = ""
    for si, (label, _) in enumerate(modules):
        lis = "".join(f'<li><button type="button" class="pt-c" data-i="{j}" data-sec="{si}" aria-pressed="false"><b>{E(name)}</b><span>{E(line)}</span></button></li>'
                      for j, (s2, name, line, _, _) in enumerate(flat) if s2 == si)
        groups += f'<li class="pt-g"><p class="pt-gh">{E(label)}</p><ol>{lis}</ol></li>'
    second = (f'<a class="fb pt-see" href="{DEMO_URL}">Try the demo</a>' if DEMO_URL else '<a class="fb pt-see" href="#case">See a case</a>')
    trust = "".join(f"<li>{E(t)}</li>" for t in HERO_TRUST)
    return f"""<section class="pt" id="video" data-pt data-cues="0:tour" style="--n:{n}" aria-label="Arrow for Surgery, the whole platform"><div class="pt-pin">
<div class="pt-copy"><p class="pt-cat">{E(HERO_FOR)}</p><h1 class="pt-h1">{HERO_H1}</h1>
<p class="pt-sub">{E(HERO_SUB)}</p>
<p class="pt-btn"><a class="fb pt-go" href="/demo">Book a demo{ARROW}</a>{second}</p>
{live_scribe()}<ul class="pt-trust">{trust}</ul></div>
<div class="pt-dev"><div class="pt-win"><div class="pt-bar"><i></i><i></i><i></i><span>app.runonarrow.com</span></div>
<div class="pt-scr">{screens}{film}</div></div>
<div class="pt-ph" aria-hidden="true"><div class="pt-pf">{phones}</div></div></div>
<p class="pt-cap" aria-hidden="true"><b></b><span></span></p>
<nav class="pt-side" aria-label="Arrow for Surgery"><ol class="pt-gs">{groups}</ol></nav>
</div></section>"""


# ------------------------------------------------------------------ feature grid (pgrid, for surgery)
# Every feature here is described elsewhere on this page as working today. Anything still coming stays off the grid.
ICONS = {
    "opnote": '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
    "pref": '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/><path d="M16.5 15.5l1.5 1.5 2.5-3"/>',
    "implant": '<path d="M9 3h6v4l-1.5 2v6L15 17v4H9v-4l1.5-2V9L9 7z"/>',
    "imaging": '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 15c1.5-4 6.5-4 8 0M12 7.5v3"/>',
    "side": '<path d="M12 3v18"/><path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/>',
    "hp": '<path d="M6 3h9l4 4v14H6z"/><path d="M12 10v6M9 13h6"/>',
    "fax": '<rect x="6" y="3" width="12" height="6" rx="1"/><rect x="3" y="9" width="18" height="9" rx="2"/><path d="M7 18v3h10v-3M7 13h4"/>',
    "lang": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3z"/>',
    "urgent": '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    "board": '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16M3 10h18"/>',
    "block": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h4v3H7z"/>',
    "clear": '<path d="M9 4h6v3H9z"/><path d="M7 5H5v16h14V5h-2"/><path d="M9 14l2 2 4-4"/>',
    "facility": '<path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-6h6v6M10.5 10h3M12 8.5v3"/>',
    "coding": '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
    "idr": '<path d="M12 4v16M5 8h14"/><path d="M5 8l-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z"/>',
    "split": '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.5 6"/>',
    "nurse": '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
    "sites": '<path d="M3 21V10l5-3 5 3v11M13 21v-8l4-2.5 4 2.5v8M2 21h20"/>',
}
pg.I.update(ICONS)

FEAT = {
    "ehr": [("opnote", "Op note drafts"), ("pref", "Preference cards"), ("implant", "Implant log"), ("consent", "Consent forms"),
            ("imaging", "Imaging on the chart"), ("hp", "H&P tracking"), ("side", "Laterality checks"), ("scribe", "Clinic notes")],
    "inbox": [("agent", "AI receptionist"), ("sms", "Text messages"), ("voicemail", "Calls and voicemail"), ("fax", "Referral faxes"),
              ("portal", "Intake links"), ("recall", "Day-before calls"), ("lang", "90+ languages"), ("urgent", "Urgent post-op calls")],
    "ops": [("board", "Case board"), ("block", "Block schedule"), ("waitlist", "Open blocks filled"), ("clear", "Clearance tracking"),
            ("pa", "Auths caught at booking"), ("ask", "Ask Anna"), ("owner", "Owner view"), ("sites", "Every location")],
    "rcm": [("elig", "Eligibility checks"), ("facility", "Facility claims"), ("claims", "Professional claims"), ("coding", "Coding review"),
            ("denials", "Denial queue"), ("idr", "IDR tracking"), ("split", "Physician payouts"), ("pay", "Copays by text")],
}

V_EHR = '''<div class="pv pv-ehr"><div class="pv-top"><span class="pv-av">DR</span><div><b>Dana Ruiz</b><small>Right total knee · OR 2</small></div><span class="pv-rec"><i></i>Drafting</span></div>
<div class="pv-wave" aria-hidden="true">''' + "".join(f'<i style="--d:{(i*53)%9/10}s"></i>' for i in range(22)) + '''</div>
<ul class="pv-lines"><li><span>CPT</span><code>27447</code><code>RT</code></li><li><span>Log</span>3 implants</li><li><span>Dx</span><code>M17.11</code></li></ul></div>'''

V_INBOX = '''<div class="pv pv-inbox"><div class="pv-msg m1"><span class="pv-ch tx">Text · post-op day 2</span><p>Is this much swelling normal?</p></div>
<div class="pv-msg m2"><span class="pv-ch vm">Voicemail · 0:38</span><p>“…can I move my pre-op visit to Tuesday?”</p></div>
<div class="pv-msg m3 me"><span class="pv-ch tx">Sent to the nurse · urgent</span><p>Summary and photo attached for review.</p></div></div>'''

V_OPS = '''<div class="pv pv-ops"><div class="pv-oh"><b>Tomorrow's cases, 7 am</b><span>Arrow</span></div>
<ul><li class="o1"><i></i>H&amp;P received and filed<small>Dana Ruiz · right knee · OR 2</small></li>
<li class="o2"><i></i>Auth approved for the L4-5 fusion<small>Aetna · OR 1</small></li>
<li class="o3"><i></i>Cardiology clearance requested again<small>Second request · waits for your call</small></li></ul></div>'''

V_RCM = '''<div class="pv pv-rcm"><div class="pv-oh"><b>Facility claim · UHC</b><span>27447-RT</span></div>
<ol class="pv-steps"><li class="s1">Auth matched</li><li class="s2">Coded</li><li class="s3">Checked</li><li class="s4">Paid</li></ol>
<div class="pv-bar"><i></i></div><p class="pv-era">Payment posted · split to <b>3 payees</b></p></div>'''

TILES = {"ehr": ("Op notes", "t-ehr", V_EHR, "#platform"), "inbox": ("Calls and texts", "sms", V_INBOX, "#calls"),
         "ops": ("Case prep", "board", V_OPS, "#coordination"), "rcm": ("Claims and pay", "claims", V_RCM, "#coding")}


def grid():
    keep = pg.FEAT, pg.TILES
    pg.FEAT, pg.TILES = FEAT, TILES
    try:
        h = '<h2 class="pg-h">Thirty-two things a surgical practice does every week,<br class="m-hide"> <span class="u-subtle">handled inside the EMR you already use.</span></h2>'
        return pg.pgrid(head=h, sec="fsec pgrid-sec hpg", note=False)
    finally:
        pg.FEAT, pg.TILES = keep


# ------------------------------------------------------------------ the old way (lp.oldway, for surgery)
# The main site's version replaces the EHR. Here the EMR stays, and Arrow replaces what is bolted on around it.
OLD = [("Answering service", "After-hours calls and messages"), ("Fax and referral intake", "Someone reads and files every fax"),
       ("Scribe or dictation", "Op notes typed or dictated after the case"), ("Prior auth staff time", "Phone calls and portal checks"),
       ("Case prep spreadsheet", "Clearances and H&Ps chased by hand"), ("Coding audits", "Op notes checked after the claim is out"),
       ("Billing company", "A share of collections, often 4 to 10%"), ("IDR consultant", "Deadlines counted from each EOB"),
       ("Payout spreadsheet", "Surgeon pay worked out at month end"), ("Patient texting tool", "Reminders and balances")]
NEW = ["Arrow does the billing in place of the billing company, and denials are worked every 30 days",
       "Anna answers the phones and calls patients the day before and after surgery",
       "Referral faxes are read and filed on the chart in your EMR",
       "Op notes are drafted from the preference card and the case, and the surgeon signs",
       "Auths are caught at booking and every case's missing pieces show up days ahead",
       "Each op note is checked against the codes and the patient's plan before the claims go out",
       "Out-of-network lines are tracked through IDR, and surgeon pay is split from what was collected"]


def oldway():
    old = "".join(f'<li><b>{E(a)}</b><span>{E(b)}</span></li>' for a, b in OLD)
    new = "".join(f"<li>{CHK}<span>{E(x)}</span></li>" for x in NEW)
    return f'''<section class="sg" id="stack"><div class="sg-w"><div class="sg-h"><p class="sg-eye">The old way, then Arrow</p><h2>Keep your EMR, and replace everything that's bolted onto it. <span>Each of these has its own login and its own bill.</span></h2></div>
<div class="sg-vs"><div class="sg-old"><p class="sg-k">Today</p><ul>{old}</ul></div>
<div class="sg-new"><p class="sg-k">With Arrow</p><p class="sg-lead">Your EMR stays the record. Arrow does the work around it and writes it back.</p><ul class="sg-list">{new}</ul>
<p class="sg-ask">It also covers the work most groups still keep in spreadsheets: IDR deadlines and surgeon pay. If you decide to replace your EMR later, Arrow has a full EHR too.</p>
<p class="sg-cta"><a class="fb fb-white" href="/demo">Book a demo{ARROW}</a></p></div></div></div></section>'''


# ------------------------------------------------------------------ one case (homeparts.shared_day, for surgery)
A_MARK = '<svg class="vj-a" viewBox="-1 -717 734 734" aria-hidden="true"><path fill="currentColor" d="M-1 0L316 -700L415 -700L733 0L628 0L345 -644L385 -644L102 0Z"/></svg>'
VCHK = '<svg class="vj-ck" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4l2.6 2.6L12 5.6"/></svg>'
# (time, step, {"p": surgeon, "d": staff, "a": Arrow}). Dana is a sample patient; Dr. Shah decides and signs.
CASE = [
    ("Mon 8:05 AM", "Referral", {"a": "Reads the referral fax, files it on Dana's chart in your EMR and texts her a consult time", "d": "Sees the consult on the schedule with nothing to key in"}),
    ("Thu 2:30 PM", "Consult", {"p": "Examines her knee, reads the X-rays and decides on a right total knee replacement", "a": "Drafts the consult note and the surgical plan for Dr. Shah to sign"}),
    ("Thu 3:10 PM", "Auth", {"a": "Sees that UnitedHealthcare needs a prior auth for 27447, drafts it from the signed note and tracks it", "d": "Reviews it and sends it"}),
    ("Week before", "Ready", {"a": "Rechecks her coverage, finds the cardiology clearance missing and requests it, collects her copay by text, and Anna calls her with arrival instructions", "d": "Opens a case that is already complete"}),
    ("Surgery day", "Surgery", {"p": "Operates, then confirms the op note drafted from the preference card and signs it", "a": "Logs the implants on the case and checks the note supports every code"}),
    ("Same day", "Claims", {"a": "Builds the facility and professional claims from the signed note and checks them against UnitedHealthcare's rules", "d": "Reviews them in one place"}),
    ("Weeks later", "Paid", {"a": "Posts the payment and splits it between surgeon, assistant and anesthesia by contract, and checks in on Dana's recovery", "p": "Reads her check-in and decides next steps"}),
]
CASE_REC = [
    [("Referral", "Filed on her chart"), ("Consult", "Booked Thursday 2:30")],
    [("Consult note", "Signed by Dr. Shah"), ("Plan", "Right knee, 27447")],
    [("Prior auth", "Approved"), ("Case", "Booked in OR 2")],
    [("Clearance", "Received"), ("Copay", "Paid by text")],
    [("Op note", "Signed"), ("Implants", "On the facility claim")],
    [("Claims", "Facility and professional, checked")],
    [("Payment", "Posted"), ("Payouts", "Split three ways")],
]
CASE_STATUS = ["Referred", "Consult done", "Auth approved", "Ready for surgery", "Op note signed", "Claims checked", "Paid and split"]


def case():
    people = {"p": "Dr. Shah", "d": "Your staff"}
    tabs, panels = [], []
    for i, (t, short, d) in enumerate(CASE):
        sel = "true" if i == 0 else "false"
        ti = "" if i == 0 else ' tabindex="-1"'
        tabs.append(f'<li role="presentation"><button type="button" role="tab" id="vh-t{i}" aria-controls="vh-p{i}" aria-selected="{sel}"{ti} data-i="{i}">'
                    f'<span class="vh-n">{i + 1}</span><span class="vh-tt"><b>{E(short)}</b></span></button></li>')
        rec = "".join(f'<li>{VCHK}<span>{E(l)}</span><b>{E(v)}</b></li>' for l, v in CASE_REC[i])
        ppl = "".join(f'<li><b>{people[k]}</b>{E(d[k])}</li>' for k in ("p", "d") if k in d)
        panels.append(f'<div class="vh-p{" on" if i == 0 else ""}" role="tabpanel" id="vh-p{i}" aria-labelledby="vh-t{i}">'
                      f'<p class="vh-when"><time>{E(t)}</time></p><h3 class="sr-only">{E(short)}</h3>'
                      f'<div class="vj-ar"><p class="vj-tag">{A_MARK}Arrow</p><p class="vj-do">{E(d["a"])}</p><ul class="vj-rm">{rec}</ul></div>'
                      + (f'<ul class="vj-ppl">{ppl}</ul>' if ppl else '') + '</div>')
    rows = "".join(f'<li data-s="{i}">{VCHK}<span>{E(l)}</span><b>{E(v)}</b></li>' for i, r in enumerate(CASE_REC) for l, v in r)
    status = "".join(f'<span data-s="{i}"{" class=cur" if i == 0 else ""}>{E(x)}</span>' for i, x in enumerate(CASE_STATUS))
    chev = lambda d: f'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="{d}"/></svg>'
    return ('<section class="dln vj vh" id="case" aria-labelledby="dln-h"><div class="vh-pin"><div class="dln-c">'
            '<div class="dln-hd"><h2 id="dln-h">Dana’s knee replacement, from the referral fax to the surgeon’s pay</h2>'
            '<p>Everything in blue is Arrow. Dr. Shah makes every clinical decision and signs what Arrow drafts, and your staff have far less to type. '
            'The clearinghouse connection that submits claims and posts payments is coming soon.</p></div>'
            f'<div class="vh-w" style="--n:{len(CASE)}"><div class="vh-rw"><ol class="vh-rail" role="tablist" aria-label="Dana’s case">{"".join(tabs)}</ol>'
            '<span class="vh-bar" aria-hidden="true"><i></i></span></div>'
            f'<div class="vh-st"><div class="vh-l"><div class="vh-ps">{"".join(panels)}</div>'
            '<div class="vh-nav"><button type="button" class="vh-pv" aria-label="Previous step" disabled>' + chev("M10 3.5L5.5 8l4.5 4.5") + '</button>'
            '<button type="button" class="vh-nx" aria-label="Next step">' + chev("M6 3.5L10.5 8 6 12.5") + '</button>'
            '<button type="button" class="vh-pl" aria-label="Pause" hidden><svg viewBox="0 0 16 16" aria-hidden="true"><path class="ps" d="M5.5 3.5v9M10.5 3.5v9"/>'
            '<path class="pl" d="M5 3.2v9.6L12.6 8z"/></svg></button></div></div>'
            '<aside class="vh-rec" aria-label="Dana’s case"><div class="vj-card">'
            '<div class="vj-hd"><img src="/img/faces/f-07.webp" alt="" width="44" height="44" loading="lazy" decoding="async">'
            '<p><b>Dana Ruiz</b><span>Right knee replacement, UnitedHealthcare</span></p></div>'
            f'<p class="vj-st"><span class="vj-lv">{A_MARK}</span><span class="vj-sx">{status}</span></p>'
            f'<p class="vj-earl" hidden>{VCHK}<span></span></p><ul class="vj-rl">{rows}</ul><p class="vj-ft"><span>Every row filled in by Arrow</span><span class="vj-more" hidden></span></p></div></aside></div></div>'
            '</div></div></section>')


# ------------------------------------------------------------------ one case, start to finish (tabbed walkthrough)
# Dec 17, Yaniv (pointing at Mira's case walkthrough: "adopt this for us, we have it on the original page"): the original
# page's knee replacement, from the first fax to the payout, as tabs. Each step has what Arrow does on the left and the
# panel your team sees on the right. Sample patients and amounts, written for Arrow.
def _rows(rows):
    out = ""
    for a, b, pill, tone in rows:
        out += (f'<li><div><b>{E(a)}</b><span>{E(b)}</span></div>'
                + (f'<em class="oc-p oc-{tone}">{E(pill)}</em>' if pill else "") + "</li>")
    return f'<ul class="oc-rows">{out}</ul>'

WALK = [
    ("Referral", "A referral fax becomes a booked consult the same morning.",
     "Arrow reads each fax as it arrives, matches it to the patient and files it on the chart in your EMR. Anna texts the patient a consult time, so nobody retypes the referral or returns a voicemail.",
     ["Faxes read and matched to the patient", "Filed on the chart in your EMR", "Consult time texted to the patient"],
     ("Referrals", "This morning", [("Dana Ruiz", "Right knee pain · from Dr. Lee's office", "Consult booked", "ok"),
                                    ("Marcus Hill", "Lumbar stenosis · from Midtown Primary Care", "Consult booked", "ok"),
                                    ("Priya Nair", "Left shoulder · insurance card missing", "Texted for card", "wait")])),
    ("Prior auth", "Arrow catches the auth when the case is booked.",
     "Each scheduled procedure is checked against the patient's plan. When an auth is needed, Arrow drafts the request from the signed note and tracks it until the payer answers, so a case isn't cancelled the week of surgery.",
     ["Payer rules checked for each CPT code", "Request drafted from the signed note", "Tracked until the payer answers"],
     ("Prior auths", "Cases booked this week", [("27447-RT · UnitedHealthcare", "Dana Ruiz · right total knee", "Approved", "ok"),
                                                ("22633 · Aetna", "Marcus Hill · L4-5 fusion", "Pending, day 3", "wait"),
                                                ("29827-LT · Cigna", "Priya Nair · rotator cuff repair", "Not required", "mute")])),
    ("Pre-op", "Every case shows what it still needs, days before surgery.",
     "Arrow keeps a work queue sorted by day of surgery. The H&P, consent, clearances and imaging are tracked for each case, coverage is rechecked a week, 72 hours and the morning before, and Anna calls the patient with arrival instructions.",
     ["Missing H&Ps, consents and clearances requested", "Coverage rechecked before the case", "Copay collected by text"],
     ("Case readiness", "Tomorrow · OR 2 · Dana Ruiz", [("History and physical", "Received from Dr. Lee's office", "Done", "ok"),
                                                         ("Cardiology clearance", "Requested again this morning", "Waiting", "wait"),
                                                         ("Eligibility", "Rechecked, UnitedHealthcare active", "Done", "ok"),
                                                         ("Copay", "Paid by text link", "Done", "ok")])),
    ("Day of surgery", "The board shows every room, and the op note is drafted for the surgeon.",
     "Every room, surgeon and block sits on one case board with each case's stage. After the case, the op note drafts from the preference card and what was recorded in the room. The surgeon confirms each item and signs.",
     ["Every room and case on one board", "Op note drafted from the preference card and the case", "Nothing is filed until the surgeon signs"],
     ("Case board", "Today", [("OR 1 · Right total knee", "Dr. Shah · Dana Ruiz", "Recovery", "ok"),
                              ("OR 2 · L4-5 fusion", "Dr. Okafor · Marcus Hill", "In room", "blue"),
                              ("OR 3 · Rotator cuff repair, left", "Dr. Reyes · Priya Nair", "Pre-op", "mute"),
                              ("Op note · Dr. Shah", "Drafted from the case for review", "Ready to sign", "wait")])),
    ("Implants and coding", "Arrow checks the signed op note against every code before billing.",
     "Implants logged on the case go to the facility claim. Arrow reads the note against the codes and the auth, and flags a code the note supports but the claim left out, or a procedure that changed in the room.",
     ["Implants logged on the case", "Every code checked against the note", "Auth changes caught while the payer accepts an update"],
     ("Coding review", "Dana Ruiz · right total knee", [("27447-RT", "Supported by the op note", "Matches auth", "ok"),
                                                         ("M17.11", "Right side matches the note", "Checked", "ok"),
                                                         ("Implants", "Femoral, tibial and patellar components", "On facility claim", "ok")])),
    ("Claims", "Facility and professional claims come from the same signed note.",
     "Arrow builds the facility claim with the room, supplies and implants, and the surgeon's and anesthesia's professional claims separately. Each one is checked against the payer's rules, and a denial comes back with its fix drafted.",
     ["Facility claim with implants and supplies", "Professional claims kept separate", "Denials come back with the fix drafted"],
     ("Claims", "Dana Ruiz · UnitedHealthcare", [("Facility claim", "Surgery center · 27447-RT and implants", "Checked", "ok"),
                                                  ("Professional claim", "Dr. Shah · 27447-RT", "Checked", "ok"),
                                                  ("Anesthesia claim", "Dr. Kim · 01402", "Checked", "ok")])),
    ("Surgeon pay", "Each surgeon is paid from what was actually collected.",
     "When the payment posts, Arrow splits it by each contract across surgeon, assistant, anesthesia and the facility, with draws and IDR awards on the same line. Every surgeon gets a statement they can follow line by line.",
     ["Split by each physician's contract", "IDR awards and draws on the same line", "A statement for every surgeon"],
     ("Payouts", "December close", [("Dr. Shah", "Primary surgeon · 27447-RT", "Split", "ok"),
                                    ("Assistant surgeon", "Same case, per contract", "Split", "ok"),
                                    ("Anesthesia", "Dr. Kim", "Split", "ok"),
                                    ("Month close", "Waiting on 2 sign-offs", "In review", "wait")])),
]


def walk():
    tabs = panels = ""
    for i, (tab, h, body, checks, (title, sub, rows)) in enumerate(WALK):
        on = i == 0
        tabs += (f'<li role="presentation"><button type="button" role="tab" id="oc-t{i}" aria-controls="oc-p{i}" aria-selected="{"true" if on else "false"}"'
                 f'{"" if on else " tabindex=-1"}>{E(tab)}</button></li>')
        ck = "".join(f"<li>{CHK}<span>{E(c)}</span></li>" for c in checks)
        panels += (f'<div class="oc-pn" role="tabpanel" id="oc-p{i}" aria-labelledby="oc-t{i}"{"" if on else " hidden"}>'
                   f'<div class="oc-copy"><p class="oc-n">{i + 1} of {len(WALK)} · {E(tab)}</p><h3>{E(h)}</h3><p>{E(body)}</p><ul class="sg-list">{ck}</ul></div>'
                   f'<div class="oc-ui" aria-label="{E(title)}, sample data"><div class="oc-hd"><p class="oc-k">{E(sub)}</p><b>{E(title)}</b></div>{_rows(rows)}</div></div>')
    return (f'<section class="sg sg-band" id="case"><div class="sg-w"><div class="sg-h oc-h"><p class="sg-eye">One case, start to finish</p>'
            f'<h2>Follow a knee replacement from the referral fax to the surgeon’s pay. <span>Your team makes every decision, and Arrow does the work around it.</span></h2></div>'
            f'<div class="oc" data-oc><ol class="oc-tabs" role="tablist" aria-label="Steps of the case">{tabs}</ol>{panels}</div>'
            f'<p class="sg-fine">Sample patients and data. Claims are built and checked in Arrow today, and the clearinghouse connection that submits them is coming soon.</p></div></section>'
            '<script>(function(){var r=document.querySelector("[data-oc]");if(!r)return;var t=[].slice.call(r.querySelectorAll("[role=tab]")),p=[].slice.call(r.querySelectorAll("[role=tabpanel]"));'
            'function go(i,f){t.forEach(function(b,j){var on=j===i;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1;p[j].hidden=!on});if(f){t[i].focus();}'
            't[i].scrollIntoView({block:"nearest",inline:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}'
            't.forEach(function(b,i){b.addEventListener("click",function(){go(i)});b.addEventListener("keydown",function(e){var k=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(k){e.preventDefault();go((i+k+t.length)%t.length,1)}})})})();</script>')


# ------------------------------------------------------------------ the payer-aware scribe
# Dec 17, Yaniv: the interactive scribe with real-time, per-patient payer intelligence is the centerpiece, and Arrow is
# the biller. From the Dec 16 Gramercy call: independent surgeons won't take a new login, denials come from changing payer
# policy, thin op notes and procedures that changed in the room. So the questions go to the surgeon by text, and the
# answers are written into the note in the center's EMR. Live (Yaniv, Dec 17: "this is all developed").
SCRIBE_TAG = ""
SCRIBE_STEPS = [
    ("Arrow reads this patient's own policy", "Before the case, Arrow pulls what this patient's plan requires for this procedure: the auth, the documentation the payer's medical policy asks for, and the codes it covers."),
    ("It checks the op note as soon as it is dictated", "Arrow reads the note against that policy and the auth. It finds the gaps that cause denials, like a missing measurement or a step done in the room that the auth doesn't cover."),
    ("The surgeon answers a text", "Each gap becomes one short question sent to the surgeon's phone. There is no app or login, and most questions take a word to answer."),
    ("The claim goes out clean", "The answers are added to the note in your EMR for the surgeon to sign, the auth is updated if the procedure changed, and the claim goes out with what the payer needs."),
]
SCRIBE_POLICY = [("Auth on file", "UnitedHealthcare · 27447-RT", "Matches", "ok"),
                 ("Conservative care, 12 weeks", "PT and injection notes on the chart", "Found", "ok"),
                 ("BMI in the operative note", "Required by this plan's knee policy", "Missing", "wait"),
                 ("Lateral release", "Mentioned in the note, not on the auth", "Ask", "wait")]
SCRIBE_TEXTS = [("a", "Dr. Shah, UnitedHealthcare needs Dana Ruiz's BMI in today's op note for the knee replacement. What was it?"),
                ("p", "34.2"),
                ("a", "Thanks. The note also mentions a lateral release. Was one done? Reply YES or NO."),
                ("p", "Yes"),
                ("a", "Both are added to the op note in SIS for you to sign, and the auth update is drafted. The claim is ready.")]


def scribe():
    tag = f' <span class="sg-tag">{E(SCRIBE_TAG)}</span>' if SCRIBE_TAG else ""
    steps = "".join(f'<li><span class="sg-n">{i + 1}</span><div><h3>{E(h)}</h3><p>{E(p)}</p></div></li>' for i, (h, p) in enumerate(SCRIBE_STEPS))
    texts = "".join(f'<li class="ps-{w}" style="--d:{k * 0.9:.1f}s">{E(t)}</li>' for k, (w, t) in enumerate(SCRIBE_TEXTS))
    return f'''<section class="sg ps" id="scribe"><div class="sg-w"><div class="sg-h"><p class="sg-eye">The payer-aware scribe{tag}</p><h2>Arrow knows what each patient's plan needs before the claim goes out. <span>When the op note leaves something out, the surgeon answers a text, and the claim goes out clean.</span></h2></div>
<div class="ps-g"><ol class="ps-steps">{steps}</ol>
<div class="ps-ui" aria-label="Payer-aware scribe, sample data"><div class="oc-ui"><div class="oc-hd"><p class="oc-k">Dana Ruiz · right total knee · after the case</p><b>What this plan needs</b></div>{_rows(SCRIBE_POLICY)}</div>
<div class="ps-ph"><p class="ps-from">Text from Arrow · Dr. Shah</p><ul class="ps-msgs">{texts}</ul></div></div></div>
<p class="sg-fine">Sample patient and data. Arrow does the billing for your practice or center, in place of an outside billing company, and nothing is billed that the signed note doesn't support.</p></div></section>
<script>(function(){{var s=document.getElementById("scribe");if(!s||!("IntersectionObserver" in window))return;s.classList.add("ps-wait");new IntersectionObserver(function(e,o){{if(e[0].isIntersecting){{s.classList.remove("ps-wait");s.classList.add("ps-go");o.disconnect()}}}},{{threshold:.4}}).observe(s.querySelector(".ps-ph"))}})();</script>'''


# ------------------------------------------------------------------ the live scribe moment in the hero
# Dec 17, Yaniv picked "a live scribe moment in the hero" and asked that it make sense. It is the same case as the /tour
# film (tour.py): Maria L., right knee arthroscopy, UnitedHealthcare commercial, auth on file for one meniscus (29881).
# Dr. Hale dictates "partial meniscectomy" without saying which meniscus, and that decides the code: 29881 is one
# meniscus (medial or lateral), 29880 is both. Arrow texts him, he answers "Both", the note and the auth are updated.
LIVE = [
    ("Dr. Hale dictates the op note", "Right knee scope. Partial meniscectomy, trimmed back to a stable rim. No complications.", "", ""),
    ("Arrow checks it against UnitedHealthcare", "One meniscus codes as 29881 and both code as 29880, and the auth on file is for 29881. The note doesn't say which.", "Which meniscus?", "wait"),
    ("Arrow texts Dr. Hale", "Did you trim the medial meniscus, the lateral, or both? It changes the code.", "Both", "blue"),
    ("The note in SIS is updated", "Partial medial and lateral meniscectomy, right knee. Codes as 29880-RT, and the auth update to 29880 is requested.", "Ready to sign", "ok"),
]

def live_scribe():
    frames = "".join(f'<div class="ls-f{" on" if i == 0 else ""}" data-i="{i}"><p class="ls-k">{E(k)}</p><p class="ls-t"{" data-type" if i == 0 else ""}>{E(t)}</p>'
                     + (f'<em class="oc-p oc-{tone}">{E(p)}</em>' if p else "") + "</div>" for i, (k, t, p, tone) in enumerate(LIVE))
    dots = "".join(f'<button type="button" class="ls-d{" on" if i == 0 else ""}" data-i="{i}" aria-label="Step {i + 1}: {E(k)}"><i></i></button>' for i, (k, _, _, _) in enumerate(LIVE))
    return (f'<div class="ls" data-ls aria-label="The payer-aware scribe on a sample knee arthroscopy"><span class="ls-tag">Payer-aware scribe</span>'
            f'<div class="ls-st" aria-live="off">{frames}</div><div class="ls-dots">{dots}</div></div>'
            '<script>(function(){var r=document.querySelector("[data-ls]");if(!r)return;var f=r.querySelectorAll(".ls-f"),d=r.querySelectorAll(".ls-d"),i=0,t=null,'
            'rm=matchMedia("(prefers-reduced-motion: reduce)").matches,ty=r.querySelector("[data-type]"),full=ty.textContent;'
            'function type(){if(rm){ty.textContent=full;return}var n=0;ty.textContent="";var k=setInterval(function(){n+=2;ty.textContent=full.slice(0,n);if(n>=full.length)clearInterval(k)},28)}'
            'function go(j){i=j;for(var a=0;a<f.length;a++){f[a].classList.toggle("on",a===j);d[a].classList.toggle("on",a===j)}if(j===0)type()}'
            'function run(){clearInterval(t);if(!rm)t=setInterval(function(){go((i+1)%f.length)},3200)}'
            'for(var a=0;a<d.length;a++)(function(j){d[j].addEventListener("click",function(){go(j);run()})})(a);'
            'r.addEventListener("mouseenter",function(){clearInterval(t)});r.addEventListener("mouseleave",run);'
            'if(rm){go(3)}else if("IntersectionObserver" in window){new IntersectionObserver(function(e){if(e[0].isIntersecting){run()}else clearInterval(t)}).observe(r);type()}})();</script>')
