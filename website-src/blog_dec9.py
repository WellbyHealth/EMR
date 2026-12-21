"""Blog posts added December 9, 2026: eligibility, A/R, scribes, the AI receptionist, missed calls, reviews, overhead and credentialing.
Same shape as blog.POSTS. Each post opens with a short answer and ends with an FAQ block (picked up as FAQPage schema)."""

import cards

OCR_REVIEWS = "https://www.hhs.gov/about/news/2022/12/14/hhs-civil-rights-office-enters-settlement-with-dental-practice-over-disclosures-of-patients-protected-health-information.html"
CMS_ENROLL = "https://www.cms.gov/medicare/enrollment-renewal/providers-suppliers"
# Credentialing post sources (checked Dec 21, 2026)
CMS_REVAL = "https://www.cms.gov/medicare/enrollment-renewal/providers-suppliers/revalidations"
ECFR_RETRO = "https://www.ecfr.gov/current/title-42/chapter-IV/subchapter-B/part-424/subpart-P/section-424.521"
NCQA_RECRED = "https://www.ncqa.org/blog/ncqas-credentialing-standards-ensure-safety-and-integrity-of-practitioner-networks/"
CAQH_120 = "https://health.maryland.gov/pophealth/Documents/Local%20Health%20Department%20Billing%20Manual/LHD%20Billing%20Manual%20V32/Section%20VII%20Cred%20and%20Contract/CAQH%20Proview%20PR%20QuickRef.v2.pdf"  # CAQH ProView quick reference
CMS_SIG = "https://www.cms.gov/mln905364-complying-with-medicare-signature-requirements"
# Stripe, "Healthcare payment processing systems: Features, tools, and payment methods to offer" (July 24, 2025), cited by the payments post.
STRIPE_HC = "https://stripe.com/resources/more/healthcare-payment-processing-systems"

POSTS = [
dict(
slug="verify-insurance-eligibility-before-the-visit",
title="How to verify insurance eligibility before every visit",
seo_title="How to verify patient insurance eligibility before the visit",
desc="A front desk routine for checking coverage at booking and again before the visit: what to confirm, when to check, and what to do when the answer is no.",
date="2026-12-09", updated="2026-12-09", tag="Revenue cycle", minutes=7,
related=["rcm", "crm", "ehr"],
body="""
<p>Ask a biller where denials start and most will point to the front desk, not the coding. A patient changed jobs in December, a plan renewed with a new deductible, a secondary policy was never added. None of it shows up until the claim comes back weeks later. Checking eligibility before the visit is the cheapest fix in the whole revenue cycle, and it only works if it happens every time.</p>

<h2>The short answer</h2>
<p>Verify coverage twice: once when the visit is booked, and again one or two business days before it. Confirm the plan is active on the date of service, the patient's details match the payer's record exactly, the visit is covered, and what the patient will owe. Record the result on the visit so the clinician, the biller and the patient all see the same thing.</p>

<h2>What to confirm on every check</h2>
<ul>
<li><b>Active coverage on the date of service.</b> Not today's date. A plan can be active at booking and end before the visit.</li>
<li><b>Subscriber and patient details.</b> Name spelling, date of birth, member ID and relationship to the subscriber. A mismatch here is one of the most common reasons a clean claim is rejected.</li>
<li><b>Plan type and network status.</b> HMO, PPO, Medicare Advantage or a narrow-network exchange plan each behave differently. Make sure your rendering provider is in network for this plan, not just for the payer.</li>
<li><b>Benefits for this visit type.</b> Office visit copay, specialist copay, deductible remaining, coinsurance, and any visit limits (common for physical therapy, chiropractic and behavioral health).</li>
<li><b>Referral and prior authorization rules.</b> Whether the plan needs a referral from the primary care physician on file, and whether the planned procedure needs authorization. Our <a href="/blog/prior-authorization-workflow-small-practice">prior authorization guide</a> covers that step in detail.</li>
<li><b>Coordination of benefits.</b> Whether there is a secondary plan, and which one is primary. Medicare and employer plans are a frequent source of confusion.</li>
</ul>

<h2>When to check</h2>
<h3>At booking</h3>
<p>The first check catches the big problems while there is still time to fix them: the plan ended, the provider is out of network, or a referral is needed. If something is wrong, the front desk can ask the patient for new card details or explain self-pay options before the visit is on the calendar.</p>
<h3>One or two days before the visit</h3>
<p>The second check catches changes since booking. It matters most in January, when plans renew and deductibles reset, and for visits booked weeks or months ahead. Run it as a batch for the next day's schedule rather than one patient at a time.</p>
<h3>At check-in, only when something changed</h3>
<p>Ask every patient one question at check-in: has anything about your insurance changed? If yes, scan the new card front and back and check again before the visit starts.</p>

<h2>What to do when the answer is no</h2>
<ol>
<li><b>Call or text the patient before the visit,</b> not when they arrive. Most coverage problems are a new card the patient forgot to send.</li>
<li><b>Offer clear options:</b> update the insurance, reschedule, or keep the visit as self-pay with a price quoted up front.</li>
<li><b>Write down what was decided</b> on the visit, so the biller doesn't have to guess later.</li>
<li><b>Collect what you can at check-in.</b> If the deductible hasn't been met, an estimate collected at the visit is far easier than a statement sent six weeks later. See <a href="/blog/collect-patient-balances-without-awkward-conversations">collecting balances without awkward conversations</a>.</li>
</ol>

<h2>Track whether the routine is working</h2>
<ul>
<li><b>Eligibility-related denials</b> as a share of all denials. This should drop within a couple of months.</li>
<li><b>Percentage of visits verified</b> before the day of service. Aim for every scheduled visit.</li>
<li><b>Same-day surprises:</b> visits where coverage problems were found at check-in. Each one is a check that was missed earlier.</li>
</ul>

<h2>How Arrow handles it</h2>
<p>In Arrow, the eligibility check runs when a visit is booked and again the day before, from the same schedule the front desk already works in. The result sits on the visit with the patient's estimated responsibility, problems land on a short list for the front desk, and the patient can get a text asking for a new card photo. Because the check, the note and the claim share one record, the biller sees what was verified without opening another portal. See <a href="/platform/rcm">Arrow's revenue cycle</a> for the full flow.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>How often should a practice verify insurance eligibility?</summary><p>Before every visit, not just the first one. The most reliable routine is a check at booking and a second check one or two business days before the visit, plus a recheck at check-in when the patient reports a change.</p></details>
<details><summary>What information do you need to check eligibility?</summary><p>The patient's full name and date of birth, the subscriber's name and relationship to the patient, the member ID, the payer, the date of service and the rendering provider. Small mismatches in name or date of birth are a common reason claims are rejected.</p></details>
<details><summary>Does eligibility verification guarantee the claim will be paid?</summary><p>No. It confirms coverage and benefits at the time of the check. Claims can still be denied for coding, authorization, medical necessity or timely filing reasons, so eligibility is one part of a clean claim, not all of it.</p></details>
<details><summary>Why do eligibility denials spike in January?</summary><p>Many plans renew on January 1. Patients change employers or plans, member IDs change, and deductibles reset, so coverage that was verified in the fall may no longer be accurate for a January visit.</p></details>
</div>
"""),

dict(
slug="reduce-days-in-accounts-receivable",
title="How to reduce days in accounts receivable at a small practice",
seo_title="How to reduce days in A/R in a medical practice",
desc="What days in A/R measures, how to calculate it, and the specific changes that shorten the time between a visit and the money arriving.",
date="2026-12-09", updated="2026-12-09", tag="Revenue cycle", minutes=8,
related=["rcm", "finance", "ai-assistant"],
body="""
<p>Days in accounts receivable is the number most practice owners hear about and few look at closely. It tells you, on average, how long it takes to get paid for the work you've already done. When it creeps up, cash gets tight even if the schedule is full.</p>

<h2>The short answer</h2>
<p>Days in A/R is total accounts receivable divided by average daily charges. You bring it down by shortening each step between the visit and the payment: sign notes the same day, submit claims within a day or two, work rejections and denials within days rather than weeks, follow up on unpaid claims on a schedule, and collect the patient's share at the visit instead of by statement.</p>

<h2>How to calculate it</h2>
<ol>
<li>Add up total charges for the last three months and divide by the number of days in that period. That's your average daily charges.</li>
<li>Take your current total accounts receivable, insurance and patient balances together.</li>
<li>Divide A/R by average daily charges.</li>
</ol>
<p>For example, $270,000 in charges over 90 days is $3,000 a day. With $120,000 in A/R, days in A/R is 40. Compare against your own history first. Benchmarks vary by specialty and payer mix, so the trend matters more than any single target.</p>
<p>Look at the aging buckets too: 0 to 30, 31 to 60, 61 to 90, 91 to 120 and over 120 days. A practice with 40 days in A/R but a large share over 120 days has a collection problem hiding behind an average.</p>

<h2>Where the days go</h2>
<h3>Charge lag: visit to signed note</h3>
<p>A claim can't go out until the note is signed and coded. Unsigned notes from Tuesday become claims the following week. Track the time from visit to signed note by provider; it is often the largest delay and the easiest to see.</p>
<h3>Submission lag: signed note to claim sent</h3>
<p>If claims are batched weekly, every visit waits an average of several days before the payer even sees it. Daily submission is a simple change with a real effect.</p>
<h3>Rejections and denials</h3>
<p>A claim rejected for a typo and corrected two weeks later has lost two weeks. Work clearinghouse rejections daily and denials within a few days. Our <a href="/blog/reduce-claim-denials-checklist">denial checklist</a> and <a href="/blog/how-to-write-a-claim-denial-appeal">appeal guide</a> cover the details.</p>
<h3>Silent claims</h3>
<p>Some claims are never denied and never paid. Without a follow-up rule, they sit until someone notices at 90 days. Set a rule: any claim with no response after 30 days gets a status check.</p>
<h3>Patient balances</h3>
<p>Patient responsibility is a growing share of revenue for most practices. Statements mailed after the claim adjudicates are slow and often ignored. Collecting estimates at check-in, keeping a card on file with consent, and sending text payment links all shorten this part of A/R.</p>

<h2>A weekly A/R routine</h2>
<ul>
<li><b>Monday:</b> review unsigned notes older than 24 hours with each provider.</li>
<li><b>Daily:</b> submit yesterday's claims and clear rejections.</li>
<li><b>Twice a week:</b> work new denials by reason, starting with the highest dollar amounts.</li>
<li><b>Weekly:</b> status checks on claims with no response after 30 days.</li>
<li><b>Monthly:</b> review days in A/R, the aging buckets, and denials by payer and reason. Our <a href="/blog/practice-owner-monthly-dashboard-kpis">monthly KPI guide</a> lists the rest of the numbers worth watching.</li>
</ul>

<h2>How Arrow helps</h2>
<p>In Arrow, the note, the codes and the claim are on one record, so a signed note turns into a scrubbed claim without re-keying. Unsigned notes, rejections, denials and claims with no response show up as lists for the people who can act on them, and patients get a text payment link with their balance. Owners can ask Anna, Arrow's assistant, questions such as "which payer is slowest to pay this quarter?" and get the answer from the same data. See <a href="/platform/rcm">Arrow's revenue cycle</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What is days in accounts receivable?</summary><p>It is the average number of days it takes a practice to collect payment for services. It is calculated by dividing total accounts receivable by average daily charges over a recent period, usually three months.</p></details>
<details><summary>What is a good number for days in A/R?</summary><p>It depends on specialty and payer mix, and benchmarks vary by source. Many practices aim for under 40 days, but tracking your own trend and the share of A/R older than 120 days is more useful than any single target.</p></details>
<details><summary>What is the fastest way to reduce days in A/R?</summary><p>Shorten the time from visit to claim. Signing notes the same day and submitting claims daily usually has the quickest effect, followed by working rejections and denials within a few days.</p></details>
<details><summary>Do patient balances count in days in A/R?</summary><p>Usually yes, since total A/R includes both insurance and patient balances. Many practices track them separately as well, because the fixes are different.</p></details>
</div>
"""),

dict(
slug="ai-scribe-vs-human-medical-scribe",
title="AI scribe vs. human medical scribe: cost, accuracy and workflow",
seo_title="AI scribe vs human medical scribe: how to choose",
desc="How ambient AI scribes and human scribes compare on cost, note quality, coverage and the clinician's review, and when a practice might use both.",
date="2026-12-09", updated="2026-12-09", tag="Clinical AI", minutes=8,
related=["ehr", "ai-assistant"],
body=f"""
<p>For years, the answer to clinicians charting at night was a human scribe, in the room or remote. Ambient AI scribes now offer a different option: software that listens to the visit and drafts the note for the clinician to review. Practices weighing the two are usually asking the same few questions about cost, quality and how much work stays with the clinician.</p>

<h2>The short answer</h2>
<p>An ambient AI scribe costs much less per clinician, covers every visit without scheduling, and produces a draft within moments of the visit ending. A human scribe can handle more of the EHR work around the note and adapts to unusual visits, but costs more and is harder to staff. In both cases the clinician remains responsible for the note: they review it, correct it and sign it.</p>

<h2>How each one works</h2>
<h3>Human scribes</h3>
<p>An in-person scribe sits in the exam room and types into the EHR during the visit. A remote scribe listens over a secure audio or video connection. Both can also queue orders, pend prescriptions and pull up results, depending on what the practice allows and what the scribe is trained to do.</p>
<h3>Ambient AI scribes</h3>
<p>The clinician starts a recording on a phone or computer, with the patient's consent. The software transcribes the conversation and drafts a structured note in the practice's template. The clinician reviews the draft, edits anything that's wrong, and signs. Some scribes also suggest codes or queue orders for the clinician to confirm. Our <a href="/blog/ambient-ai-scribe-buyers-guide">ambient AI scribe buyer's guide</a> covers what to test.</p>

<h2>How they compare</h2>
<ul>
<li><b>Cost.</b> Human scribes are paid hourly or per clinician, and full-time coverage is a significant monthly cost per clinician. AI scribes are usually a monthly subscription per clinician, often a fraction of that, and some platforms include one in the EHR price.</li>
<li><b>Coverage.</b> A human scribe works a schedule, takes breaks and leaves. Turnover is high, and every new scribe needs training. An AI scribe is available for every visit, including telehealth and the extra patient added at 4:45.</li>
<li><b>Note quality.</b> A trained human scribe who knows the clinician's style can produce a very good note. AI drafts are consistent and fast, but can misattribute a statement, miss a nonverbal finding, or include something that wasn't relevant. Either way, the clinician has to read before signing.</li>
<li><b>Work beyond the note.</b> Human scribes can do EHR tasks during the visit. AI scribes are improving here, but anything they queue still needs the clinician's approval.</li>
<li><b>Privacy.</b> Both need patient consent where state law requires it, and both need a business associate agreement with the vendor. Ask an AI scribe vendor how long audio is kept and whether your data is used to train models.</li>
</ul>

<h2>The clinician's review doesn't go away</h2>
<p>Whoever drafts the note, the billing clinician signs it and is accountable for it. Medicare's guidance treats scribes as documentation help, and the clinician's signature is what authenticates the record. CMS's <a href="{CMS_SIG}" rel="noopener">signature requirements</a> explain what a valid signature looks like. In practice that means building a review habit: read the assessment and plan carefully, check medication names and doses, and correct the draft before signing rather than after.</p>

<h2>When to use which</h2>
<ul>
<li><b>An AI scribe fits</b> most outpatient practices: steady visit volume, standard templates, clinicians who are comfortable reviewing a draft.</li>
<li><b>A human scribe may still fit</b> high-volume procedural clinics where the scribe also runs EHR tasks during the visit, or clinicians who want someone else to handle orders in real time.</li>
<li><b>Some practices use both:</b> an AI scribe for documentation everywhere, and a medical assistant who used to scribe now doing rooming, refills and patient outreach.</li>
</ul>

<h2>How Arrow approaches it</h2>
<p>The ambient scribe is built into the Arrow EHR and included in the plan. It drafts the note in your specialty template, suggests codes and queues orders, and nothing is filed until the clinician reviews and signs. Because the note sits on the same record as the claim and the patient's messages, the signed note flows straight to billing. Read our <a href="/blog/ai-scribe-rollout-plan-for-clinicians">rollout plan for clinicians</a>, or see the <a href="/platform/ehr">Arrow EHR</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>Is an AI scribe cheaper than a human scribe?</summary><p>In most cases, yes. Human scribes are paid by the hour or per clinician and need ongoing hiring and training, while AI scribes are typically a monthly subscription per clinician. Some EHRs include an AI scribe in the base price.</p></details>
<details><summary>Are AI scribes as accurate as human scribes?</summary><p>They can be very accurate for routine visits, but both can make mistakes. AI drafts can misattribute statements or include irrelevant details, so the clinician must review and correct every note before signing.</p></details>
<details><summary>Who is responsible for a note drafted by a scribe?</summary><p>The clinician who signs it. Whether a human or AI scribe drafted the note, the billing clinician reviews, edits and signs it and is accountable for its content.</p></details>
<details><summary>Do patients need to consent to an AI scribe?</summary><p>Practices should ask for consent before recording a visit, and some states require all parties to agree to a recording. Many practices add a line to intake forms and ask verbally at the start of the visit.</p></details>
</div>
"""),

dict(
slug="ai-receptionist-for-medical-practices-what-it-handles",
title="AI receptionist for medical practices: what it should handle, and what it shouldn't",
seo_title="AI receptionist for medical offices: what it can and can't do",
desc="What an AI phone receptionist can do well at a medical practice, where a person should take over, and the questions to ask before you turn one on.",
date="2026-12-09", updated="2026-12-09", tag="Patient engagement", minutes=8,
related=["crm", "ai-assistant"],
body="""
<p>The phone is still how most patients reach a practice, and it's still the job the front desk has the least time for. AI receptionists, voice agents that answer the practice line, have become good enough to take a meaningful share of those calls. The useful question isn't whether one can talk. It's which calls it should finish on its own, and which it should hand to a person.</p>

<h2>The short answer</h2>
<p>An AI receptionist should finish routine, rule-based calls: booking, rescheduling and canceling visits, answering questions about hours, location, prices and what to bring, taking refill requests and messages, and collecting new patient details. It should hand off anything clinical, anything urgent, and any caller who asks for a person. It works well only when it can see the live schedule and the patient's record, and when every call lands in the same inbox as the practice's other messages.</p>

<h2>What it should handle</h2>
<ul>
<li><b>Scheduling.</b> Booking, moving and canceling visits on your calendar, using your visit types, provider rules and booking windows.</li>
<li><b>Practice questions.</b> Hours, directions, parking, accepted insurance, cash prices, what to bring and how to prepare for a visit.</li>
<li><b>Refill requests.</b> Taking the medication, pharmacy and patient details and putting the request in front of the clinical team. Not approving it.</li>
<li><b>New patient intake.</b> Capturing name, date of birth, contact details and insurance, and texting a link to intake forms.</li>
<li><b>After-hours coverage.</b> Answering every call at night and on weekends, booking what can be booked and taking a clean message for the rest.</li>
<li><b>Overflow.</b> Picking up when every line is busy, so callers don't hit voicemail at 8:05 on a Monday.</li>
</ul>

<h2>What it shouldn't handle</h2>
<ul>
<li><b>Clinical advice.</b> It should not tell a patient whether a symptom is serious, whether to change a dose, or what a result means.</li>
<li><b>Urgent symptoms.</b> Chest pain, trouble breathing, signs of stroke or a mental health crisis should trigger your emergency script and a handoff, never a booking.</li>
<li><b>Complex billing disputes.</b> It can explain a balance and send a payment link. A disagreement about a charge belongs with a person.</li>
<li><b>Anyone who asks for a human.</b> The handoff should be immediate and the person picking up should see what was already said.</li>
</ul>

<h2>Questions to ask before you turn one on</h2>
<ol>
<li><b>Does it book on the live schedule,</b> or does it take a message that someone books later?</li>
<li><b>Does it know the patient?</b> Can it see upcoming visits, balances and the last conversation, with the right permissions?</li>
<li><b>Where do calls end up?</b> A recording and transcript should be filed on the patient, in the inbox staff already use.</li>
<li><b>How does it route urgent calls?</b> Ask to hear the urgent-symptom script and see who it pages.</li>
<li><b>What does it sound like?</b> Patients hang up on robotic voices. Listen to real sample calls, not a demo line.</li>
<li><b>Is there a BAA,</b> and how long are recordings kept?</li>
<li><b>How is it priced?</b> Per minute, per call or per month, and what happens in a busy flu season.</li>
</ol>

<h2>Rolling it out</h2>
<p>Start with after-hours and overflow calls, where any answer beats voicemail. Review a sample of calls every day for the first two weeks, adjust the scripts, then move it to first-ring answering for booking and practice questions. Tell patients up front that they're speaking with the practice's AI assistant and how to reach a person. Our post on <a href="/blog/agentic-scheduling-ai-agents-book-appointments">agentic scheduling</a> goes deeper on the booking side.</p>

<h2>How Arrow approaches it</h2>
<p>Arrow's AI receptionist answers the practice line around the clock and books and moves visits on the live schedule, using the visit types and rules you set. Urgent symptoms go to the nursing team, callers can reach a person at any point, and every call is filed with its recording and transcript in the same inbox as texts and secure messages. Clinical questions and refills are routed to staff, not answered by the AI. You can <a href="/platform/ai-receptionist">listen to sample calls</a> on the AI receptionist page.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>Can an AI receptionist book appointments for a medical practice?</summary><p>Yes, if it is connected to the practice's live schedule and knows its visit types and booking rules. Without that connection it can only take a message for staff to book later.</p></details>
<details><summary>Is an AI receptionist HIPAA compliant?</summary><p>It can be. The vendor should sign a business associate agreement, encrypt recordings and transcripts, limit access by role and explain how long recordings are kept and whether they are used to train models.</p></details>
<details><summary>Should an AI receptionist answer medical questions?</summary><p>No. It should answer practice questions such as hours and prices, and route clinical questions, urgent symptoms and refill decisions to the clinical team.</p></details>
<details><summary>Will patients know they are talking to an AI?</summary><p>They should. Best practice is to say so at the start of the call and make it easy to reach a person at any time.</p></details>
</div>
"""),

dict(
slug="missed-calls-medical-practice-cost",
title="Missed calls at a medical practice: what they cost and how to answer every one",
seo_title="Missed calls at a medical practice: cost and fixes",
desc="How to measure missed calls, estimate what they cost in lost visits, and the staffing, phone and follow-up changes that get the number close to zero.",
date="2026-12-09", updated="2026-12-09", tag="Patient engagement", minutes=7,
related=["crm", "ai-assistant", "finance"],
body="""
<p>Most practices don't know how many calls they miss. The phone system knows, but nobody looks. When someone does, the number is usually higher than expected, and it's concentrated in the same few hours every week.</p>

<h2>The short answer</h2>
<p>Pull a month of call data from your phone system, count calls that went unanswered or to voicemail, and see when they happen. Multiply missed new-patient calls by your typical first-year revenue per new patient to see what they cost. Then cover the peak hours, call back every missed number within minutes, and have a fallback that answers when everyone is busy.</p>

<h2>Measure it first</h2>
<ul>
<li><b>Missed call rate:</b> unanswered and voicemail calls as a share of all inbound calls.</li>
<li><b>When they happen:</b> by hour and day. Monday morning, lunch and the last hour of the day are the usual peaks.</li>
<li><b>Hold time and abandoned calls:</b> callers who hang up while waiting are missed calls too.</li>
<li><b>Callback time:</b> how long until someone returns a missed call or voicemail.</li>
<li><b>New versus existing patients:</b> match numbers to your patient list to see how many missed calls came from people who weren't patients yet.</li>
</ul>

<h2>What a missed call costs</h2>
<p>A simple estimate: take the missed calls from numbers not in your patient list, assume a share of them were looking to book, and multiply by the revenue a new patient brings in the first year. For example, 60 missed new-patient calls a month, a third of them wanting a visit, and $600 of first-year revenue per new patient is $12,000 a month in visits that may have gone elsewhere. Use your own numbers; the point is to put a figure next to the problem.</p>
<p>Existing patients cost differently. A missed refill call becomes a secure message, a second call and a frustrated patient. A missed reschedule becomes a no-show. See our <a href="/blog/reduce-patient-no-shows-playbook">no-show playbook</a>.</p>

<h2>How to answer every call</h2>
<h3>Cover the peaks</h3>
<p>Shift lunch breaks so the phone is never left alone, and put an extra person on the phones for the first hour on Mondays and after holidays.</p>
<h3>Separate the phones from the check-in desk</h3>
<p>The person greeting patients can't also answer the phone well. Where staffing allows, give phone work to someone who isn't at the window.</p>
<h3>Call back fast</h3>
<p>Set a rule that every missed call gets a callback or a text within 15 minutes during open hours. A text that says "Sorry we missed you, reply here or book online" recovers many of them. Send it only from a HIPAA-compliant texting system; our <a href="/blog/hipaa-compliant-patient-texting-reactivation">patient texting guide</a> covers consent.</p>
<h3>Fix the phone tree</h3>
<p>Fewer menu options, a booking option first, and no dead-end voicemail boxes. Check how many callers choose each option and drop the ones nobody uses.</p>
<h3>Add a fallback that answers</h3>
<p>An AI receptionist can take overflow and after-hours calls, book visits on the live schedule and take messages for the rest. Our <a href="/blog/ai-receptionist-for-medical-practices-what-it-handles">AI receptionist guide</a> explains what it should and shouldn't handle.</p>

<h2>How Arrow helps</h2>
<p>In Arrow, calls, voicemails and texts land in one inbox on each patient's record, so a missed call is visible with the caller's history and can be answered by text in one tap. The AI receptionist answers when the team can't, books on the live schedule and files every call with a transcript. Owners can see missed calls by hour and ask Anna which days need more coverage. See the <a href="/platform/crm">patient inbox</a> and the <a href="/platform/ai-receptionist">AI receptionist</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>How many calls does a typical medical practice miss?</summary><p>It varies widely, and many practices have never measured it. Pull a month of call reports from your phone system and count unanswered, voicemail and abandoned calls to find your own rate.</p></details>
<details><summary>How do you calculate the cost of missed calls?</summary><p>Count missed calls from people who are not yet patients, estimate the share who wanted to book, and multiply by the revenue a new patient brings in their first year. Use your own visit and revenue numbers.</p></details>
<details><summary>Is it HIPAA compliant to text back a missed call?</summary><p>A short text that does not include health information is generally acceptable when sent through a HIPAA-compliant system and in line with the patient's communication preferences and consent. Avoid details about the reason for the call.</p></details>
<details><summary>Can an AI receptionist reduce missed calls?</summary><p>Yes, by answering overflow and after-hours calls that would otherwise go to voicemail. It works best when it can book on the live schedule and file each call in the practice's inbox.</p></details>
</div>
"""),

dict(
slug="get-more-google-reviews-medical-practice-hipaa",
title="How to get more Google reviews for your practice, and reply without breaking HIPAA",
seo_title="How to get more Google reviews for a medical practice (HIPAA-safe)",
desc="A simple routine for asking happy patients for reviews, what not to do, and how to reply to good and bad reviews without disclosing patient information.",
date="2026-12-09", updated="2026-12-09", tag="Patient engagement", minutes=7,
related=["crm", "ai-assistant"],
body=f"""
<p>When someone searches for a doctor nearby, the reviews next to your practice's name do a lot of the deciding. Most practices have plenty of happy patients and few reviews, because nobody asks at the right moment. And when a bad review does come in, the natural instinct to explain what really happened is the one thing a practice can't do.</p>

<h2>The short answer</h2>
<p>Ask every patient, by text, shortly after the visit, with a direct link to your Google review page. Make it the same message every time and don't offer anything in return. When you reply to reviews, never confirm that the reviewer is a patient or mention anything about their care. Thank them, or invite them to call the office, and keep it general.</p>

<h2>Ask at the right moment</h2>
<ul>
<li><b>Send the request within a few hours of the visit,</b> while the experience is fresh.</li>
<li><b>Use a direct link</b> to your Google Business Profile's review form, so it takes two taps.</li>
<li><b>Keep the message short:</b> "Thanks for visiting us today. If you have a minute, a review helps other patients find us." Add the link.</li>
<li><b>Ask everyone, or a consistent group.</b> Google's policies prohibit selectively asking only happy customers for reviews, a practice known as review gating.</li>
<li><b>Don't offer incentives.</b> Discounts or gifts in exchange for reviews break Google's rules and can be removed.</li>
<li><b>Respect communication preferences.</b> Only text patients who have agreed to texts, and send from a HIPAA-compliant system.</li>
</ul>

<h2>Reply to reviews without disclosing anything</h2>
<p>A reply that confirms someone was your patient discloses protected health information, even if the reviewer said so first. HHS's Office for Civil Rights has settled with practices over exactly this. In December 2022 it announced a <a href="{OCR_REVIEWS}" rel="noopener">$23,000 settlement with a dental practice</a> that disclosed patient information while replying to online reviews.</p>
<h3>For positive reviews</h3>
<p>"Thank you for the kind words. We're glad to hear it." Don't add "it was great to see you for your knee," or anything about the visit.</p>
<h3>For negative reviews</h3>
<p>"We take all feedback seriously and would like to talk. Please call our office manager at [number]." Then handle it offline. Don't argue, don't correct the record, and don't confirm or deny that the reviewer was seen.</p>
<h3>For reviews that break the rules</h3>
<p>Reviews with hate speech, private information or content from someone who was never a customer can be flagged to Google for removal. A review you simply disagree with usually can't.</p>

<h2>Make it a routine, not a campaign</h2>
<ul>
<li>Set the review request to go out automatically after checkout.</li>
<li>Check new reviews twice a week and reply to every one using approved templates.</li>
<li>Share good reviews with the team. Track complaints by theme, such as wait times or billing, and fix the cause.</li>
</ul>

<h2>How Arrow helps</h2>
<p>In Arrow, a review request can go out by text after checkout to patients who have agreed to texts, using the same patient record and inbox as reminders and recalls. Staff can set the timing, the message and who gets it, and every message is logged. See the <a href="/platform/crm">Arrow patient CRM</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>Is it HIPAA compliant to ask patients for reviews?</summary><p>Yes, asking for a review is generally fine when you send it through a HIPAA-compliant system to patients who have agreed to be contacted that way. The risk is in replying to reviews, not asking for them.</p></details>
<details><summary>Can a doctor reply to a negative online review?</summary><p>Yes, but the reply must not confirm the person is a patient or mention any detail of their care. A short, general reply that invites them to contact the office is the safe approach.</p></details>
<details><summary>Can we offer a discount for a Google review?</summary><p>No. Google's policies prohibit offering incentives for reviews, and incentivized reviews can be removed.</p></details>
<details><summary>Can we send review requests only to happy patients?</summary><p>No. Selectively asking only satisfied customers, known as review gating, is against Google's policies. Ask every patient or a consistent group.</p></details>
</div>
"""),

dict(
slug="medical-practice-overhead-benchmarks-where-to-cut",
title="Medical practice overhead: what to measure and where to cut",
seo_title="Medical practice overhead: how to measure it and where to cut",
desc="How to calculate your overhead ratio, the cost categories that matter most, and practical places to cut without hurting patient care.",
date="2026-12-09", updated="2026-12-09", tag="Practice operations", minutes=8,
related=["finance", "ai-assistant", "rcm"],
body="""
<p>Overhead is everything it costs to run the practice before the owners are paid. For most independent practices it eats more than half of collections, and it rarely goes down on its own. Each new tool, hire or lease renewal makes sense in isolation. Together they add up.</p>

<h2>The short answer</h2>
<p>Divide total operating expenses, excluding owner and provider compensation, by total collections. That's your overhead ratio. Compare it with your own last 12 months and with benchmarks for your specialty from sources such as MGMA. The biggest levers are usually staff time spent on work software could do, software you pay for twice, and revenue you earned but didn't collect.</p>

<h2>How to calculate it</h2>
<ol>
<li>Total your operating expenses for the last 12 months: staff wages and benefits, rent, software, supplies, insurance, billing fees, marketing and everything else, excluding pay for physicians and other billing providers.</li>
<li>Total your collections for the same period. Use cash collected, not charges.</li>
<li>Divide expenses by collections.</li>
</ol>
<p>Then break it down. Look at each category as a share of collections and per provider. A single blended number hides where the money actually goes.</p>

<h2>Where the money goes</h2>
<ul>
<li><b>Support staff</b> is usually the largest line: front desk, medical assistants, billing and management.</li>
<li><b>Occupancy:</b> rent, utilities, maintenance.</li>
<li><b>Technology:</b> EHR, billing, clearinghouse, phones, texting, scribe, payments, scheduling and the rest of the stack.</li>
<li><b>Revenue cycle costs:</b> billing company percentages, clearinghouse fees, payment processing.</li>
<li><b>Medical and office supplies.</b></li>
<li><b>Insurance, legal and accounting.</b></li>
</ul>

<h2>Where to cut without hurting care</h2>
<h3>Count your software</h3>
<p>List every subscription and what it does. Most practices find overlap: two texting tools, a scribe and an EHR with a scribe, an online booking add-on that duplicates the scheduler. Our guide to <a href="/blog/how-many-software-tools-does-a-medical-practice-need">how many tools a practice needs</a> walks through the audit.</p>
<h3>Find the re-keying</h3>
<p>Ask each role what they type into more than one system. Every copy and paste between the scheduler, the EHR, billing and the texting tool is paid staff time. Removing it usually frees hours before it saves a salary.</p>
<h3>Collect what you've already earned</h3>
<p>Denied claims nobody worked, patient balances never collected and claims stuck past 90 days are revenue you've already paid to produce. Improving collections lowers the overhead ratio without cutting anything. See <a href="/blog/reduce-days-in-accounts-receivable">reducing days in A/R</a>.</p>
<h3>Review billing fees</h3>
<p>If you pay a billing company a percentage of collections, compare what you pay with what they do, and how much of the denial work your staff still handles.</p>
<h3>Renegotiate at renewal</h3>
<p>Put every contract's renewal date on a calendar 90 days ahead. Supplies, phones and software are all negotiable, but only before they auto-renew.</p>

<h2>What not to cut</h2>
<p>Cuts that make patients wait longer on the phone, push clinicians into more admin work, or delay claims tend to cost more than they save. Look for work to remove before people to remove.</p>

<h2>How Arrow helps</h2>
<p>Arrow puts the EHR and scribe, scheduling, patient messaging, billing and practice finances on one record, which replaces a stack of separate subscriptions and the re-keying between them. Bills, cards and spend sit next to collections, so owners can see overhead by category and provider in one place and ask Anna questions such as "what did we spend on software this year?" See <a href="/platform/finance">Arrow's finance tools</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What is a normal overhead ratio for a medical practice?</summary><p>It varies by specialty, size and ownership. Many independent practices run overhead above half of collections. Compare with specialty benchmarks from sources such as MGMA and, more importantly, with your own trend.</p></details>
<details><summary>How do you calculate medical practice overhead?</summary><p>Add up operating expenses for a period, excluding physician and provider compensation, and divide by total collections for the same period.</p></details>
<details><summary>What is the biggest overhead cost in a medical practice?</summary><p>Support staff wages and benefits are usually the largest category, followed by occupancy and technology. That is why reducing manual work often has more effect than cutting individual subscriptions.</p></details>
<details><summary>How can a practice reduce overhead without cutting staff?</summary><p>Remove duplicate software, eliminate re-keying between systems, collect more of what is already billed, and renegotiate contracts before they renew.</p></details>
</div>
"""),

dict(
slug="provider-credentialing-timeline-new-providers",
title="Credentialing a new provider: a timeline so they can bill from day one",
seo_title="Provider credentialing timeline: how to get a new provider billing",
desc="A month-by-month credentialing and payer enrollment plan for a new hire, the documents to gather, and how to avoid weeks of visits you can't bill.",
date="2026-12-09", updated="2026-12-21", tag="Revenue cycle", minutes=8,
related=["rcm", "finance"],
keep_reading=["verify-insurance-eligibility-before-the-visit", "reduce-claim-denials-checklist", "reduce-days-in-accounts-receivable"],
body=f"""
<p>You've hired a new clinician, their schedule is open, and patients are booking. Then the first claims come back unpaid because the provider isn't enrolled with the payer yet. Credentialing is slow, paper-heavy and easy to start too late. If you plan it well, most of it happens while the new hire is still finishing their notice period.</p>

<h2>The short answer</h2>
<p>Start credentialing and payer enrollment three to four months before the provider's first day, and earlier if they still need a license in your state. Gather documents first, update and attest their CAQH profile, submit Medicare enrollment through PECOS and commercial applications at the same time, and follow up on every application weekly. Only book insured patients with the new provider once that payer has confirmed an effective date.</p>

<h2>Credentialing versus enrollment</h2>
<p><b>Credentialing</b> verifies the provider's qualifications: license, education, training, board certification, work history and malpractice history. <b>Payer enrollment</b> adds them to each insurer's network and links them to your practice's tax ID so you can bill under their name. Both have to be finished before that payer's claims will pay.</p>

<h2>Documents to gather first</h2>
<ul>
<li>State license for every state where they'll see patients.</li>
<li>DEA registration for your state, and a state controlled substance registration where your state requires one.</li>
<li>Individual NPI, and the practice's group NPI and tax ID.</li>
<li>Board certification, diplomas and training certificates.</li>
<li>Malpractice insurance certificate and claims history.</li>
<li>Full work history with explanations for any gaps.</li>
<li>Current CV, hospital privileges if any, and references.</li>
</ul>

<h2>A working timeline</h2>
<h3>Four months out</h3>
<p>Confirm which payers you'll enroll the provider with. Collect the documents. Make sure state licensing is complete or in progress, since no payer application can be approved without it.</p>
<h3>Three to four months out</h3>
<p>Create or update the provider's CAQH profile, attest it, and give your practice access to it. Submit Medicare enrollment through <a href="{CMS_ENROLL}" rel="noopener">PECOS</a>, including the reassignment that lets your group bill for the provider's services, and Medicaid if you accept it. Submit commercial applications at the same time, not one after another.</p>
<h3>Two to three months out</h3>
<p>Follow up with each payer every week and log the reference number, the person you spoke with and the next step. Requests for missing information are a common cause of delay, so answer them the same day.</p>
<h3>One month out</h3>
<p>Confirm effective dates as they come in. Load the provider into your billing system with each payer's enrollment status. Decide how you'll handle payers that haven't finished yet.</p>
<h3>First day</h3>
<p>Book the new provider only with patients whose payer has confirmed an effective date, plus self-pay patients. Check the list weekly as more payers come through.</p>

<h2>Avoiding unbillable weeks</h2>
<ul>
<li><b>Start the day the offer is signed.</b> Ask the new hire for documents and CAQH access right away, even if they are still finishing a notice period.</li>
<li><b>Know the backdating rules.</b> Medicare lets physicians and other practitioners bill for services up to 30 days before their effective date when circumstances prevented earlier enrollment, or up to 90 days when a presidentially declared disaster prevented it (<a href="{ECFR_RETRO}" rel="noopener">42 CFR 424.521</a>). Commercial payers set their own rules, and many don't pay for any visit before the effective date, so check each contract.</li>
<li><b>Block scheduling by payer.</b> The front desk should not be able to book a patient with a plan the provider isn't enrolled in yet.</li>
<li><b>Track recredentialing dates.</b> Payers that follow <a href="{NCQA_RECRED}" rel="noopener">NCQA standards</a> recredential every three years, Medicare asks most providers to <a href="{CMS_REVAL}" rel="noopener">revalidate every five years</a>, and CAQH profiles need <a href="{CAQH_120}" rel="noopener">re-attestation every 120 days</a> in most states. A lapse in any of them can stop payments.</li>
</ul>

<h2>How Arrow helps</h2>
<p>Arrow doesn't file credentialing or enrollment applications. That work happens with each payer, either by your team or by a credentialing service. A lot of the cost shows up afterwards, though, as visits booked with plans that aren't active yet and denials that nobody traces back to enrollment. In Arrow, the schedule, the visit and the claim share one record, so denials for a new provider show up together by payer and reason instead of scattered across portals, and the owner can ask Anna which payers are still denying that provider's claims. See <a href="/platform/rcm">Arrow's revenue cycle</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>How long does provider credentialing take?</summary><p>Commercial payers commonly take 90 to 120 days, and some take longer depending on the payer, the state and how complete the application is. Starting three to four months before the provider's first day gives most applications time to finish.</p></details>
<details><summary>What is the difference between credentialing and payer enrollment?</summary><p>Credentialing verifies a provider's qualifications and history. Payer enrollment adds the provider to an insurer's network and links them to the practice so claims can be billed under their name.</p></details>
<details><summary>Can a new provider see patients before credentialing is complete?</summary><p>They can see self-pay patients and patients whose plans have already confirmed enrollment. Medicare allows billing up to 30 days before the effective date in some cases, while commercial payers each set their own rules, so confirm before booking insured patients.</p></details>
<details><summary>How often does a provider have to be recredentialed?</summary><p>Most commercial payers recredential every three years, following NCQA standards. Medicare revalidation is generally every five years, and the CAQH profile has to be re-attested every 120 days in most states (every 180 days in Illinois).</p></details>
<details><summary>What is CAQH and why does it matter?</summary><p>CAQH ProView is a shared database of provider credentialing information that many commercial payers use. Keeping the profile complete, attested and shared with your practice speeds up most applications.</p></details>
</div>
"""),
dict(
slug="healthcare-payment-processing-inside-the-emr",
title="Healthcare payment processing: why patient payments belong inside your EMR",
seo_title="Healthcare payment processing systems: what a practice needs",
desc="What makes healthcare payments harder than retail, what a modern payment system needs, and why the best place to take a patient's payment is the same record as the visit.",
date="2026-12-09", updated="2026-12-09", tag="Revenue cycle", minutes=7,
related=["rcm", "ai-assistant", "crm"],
body=f"""
<p>Most practices still take patient payments in a different place from where they practice medicine. The card terminal has its own software, the payment portal has its own login, and at the end of the day someone matches payments to visits by hand. Every one of those gaps is a place where a balance gets missed, posted to the wrong patient or simply never collected.</p>
<p>Stripe, which processes payments for millions of businesses, recently published a guide to <a href="{STRIPE_HC}" rel="noopener">healthcare payment processing systems</a>. It's written for any provider, not for us, but it lands in the same place we did when we built payments into Arrow: in healthcare, the payment system works best when it's part of the clinical and billing record, not bolted on beside it.</p>

<h2>The short answer</h2>
<p>A good healthcare payment system lets patients pay the way they pay everywhere else, by card, phone or a link, and ties every payment to the patient and the visit it pays for. Collect at check-in and at checkout, keep a card on file with consent, send a payment link for anything left after insurance, and make sure all of it reconciles itself. The simplest way to get there is to take payments inside the EMR, so the visit, the claim and the payment share one record.</p>

<h2>Why healthcare payments are harder than retail</h2>
<p>Stripe's guide lays out why healthcare is different, and every practice owner will recognize the list. In our words:</p>
<ul>
<li><b>One visit, several bills.</b> A copay at check-in, a deductible or coinsurance after the claim adjudicates, sometimes a separate charge for a product or a procedure. Each one is a chance to collect or to lose track.</li>
<li><b>The amount isn't always known up front.</b> Until the payer responds, the patient's share is an estimate, so the system has to handle a payment now and a balance later.</li>
<li><b>Higher stakes for privacy and security.</b> Card data falls under PCI rules and the visit falls under HIPAA, and both have to hold at the same time.</li>
<li><b>Old habits.</b> Paper statements and manual posting are still common, and they're slow for the practice and confusing for patients.</li>
<li><b>The patient experience matters.</b> A surprise bill weeks after a visit damages trust in the practice, not just the billing office.</li>
</ul>

<h2>Collect early, while the patient is in front of you</h2>
<p>Stripe's advice is to start collecting at check-in and to make paying easy with contactless payment and payment links. That matches what every practice that collects well already knows: the best moment to collect is while the patient is at the desk, and the second best is a link they can tap on their phone that evening.</p>
<p>The front desk can only collect the right amount if it knows the right amount. That's why the copay should come from the patient's benefits, <a href="/blog/verify-insurance-eligibility-before-the-visit">verified before the visit</a>, not from a number on an old card. And when the balance comes in after insurance, the follow-up should be a friendly text with a link, not a paper statement. We cover the tone of those messages in <a href="/blog/collect-patient-balances-without-awkward-conversations">collecting balances without awkward conversations</a>.</p>

<h2>Give patients the ways they already pay</h2>
<p>Patients pay for almost everything else with a tap of a card or a phone, a saved card, or a link. A practice should accept the same:</p>
<ul>
<li><b>Contactless at the desk or in the room.</b> A card, phone or watch, with no extra terminal to manage.</li>
<li><b>A card on file, with consent.</b> The patient's share is charged after the visit or after the claim pays, with a receipt sent automatically.</li>
<li><b>Payment links by text.</b> A secure checkout page the patient opens on their phone, with nothing to log in to.</li>
<li><b>Memberships and packages</b> for cash-pay services, billed on schedule.</li>
</ul>
<figure class="paycards-fig">{cards.row("")}<figcaption>Arrow takes every major card through Stripe: in person with Tap to Pay, from a card on file, or from a payment link.</figcaption></figure>

<h2>What to look for in a healthcare payment system</h2>
<p>Stripe's guide ends with the features a healthcare payment system should have. We'd put them in this order for a small or mid-sized practice:</p>
<ol>
<li><b>It's built into your EHR and billing.</b> Stripe lists integration with the EHR and practice management system as a core requirement. Every payment should land on the right patient and the right visit without anyone typing it in twice.</li>
<li><b>Security handled by the processor.</b> Card numbers should go straight to a PCI Level 1 service provider and never sit on the practice's own servers, with an audit trail of who charged what.</li>
<li><b>Reconciliation you don't have to do.</b> Day totals, refunds and receipts should come from the same screen as the charge, and line up with the claims without an end-of-day spreadsheet.</li>
<li><b>Patient-friendly checkout.</b> Mobile-first, no account required, with a clear itemized amount.</li>
<li><b>Reporting the owner can trust.</b> Collections, outstanding balances and membership revenue should appear next to the rest of the practice's numbers, not in a separate portal.</li>
</ol>
<p>Notice what the list doesn't include: a second login, a separate terminal app, or a monthly export to match payments to visits. Those are signs the payment system is sitting beside the practice rather than inside it.</p>

<h2>Why the payment should live on the same record as the visit</h2>
<p>When payments live in their own system, three things go wrong. The front desk doesn't know what the patient owes, so they collect the wrong amount or nothing. The biller can't see what was paid at the desk, so statements go out for balances that are already settled. And the owner sees collections in one tool and production in another, so neither number is quite right.</p>
<p>When the payment posts to the visit, those problems disappear. The copay is right because it came from the verified benefits. The balance is right because the claim and the payment are on the same record. And the owner's view of the day is right because there is only one ledger. The goal is simple: every visit ends paid in full, or with a link already on its way.</p>

<h2>How Arrow handles it</h2>
<p>Arrow's patient payments are built into the chart and powered by Stripe. The front desk collects the copay at check-in from benefits checked that morning, takes a card, phone or watch with Tap to Pay on a supported iPhone or Android phone, and keeps a card on file with the patient's consent. Balances go out as secure Stripe payment links, and Anna, Arrow's AI receptionist, can text a patient a link during a call when they ask about a bill. Memberships, packages, superbills and checkout links run in the same place, and every payment posts to the visit it pays for.</p>
<p>Card numbers go straight to Stripe and never touch Arrow's servers. See <a href="/platform/payments">Arrow patient payments</a> for exactly what's available today.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What is a healthcare payment processing system?</summary><p>It's the software and payment infrastructure a practice uses to take patient payments: copays, balances after insurance, cash-pay services and memberships. A good one accepts cards, digital wallets and payment links, keeps card data with a PCI-certified processor, and ties each payment to the patient and visit in the practice's records.</p></details>
<details><summary>Should a medical practice take payments inside the EHR?</summary><p>Where possible, yes. When payments post to the same record as the visit and the claim, the front desk collects the right amount, statements don't go out for balances already paid, and there's no end-of-day matching of payments to visits.</p></details>
<details><summary>Is it HIPAA compliant to text a patient a payment link?</summary><p>A payment link can be sent by text when the message itself doesn't include clinical details and the patient has agreed to receive texts. The amount and visit details should sit behind the secure link, not in the message.</p></details>
<details><summary>When should a practice collect the patient's payment?</summary><p>Collect the copay and any known balance at check-in, then charge a card on file or send a payment link for the rest once the claim adjudicates. Collecting while the patient is present is far more reliable than mailing a statement weeks later.</p></details>
</div>
"""),
]

# The payments post (added last) leads the Dec 9 posts, so it is the featured post on /blog.
POSTS.insert(0, POSTS.pop())
