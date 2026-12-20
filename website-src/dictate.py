"""The ambient scribe demo on the AI EHR page: a short, scripted follow-up visit plays (captions, plus the browser's own
voices when sound is on) and the SOAP note on the right fills in as each point is said.

Fictional clinician and patient. The scribe drafts; the clinician reviews and signs, which is what the EHR page and
its FAQ already say. Keep the note to what was said in the visit.
"""
import hashlib
import json
import os
from html import escape as E

ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'

SECTIONS = [("S", "Subjective"), ("O", "Objective"), ("A", "Assessment"), ("P", "Plan")]

# Dec 15: no drug names in this sample (Google Ads limits ads whose landing page names a prescription drug).
# Voices: Dr. Lee is ElevenLabs "Claire", Rafael is "Nate" (eleven_v4), levels matched with loudnorm.
# who: d = clinician, p = patient. Then the spoken line, then what the scribe adds to the note: [(section, text), ...].
VISIT = [
    ("d", "Hi Rafael, good to see you. How have your blood pressure readings been since our last visit?", []),
    ("p", "Better. Mostly 128 to 134 over the low 80s at home.", [(0, "Follow-up for hypertension after lifestyle changes."), (0, "Home BP 128 to 134 over low 80s.")]),
    ("d", "That's a real improvement. How's the walking going?", []),
    ("p", "Thirty minutes most mornings, and I've cut way back on salt.", [(0, "Walking 30 minutes most mornings. Lower-salt diet.")]),
    ("d", "Your pressure today is 132 over 82, and your lungs sound clear.", [(1, "BP 132/82."), (1, "Lungs clear to auscultation.")]),
    ("d", "You're close to goal, so let's keep the same plan, and keep logging your readings at home.", [(2, "Hypertension, improving with lifestyle changes."), (3, "Continue current plan. Log home BP readings.")]),
    ("p", "Okay, that sounds good.", []),
    ("d", "We'll recheck your blood pressure and a basic metabolic panel in four weeks.", [(3, "Recheck BP and basic metabolic panel in 4 weeks.")]),
    ("p", "Will do. Thanks, Dr. Lee.", []),
]

_AUD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "audio", "scribe")

def _audio(k):
    f = f"visit-{k + 1:02d}.mp3"
    fp = os.path.join(_AUD, f)  # ?v= changes with the file, so a re-recorded line never mixes with a cached old one
    return f"/audio/scribe/{f}?v={hashlib.md5(open(fp, 'rb').read()).hexdigest()[:8]}" if os.path.exists(fp) else ""


def section():
    data = json.dumps([[w, t, n, _audio(k)] for k, (w, t, n) in enumerate(VISIT)], separators=(",", ":")).replace("</", "<\\/")
    voiced = any(_audio(k) for k in range(len(VISIT)))
    bars = "".join(f'<i style="--h:{h}"></i>' for h in (6, 12, 18, 10, 24, 15, 28, 18, 11, 22, 30, 15, 9, 20, 26, 13, 8, 17, 12, 21))
    # Dec 20 (Yaniv, "fix this"): before play, the note shows the finished draft instead of empty placeholder bars.
    # Pressing play clears it and the visit writes it again line by line.
    done = [[t for w, _, n in VISIT for (sx, t) in n if sx == i] for i in range(len(SECTIONS))]
    secs = "".join(f'<div class="sd-s" data-s="{i}"><p class="sd-h"><b>{k}</b>{E(n)}</p><ul>{"".join(f"<li>{E(t)}</li>" for t in done[i])}</ul></div>'
                   for i, (k, n) in enumerate(SECTIONS))
    tail = "".join(f'<li class="{"a" if w == "d" else "p"}">{E(t)}</li>' for w, t, _ in VISIT[-5:])
    return f'''<section class="ac sd signed" id="scribe" data-sd>
<div class="ac-head"><div><h2>Talk to your patient, <span class="mute">and Arrow drafts the note for you to sign.</span></h2></div>
<div class="ac-cta"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="fb fb-white" href="/try">Try the demo</a></div></div>
<div class="ac-stage"><div class="ac-win">
<div class="ac-bar"><i></i><i></i><i></i><span>Arrow · Visit · Rafael Nakamura</span></div>
<div class="sd-grid">
<div class="sd-room">
<div class="ac-who"><span class="sd-rec" aria-hidden="true"></span><div><b>Follow-up visit</b><small>Dr. Lee · Exam room 2 · <span data-tm>0:00</span></small></div><span class="ac-pill" data-pill>Ready</span></div>
<div class="ac-wave" aria-hidden="true">{bars}</div>
<ol class="ac-tx sd-tx" aria-live="polite">{tail}</ol>
<div class="ac-ctl"><button type="button" class="ac-play" aria-label="Play visit"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8 5.5v13l10.5-6.5z"/><path class="ps" d="M8.5 6v12M15.5 6v12"/></svg><span>Play visit</span></button>
<button type="button" class="ac-snd" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="on" d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg><span>Sound on</span></button>
<button type="button" class="ac-rs" aria-label="Start over"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5M5 4.5V8h3.5"/></svg></button></div>
</div>
<div class="sd-note"><div class="sd-nh"><div><p class="ac-k">Progress note</p><b>Hypertension follow-up</b></div><span class="sd-st" data-ns>Draft ready</span></div>
<div class="sd-body">{secs}</div>
<div class="sd-sign"><span>Draft ready for Dr. Lee to review and sign.</span><i>Sign</i></div></div>
</div></div></div>
<script type="application/json" class="sd-data">{data}</script>

</section>'''
