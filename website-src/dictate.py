"""The ambient scribe demo on the AI EHR page: a short, scripted follow-up visit plays (captions, plus the browser's own
voices when sound is on) and the SOAP note on the right fills in as each point is said.

Fictional clinician and patient. The scribe drafts; the clinician reviews and signs, which is what the EHR page and
its FAQ already say. Keep the note to what was said in the visit.
"""
import json
import os
from html import escape as E

ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'

SECTIONS = [("S", "Subjective"), ("O", "Objective"), ("A", "Assessment"), ("P", "Plan")]

# who: d = clinician, p = patient. Then the spoken line, then what the scribe adds to the note: [(section, text), ...].
VISIT = [
    ("d", "Hi Rafael, good to see you. How have your blood pressure readings been since we started lisinopril?", []),
    ("p", "Better. Mostly 128 to 134 over the low 80s at home.", [(0, "Follow-up for hypertension, 4 weeks on lisinopril 10 mg daily."), (0, "Home BP 128 to 134 over low 80s.")]),
    ("d", "That's a real improvement. Any side effects?", []),
    ("p", "A dry cough, mostly at night. It started about two weeks ago.", [(0, "Dry, nonproductive cough at night for 2 weeks.")]),
    ("d", "Your pressure today is 132 over 82, and your lungs sound clear.", [(1, "BP 132/82."), (1, "Lungs clear to auscultation.")]),
    ("d", "That cough is a known side effect of lisinopril, so let's switch you to losartan, 50 milligrams once a day.", [(2, "Hypertension, improved on treatment."), (2, "Cough, likely ACE inhibitor related."), (3, "Stop lisinopril. Start losartan 50 mg daily.")]),
    ("p", "Okay, that sounds good.", []),
    ("d", "We'll recheck your blood pressure and a basic metabolic panel in four weeks.", [(3, "Recheck BP and basic metabolic panel in 4 weeks.")]),
    ("p", "Will do. Thanks, Dr. Lee.", []),
]

_AUD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website", "audio", "scribe")

def _audio(k):
    f = f"visit-{k + 1:02d}.mp3"
    return f"/audio/scribe/{f}" if os.path.exists(os.path.join(_AUD, f)) else ""


def section():
    data = json.dumps([[w, t, n, _audio(k)] for k, (w, t, n) in enumerate(VISIT)], separators=(",", ":")).replace("</", "<\\/")
    voiced = any(_audio(k) for k in range(len(VISIT)))
    bars = "".join(f'<i style="--h:{h}"></i>' for h in (6, 12, 18, 10, 24, 15, 28, 18, 11, 22, 30, 15, 9, 20, 26, 13, 8, 17, 12, 21))
    secs = "".join(f'<div class="sd-s" data-s="{i}"><p class="sd-h"><b>{k}</b>{E(n)}</p><ul><li class="sd-sk"></li><li class="sd-sk s2"></li></ul></div>'
                   for i, (k, n) in enumerate(SECTIONS))
    return f'''<section class="ac sd" id="scribe" data-sd>
<div class="ac-head"><div><p class="eyebrow">Ambient AI scribe</p><h2>Talk to your patient. <span class="mute">Arrow drafts the note for you to sign.</span></h2></div>
<div class="ac-cta"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="fb fb-white" href="/try">Try the demo</a></div></div>
<div class="ac-stage"><div class="ac-win">
<div class="ac-bar"><i></i><i></i><i></i><span>Arrow · Visit · Rafael Nakamura</span></div>
<div class="sd-grid">
<div class="sd-room">
<div class="ac-who"><span class="sd-rec" aria-hidden="true"></span><div><b>Follow-up visit</b><small>Dr. Lee · Exam room 2 · <span data-tm>0:00</span></small></div><span class="ac-pill" data-pill>Ready</span></div>
<div class="ac-wave" aria-hidden="true">{bars}</div>
<ol class="ac-tx sd-tx" aria-live="polite"><li class="ac-hint">Press play to hear a two-minute visit, shortened.</li></ol>
<div class="ac-ctl"><button type="button" class="ac-play" aria-label="Play visit"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8 5.5v13l10.5-6.5z"/><path class="ps" d="M8.5 6v12M15.5 6v12"/></svg><span>Play visit</span></button>
<button type="button" class="ac-snd" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="on" d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg><span>Sound on</span></button>
<button type="button" class="ac-rs" aria-label="Start over"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5M5 4.5V8h3.5"/></svg></button></div>
</div>
<div class="sd-note"><div class="sd-nh"><div><p class="ac-k">Progress note</p><b>Hypertension follow-up</b></div><span class="sd-st" data-ns>Waiting for the visit</span></div>
<div class="sd-body">{secs}</div>
<div class="sd-sign"><span>Draft ready for Dr. Lee to review and sign.</span><i>Sign</i></div></div>
</div></div></div>
<script type="application/json" class="sd-data">{data}</script>
<p class="ac-note">A sample visit with a fictional patient, scripted and {"voiced with AI voices" if voiced else "voiced by your browser"}. The scribe drafts the note in your template; you review and sign it.</p>
</section>'''
