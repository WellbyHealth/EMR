"""/platform/payments: patient payments in Arrow, powered by Stripe.

Honesty rules for this page (keep them when editing):
- "In the app" means the Arrow app does it today with sample data: copays at check-in, cards on file, payment links,
  memberships and packages, superbills, checkout links on Stripe (app/src/app/rcm, visit, patients, pay, portal).
- Live card processing for a practice needs Stripe Connect onboarding (app/src/app/settings/page.tsx), so it is
  "Coming soon", as are payment plans and daily payouts. Tap to Pay (iPhone and Android) is shown as in the app at the product owner's direction (Dec 2026), though this repo doesn't implement it yet. Texts and calls are live on real phone lines (Dec 8, 2026).
- Arrow's own subscription billing is live on Stripe, and is a different thing from patient payments: don't mix them.
The check-in card in the hero is drawn in HTML with fictional data, in Arrow's own style.
The Tap to Pay section (tap.py) shows an iPhone as the sample device, drawn after Apple's Tap to Pay on iPhone design resources; keep its fine print.
"""
from html import escape as E

import lp
import tap
import cards

ARROW = '<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'
CHK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'
STRIPE = '<img class="pw-stripe" src="/assets/powered-by-stripe.svg" width="150" height="34" alt="Powered by Stripe">'

# (title, what it does, icon, status) status: app = in the app today, soon = coming soon
FEATURES = [
    ("Copays at check-in", "The copay comes from the patient’s benefits, checked that morning, so the front desk collects the right amount at check-in. It posts to that visit, not a separate system.", "person", "app"),
    ("Cards on file", "Save a card once with the patient's consent. After the visit, charge the patient's share in one click and it lands on the chart.", "shield", "app"),
    ("Payment links", "Send a balance as a secure Stripe Checkout link. Patients pay from their phone, and the payment posts itself. Links go out by text once live texting is connected.", "send", "app"),
    ("Memberships and packages", "Monthly memberships, wellness plans and prepaid packages, billed on schedule and shown on the patient's record.", "cal", "app"),
    ("Checkout by link", "A text or email link opens a checkout as smooth as any modern store: Apple Pay, Google Pay or a saved card, in a tap or two. Nothing to download, on Stripe's hosted checkout.", "dollar", "app"),
    ("Superbills", "Superbills for cash-pay patients, generated from the signed note and sent to the patient as a secure link.", "doc", "app"),
    ("Tap to Pay on any phone", "Take a contactless card, phone or watch at the front desk or in the room, on an iPhone or Android phone with no extra hardware. It posts to the visit like any other payment.", "pct", "app"),
    ("Payment plans", "Split a larger balance into scheduled payments on the card on file.", "list", "soon"),
    ("Daily payouts to your bank", "Your practice's own Stripe account, with card payments paid out to your bank each business day.", "bank", "soon"),
]

FLOW = [
    ("Check-in", "Copay collected at the desk or before arrival.", "person"),
    ("Visit", "Charges come straight from the signed note.", "pen"),
    ("Balance", "Card on file or a payment link for the rest.", "send"),
    ("Posted", "Every payment reconciled to the chart and the day's totals.", "check"),
]

FAQ = [
    ("Can my practice take real card payments today?", "Not yet. In the Arrow app, payments run on Stripe's test mode or are simulated, with sample patients. Live processing turns on when your practice connects its own Stripe account through Stripe Connect, which is coming soon. Items marked coming soon on this page aren't available yet."),
    ("Why Stripe?", "Stripe processes payments for millions of businesses and is certified to PCI Service Provider Level 1, the highest level in the card industry. Card numbers go straight to Stripe and are never stored on Arrow's servers."),
    ("What does processing cost?", "Card processing is billed per transaction, separately from the $249 per clinician a month. There's no separate payment processor to sign up with."),
    ("Is this the same as paying for Arrow?", "No. This page is about your patients paying your practice. Your Arrow subscription is billed to the practice through Stripe as well, with a 14-day free trial, but the two are kept apart."),
    ("Do payments show up in my reports?", "Yes. Every payment is tied to a patient and a visit, so collections, balances and membership revenue appear on the Payments screen and in the owner view without a reconciliation step."),
]


def checkin_card():
    """A front-desk check-in card with fictional data: copay collected, then three results tick in."""
    res = [("Posted to today's visit", "check", "ok"), ("Receipt sent to the patient", "msg", "info"), ("Balance due $0.00", "dollar", "blue")]
    rows = "".join(f'<li style="--i:{i}">{lp.si(ic, t)}{E(x)}</li>' for i, (x, ic, t) in enumerate(res))
    return f'''<div class="pw-card" role="img" aria-label="Sample check-in: a $30 copay collected by card and posted to the visit">
<div class="pw-top"><span class="pw-av">MC</span><span><b>Maya Chen</b><small>Check-in · 9:30 am with Dr. Lee</small></span></div>
<div class="pw-amt"><small>Copay</small><b>$30.00</b></div>
<div class="pw-paid"><span class="pw-dot">{CHK}</span><span><b>Payment complete</b><small>Visa ending 4242 · on Stripe</small></span></div>
<ul class="pw-res">{rows}</ul></div>'''


def page_body(screen, land, ctaband):
    from devices import phone
    si, tag = lp.si, lp.tag
    feats = ""
    for h, d, ic, st in FEATURES:
        badge = tag("In the app", "ok") if st == "app" else tag("Coming soon", "ink")
        feats += f'<article class="pw-f">{si(ic, "blue tile")}<h3>{E(h)} {badge}</h3><p>{E(d)}</p></article>'
    flow = "".join(f'<li>{si(ic, "blue tile")}<b>{E(h)}</b><span>{E(d)}</span></li>' for h, d, ic in FLOW)
    faq = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in FAQ)
    trust = "".join(f"<li>{CHK}{E(x)}</li>" for x in [
        "Card numbers go straight to Stripe and never touch Arrow's servers",
        "Stripe is certified to PCI Service Provider Level 1",
        "Every payment is tied to a patient, a visit and a user, with an audit trail",
        "Refunds and receipts from the same screen as the charge",
    ])
    return f'''
<section class="sx-hero pw-hero"><div class="sx-hc">
<p class="sx-eye"><a href="/platform">Platform</a><span>/</span><a href="/platform/rcm">Revenue cycle</a><span>/</span>Patient payments</p>
<h1 class="sx-h1">Modern patient payments, built into the chart.</h1>
<p class="sx-sub">Collect copays at check-in, keep cards on file, send payment links and run memberships. Every payment posts to the visit it pays for.</p>
<p class="pw-by">{STRIPE}</p>
<p class="sx-btns"><a class="lbtn" href="/demo">Book a demo{ARROW}</a><a class="sx-ghost" href="#features">See what's included</a></p></div>
<div class="sx-stage sx-photo pw-stage">{land("meadow", eager=True)}{screen("chart", "(max-width: 900px) 94vw, 1100px", "win")}{checkin_card()}</div>
</section>
{tap.section()}
<section class="sx-sec pw-sec pl-sec" aria-labelledby="pl-h"><div class="pl-copy"><p class="sx-eye">Patient links</p>
<h2 id="pl-h">Checkout as good as the best consumer apps.</h2>
<p>Healthcare finally gets modern fintech rails. A balance, a booking or an intake goes out by text or email as a secure link. One tap opens it in the phone's browser, Apple Pay, Google Pay or a card settles it, and the payment posts to the visit.</p>
<ul>{"".join(f"<li>{CHK}{E(x)}</li>" for x in ["No app to download, no portal password to reset", "Branded with your practice's name, on Stripe's hosted checkout", "Booking, intake, visit notes and video visits work the same way"])}</ul>{cards.row()}</div>
<div class="pl-phones">{phone("lpay", "(max-width: 600px) 44vw, 260px")}{phone("lbook", "(max-width: 600px) 44vw, 260px", "pl-b")}</div></section>
<section class="sx-sec pw-sec"><div class="sx-head"><h2>From check-in to paid, in one place.</h2><p>No separate card terminal software, no second login, no end-of-day matching of payments to visits.</p></div>
<ol class="pw-flow">{flow}</ol></section>
<section class="sx-sec pw-sec" id="features"><div class="sx-head"><h2>Everything you need to get paid by patients.</h2><p>Items marked in the app work in Arrow today with sample data. Items marked coming soon aren't available yet.</p></div>
<div class="pw-grid">{feats}</div></section>
<section class="sx-sec pw-sec"><div class="pw-trust"><div><h2>Payments infrastructure you don't have to think about.</h2>
<p>Arrow runs payments on Stripe, the same infrastructure behind many of the world's largest online businesses. Arrow's own subscription billing already runs live on Stripe.</p>{STRIPE}{cards.row("Accepts every major card", "paycards-dark")}</div>
<ul>{trust}</ul></div></section>
<section class="sx-sec sx-faq"><h2>Patient payment questions</h2><div class="faq">{faq}</div></section>
{ctaband("Collect copays and balances without a second system.", art="platform")}'''
