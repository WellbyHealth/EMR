"""Home page sections in the calm (Fernand-style) system: small UI drawings for cards,
channel-style product cards, and the icon set. All copy is ARIYA's own."""
from calm import valley

ICON = {
    "ehr": '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
    "rcm": '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>',
    "crm": '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    "dispensing": '<rect x="7" y="3" width="10" height="4" rx="1"/><path d="M8 7h8v13a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"/><path d="M10 13h4M12 11v4"/>',
    "ops-finance": '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    "ai-assistant": '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',
}

def icon(k):
    return f'<svg class="fi" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[k]}</svg>'

def channels(cats, E):
    cards = "".join(
        f'<a class="ch-card" href="/platform/{c["slug"]}"><span class="ch-ico">{icon(c["slug"])}</span><h3>{E(c["name"])}</h3>'
        f'<p>{E(c["lead"].split(". ")[0])}.</p><span class="ch-more">See features</span></a>' for c in cats)
    return f'''<section class="fsec"><div class="wrap">
<h2>Everything the practice runs on,<br class="m-hide"> on one patient record</h2>
<p class="subtext">Chart, bill, message, prescribe, dispense and pay vendors from the same place. Six products that would each be a company on their own, sharing one patient, one record and one AI.</p>
<div class="ch-wrap" data-rail><button class="ch-arrow l" type="button" aria-label="Scroll left">‹</button><div class="ch-rail">{cards}</div><button class="ch-arrow r" type="button" aria-label="Scroll right">›</button></div>
</div></section>'''

def letter():
    return '''<section class="why"><div class="wrap pitch">
<h2>Run your practice.<br>Not fifteen tools.</h2>
<p>A chart in one system. Claims in another. Texts on a phone, voicemails on a second line, faxes on a third. Supplements in a separate store, bills in three bank portals, reports in a spreadsheet nobody trusts.</p>
<p>Every handoff between them is a place where something gets re-keyed, missed or paid late. A code typed twice. A refill nobody saw. A patient balance that sat for ninety days because the claim lived somewhere else.</p>
<p>ARIYA puts the whole practice under one roof. The scribe writes the note while you talk. Codes flow from the note into a scrubbed claim. Patients pay by text. Vendor bills, cards and budgets sit next to every visit and payment.</p>
<p>We move your data for free, train every role, and stay on one login with you after go-live. No setup maze, and nothing to stitch together.</p>
<p class="why-sign">The ARIYA team</p>
</div></section>'''

def _mini_note():
    return '''<div class="mui"><div class="mui-h"><span class="mav">EG</span><b>Eli Gomez</b><span class="mt">Sick visit · Room 3</span></div>
<p class="mq">“No chest pain. Just tired in the afternoons.”</p>
<div class="mrow"><span class="mk">Assessment</span>Fatigue, unspecified (R53.83)</div>
<div class="mtag">Drafted by the scribe · ready to sign</div></div>'''

def _mini_claim():
    return '''<div class="mui"><div class="mui-h"><b>Claim CLM-2404</b><span class="mpill good">Scrubbed</span></div>
<div class="mrow"><span class="mk">99213</span>Office visit, est. patient<span class="mamt">$132</span></div>
<div class="mrow"><span class="mk">R53.83</span>From the signed note</div>
<div class="mtag">Sent to UnitedHealthcare · no errors</div></div>'''

def _mini_pay():
    return '''<div class="mui"><div class="mui-h"><span class="mav b">MP</span><b>Maya Patel</b><span class="mt">Text</span></div>
<div class="mbub">Your balance of $40.00 is ready. Pay securely here.</div>
<div class="mbub me">Paid, thank you!</div>
<div class="mtag">Copay paid · $40.00 · card on file</div></div>'''

def feat3():
    cards = [
        ("dawn", _mini_note(), "The scribe writes the note", "Talk to the patient. Ambient AI drafts the chart, suggests codes and queues orders while you listen."),
        ("day", _mini_claim(), "The claim builds itself", "Codes flow from the signed note into a scrubbed claim. No re-keying into a separate billing system."),
        ("dusk", _mini_pay(), "Patients pay by text", "Balances go out as a secure text-to-pay link the moment the visit closes, with cards on file and plans."),
    ]
    html = "".join(f'''<div class="f3-card"><div class="f3-art">{valley("f3" + m, house=(m == "dawn"), h=700, mood=m)}{ui}</div><div class="f3-body"><h3>{t}</h3><p>{d}</p></div></div>''' for m, ui, t, d in cards)
    return f'''<section class="fsec"><div class="wrap">
<span class="stag">No more re-keying</span>
<h2>The record and the money finally<br class="m-hide"> live in the same place</h2>
<div class="f3-grid">{html}</div>
</div></section>'''

def statement():
    return '''<section class="fsec statement"><div class="wrap"><p>“Why run your practice on 15 platforms when you can run it on one?”</p><span>The question ARIYA was built to answer</span></div></section>'''

def ai_cards():
    items = [("Ambient scribe", "Records the visit with consent and drafts a structured note in your template, in seconds."),
             ("AI coding", "Suggests codes from the note and flags what a payer will reject before the claim goes out."),
             ("Booking agents", "Voice and chat agents answer every call and text and fill the schedule around the clock."),
             ("Ask ARIYA", "Answers questions across the chart and the money, then offers to act on them.")]
    return '<div class="crow">' + "".join(f'<div class="fcard"><h3>{t}</h3><p>{d}</p></div>' for t, d in items) + "</div>"

def calm_cards():
    one = '<div class="ci ci-one"><i></i><i class="on"></i><i></i></div>'
    needs = '<div class="ci ci-needs"><div><small>NEEDS YOU</small><b>7</b></div><div><small>VISITS LEFT</small><b>19</b></div><div><small>DENIALS</small><b class="good">0</b></div></div>'
    prog = '<div class="ci ci-prog"><small>18 OF 37 VISITS SIGNED</small><span><i style="width:49%"></i></span></div>'
    cards = [(one, "One patient at a time", "Each visit opens on one patient timeline, so nobody hunts across tabs for what happened last."),
             (needs, "A Needs-you list", "Every morning ARIYA lists what actually needs a person today, and drafts the rest."),
             (prog, "Progress you can see", "Signed notes, sent claims and paid balances add up through the day, so the team knows where it stands.")]
    row = "".join(f'<div class="fcard c">{i}<h3>{t}</h3><p>{d}</p></div>' for i, t, d in cards)
    keys = f'''<div class="krow"><div class="fcard kbig"><div class="keys"><span class="key">⌘</span><span class="key">K</span></div><h3>Find any patient in a keystroke</h3><p>Search every chart, claim and conversation from anywhere in ARIYA.</p></div>
<div class="fcard ksmall"><div class="keys sm"><span class="kl">Press</span><span class="key">⌘</span><span class="key">J</span><span class="kl">to ask</span></div><h3>Ask ARIYA from any screen</h3><p>Open the assistant over whatever you're working on, and keep your place.</p></div></div>'''
    return f'''<section class="fsec center"><div class="wrap">
<h2><span class="u-block">ARIYA is built to be calm.</span><span class="u-subtle">Fewer tabs, fewer clicks, nothing typed twice.</span></h2>
<p class="subtext">The front desk, the exam room and the back office see the same record, so the day has fewer handoffs and fewer surprises.</p>
<div class="crow three">{row}</div>{keys}
</div></section>'''
