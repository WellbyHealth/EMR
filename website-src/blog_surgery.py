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
date="2026-12-14", updated="2026-12-14", tag="Surgery", minutes=9,
related=["rcm", "ehr"],
body=f"""
<p>Every surgical practice has had the conversation. A patient comes back three weeks after a knee scope with a new problem, the surgeon sees them, and the claim is denied as part of the global package. Or the opposite happens: a visit that really was included gets billed, gets paid, and turns up later in an audit. Global surgery rules aren't hard once they're laid out, but they're easy to get wrong in a busy clinic.</p>
<p>This guide uses Medicare's rules, from the CMS <a href="{CMS_GLOBAL}" rel="noopener">Global Surgery booklet</a> (MLN907166, December 2025). Many commercial payers follow the same framework, but check each payer's own policy, because their periods and modifier rules can differ.</p>

<h2>The short answer</h2>
<p>A global surgery payment covers the procedure plus the routine care around it for a set period: 0, 10 or 90 days. Visits and minor care inside that window are already paid for. Anything outside the package, such as an unrelated problem, a planned staged procedure or a return to the operating room, can be billed separately with the right modifier, as long as the note supports it.</p>

<h2>The three global periods</h2>
<ul>
<li><b>0-day (000).</b> Endoscopies and some minor procedures. There's no pre-operative or post-operative period, but a visit on the day of the procedure is generally included.</li>
<li><b>10-day (010).</b> Other minor procedures. No pre-operative period, and the window is 11 days: the day of surgery plus the 10 days after.</li>
<li><b>90-day (090).</b> Major procedures. The window starts the day before surgery and runs 90 days after it, 92 days in all.</li>
</ul>
<p>Each CPT code's global period is listed in the Medicare Physician Fee Schedule. Codes marked YYY are priced by the Medicare Administrative Contractor, which also sets their period.</p>

<h2>What the package includes</h2>
<ul>
<li>Pre-operative visits after the decision to operate, starting the day before a major procedure.</li>
<li>The surgery itself and the usual intra-operative services.</li>
<li>Care for complications that don't need a return to the operating room.</li>
<li>Routine follow-up visits and post-operative pain management by the surgeon.</li>
<li>Minor care such as dressing changes, suture and staple removal, and catheter or drain care.</li>
</ul>

<h2>What you can still bill</h2>
<ul>
<li>The visit where the decision for major surgery was made.</li>
<li>Visits for problems unrelated to the surgery.</li>
<li>Treatment of the underlying condition, or a new course of treatment that isn't part of normal recovery.</li>
<li>Diagnostic tests and imaging.</li>
<li>A distinct procedure during the post-op period, a planned staged procedure, or a return to the operating room for a complication.</li>
<li>Related care by a different provider, unless there is a formal transfer of care.</li>
</ul>

<h2>The modifiers, one by one</h2>
<h3>Modifier 57: decision for surgery</h3>
<p>For an evaluation and management (E/M) visit on the day before or the day of a <i>major</i> procedure that resulted in the decision to operate. It doesn't apply to 0 or 10-day procedures. The note should show the evaluation and the decision.</p>
<h3>Modifier 25: separate visit on the procedure day</h3>
<p>For a significant, separately identifiable E/M visit on the same day as a minor procedure. The work has to go beyond the usual pre-procedure assessment, and the note should make that plain. This is one of the most scrutinized modifiers in all of billing.</p>
<h3>Modifier 24: unrelated visit in the post-op period</h3>
<p>For an E/M visit during the global period for a problem unrelated to the surgery. The diagnosis should point somewhere other than the surgical condition, and Medicare asks for documentation showing the visit was unrelated.</p>
<h3>Modifier 58: staged or related procedure</h3>
<p>For a procedure during the global period that was planned at the time of the first one, is more extensive than the original, or is therapy that follows a diagnostic procedure. A new global period starts with the second procedure.</p>
<h3>Modifier 78: unplanned return to the operating room</h3>
<p>For a related procedure by the same surgeon that needs a return to the OR during the global period, usually for a complication. No new global period starts. Medicare pays the intra-operative portion only.</p>
<h3>Modifier 79: unrelated procedure in the post-op period</h3>
<p>For a procedure during the global period that's unrelated to the original surgery. A new global period starts.</p>
<h3>Modifiers 54, 55 and 56: split care</h3>
<p>When one provider does the surgery and another handles pre-op or post-op care, the package is split: 54 for surgical care only, 55 for post-operative management only, and 56 for pre-operative care only. Both providers should keep a copy of the written transfer-of-care agreement in the record, and the post-op provider must see the patient before billing.</p>

<h2>Where practices get it wrong</h2>
<ol>
<li><b>Using 25 by habit.</b> If every minor procedure day carries a 25, expect questions. Use it when the note shows separate work, not because the patient was also seen.</li>
<li><b>Using 57 on minor procedures.</b> It's for major surgery only. On a 0 or 10-day code, the right modifier is usually 25.</li>
<li><b>Mixing up 58, 78 and 79.</b> Ask two questions: was it planned or more extensive (58), was it a complication that needed the OR (78), or was it unrelated (79)?</li>
<li><b>Losing track of the window.</b> Front desk staff who can't see that a patient is in a 90-day global will book a billable-looking visit that isn't.</li>
<li><b>No transfer agreement.</b> A 54/55 split without a written agreement on file is hard to defend.</li>
</ol>

<h2>Why global surgery is in the news</h2>
<p>Medicare has questioned for years whether the post-op visits built into 10 and 90-day packages actually happen. In June 2025, the HHS Office of Inspector General <a href="{OIG_GLOBAL}" rel="noopener">reported</a> that fees for 91 of 105 sampled global surgeries didn't reflect the number of post-op visits provided. In its <a href="{CMS_PFS27}" rel="noopener">2027 Physician Fee Schedule final rule</a>, CMS said it has several years of data showing that post-operative visits in the global period are not occurring, paused the related data collection, and published estimated values for those visits without finalizing a policy. It's worth watching. If the way packages are valued changes, the documentation of what happens in the post-op period will matter even more.</p>

<h2>How Arrow helps</h2>
<p>In Arrow, the schedule, the chart and the claim share one patient record, so the team booking a follow-up can see when a patient is inside a global period, and the note, the modifier and the claim travel together to billing. The surgeon reviews and signs every note, and your coders make the coding decisions. See the <a href="/platform/rcm">revenue cycle</a> and the <a href="/platform/ehr">EHR</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>How long is a 90-day global period?</summary><p>For Medicare, 92 days: the day before surgery, the day of surgery and the 90 days that follow.</p></details>
<details><summary>What is the difference between modifier 25 and modifier 57?</summary><p>Both apply to an E/M visit around a procedure. Modifier 57 is for the visit that led to the decision for major surgery, on the day before or the day of a 90-day procedure. Modifier 25 is for a significant, separately identifiable visit on the same day as a minor procedure.</p></details>
<details><summary>Does modifier 78 start a new global period?</summary><p>No. A return to the OR for a related problem keeps the original global period. Modifiers 58 and 79 start a new one.</p></details>
<details><summary>Do commercial payers follow Medicare's global surgery rules?</summary><p>Many use the same framework, but periods, included services and modifier rules can differ. Check each payer's reimbursement policy.</p></details>
<details><summary>Can a different provider bill for post-op care?</summary><p>Yes, with modifier 55, when there is a written transfer-of-care agreement and the surgeon bills with modifier 54. The post-op provider must see the patient before billing.</p></details>
</div>
"""),

dict(
slug="operative-note-documentation-checklist",
title="What a complete operative note needs: a checklist for surgical practices",
seo_title="Operative note documentation checklist for surgeons and coders",
desc="The elements every op note should carry so coders can code it, payers can pay it and auditors can follow it, plus the documentation gaps that most often cause trouble.",
date="2026-12-14", updated="2026-12-14", tag="Surgery", minutes=8,
related=["ehr", "rcm"],
body=f"""
<p>An operative note has three readers. The next clinician needs to know what was done. The coder needs enough detail to pick the right codes and modifiers. And months later, a payer or an auditor may read it to decide whether the claim should have been paid. A note that works for the first reader often falls short for the other two.</p>
<p>This checklist is general guidance drawn from public Medicare sources, including the <a href="{CMS_NCCI}" rel="noopener">NCCI Policy Manual</a> and the <a href="{CMS_GLOBAL}" rel="noopener">Global Surgery booklet</a>. Specialty societies and your payers may expect more.</p>

<h2>The short answer</h2>
<p>A complete operative note identifies the patient, the surgeon and the team, states the pre-operative and post-operative diagnoses, names every procedure performed, and describes the indications, findings, technique, implants, complications and condition at the end of the case. It should be dictated or written promptly and signed by the surgeon. Coders can only code what the note says, so anything left out is, for billing purposes, not done.</p>

<h2>The core elements</h2>
<ul>
<li><b>Patient, date and setting.</b> Including the facility and whether it's a hospital, an ASC or the office.</li>
<li><b>Surgeon, assistants and anesthesia.</b> Name the assistant and why one was needed if you bill for assistant-at-surgery, and the anesthesia type.</li>
<li><b>Pre-operative and post-operative diagnoses.</b> Update the post-op diagnosis when findings change it. This is often what supports medical necessity.</li>
<li><b>Procedures performed.</b> Each one listed, with laterality and level or site.</li>
<li><b>Indications.</b> Why the surgery was needed, including what was tried first when that matters to the payer.</li>
<li><b>Findings.</b> What the surgeon saw.</li>
<li><b>Technique.</b> The approach and the steps, in enough detail to tell one code from its neighbor.</li>
<li><b>Implants, grafts and specimens.</b> What was placed or removed, with lot or device details where the facility tracks them.</li>
<li><b>Estimated blood loss, drains and complications.</b> Including "none" when there were none.</li>
<li><b>Condition and disposition.</b> How the patient left the room and where they went.</li>
<li><b>Signature and date.</b> Medicare requires a legible signature or a valid electronic one. See the CMS <a href="{CMS_SIG}" rel="noopener">signature requirements</a>.</li>
</ul>

<h2>The gaps that cause the most trouble</h2>
<h3>Procedures done but not named</h3>
<p>A secondary procedure described in the narrative but missing from the procedure list is easy for a coder to miss. Make the list complete, and make the narrative match it.</p>
<h3>Missing laterality, levels or sites</h3>
<p>Right or left, how many levels, which digits, which compartments. Many codes and add-on codes depend on it, and so do modifiers that show distinct sites.</p>
<h3>Approach and extent left vague</h3>
<p>Open versus arthroscopic or endoscopic, partial versus complete, simple versus complex. Neighboring codes often differ only by these words.</p>
<h3>No reason for unusual work</h3>
<p>If a case took far longer or was much harder than usual, say why. Without it, there's nothing to support a claim that the work was beyond the standard procedure.</p>
<h3>Medical necessity left in another document</h3>
<p>Conservative treatment, imaging findings and functional limits often live in clinic notes, not the op note. If a payer needs to see them, make sure the record ties them together and the indication is stated in the op note itself.</p>
<h3>Late or unsigned notes</h3>
<p>A note that sits unsigned holds up the claim, and a note dictated long after the case is less reliable. Set a standard, such as same day, and track it.</p>

<h2>Why it matters more each year</h2>
<p>Payers are reviewing more surgical claims before and after payment, and more of that review is automated. In traditional Medicare, the WISeR model now requires prior authorization in six states for a list of services that includes several surgical procedures (see our guide to <a href="/blog/wiser-medicare-prior-authorization-surgical-practices">WISeR for surgical practices</a>). When a claim is reviewed, the operative note and the records around it are the evidence. A clear note is the cheapest protection a practice has.</p>

<h2>A simple review routine</h2>
<ol>
<li><b>Pull a sample each month.</b> Ten op notes per surgeon is enough to spot patterns.</li>
<li><b>Have a coder read them cold.</b> Could they code the case from the note alone, without asking the surgeon?</li>
<li><b>Compare the note to the claim.</b> Every billed code and modifier should be traceable to a sentence.</li>
<li><b>Share findings as examples, not scores.</b> Surgeons respond better to "this phrase would have supported the add-on code" than to a percentage.</li>
<li><b>Update templates.</b> When the same gap shows up twice, fix the template so it can't happen a third time.</li>
</ol>

<h2>How Arrow helps</h2>
<p>Arrow's EHR keeps the op note on the same patient record as the clinic notes, imaging, the authorization and the claim, so coders and billers aren't hunting across systems. Notes are written in your own templates, the surgeon reviews and signs every one, and your coders stay in charge of coding. See the <a href="/platform/ehr">EHR</a> and the <a href="/platform/rcm">revenue cycle</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What should an operative note include?</summary><p>Patient and date, surgeon and team, anesthesia, pre-operative and post-operative diagnoses, each procedure performed, indications, findings, technique, implants and specimens, blood loss, complications, condition at the end of the case and the surgeon's signature.</p></details>
<details><summary>How soon should an op note be completed?</summary><p>As soon as possible after the case. Many hospitals and surgery centers require it the same day or before the patient moves to the next level of care. Check your facility's bylaws and payer rules.</p></details>
<details><summary>Can a coder add a procedure that isn't in the op note?</summary><p>No. Coders code from the documentation. If a procedure was performed but not documented, the surgeon needs to amend the note following the practice's amendment policy before it can be billed.</p></details>
<details><summary>Does the op note need to show medical necessity?</summary><p>It should state the indication for surgery. Supporting details such as conservative treatment and imaging may be in other notes, but the record as a whole needs to show why the surgery was needed.</p></details>
</div>
"""),

dict(
slug="wiser-medicare-prior-authorization-surgical-practices",
title="Medicare's WISeR prior authorization model: what surgical practices need to know",
seo_title="WISeR model: Medicare prior authorization for surgical practices",
desc="Traditional Medicare now requires prior authorization for some procedures in six states. Which services WISeR covers, how requests work, and how to prepare your team.",
date="2026-12-14", updated="2026-12-14", tag="Surgery", minutes=8,
related=["rcm", "ehr"],
body=f"""
<p>For most of its history, traditional Medicare has rarely asked for prior authorization. That changed on January 1, 2026, when CMS began the Wasteful and Inappropriate Service Reduction model, or WISeR, in six states. If your practice performs any of the services on its list in those states, prior authorization is now part of the case, and the documentation behind each request carries more weight.</p>

<h2>The short answer</h2>
<p>WISeR is a CMS Innovation Center model that requires prior authorization, or detailed review after the fact, for a set list of services in traditional Medicare in Arizona, New Jersey, Ohio, Oklahoma, Texas and Washington. Requests go to CMS contractors that use technology including AI to help decide, with a clinician reviewing every denial. The model is set to run through 2031. Practices in those states should know which of their procedures are on the list, submit requests with complete documentation, and track every request to a decision before the case.</p>

<h2>Where and when</h2>
<p>According to the Congressional Research Service's <a href="{WISER_CRS}" rel="noopener">overview of WISeR</a>, the model runs from January 1, 2026 to December 31, 2031 in Arizona, New Jersey, Ohio, Oklahoma, Texas and Washington, covering about 6.4 million Medicare beneficiaries. It applies to traditional Medicare, not Medicare Advantage, which has its own prior authorization rules.</p>

<h2>Which services are on the list</h2>
<p>CMS's <a href="{WISER_FACT}" rel="noopener">provider fact sheet</a> and the CRS overview list services that CMS considers at higher risk of overuse, including:</p>
<ul>
<li>Nerve stimulation, including deep brain stimulation and other neurostimulators</li>
<li>Destruction of nerve tissue</li>
<li>Steroid injections for pain</li>
<li>Bone cement injections for vertebral compression fractures</li>
<li>Cervical fusion</li>
<li>Knee arthroscopy for osteoarthritis</li>
<li>Spinal decompression for spinal stenosis</li>
<li>Incontinence control devices</li>
<li>Impotence treatments</li>
<li>Skin substitutes</li>
</ul>
<p>CMS says the list is subject to change, and the exact procedure codes are on the WISeR <a href="{WISER_FAQ}" rel="noopener">model pages</a>. In April 2026, CMS <a href="{WISER_DELAY}" rel="noopener">delayed</a> prior authorization for two services, deep brain stimulation for essential tremor and Parkinson's disease, and percutaneous image-guided lumbar decompression, with a new start date to come in a future Federal Register notice. Check the current list before you assume a code is in or out.</p>

<h2>How a request works</h2>
<ol>
<li><b>The practice or facility submits a request</b> to the WISeR contractor for its region before the service, with the supporting records.</li>
<li><b>The contractor reviews it</b> using its own technology, which can include AI. Under the model, a licensed clinician must review any denial.</li>
<li><b>If it's not affirmed,</b> the provider can resubmit with more information and request a peer-to-peer discussion. Normal Medicare appeal rights still apply after a claim is denied.</li>
<li><b>If no request is made,</b> the service can still be billed, but the claim goes to detailed medical review before payment.</li>
</ol>
<p>Providers and patients can't opt out of the model in the participating states.</p>

<h2>The politics, briefly</h2>
<p>WISeR has been controversial. Physician groups have raised concerns about delays, and critics have pointed to the contractors being paid partly based on savings from denials. In May 2026, the Government Accountability Office found the model counted as a rule under federal law, which opened the door to a Congressional Review Act challenge. In July 2026, the Senate <a href="{WISER_VOTE}" rel="noopener">voted 46 to 50</a> against the resolution to overturn it, and the model continues. Watch for changes, but plan for it to stay.</p>

<h2>How to prepare your practice</h2>
<ol>
<li><b>Map your procedures to the list.</b> Pull last year's Medicare cases in the six states and flag the codes that would now need a request.</li>
<li><b>Name one owner.</b> Prior auth works when one person owns the queue, with a backup. Our <a href="/blog/prior-authorization-workflow-small-practice">prior authorization workflow guide</a> covers the basics.</li>
<li><b>Build the packet from the record.</b> Conservative treatment, imaging, functional limits and the surgeon's rationale should already be in the chart. Make them easy to find and attach.</li>
<li><b>Don't schedule the case on hope.</b> Book provisionally if you must, but confirm the decision before the patient takes time off work.</li>
<li><b>Track turnaround and outcomes.</b> Time to decision, approval rate and reasons for non-affirmation by procedure tell you where your documentation is thin.</li>
<li><b>Talk to patients early.</b> A patient who knows a Medicare review is part of the process is far less frustrated by the wait.</li>
</ol>

<h2>How Arrow helps</h2>
<p>In Arrow, the chart, the schedule and the claim share one record, so the clinical details a request needs are already in one place, and cases that need an authorization are visible to the people who schedule and bill them. See the <a href="/platform/rcm">revenue cycle</a> and the <a href="/platform/ehr">EHR</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What is the WISeR model?</summary><p>The Wasteful and Inappropriate Service Reduction model is a CMS Innovation Center model that requires prior authorization, or detailed review before payment, for a list of services in traditional Medicare in six states. It started January 1, 2026.</p></details>
<details><summary>Which states are in WISeR?</summary><p>Arizona, New Jersey, Ohio, Oklahoma, Texas and Washington.</p></details>
<details><summary>Does WISeR apply to Medicare Advantage?</summary><p>No. It applies to traditional Medicare. Medicare Advantage plans have their own prior authorization requirements.</p></details>
<details><summary>What happens if a practice doesn't request prior authorization under WISeR?</summary><p>The service can still be billed, but the claim will go through detailed medical review before Medicare pays it.</p></details>
<details><summary>Is AI making the decisions?</summary><p>Contractors may use AI and other technology to help review requests, but a licensed clinician must review any denial.</p></details>
</div>
"""),

dict(
slug="ambulatory-surgery-center-operating-metrics",
title="The operating metrics that run a surgery center",
seo_title="ASC operating metrics: turnover, block utilization and cost per case",
desc="Block utilization, first-case on-time starts, turnover time, cancellations, cost per case and days to bill: the numbers ASC leaders review, how to measure them, and what 2027 Medicare rates mean.",
date="2026-12-14", updated="2026-12-14", tag="Surgery", minutes=8,
related=["finance", "rcm", "crm"],
body=f"""
<p>An ambulatory surgery center makes money in a narrow band. Rooms, staff and anesthesia are expensive whether a case is running or not, and Medicare's facility rates for many procedures rise more slowly than costs. The centers that do well usually aren't doing anything exotic. They measure a small set of operating numbers every week and act on them.</p>

<h2>The short answer</h2>
<p>Track how fully your rooms are used (block and room utilization), how reliably the day starts and flows (first-case on-time starts and turnover time), how often cases fall off (same-day cancellations), what each case costs (supplies and staff per case), and how fast the money comes in (days to bill and days in accounts receivable). Review them weekly by surgeon and by room, and fix one thing at a time.</p>

<h2>2027 Medicare rates in brief</h2>
<p>In its <a href="{CMS_ASC27}" rel="noopener">CY 2027 outpatient and ASC final rule</a>, released November 4, 2026, CMS finalized a 2.3 percent update to ASC rates for centers that meet quality reporting requirements, and continued the three-year phase-out of the hospital inpatient-only list by removing 637 more services. According to <a href="{BECKERS_ASC27}" rel="noopener">Becker's ASC Review</a>, CMS is also adding several hundred surgical procedures to the ASC covered procedures list, while the Ambulatory Surgery Center Association warned that the update won't offset falling rates for some high-volume procedures. More eligible cases and tighter rates per case make operating discipline more important, not less.</p>

<h2>The metrics</h2>
<h3>1. Block utilization</h3>
<p>The share of a surgeon's allocated block time that's actually used for cases, including turnover. Measure it by surgeon over several weeks, not one day. Low utilization usually means a block should be released earlier or reassigned.</p>
<h3>2. Block release lead time</h3>
<p>How far ahead unused block time is given back. Time released 72 hours out can be filled. Time released the night before rarely is.</p>
<h3>3. Room utilization</h3>
<p>Total case and turnover minutes as a share of staffed room minutes. This tells you whether you have the right number of rooms and staffed hours open.</p>
<h3>4. First-case on-time starts</h3>
<p>The share of first cases where the incision or procedure starts at the scheduled time, within a set grace window. A late first case delays every case after it. Common causes are missing paperwork, late arrivals and incomplete pre-op workups.</p>
<h3>5. Turnover time</h3>
<p>Wheels out of one case to wheels in of the next, by room and by procedure type. Turnover is a team effort among environmental services, nursing and anesthesia, and small changes, like opening the next case's supplies during closing, add up.</p>
<h3>6. Same-day cancellations</h3>
<p>Cases cancelled on the day, by reason: the patient didn't show, ate or drank, wasn't cleared, had an authorization or insurance problem, or was ill. Many of these can be prevented the week before with a confirmation call and a pre-op checklist.</p>
<h3>7. Supply cost per case</h3>
<p>By procedure and by surgeon. Preference cards drift over time. Comparing surgeons doing the same procedure often finds savings without touching outcomes.</p>
<h3>8. Staff hours per case</h3>
<p>Paid staff hours divided by cases, adjusted for case mix. Watch overtime in particular. It often points to late starts or long turnovers rather than too few staff.</p>
<h3>9. Days to bill and days in A/R</h3>
<p>Days from date of service to claim submission, and the average time to get paid. Coding delays usually come from missing or late op notes and implant logs. Our guide to <a href="/blog/reduce-days-in-accounts-receivable">reducing days in A/R</a> covers the billing side.</p>
<h3>10. Net revenue per case</h3>
<p>What you actually collect per case, by payer and procedure, compared with cost per case. This is the number that tells you which cases, surgeons and payer contracts carry the center.</p>

<h2>Running the weekly review</h2>
<ol>
<li><b>Same day, same format.</b> A short meeting with the administrator, the nursing lead, an anesthesia representative and a billing lead.</li>
<li><b>Look at trends, not single days.</b> A bad Tuesday is noise. Four bad Tuesdays is a pattern.</li>
<li><b>Break it down by surgeon and room.</b> Center-wide averages hide where the problem is.</li>
<li><b>Choose one fix and an owner.</b> Re-measure it in two weeks.</li>
<li><b>Share results with surgeons.</b> Most surgeons want an efficient day and respond to clear, fair data about their own blocks.</li>
</ol>

<h2>How Arrow helps</h2>
<p>Arrow puts the schedule, patient messages, billing and the center's finances on one record, so reminders and pre-op instructions go out from the same inbox as everything else, and owners can see collections and spend by surgeon and location in one place. They can also ask Anna, Arrow's AI assistant, plain-language questions about the numbers. See <a href="/platform/finance">operations and finance</a> and the <a href="/platform/crm">patient CRM</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What is block utilization in a surgery center?</summary><p>The share of a surgeon's or group's reserved operating time that is actually used for cases, usually including turnover time. It's measured over several weeks to smooth out daily swings.</p></details>
<details><summary>How is turnover time measured?</summary><p>Most centers measure from wheels out of one case to wheels in of the next case in the same room. Track it by room and procedure type so comparisons are fair.</p></details>
<details><summary>How much did Medicare raise ASC rates for 2027?</summary><p>CMS finalized a 2.3 percent update to ASC payment rates for 2027 for centers that meet quality reporting requirements.</p></details>
<details><summary>What causes most same-day cancellations?</summary><p>Common reasons include patients not arriving, not following fasting instructions, missing medical clearance, insurance or authorization problems, and acute illness. Confirmation calls and a pre-op checklist the week before prevent many of them.</p></details>
</div>
"""),
]
