"""/features/physician-payouts: the physician payout engine for surgical groups.

Honesty rules for this page (keep them when editing):
- Everything marked "In the app" works in the Arrow app today with the sample spine and ortho group
  (app/src/app/payouts, app/src/lib/payouts.ts): contracts and versions, the 14 formulas, pooled case splits,
  IDR splits and fees, salary draws with carry-forward, expenses owed back, the surgery / anesthesia / ASC facility
  split, month close with sign-offs, statements with the audit trail, CSV / Excel / 835 imports, the history backfill
  with variance and true-ups, and the CSV and payroll exports.
- Payroll is not run by Arrow: the close produces a payroll upload file and a scheduled payment in Finance.
- Screenshots are real captures of the app (capture_app.cjs shots payouts, paystmt, paysplit).
"""
from html import escape as E

import lp

ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
PATH = "/features/physician-payouts"

PAINS = [
    ("alert", "The spreadsheet", "A dozen formulas per patient, per CPT, by hand.",
     "Primary and assistant splits, IDR cases, overhead, salary already paid and expenses owed back, worked out in Excel every month by the one person who understands it."),
    ("eye", "Trust", "Surgeons can't see how their number was reached.",
     "When a payout is a total at the bottom of a sheet, every month starts with questions. Arrow shows each case, each CPT and the formula behind every dollar."),
    ("cal", "Timing", "Out-of-network money arrives months later, in pieces.",
     "First payments, IDR awards, patient balances and takebacks land on different days. Arrow pays on what was actually collected, when it was collected."),
    ("doc", "History", "Nobody is sure the last 18 months were right.",
     "Import the old spreadsheet and Arrow recalculates every month under the contracts in force, then shows who was underpaid or overpaid and by how much."),
]

FORMULAS = [
    ("F1", "Solo case", "Collected × (1 − overhead %)"),
    ("F2 · F3", "Shared case", "Pooled case collections × 80% primary or 20% assistant, less each surgeon's overhead"),
    ("F4 · F5", "IDR case", "From the day the dispute opens, 83.33% primary and 16.67% assistant"),
    ("F6", "CPT with its own overhead", "A code such as allograft carried at its own overhead %"),
    ("F7 · F8", "Patient payments and takebacks", "Card fees taken out; payer recoupments reverse the split"),
    ("F9", "IDR fees", "Administrative and entity fees the practice didn't get back, by the surgeon's share"),
    ("F10", "Salary draw", "Salary already paid through payroll recouped from production; a shortfall carries forward"),
    ("F11", "Expenses owed back", "Malpractice, health insurance and the other costs the practice paid for the surgeon"),
    ("F12", "True-ups", "Corrections found when an earlier month is recalculated"),
    ("F13", "Anesthesia", "Anesthesia collections, less anesthesia overhead, under the anesthesiologist's contract"),
    ("F14", "ASC facility distribution", "Facility fee less the center's operating costs, by ownership share"),
]

STREAMS = [
    ("Surgery, the professional fee", "Pooled per case and split between primary and assistant surgeons, 80/20, or 83.33/16.67 once the case goes to IDR. Then each surgeon's own overhead, 30% or 40% or whatever their contract says.", "s-surgery"),
    ("Anesthesia", "Billed and paid on its own line, never pooled with the surgeons' fee. The anesthesiologist is paid under their own contract, less anesthesia overhead.", "s-anesthesia"),
    ("ASC facility fee", "The center keeps its operating costs, then distributes the rest to its physician owners by ownership share. Other owners are shown, and paid outside the statements.", "s-facility"),
]

IMPORTS = [
    ("Cases with surgeon roles", "Who operated, primary or assistant, on which CPTs, from any EMR's export. Anesthesia and facility lines are recognized by modifier or a stream column."),
    ("EOB and payment sheets", "Payments typed or exported from your billing company, matched to the case by account and CPT. Roles come from the case, so an EOB that doesn't say primary or assistant still splits right."),
    ("835 remittance files", "The standard ERA file from your clearinghouse or biller. Reversals come in as takebacks, and anything that doesn't match waits in a queue for someone to say whose it is."),
    ("Contracts", "One row per physician: overhead, splits, salary draw, IDR fee share and expenses. Each change saves as a new version from a date, and closed months keep the terms they were paid under."),
    ("Your payout history", "The old spreadsheet, CSV or Excel. Arrow rebuilds each month, compares it with what was paid at the time, and turns the difference into true-ups."),
]

FAQ = [
    ("Do we have to switch our EMR or billing company?", "No. Physician payouts runs on its own. Import cases with surgeon roles, payments from EOB sheets or 835 files, and contracts from a spreadsheet. If you run Arrow as your EMR, cases and payments are already there."),
    ("How does it know who was primary and who was assistant?", "From the case, not the EOB. Arrow takes roles from the claim lines (the assistant's line carries the 80 or 82 modifier), so a payment on either surgeon's line is pooled with the case and split by contract."),
    ("Can each surgeon have different terms?", "Yes. Overhead, splits, IDR splits, salary draw, the share of IDR fees, per-CPT overhead and whether expenses are owed back are set per physician, and every change is a dated version."),
    ("What about months when production doesn't cover the salary?", "The shortfall carries forward to the next month as its own line, so nobody is overpaid and the statement shows why."),
    ("How do surgeons see their statement?", "Each month's statement lists every patient, CPT and payment with the formula used. Selecting a line shows the calculation, the contract in force, the IDR history and when the statement was sent and approved."),
    ("Does Arrow run payroll?", "No. Closing the month creates a payroll upload file and a scheduled payment in Finance. Keep running payroll where you do today."),
]


def page_body(screen, land, ctaband):
    si, tag = lp.si, lp.tag
    pains = "".join(f'<div class="sx-g sx-pn">{si(i, "bill tile")}<small>{E(k)}</small><b>{E(h)}</b><span>{E(t)}</span></div>' for i, k, h, t in PAINS)
    streams = "".join(f'<li class="pp-stream {c}"><b>{E(h)}</b><span>{E(d)}</span></li>' for h, d, c in STREAMS)
    forms = "".join(f'<tr><td><span class="pp-code">{E(c)}</span></td><td><b>{E(n)}</b></td><td>{E(d)}</td></tr>' for c, n, d in FORMULAS)
    imps = "".join(f'<article class="pw-f">{si("doc", "blue tile")}<h3>{E(h)} {tag("In the app", "ok")}</h3><p>{E(d)}</p></article>' for h, d in IMPORTS)
    faq = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in FAQ)
    close = "".join(f"<li>{CHK}{E(x)}</li>" for x in [
        "Payouts recalculate as each payment posts, so the month is ready on the 1st",
        "Statements sent to each physician, with sign-off recorded",
        "The owner approves and closes; the month locks",
        "A payroll upload file and a scheduled payment in Finance",
        "Every step in the audit trail, with who and when",
    ])
    return f'''
<section class="sx-hero"><div class="sx-hc">
<p class="sx-eye"><a href="/features">Features</a><span>/</span><a href="/platform/rcm">Revenue cycle</a><span>/</span>Physician payouts</p>
<h1 class="sx-h1">Physician payouts, from the money actually collected.</h1>
<p class="sx-sub">For surgical groups. Each physician's pay is calculated per patient and per CPT, under their own contract: primary and assistant splits, IDR cases, overhead, salary draws and expenses owed back, plus anesthesia and the surgery center's facility fee. Every line shows its formula.</p>
<p class="sx-btns"><a class="lbtn" href="/demo?specialty=asc">Book a demo{ARROW}</a><a class="sx-ghost" href="#imports">Keep your EMR and biller</a></p></div>
<div class="sx-stage sx-photo">{land("meadow", eager=True)}{screen("payouts", "(max-width: 900px) 94vw, 1100px", "win")}</div>
</section>
<section class="sx-sec"><div class="sx-head"><h2>Where the spreadsheet breaks</h2><p>What surgical practices tell us about paying their physicians today.</p></div><div class="sx-grid sx-grid4">{pains}</div></section>
<section class="sx-sec sx-row"><div><h2>One case, three ways to bill, three sets of rules</h2>
<p class="pp-p">When a group owns its surgery center, a case pays the surgeons, the anesthesiologist and the center. Arrow keeps them apart and pays each under its own rules.</p>
<ul class="pp-streams">{streams}</ul></div>
<div class="sx-tint">{screen("paysplit", "(max-width: 900px) 92vw, 620px", "win")}</div></section>
<section class="sx-sec sx-row pp-row-r"><div class="sx-tint">{screen("paystmt", "(max-width: 900px) 92vw, 620px", "win")}</div>
<div><h2>A statement every physician can check</h2>
<p class="pp-p">Each month's statement lists every patient, CPT and payment. Select any line to see the calculation, the contract version in force, the IDR history and how the same payment split across the case.</p>
<ul class="pp-list">{close}</ul></div></section>
<section class="sx-sec"><div class="sx-head"><h2>The formulas</h2><p>Every payout line names the formula it used. Percentages are per contract; these are the defaults most groups start from.</p></div>
<div class="pp-tw"><table class="pp-t"><tbody>{forms}</tbody></table></div></section>
<section class="sx-sec pw-sec" id="imports"><div class="sx-head"><h2>Keep your EMR and your billing company</h2><p>Physician payouts runs on its own. Bring in what it needs as CSV, Excel or 835 files, and nothing else has to change.</p></div>
<div class="pw-grid">{imps}</div></section>
<section class="sx-sec sx-faq"><h2>Physician payout questions</h2><div class="faq">{faq}</div></section>
{ctaband("Close the month without the spreadsheet.", art="platform")}'''
