"""Blog posts added December 14, 2026: surgical practices and surgery centers.
Same shape as blog.POSTS. Each post opens with a short answer and ends with an FAQ block (picked up as FAQPage schema).
Educational only: public rules and public sources. These posts describe what surgical practices face, not how Arrow builds its product
or where it is headed, so keep product detail to what the public platform pages already say."""

# CMS MLN907166, "Global Surgery" booklet (December 2025).
CMS_GLOBAL = "https://www.cms.gov/files/document/mln907166-global-surgery-booklet.pdf"
# HHS OIG A-05-20-00021, "CMS Should Improve Its Methodology for Collecting Medicare Postoperative Visit Data on Global Surgeries" (June 2025).
OIG_GLOBAL = "https://oig.hhs.gov/reports/all/2025/cms-should-improve-its-methodology-for-collecting-medicare-postoperative-visit-data-on-global-surgeries"
# CMS fact sheet, CY 2027 Medicare Physician Fee Schedule final rule (November 4, 2026).
CMS_PFS27 = "https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule"
# CMS, Medicare NCCI Policy Manual (2026).
CMS_NCCI = "https://www.cms.gov/medicare/coding-billing/national-correct-coding-initiative-ncci-edits/medicare-ncci-policy-manual"
CMS_SIG = "https://www.cms.gov/mln905364-complying-with-medicare-signature-requirements"
# WISeR: CMS provider fact sheet and FAQ, CRS In Focus IF13133 (updated May 12, 2026), delay notice coverage (April 2026), Senate CRA vote (July 2026).
WISER_FACT = "https://www.cms.gov/priorities/innovation/files/wiser-provider-fact-sheet.pdf"
WISER_FAQ = "https://www.cms.gov/priorities/innovation/files/document/wiser-model-frequently-asked-questions"
WISER_CRS = "https://www.congress.gov/crs_external_products/IF/PDF/IF13133/IF13133.1.pdf"
WISER_DELAY = "https://www.porh.psu.edu/cms-delays-prior-authorization-for-two-services-under-wiser-model/"
WISER_VOTE = "https://www.fiercehealthcare.com/regulatory/legislators-introduce-resolution-seek-congressional-disapproval-cms-wiser-ai-prior-auth"
# CMS fact sheet, CY 2027 OPPS and ASC final rule (November 4, 2026), and Becker's ASC Review's notes on it.
CMS_ASC27 = "https://www.cms.gov/newsroom/fact-sheets/calendar-year-2027-hospital-outpatient-prospective-payment-system-opps-ambulatory-surgical-center-0"
BECKERS_ASC27 = "https://www.beckersasc.com/asc-news/cms-ups-hospital-outpatient-pay-2-3-cuts-340b-rates-in-2027-15-notes/"

POSTS = [
dict(
slug="global-surgery-period-modifiers-guide",
title="Global surgery periods explained: what's in the package and which modifiers apply",
seo_title="Global surgery periods and modifiers 24, 25, 57, 58, 78 and 79",
desc="What Medicare's 0, 10 and 90-day global packages include, what you can still bill, and when each surgical modifier applies, with the documentation each one needs.",
date="2026-12-14", updated="2026-12-14", tag="Surgery", minutes=4,
related=["rcm", "ehr"],
body=f"""
<p>A patient comes back three weeks after surgery with a new problem, and the visit is denied as part of the global package. Or an included visit gets billed and turns up later in an audit. This guide covers Medicare's rules, from the CMS <a href="{CMS_GLOBAL}" rel="noopener">Global Surgery booklet</a> (MLN907166, December 2025). Many commercial payers follow the same framework, but check each payer's policy.</p>

<h2>The short answer</h2>
<p>A global surgery payment covers the procedure plus the routine care around it for a set period: 0, 10 or 90 days. Visits and minor care inside that window are already paid for. Anything outside the package, such as an unrelated problem, a planned staged procedure or a return to the operating room, can be billed separately with the right modifier, as long as the note supports it.</p>

<h2>The three global periods</h2>
<ul>
<li><b>0-day (000).</b> Endoscopies and some minor procedures. There's no pre-operative or post-operative period, but a visit on the day of the procedure is generally included.</li>
<li><b>10-day (010).</b> Other minor procedures. No pre-operative period, and the window is 11 days: the day of surgery plus the 10 days after.</li>
<li><b>90-day (090).</b> Major procedures. The window starts the day before surgery and runs 90 days after it, 92 days in all.</li>
</ul>
<h2>What's in, what's out</h2>
<p><b>Included:</b> pre-op visits after the decision to operate, the surgery, complications that don't need a return to the OR, routine follow-up and post-op pain management, and minor care like dressing changes and suture removal.</p>
<p><b>Billable separately:</b> the decision-for-surgery visit, unrelated problems, treatment of the underlying condition, diagnostic tests and imaging, distinct or staged procedures, returns to the OR, and related care by another provider without a formal transfer of care.</p>

<h2>The modifiers, one by one</h2>
<ul>
<li><b>57, decision for surgery.</b> The visit on the day before or day of a <i>major</i> procedure where the decision to operate was made. Not for 0 or 10-day codes.</li>
<li><b>25, separate visit on the procedure day.</b> A significant, separately identifiable visit beyond the usual pre-procedure assessment. One of the most scrutinized modifiers in billing.</li>
<li><b>24, unrelated visit in the post-op period.</b> The diagnosis and note should show it's unrelated to the surgery.</li>
<li><b>58, staged or related procedure.</b> Planned at the first surgery, more extensive, or therapy after a diagnostic procedure. Starts a new global period.</li>
<li><b>78, unplanned return to the OR.</b> A related procedure, usually for a complication. No new global period, and Medicare pays the intra-operative portion only.</li>
<li><b>79, unrelated procedure.</b> Starts a new global period.</li>
<li><b>54, 55 and 56, split care.</b> Surgical care only, post-op only, and pre-op only. Both providers keep the written transfer agreement on file.</li>
</ul>

<h2>Where practices get it wrong</h2>
<ul>
<li><b>Using 25 by habit</b> instead of when the note shows separate work.</li>
<li><b>Using 57 on minor procedures,</b> where 25 is usually right.</li>
<li><b>Mixing up 58, 78 and 79.</b> Planned or bigger is 58, a complication back in the OR is 78, unrelated is 79.</li>
<li><b>Losing track of the window,</b> so the front desk books a visit that looks billable but isn't.</li>
</ul>

<h2>Why global surgery is in the news</h2>
<p>In June 2025, the HHS Office of Inspector General <a href="{OIG_GLOBAL}" rel="noopener">reported</a> that fees for 91 of 105 sampled global surgeries didn't match the post-op visits actually provided. In its <a href="{CMS_PFS27}" rel="noopener">2027 Physician Fee Schedule final rule</a>, CMS said its data show post-op visits in the global period are not occurring, and published estimated values for those visits without finalizing a policy. If package values change, post-op documentation will matter even more.</p>

<h2>How Arrow helps</h2>
<p>In Arrow, the schedule, the chart and the claim share one patient record, so the team booking a follow-up can see when a patient is inside a global period, and the note, the modifier and the claim travel together to billing. The surgeon reviews and signs every note, and your coders make the coding decisions. See the <a href="/platform/rcm">revenue cycle</a> and the <a href="/platform/ehr">EHR</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>How long is a 90-day global period?</summary><p>For Medicare, 92 days: the day before surgery, the day of surgery and the 90 days that follow.</p></details>
<details><summary>What is the difference between modifier 25 and modifier 57?</summary><p>Modifier 57 is for the visit that led to the decision for major surgery. Modifier 25 is for a significant, separately identifiable visit on the same day as a minor procedure.</p></details>
<details><summary>Does modifier 78 start a new global period?</summary><p>No. A return to the OR for a related problem keeps the original global period. Modifiers 58 and 79 start a new one.</p></details>
</div>
"""),

dict(
slug="operative-note-documentation-checklist",
title="What a complete operative note needs: a checklist for surgical practices",
seo_title="Operative note documentation checklist for surgeons and coders",
desc="The elements every op note should carry so coders can code it, payers can pay it and auditors can follow it, plus the documentation gaps that most often cause trouble.",
date="2026-12-14", updated="2026-12-14", tag="Surgery", minutes=3,
related=["ehr", "rcm"],
body=f"""
<p>An operative note has three readers: the next clinician, the coder, and months later, maybe a payer or auditor. A note that works for the first often falls short for the other two. This checklist draws on public Medicare guidance, including the <a href="{CMS_NCCI}" rel="noopener">NCCI Policy Manual</a>. Your specialty society and payers may expect more.</p>

<h2>The short answer</h2>
<p>Name every procedure, state the diagnoses and the indication, and describe the findings, technique, implants and complications. Write it promptly and sign it. Coders can only code what the note says, so for billing, anything left out wasn't done.</p>

<h2>The core elements</h2>
<ul>
<li><b>Patient, date and setting</b>, whether hospital, ASC or office.</li>
<li><b>Surgeon, assistants and anesthesia</b>, with why an assistant was needed if you bill for one.</li>
<li><b>Pre-op and post-op diagnoses</b>, updated when findings change them.</li>
<li><b>Every procedure performed</b>, with laterality and level or site.</li>
<li><b>Indications</b>, including what was tried first when the payer cares.</li>
<li><b>Findings and technique</b>, in enough detail to tell one code from its neighbor.</li>
<li><b>Implants, grafts and specimens.</b></li>
<li><b>Blood loss, drains and complications</b>, including "none".</li>
<li><b>Condition and disposition.</b></li>
<li><b>Signature and date</b>, per the CMS <a href="{CMS_SIG}" rel="noopener">signature requirements</a>.</li>
</ul>

<h2>The gaps that cause the most trouble</h2>
<ul>
<li><b>Procedures in the narrative but not the list.</b> Coders miss them. Make the two match.</li>
<li><b>Missing laterality, levels or sites.</b> Many codes, add-ons and modifiers depend on them.</li>
<li><b>Vague approach or extent.</b> Open or scope, partial or complete: neighboring codes often differ by one word.</li>
<li><b>Unusual work with no reason given.</b> If the case was much harder or longer than usual, say why.</li>
<li><b>Medical necessity only in other notes.</b> State the indication in the op note itself.</li>
<li><b>Late or unsigned notes.</b> They hold up the claim. Set a same-day standard and track it.</li>
</ul>

<h2>Why it matters more each year</h2>
<p>Payers are reviewing more surgical claims, and traditional Medicare now requires prior authorization for some procedures in six states (see <a href="/blog/wiser-medicare-prior-authorization-surgical-practices">WISeR for surgical practices</a>). In any review, the op note is the evidence. A simple habit helps: each month, have a coder read ten notes per surgeon cold and check that every billed code traces to a sentence. When a gap shows up twice, fix the template.</p>

<h2>How Arrow helps</h2>
<p>Arrow's EHR keeps the op note on the same patient record as the clinic notes, imaging, the authorization and the claim, so coders and billers aren't hunting across systems. Notes are written in your own templates, the surgeon reviews and signs every one, and your coders stay in charge of coding. See the <a href="/platform/ehr">EHR</a> and the <a href="/platform/rcm">revenue cycle</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What should an operative note include?</summary><p>Patient and date, surgeon and team, anesthesia, pre-operative and post-operative diagnoses, each procedure performed, indications, findings, technique, implants and specimens, blood loss, complications, condition at the end of the case and the surgeon's signature.</p></details>
<details><summary>Can a coder add a procedure that isn't in the op note?</summary><p>No. Coders code from the documentation. If a procedure was performed but not documented, the surgeon needs to amend the note following the practice's amendment policy before it can be billed.</p></details>
</div>
"""),

dict(
slug="wiser-medicare-prior-authorization-surgical-practices",
title="Medicare's WISeR prior authorization model: what surgical practices need to know",
seo_title="WISeR model: Medicare prior authorization for surgical practices",
desc="Traditional Medicare now requires prior authorization for some procedures in six states. Which services WISeR covers, how requests work, and how to prepare your team.",
date="2026-12-14", updated="2026-12-14", tag="Surgery", minutes=3,
related=["rcm", "ehr"],
body=f"""
<p>Traditional Medicare has rarely asked for prior authorization. That changed on January 1, 2026, when CMS began the Wasteful and Inappropriate Service Reduction model, or WISeR, in six states.</p>

<h2>The short answer</h2>
<p>WISeR requires prior authorization, or detailed review before payment, for a list of services in traditional Medicare in Arizona, New Jersey, Ohio, Oklahoma, Texas and Washington. Contractors use technology including AI to help decide, and a clinician reviews every denial. According to the Congressional Research Service's <a href="{WISER_CRS}" rel="noopener">overview</a>, it runs through 2031 and covers about 6.4 million beneficiaries. It doesn't apply to Medicare Advantage.</p>

<h2>Which services are on the list</h2>
<p>Per CMS's <a href="{WISER_FACT}" rel="noopener">provider fact sheet</a>: nerve stimulation, destruction of nerve tissue, steroid injections for pain, bone cement injections for compression fractures, cervical fusion, knee arthroscopy for osteoarthritis, spinal decompression for stenosis, incontinence devices, impotence treatments and skin substitutes. In April 2026, CMS <a href="{WISER_DELAY}" rel="noopener">delayed</a> two services: deep brain stimulation, and percutaneous image-guided lumbar decompression. The list can change, so check the codes on the <a href="{WISER_FAQ}" rel="noopener">model pages</a>.</p>

<h2>How a request works</h2>
<p>The practice submits a request with supporting records to the regional contractor. If it isn't affirmed, you can resubmit and ask for a peer-to-peer, and normal appeal rights still apply. If you skip the request, you can still bill, but the claim gets detailed review before payment. No one in the six states can opt out.</p>

<h2>The politics, briefly</h2>
<p>Critics object that contractors are paid partly from denied dollars. In July 2026, the Senate <a href="{WISER_VOTE}" rel="noopener">voted 46 to 50</a> against overturning the model, so plan for it to stay.</p>

<h2>How to prepare your practice</h2>
<ol>
<li><b>Map last year's Medicare cases</b> to the list and flag the codes that now need a request.</li>
<li><b>Name one owner</b> for the queue. See our <a href="/blog/prior-authorization-workflow-small-practice">prior authorization workflow</a>.</li>
<li><b>Build the packet from the chart:</b> conservative treatment, imaging, functional limits and the surgeon's rationale.</li>
<li><b>Confirm the decision before the case,</b> and tell patients early that a review is part of the process.</li>
<li><b>Track turnaround and denial reasons</b> by procedure to see where documentation is thin.</li>
</ol>

<h2>How Arrow helps</h2>
<p>In Arrow, the chart, the schedule and the claim share one record, so the clinical details a request needs are already in one place, and cases that need an authorization are visible to the people who schedule and bill them. See the <a href="/platform/rcm">revenue cycle</a> and the <a href="/platform/ehr">EHR</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What is the WISeR model?</summary><p>The Wasteful and Inappropriate Service Reduction model is a CMS Innovation Center model that requires prior authorization, or detailed review before payment, for a list of services in traditional Medicare in six states. It started January 1, 2026.</p></details>
<details><summary>What happens if a practice doesn't request prior authorization under WISeR?</summary><p>The service can still be billed, but the claim will go through detailed medical review before Medicare pays it.</p></details>
</div>
"""),

dict(
slug="ambulatory-surgery-center-operating-metrics",
title="The operating metrics that run a surgery center",
seo_title="ASC operating metrics: turnover, block utilization and cost per case",
desc="Block utilization, on-time starts, turnover, cancellations, cost per case and days to bill: the numbers ASC leaders review each week, and what 2027 Medicare rates mean.",
date="2026-12-14", updated="2026-12-14", tag="Surgery", minutes=3,
related=["finance", "rcm", "crm"],
body=f"""
<p>A surgery center's rooms, staff and anesthesia cost the same whether a case is running or not. The centers that do well measure a few operating numbers every week and act on them.</p>

<h2>The short answer</h2>
<p>Track room use, on-time starts, turnover, cancellations, cost per case and how fast you bill. Review them weekly by surgeon and room, and fix one thing at a time.</p>

<h2>2027 Medicare rates in brief</h2>
<p>CMS's <a href="{CMS_ASC27}" rel="noopener">CY 2027 ASC final rule</a> raises ASC rates 2.3 percent for centers that meet quality reporting. Per <a href="{BECKERS_ASC27}" rel="noopener">Becker's ASC Review</a>, it also adds several hundred procedures to the ASC list, while ASCA warns rates for some high-volume cases will still fall. More cases at tighter margins make efficiency matter more.</p>

<h2>The metrics</h2>
<ol>
<li><b>Block utilization.</b> The share of each surgeon's block actually used, measured over weeks. Low numbers mean release or reassign the block.</li>
<li><b>Block release lead time.</b> Time given back 72 hours out can be filled. The night before, it rarely is.</li>
<li><b>First-case on-time starts.</b> A late first case delays the whole day. Usual causes: missing paperwork, late arrivals, incomplete workups.</li>
<li><b>Turnover time.</b> Wheels out to wheels in, by room and procedure type.</li>
<li><b>Same-day cancellations, by reason.</b> Many are preventable with a confirmation call and pre-op checklist the week before.</li>
<li><b>Supply cost per case,</b> by procedure and surgeon. Preference cards drift.</li>
<li><b>Staff hours per case.</b> Overtime often points to late starts or slow turnovers, not too few staff.</li>
<li><b>Days to bill and days in A/R.</b> Coding delays usually trace to late op notes. See <a href="/blog/reduce-days-in-accounts-receivable">reducing days in A/R</a>.</li>
<li><b>Net revenue per case,</b> by payer and procedure, against cost per case.</li>
</ol>
<p>Review them in a short weekly meeting with the administrator, nursing, anesthesia and billing. Look at trends, break them down by surgeon and room, and pick one fix with an owner.</p>

<h2>How Arrow helps</h2>
<p>Arrow puts the schedule, patient messages, billing and finances on one record, so owners can see collections and spend by surgeon and location in one place, and ask Anna, Arrow's AI assistant, about the numbers. See <a href="/platform/finance">operations and finance</a> and the <a href="/platform/crm">patient CRM</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What is block utilization in a surgery center?</summary><p>The share of a surgeon's or group's reserved operating time that is actually used for cases, usually including turnover time. It's measured over several weeks to smooth out daily swings.</p></details>
<details><summary>How much did Medicare raise ASC rates for 2027?</summary><p>CMS finalized a 2.3 percent update to ASC payment rates for 2027 for centers that meet quality reporting requirements.</p></details>
</div>
"""),
]
