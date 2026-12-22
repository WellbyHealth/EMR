"""The AI receptionist: five scripted sample calls in an Arrow-style call console. Pick a call and its transcript plays
with captions (and the browser's own voices when sound is on), while "What Anna did" ticks off each step and shows the
outcome card at the moment the visit is booked. Used on the home page and on /platform/ai-receptionist.

Arrow's voice agent is live on real phone lines (Dec 8, 2026), but these demo calls are scripted, so they stay labelled sample
calls with fictional patients. Every step describes something the app's Voice agent card already says it does
(app/src/app/schedule/page.tsx); keep it that way.
"""
import hashlib
import json
import os
import re
from html import escape as E

from devices import land
import practices

ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
PRACTICE = "Maple Family Health"

STEPS = [
    ("Anna picks up", "On every call, nights and weekends included. It answers in your practice's name and checks who's calling against the record."),
    ("Takes care of it", "Books, moves or cancels visits on the live schedule, routes medication questions to your team, and texts forms, confirmations and payment links."),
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
def _hi(practice, when=""):
    """Anna's opener, read quick and bright like a drive-through greeting (Yaniv, Dec 8): the practice's name, that she's
    its AI assistant, and the question last."""
    return ("a", 0, f"{practice}, this is Anna, the practice's AI assistant. How can I help you{when}?")

CALLS = [
    dict(kind="Reschedule", who="Dan Ruiz", day="Sun", time="11:48 pm", icon="cal", toast="Visit moved", cap="A patient moves Thursday's follow-up, just before midnight.", lines=[
        _hi(PRACTICE, " tonight"),
        ("p", 0, "Hey, yeah, hi... it's Dan Ruiz. Sorry, I know it's late. I, uh, need to move my follow-up on Thursday? Something came up at work."),
        ("a", 0, "Oh, no problem at all, Dan. Let me just make sure it's you. What's your date of birth?"),
        ("p", 0, "March 3rd, '71."),
        ("a", 1, "Perfect, thanks. Okay, let me see... Dr. Lee has Tuesday at 9:30, or Wednesday at 2. Either of those work?"),
        ("p", 1, "Uh... Tuesday. Yeah, Tuesday at 9:30's good."),
        ("a", 1, "Great. You're all set for Tuesday at 9:30 with Dr. Lee, and I just texted you the new time too.", "t"),
        ("p", 1, "Awesome. Thanks so much."),
        ("a", 1, "You got it. Have a good night, Dan."),
        ("f", 3, "Summary and transcript filed on Dan Ruiz's timeline."),
    ]),
    dict(kind="New patient booking", who="Emily Carter", day="Tue", time="7:12 am", icon="user", toast="New patient booked", cap="Anna texts a link, and the caller books on her phone mid-call.", lines=[
        _hi(PRACTICE, " this morning"),
        ("p", 0, "Hi! Um, yeah, I'm a new patient, and I wanted to see someone about these headaches I keep getting?"),
        ("a", 1, "Oh, I'm sorry, that sounds rough. I can definitely help. I just texted you a secure link, so you can follow along on your phone while we talk."),
        ("p", 1, "Oh, okay. Yep... got it. I'm opening it now."),
        ("a", 1, "Great, I can see you're connected. Go ahead and pop your insurance in on the screen, and I'll check your coverage as soon as it's in."),
        ("p", 1, "Okay... um, it's Aetna, through work... Okay, that's in."),
        ("a", 1, "Good news, you're in network, and a new patient visit is a $25 copay. Dr. Patel has the earliest opening, this Friday morning."),
        ("p", 1, "Oh, nice. Yeah, Dr. Patel sounds good."),
        ("a", 1, "Okay. Dr. Patel has Friday at 9:30, 10:15, or 11. Any of those work?"),
        ("p", 1, "Um... let's do 10:15."),
        ("a", 1, "Perfect. So that's Friday at 10:15 with Dr. Patel, and a $25 copay. Just tap Book appointment if it all looks right."),
        ("p", 1, "Okay... and... done.", "t"),
        ("a", 1, "And you're booked, Emily! Your confirmation's on the screen, and I texted it to you too. Just bring your insurance card on Friday. Hope you feel better!"),
        ("f", 3, "New patient record, booking and transcript filed for Emily Carter."),
    ],
        # What Emily's phone shows from each line on: the page Anna texted, stepping along with the call.
        cc=[None, None, "sms", "connected", "insurance", "insurance-fill", "provider", "provider-pick", "time", "time-pick", "review", "booked", "booked", None]),
    dict(kind="Billing question and payment", who="Mateo Reyes", day="Fri", time="6:05 pm", icon="card", toast="Payment link sent", cap="A patient asks about a bill and pays it by text.", lines=[
        _hi(PRACTICE, " this evening"),
        ("p", 0, "Oh, hey, hi. Um... yeah, so I got this bill from you guys in the mail, and I'm... honestly not sure what it's for."),
        ("a", 0, "Oh, okay. Sure, let's take a look. Can I get your name and date of birth?"),
        ("p", 0, "Yeah, it's Mateo Reyes. And, uh... August 9th, '62."),
        ("a", 1, "Thanks, Mateo. Okay, one sec... Alright, so I see a $45 balance. That's your copay from the visit on November 18th."),
        ("p", 1, "Oh, right, right, the... yeah, the November one. Okay. Can I just pay that now, or..."),
        ("a", 1, "Yep, totally. I just texted you a secure link to pay. It should pop up in a few seconds.", "t"),
        ("p", 1, "Okay, yeah... got it. Alright, that went through. Thanks so much."),
        ("a", 1, "Of course! You're all set, Mateo. Have a good night."),
        ("p", 1, "You too. Bye."),
        ("f", 3, "Summary and transcript filed on Mateo Reyes's timeline."),
    ]),
    dict(kind="Symptom triage to a nurse", who="Grace Shin", day="Wed", time="9:37 pm", icon="alert", toast="Sent to nursing", cap="A caller with a new symptom goes straight to a nurse.", lines=[
        _hi(PRACTICE, " tonight"),
        ("p", 0, "Hi, um... this is Grace. I just started a new blood pressure pill, and I'm... I'm feeling really dizzy tonight."),
        ("a", 2, "Oh, I'm sorry, Grace. That doesn't feel good. First, if you faint, or have chest pain or trouble speaking, hang up and call 911, okay?"),
        ("p", 2, "No, no, nothing like that. It's just... dizzy. And kind of tired."),
        ("a", 2, "Okay. Thanks for telling me. I've sent this to the nurse on call with your medication list, and they'll call you back shortly.", "t"),
        ("p", 2, "Okay. Thank you, I appreciate it."),
        ("f", 3, "Urgent call summary filed on Grace Shin's timeline."),
    ]),
    dict(kind="Prescription refill", who="Rafael Nakamura", day="Sat", time="5:52 pm", icon="pill", toast="Refill request filed", cap="A patient asks for a refill before running out.", lines=[
        _hi(PRACTICE, " this evening"),
        ("p", 0, "Hi, yeah, uh... I'm almost out of my lisinopril."),
        ("a", 0, "Okay, I can help with that. What's your name and date of birth?"),
        ("p", 0, "Rafael Nakamura. January 22nd, '66."),
        ("a", 1, "Thanks, Rafael. I see lisinopril, 10 milligrams. Same pharmacy as usual, the CVS on Pine Street?"),
        ("p", 1, "Yep, yep, that's the one."),
        ("a", 1, "Great. I've sent the refill request to Dr. Lee to review, and you'll get a text when it goes to the pharmacy.", "t"),
        ("p", 1, "Perfect. Thanks, Anna."),
        ("a", 1, "You're welcome, Rafael. Have a good evening."),
        ("f", 3, "Refill request, summary and transcript filed on Rafael Nakamura's timeline."),
    ]),
]


# One short sample call per specialty page (the top 8). Same rules: fictional practices and patients, and every step is
# something the Voice agent card says it does. Shown with build.specialty() via spec_section().
# Lines may start with an ElevenLabs delivery tag like "[warmly]"; it shapes the recording and is never shown.
SPEC_CALLS = {
    "primary-care": dict(who="Nora Bennett", time="6:40 am", icon="cal", toast="Physical booked", result="Annual physical booked Mon 8:20 with Dr. Lee. Fasting reminder texted.", lines=[
        _hi("Elm Street Family Medicine", " this morning"),
        ("p", 0, "Hi, yeah, um, it's Nora Bennett. I'm due for my yearly physical, so I figured I'd call early."),
        ("a", 0, "Oh, good idea. Happy to book that, Nora. What's your date of birth?"),
        ("p", 0, "April 30th, '79."),
        ("a", 1, "Thanks. Okay, let me look... Dr. Lee has Monday at 8:20 in the morning. Does that work?"),
        ("p", 1, "Oh, early is perfect, actually."),
        ("a", 1, "Great, you're booked. And since labs are part of the visit, I texted you a reminder to skip breakfast that morning.", "t"),
        ("p", 1, "Oh, good call. Thank you!"),
        ("f", 3, "Summary and transcript filed on Nora Bennett's timeline."),
    ]),
    "pediatrics": dict(who="Jess Moreno", time="7:55 am", icon="cal", toast="Sick visit booked", result="Same-day sick visit booked at 3:40 with Dr. Okafor. Confirmation texted.", lines=[
        _hi("Little Oak Pediatrics", " this morning"),
        ("p", 0, "Hi, um, this is Jess Moreno. My daughter Lucia's had an earache since last night, and she's just... miserable."),
        ("a", 0, "Oh, poor thing. I'm sorry. What's Lucia's date of birth?"),
        ("p", 0, "September 14th, 2020."),
        ("a", 1, "Thanks. Okay... Dr. Okafor has a sick visit today at 3:40. Do you want it?"),
        ("p", 1, "Yes. Yes, please."),
        ("a", 1, "Okay, you're booked for 3:40 today. And if she has trouble breathing, or seems really unwell before then, call 911.", "t"),
        ("p", 1, "Okay. Thank you so much."),
        ("f", 3, "Summary and transcript filed on Lucia Moreno's timeline."),
    ]),
    "dermatology": dict(who="Owen Marsh", time="10:22 pm", icon="cal", toast="Skin check booked", result="Spot check booked Tue 11:00 with Dr. Shah. Confirmation texted.", lines=[
        _hi("Clearview Dermatology", " tonight"),
        ("p", 0, "Hi, yeah, I'm Owen. So, uh, there's a mole on my shoulder that looks kind of... different, and I'd like someone to check it out."),
        ("a", 0, "Of course. That's smart to get looked at. What's your date of birth, Owen?"),
        ("p", 0, "November 2nd, '85."),
        ("a", 1, "Thanks. Dr. Shah has a spot check on Tuesday at 11. Want me to grab it?"),
        ("p", 1, "Yeah, please do."),
        ("a", 1, "Done. You're booked for Tuesday at 11 with Dr. Shah, and I texted you the details.", "t"),
        ("p", 1, "Great, thanks."),
        ("f", 3, "Summary and transcript filed on Owen Marsh's timeline."),
    ]),
    "dental": dict(who="Lena Fischer", time="8:15 pm", icon="cal", toast="Cleaning moved", result="Cleaning moved to Sat 9:00 with Maria, hygienist. Confirmation texted.", lines=[
        _hi("Harbor Dental", " this evening"),
        ("p", 0, "Hi, it's Lena Fischer. I, um, need to move my cleaning on Wednesday."),
        ("a", 0, "Sure, no problem, Lena. Can you confirm your date of birth for me?"),
        ("p", 0, "July 8th, '93."),
        ("a", 1, "Thanks. So Maria has Thursday at 4:30, or Saturday at 9. Which one's better?"),
        ("p", 1, "Ooh... Saturday at 9."),
        ("a", 1, "Done! Your cleaning is now Saturday at 9, and I texted you the new time.", "t"),
        ("p", 1, "Perfect, thank you."),
        ("f", 3, "Summary and transcript filed on Lena Fischer's timeline."),
    ]),
    "orthopedics": dict(who="Sam Whitaker", time="9:10 pm", icon="alert", toast="Sent to nursing", result="Urgent conversation assigned to nursing, with the surgery date attached.", lines=[
        _hi("Summit Orthopedics", " tonight"),
        ("p", 0, "Hi, uh, it's Sam Whitaker. I had knee surgery last week, and tonight the knee's warmer, and... more swollen."),
        ("a", 2, "Okay, thanks for calling, Sam. Just so you know, if you have chest pain or trouble breathing, hang up and call 911."),
        ("p", 2, "No, no, nothing like that. It's just the knee."),
        ("a", 2, "Got it. I've sent this to the nurse on call with your surgery details, and they'll call you back shortly.", "t"),
        ("p", 2, "Okay. Thanks."),
        ("f", 3, "Urgent call summary filed on Sam Whitaker's timeline."),
    ]),
    "med-spa": dict(who="Chloe Adams", time="9:48 pm", icon="card", toast="Deposit link sent", result="Touch-up booked Fri 5:30 with Jordan. Deposit link texted.", lines=[
        _hi("Lumen Aesthetics", " tonight"),
        ("p", 0, "Hi, it's Chloe Adams! I'd love to book a touch-up with Jordan."),
        ("a", 0, "Oh, of course, Chloe. Can you confirm your date of birth?"),
        ("p", 0, "February 19th, '91."),
        ("a", 1, "Thanks! Jordan has Friday at 5:30. Want it?"),
        ("p", 1, "Yes! Friday's great."),
        ("a", 1, "You're booked! I just texted you a secure link for the deposit that holds the time.", "t"),
        ("p", 1, "Amazing, thank you!"),
        ("f", 3, "Summary and transcript filed on Chloe Adams's timeline."),
    ]),
    "functional-medicine": dict(who="Mark Ellison", time="6:30 pm", icon="pill", toast="Refill request filed", result="Refill request queued for Dr. Rivera to review.", lines=[
        _hi("Juniper Health", " this evening"),
        ("p", 0, "Hi, yeah, it's Mark Ellison. I'm, uh, running kind of low on my thyroid medication."),
        ("a", 0, "Sure, I can help with that. What's your date of birth, Mark?"),
        ("p", 0, "May 5th, '74."),
        ("a", 1, "Thanks. Okay, I see levothyroxine, 75 micrograms. Same pharmacy as last time?"),
        ("p", 1, "Yep, same one."),
        ("a", 1, "Great. I've sent the refill request to Dr. Rivera to review, and you'll get a text when it goes to the pharmacy.", "t"),
        ("p", 1, "Perfect, thanks."),
        ("f", 3, "Refill request, summary and transcript filed on Mark Ellison's timeline."),
    ]),
    "behavioral-health": dict(who="Ava Brooks", time="11:05 pm", icon="cal", toast="Session moved", result="Session moved to Fri 5:00 with Dana Cole, LCSW. Confirmation texted.", lines=[
        _hi("Northside Counseling", " tonight"),
        ("p", 0, "Hi, it's Ava Brooks. Um... I can't make my session on Thursday."),
        ("a", 0, "That's okay, thanks for letting us know, Ava. What's your date of birth?"),
        ("p", 0, "December 1st, '98."),
        ("a", 1, "Thanks. Dana has Friday at 5, or Monday at noon. Which works better for you?"),
        ("p", 1, "Friday at 5, please."),
        ("a", 1, "You're all set for Friday at 5 with Dana, and I texted you the new time.", "t"),
        ("p", 1, "Okay, thank you."),
        ("f", 3, "Summary and transcript filed on Ava Brooks's timeline."),
    ]),
}


RESULT = ["Moved to Tue 9:30 with Dr. Lee. Confirmation texted.", "Booked Fri 10:15 with Dr. Patel from a link Anna texted mid-call. Coverage checked, $25 copay.",
          "$45 copay. Secure payment link texted.", "Urgent conversation assigned to nursing, with the medication list.",
          "Refill request queued for Dr. Lee to review."]


_TAG = re.compile(r"\[[^\]]*\]\s*")

def _say(t):
    """A line as shown in captions: without its ElevenLabs delivery tags."""
    return _TAG.sub("", t)


def _ic(name, cls="ac-ic"):
    return f'<svg class="{cls}" viewBox="0 0 20 20" aria-hidden="true">{ICON[name]}</svg>'


# Recorded calls (ElevenLabs voices, mixed as one continuous call with natural timing, Dec 9): one mp3 per call in
# website/audio/calls/, named call1..call5 and <specialty>-1. CUES holds when each spoken line starts in that file
# (seconds), so the transcript and "What Anna did" stay in step with the audio. Calls without a file fall back to
# the browser's own voices, line by line. Re-recording a call means re-mixing it and updating its cues here.
# Dec 9: the functional medicine and Lumen openers re-voiced with Maple's drive-through cadence (quick run-up, lift on the last
# word of the name, short pause), spliced in at the same level; their later cues moved with the new opener.
# Dec 10: the functional medicine practice is now Juniper Health (Yaniv: Rootwell read as a weird name). Its opener is
# one smooth, unedited DeeDee take (eleven_v3) read as a single quick sentence, no breaks: lift on "Health", rise on
# "assistant", rising "this evening?". Trimmed, EQ-matched to the tone of Anna's later lines in the same call (fuller lows, more presence, same 7 kHz top end) and level-matched.
# FILE gives a re-recorded call a new file name, so no cache can mix it with the old recording.
_AUD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "audio", "calls")
CUES = {
    "call1": [0.4, 5.4, 15.51, 20.97, 23.4, 33.33, 37.94, 44.46, 46.55],
    "call2": [0.4, 5.63, 12.5, 21.32, 26.27, 33.61, 41.08, 50.2, 53.86, 60.66, 64.26, 73.23, 76.8],
    "call3": [0.51, 5.53, 14.66, 20.05, 26.1, 36.8, 44.21, 51.87, 58.09, 61.57],
    "call4": [0.4, 5.45, 13.01, 23.35, 29.75, 36.61],
    "call5": [0.4, 5.37, 9.55, 13.58, 18.81, 27.03, 29.25, 35.47, 37.47],
    "primary-care-1": [0.4, 5.92, 12.58, 17.02, 19.62, 26.67, 29.27, 36.2],
    "pediatrics-1": [0.4, 5.67, 13.92, 19.02, 21.66, 28.03, 29.91, 38.6],
    "dermatology-1": [0.4, 5.67, 14.08, 18.79, 21.3, 26.38, 27.88, 33.36],
    "dental-1": [0.4, 5.35, 10.74, 14.93, 17.58, 24.32, 27.51, 32.64],
    "orthopedics-1": [0.4, 5.22, 14.04, 21.9, 25.77, 31.49],
    "med-spa-1": [0.4, 5.16, 9.55, 13.22, 15.84, 19.56, 21.7, 26.52],
    "functional-medicine-1": [0.4, 4.8, 10.99, 14.65, 17.03, 24.19, 25.72, 32.25],
    "behavioral-health-1": [0.4, 5.21, 10.51, 14.79, 17.24, 23.25, 25.14, 30.05],
}

# Dec 11: two callers now give only their first name (their full sample names matched real people): the surname was
# cut from the recording, nothing re-voiced, and the cues after it moved up.
FILE = {"functional-medicine-1": "functional-medicine-1-v5", "dermatology-1": "dermatology-1-v2", "call4": "call4-v2"}

def _mix(i, aud="call"):
    f = FILE.get(f"{aud}{i + 1}", f"{aud}{i + 1}") + ".mp3"
    # The ?v= is the file's own hash, so a re-recorded call gets a new address: Safari (Dec 10) otherwise reuses parts
    # of the old file from its cache under the same name, and the new one won't play.
    fp = os.path.join(_AUD, f)
    return f"/audio/calls/{f}?v={hashlib.md5(open(fp, 'rb').read()).hexdigest()[:8]}" if os.path.exists(fp) else ""

def _cue(i, k, lines, aud="call"):
    """When spoken line k of call i starts in its recording, or None for the filed note."""
    at = CUES.get(f"{aud}{i + 1}")
    if not at or lines[k][0] == "f":
        return None
    n = sum(1 for l in lines[:k] if l[0] != "f")
    return at[n] if n < len(at) else None


def _clock(t):
    """"6:40 am" -> "6:40", for the phone's status bar."""
    return t.split()[0]


def _initials(n):
    return "".join(w[0] for w in n.split()[:2])


def section(eyebrow="AI receptionist", h2="Anna answers the calls your front desk can't get to.", mute="", link=("Meet the AI receptionist", "/platform/ai-receptionist"), calls=None, results=None, sid="calls", aud="call", order=None):
    """The sample calls listed on the left, the live call on an iPhone in the middle, and what Anna did on the right,
    ticking off as the call goes. `order` lists the calls by their index in `calls` to show them in another order
    (the first one is the default call); each call keeps its own recordings and outcome."""
    calls = calls or CALLS; results = results or RESULT; mini = len(calls) == 1
    src = list(order) if order else list(range(len(calls)))
    calls = [calls[j] for j in src]; results = [results[j] for j in src]
    items = "".join(
        f'<li><button type="button" class="ac-it{" on" if i == 0 else ""}" data-i="{i}" aria-pressed="{"true" if i == 0 else "false"}">'
        f'<span class="ac-av ac-av-k">{_ic(c["icon"])}</span><span class="ac-itx"><b>{E(c.get("kind", c["who"]))}</b><small>{E(c["cap"])}</small><em class="ac-by">{E(c["who"])} · {E((c["day"] + " " if c.get("day") else "") + c["time"])}</em></span>'
        f'<span class="ac-chip">{_ic(c["icon"])}{E(c["toast"])}</span></button></li>' for i, c in enumerate(calls))
    data = json.dumps([dict(who=c["who"], time=c["time"], icon=c["icon"], toast=c["toast"], result=results[i], mix=_mix(src[i], aud),
                            lines=[[w, st, _say(t), len(rest) > 0, "", (c.get("cc") or [None] * 99)[k], _cue(src[i], k, c["lines"], aud) if _mix(src[i], aud) else None]
                                   for k, (w, st, t, *rest) in enumerate(c["lines"])]) for i, c in enumerate(calls)],
                      separators=(",", ":")).replace("</", "<\\/")
    icons = json.dumps({k: _ic(k) for k in ICON}, separators=(",", ":")).replace("</", "<\\/")
    used = {l[1] for l in calls[0]["lines"]}  # only the steps the first call goes through; site.js redoes this per call
    sc = lambda i: ' class="lst"' if i == max(used) else ("" if i in used else ' class="off"')
    steps = "".join(f'<li data-step="{i}"{sc(i)}><i class="ac-dot" aria-hidden="true"></i><div><b>{E(t)}</b><span>{E(d)}</span><em class="ac-skip">Not needed on this call</em></div></li>'
                    for i, (t, d) in enumerate(STEPS))
    bars = "".join(f'<i style="--h:{h}"></i>' for h in (6, 10, 16, 9, 22, 14, 28, 18, 12, 24, 30, 16, 10, 20, 26, 14, 8, 18, 12, 22, 16, 9, 14, 6))
    c0 = calls[0]
    # One call (specialty pages): the practice Anna answers for, with its logo, above the caller (Dec 10, Yaniv).
    pm = _PRAC.match(_say(c0["lines"][0][2])) if mini else None
    org = (f'<p class="ac-org">{practices.mark(pm.group(1), "ac-omk", 22)}<b>{E(pm.group(1))}</b><span>Anna, AI receptionist</span></p>' if pm and practices.has(pm.group(1)) else "")
    lst = "" if mini else f'<div class="ac-list"><p class="ac-k">{len(calls)} kinds of calls</p><ul>{items}</ul></div>'
    voiced = any(c["mix"] for c in json.loads(data))
    return f'''<section class="ac{" ac-mini" if mini else ""}" id="{sid}" data-ac>
<div class="ac-head"><div><h2>{E(h2)}{(' <span class="mute">' + E(mute) + '</span>') if mute else ""}</h2></div>
<div class="ac-cta"><span class="ac-meta">Voice AI billed by usage</span><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a>{"" if link[1] == "/demo" else f'<a class="fb fb-white" href="{link[1]}">{E(link[0])}</a>'}</div></div>
<div class="ac-stage"><div class="ac-grid">
{lst}
<div class="ac-phone"><div class="ac-scr">
<div class="ac-sb" aria-hidden="true"><b data-sbt>{E(_clock(c0["time"]))}</b><span class="ac-sig"><i></i><i></i><i></i><i></i></span></div>
<div class="ac-live">
{org}<div class="ac-who"><span class="ac-av ac-av-l">{_initials(c0["who"])}</span><div><b data-who>{E(c0["who"])}</b><small><span data-st>Incoming call, {E(c0["time"])}</span> · <span data-tm>0:00</span></small></div>
<span class="ac-pill" data-pill>Ready</span></div>
<div class="ac-wave" aria-hidden="true">{bars}</div>
<ol class="ac-tx" aria-live="polite"><li class="ac-hint">Press play to hear Anna take this call.</li></ol>
<div class="ac-ctl"><button type="button" class="ac-play" aria-label="Play call"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8 5.5v13l10.5-6.5z"/><path class="ps" d="M8.5 6v12M15.5 6v12"/></svg><span>Play call</span></button>
<button type="button" class="ac-snd" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="on" d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg><span>Sound on</span></button>
<button type="button" class="ac-rs" aria-label="Start over"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5M5 4.5V8h3.5"/></svg></button></div>
</div>{_companion() if any(c.get("cc") for c in calls) else ""}<p class="ac-cap" aria-hidden="true"><b data-capw></b><span data-capt></span></p><i class="ac-home" aria-hidden="true"></i></div>
<img class="ac-bez" src="/img/app/iphone-frame-760.webp" alt="" width="380" height="777" decoding="async"></div>
<div class="ac-did"><p class="ac-k">What Anna did</p><ol>{steps}</ol>
<div class="ac-out" data-out><span data-oi></span><div><b data-ot></b><small data-od></small></div></div></div>
</div></div>
<script type="application/json" class="ac-data">{data}</script><script type="application/json" class="ac-icons">{icons}</script>

</section>'''


def _companion():
    """Emily's phone during the call: the text from the practice, then the page Anna texted, one screen per step
    (connected, insurance and coverage, clinician, time, review, booked). Mirrors the app's in-call link page
    (app/src/components/CallCompanion.tsx) with this call's sample details. Visual only: the transcript is the text."""
    chk = '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>'
    head = (f'<div class="acc-top"><img class="acc-mark" src="{practices.src(PRACTICE)}" alt="" width="26" height="26"><span class="acc-org"><b>Maple Family Health</b><small>Book a visit</small></span>'
            '<span class="acc-live"><i></i>On a call with Anna</span></div>')
    def prog(n):
        bars = "".join(f'<i class="on"></i>' if k < n else "<i></i>" for k in range(4))
        return f'<div class="acc-prog"><span>Step {n} of 4</span><span class="acc-bars">{bars}</span></div>'
    provs = [("AP", "Dr. Patel", "MD, Family medicine", "Friday · 9:30 AM", True), ("SL", "Dr. Lee", "MD, Family medicine", "Friday · 2:00 PM", False), ("JM", "Jess Moreno", "NP-C", "Monday · 8:40 AM", False)]
    plist = "".join(f'<div class="acc-opt{" acc-p1" if i == 0 else ""}"><span class="acc-av">{a}</span><span class="acc-ot"><b>{n}{"<em>Earliest</em>" if e else ""}</b><small>{r}</small><small>Next opening: {t}</small></span><span class="acc-radio"></span></div>' for i, (a, n, r, t, e) in enumerate(provs))
    days = "".join(f'<span class="{"on" if w == "Fri" else ""}"><b>{w}</b><small>{n} open</small></span>' for w, n in (("Fri", 3), ("Mon", 5), ("Tue", 4), ("Wed", 6), ("Thu", 2)))
    times = "".join(f'<span class="{"acc-t2" if t == "10:15 AM" else ""}">{t}</span>' for t in ("9:30 AM", "10:15 AM", "11:00 AM"))
    return f'''<div class="acc" aria-hidden="true">
<div class="acc-sms"><b>Maple Family Health</b><span>Here's the secure link Anna mentioned: <u>app.runonarrow.com/c/pr8k2.pc</u></span><small>now</small></div>
<div class="acc-pg" data-s="connected">{head}<div class="acc-hello"><span class="acc-ring"><svg viewBox="0 0 24 24"><path d="M6.6 3.5h2.6l1.4 4-2 1.3a11 11 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6A2.1 2.1 0 0 1 18.4 19.5 15 15 0 0 1 4.5 5.6 2.1 2.1 0 0 1 6.6 3.5z"/></svg></span><h4>You're connected</h4><p>As you talk, Anna shares details here for you to review.</p></div></div>
<div class="acc-pg" data-s="insurance">{head}{prog(1)}<div class="acc-b"><h4>Your insurance</h4><p class="acc-sub">Anna checks your coverage before you choose who to see.</p>
<div class="acc-card"><b>Aetna Choice POS II</b><span><small>Member ID</small><i class="acc-mid"><span class="acc-type">W2846 1193</span></i><small>Emily Carter</small></span></div>
<span class="acc-f"><small>Insurance plan</small><i>Aetna Choice POS II</i></span><span class="acc-f"><small>Member ID</small><i><span class="acc-type">W2846 1193</span></i></span><span class="acc-btn">Check coverage</span></div></div>
<div class="acc-pg" data-s="provider">{head}{prog(2)}<div class="acc-b"><h4>Choose who to see</h4><p class="acc-tags"><span class="acc-in">✓ In network · $25 copay</span><span>Taking new patients</span></p>{plist}<span class="acc-btn">Choose Dr. Patel</span></div></div>
<div class="acc-pg" data-s="time">{head}{prog(3)}<div class="acc-b"><h4>Choose a time</h4><p class="acc-who"><span class="acc-av">AP</span><span><b>Dr. Patel</b><small>New patient · 40 min</small></span></p><p class="acc-k">This week</p><div class="acc-days">{days}</div><p class="acc-k">Morning</p><div class="acc-times">{times}</div><span class="acc-btn">Choose 10:15 AM</span></div></div>
<div class="acc-pg" data-s="review">{head}{prog(4)}<div class="acc-b"><h4>Review your visit</h4><div class="acc-sum"><span><small>Visit</small><b>New patient</b></span><span><small>With</small><b>Dr. Patel</b></span><span><small>When</small><b>Friday · 10:15 AM</b></span><span><small>Insurance</small><b>Aetna · in network</b></span><span class="acc-due"><small>Estimated copay</small><b>$25</b></span></div><span class="acc-btn">Book appointment</span></div></div>
<div class="acc-pg" data-s="booked">{head}<div class="acc-b acc-okb"><span class="acc-tick">{chk}</span><h4>You're booked, Emily</h4><small class="acc-code">Confirmation MF-EC8K2</small><div class="acc-okc"><b>Friday</b><span>10:15 AM · New patient</span><span class="acc-okw"><i>AP</i>Dr. Patel<br>Maple Family Health</span></div><span class="acc-btn alt">Add to Calendar</span></div></div>
</div>'''


# The sideways phone strip (Dec 9, Yaniv liked a row of iPhones that slides left to right as you scroll): every sample
# call on its own iPhone 18 Pro, with what it came to above the phone and the kind of call below it. Used on the home
# page and on /platform/ai-receptionist; the specialty pages keep their one-call console (section() above).
# The five practice calls come first (new patient booking, then the refill), then one call per specialty.
STRIP_ORDER = (1, 4, 0, 2, 3)
# Specialty calls on the strip: what kind of call it is, a one-line caption, and the day it came in (all after hours).
SPEC_STRIP = {
    "primary-care": ("Annual physical", "A patient books a yearly physical before the office opens.", "Fri"),
    "pediatrics": ("Same-day sick visit", "A parent gets a same-day visit for an earache.", "Wed"),
    "dermatology": ("Skin check", "A patient books a look at a mole that changed.", "Sun"),
    "dental": ("Dental cleaning moved", "A patient moves Wednesday's cleaning to Saturday.", "Mon"),
    "orthopedics": ("After surgery, to a nurse", "A swollen knee after surgery goes straight to a nurse.", "Thu"),
    "med-spa": ("Booking with a deposit", "A client books a touch-up and pays the deposit by text.", "Tue"),
    "functional-medicine": ("Thyroid refill", "A patient asks for a refill before running low.", "Sun"),
    "behavioral-health": ("Session moved", "A client moves Thursday's session to Friday.", "Mon"),
}
# Dec 9, Yaniv: the home page shows four calls, one per kind of job and one per kind of practice: a new patient booking at
# a family practice (first), a refill at a functional medicine clinic, a cleaning moved at a dental office, and a booking
# with a deposit paid by text at a med spa. No symptom triage here (too clinical for the home page).
# /platform/ai-receptionist keeps the rest (RX_PICK).
HOME_PICK = (0, 11, 8, 10)
# Dec 15 (Google Ads): /platform/ai-receptionist leaves out the two refill calls, since Google disapproves ads whose
# landing page offers prescription refills. They stay on the home page and the functional medicine page.
RX_PICK = tuple(k for k in range(13) if k not in (1, 11))
_PRAC = re.compile(r"^(.*?), this is Anna")

def _strip_calls():
    out = []
    for j in STRIP_ORDER:
        c = CALLS[j]
        out.append(dict(c, mix=_mix(j), cues=[_cue(j, k, c["lines"]) for k in range(len(c["lines"]))]))
    for slug, (kind, cap, day) in SPEC_STRIP.items():
        c = SPEC_CALLS[slug]; aud = f"{slug}-"
        out.append(dict(c, kind=kind, cap=cap, day=day, mix=_mix(0, aud), cues=[_cue(0, k, c["lines"], aud) for k in range(len(c["lines"]))]))
    for c in out:
        c["practice"] = _PRAC.match(c["lines"][0][2]).group(1)
    return out


SIG = '<svg viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>'
BAT = '<svg viewBox="0 0 27 13" aria-hidden="true"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2.5" y="2.5" width="19" height="8" rx="2"/><path d="M25 4.5v4a2 2 0 000-4z" opacity=".5"/></svg>'

# Dec 10, Yaniv ("a bit too busy"): the home page shows one iPhone with a switcher for its four calls, one short line
# in place of the numbered steps, the languages as one link, and one button. The AI receptionist page keeps the row.
SHORT = {"New patient booking": "New patient", "Thyroid refill": "Refill", "Dental cleaning moved": "Reschedule", "Booking with a deposit": "Deposit"}
LEDE = "She answers after hours and at lunch, books the visit during the call, and adds a call summary to the chart."

def strip(eyebrow="AI receptionist", h2="Anna answers the calls your front desk can't get to.", mute="", link=("Meet the AI receptionist", "/platform/ai-receptionist"), sid="calls", pick=None, lang=False, one=False):
    """All thirteen sample calls on a row of iPhones that slides sideways as the page scrolls (site.js pins it).
    With reduced motion, or without script, it is a plain row you swipe or step through with the arrows.
    `pick` lists which calls to show, by their place on the full strip (see HOME_PICK)."""
    calls = _strip_calls()
    if pick: calls = [calls[k] for k in pick]
    data = json.dumps([dict(who=c["who"], mix=c["mix"], lines=[[w, st, _say(t), len(rest) > 0, c["cues"][k]] for k, (w, st, t, *rest) in enumerate(c["lines"])])
                       for c in calls], separators=(",", ":")).replace("</", "<\\/")
    steps = "".join(f'<li data-step="{i}"><b>{E(t)}</b><span>{E(d)}</span></li>' for i, (t, d) in enumerate(STEPS))
    bars = "".join(f'<i style="--h:{h}"></i>' for h in (8, 14, 22, 12, 26, 16, 30, 18, 10, 24, 14, 20, 8))
    play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8.5 5.2v13.6L19.2 12z"/><path class="ps" d="M8.5 5.5v13M15.5 5.5v13"/></svg>'
    spk = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="on" d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
    end = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 13.6c4.9-4.2 12.7-4.2 17.6 0l-.9 2.6-3.6-1-.4-2.6a10.6 10.6 0 00-7.8 0l-.4 2.6-3.6 1z"/></svg>'
    cards = ""
    for i, c in enumerate(calls):
        when = f'{c["day"]} {c["time"]}'
        lbl = f'{c["kind"]}, {when}'
        used = sorted({l[1] for l in c["lines"]})
        sel = (' sel' if i == 0 else '') if one else ''
        # Dec 11, Yaniv: "these should have multiple phones again". The chosen call stands in front; the calls on
        # either side of it in the switcher stand behind it, smaller, to its left and right (site.js keeps data-pos).
        pos = (f' data-pos="{[0, 1, 2, -1][i] if len(calls) == 4 else (0 if i == 0 else 1 if i == 1 else -1 if i == len(calls) - 1 else 2)}"') if one else ''
        attrs = (f' id="{sid}-c{i}" role="tabpanel" aria-labelledby="{sid}-t{i}"' + ('' if i == 0 else ' inert')) if one else ''
        cards += (f'<li class="cs-c{sel}" data-i="{i}" data-steps="{" ".join(map(str, used))}"{pos}{attrs}>'
                  f'<p class="cs-out">{_ic(c["icon"], "cs-oi")}<svg class="cs-ok" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>{E(c["toast"])}</p>'
                  f'<div class="cs-ph"><div class="cs-scr">'
                  f'<div class="cs-sb" aria-hidden="true"><b>{E(_clock(c["time"]))}</b><span>{SIG}{BAT}</span></div>'
                  f'<div class="cs-top"><small class="cs-tm" aria-hidden="true">{E(when)}</small>{practices.mark(c["practice"], "cs-pmk", 64)}<b{' class="cs-long"' if len(c["practice"]) > 22 else ""}>{E(c["practice"])}</b><span>Anna, AI receptionist</span></div>'
                  f'<div class="cs-mid"><button type="button" class="cs-play" aria-label="Play call: {E(lbl)}" data-lbl="{E(lbl)}">{play}</button>'
                  f'<span class="cs-wave" aria-hidden="true">{bars}</span>'
                  f'<p class="cs-cap" aria-live="polite"><b></b><span></span></p></div>'
                  f'<div class="cs-keys"><span><button type="button" class="cs-snd" aria-pressed="true" aria-label="Sound">{spk}</button><small aria-hidden="true">Sound</small></span>'
                  f'<span><button type="button" class="cs-end" aria-label="End call" disabled>{end}</button><small aria-hidden="true">End</small></span></div>'
                  f'</div><img class="cs-bez" src="/img/app/iphone-frame-760.webp" alt="" width="380" height="777" loading="lazy" decoding="async"></div>'
                  + ('' if one else f'<div class="cs-note"><p class="cs-k">{i + 1:02d} · {E(when)}</p><b>{E(c["kind"])}</b><span>{E(c["cap"])}</span></div>') + '</li>')
    if one:
        tabs = "".join(f'<button type="button" role="tab" id="{sid}-t{i}" aria-controls="{sid}-c{i}" aria-selected="{str(i == 0).lower()}"'
                       f'{"" if i == 0 else " tabindex=-1"} data-i="{i}" title="{E(c["kind"])}">{E(SHORT.get(c["kind"], c["kind"]))}</button>' for i, c in enumerate(calls))
        langs = __import__("langs")
        return (f'<section class="cs cs-one" id="{sid}" data-cs data-one><div class="cs-pin"><div class="cs-panel">{land("clouds")}'
                f'<div class="cs-side"><h2>{E(h2)}{(' <span class="mute">' + E(mute) + '</span>') if mute else ""}</h2>'
                f'<p class="cs-lede">{E(LEDE)}</p>'
                + (f'<a class="cs-lang1" href="/platform/ai-receptionist#languages">Answers in {E(langs.COUNT)} languages</a>' if lang else '')
                + f'<div class="cs-cta"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="cs-more" href="{link[1]}">{E(link[0])}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></a></div></div>'
                f'<div class="cs-vp"><div class="cs-seg" role="tablist" aria-label="Sample calls">{tabs}</div>'
                f'<ol class="cs-track" aria-label="{len(calls)} calls Anna answered after hours">{cards}</ol></div>'
                f'</div></div><script type="application/json" class="cs-data">{data}</script></section>')
    return (f'<section class="cs" id="{sid}" data-cs><div class="cs-pin"><div class="cs-panel">{land("clouds")}'
            f'<div class="cs-side"><h2>{E(h2)}{(' <span class="mute">' + E(mute) + '</span>') if mute else ""}</h2>'
            f'<p class="cs-k cs-kk">How a call goes</p><ol class="cs-steps">{steps}</ol>{__import__("langs").mention() if lang else ""}'
            f'<div class="cs-cta"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a>{"" if link[1] == "/demo" else f'<a class="fb fb-white" href="{link[1]}">{E(link[0])}</a>'}</div></div>'
            f'<div class="cs-vp"><ol class="cs-track" aria-label="{len(calls)} calls Anna answered after hours">{cards}</ol></div>'
            f'<div class="cs-nav"><button type="button" class="cs-prev" aria-label="Previous call"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 4L6 8l4 4"/></svg></button>'
            f'<button type="button" class="cs-next" aria-label="Next call"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></button></div>'
            f'</div></div><script type="application/json" class="cs-data">{data}</script></section>')


PLACE = {'primary-care': 'a family practice', 'pediatrics': 'a pediatric office', 'dermatology': 'a dermatology clinic', 'dental': 'a dental office', 'orthopedics': 'an orthopedic practice', 'med-spa': 'a med spa', 'functional-medicine': 'a functional medicine clinic', 'behavioral-health': 'a counseling practice'}

def spec_section(slug):
    """The specialty page's one sample call, or "" for specialties without one."""
    c = SPEC_CALLS.get(slug)
    if not c:
        return ""
    return section("AI receptionist", f"Hear Anna answer the phone at {PLACE[slug]}.", "She books the visit before the caller hangs up." if c["icon"] != "alert" else "Urgent calls go to a person.",
                   calls=[dict(c, cap="")], results=[c["result"]], sid="call", aud=f"{slug}-")


# The AI receptionist page (/platform/ai-receptionist). Every claim matches the app's Voice agent card
# (Dec 10: languages, see langs.py, also on the card)
# (app/src/app/schedule/page.tsx): answers every call 24/7, books and reschedules, routes medication questions,
# routes urgent symptoms to nursing, and calls and transcripts land in the Inbox.
FEATS = [
    ("Answers the phone day and night",
     "Turn on Anna, the voice agent, when you set up Arrow, and she picks up your practice line around the clock in your practice's name. The Schedule shows how many calls she took this week, how many she booked and how many she handed to your team.",
     ["Answers at 2 am on a Sunday the same way it answers at 2 pm on a Tuesday", "Counts calls answered, booked and routed to staff", "Voice AI billed by usage, on top of the plan"],
     [("voice-agent", 900, "the Voice agent card: calls answered this week, booked or rescheduled, routed to staff"), ("voice-sources", 900, "where bookings come from, with the Arrow voice agent next to the front desk and online booking")]),
    ("Books on your real schedule",
     "The voice agent reads the same calendar your front desk uses, offers open times and books or moves the visit while the caller is still on the line. Every visit it books is labelled, so you always know who put it there.",
     ["Books, reschedules and cancels", "Each booking is tagged voice agent on the calendar", "Shares open slots with the chat agent and online booking"],
     [("voice-sched", 1200, "the schedule with visits labelled voice agent next to visits booked by staff and online")]),
    ("Sends urgent calls to a person",
     "When a caller describes a symptom, the call goes to nursing as an urgent conversation, with a callback timer and a reminder to send severe cases to 911. Medication questions are routed to your team.",
     ["Urgent symptoms routed to nursing", "Callback timer on every urgent call", "Medication questions routed to your team"],
     [("voice-urgent", 1200, "an urgent call in the inbox, assigned to nursing with a callback timer")]),
    # Dec 15 expert call: balance calls ("why do I owe this?") take up a billing team's afternoons. Anna reads the payer's
    # ERA on the visit and explains it (app: lib/companion.ts eraFor and the Pay step of the call link).
    ("Explains the bill to the patient",
     "When a patient calls about a balance, Anna reads the payer's ERA on that visit and explains it in plain words: what was billed, what the plan allowed and paid, and what's left as the patient's share. The caller sees the same breakdown on the link she texts, and pays from it.",
     ["Answers “didn't my insurance cover this?” from the ERA", "The breakdown on the caller's phone, with Apple Pay or a card", "Payment posted to the visit, call filed on the timeline"],
     "era"),
]

def _week():
    """Phones only: the Voice agent card's own numbers at a size you can read (the picture is 900px wide)."""
    rows = (("Calls answered this week", 148), ("Booked or rescheduled", 61), ("Routed to staff", 19))
    return ('<div class="rx-ui rx-era rx-week" aria-hidden="true"><div class="rx-eh"><b>Voice agent</b><span>This week</span></div>'
            + "".join(f'<div class="rx-er"><span>{a}</span><b>{n}</b></div>' for a, n in rows) + "</div>")


def _era_art():
    """Product visual for 'Explains the bill': the ERA on the visit, and the link on the caller's phone. Sample data."""
    rows = "".join(f'<div class="rx-er{" " + c if c else ""}"><span>{E(k)}</span><b>{E(v)}</b></div>' for k, v, c in [
        ("Billed", "$240.00", ""), ("Plan discount (CO-45)", "−$96.00", ""), ("Allowed", "$144.00", "t"),
        ("Deductible (PR-1)", "$60.00", ""), ("Coinsurance 20% (PR-2)", "$16.80", ""), ("Aetna paid", "$67.20", ""), ("Patient share", "$76.80", "s")])
    return (f'<div class="rx-ui rx-ui0 rx-era" role="img" aria-label="Arrow showing the ERA for a visit: billed $240, allowed $144, $60 to the deductible, $16.80 coinsurance, Aetna paid $67.20, patient share $76.80">'
            f'<div class="rx-eh"><b>ERA · Aetna Choice</b><span>Office visit · Nov 18</span></div>{rows}</div>'
            f'<div class="rx-ui rx-ui1 rx-say" aria-hidden="true"><p class="rx-sw">{_ic("card", "rx-si")}Anna, on the call</p>'
            '<p>“Your plan allowed $144 for that visit. $60 of it went to your deductible, which you\'ve now met for the year, and 20% of the rest is $16.80. So your share is $76.80, and Aetna paid $67.20.”</p>'
            '<p class="rx-tg">Payment link texted</p></div>')


def _img(name, w, alt, sizes):
    from devices import SHOTS_V
    ws = [w, 600 if w == 900 else 700]
    srcset = ", ".join(f"/img/app/{name}-{x}.webp?v={SHOTS_V} {x}w" for x in ws)
    dim = ""
    try:  # intrinsic size, so the page doesn't shift while screenshots load
        from PIL import Image
        iw, ih = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "img", "app", f"{name}-{w}.webp")).size
        dim = f' width="{iw}" height="{ih}"'
    except Exception:
        pass
    return f'<img src="/img/app/{name}-{w}.webp?v={SHOTS_V}" srcset="{srcset}" sizes="{sizes}"{dim} alt="Arrow showing {E(alt)}" loading="lazy" decoding="async">'

def rules_section():
    """Under the hero: Anna is flexible in the conversation and exact in the workflow behind it."""
    tick = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4l2.6 2.6L12 5.4"/></svg>'
    say = [("p", "Oh, my insurance changed. I'm on Medicare now."),
           ("a", "Thanks for telling me. I'll update that and check your coverage."),
           ("p", "Also, where do I park?")]
    steps = ["Caller matched to the patient's chart", "New insurance saved and coverage checked",
             "Visit type and provider confirmed for the new plan", "Call summary filed in the inbox"]
    bub = "".join(f'<p class="rr-b rr-{w}">{E(t)}</p>' for w, t in say)
    wave = "".join(f'<i style="--h:{h}"></i>' for h in (10, 22, 30, 18, 26, 34, 20, 28, 14, 24, 8))
    lis = "".join(f"<li>{tick}{E(t)}</li>" for t in steps)
    return f"""<section class="sx-sec rr-sec" aria-labelledby="rr-h"><div class="sx-head"><h2 id="rr-h">Anna talks with callers naturally and follows your practice's rules on every call.</h2>
<p>Callers change their minds, mention new insurance and ask side questions. Anna keeps the conversation going while each change runs through the same checks your front desk would make.</p></div>
<div class="rr-panel" role="img" aria-label="A caller tells Anna their insurance changed to Medicare and asks where to park. Behind the call, Arrow matches the caller to the chart, saves the new insurance and checks coverage, confirms the visit type and provider for the new plan, and files the call summary in the inbox.">
<div class="rr-col"><p class="rr-k"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3c4.4 0 7.5 2.8 7.5 6.3S14.4 15.6 10 15.6c-.9 0-1.8-.1-2.6-.4L3.5 17l1.2-3.3C3.3 12.6 2.5 11 2.5 9.3 2.5 5.8 5.6 3 10 3z"/></svg>In the conversation</p>
<div class="rr-chat">{bub}<div class="rr-wave" aria-hidden="true">{wave}</div></div></div>
<div class="rr-col"><p class="rr-k"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 6l-4 4 4 4M13 6l4 4-4 4"/></svg>In the workflow</p>
<div class="rr-wf"><span class="rr-link" aria-hidden="true"></span><ul class="rr-list">{lis}</ul>
<p class="rr-foot"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2h5l3 3v9H4zM9 2v3h3"/></svg>Your practice's rules apply on every call</p></div></div>
</div></section>"""


def page_body(screen, land, ctaband):
    import langs
    chk = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
    feats = ""
    for i, (h, d, pts, imgs) in enumerate(FEATS):
        shots = _era_art() if imgs == "era" else "".join(f'<div class="rx-ui rx-ui{k}">{_img(n, w, a, "(max-width: 900px) 86vw, 560px")}</div>' for k, (n, w, a) in enumerate(imgs))
        lis = "".join(f"<li>{chk}{E(x)}</li>" for x in pts)
        feats += (f'<article class="rx-f{" rx-wide" if i in (0, 3) else ""}"><div class="rx-art">{shots}{_week() if i == 0 else ""}</div>'
                  f'<div class="rx-tx"><p class="rx-n">{i + 1:02d}</p><h3>{E(h)}</h3><p>{E(d)}</p><ul>{lis}</ul></div></article>')
    faq = [
        ("Is the AI receptionist answering real calls today?", "Yes. Arrow's voice agent answers your practice number on a real phone line. The sample calls on this page are scripted, with fictional patients, so you can hear how it works."),
        ("What does it cost?", "Voice AI is billed by usage, in credits, separately from the Arrow plan. The text and chat agents are included."),
        ("Does it give medical advice?", "No. When a caller describes a symptom, the voice agent routes the call to nursing as an urgent conversation and tells callers with severe symptoms to call 911. It books, moves visits and takes messages; clinical decisions stay with your team."),
        ("Can Anna answer questions about a bill?", "Yes. When a patient calls about a balance, Anna reads the payer's ERA on the visit and explains what was billed, what the plan allowed and paid, and what the patient owes, then texts a secure link to pay. Anything she can't answer goes to your billing team in the inbox."),
        ("Where do the calls end up?", "In the Arrow inbox, under Calls and voicemail, threaded on the patient's timeline next to their texts, emails and visits, with a summary and the transcript."),
        ("Which languages does Anna speak?", "More than 90, including Spanish, Mandarin, Cantonese, Vietnamese, Filipino, Arabic, Korean and Russian. She answers in the language the caller speaks, and your team reads the summary in English. The full list is under Speaks your patients’ language on this page."),
        ("Can patients still book other ways?", "Yes. The voice agent, the chat agent, online booking, booking links you text, your front desk and outside AI assistants all book into the same calendar."),
    ]
    faq_html = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in faq)
    return (f'''
<section class="sx-hero rx-hero"><div class="sx-hc">
<p class="sx-eye"><a href="/platform">Platform</a><span>/</span><a href="/platform/crm">Patient CRM</a><span>/</span>AI receptionist</p>
<h1 class="sx-h1">An AI receptionist that books the visit before the caller hangs up.</h1>
<p class="sx-sub">Anna answers your practice line day and night, books visits on your live schedule, explains bills and files every call in the inbox.</p>
<p class="sx-btns"><a class="lbtn" href="/demo">Book a demo{ARROW}</a><a class="sx-ghost" href="#calls">Hear a sample call</a></p>{__import__("adlp").proof(("Answers on your own practice number", "Books into your live schedule", "Speaks more than 90 languages"))}</div>
<div class="sx-stage sx-photo">{land("bluff", eager=True)}{screen("calls", "(max-width: 900px) 94vw, 1100px", "win")}</div>
</section>
{rules_section()}
{strip("Sample calls", "Listen to eleven calls Anna answered", "after the office had closed.", ("Book a demo", "/demo"), pick=RX_PICK)}
<section class="sx-sec rx-sec"><div class="sx-head"><h2>What it does</h2><p>Everything here is in the Arrow app today, on your own phone line.</p></div>
<div class="rx-grid">{feats}</div></section>
{__import__("adlp").cta_row("Hear Anna answer a call for your practice", "In a 30-minute walkthrough we set Anna up with your hours and visit types, call her, and watch the visit land on the schedule.", "receptionist_after_features")}
{langs.section()}
<section class="sx-sec sx-faq"><h2>AI receptionist questions</h2><div class="faq">{faq_html}</div></section>
{ctaband("Hear Anna answer your practice line.", art="platform")}''')
