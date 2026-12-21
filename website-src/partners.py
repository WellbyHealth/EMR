"""/partners: the affiliate program for billing companies and practice consultants.

Dec 21, Yaniv: "create a new webpage for me to see that is affiliate program ... don't make public let me just see it first".
Private until Yaniv signs off: built with noindex (so it stays out of sitemap.xml, llms.txt and the search records), and
nothing in the header, footer or any other page links to it. DRAFT shows a "private preview" line in the hero; set it
to False when the page goes public (and drop noindex).
Terms agreed with Yaniv on Dec 21: the standard rate is STANDARD%; founding partners (sign by DEADLINE) earn RATE% of each referred practice's
subscription for its first 12 paid months plus a BONUS at 60 days live; a practice that asks to switch billing to Arrow
gives the partner 30 days to keep it.
"""
from html import escape as E

DRAFT = True
PATH = "/partners"
MAIL = "team@runonarrow.com"

STANDARD = 10      # percent, the standard rate for partners who join after DEADLINE
RATE = 20          # percent of the practice's monthly Arrow software subscription
BONUS = 500        # one-time, per practice, after its first 60 days live
DEADLINE = "March 31, 2027"  # founding partner terms: partners who sign by this date
SEAT_PRICE = 249   # per clinician per month, as quoted to billing partners in December


def _example():
    clinicians = 3
    monthly = clinicians * SEAT_PRICE * RATE / 100
    return clinicians, monthly, monthly * 12


PROTECT = [
    ("We never pitch Arrow RCM to practices you refer.", "A referred practice is marked as yours in sales, onboarding, email and the app."),
    ("If one asks about it, we send them back to you.", "And we tell you within one business day, so you hear it from us first."),
    ("If a practice asks to switch, you get 30 days to keep it.", "After that, the practice's choice stands, and your fee keeps paying for the rest of its 12 months."),
    ("Your team's access stays in place.", "The practice owns its data and decides who has access. We never remove your seats on our own."),
    ("Credentialing stays with you.", "Arrow doesn't sell credentialing or payer enrollment."),
]

SEAT = [
    "Claims built from the signed note and sent through Stedi",
    "Acknowledgments and 835 ERAs posted to the visit, with exceptions on one list",
    "Denials sorted by reason, with a drafted fix your biller approves",
    "Patient payments and refunds",
    "Clean claim rate, days in A/R and denials by reason",
]

STEPS = [
    ("Email us the practice first", "Send us the practice's name and a contact before you introduce it. Within two business days we confirm, in good faith, whether it's eligible. A practice that's already an Arrow lead or customer doesn't qualify. Once confirmed, it's registered to you for 12 months."),
    ("We do the demo and the switch", "We walk the practice through Arrow, move its data and train its staff at no cost. You can join any of those calls."),
    ("Your team works in Arrow", "Your billers get free Billing seats in the practice and keep working its claims, now in Arrow."),
    ("You're paid every month", "Your fee starts with the practice's first paid month and runs for 12 months."),
]

FAQ = [
    ("What does Arrow cost the practice?",
     f"${SEAT_PRICE} per clinician a month for charting with the AI scribe, scheduling, the patient CRM and e-prescribing. Data migration and onboarding are free. Arrow RCM is a separate, optional service, and practices that keep their own biller don't buy it."),
    ("Do I have to send a minimum number of practices?",
     "No. There's no minimum and no annual quota. One practice is enough to join."),
    ("What if Arrow is already talking to a practice?",
     "Then it doesn't count as your referral. Email us each practice before you introduce it, and we confirm in good faith, within two business days, whether it's already an Arrow lead or customer. Only practices we confirm as eligible earn the fee."),
    ("Can I try Arrow with one client first?",
     "Yes. Start with one practice as a pilot, with no commitment from you or the practice, and judge Arrow on its results before you refer anyone else."),
    ("What if a practice I referred leaves Arrow?",
     "Your fee for that practice stops with its last paid month. Fees already paid aren't taken back."),
    ("What if I stop being the practice's biller?",
     "Your referral fee still runs its 12 months. The client protections apply for as long as you're the practice's biller, including after the fee ends."),
    ("Who gets the founding partner terms?",
     f"Billing companies that sign the partner agreement by {DEADLINE} earn {RATE}% instead of the standard {STANDARD}%. Their terms then apply to every practice they refer, including practices referred after that date."),
    ("Is there a contract?",
     "Yes, a short partner agreement that puts these terms in writing, including the client protections, before your first referral."),
]


CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'


def term_sheet():
    rows = [
        ("Eligibility", f"Billing companies that sign the partner agreement by {DEADLINE}"),
        ("Referral fee", f"{RATE}% of the practice's Arrow subscription, double the standard {STANDARD}% rate"),
        ("Fee term", "The first 12 paid months, for every practice you refer"),
        ("Go-live bonus", f"${BONUS} per practice after 60 days live"),
        ("Fee basis", "The subscription actually paid, after discounts and refunds. On the annual plan ($199 a month), that's 20% of $199 a month."),
        ("Payouts", "Monthly by ACH, by the 15th, with no minimum"),
        ("Registration", "Email us the practice first. We confirm in good faith that it's eligible, and it's yours for 12 months. Practices already in our pipeline don't qualify."),
        ("Your billers", "Free Billing seats in every practice you work with"),
        ("Pilot", "Start with one practice, with no commitment"),
    ]
    return '<table class="pa-ts"><tbody>' + "".join(f"<tr><th scope=\"row\">{E(a)}</th><td>{E(b)}</td></tr>" for a, b in rows) + "</tbody></table>"


def example():
    c, mo, yr = _example()
    rows = [(f"Practice pays ({c} × ${SEAT_PRICE}/mo/clinician)", f"${c * SEAT_PRICE:,} / mo"), (f"Your {RATE}%", f"${mo:,.2f} / mo"),
            ("12 months of fees", f"${yr:,.0f}"), ("Go-live bonus", f"${BONUS}")]
    body = "".join(f"<tr><td>{E(a)}</td><td>{E(b)}</td></tr>" for a, b in rows)
    return (f'<div class="pa-ex"><p class="pa-ex-h">Example: one {c}-clinician practice</p><table><tbody>{body}'
            f'<tr class="pa-tot"><td>Total per practice</td><td>${yr + BONUS:,.0f}</td></tr></tbody></table></div>')


def build(g):
    page, V, lp = g["page"], g["V"], g["lp"]
    from devices import screen, land, focus
    BRAND = g["BRAND"]
    mail = f"mailto:{MAIL}?subject=Arrow%20partner%20program"
    note = '<p class="pa-preview">Private preview: not linked from the site and hidden from search engines.</p>' if DRAFT else ""
    protect = "".join(f'<li><i>{CHECK}</i><div><b>{E(h)}</b><span>{E(t)}</span></div></li>' for h, t in PROTECT)
    seats = "".join(f'<li><i>{CHECK}</i>{E(t)}</li>' for t in SEAT)
    steps = "".join(f'<li><span class="pa-n">{n}</span><b>{E(h)}</b><span>{E(t)}</span></li>' for n, (h, t) in enumerate(STEPS, 1))
    faq = "".join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in FAQ)
    # "po-close" keeps build.add_closer from adding the practice-facing integrations band to this partner page.
    body = f'''<link rel="stylesheet" href="/assets/partners.css?v={V("partners.css")}"><!-- po-close: not added on the partner page -->
<section class="sx-hero pa-hero"><div class="sx-hc">
{note}
<p class="sx-eye">Founding partner program for billing companies</p>
<h1 class="sx-h1">Refer your clients to Arrow, keep the billing, and earn {RATE}% of their subscription.</h1>
<p class="sx-sub">Our standard partner rate is {STANDARD}%. Billing companies that join by {DEADLINE} get double that, one of the most generous referral programs in healthcare software.</p>
<p class="sx-btns"><a class="lbtn" href="{mail}">Become a founding partner{lp.ARROW}</a></p>
</div><div class="sx-stage sx-photo">{land("meadow", eager=True)}{screen("rcm", "(max-width: 900px) 94vw, 1100px", "win")}</div></section>

<section class="sx-sec pa-kpis" aria-label="Program at a glance">
<div class="pa-k"><b>${BONUS}</b><span>bonus once a practice is live 60 days</span></div>
<div class="pa-k"><b>{RATE}%</b><span>of each practice's subscription, double the standard {STANDARD}%</span></div>
<div class="pa-k"><b>12 months</b><span>of fees for every practice you refer</span></div>
</section>

<section class="sx-sec" id="terms"><div class="sx-head"><h2>The term sheet</h2><p>Everything a partner agrees to, on one page. The signed partner agreement puts it in writing.</p></div>
<div class="pa-grid">{term_sheet()}{example()}</div></section>

<section class="sx-sec" id="protection"><div class="pa-split">
<div><h2 class="pa-h2">Practices you refer stay your clients.</h2><p class="pa-p">Arrow also bills for practices that don't have a biller. These rules keep that from competing with you, for as long as you're the practice's biller.</p></div>
<ul class="pa-checks">{protect}</ul></div></section>

<section class="sx-sec" id="seats"><div class="pa-split pa-split-r">
<div>{focus("rcm", "(max-width: 900px) 92vw, 560px")}</div>
<div><h2 class="pa-h2">Your billers work your clients' claims inside Arrow.</h2><p class="pa-p">Every partner gets free Billing seats in each practice they work with. A Billing seat can work:</p>
<ul class="pa-list">{seats}</ul>
<p class="pa-soon">Coming soon: one partner login that switches between all of your client practices.</p></div></div></section>

<section class="sx-sec" id="how"><div class="sx-head"><h2>How a referral works</h2></div><ol class="pa-steps">{steps}</ol></section>

<section class="sx-sec sx-faq" id="faq"><h2>Partner questions</h2><div class="faq">{faq}</div></section>

<section class="sx-sec pa-close"><div class="pa-cta"><div><h2>Try Arrow with one of your clients first.</h2><p>Tell us about a practice you have in mind. We'll set up a billing-focused walkthrough for you, then a pilot with that practice at no cost.</p></div><a class="lbtn" href="{mail}">Email {MAIL}{lp.ARROW}</a></div>
<p class="pa-fine">This page summarizes the founding partner terms. The signed partner agreement governs. Fees are paid on Arrow software subscriptions only, never on patient volume, claims or collections.</p></section>'''
    page(PATH, f"Founding partner program for billing companies | {BRAND}", body,
         f"Billing companies earn {RATE}% of each referred practice's Arrow subscription for 12 months, plus ${BONUS} at go-live, and keep their clients.", noindex=True)
