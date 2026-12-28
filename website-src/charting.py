"""/platform/ehr: the structured chart around the note. Every card here is something the Arrow app does today
(see app/src/lib/chart.ts, components/ChartData.tsx, NoteMeta.tsx and the visit note templates)."""
from html import escape as E
import lp

CARDS = [
    ("pulse", "blue", "A problem list that's kept, not piled up",
     "ICD-10 and SNOMED CT codes, onset date, active or chronic. When a medicine points to a diagnosis that isn't listed, Arrow suggests it for you to confirm."),
    ("alert", "bill", "Allergies with the reaction",
     "Penicillin with hives is not penicillin with anaphylaxis. The reaction and severity are on the chart and in the prescribing check."),
    ("pill", "med", "Med rec in one tap per medication",
     "Taking, dose changed or stopped, including over-the-counter drugs and supplements. The chart shows when the list was last reconciled, and by whom."),
    ("shield", "ok", "Prevention due, overdue first",
     "Screenings by age and condition, and the vaccine history, in primary care, functional medicine and veterinary practices."),
    ("heart", "bill", "Code status where you'll look",
     "Full code or DNR sits next to allergies in the chart header, with the advance directive, POLST and healthcare proxy one tap away."),
    ("check", "lab", "Consent and informed refusal",
     "Procedure consents, declined tests and against-medical-advice discussions, recorded with what was explained, dated and signed."),
    ("doc", "note", "Your format: SOAP, APSO, BIRP, DAP or SBAR",
     "Assessment and plan on top for the colleague in a hurry, BIRP and DAP for therapy sessions, SBAR for handoffs. The scribe writes into whichever you pick."),
    ("pen", "info", "Signed means signed",
     "Signed notes lock. Corrections go in a dated addendum, and every note keeps its history: drafted, edited, signed, addended."),
]

def section():
    cards = "".join(f'<div class="sx-g">{lp.si(i, t + " tile")}<b>{E(h)}</b><span>{E(p)}</span></div>' for i, t, h, p in CARDS)
    return f'''<section class="sx-sec" id="chart"><div class="sx-head"><h2>A chart you'd want to inherit</h2><p>The note is one visit. The rest of the chart is what the covering doctor, the next specialist and the patient rely on, so Arrow keeps it structured.</p></div>
<div class="sx-grid sx-grid4">{cards}</div></section>
<section class="sx-sec"><div class="sx-head"><h2>Notes your patients can read</h2><p>Patients have the right to read their notes, so in Arrow every signed note goes to the patient as a secure link the moment you sign it. No app to download, no password to forget.</p></div>
<div class="sx-grid sx-grid4 cx3">{"".join(f'<div class="sx-g">{lp.si(i, t + " tile")}<b>{E(h)}</b><span>{E(p)}</span></div>' for i, t, h, p in [
    ("eye", "info", "Shared when you sign", "The visit note and any addenda open from the link, word for word. Drafts stay with you until they're signed."),
    ("spark", "blue", "A second look at the wording", "Before you sign, Arrow points out words that read as judgment, like “noncompliant” or “claims”, and offers plainer ones. You decide."),
    ("shield", "note", "Psychotherapy notes stay private", "Mark a therapy note as a psychotherapy note and it's never shared with the patient and stays out of record releases. Progress notes stay in the chart."),
])}</div></section>'''
