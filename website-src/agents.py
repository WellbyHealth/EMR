"""'Arrow does the paperwork' scene: the signed-to-be note in the middle, and around it the work the
agents did from it. Every card waits for a person to confirm. Messages to patients stay about scheduling."""

NOTE = '''<div class="ag-note"><div class="ag-nh"><span class="ag-av">WK</span><div><b>Walter Kim</b><small>Follow-up · Dr. Robert Milstone · Room 2</small></div><span class="ag-st">Review note</span></div>
<div class="ag-nb"><h4>Subjective</h4><p>Follow-up for type 2 diabetes after metformin adjustment. Fasting sugars mostly in the 120s. New afternoon fatigue. Denies chest pain, dizziness or shortness of breath. Sleeping about 6 hours.</p>
<h4>Objective</h4><p>BP 134/84 · HR 72 · Wt 214 lb · A1c 7.1% (was 7.8%). Feet: monofilament intact.</p>
<h4>Assessment</h4><p>1. Type 2 diabetes without complications, improving.<br>2. Fatigue. Check B12 on long-term metformin.</p>
<h4>Plan</h4><p>Switch to metformin ER 1,000 mg with dinner. CBC, TSH, B12. Walk after dinner. Follow up in 3 months with A1c.</p></div>
<div class="ag-chips"><small>Suggested problem list updates</small><span>E11.9 improving</span><span>R53.83 fatigue</span></div></div>'''

def card(label, body, btn, alt="Edit"):
    return f'<div class="ag-c"><i class="ag-k k1"></i><i class="ag-k k2"></i><i class="ag-k k3"></i><i class="ag-k k4"></i><p class="ag-l"><span></span>{label}</p>{body}<div class="ag-b"><span class="ghost">{alt}</span><span class="go">{btn}</span></div></div>'

CARDS_L = [
    card("Vitals and A1c pulled from the note", '<div class="ag-pills"><span>BP <b>134/84</b></span><span>HR <b>72</b></span><span>Weight <b>214 lb</b></span><span>A1c <b>7.1%</b> <em>↓ 0.7</em></span></div>', "Accept all"),
    card("Care gap flagged", '<p class="ag-t"><b>Diabetic eye exam</b> <span class="ag-due">Overdue</span></p><p class="ag-s">Last retinal exam 14 months ago. Suggest an ophthalmology referral.</p>', "Add to plan", "Dismiss"),
    card("3 codes added to the claim", '<ul class="ag-codes"><li><code>99214</code>Est. patient, moderate<em>“let\'s switch you to extended release”</em></li><li><code>E11.9</code>Type 2 diabetes<em>“your A1c came back at 7.1”</em></li><li><code>R53.83</code>Other fatigue<em>“tired in the afternoons”</em></li></ul>', "Review codes"),
]
CARDS_R = [
    card("Follow-up text ready", '<div class="ag-sms"><small>To Walter Kim · text</small><p>Hi Walter, Dr. Milstone would like to see you again in about 3 months. Tap to pick a time: runonarrow.com/b/4TR8</p></div>', "Send"),
    card("Consent on file", '<p class="ag-t"><b>Consent to record the visit</b></p><p class="ag-sig">Walter Kim</p><p class="ag-s">Signed from a secure link · Dec 3, 2:48 pm</p>', "View", "Print"),
    card("3 lab orders queued", '<ul class="ag-ord"><li>CBC with differential</li><li>TSH</li><li>Vitamin B12</li></ul><p class="ag-s">Sent when you sign the note.</p>', "Sign with note", "Change"),
]

def agents():
    L = "".join(CARDS_L); R = "".join(CARDS_R)
    return f'''<section class="fsec ag-sec dotbg"><div class="wrap">
<h2 class="ag-h" data-words>Arrow does the paperwork. You confirm each step.</h2>
<p class="subtext ag-sub">After the visit, the agents pull vitals, flag care gaps, code the claim, queue orders and draft the follow-up text. Nothing goes out until someone on your team says yes.</p>
<div class="ag" data-agents><div class="ag-col">{L}</div><div class="ag-mid">{NOTE}</div><div class="ag-col">{R}</div></div>
</div></section>'''
