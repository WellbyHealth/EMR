"""The AI receptionist: five scripted sample calls in an Arrow-style call console. Pick a call and its transcript plays
with captions (and the browser's own voices when sound is on), while "What Anna did" ticks off each step and shows the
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
    ("Anna picks up", "On every call, day or night. It answers in your practice's name and checks who's calling against the record."),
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

# who: a = Anna (the AI assistant), p = caller, f = filed note. Second value = step index (0-3). A trailing "t" fires the toast on that line.
CALLS = [
    dict(kind="Reschedule", who="Dan Ruiz", time="11:48 pm", icon="cal", toast="Visit moved", cap="A patient moves Thursday's follow-up, just before midnight.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Anna, the practice's AI assistant. How can I help?"),
        ("p", 0, "Hi, it's Dan Ruiz. I need to move my follow-up on Thursday."),
        ("a", 0, "Sure, Dan. To make sure it's you, what's your date of birth?"),
        ("p", 0, "March 3rd, 1971."),
        ("a", 1, "Thanks. Dr. Lee has Tuesday at 9:30 or Wednesday at 2. Which works better?"),
        ("p", 1, "Tuesday at 9:30."),
        ("a", 1, "Done. You're on Tuesday at 9:30 with Dr. Lee, and I've texted you the new time.", "t"),
        ("p", 1, "Perfect, thanks."),
        ("f", 3, "Summary and transcript filed on Dan Ruiz's timeline."),
    ]),
    dict(kind="New patient booking", who="Priya Raman", time="7:12 am", icon="user", toast="New patient booked", cap="A first-time caller books a new patient visit.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Anna, the practice's AI assistant. How can I help?"),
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
    dict(kind="Billing question and payment", who="Mateo Reyes", time="6:05 pm", icon="card", toast="Payment link sent", cap="A patient asks about a bill and pays it by text.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Anna, the practice's AI assistant. How can I help?"),
        ("p", 0, "I got a bill from you and I'm not sure what it's for."),
        ("a", 0, "Let's look. Can I have your name and date of birth?"),
        ("p", 0, "Mateo Reyes, August 9th, 1962."),
        ("a", 1, "Thanks, Mateo. It's a $45 balance, the copay from your visit on November 18th."),
        ("p", 1, "Oh, right. Can I pay it now?"),
        ("a", 1, "Yes. I've texted you a secure link to pay. It should arrive in a few seconds.", "t"),
        ("f", 3, "Summary and transcript filed on Mateo Reyes's timeline."),
    ]),
    dict(kind="Symptom triage to a nurse", who="Grace Kim", time="9:37 pm", icon="alert", toast="Sent to nursing", cap="A caller with a new symptom goes straight to a nurse.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Anna, the practice's AI assistant. How can I help?"),
        ("p", 0, "Hi, it's Grace Kim. I started a new blood pressure pill and I feel really dizzy tonight."),
        ("a", 2, "I'm sorry you're feeling that way. If you faint, have chest pain or trouble speaking, hang up and call 911."),
        ("p", 2, "No, nothing like that. Just dizzy and tired."),
        ("a", 2, "Thanks, Grace. I've sent this to the nurse on call with your medication list, and they'll call you back shortly.", "t"),
        ("p", 2, "Okay, thank you."),
        ("f", 3, "Urgent call summary filed on Grace Kim's timeline."),
    ]),
    dict(kind="Prescription refill", who="Rafael Nakamura", time="5:52 pm", icon="pill", toast="Refill request filed", cap="A patient asks for a refill before running out.", lines=[
        ("a", 0, f"Thanks for calling {PRACTICE}. This is Anna, the practice's AI assistant. How can I help?"),
        ("p", 0, "Hi, I'm almost out of my lisinopril."),
        ("a", 0, "I can help. What's your name and date of birth?"),
        ("p", 0, "Rafael Nakamura, January 22nd, 1966."),
        ("a", 1, "Thanks, Rafael. I see lisinopril 10 milligrams. Same pharmacy, the CVS on Pine Street?"),
        ("p", 1, "Yes, that one."),
        ("a", 1, "I've sent the refill request to Dr. Lee to review. You'll get a text when it goes to the pharmacy.", "t"),
        ("f", 3, "Refill request, summary and transcript filed on Rafael Nakamura's timeline."),
    ]),
]


# One short sample call per specialty page (the top 8). Same rules: fictional practices and patients, and every step is
# something the Voice agent card says it does. Shown with build.specialty() via spec_section().
def _hi(practice):
    return ("a", 0, f"Thanks for calling {practice}. This is Anna, the practice's AI assistant. How can I help?")

SPEC_CALLS = {
    "primary-care": dict(who="Nora Bennett", time="6:40 am", icon="cal", toast="Physical booked", result="Annual physical booked Mon 8:20 with Dr. Lee. Fasting reminder texted.", lines=[
        _hi("Elm Street Family Medicine"),
        ("p", 0, "Hi, it's Nora Bennett. I'm due for my yearly physical."),
        ("a", 0, "Happy to book that, Nora. What's your date of birth?"),
        ("p", 0, "April 30th, 1979."),
        ("a", 1, "Thanks. Dr. Lee has Monday at 8:20 in the morning. Does that work?"),
        ("p", 1, "Early is perfect."),
        ("a", 1, "You're booked. Since labs are part of the visit, I've texted you a reminder to skip breakfast that morning.", "t"),
        ("f", 3, "Summary and transcript filed on Nora Bennett's timeline."),
    ]),
    "pediatrics": dict(who="Jess Moreno", time="7:55 am", icon="cal", toast="Sick visit booked", result="Same-day sick visit booked at 3:40 with Dr. Okafor. Confirmation texted.", lines=[
        _hi("Little Oak Pediatrics"),
        ("p", 0, "Hi, this is Jess Moreno. My daughter Lucia has had an earache since last night."),
        ("a", 0, "I'm sorry to hear that. What's Lucia's date of birth?"),
        ("p", 0, "September 14th, 2020."),
        ("a", 1, "Thanks. Dr. Okafor has a sick visit today at 3:40. Would you like it?"),
        ("p", 1, "Yes, please."),
        ("a", 1, "You're booked for 3:40 today. If she has trouble breathing or seems very unwell before then, call 911.", "t"),
        ("f", 3, "Summary and transcript filed on Lucia Moreno's timeline."),
    ]),
    "dermatology": dict(who="Owen Hart", time="10:22 pm", icon="cal", toast="Skin check booked", result="Spot check booked Tue 11:00 with Dr. Shah. Confirmation texted.", lines=[
        _hi("Clearview Dermatology"),
        ("p", 0, "Hi, I'm Owen Hart. A mole on my shoulder looks different and I'd like someone to check it."),
        ("a", 0, "Of course. What's your date of birth, Owen?"),
        ("p", 0, "November 2nd, 1985."),
        ("a", 1, "Thanks. Dr. Shah has a spot check on Tuesday at 11. Shall I book it?"),
        ("p", 1, "Please do."),
        ("a", 1, "Booked for Tuesday at 11 with Dr. Shah. I've texted you the details.", "t"),
        ("f", 3, "Summary and transcript filed on Owen Hart's timeline."),
    ]),
    "dental": dict(who="Lena Fischer", time="8:15 pm", icon="cal", toast="Cleaning moved", result="Cleaning moved to Sat 9:00 with Maria, hygienist. Confirmation texted.", lines=[
        _hi("Harbor Dental"),
        ("p", 0, "Hi, it's Lena Fischer. I need to move my cleaning on Wednesday."),
        ("a", 0, "No problem, Lena. Can you confirm your date of birth?"),
        ("p", 0, "July 8th, 1993."),
        ("a", 1, "Thanks. Maria has Thursday at 4:30 or Saturday at 9. Which is better?"),
        ("p", 1, "Saturday at 9."),
        ("a", 1, "Done. Your cleaning is now Saturday at 9, and I've texted you the new time.", "t"),
        ("f", 3, "Summary and transcript filed on Lena Fischer's timeline."),
    ]),
    "orthopedics": dict(who="Sam Whitaker", time="9:10 pm", icon="alert", toast="Sent to nursing", result="Urgent conversation assigned to nursing, with the surgery date attached.", lines=[
        _hi("Summit Orthopedics"),
        ("p", 0, "Hi, it's Sam Whitaker. I had knee surgery last week and the knee is warmer and more swollen tonight."),
        ("a", 2, "Thanks for calling, Sam. If you have chest pain or trouble breathing, hang up and call 911."),
        ("p", 2, "No, nothing like that. It's just the knee."),
        ("a", 2, "Okay. I've sent this to the nurse on call with your surgery details, and they'll call you back shortly.", "t"),
        ("p", 2, "Thank you."),
        ("f", 3, "Urgent call summary filed on Sam Whitaker's timeline."),
    ]),
    "med-spa": dict(who="Chloe Adams", time="9:48 pm", icon="card", toast="Deposit link sent", result="Touch-up booked Fri 5:30 with Jordan. Deposit link texted.", lines=[
        _hi("Lumen Aesthetics"),
        ("p", 0, "Hi, it's Chloe Adams. I'd like to book a touch-up with Jordan."),
        ("a", 0, "Of course, Chloe. Can you confirm your date of birth?"),
        ("p", 0, "February 19th, 1991."),
        ("a", 1, "Thanks. Jordan has Friday at 5:30. Want it?"),
        ("p", 1, "Yes, Friday's great."),
        ("a", 1, "You're booked. I've texted you a secure link for the deposit that holds the time.", "t"),
        ("f", 3, "Summary and transcript filed on Chloe Adams's timeline."),
    ]),
    "functional-medicine": dict(who="Mark Ellison", time="6:30 pm", icon="pill", toast="Refill request filed", result="Refill request queued for Dr. Rivera to review.", lines=[
        _hi("Rootwell Functional Medicine"),
        ("p", 0, "Hi, it's Mark Ellison. I'm running low on my thyroid medication."),
        ("a", 0, "I can help with that. What's your date of birth, Mark?"),
        ("p", 0, "May 5th, 1974."),
        ("a", 1, "Thanks. I see levothyroxine, 75 micrograms. Same pharmacy as last time?"),
        ("p", 1, "Yes, same one."),
        ("a", 1, "I've sent the refill request to Dr. Rivera to review. You'll get a text when it goes to the pharmacy.", "t"),
        ("f", 3, "Refill request, summary and transcript filed on Mark Ellison's timeline."),
    ]),
    "behavioral-health": dict(who="Ava Brooks", time="11:05 pm", icon="cal", toast="Session moved", result="Session moved to Fri 5:00 with Dana Cole, LCSW. Confirmation texted.", lines=[
        _hi("Northside Counseling"),
        ("p", 0, "Hi, it's Ava Brooks. I can't make my session on Thursday."),
        ("a", 0, "Thanks for letting us know, Ava. What's your date of birth?"),
        ("p", 0, "December 1st, 1998."),
        ("a", 1, "Thanks. Dana has Friday at 5 or Monday at noon. Which works?"),
        ("p", 1, "Friday at 5, please."),
        ("a", 1, "You're set for Friday at 5 with Dana, and I've texted you the new time.", "t"),
        ("f", 3, "Summary and transcript filed on Ava Brooks's timeline."),
    ]),
}


RESULT = ["Moved to Tue 9:30 with Dr. Lee. Confirmation texted.", "Booked Fri 10:15 with Dr. Patel. Intake forms texted.",
          "$45 copay. Secure payment link texted.", "Urgent conversation assigned to nursing, with the medication list.",
          "Refill request queued for Dr. Lee to review."]


def _ic(name, cls="ac-ic"):
    return f'<svg class="{cls}" viewBox="0 0 20 20" aria-hidden="true">{ICON[name]}</svg>'


# Recorded voices (ElevenLabs), one mp3 per spoken line in website/audio/calls/. Lines without a file fall back to
# the browser's own voices.
_AUD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "audio", "calls")

def _audio(i, k, who, aud="call"):
    f = f"{aud}{i + 1}-{k + 1:02d}.mp3"
    return f"/audio/calls/{f}" if who != "f" and os.path.exists(os.path.join(_AUD, f)) else ""


def _clock(t):
    """"6:40 am" -> "6:40", for the phone's status bar."""
    return t.split()[0]


def _initials(n):
    return "".join(w[0] for w in n.split()[:2])


def section(eyebrow="AI receptionist", h2="Every call answered.", mute="Booked on the same record.", link=("Meet the AI receptionist", "/platform/ai-receptionist"), calls=None, results=None, sid="calls", aud="call"):
    """The sample calls listed on the left, the live call on an iPhone in the middle, and what Anna did on the right,
    ticking off as the call goes."""
    calls = calls or CALLS; results = results or RESULT; mini = len(calls) == 1
    items = "".join(
        f'<li><button type="button" class="ac-it{" on" if i == 0 else ""}" data-i="{i}" aria-pressed="{"true" if i == 0 else "false"}">'
        f'<span class="ac-av ac-av-k">{_ic(c["icon"])}</span><span class="ac-itx"><b>{E(c.get("kind", c["who"]))}</b><small>{E(c["cap"])}</small><em class="ac-by">{E(c["who"])} · {E(c["time"])}</em></span>'
        f'<span class="ac-chip">{_ic(c["icon"])}{E(c["toast"])}</span></button></li>' for i, c in enumerate(calls))
    data = json.dumps([dict(who=c["who"], time=c["time"], icon=c["icon"], toast=c["toast"], result=results[i],
                            lines=[[w, st, t, len(rest) > 0, _audio(i, k, w, aud)] for k, (w, st, t, *rest) in enumerate(c["lines"])]) for i, c in enumerate(calls)],
                      separators=(",", ":")).replace("</", "<\\/")
    icons = json.dumps({k: _ic(k) for k in ICON}, separators=(",", ":")).replace("</", "<\\/")
    steps = "".join(f'<li data-step="{i}"><i class="ac-dot" aria-hidden="true"></i><div><b>{E(t)}</b><span>{E(d)}</span><em class="ac-skip">Not needed on this call</em></div></li>'
                    for i, (t, d) in enumerate(STEPS))
    bars = "".join(f'<i style="--h:{h}"></i>' for h in (6, 10, 16, 9, 22, 14, 28, 18, 12, 24, 30, 16, 10, 20, 26, 14, 8, 18, 12, 22, 16, 9, 14, 6))
    c0 = calls[0]
    lst = "" if mini else f'<div class="ac-list"><p class="ac-k">{len(calls)} kinds of calls</p><ul>{items}</ul></div>'
    voiced = any(l[4] for c in json.loads(data) for l in c["lines"])
    return f'''<section class="ac{" ac-mini" if mini else ""}" id="{sid}" data-ac>
<div class="ac-head"><div><p class="eyebrow">{E(eyebrow)}</p><h2>{E(h2)} <span class="mute">{E(mute)}</span></h2></div>
<div class="ac-cta"><span class="ac-meta">Voice AI billed by usage</span><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="fb fb-white" href="{link[1]}">{E(link[0])}</a></div></div>
<div class="ac-stage"><div class="ac-grid">
{lst}
<div class="ac-phone"><div class="ac-scr">
<div class="ac-sb" aria-hidden="true"><b data-sbt>{E(_clock(c0["time"]))}</b><span class="ac-sig"><i></i><i></i><i></i><i></i></span></div>
<div class="ac-live">
<div class="ac-who"><span class="ac-av ac-av-l">{_initials(c0["who"])}</span><div><b data-who>{E(c0["who"])}</b><small><span data-st>Incoming call, {E(c0["time"])}</span> · <span data-tm>0:00</span></small></div>
<span class="ac-pill" data-pill>Ready</span></div>
<div class="ac-wave" aria-hidden="true">{bars}</div>
<ol class="ac-tx" aria-live="polite"><li class="ac-hint">Press play to hear Anna take this call.</li></ol>
<div class="ac-ctl"><button type="button" class="ac-play" aria-label="Play call"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8 5.5v13l10.5-6.5z"/><path class="ps" d="M8.5 6v12M15.5 6v12"/></svg><span>Play call</span></button>
<button type="button" class="ac-snd" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="on" d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg><span>Sound on</span></button>
<button type="button" class="ac-rs" aria-label="Start over"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5M5 4.5V8h3.5"/></svg></button></div>
</div><i class="ac-home" aria-hidden="true"></i></div>
<img class="ac-bez" src="/img/app/iphone-frame-760.webp" alt="" width="380" height="777" decoding="async"></div>
<div class="ac-did"><p class="ac-k">What Anna did</p><ol>{steps}</ol>
<div class="ac-out" data-out><span data-oi></span><div><b data-ot></b><small data-od></small></div></div></div>
</div></div>
<script type="application/json" class="ac-data">{data}</script><script type="application/json" class="ac-icons">{icons}</script>
<p class="ac-note">{"A sample call with a fictional practice and patient" if mini else "Sample calls with fictional patients"}, scripted and {"voiced with AI voices" if voiced else "voiced by your browser"}. Arrow's voice agent isn't connected to live phone lines yet.</p>
</section>'''


PLACE = {'primary-care': 'a family practice', 'pediatrics': 'a pediatric office', 'dermatology': 'a dermatology clinic', 'dental': 'a dental office', 'orthopedics': 'an orthopedic practice', 'med-spa': 'a med spa', 'functional-medicine': 'a functional medicine clinic', 'behavioral-health': 'a counseling practice'}

def spec_section(slug):
    """The specialty page's one sample call, or "" for specialties without one."""
    c = SPEC_CALLS.get(slug)
    if not c:
        return ""
    return section("AI receptionist", f"Hear Anna answer the phone at {PLACE[slug]}.", "Booked before they hang up." if c["icon"] != "alert" else "Urgent calls go to a person.",
                   calls=[dict(c, cap="")], results=[c["result"]], sid="call", aud=f"{slug}-")


# The AI receptionist page (/platform/ai-receptionist). Every claim matches the app's Voice agent card
# (app/src/app/schedule/page.tsx): answers every call 24/7, books and reschedules, takes refill requests,
# routes urgent symptoms to nursing, and calls and transcripts land in the Inbox.
FEATS = [
    ("Answers every call, day and night.",
     "Turn on Anna, the voice agent, when you set up Arrow, and she picks up your practice line around the clock in your practice's name. The Schedule shows how many calls she took this week, how many she booked and how many she handed to your team.",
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
    dim = ""
    try:  # intrinsic size, so the page doesn't shift while screenshots load
        from PIL import Image
        iw, ih = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "img", "app", f"{name}-{w}.webp")).size
        dim = f' width="{iw}" height="{ih}"'
    except Exception:
        pass
    return f'<img src="/img/app/{name}-{w}.webp" srcset="{srcset}" sizes="{sizes}"{dim} alt="Arrow showing {E(alt)}" loading="lazy" decoding="async">'

def page_body(screen, land, ctaband):
    chk = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
    feats = ""
    for i, (h, d, pts, imgs) in enumerate(FEATS):
        shots = "".join(f'<div class="rx-ui rx-ui{k}">{_img(n, w, a, "(max-width: 900px) 86vw, 560px")}</div>' for k, (n, w, a) in enumerate(imgs))
        lis = "".join(f"<li>{chk}{E(x)}</li>" for x in pts)
        feats += (f'<article class="rx-f{" rx-wide" if i == 0 else ""}"><div class="rx-art">{shots}</div>'
                  f'<div class="rx-tx"><p class="rx-n">{i + 1:02d}</p><h3>{E(h)}</h3><p>{E(d)}</p><ul>{lis}</ul></div></article>')
    faq = [
        ("Is the AI receptionist answering real calls today?", "Not yet. The voice agent isn't connected to a phone carrier yet, so calls in the demo are simulated with fictional patients, and the sample calls on this page are scripted. Once connected, it answers your practice number."),
        ("What does it cost?", "Voice AI is billed by usage. The voice agent uses credits, billed by usage on top of the $149 per practitioner a month. The text and chat agents are included."),
        ("Does it give medical advice?", "No. When a caller describes a symptom, the voice agent routes the call to nursing as an urgent conversation and tells callers with severe symptoms to call 911. It books, moves visits and takes messages; clinical decisions stay with your team."),
        ("Where do the calls end up?", "In the Arrow inbox, under Calls and voicemail, threaded on the patient's timeline next to their texts, emails and visits, with a summary and the transcript."),
        ("Can patients still book other ways?", "Yes. The voice agent, the chat agent, online booking, the patient portal, your front desk and outside AI assistants all book into the same calendar."),
    ]
    faq_html = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in faq)
    return (f'''
<section class="sx-hero rx-hero"><div class="sx-hc">
<p class="sx-eye"><a href="/platform">Platform</a><span>/</span><a href="/platform/crm">Patient CRM</a><span>/</span>AI receptionist</p>
<h1 class="sx-h1">An AI receptionist that books the visit before the caller hangs up.</h1>
<p class="sx-sub">Anna, Arrow's voice agent, answers your practice line around the clock, books and moves visits on your live schedule, sends urgent symptoms to nursing and files every call in the inbox.</p>
<p class="sx-btns"><a class="lbtn" href="/demo">Book a demo{ARROW}</a><a class="sx-ghost" href="#calls">Hear a sample call</a></p></div>
<div class="sx-stage sx-photo">{land("bluff", eager=True)}{screen("calls", "(max-width: 900px) 94vw, 1100px", "win")}</div>
<p class="rx-note">Real Arrow screens with sample data. Patients shown are fictional.</p></section>
{section("Sample calls", "Press play on five calls.", "Each one ends on your schedule or with your team.", ("See pricing", "/pricing"))}
<section class="sx-sec rx-sec"><div class="sx-head"><h2>What it does</h2><p>Everything here is in the Arrow app today. Live phone lines are on the way.</p></div>
<div class="rx-grid">{feats}</div></section>
<section class="sx-sec sx-faq"><h2>AI receptionist questions</h2><div class="faq">{faq_html}</div></section>
{ctaband("Hear Anna answer your practice line.")}''')
