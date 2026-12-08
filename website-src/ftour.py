"""/platform feature tour: a pinned list of features on the left, grouped by hub; the active one opens with a line of
text and a progress bar, and the right side shows its headline, a short paragraph and the real Arrow screen on a
watercolor backdrop. Scrolling (or clicking a feature) moves through them. Below 1024px wide, or on short screens,
it becomes a plain stack: one feature after another, each with its screen (the app's phone layout on phones).
Dec 8, Yaniv: show every feature like this on /platform. Hub names match the hub map and the home hero tabs.
Every screen is a real capture of the Arrow app with fictional sample data (devices.screen)."""
from html import escape as E
from devices import screen, land
from pgrid import _svg

# (hub, icon, name, short line for the list, headline, paragraph, app screen, watercolor)
# Dec 8: each feature now takes the next painting in devices.LANDS (pastel Israel and SoCal set); the last field is kept for reference.
FT = [
    ("Clinical hub", "scribe", "Ambient scribe", "Arrow drafts the note. You review and sign.",
     "A scribe that drafts the note while you see the patient",
     "Arrow listens to the visit and drafts the note, the orders and the codes. Each item waits for the clinician to confirm it, and nothing is filed until they sign.",
     "visit", "bloom"),
    ("Clinical hub", "labs", "Lab results", "Results land on the chart, abnormal values first.",
     "Lab results, flagged and ready for review",
     "Results come straight into the chart with abnormal values flagged. The clinician reviews and decides. Arrow drafts the message to the patient.",
     "results", "ridge"),
    ("Front desk hub", "agent", "AI receptionist", "Every call answered, booked or routed.",
     "An AI receptionist that answers every call",
     "Anna picks up day and night, books and moves visits on the real schedule, and routes anything urgent to your nurse with a summary and the recording.",
     "calls", "clouds"),
    ("Front desk hub", "booking", "Scheduling", "One calendar for staff, patients and agents.",
     "One schedule for staff, patients and agents",
     "Staff, patients and AI agents book into the same schedule. Cancellations are offered to the waitlist, and no-shows get a follow-up text automatically.",
     "schedule", "meadow"),
    ("Front desk hub", "chat", "Patient inbox", "Texts, calls and portal messages in one place.",
     "One inbox for every patient conversation",
     "Texts, voicemails, portal messages and internal notes share one inbox, with replies drafted for your team to check and send.",
     "inbox", "bluff"),
    ("Billing hub", "claims", "Claims and denials", "Clean claims from the signed note.",
     "Claims built from the signed note",
     "Eligibility is checked before the visit, the claim is built from the note, and denials come back with a suggested fix and an appeal ready to send.",
     "rcm", "bloom"),
    ("CFO hub", "bank", "Bank feeds and bills", "Bank feeds, payroll and bills in one view.",
     "Your practice's finances, in one view",
     "Bank balances come in through Plaid, next to payroll and vendor bills waiting for approval, so you can see cash today and what's due this week.",
     "finance", "ridge"),
    ("Marketing hub", "recall", "Campaigns", "Recalls and campaigns that bring patients back.",
     "Campaigns that bring patients back",
     "Smart segments find patients who are due or drifting, and recall campaigns reach them by text and email, with results tracked to booked visits.",
     "crm", "clouds"),
    ("Owner hub", "owner", "Owner view", "Revenue, cash flow and payer mix at a glance.",
     "The whole practice at a glance",
     "Revenue, collections, cash flow and payer mix on one screen, updated as the day happens, for every location.",
     "owner", "meadow"),
    ("Owner hub", "ask", "Ask Anna", "Ask a question, get the answer from your data.",
     "Ask anything about your practice",
     "Anna answers questions that cross the chart and the money, such as which claims were denied last week and why, with links to every record behind the answer.",
     "ask", "bluff"),
]

def section():
    items, panes = "", ""
    for i, (hub, icn, name, short, h, p, scr, bg) in enumerate(FT):
        on = " on" if i == 0 else ""
        items += (f'<li><button class="ft-it{on}" type="button" data-i="{i}" aria-controls="ft-p{i}"{" aria-current=\"true\"" if i == 0 else ""}>'
                  f'{_svg(icn, "ft-ic", 18)}<span class="ft-nm">{E(name)}</span><span class="ft-hub">{E(hub)}</span>'
                  f'<span class="ft-sh">{E(short)}</span><i class="ft-bar" aria-hidden="true"><b></b></i></button></li>')
        panes += (f'<article class="ft-p{on}" id="ft-p{i}"><p class="ft-eye">{_svg(icn, "ft-ic", 16)}{E(hub)}</p><h3>{E(h)}</h3><p class="ft-tx">{E(p)}</p>'
                  f'<div class="ft-fr">{land(i, "(max-width: 1023px) 96vw, 820px")}{screen(scr, "(max-width: 1023px) 88vw, 760px", "ft-shot")}</div></article>')
    return (f'<section class="ft" data-ft style="--n:{len(FT)}"><div class="ft-w"><div class="ft-head"><p class="eyebrow">Every feature, one app</p>'
            '<h2>A closer look at each hub. <span class="mute">Real Arrow screens.</span></h2></div>'
            f'<div class="ft-run"><div class="ft-pin"><ol class="ft-list" aria-label="Features">{items}</ol><div class="ft-panes">{panes}</div></div></div>'
            '<p class="ft-note">Real Arrow screens with sample data. Patients shown are fictional.</p></div></section>')
