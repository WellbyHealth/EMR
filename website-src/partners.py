"""/partners: the affiliate program for billing companies and practice consultants.

Dec 21, Yaniv: "create a new webpage for me to see that is affiliate program ... don't make public let me just see it first".
Private until Yaniv signs off: built with noindex (so it stays out of sitemap.xml, llms.txt and the search records), and
nothing in the header, footer or any other page links to it. The DRAFT banner and the draft tags on the numbers come off
once the terms are final (set DRAFT = False).
"""
from html import escape as E

DRAFT = True
PATH = "/partners"
MAIL = "team@runonarrow.com"

# Proposed terms. Every number here is a draft for Yaniv to confirm.
RATE = 20          # percent of the practice's monthly Arrow software subscription
BONUS = 500        # one-time, per practice, after its first 60 days live
DEADLINE = "March 31, 2027"  # founding partner terms: partners who sign by this date
SEAT_PRICE = 249   # per clinician per month, as quoted to billing partners in December


def _tag():
    return '<span class="pa-draft">Draft</span>' if DRAFT else ""


def _example():
    clinicians = 3
    monthly = clinicians * SEAT_PRICE * RATE / 100
    return clinicians, monthly, monthly * 12


def terms():
    c, mo, yr = _example()
    rows = [
        ("Referral fee", f"{RATE}% of what the practice pays for Arrow, every month",
         f"A {c}-clinician practice on Arrow at ${SEAT_PRICE} per clinician a month pays ${c * SEAT_PRICE:,}. Your share is ${mo:,.2f} a month, or ${yr:,.0f} over the first 12 months."),
        ("How long it's paid", "The practice's first 12 paid months on Arrow",
         "The 12 months start with the practice's first paid month. Each practice you refer earns its own 12 months, so a practice you refer in 2028 is paid through 2029."),
        ("Go-live bonus", f"${BONUS} per practice, once",
         "Paid after the practice has been live on Arrow for 60 days."),
        ("When you're paid", "Monthly, by the 15th, by ACH",
         "Each payment covers the subscription payments Arrow collected the month before. There is no minimum payout, and you get a statement listing each practice."),
        ("Your billing seats", "Free, in every practice you work in",
         "Your team gets Billing seats in each practice you refer, at no cost to you or the practice."),
    ]
    out = "".join(f'<div class="pa-row"><dt>{E(h)}{_tag()}</dt><dd><b>{E(a)}</b><span>{E(b)}</span></dd></div>' for h, a, b in rows)
    return f'<dl class="pa-terms">{out}</dl>'


PROTECT = [
    ("We don't pitch Arrow RCM to your clients.",
     "Arrow's billing service is for practices that don't already have a biller. A practice you refer is marked as yours, and our team doesn't offer it Arrow RCM in sales calls, onboarding, emails or inside the app."),
    ("If your client asks about Arrow RCM, we send them back to you.",
     "We tell the practice that its billing stays with you, and we let you know about the question within one business day, so you hear it from us first."),
    ("We won't take over a referred practice's billing without your written okay.",
     "That holds even if the practice asks us directly. The practice is always free to choose its biller, but we won't be the ones to move it."),
    ("If you want to hand a client's billing to us, we agree the terms with you first.",
     "Sometimes a partner wants to pass on a client, for example when they're at capacity. Any compensation for that practice is agreed with you in writing, case by case."),
    ("Your access stays in place.",
     "The practice owns its data, as its HIPAA agreement requires, and its owner decides who has access. Arrow never removes your team's seats on its own, and we tell you before any change the owner asks for."),
    ("Credentialing stays with you.",
     "Arrow doesn't sell credentialing or payer enrollment, and doesn't earn anything on it. If you do that work for your clients today, you keep doing it."),
]

SEAT = [
    ("doc", "Claims with the note beside them", "Each claim is built from the signed note, scrubbed before it goes out through Stedi, and shown with the note next to it."),
    ("check", "Acknowledgments and ERAs", "Claim acknowledgments and 835 ERAs come back from Stedi and post to the visit. Anything that doesn't post cleanly lands on a list for your team."),
    ("shield", "Denials by reason", "Denials are sorted by reason with the claim and note side by side, and Arrow drafts the correction or appeal. Your biller decides what goes out."),
    ("dollar", "Payments and refunds", "The Billing role can take payments and issue refunds, and patient balances sit on the same visit as the claim."),
    ("pct", "The numbers you report on", "Clean claim rate, days in A/R and denials by reason, per location and rolled up, updated as claims go out."),
    ("person", "Access set by role", "The Billing role works claims, denials and payments. Signing notes, prescribing and the practice's finances stay with the practice."),
]

STEPS = [
    ("Tell us about the practice", "Email us the practice's name and a contact before it signs. It's registered to you for 12 months, and we confirm within two business days. A practice that's already talking to Arrow can't be registered twice."),
    ("We do the demo and the switch", "We walk the practice through Arrow, move its data and train its staff at no cost. You can join any of those calls."),
    ("Your team works in Arrow", "Your billers get free Billing seats in the practice and keep working its claims, now in Arrow."),
    ("You're paid every month", "Your fee starts with the practice's first paid month and runs for 12 months."),
]

FAQ = [
    ("What does Arrow cost the practice?",
     f"${SEAT_PRICE} per clinician a month for charting with the AI scribe, scheduling, the patient CRM and e-prescribing. Data migration and onboarding are free. Arrow RCM is a separate, optional service, and practices that keep their own biller don't buy it."),
    ("Do I have to send a minimum number of practices?",
     "No. There's no minimum and no annual quota. One practice is enough to join."),
    ("Can I try Arrow with one client first?",
     "Yes. Start with one practice as a pilot, with no commitment from you or the practice, and judge Arrow on its results before you refer anyone else."),
    ("What if a practice I referred leaves Arrow?",
     "Your fee for that practice stops with its last paid month. Fees already paid aren't taken back."),
    ("What if I stop being the practice's biller?",
     "Your referral fee still runs its 12 months. The client protections apply for as long as you're the practice's biller, including after the fee ends."),
    ("Who gets the founding partner terms?",
     f"Billing companies that sign the partner agreement by {DEADLINE}. Their terms then apply to every practice they refer, including practices referred after that date."),
    ("Can my team use one login across all my clients?",
     "Not yet. Today your billers get a Billing seat in each practice. A single partner login that switches between client practices is coming soon."),
    ("How is the fee calculated?",
     "On the Arrow software subscription the practice actually pays, after any discounts and refunds. The fee isn't tied to patient volume, claims or collections."),
    ("Is there a contract?",
     "Yes, a short partner agreement that puts these terms in writing, including the client protections, before your first referral."),
]


def _seat_cards(lp):
    return "".join(f'<div class="pa-card">{lp.si(i, "blue tile")}<b>{E(h)}</b><span>{E(t)}</span></div>' for i, h, t in SEAT)


def build(g):
    page, V, lp = g["page"], g["V"], g["lp"]
    BRAND = g["BRAND"]
    c, mo, yr = _example()
    banner = (f'<div class="pa-banner" role="note"><b>Private draft for review.</b> This page isn\'t linked from the site and is hidden from search engines. '
              f'Numbers marked Draft are proposed terms, not final.</div>') if DRAFT else ""
    mail = f"mailto:{MAIL}?subject=Arrow%20partner%20program"
    protect = "".join(f'<li><b>{E(h)}</b><span>{E(t)}</span></li>' for h, t in PROTECT)
    steps = "".join(f'<li><span class="pa-n">{n}</span><b>{E(h)}</b><span>{E(t)}</span></li>' for n, (h, t) in enumerate(STEPS, 1))
    faq = "".join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in FAQ)
    # "po-close" keeps build.add_closer from adding the practice-facing integrations band to this partner page.
    body = f'''<link rel="stylesheet" href="/assets/partners.css?v={V("partners.css")}"><!-- po-close: not added on the partner page -->
<section class="sx-hero sx-hero-solo pa-hero"><div class="sx-hc">
{banner}
<p class="sx-eye">Founding partner program for billing companies</p>
<p class="pa-intro">Founding partner terms for billing companies that join by {DEADLINE}.</p>
<h1 class="sx-h1">Refer practices to Arrow, keep them as your clients, and get paid for each one.</h1>
<p class="sx-sub">Arrow is an AI-first EHR for independent practices. Billing companies who bring their clients to Arrow earn {RATE}% of each practice's subscription for its first 12 months, plus ${BONUS} when it goes live, and keep the billing work.</p>
<p class="sx-btns"><a class="lbtn" href="{mail}">Become a partner{lp.ARROW}</a></p>
<ul class="pa-facts"><li><b>{RATE}%</b><span>of the subscription, monthly{_tag()}</span></li><li><b>12 months</b><span>per referred practice{_tag()}</span></li><li><b>Free seats</b><span>for your billers in every practice</span></li></ul>
</div></section>

<section class="sx-sec" id="terms"><div class="sx-head"><h2>The terms</h2><p>These are the answers to the three questions billers ask first: how much, for how long, and what happens to the client.</p></div>
{terms()}
<p class="pa-note">Example: a {c}-clinician practice earns you ${mo:,.2f} a month for 12 months, ${yr:,.0f} in all, plus the ${BONUS} go-live bonus, for ${yr + BONUS:,.0f}.</p>
</section>

<section class="sx-sec" id="protection"><div class="sx-head"><h2>Practices you refer stay your clients.</h2><p>Arrow also offers billing to practices that don't have a biller. Here is how we keep that from ever competing with you.</p></div>
<ol class="pa-protect">{protect}</ol></section>

<section class="sx-sec" id="seats"><div class="sx-head"><h2>Your team works your clients' claims inside Arrow.</h2><p>Every partner gets free Billing seats in each practice they work in. This is what a Billing seat can do today.</p></div>
<div class="pa-cards">{_seat_cards(lp)}</div>
<p class="pa-note">Coming soon: one partner login that switches between all of your client practices, so your billers don't sign in to each practice separately.</p></section>

<section class="sx-sec" id="how"><div class="sx-head"><h2>How a referral works</h2></div><ol class="pa-steps">{steps}</ol></section>

<section class="sx-sec sx-faq" id="faq"><h2>Partner questions</h2><div class="faq">{faq}</div></section>

<section class="sx-sec pa-close"><div class="pa-cta"><h2>Want to try Arrow with one of your clients first?</h2><p>Write to us with a practice in mind. We'll set up a billing-focused walkthrough for you, then a pilot with that practice at no cost.</p><a class="lbtn" href="{mail}">Email {MAIL}{lp.ARROW}</a></div>
<p class="pa-fine">These terms are a summary. The signed partner agreement governs. Fees are paid on Arrow software subscriptions only,, never on patient volume, claims or collections.</p></section>'''
    page(PATH, f"Partner program for billing companies | {BRAND}", body,
         "Billing companies earn a share of each referred practice's Arrow subscription every month it stays, and keep their clients.", noindex=True)
