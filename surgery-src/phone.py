"""The phone layout of surgery.runonarrow.com (Dec 18, Yaniv's mobile review: "Cut the phone page to ~12 screens").

On phones (700px and under) the home page shows these blocks in place of the long desktop sections, which stay as they
are on wider screens:
  1. the four products in patient-flow order (Brian's one-pager: AI front desk, Admin copilot, Surgery scribe, AI RCM)
     as swipeable cards, each with one app screen, one outcome and three bullets, then a lighter call to action
  2. the surgeon texting example from the payer-aware scribe
  3. the old way as one line, with the full list behind "See what it replaces"
  4. three proof points
  5. the deeper topics (one case, surgery centers, coding, IDR, surgeon pay, getting started) as expandable rows
The FAQ shows the eight questions that come up on sales calls, with the rest behind a button.
Every claim here is one the desktop page already makes as live."""
import html
import homepage as hpg

E = html.escape
ARROW = hpg.ARROW
CHK = hpg.CHK

PRODUCTS = [
    ("AI front desk", "inbox--surgery-center", "inbox",
     "Anna answers your practice number at any hour and books into your EMR's schedule.",
     ["Books, moves and cancels visits while the patient is on the phone",
      "Sends post-op symptom calls to your nurses as urgent",
      "Speaks more than 90 languages"]),
    ("Admin copilot", "surgery--surgery-center", "surgery",
     "Each case is ready days before surgery, and nobody has to chase it by hand.",
     ["Reads referral faxes and files them on the chart",
      "Catches prior auths at booking and drafts the request",
      "Requests missing H&Ps, consents and clearances"]),
    ("Surgery scribe", "visit--surgery-center", "visit",
     "The op note drafts from the preference card and the case, and the surgeon signs it.",
     ["Checks the note against the patient's plan",
      "Texts the surgeon when the payer needs something the note left out",
      "Writes the signed note back to your EMR"]),
    ("AI RCM", "rcm--surgery-center", "rcm",
     "Arrow does your billing and follows each claim until it is paid.",
     ["Codes each case from the signed note",
      "Works every denied claim at least every 30 days",
      "Splits what was collected into each surgeon's pay"]),
]

PROOFS = [
    ("denial", "A denial pattern is caught at the third denial, not in the fifth month.",
     "When the same payer, code and reason repeats, Arrow flags the upcoming cases with that payer and code before their claims go out."),
    ("ready", "Missing H&Ps, consents and auths turn up days before surgery.",
     "Every case shows what its procedure, payer and facility require and what is still outstanding."),
    ("phone", "Every call to your practice is answered, including after hours.",
     "Each call lands in the inbox with a summary and the transcript."),
]

ROWS = [
    ("One case, start to finish", "case",
     "From the referral fax to the surgeon's payout, Arrow files the referral, books the consult, catches the auth, gets the case ready, "
     "drafts the op note, sends the claims and splits what was collected. Your staff see each step in your EMR."),
    ("Surgery centers", "centers",
     "Arrow works inside SIS, HST Pathways or Provation, so independent surgeons don't need a new login. It builds the facility claim with "
     "implants and supplies from the case, and it can take over the billing from an outside company."),
    ("Coding review", "coding",
     "Arrow reads each signed op note against the codes billed and the patient's plan. It flags codes the note supports but the claim left "
     "out, and lines the note won't support. The surgeon confirms every change."),
    ("Out-of-network cases and IDR", "idr",
     "When the EOB posts, each underpaid line gets its own clock for open negotiation and the filing window. Arrow builds the evidence "
     "package from the chart and tracks the offer and the award."),
    ("Surgeon pay", "payouts",
     "Collections are split per patient and CPT code across surgeon, assistant, anesthesia and the facility, using each physician's "
     "contract, with a statement every surgeon can follow."),
    ("Getting started", "start",
     "Most groups start with the phones, case readiness or billing at one location. We sign a BAA, connect Arrow to your systems and "
     "add the rest once it's working. There are no setup fees."),
]

# the eight questions that come up on sales calls (Yaniv's review: "FAQ cut from 43 to the 8 that come up on sales calls")
FAQ_KEEP = {
    "Do we have to switch EMRs?",
    "Which EMRs does Arrow integrate with?",
    "Does Arrow do our billing?",
    "Our billing is outsourced today. Can Arrow replace that company?",
    "Do our surgeons have to use Arrow?",
    "What does Anna do on the phone?",
    "What does Arrow cost?",
    "Is Arrow HIPAA compliant?",
}

PROOF_ICON = {
    "denial": '<path d="M4 18l5-6 4 3 7-9"/><path d="M15 6h5v5"/>',
    "ready": '<path d="M9 4h6v3H9z"/><path d="M7 5H5v16h14V5h-2"/><path d="M9 14l2 2 4-4"/>',
    "phone": '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
}


def products(shot):
    cards = ""
    for i, (name, f, alt, outcome, bullets) in enumerate(PRODUCTS):
        lis = "".join(f"<li>{CHK}<span>{E(b)}</span></li>" for b in bullets)
        cards += (f'<li class="mp-card" id="p-{f.split('--')[0]}"><p class="mp-n">{i + 1} of 4</p><h3>{E(name)}</h3><p class="mp-o">{E(outcome)}</p>'
                  f'<div class="mp-shot">{shot(f, "mob", "(max-width: 700px) 60vw, 1px", alt)}</div><ul>{lis}</ul></li>')
    return (f'<section class="sg mp mp-products" aria-label="The four products"><div class="sg-w"><div class="sg-h"><p class="sg-eye">The platform</p>'
            f'<h2>Four products that follow the patient from the first call to the paid claim.</h2></div>'
            f'<ol class="mp-row" tabindex="0" aria-label="Arrow for Surgery products, swipe for more">{cards}</ol>'
            f'<p class="mp-ctas"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a><a class="mp-lite" href="#call">Hear Anna take a call{ARROW}</a></p></div></section>')


def texting():
    texts = "".join(f'<li class="ps-{w}">{E(t)}</li>' for w, t in hpg.SCRIBE_TEXTS)
    return (f'<section class="sg sg-band mp mp-text"><div class="sg-w"><div class="sg-h"><p class="sg-eye">Surgery scribe</p>'
            f'<h2>Your surgeons answer a text, not a login. <span>When the op note leaves out something the patient\'s plan needs, Arrow asks the surgeon.</span></h2></div>'
            f'<div class="ps-ph mp-ph"><p class="ps-from">Text from Arrow · Dr. Shah</p><ul class="ps-msgs">{texts}</ul></div>'
            f'<p class="sg-fine">Sample patient and data.</p></div></section>')


def oldway():
    old = "".join(f'<li><b>{E(a)}</b><span>{E(b)}</span></li>' for a, b in hpg.OLD)
    return (f'<section class="sg mp mp-old"><div class="sg-w"><p class="mp-line">Arrow replaces the {len(hpg.OLD)} tools and services bolted onto your EMR, '
            f'and your EMR stays the record.</p><details class="mp-more"><summary>See what it replaces</summary><ul class="mp-oldl">{old}</ul></details></div></section>')


def proofs():
    items = "".join(f'<li><span class="mp-ico" aria-hidden="true"><svg viewBox="0 0 24 24">{PROOF_ICON[k]}</svg></span><h3>{E(h)}</h3><p>{E(p)}</p></li>'
                    for k, h, p in PROOFS)
    return f'<section class="sg sg-band mp mp-proof" aria-label="What changes"><div class="sg-w"><ol class="mp-pl">{items}</ol></div></section>'


def rows():
    items = "".join(f'<details class="mp-r"><summary>{E(t)}</summary><p>{E(p)}</p></details>' for t, _, p in ROWS)
    return (f'<section class="sg mp mp-rows"><div class="sg-w"><div class="sg-h"><h2>More detail</h2></div><div class="faq">{items}</div>'
            f'<p class="mp-ctas"><a class="fb fb-blue" href="/demo">Book a demo{ARROW}</a></p></div></section>')


FAQ_JS = ("<script>(function(){var s=document.getElementById('faq'),b=s&&s.querySelector('[data-fq-all]');if(!b)return;"
          "b.addEventListener('click',function(){s.classList.remove('sg-fq-few');b.hidden=true;});})();</script>")


def blocks(shot):
    """The phone-only blocks, in the order they sit on the page, keyed by the desktop section they follow."""
    return {"hero": products(shot) + texting(), "emr": oldway() + proofs(), "call": rows()}
