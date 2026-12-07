"""The AI receptionist: five scripted sample calls in an Arrow-style call console. Pick a call and its transcript plays
with captions (and the browser's own voices when sound is on), while "What Arrow did" ticks off each step and shows the
outcome card at the moment the visit is booked. Used on the home page and on /platform/ai-receptionist.

Arrow's voice agent isn't on real phone lines yet (see compare.py and the CRM FAQ), so these are labelled sample
calls with fictional patients. Every step describes something the app's Voice agent card already says it does
(app/src/app/schedule/page.tsx); keep it that way.
"""
import json
import os
from html import escape as E

ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
PRACTICE = "Maple Family Health"

STEPS = [
    ("Arrow picks up", "On every call, day or night. It answers in your practice's name and checks who's calling against the record."),
    ("Takes care of it", "Books, moves or cancels visits on the live schedule, takes refill requests, and texts forms, confirmations and payment links."),
    ("Routes what's urgent", "Symptoms go to nursing as an urgent conversation, with the details attached and a callback timer running."),
    ("Files the call", "A summary and the transcript land on the patient's timeline in the inbox, next to their texts and visits."),
]

ICON = {
    "cal": '<rect x="3" y="4.5" width="14" height="12" rx="2"/><path d="M3 8.5h14M7 2.5v4M13 2.5v4"/>',
    "user": '<circle cx="9" cy="7" r="3.2"/><path d="M3 17c.6-3 3-4.6 6-4.6s5.4 1.6 6 4.6M15.5 5v5M13 7.5h5"/>',
    "card": '<rect x="2.5" y="5" width="15" height="10.5" rx="2"/><path d="M2.5 8.5h15M6 12.5h3"/>',
    "alert": '<path d="M10 3l7.5 13h-15z"/><path d="M10 8.5v3.5M10 14.2v.1"/>',
    "pill": '<rect x="2.6" y="7.2" width="14.8" height="5.6" rx="2.8" transform="rotate(-35 10 10)"/><path d="M8.3 7.6l3.4 4.8"/>',
}

# who: a = Arrow, p = caller, f = filed note. Second value = step index (0-3). A trailing "t" fires the toast on that line.
CALLS = [
    dict(who="Dan Ruiz", time="11:48 pm", icon="cal", toast="Visit moved", cap="A patient moves Thursday's follow-up, just before midnight.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Arrow, the practice's AI assistant. How can I help?"),
        ("p", 0, "Hi, it's Dan Ruiz. I need to move my follow-up on Thursday."),
        ("a", 0, "Sure, Dan. To make sure it's you, what's your date of birth?"),
        ("p", 0, "March 3rd, 1971."),
        ("a", 1, "Thanks. Dr. Lee has Tuesday at 9:30 or Wednesday at 2. Which works better?"),
        ("p", 1, "Tuesday at 9:30."),
        ("a", 1, "Done. You're on Tuesday at 9:30 with Dr. Lee, and I've texted you the new time.", "t"),
        ("p", 1, "Perfect, thanks."),
        ("f", 3, "Summary and transcript filed on Dan Ruiz's timeline."),
    ]),
    dict(who="Priya Raman", time="7:12 am", icon="user", toast="New patient booked", cap="A first-time caller books a new patient visit.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Arrow, the practice's AI assistant. How can I help?"),
        ("p", 0, "Hi, I'm new. I'd like to see someone about headaches I keep getting."),
        ("a", 0, "I can help with that. What's your full name and date of birth?"),
        ("p", 0, "Priya Raman, June 12th, 1990."),
        ("a", 1, "Thanks, Priya. Which insurance do you have?"),
        ("p", 1, "Aetna, through work."),
        ("a", 1, "Dr. Patel has a new patient visit this Friday at 10:15. Would you like it?"),
        ("p", 1, "Yes, please."),
        ("a", 1, "You're booked for Friday at 10:15. I'm texting you a link to your intake forms now.", "t"),
        ("f", 3, "New patient record, summary and transcript filed for Priya Raman."),
    ]),
    dict(who="Mateo Reyes", time="6:05 pm", icon="card", toast="Payment link sent", cap="A patient asks about a bill and pays it by text.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Arrow, the practice's AI assistant. How can I help?"),
        ("p", 0, "I got a bill from you and I'm not sure what it's for."),
        ("a", 0, "Let's look. Can I have your name and date of birth?"),
        ("p", 0, "Mateo Reyes, August 9th, 1962."),
        ("a", 1, "Thanks, Mateo. It's a $45 balance, the copay from your visit on November 18th."),
        ("p", 1, "Oh, right. Can I pay it now?"),
        ("a", 1, "Yes. I've texted you a secure link to pay. It should arrive in a few seconds.", "t"),
        ("f", 3, "Summary and transcript filed on Mateo Reyes's timeline."),
    ]),
    dict(who="Grace Kim", time="9:37 pm", icon="alert", toast="Sent to nursing", cap="A caller with a new symptom goes straight to a nurse.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Arrow, the practice's AI assistant. How can I help?"),
        ("p", 0, "Hi, it's Grace Kim. I started a new blood pressure pill and I feel really dizzy tonight."),
        ("a", 2, "I'm sorry you're feeling that way. If you faint, have chest pain or trouble speaking, hang up and call 911."),
        ("p", 2, "No, nothing like that. Just dizzy and tired."),
        ("a", 2, "Thanks, Grace. I've sent this to the nurse on call with your medication list, and they'll call you back shortly.", "t"),
        ("p", 2, "Okay, thank you."),
        ("f", 3, "Urgent call summary filed on Grace Kim's timeline."),
    ]),
    dict(who="Rafael Nakamura", time="5:52 pm", icon="pill", toast="Refill request filed", cap="A patient asks for a refill before running out.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Arrow, the practice's AI assistant. How can I help?"),
        ("p", 0, "Hi, I'm almost out of my lisinopril."),
        ("a", 0, "I can help. What's your name and date of birth?"),
        ("p", 0, "Rafael Nakamura, January 22nd, 1966."),
        ("a", 1, "Thanks, Rafael. I see lisinopril 10 milligrams. Same pharmacy, the CVS on Pine Street?"),
        ("p", 1, "Yes, that one."),
        ("a", 1, "I've sent the refill request to Dr. Lee to review. You'll get a text when it goes to the pharmacy.", "t"),
        ("f", 3, "Refill request, summary and transcript filed on Rafael Nakamura's timeline."),
    ]),
]


RESULT = ["Moved to Tue 9:30 with Dr. Lee. Confirmation texted.", "Booked Fri 10:15 with Dr. Patel. Intake forms texted.",
          "$45 copay. Secure payment link texted.", "Urgent conversation assigned to nursing, with the medication list.",
          "Refill request queued for Dr. Lee to review."]


def _ic(name, cls="ac-ic"):
    return f'<svg class="{cls}" viewBox="0 0 20 20" aria-hidden="true">{ICON[name]}</svg>'


# Recorded voices (ElevenLabs), one mp3 per spoken line in website/audio/calls/. Lines without a file fall back to
# the browser's own voices.
_AUD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "audio", "calls")

def _audio(i, k, who):
    f = f"call{i + 1}-{k + 1:02d}.mp3"
    return f"/audio/calls/{f}" if who != "f" and os.path.exists(os.path.join(_AUD, f)) else ""


def _initials(n):
    return "".join(w[0] for w in n.split()[:2])


def section(eyebrow="AI receptionist", h2="Every call answered.", mute="Booked on the same record.", link=("Meet the AI receptionist", "/platform/ai-receptionist")):
    """An Arrow-style call console: the five sample calls listed on the left, the live call in the middle, and what Arrow
    did on the right, ticking off as the call goes."""
    items = "".join(
        f'<li><button type="button" class="ac-it{" on" if i == 0 else ""}" data-i="{i}" aria-pressed="{"true" if i == 0 else "false"}">'
        f'<span class="ac-av">{_initials(c["who"])}</span><span class="ac-itx"><b>{E(c["who"])}</b><small>{E(c["cap"])}</small></span>'
        f'<span class="ac-chip">{_ic(c["icon"])}{E(c["toast"])}</span></button></li>' for i, c in enumerate(CALLS))
    data = json.dumps([dict(who=c["who"], time=c["time"], icon=c["icon"], toast=c["toast"], result=RESULT[i],
                            lines=[[w, st, t, len(rest) > 0, _audio(i, k, w)] for k, (w, st, t, *rest) in enumerate(c["lines"])]) for i, c in enumerate(CALLS)],
                      separators=(",", ":")).replace("</", "<\\/")
    icons = json.dumps({k: _ic(k) for k in ICON}, separators=(",", ":")).replace("</", "<\\/")
    steps = "".join(f'<li data-step="{i}"><i class="ac-dot" aria-hidden="true"></i><div><b>{E(t)}</b><span>{E(d)}</span><em class="ac-skip">Not needed on this call</em></div></li>'
                    for i, (t, d) in enumerate(STEPS))
    bars = "".join(f'<i style="--h:{h}"></i>' for h in (6, 10, 16, 9, 22, 14, 28, 18, 12, 24, 30, 16, 10, 20, 26, 14, 8, 18, 12, 22, 16, 9, 14, 6))
    c0 = CALLS[0]
    voiced = os.path.isdir(_AUD) and any(f.endswith(".mp3") for f in os.listdir(_AUD))
    return f'''<section class="ac" id="calls" data-ac>
<div class="ac-head"><div><p class="eyebrow">{E(eyebrow)}</p><h2>{E(h2)} <span class="mute">{E(mute)}</span></h2></div>
<div class="ac-cta"><span class="ac-meta">Voice AI billed by usage</span><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="fb fb-white" href="{link[1]}">{E(link[0])}</a></div></div>
<div class="ac-stage"><div class="ac-win">
<div class="ac-bar"><i></i><i></i><i></i><span>Arrow · Calls</span></div>
<div class="ac-grid">
<div class="ac-list"><p class="ac-k">Sample calls</p><ul>{items}</ul></div>
<div class="ac-live">
<div class="ac-who"><span class="ac-av ac-av-l">{_initials(c0["who"])}</span><div><b data-who>{E(c0["who"])}</b><small><span data-st>Incoming call, {E(c0["time"])}</span> · <span data-tm>0:00</span></small></div>
<span class="ac-pill" data-pill>Ready</span></div>
<div class="ac-wave" aria-hidden="true">{bars}</div>
<ol class="ac-tx" aria-live="polite"><li class="ac-hint">Press play to hear Arrow take this call.</li></ol>
<div class="ac-ctl"><button type="button" class="ac-play" aria-label="Play call"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8 5.5v13l10.5-6.5z"/><path class="ps" d="M8.5 6v12M15.5 6v12"/></svg><span>Play call</span></button>
<button type="button" class="ac-snd" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="on" d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg><span>Sound on</span></button>
<button type="button" class="ac-rs" aria-label="Start over"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5M5 4.5V8h3.5"/></svg></button></div>
</div>
<div class="ac-did"><p class="ac-k">What Arrow did</p><ol>{steps}</ol>
<div class="ac-out" data-out><span data-oi></span><div><b data-ot></b><small data-od></small></div></div></div>
</div></div></div>
<script type="application/json" class="ac-data">{data}</script><script type="application/json" class="ac-icons">{icons}</script>
<p class="ac-note">Sample calls with fictional patients, scripted and {"voiced with AI voices" if voiced else "voiced by your browser"}. In the preview, calls are simulated; Arrow's voice agent connects to your phone line at launch.</p>
</section>'''


# The AI receptionist page (/platform/ai-receptionist). Every claim matches the app's Voice agent card
# (app/src/app/schedule/page.tsx): answers every call 24/7, books and reschedules, takes refill requests,
# routes urgent symptoms to nursing, and calls and transcripts land in the Inbox.
FEATS = [
    ("Answers every call, day and night.",
     "Turn the voice agent on when you set up Arrow, and it picks up your practice line around the clock in your practice's name. The Schedule shows how many calls it took this week, how many it booked and how many it handed to your team.",
     ["Answers at 2 am the same way it answers at 2 pm", "Counts calls answered, booked and routed to staff", "Voice AI billed by usage, on top of the plan"],
     [("voice-agent", 900, "the Voice agent card: calls answered this week, booked or rescheduled, routed to staff"), ("voice-sources", 900, "where bookings come from, with the Arrow voice agent next to the front desk and online booking")]),
    ("Books on the live schedule.",
     "The voice agent reads the same calendar your front desk uses, offers open times and books or moves the visit while the caller is still on the line. Every visit it books is labelled, so you always know who put it there.",
     ["Books, reschedules and cancels", "Each booking is tagged voice agent on the calendar", "Shares open slots with the chat agent and online booking"],
     [("voice-sched", 1200, "the schedule with visits labelled voice agent next to visits booked by staff and online")]),
    ("Sends what's urgent to a person.",
     "When a caller describes a symptom, the call goes to nursing as an urgent conversation, with a callback timer and a reminder to send severe cases to 911. Refill requests reach the clinician to review.",
     ["Urgent symptoms routed to nursing", "Callback timer on every urgent call", "Refill requests queued for review"],
     [("voice-urgent", 1200, "an urgent call in the inbox, assigned to nursing with a callback timer")]),
]

def _img(name, w, alt, sizes):
    ws = [w, 600 if w == 900 else 700]
    srcset = ", ".join(f"/img/app/{name}-{x}.webp {x}w" for x in ws)
    return f'<img src="/img/app/{name}-{w}.webp" srcset="{srcset}" sizes="{sizes}" alt="Arrow showing {E(alt)}" loading="lazy" decoding="async">'

def page_body(screen, land, ctaband):
    chk = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
    feats = ""
    for i, (h, d, pts, imgs) in enumerate(FEATS):
        shots = "".join(f'<div class="rx-ui rx-ui{k}">{_img(n, w, a, "(max-width: 900px) 86vw, 560px")}</div>' for k, (n, w, a) in enumerate(imgs))
        lis = "".join(f"<li>{chk}{E(x)}</li>" for x in pts)
        feats += (f'<article class="rx-f{" rx-wide" if i == 0 else ""}"><div class="rx-art">{shots}</div>'
                  f'<div class="rx-tx"><p class="rx-n">{i + 1:02d}</p><h3>{E(h)}</h3><p>{E(d)}</p><ul>{lis}</ul></div></article>')
    faq = [
        ("Is the AI receptionist answering real calls today?", "Not yet. Arrow is in preview, so calls in the demo are simulated with fictional patients, and the sample calls on this page are scripted. At launch the voice agent connects to your practice number through a phone carrier."),
        ("What does it cost?", "Voice AI is the one add-on. The voice agent uses credits, billed by usage on top of the $149 per practitioner a month. The text and chat agents are included."),
        ("Does it give medical advice?", "No. When a caller describes a symptom, the voice agent routes the call to nursing as an urgent conversation and tells callers with severe symptoms to call 911. It books, moves visits and takes messages; clinical decisions stay with your team."),
        ("Where do the calls end up?", "In the Arrow inbox, under Calls and voicemail, threaded on the patient's timeline next to their texts, emails and visits, with a summary and the transcript."),
        ("Can patients still book other ways?", "Yes. The voice agent, the chat agent, online booking, the patient portal, your front desk and outside AI assistants all book into the same calendar."),
    ]
    faq_html = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in faq)
    return (f'''
<section class="sx-hero rx-hero"><div class="sx-hc">
<p class="sx-eye"><a href="/platform">Platform</a><span>/</span><a href="/platform/crm">Patient CRM</a><span>/</span>AI receptionist</p>
<h1 class="sx-h1">An AI receptionist that books the visit before the caller hangs up.</h1>
<p class="sx-sub">Arrow's voice agent answers your practice line around the clock, books and moves visits on your live schedule, sends urgent symptoms to nursing and files every call in the inbox.</p>
<p class="sx-btns"><a class="lbtn" href="/demo">Book a demo{ARROW}</a><a class="sx-ghost" href="#calls">Hear a sample call</a></p></div>
<div class="sx-stage sx-photo">{land("bluff", eager=True)}{screen("calls", "(max-width: 900px) 94vw, 1100px", "win")}</div>
<p class="rx-note">Real Arrow screens with sample data. Patients shown are fictional.</p></section>
{section("Sample calls", "Press play on five calls.", "Each one ends on your schedule or with your team.", ("See pricing", "/pricing"))}
<section class="sx-sec rx-sec"><div class="sx-head"><h2>What it does</h2><p>Everything here is in the Arrow app today, on sample data. Live phone lines come at launch.</p></div>
<div class="rx-grid">{feats}</div></section>
<section class="sx-sec sx-faq"><h2>AI receptionist questions</h2><div class="faq">{faq_html}</div></section>
{ctaband("Hear Arrow answer your practice line.")}''')
