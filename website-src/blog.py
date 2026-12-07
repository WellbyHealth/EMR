"""Blog posts for the Arrow marketing site.
Each post: slug, title, seo_title, desc, date (ISO), updated, tag, image (slug from images.txt), minutes, related (category slugs), body (HTML).
Bodies are plain HTML with h2/h3/p/ul/ol so the generator can build a table of contents from the h2s.
"""

POSTS = [
dict(
slug="ehr-migration-checklist-group-practices",
title="The EHR migration checklist for group practices",
seo_title="EHR migration checklist for group practices (2026)",
desc="Switching EHRs with several providers means more calendars, more billing setups and more habits to change. A phase-by-phase checklist for group practices, updated for 2026.",
date="2026-12-07", updated="2026-12-07", tag="Switching", image="team", minutes=9,
related=["ehr", "rcm", "crm"],
body="""
<p>Switching EHRs as a solo clinician is mostly a data project. Switching as a group is a people project too. Every provider has their own calendar, templates and shortcuts. Billing may run under one group NPI or several. The front desk is juggling five schedules, not one. And the cost of getting it wrong is multiplied by every provider who can't see patients on Monday morning.</p>
<p>This checklist is written for practices with three or more providers. It follows the order the work actually happens, from the audit you do before you sign to the review you do a month after go-live. If you want the shorter, general version, start with our <a href="/blog/switching-ehr-data-migration-plan">step-by-step data migration plan</a>.</p>

<h2>What's changed since you last looked at switching</h2>
<p>If your practice last switched systems five or ten years ago, a few things work in your favor now.</p>
<ul>
<li><b>Certified EHRs must be able to export all of your data.</b> Since December 31, 2023, certified health IT that stores patient data has had to offer an <a href="https://healthit.gov/blog/getting-ready-for-ehi-export-a-quick-guide/" rel="noopener">electronic health information (EHI) export</a> for a single patient and for your whole patient population, in a computable format. Ask your current vendor for it by name.</li>
<li><b>The data is more standardized.</b> Under the HTI-1 rule, certified health IT moved to <a href="https://healthit.gov/regulations/hti-rules/hti-1-final-rule/" rel="noopener">USCDI version 3 as the baseline as of January 1, 2026</a>, which means more of a patient's record travels in a common structure.</li>
<li><b>Holding data hostage is riskier for vendors.</b> In 2025, HHS said it would <a href="https://www.ama-assn.org/practice-management/digital-health/hhs-steps-efforts-stop-health-information-blocking" rel="noopener">step up enforcement against information blocking</a>. EHR developers found to be blocking information can face civil penalties of up to $1 million per violation.</li>
</ul>
<p>What hasn't changed is the cost of staying put on a system that doesn't fit. In a July 2026 MGMA Stat poll, <a href="https://www.mgma.com/mgma-stat/ehr-and-pm-workarounds-reveal-the-hidden-cost-of-broken-workflows" rel="noopener">three out of four medical groups</a> said their clinicians frequently or sometimes use workarounds for EHR or practice management system issues.</p>

<h2>Phase 1: Before you sign</h2>
<h3>Audit your stack</h3>
<ul>
<li>List every tool the practice pays for: EHR, scribe, billing and clearinghouse, scheduling, texting, phones, fax, intake forms, patient portal, payments and any spreadsheets someone keeps on the side.</li>
<li>For each one, note who uses it, what it costs per month and what data lives only there.</li>
<li>Mark which tools the new platform replaces and which you'll keep. The replaced ones are the subscriptions you'll cancel after go-live, so note their renewal dates now.</li>
<li>Estimate the weekly hours your team spends copying information between tools. That number is the honest cost of the current setup, and it's useful when you're comparing prices. Our <a href="/blog/how-many-software-tools-does-a-medical-practice-need">guide to practice software stacks</a> walks through the math.</li>
</ul>
<h3>Read the contracts you have</h3>
<ul>
<li>Find the renewal date and notice period for each tool you're replacing.</li>
<li>Check what the vendor charges, if anything, for a full data export, and how long you keep read-only access after cancelling.</li>
<li>Before you sign the new agreement, work through our <a href="/blog/questions-to-ask-before-signing-an-ehr-contract">questions to ask before signing an EHR contract</a>.</li>
</ul>
<h3>Name your owners</h3>
<ul>
<li><b>One migration owner</b>, usually the practice manager or administrator, who keeps the timeline and makes day-to-day calls.</li>
<li><b>One clinical champion</b>, a provider who reviews templates and imported charts and speaks for the clinicians.</li>
<li><b>One billing lead</b>, who owns payer setup, open claims and patient balances during the switch.</li>
</ul>
<h3>Decide what moves, and pick a date</h3>
<ul>
<li>Agree on what migrates as structured data, what comes across as documents, and what you'll rebuild. Our <a href="/blog/switching-ehr-data-migration-plan">migration plan</a> has a starting list.</li>
<li>Check how long your state requires you to keep records. HIPAA itself <a href="https://www.hhs.gov/hipaa/for-professionals/faq/580/does-hipaa-require-covered-entities-to-keep-medical-records-for-any-period/index.html" rel="noopener">doesn't set a medical record retention period</a>; state law generally does. That decides how long you need access to the old system.</li>
<li>Choose a go-live date in a quieter stretch, and avoid the first weeks of January, when deductibles reset and the front desk is already busy. Tell the whole team at least a few weeks ahead.</li>
</ul>

<h2>Phase 2: Get your data out</h2>
<ul>
<li>Confirm who has admin rights to run exports. On many systems only the account owner can request a bulk export, and that person may have left the practice.</li>
<li>Request the full EHI export for your patient population, plus any vendor-specific exports for appointments, documents and ledgers.</li>
<li>Export from every other tool too: open balances and payment history from billing, future appointments from scheduling, message history from texting, and completed forms and consents.</li>
<li>Download every file as soon as it's ready. Export links often expire.</li>
<li>List what won't move cleanly so nobody is surprised: claims already in flight, active payment plans, prepaid packages and memberships, and cards on file. Stored cards often can't move between payment processors, so ask both processors early and plan to collect cards again if needed.</li>
<li>Store exports somewhere secure and access-controlled. They hold patient data and need the same protection as the EHR.</li>
</ul>

<h2>Phase 3: Set up the new system for a group</h2>
<p>Don't import into an empty shell. The more of the group's structure is in place before the data arrives, the less cleanup afterwards.</p>
<h3>People and permissions</h3>
<ul>
<li>Create a profile for every provider and staff member, with roles that match what each person should see and change.</li>
<li>Decide which calendars are shared and which are private, and who can book into whose schedule.</li>
<li>Set each provider's visit types, lengths and booking rules. This is a good time to standardize the ones that differ for no reason.</li>
</ul>
<h3>Templates and forms</h3>
<ul>
<li>Rebuild note templates rather than migrating them. Ask the clinical champion to agree a shared set, then let providers keep a few personal favorites.</li>
<li>Rebuild intake forms, consents and the new-patient flow once, for the whole group.</li>
</ul>
<h3>Billing and payers</h3>
<ul>
<li>Map how the group bills today: group NPI, individual rendering NPIs, locations and tax IDs.</li>
<li>Start clearinghouse, electronic remittance (ERA) and electronic funds transfer (EFT) enrollments early. Some payers take weeks to process them, and they can delay your first payments if they start late.</li>
<li>Load fee schedules and set up how patient balances, payment plans, memberships and packages will be handled from day one.</li>
</ul>
<h3>Prescribing, phones and fax</h3>
<ul>
<li>Every prescriber needs e-prescribing set up in the new system. For controlled substances, DEA rules require each prescriber to complete identity proofing and set up two-factor credentials with the new application, so schedule this early rather than the week of go-live.</li>
<li>Plan how phone numbers and fax lines move, so patients and referring offices can still reach you.</li>
</ul>

<h2>Phase 4: Import, then verify</h2>
<ul>
<li>Run a trial import before the final one.</li>
<li>Compare counts: active patients, future appointments, documents and open balances should match the old system.</li>
<li>Have each provider spot-check a sample of their own charts: problem list, medications, allergies, recent notes and lab results.</li>
<li>Reconcile patient balances against the old system's aging report. Billing errors here turn into awkward patient calls later.</li>
<li>Look for duplicate patients, especially families and patients seen by more than one provider.</li>
<li>Run a test day for each role: book a visit, check a patient in, write and sign a note, send a message, submit a test claim and take a test payment.</li>
<li>Do a final import of anything that changed since the trial, just before go-live.</li>
</ul>

<h2>Phase 5: Go live and make it stick</h2>
<ul>
<li>Train by role before day one. Providers, front desk, billing and managers each need their own short session on their own workflows.</li>
<li>Lighten every provider's schedule for the first few days, and stagger the lighter days if you can't afford to slow everyone at once.</li>
<li>Keep working old claims in the old system until they're paid or closed. Start every new claim in the new one.</li>
<li>Hold a ten-minute huddle each morning in the first two weeks to collect problems and fix them quickly.</li>
<li>Watch a few numbers for the first month: claim acceptance and denials, time to sign notes, no-shows and how many calls the front desk is fielding.</li>
<li>Thirty days in, review what's working, cancel the tools you've replaced, and decide how long to keep read-only access to the old system.</li>
</ul>

<h2>How we handle this at Arrow</h2>
<p>Most of this checklist exists because the average practice runs on a dozen disconnected tools, and each one has to be exported, rebuilt and retrained. Arrow keeps the chart, the patient inbox and the billing office on one patient record, so there's one system to set up, one login per person, and one place to look when something doesn't match.</p>
<p>We also do the heavy lifting with you, at no cost:</p>
<ul>
<li><b>Free data migration.</b> Our team exports, maps and imports your patients, charts and notes, medications and allergies, lab results, documents, appointments, balances and ledgers, insurance details, memberships and packages, and templates and forms.</li>
<li><b>Free template setup and training.</b> Role-based onboarding for providers, front desk, billing and owners, before you see patients on Arrow.</li>
<li><b>No pause in patient care.</b> You keep working in your current systems while we migrate, and we check the imported data with you before go-live.</li>
<li><b>Simple pricing for groups.</b> $149 per practitioner per month, with a signed BAA for every workspace. See <a href="/pricing">pricing</a>.</li>
</ul>
<p>Read more about <a href="/switch">how switching to Arrow works</a>, or <a href="/demo">book a 30-minute walkthrough</a> and we'll map your current stack and plan your go-live date together.</p>

<h2>The checklist at a glance</h2>
<ol>
<li>List every tool, what it costs and what data it holds.</li>
<li>Check contracts for renewal dates, notice periods and export fees.</li>
<li>Name a migration owner, a clinical champion and a billing lead.</li>
<li>Decide what migrates, what's rebuilt and how long you keep the old system.</li>
<li>Pick a go-live date away from your busiest weeks.</li>
<li>Request the full EHI export and export from every other tool.</li>
<li>List what won't move cleanly: in-flight claims, payment plans, packages, cards on file.</li>
<li>Set up roles, calendars, visit types and templates for every provider.</li>
<li>Start clearinghouse, ERA and EFT enrollment early.</li>
<li>Set up e-prescribing and EPCS credentials for every prescriber.</li>
<li>Run a trial import and verify counts, charts and balances.</li>
<li>Run a test day for each role.</li>
<li>Train by role, lighten schedules and huddle daily for two weeks.</li>
<li>Review at 30 days and cancel the tools you've replaced.</li>
</ol>
"""),

dict(
slug="practice-ai-last-mile-not-the-model",
title="The last mile of practice AI isn't the model",
seo_title="Why AI stalls in medical practices, and how to fix it",
desc="AI models keep getting better, yet most practices still chart late and chase claims by hand. The gap is in the workflow, the data and the rollout. Here's how to close it.",
date="2026-12-07", updated="2026-12-07", tag="Clinical AI", image="hero", minutes=7,
related=["ai-assistant", "ehr", "rcm"],
body="""
<p>Every few months a new AI model arrives that writes better, reasons better and costs less than the last one. Practice owners hear about it at conferences, from vendors and from their own clinicians. And yet, walk into most independent practices on a Tuesday evening and the picture hasn't changed much. Notes are still being finished after dinner. Claims still bounce for a missing modifier. The front desk still spends the morning on the phone.</p>
<p>That isn't because the models aren't good enough. It's because the hard part of AI in a practice was never the model. It's everything between the model and the work: the records it can't see, the steps it can't take, and the rollout nobody owns.</p>

<h2>Better models, same Tuesday</h2>
<p>This pattern isn't unique to healthcare. In 2025, MIT's NANDA initiative <a href="https://campustechnology.com/articles/2025/08/26/mit-report-most-organizations-see-no-business-return-on-gen-ai-investments.aspx" rel="noopener">reported</a> that around 95% of the enterprise generative AI pilots it studied had no measurable effect on the bottom line. The researchers didn't blame model quality. They pointed to tools that didn't fit into how work actually gets done.</p>
<p>A practice feels the same gap at a smaller scale. A clinician can try a brilliant AI tool on Monday and be back to old habits by Friday, not because the tool was wrong, but because using it added a step instead of removing one.</p>

<h2>Where AI stalls inside a practice</h2>
<h3>The note stops at the edge of the app</h3>
<p>A standalone scribe can write an excellent note. Then someone copies it into the EHR, re-enters the diagnosis codes in billing, and types the follow-up into the scheduling tool. The AI saved ten minutes of typing and created five minutes of copying. The clinician notices the copying.</p>
<h3>The AI can't see what it needs to act</h3>
<p>An AI agent answering the phone can only book the right visit if it knows your visit types, your provider preferences, the patient's balance and whether their insurance is active. When those facts live in four systems, the agent either guesses or hands the call back to a person. Either way, the front desk is still on the phone.</p>
<h3>The rules live in people's heads</h3>
<p>Every practice runs on unwritten rules: which patients need a deposit, which visits need a nurse call first, which payer always wants a specific modifier. A model can follow rules perfectly well. It just can't follow rules nobody has written down.</p>
<h3>Nobody owns the change</h3>
<p>Software vendors often hand over a login and a help center. The practice manager is expected to configure templates, train the team and fix what breaks, on top of running the practice. When the rollout stalls, the AI quietly becomes one more tool nobody uses.</p>

<h2>Why we built Arrow around the work, not the model</h2>
<p>Arrow uses strong, current AI models, and we'll keep upgrading them as better ones arrive. But the model is the part we worry about least. We built Arrow around the idea that AI only helps a practice when it lives where the work happens, and when someone takes responsibility for getting it there.</p>
<h3>One record the AI can read and write</h3>
<p>Arrow holds the chart, the schedule, patient messages, claims, payments and the practice's spending in one place. So when the scribe drafts a note, the codes flow to the claim without re-entry. When a patient texts to reschedule, the conversation sits on the same timeline as their visits and balance. And when you ask a plain-language question like "who owes over $200 and is coming in next week?", the assistant can answer it, because the answer isn't split across ten tools.</p>
<h3>AI that finishes the task</h3>
<p>Drafting text is the easy half. Arrow's AI is built to take the next step too: book and fill appointments through its voice and chat agents, turn an answer into a reminder campaign or a task list, and set up a workflow you describe in words. The clinician or staff member stays in charge of what gets signed, sent and billed.</p>
<h3>We do the rollout with you</h3>
<p>We migrate your patients, charts, documents, balances and appointments for you, at no cost. We train each role, from providers to the front desk to billing, before you see a patient on Arrow. You keep working in your current systems while we migrate, and your team checks the imported data with us before go-live. We also set up your visit types, templates and scheduling rules with you, so the AI works from the same rules your team does.</p>

<h2>What closing the gap looks like on an ordinary day</h2>
<p>Picture a three-provider family practice. Before, the AI scribe was a separate app. Notes were good, but codes were re-keyed, refills arrived by fax and phone, and the owner found out about denials weeks later. The problem wasn't the scribe. It was that the scribe's work stopped where the next tool began.</p>
<p>On a single platform, the same visit plays out differently. The note is drafted during the visit and signed before the patient leaves. The codes are already on the claim. The follow-up is booked by text that afternoon. And the owner's morning briefing shows today's schedule gaps, balances to collect and claims at risk. None of that needed a better model. It needed the model to be connected to the rest of the practice.</p>

<h2>Questions to ask before you buy any AI for your practice</h2>
<ol>
<li><b>Where does the output go?</b> If the answer involves copy and paste, count the minutes it costs per visit.</li>
<li><b>What can the AI see?</b> Ask whether it has the schedule, the patient's balance and their coverage, or only the conversation in front of it.</li>
<li><b>Can it take the next step?</b> A draft is useful. A booked appointment, a submitted claim or a sent reminder is better.</li>
<li><b>Who does the rollout?</b> Ask who migrates your data, who trains your team and who you call when something doesn't fit.</li>
<li><b>What happens when models improve?</b> You want a vendor that upgrades the AI underneath without making you change how you work.</li>
</ol>

<h2>The practices that pull ahead</h2>
<p>AI models will keep getting better, and they'll be available to everyone. That makes the model the least defensible part of any practice's technology. The practices that pull ahead will be the ones whose AI is wired into the chart, the schedule and the revenue cycle, and whose teams were brought along properly when it arrived.</p>
<p>If you want to see what that looks like on your own workflows, <a href="/try">try the interactive demo</a> or <a href="/demo">book a 30-minute walkthrough</a>, and we'll show you how we'd move your practice over.</p>
"""),

dict(
slug="how-many-software-tools-does-a-medical-practice-need",
title="How many software tools does a medical practice really need?",
seo_title="How many software tools does a medical practice need?",
desc="Most practices run 10 to 20 separate tools for charting, billing, messaging and finance. Here's what that sprawl really costs, and how to decide what to consolidate.",
date="2026-11-04", updated="2026-12-02", tag="Practice operations", image="manager", minutes=7,
related=["ehr", "ops-finance", "ai-assistant"],
body="""
<p>Ask a practice manager to list every login they use in a week and the answer is rarely under ten. An EHR, a clearinghouse, a billing service portal, a texting app, a phone system, an online booking widget, a patient intake form tool, an e-prescribing add-on, a supplement storefront, a payment terminal, a bill-pay tool, a corporate card, a bank portal or three, and a spreadsheet that ties it all together.</p>
<p>Each tool was a reasonable decision when it was bought. Together they create a hidden tax on every visit. This guide walks through where the cost of tool sprawl actually shows up, and a simple way to decide what your practice should consolidate.</p>

<h2>The typical independent practice stack</h2>
<p>Most stacks grow in the same order. Clinical software comes first, then billing, then patient communication, then whatever the business side needs. A common picture looks like this:</p>
<ul>
<li><b>Clinical:</b> EHR, a separate dictation or AI scribe tool, e-prescribing, lab and imaging interfaces, patient intake forms.</li>
<li><b>Revenue:</b> practice management and scheduling, eligibility checks, clearinghouse, a billing company portal, a patient payments tool.</li>
<li><b>Patient engagement:</b> two-way texting, phone and voicemail, reviews, email marketing, an online booking page, a patient portal.</li>
<li><b>Products:</b> a supplement dispensary or retail storefront, inventory spreadsheets.</li>
<li><b>Business:</b> accounting, bill pay, cards and expense tracking, payroll, banking, reporting.</li>
</ul>

<h2>Where tool sprawl really costs you</h2>
<h3>1. Re-keying the same information</h3>
<p>When the EHR, the billing system and the texting tool each hold their own copy of the patient, someone keeps them in sync by hand. Demographics get typed twice, codes are copied from the note into the claim, and balances are looked up in one system and texted from another. Every hand-off is a chance for an error that turns into a denial or an awkward phone call.</p>
<h3>2. Context switching for clinicians</h3>
<p>Clinicians feel sprawl as clicks. Checking a lab, answering a message and refilling a prescription can mean three windows and three logins. Small delays add up across a full schedule, and they tend to land after hours.</p>
<h3>3. No single view of the patient or the business</h3>
<p>Questions like "which patients owe over $200 and are coming in next week?" or "what did we spend on supplies per visit last quarter?" sound simple. When the answer lives in four systems, they turn into an export, a merge and a guess, so they rarely get asked.</p>
<h3>4. Subscription and integration overhead</h3>
<p>Individually, most tools are affordable. Together, subscriptions, per-provider fees, integration fees and the occasional consultant to fix a broken interface can add up to more than a single platform would cost. Every vendor also needs its own security review and BAA.</p>

<h2>A simple framework for deciding what to consolidate</h2>
<p>Not every tool needs to go. Use these four questions for each one:</p>
<ol>
<li><b>Does it hold its own copy of the patient?</b> If so, it's a candidate for consolidation, because duplicated records are where errors start.</li>
<li><b>Does work flow into it from another tool by hand?</b> Codes into claims, balances into texts and orders into a storefront are all signs that two tools should be one.</li>
<li><b>How many people log into it every day?</b> A tool the whole team touches daily has a bigger switching cost, but also a bigger payoff when it's unified.</li>
<li><b>Is it specialized beyond what a platform offers?</b> Some imaging, device or research tools are genuinely niche. Keep those and integrate them.</li>
</ol>

<h2>What "under one roof" should mean</h2>
<p>Many vendors call themselves all-in-one when they've bundled separate products behind one invoice. A real single platform has a few properties you can test in a demo:</p>
<ul>
<li>One patient record that every part of the product reads and writes.</li>
<li>One login and one permission model for the whole team.</li>
<li>Codes from the note appear in the claim without re-entry.</li>
<li>Texts, calls, portal messages and payments show up on the same patient timeline.</li>
<li>Financial data (bills, cards, payouts) sits next to clinical and revenue data, so you can ask questions across both.</li>
</ul>

<h2>How to start</h2>
<p>Write down every tool, who uses it, what it costs and which other tools it exchanges data with. That one page usually makes the consolidation case on its own. If you want to see what a single platform looks like on your own workflows, <a href="/try">try the interactive demo</a> or <a href="/demo">book a live walkthrough</a>.</p>
"""),

dict(
slug="ambient-ai-scribe-buyers-guide",
title="Ambient AI scribes: a buyer's guide for practice owners",
seo_title="Ambient AI scribe buyer's guide for medical practices",
desc="What to look for in an ambient AI medical scribe: accuracy, specialty templates, patient consent, HIPAA and BAAs, coding suggestions and how notes flow into billing.",
date="2026-11-11", updated="2026-12-02", tag="Clinical AI", image="primary-care", minutes=8,
related=["ehr", "rcm", "ai-assistant"],
body="""
<p>Ambient AI scribes listen to a visit and draft the clinical note, so the clinician can focus on the patient instead of the keyboard. They have gone from pilot projects to everyday tools in a very short time, and the market is crowded. This guide covers the questions worth asking before you choose one.</p>

<h2>How ambient scribes work</h2>
<p>With the patient's consent, the scribe captures audio from the visit on a phone, tablet or computer. Speech is transcribed, and a language model organizes the conversation into a structured note, usually in SOAP or a specialty-specific format. The clinician reviews, edits and signs. Better tools also suggest diagnosis and procedure codes, draft orders and patient instructions, and file everything into the chart.</p>

<h2>Seven questions to ask any vendor</h2>
<h3>1. Where does the note end up?</h3>
<p>A standalone scribe produces text that someone pastes into the EHR. A scribe built into the EHR writes directly into the chart, links to problems, medications and orders, and passes codes to billing. The second approach removes a copy-paste step from every visit.</p>
<h3>2. How well does it handle my specialty?</h3>
<p>A primary care follow-up, a dermatology procedure, a therapy session and a veterinary exam produce very different notes. Ask for specialty templates, and test the scribe on realistic visits from your own practice during the trial.</p>
<h3>3. What does the clinician review look like?</h3>
<p>Every AI-drafted note must be reviewed by the clinician before signing. Look for an interface that makes review fast: clear sections, the ability to jump to the part of the transcript behind a sentence, and easy edits.</p>
<h3>4. How is patient consent handled?</h3>
<p>Recording rules vary by state, and some require consent from everyone in the room. Your tool should make it easy to capture and document consent, and to pause or stop recording. Check your state's requirements with your counsel.</p>
<h3>5. What happens to the audio and transcript?</h3>
<p>Ask how long audio is kept, where it's stored, whether it's used to train models and how you can delete it. The vendor should sign a Business Associate Agreement (BAA) and be able to explain its security controls in plain language.</p>
<h3>6. Does it help with coding and billing?</h3>
<p>Code suggestions from the note can improve accuracy and reduce denials, but only if a human confirms them and they flow straight into the claim. Ask to see the path from a signed note to a submitted claim.</p>
<h3>7. How is it priced?</h3>
<p>Scribes are priced per provider per month, per visit, or bundled into an EHR. Compare total cost, including the EHR you'd still pay for if the scribe is separate.</p>

<h2>Running a fair trial</h2>
<ul>
<li>Pick two or three clinicians with different visit types.</li>
<li>Run the scribe for at least two weeks so the novelty wears off.</li>
<li>Measure the time from end of visit to signed note, and after-hours charting time.</li>
<li>Ask clinicians to rate note quality, and track how many edits each note needs.</li>
<li>Check that consent is captured every time.</li>
</ul>

<h2>Common pitfalls</h2>
<ul>
<li><b>Signing without reading.</b> AI drafts can be wrong or include things that weren't said. Review is not optional.</li>
<li><b>Ignoring the hand-off to billing.</b> A great note that is re-keyed into a billing system loses much of the benefit.</li>
<li><b>Skipping the patient conversation.</b> Most patients are comfortable with ambient scribes when it's explained simply. Give your team a one-line script.</li>
</ul>

<h2>See it in practice</h2>
<p>Arrow's ambient scribe writes directly into the chart, suggests codes and passes them to the claim. You can <a href="/try">record a sample visit in the interactive demo</a>, or read more about the <a href="/platform/ehr">AI EHR</a>.</p>
<p class="small muted">This article is general information, not legal advice. Confirm recording-consent and privacy requirements for your state with qualified counsel.</p>
"""),

dict(
slug="reduce-claim-denials-checklist",
title="How to reduce claim denials: a checklist for small practices",
seo_title="How to reduce claim denials: a practice checklist",
desc="A practical checklist to reduce claim denials: front-end eligibility, clean coding, claim scrubbing, denial tracking and appeals, plus the metrics to watch.",
date="2026-11-18", updated="2026-12-02", tag="Revenue cycle", image="internal-medicine", minutes=8,
related=["rcm", "ehr"],
body="""
<p>Every denied claim costs twice: once in the revenue that's delayed or lost, and again in the staff time it takes to fix and resubmit. Many denials can be prevented, and most of the prevention happens before the claim is ever sent. Use this checklist to tighten each stage of your revenue cycle.</p>

<h2>Before the visit: get the front end right</h2>
<p>A large share of denials trace back to registration and eligibility, not coding.</p>
<ul>
<li><b>Verify eligibility before every visit</b>, not just the first one. Coverage changes, especially at the start of the year.</li>
<li><b>Capture the insurance card front and back</b> and confirm the subscriber's name and date of birth match exactly.</li>
<li><b>Check prior authorization requirements</b> for procedures, imaging and certain medications, and record the authorization number.</li>
<li><b>Collect the copay and any known balance at check-in</b>, or send a payment link before the visit.</li>
</ul>

<h2>During the visit: document for the code</h2>
<ul>
<li>Make sure the note supports the level of service billed and the medical necessity of every procedure.</li>
<li>Link each procedure to the diagnosis that justifies it.</li>
<li>Use specialty templates so required elements are captured every time.</li>
<li>If you use an AI scribe, review the suggested codes before signing instead of accepting them blindly.</li>
</ul>

<h2>Before submission: scrub every claim</h2>
<ul>
<li>Run claims through edits for missing or invalid fields, modifier errors and code pairs that shouldn't be billed together.</li>
<li>Check payer-specific rules. The same claim can pass for one payer and fail for another.</li>
<li>Submit promptly, well inside each payer's timely filing window.</li>
<li>Track your <b>clean claim rate</b>, the share of claims accepted on first submission. Higher is better, and a falling rate is an early warning.</li>
</ul>

<h2>After submission: work denials systematically</h2>
<ol>
<li><b>Categorize every denial</b> by reason: eligibility, authorization, coding, medical necessity, duplicate, timely filing, or missing information.</li>
<li><b>Fix the root cause, not just the claim.</b> If eligibility denials are rising, the fix is at the front desk.</li>
<li><b>Appeal quickly</b> with the note, the authorization and a short letter that addresses the specific denial reason.</li>
<li><b>Review the top denial reasons monthly</b> with the people who can prevent them.</li>
</ol>

<h2>Metrics worth watching</h2>
<ul>
<li><b>Clean claim rate:</b> claims paid or accepted on first pass.</li>
<li><b>Denial rate:</b> denied claims as a share of claims submitted.</li>
<li><b>Days in accounts receivable:</b> how long, on average, it takes to get paid.</li>
<li><b>Patient balance collection rate:</b> how much of what patients owe is actually collected.</li>
</ul>

<h2>Where software helps most</h2>
<p>Denials often happen at the hand-offs between systems: from scheduling to eligibility, from note to claim, from remittance to patient statement. When charting and billing live in the same platform, codes flow from the signed note into a scrubbed claim, and denials come back with the note attached and a draft appeal ready to review. See how this works in <a href="/platform/rcm">Arrow's revenue cycle</a>, or <a href="/try">open the claims screen in the demo</a>.</p>
"""),

dict(
slug="switching-ehr-data-migration-plan",
title="Switching EHRs: a step-by-step data migration plan",
seo_title="Switching EHRs: a step-by-step data migration plan",
desc="Planning an EHR switch? A practical migration plan covering what data to move, timelines, contracts, parallel running, training and go-live.",
date="2026-11-25", updated="2026-12-02", tag="Switching", image="family-medicine", minutes=9,
related=["ehr", "rcm", "crm"],
body="""
<p>Most practices stay on software they've outgrown because switching feels risky. The risk is real, but it's manageable with a plan. This guide lays out the steps practices use to move EHRs without losing data, revenue or their team's goodwill.</p>

<h2>Step 1: Read your current contract</h2>
<p>Before anything else, find out what you're allowed to take with you and when.</p>
<ul>
<li>Note the renewal date and the notice period required to cancel.</li>
<li>Check what data export your vendor provides, in what format, and whether there are fees.</li>
<li>Find out how long you'll keep read-only access after cancelling. You may need it for records requests and audits.</li>
</ul>

<h2>Step 2: Decide what moves</h2>
<p>Not everything needs to be migrated the same way. Most practices sort data into three groups.</p>
<h3>Structured data to migrate</h3>
<ul>
<li>Patient demographics and insurance</li>
<li>Problem lists, medications and allergies</li>
<li>Immunizations and key vitals</li>
<li>Lab results</li>
<li>Future appointments</li>
<li>Open balances and ledgers</li>
<li>Memberships, packages and recurring orders for cash-pay clinics</li>
</ul>
<h3>Documents to bring across as files</h3>
<ul>
<li>Historical visit notes, usually as PDFs attached to each patient</li>
<li>Scanned documents, consent forms and outside records</li>
</ul>
<h3>Things to rebuild rather than migrate</h3>
<ul>
<li>Templates and order sets, which is a good moment to clean them up</li>
<li>User accounts and permissions</li>
<li>Fee schedules and payer settings</li>
</ul>

<h2>Step 3: Build a realistic timeline</h2>
<p>A small practice can often switch in four to eight weeks. Larger and multi-location groups take longer. A typical sequence:</p>
<ol>
<li><b>Weeks 1 to 2:</b> sign, request exports, map data fields, set up the new system.</li>
<li><b>Weeks 2 to 4:</b> trial import, check a sample of charts against the old system, fix mapping issues.</li>
<li><b>Weeks 3 to 5:</b> role-based training, build templates, set up payers and the clearinghouse.</li>
<li><b>Go-live week:</b> final import of changes since the trial, then the switch.</li>
</ol>

<h2>Step 4: Protect revenue during the switch</h2>
<ul>
<li>Keep working old claims in the old system until they're resolved.</li>
<li>Start new claims in the new system from go-live day.</li>
<li>Lighten the schedule for the first few days so clinicians have time to learn.</li>
<li>Watch claim acceptance closely for the first month.</li>
</ul>

<h2>Step 5: Train by role, not by feature</h2>
<p>Front desk, clinicians, billers and managers each need a different path through the software. Short, role-based sessions with practice on real workflows beat a long general demo. Name one internal champion who gets extra training and becomes the first point of contact.</p>

<h2>Step 6: Validate, then switch off</h2>
<p>After go-live, spot-check charts, balances and appointments against the old system. Keep read-only access to the old system for as long as your contract and retention obligations require.</p>

<h2>Let someone else do the heavy lifting</h2>
<p>Arrow migrates your patients, charts, documents, balances and schedules for free, and trains your team before go-live. Read about <a href="/switch">free data migration</a> or <a href="/demo">book a walkthrough</a> to plan your switch.</p>
"""),

dict(
slug="cash-pay-clinic-memberships-packages-dispensing",
title="Cash-pay clinic revenue: memberships, packages and in-office dispensing",
seo_title="Cash-pay clinic revenue: memberships, packages, dispensing",
desc="How med spas, functional medicine and direct primary care clinics build recurring revenue with memberships, packages and supplement dispensing, and what to watch out for.",
date="2026-11-27", updated="2026-12-02", tag="Cash-pay", image="med-spa", minutes=8,
related=["dispensing", "crm", "rcm"],
body="""
<p>Cash-pay practices, from med spas and functional medicine to direct primary care and wellness clinics, live and die by predictable revenue. Unlike insurance-based practices, they set their own prices and can design offers around how patients actually want to buy care. Here are the main revenue models, and how to run them without drowning in admin.</p>

<h2>Memberships</h2>
<p>A membership is a recurring monthly or annual fee in exchange for access, a set of included services, discounts, or all three. Direct primary care is built almost entirely on memberships, and many med spas and functional medicine clinics now use them too.</p>
<ul>
<li><b>Why they work:</b> predictable revenue, better retention and more frequent patient contact.</li>
<li><b>Design tips:</b> keep tiers simple, two or three at most. Make the included benefits concrete, like a monthly treatment, a visit or a product credit.</li>
<li><b>Watch for:</b> failed card payments. Automatic retries and a friendly text with a payment link recover most of them.</li>
</ul>

<h2>Packages and series</h2>
<p>Packages bundle a fixed number of treatments, such as a series of laser sessions or IV therapy visits, usually at a discount for paying up front.</p>
<ul>
<li>Track remaining sessions on the patient record so the front desk and the patient always see the same count.</li>
<li>Be clear about expiration and refund policies, and follow your state's rules on prepaid services.</li>
<li>Use the remaining-sessions count to prompt rebooking before the package lapses.</li>
</ul>

<h2>Deposits and no-show protection</h2>
<p>For long or high-value appointments, a deposit at booking reduces no-shows and protects the schedule. Card-on-file policies should be explained at booking and agreed to in writing.</p>

<h2>In-office and virtual dispensing</h2>
<p>Many functional, integrative and wellness practices recommend supplements and other products. Dispensing them directly, either from stock or through a virtual dispensary that ships to the patient, keeps patients on high-quality products and adds a margin to the practice.</p>
<ul>
<li><b>Transparency:</b> tell patients they can buy products elsewhere, and disclose any financial interest. Professional guidelines generally expect this.</li>
<li><b>Protocols:</b> send recommendations as a protocol from the chart, so dosing and duration are documented alongside the visit.</li>
<li><b>Auto-ship:</b> for ongoing protocols, recurring shipments improve adherence and reduce reorder admin.</li>
<li><b>Rules:</b> regulations for dispensing vary by state and by product type. Check with your board and counsel, especially for anything beyond supplements.</li>
</ul>

<h2>Superbills for patients with insurance</h2>
<p>Many cash-pay patients still have insurance. A superbill, an itemized receipt with codes, lets them seek out-of-network reimbursement on their own. Generating it automatically from the visit saves the front desk time and patients appreciate it.</p>

<h2>One checkout for everything</h2>
<p>The admin burden of cash-pay revenue comes from running memberships, packages, retail and deposits in separate tools. When they share one patient record and one checkout, patients pay once, staff see one balance, and reporting shows true revenue per patient. See how <a href="/specialties/med-spa">Arrow works for med spas</a> and <a href="/specialties/functional-medicine">functional medicine</a>, or explore <a href="/platform/dispensing">prescribing and dispensing</a>.</p>
<p class="small muted">This article is general information, not legal or tax advice.</p>
"""),

dict(
slug="agentic-scheduling-ai-agents-book-appointments",
title="Agentic scheduling: how AI agents will book patient appointments",
seo_title="Agentic scheduling: how AI agents book medical appointments",
desc="AI voice agents, chat agents and patients' own AI assistants are starting to book appointments. Here's how agentic scheduling works, and the guardrails practices need.",
date="2026-11-30", updated="2026-12-02", tag="Clinical AI", image="hero", minutes=7,
related=["ai-assistant", "crm"],
body="""
<p>For most practices, scheduling still means phones. Patients call, wait on hold, leave voicemails and play phone tag with the front desk. Online booking helped, but only for the simplest visits. A new approach, agentic scheduling, uses AI agents that can hold a real conversation, understand your scheduling rules and book the right visit on their own.</p>

<h2>What agentic scheduling means</h2>
<p>"Agentic" means the AI doesn't just answer questions. It takes actions within limits you set. In scheduling, that means three kinds of agents:</p>
<ul>
<li><b>Voice agents</b> that answer the practice phone line, around the clock, and can book, move or cancel appointments.</li>
<li><b>Chat and text agents</b> that do the same over SMS, web chat and the patient portal.</li>
<li><b>Patients' own AI assistants.</b> More patients now ask a personal AI assistant to "book me a physical next week." Those assistants need a secure way to request and confirm appointments with your practice.</li>
</ul>

<h2>Why it matters</h2>
<ul>
<li><b>Fewer missed calls.</b> Calls after hours or at lunch are often lost to voicemail. An agent answers every one.</li>
<li><b>Fuller schedules.</b> Agents can offer cancelled slots to patients on a waitlist within minutes.</li>
<li><b>Front desk time back.</b> Staff can focus on the patients in front of them instead of the phone.</li>
</ul>

<h2>The rules an agent needs to follow</h2>
<p>Good scheduling depends on rules your front desk carries in their heads. An agent needs them written down:</p>
<ul>
<li>Visit types, durations and which providers offer each one.</li>
<li>New patient versus established patient rules.</li>
<li>Insurance and eligibility requirements, or deposit rules for cash-pay visits.</li>
<li>Which visits need clinical triage before booking.</li>
<li>Buffers, double-booking limits and provider preferences.</li>
</ul>

<h2>Guardrails practices should insist on</h2>
<ol>
<li><b>Clinical safety first.</b> Agents should recognize urgent symptoms and route the patient to a human or to emergency care, never try to schedule around them.</li>
<li><b>Identity checks.</b> Agents should verify who they're speaking with before discussing or changing appointments.</li>
<li><b>Clear disclosure.</b> Patients should know when they're speaking with an AI and be able to reach a person.</li>
<li><b>Everything on the record.</b> Every call, message and booking should appear on the patient timeline with a transcript or summary.</li>
<li><b>Secure access for outside assistants.</b> A patient's AI assistant should book through an authenticated booking API with limited permissions, not by scraping your website.</li>
<li><b>HIPAA and a BAA.</b> Voice and text agents handle protected health information and must be covered by a BAA.</li>
</ol>

<h2>How to get started</h2>
<p>Start with after-hours calls and simple visit types, review transcripts weekly, and expand the agent's permissions as confidence grows. Read more about <a href="/platform/ai-assistant">Arrow's AI assistant and agentic scheduling</a>, or <a href="/try">see an AI-booked schedule in the demo</a>.</p>
"""),

dict(
slug="hipaa-compliant-patient-texting-reactivation",
title="HIPAA-compliant patient texting and reactivation campaigns",
seo_title="HIPAA-compliant patient texting and reactivation",
desc="How practices can text patients and run reactivation and recall campaigns while respecting HIPAA, consent and messaging rules, with campaign ideas that work.",
date="2026-12-01", updated="2026-12-02", tag="Patient engagement", image="dermatology", minutes=7,
related=["crm", "ai-assistant"],
body="""
<p>Patients would rather text than call, and practices that text well see fewer no-shows, faster payments and more returning patients. But texting also touches privacy and consent rules. This guide covers the basics of compliant patient messaging and the campaigns that tend to work best.</p>

<h2>Know which kind of message you're sending</h2>
<p>Rules differ depending on the purpose of the message, so it helps to sort messages into groups:</p>
<ul>
<li><b>Care and operations:</b> appointment reminders, pre-visit instructions, lab-ready notices, refill updates and balance reminders.</li>
<li><b>Recall:</b> reminders that a patient is due for a follow-up, screening or annual visit.</li>
<li><b>Marketing:</b> promotions, new services, events and offers.</li>
</ul>
<p>Marketing messages generally need clearer, documented consent than care-related messages, and often written authorization if they rely on health information. Get guidance from counsel on how HIPAA and telemarketing and texting laws apply to your specific campaigns.</p>

<h2>Practical rules of thumb</h2>
<ol>
<li><b>Capture consent and keep a record</b> of when and how each patient agreed to texts.</li>
<li><b>Honor opt-outs immediately.</b> "STOP" should work every time, across every tool you use.</li>
<li><b>Keep the minimum necessary information</b> in texts. "Your results are ready in the portal" is safer than the result itself.</li>
<li><b>Use a platform covered by a BAA</b> for any message that includes protected health information.</li>
<li><b>Keep every message on the patient record</b> so the whole team sees the full conversation.</li>
<li><b>Respect quiet hours</b> and the patient's time zone.</li>
</ol>

<h2>Reactivation and recall campaigns that work</h2>
<h3>Overdue annual visits</h3>
<p>Find patients whose last annual visit was more than a year ago and send a short, personal note with a booking link. These tend to perform well because the patient already knows the practice.</p>
<h3>Lapsed treatment plans</h3>
<p>Patients who started a series or protocol and stopped are often one reminder away from returning. Reference the plan, not the diagnosis.</p>
<h3>Cancelled and no-show follow-up</h3>
<p>A same-day text offering a new time recovers many missed visits.</p>
<h3>Waitlist fills</h3>
<p>When a slot opens, offer it to waitlisted patients automatically, first come, first served.</p>
<h3>Balance reminders with a payment link</h3>
<p>A friendly text with a secure link gets balances paid faster than a paper statement.</p>

<h2>Measure what matters</h2>
<ul>
<li>Response and booking rate per campaign.</li>
<li>Opt-out rate, which is an early sign a campaign feels like spam.</li>
<li>Revenue from returning patients.</li>
</ul>

<h2>Put every message in one place</h2>
<p>Compliance gets much easier when texts, calls, portal messages and campaigns live on one patient timeline with consent tracked automatically. See how <a href="/platform/crm">Arrow's patient CRM</a> handles unified messaging and compliant campaigns, or <a href="/try">try the inbox in the demo</a>.</p>
<p class="small muted">This article is general information, not legal advice. Consult qualified counsel about HIPAA, TCPA and state rules for your campaigns.</p>
"""),
dict(
slug="ai-scribe-rollout-plan-for-clinicians",
title="Rolling out an AI scribe: a 30-day plan for your clinicians",
seo_title="AI scribe rollout plan: 30 days to clinician adoption",
desc="Buying an AI scribe is the easy part. A week-by-week plan to get clinicians using it well: pilot group, consent scripts, note review habits, templates and what to measure.",
date="2026-12-04", updated="2026-12-04", tag="Clinical AI", image="primary-care", minutes=7,
related=["ehr", "ai-assistant"],
body="""
<p>Plenty of practices buy an AI scribe and find that, a month later, only one or two clinicians use it. The tool usually isn't the problem. Adoption is. Clinicians have charted the same way for years, and a new habit needs a plan, a little coaching and a reason to stick with it past the first awkward week.</p>
<p>This is a simple 30-day plan for taking an ambient scribe from purchase to everyday use. If you're still choosing a tool, start with our <a href="/blog/ambient-ai-scribe-buyers-guide">AI scribe buyer's guide</a>.</p>

<h2>Before day one: set the ground rules</h2>
<ul>
<li><b>Write down your consent approach.</b> Recording laws vary by state, and some require every person in the room to agree. Decide how consent is asked, where it's documented and what happens when a patient says no. Confirm the details with counsel.</li>
<li><b>Agree that every note is reviewed before signing.</b> The clinician is the author of the record. The scribe drafts, the clinician decides.</li>
<li><b>Check the paperwork.</b> Make sure a Business Associate Agreement covers the scribe, and that you know how long audio and transcripts are kept.</li>
<li><b>Pick a baseline.</b> For two weeks before launch, note how long it takes each pilot clinician to sign notes after visits and how much charting happens after hours. Without a baseline you can't tell whether anything changed.</li>
</ul>

<h2>Week 1: start with a small pilot group</h2>
<p>Choose two or three clinicians with different visit types. Include at least one enthusiast and at least one skeptic, because the skeptic's feedback is the most useful. Give them a short session covering how to start and pause recording, how to review the draft and how to fix common errors.</p>
<p>Give the front desk and clinical staff a one-line consent script, for example: "Dr. Lee uses a tool that listens and writes the first draft of the visit note, so she can focus on you. Is that okay?" Most patients are comfortable when it's explained plainly.</p>

<h2>Week 2: tune templates and review habits</h2>
<ul>
<li>Collect the edits clinicians make most often. Repeated fixes usually point to a template that needs changing, not a scribe that needs replacing.</li>
<li>Set up specialty templates for the most common visit types so the draft lands in the format each clinician expects.</li>
<li>Encourage review right after the visit, while it's fresh, rather than batching notes at the end of the day.</li>
<li>Check that consent is being captured every time, and spot-check a few notes against the visit.</li>
</ul>

<h2>Week 3: connect the note to the rest of the visit</h2>
<p>The biggest time savings come when the draft does more than fill in a text box. Look at what happens after the note is written:</p>
<ul>
<li>Do suggested diagnosis and procedure codes reach the claim without re-typing? Clinicians should confirm codes, not copy them.</li>
<li>Are orders, prescriptions and patient instructions drafted from the same conversation?</li>
<li>Does the after-visit summary go to the patient without a separate step?</li>
</ul>
<p>Every hand-off that still needs copy and paste is a place to simplify before you roll out to everyone.</p>

<h2>Week 4: measure, then expand</h2>
<p>Compare the pilot group against your baseline:</p>
<ul>
<li>Time from end of visit to signed note.</li>
<li>After-hours charting time.</li>
<li>How many edits a typical note needs.</li>
<li>Clinician satisfaction, asked simply: would you keep using it?</li>
</ul>
<p>If the numbers and the feedback are good, roll out to the next group with your pilot clinicians as peer coaches. A colleague's "here's how I use it" persuades more than any vendor demo.</p>

<h2>Common reasons rollouts stall</h2>
<ul>
<li><b>No time to learn.</b> Lighten the schedule slightly for the first few days of each clinician's start.</li>
<li><b>Notes that are too long.</b> Most scribes can be tuned for shorter notes. Ask.</li>
<li><b>Trust issues after one bad draft.</b> Treat errors as feedback to fix templates, and keep review mandatory so mistakes are caught.</li>
<li><b>The scribe lives outside the EHR.</b> If clinicians have to paste notes into another system, the time saved shrinks and so does enthusiasm.</li>
</ul>

<h2>See it in practice</h2>
<p>Arrow AI's ambient scribe drafts the note inside the chart and suggests codes that carry through to the claim after the clinician confirms them. <a href="/try">Record a sample visit in the interactive demo</a> or read about the <a href="/platform/ehr">AI EHR</a>.</p>
<p class="small muted">This article is general information, not legal advice. Confirm recording-consent requirements for your state with qualified counsel.</p>
"""),

dict(
slug="how-to-write-a-claim-denial-appeal",
title="How to write a claim denial appeal that gets paid",
seo_title="How to write a claim denial appeal letter that gets paid",
desc="A step-by-step guide to appealing denied claims: reading the denial, choosing between a corrected claim and an appeal, what to attach, deadlines, and a simple letter structure.",
date="2026-12-04", updated="2026-12-04", tag="Revenue cycle", image="internal-medicine", minutes=8,
related=["rcm", "ehr"],
body="""
<p>Many practices write off denied claims that could have been paid, simply because appealing feels slow and uncertain. It doesn't have to be. Most successful appeals follow the same pattern: understand exactly why the claim was denied, answer that reason directly, attach the proof and send it before the deadline.</p>
<p>Prevention matters more than appeals, so pair this guide with our <a href="/blog/reduce-claim-denials-checklist">checklist to reduce claim denials</a>. For the denials that still happen, here's how to work them.</p>

<h2>Step 1: read the denial carefully</h2>
<p>The remittance advice or denial letter includes reason codes. Claim adjustment reason codes (CARCs) explain why the claim or line was adjusted, and remittance advice remark codes (RARCs) add detail. Read both. "Not medically necessary," "missing information" and "non-covered service" each need a different response.</p>
<p>Also check whether the denial is for the whole claim or a single line, and which payer policy the denial cites, if any.</p>

<h2>Step 2: corrected claim, reconsideration or formal appeal?</h2>
<ul>
<li><b>Corrected claim:</b> if the denial came from your own error, such as a wrong modifier, an invalid code or a typo in the member ID, fix it and resubmit as a corrected claim. This is usually faster than an appeal.</li>
<li><b>Reconsideration or reopening:</b> many payers offer an informal review for simple issues, sometimes by phone or portal.</li>
<li><b>Formal appeal:</b> when you believe the claim was correct and the payer got it wrong, especially for medical necessity, authorization or coverage disputes.</li>
</ul>

<h2>Step 3: check the deadline</h2>
<p>Every payer sets its own appeal window, and missing it usually ends the conversation. Medicare's first level of appeal, a redetermination, generally must be filed within 120 days of receiving the initial determination. Commercial payers set their own limits in their provider manuals and contracts. Log the deadline the day the denial arrives.</p>

<h2>Step 4: gather the evidence</h2>
<p>Attach what directly answers the denial reason, and nothing that distracts from it:</p>
<ul>
<li>The signed visit note and any procedure notes.</li>
<li>The prior authorization number and approval, if one was required.</li>
<li>Relevant test results, imaging reports or prior treatment history that show medical necessity.</li>
<li>The payer's own coverage policy, with the criteria your patient meets highlighted.</li>
<li>Eligibility verification from the date of service, for coverage denials.</li>
</ul>

<h2>Step 5: write a short, specific letter</h2>
<p>Appeal letters work best when they're brief and easy to check. A simple structure:</p>
<ol>
<li><b>Header:</b> patient name, member ID, claim number, date of service, billed codes and the denial reason code.</li>
<li><b>Request:</b> one sentence asking the payer to overturn the denial and pay the claim.</li>
<li><b>Why the claim is correct:</b> two or three short paragraphs that answer the specific denial reason, quoting the payer's policy criteria where possible.</li>
<li><b>Evidence list:</b> what's attached and which page supports each point.</li>
<li><b>Contact:</b> who to call with questions.</li>
</ol>
<p>Avoid generic letters. A reviewer who sees their own policy language matched to your documentation can approve quickly.</p>

<h2>Step 6: track it, and learn from it</h2>
<ul>
<li>Keep a log of every appeal with the date sent, the deadline for a response and the outcome.</li>
<li>Follow up when the payer's response window passes.</li>
<li>If the first level fails, check whether a second level is worth it. Many payers have several levels of review.</li>
<li>Review appeal outcomes monthly. If the same denial keeps coming back, fix the cause upstream, whether that's at the front desk, in documentation or in coding.</li>
</ul>

<h2>Make appeals part of the workflow</h2>
<p>Appeals are easier when the note, the authorization and the claim already live in one place. In Arrow AI, denials are sorted by reason and come back with the note attached and a drafted appeal for your biller to review and edit. See the <a href="/platform/rcm">revenue cycle</a> or <a href="/try">open the claims screen in the demo</a>.</p>
<p class="small muted">This article is general information, not legal, coding or billing advice. Check each payer's manual for its appeal process and deadlines.</p>
"""),

dict(
slug="prior-authorization-workflow-small-practice",
title="Prior authorization: a workflow that keeps care moving",
seo_title="Prior authorization workflow for small medical practices",
desc="How small practices can organize prior authorizations: knowing what needs one, building the request from the chart, tracking status, handling denials and what the new federal rules change.",
date="2026-12-04", updated="2026-12-04", tag="Revenue cycle", image="family-medicine", minutes=8,
related=["rcm", "ehr"],
body="""
<p>Prior authorization is one of the most common complaints in independent practice. Requests stall in fax queues, patients wait for care, and a missed authorization turns into a denied claim weeks later. You can't remove prior auth, but you can make it predictable with a clear workflow and one owner.</p>

<h2>Know what needs authorization</h2>
<p>Most of the pain starts with not knowing a request was needed. Keep a short, living list for your top payers:</p>
<ul>
<li>Procedures, imaging and tests that commonly require authorization in your specialty.</li>
<li>Specialty and high-cost medications.</li>
<li>Durable medical equipment and therapy visits beyond a set number.</li>
<li>How each payer accepts requests: portal, electronic submission, phone or fax.</li>
</ul>
<p>Payers update their lists often, so review them at least quarterly and whenever a payer sends a policy update.</p>

<h2>Catch it at ordering, not at billing</h2>
<p>The best moment to start an authorization is when the order is placed. Build the check into scheduling and ordering so that anything on your list is flagged before the patient leaves, and the visit or procedure isn't booked until the request is in motion.</p>

<h2>Build the request from the chart</h2>
<p>Payers decide based on documentation. A strong request includes:</p>
<ul>
<li>Diagnosis codes and the requested procedure or medication codes.</li>
<li>The clinical history that meets the payer's criteria: symptoms, duration, prior treatments tried and why they failed.</li>
<li>Relevant results, imaging and specialist notes.</li>
<li>The ordering provider's details and the planned date of service.</li>
</ul>
<p>Pull this from the visit note rather than retyping it. If the note doesn't contain the details the payer asks for, that's a documentation gap to fix in your templates.</p>

<h2>Track every request in one place</h2>
<p>A spreadsheet beats sticky notes, and a queue in your practice software beats a spreadsheet. For each request, track:</p>
<ul>
<li>Patient, payer, service and the date submitted.</li>
<li>Status: submitted, pending, more information requested, approved or denied.</li>
<li>The authorization number, the approved units or visits, and the expiration date.</li>
<li>Who owns the next step.</li>
</ul>
<p>Check pending requests daily, and set a reminder before approvals expire so ongoing care isn't interrupted.</p>

<h2>When a request is denied</h2>
<ol>
<li>Read the reason. A request is often denied because information was missing, not because the care isn't covered.</li>
<li>Ask for a peer-to-peer review when the decision is clinical. A short call between your clinician and the payer's reviewer can resolve it.</li>
<li>Resubmit with the missing documentation, or file an appeal within the payer's deadline.</li>
<li>Tell the patient what's happening and what their options are, including paying out of pocket or an alternative treatment.</li>
</ol>

<h2>What the new federal rules change</h2>
<p>The CMS Interoperability and Prior Authorization Final Rule (CMS-0057-F) applies to Medicare Advantage plans, Medicaid and CHIP programs and plans on the federal exchanges. Starting in 2026, those payers must generally decide urgent requests within 72 hours and standard requests within seven calendar days, and give a specific reason when they deny. Electronic prior authorization APIs follow in 2027. Commercial employer plans aren't covered by this rule, and some states have their own prior authorization laws, so check what applies to each payer you work with.</p>

<h2>Give it an owner</h2>
<p>Prior auth works best when one person owns the queue, with a backup. Clinicians document and order, the owner submits and follows up, and the front desk knows not to schedule until there's an approval. Arrow AI drafts prior auth requests from the chart, so the clinical details payers ask for come straight from the note. See the <a href="/platform/rcm">revenue cycle</a> and <a href="/platform/ehr">AI EHR</a>.</p>
<p class="small muted">This article is general information, not legal or billing advice. Rules and payer requirements change, so confirm current requirements with each payer.</p>
"""),

dict(
slug="reduce-patient-no-shows-playbook",
title="How to reduce patient no-shows: a practical playbook",
seo_title="How to reduce patient no-shows: a practice playbook",
desc="Practical ways to cut no-shows and late cancellations: smarter reminders, easy rescheduling, waitlists, deposits for long visits and a fair policy patients understand.",
date="2026-12-04", updated="2026-12-04", tag="Patient engagement", image="dermatology", minutes=7,
related=["crm", "ai-assistant"],
body="""
<p>Every empty slot is lost revenue and a patient who didn't get care. No-shows are rarely about patients not caring. More often they forgot, couldn't get through on the phone to reschedule, or booked so far ahead that life got in the way. That means most no-shows can be reduced with better systems, not stricter rules.</p>

<h2>Start by measuring</h2>
<p>Pull your no-show and late-cancellation rates for the last three months, then break them down by visit type, provider, day of the week, how far ahead the visit was booked, and new versus established patients. The pattern usually tells you where to focus. Long-lead appointments and first visits are common trouble spots.</p>

<h2>Send reminders people actually read</h2>
<ul>
<li><b>Use text first.</b> Most patients read texts quickly. Keep email and calls as backups for patients who prefer them.</li>
<li><b>Time them well.</b> A reminder a few days ahead gives time to reschedule, and one the day before catches the forgetful.</li>
<li><b>Ask for a reply.</b> "Reply C to confirm or R to reschedule" turns a reminder into a two-way conversation and tells you who's at risk.</li>
<li><b>Include what matters:</b> date, time, location, parking, what to bring and any prep instructions.</li>
</ul>
<p>Keep reminders free of clinical details beyond what's needed. Our guide to <a href="/blog/hipaa-compliant-patient-texting-reactivation">HIPAA-compliant patient texting</a> covers consent and content.</p>

<h2>Make rescheduling easier than not showing up</h2>
<p>Patients who can't make it often skip the appointment because cancelling feels like a hassle. Let them reschedule from the reminder itself, by link or by reply, and answer the phone after hours with an AI agent that can move appointments. A rescheduled visit is far better than an empty slot.</p>

<h2>Fill the gaps you can't prevent</h2>
<ul>
<li>Keep a waitlist for each provider and visit type.</li>
<li>When a slot opens, offer it to waitlisted patients by text automatically.</li>
<li>For providers with chronic no-show patterns, consider a limited number of strategic double-bookings for short visits.</li>
</ul>

<h2>Use deposits where they make sense</h2>
<p>For long or high-value appointments, such as procedures, cosmetic treatments or extended new-patient visits, a deposit at booking or a card on file with a clear late-cancellation policy reduces no-shows. Explain the policy when booking, get the patient's agreement in writing, and apply it consistently. Check payer contracts and state rules before charging fees to insured patients.</p>

<h2>Lower the barriers</h2>
<ul>
<li>Offer telehealth for visits that don't need an exam.</li>
<li>Book follow-ups closer in, or schedule recall reminders instead of booking months ahead.</li>
<li>Send intake forms before the visit so the first appointment feels easier.</li>
<li>Ask patients who no-show why, kindly. Transport, childcare and work schedules are common reasons, and some have practical fixes.</li>
</ul>

<h2>Have a policy, and lead with kindness</h2>
<p>A written no-show policy sets expectations. Apply it fairly, follow up after every missed visit with an easy way to rebook, and reserve stricter steps for repeated patterns. Patients who feel welcomed back usually come back.</p>

<h2>Put it on autopilot</h2>
<p>Arrow AI sends automatic reminders, keeps waitlists, and its voice and chat agents book, move and fill appointments around the clock, with every message on the same patient timeline. See the <a href="/platform/crm">patient CRM</a> and <a href="/platform/ai-assistant">AI assistant</a>, or <a href="/try">try the schedule in the demo</a>.</p>
"""),

dict(
slug="questions-to-ask-before-signing-an-ehr-contract",
title="Questions to ask before you sign an EHR contract",
seo_title="EHR contract questions to ask before you sign",
desc="Before you sign with a new EHR or practice platform, ask about data export, term and renewal, true total cost, the BAA, uptime, support, migration and what happens when you leave.",
date="2026-12-04", updated="2026-12-04", tag="Switching", image="manager", minutes=8,
related=["ehr", "rcm", "ops-finance"],
body="""
<p>The demo shows you what software does. The contract decides what it costs, how long you're committed and whether you can take your data with you. Practices that feel stuck with their current system usually signed a contract that made leaving hard. These are the questions to ask before you sign, so the next switch, if there ever is one, is on your terms.</p>

<h2>Your data</h2>
<ul>
<li><b>Can we export all of our data, at any time, at no extra cost?</b> Ask what's included: demographics, notes, documents, results, balances, appointments and messages.</li>
<li><b>In what format?</b> Structured formats such as CSV or standards-based exports are far more useful than thousands of PDFs.</li>
<li><b>Is there a full export when we leave?</b> Certified EHRs must support exporting a patient's electronic health information, and federal information blocking rules limit unreasonable barriers. Get the export process for the whole practice in writing anyway.</li>
<li><b>How long do we keep read-only access after cancelling?</b> You'll need old records for audits, records requests and claims still in flight.</li>
</ul>

<h2>Term, renewal and exit</h2>
<ul>
<li>How long is the initial term, and does it renew automatically?</li>
<li>How much notice is needed to cancel, and is there an early termination fee?</li>
<li>Can prices rise at renewal, and by how much?</li>
<li>What happens to the contract if the vendor is acquired or discontinues the product?</li>
</ul>

<h2>The real total cost</h2>
<p>Subscription price is only part of it. Ask for a written quote that includes:</p>
<ul>
<li>Per-provider, per-location or per-user fees, and who counts as a user.</li>
<li>Implementation, training and data migration fees.</li>
<li>Add-ons you'll need: e-prescribing, patient messaging, telehealth, AI features, payments, reporting.</li>
<li>Usage-based charges, such as text messages, phone minutes, claims or payment processing.</li>
<li>Interface fees for labs, imaging or other systems.</li>
<li>Percentage-of-collections fees if billing services are bundled.</li>
</ul>
<p>Then add the cost of the other tools you'll still need alongside it. Our guide on <a href="/blog/how-many-software-tools-does-a-medical-practice-need">how many software tools a practice really needs</a> can help you count.</p>

<h2>Privacy and security</h2>
<ul>
<li>Will you sign a Business Associate Agreement before we add any patient data?</li>
<li>How is data encrypted, and where is it hosted?</li>
<li>How do you handle access controls, audit logs and two-factor sign-in?</li>
<li>How and when will you notify us of a security incident?</li>
<li>For AI features: is patient data used to train models, and how long are audio and transcripts kept?</li>
</ul>

<h2>Reliability and support</h2>
<ul>
<li>Is there an uptime commitment, and what happens if it's missed?</li>
<li>How do we reach support, during which hours, and how fast do they respond?</li>
<li>Is training included for new staff after go-live?</li>
<li>How are new features and changes announced?</li>
</ul>

<h2>Migration and go-live</h2>
<ul>
<li>Who moves our data, what's included and what does it cost?</li>
<li>Can we check a trial import before go-live?</li>
<li>Who trains our team, and how?</li>
</ul>
<p>Our <a href="/blog/switching-ehr-data-migration-plan">EHR data migration plan</a> walks through the switch itself.</p>

<h2>Get it in writing</h2>
<p>Promises made in a sales call only count if they're in the agreement. Ask for the contract, the BAA and the pricing in writing before you commit, and have counsel review anything unusual. At Arrow AI, a BAA is signed with every workspace before patient data is added, and data migration and training are free. See <a href="/pricing">pricing</a> and <a href="/switch">how switching works</a>.</p>
<p class="small muted">This article is general information, not legal advice. Have qualified counsel review software agreements before you sign.</p>
"""),

dict(
slug="collect-patient-balances-without-awkward-conversations",
title="Collecting patient balances without awkward conversations",
seo_title="How to collect patient balances: a practice guide",
desc="As deductibles rise, patient balances are a bigger share of revenue. How to estimate costs up front, collect at the visit, send text-to-pay links, offer payment plans and stay friendly.",
date="2026-12-04", updated="2026-12-04", tag="Revenue cycle", image="med-spa", minutes=7,
related=["rcm", "crm"],
body="""
<p>With high-deductible plans now common, a growing share of what practices earn comes directly from patients, not insurers. Patient balances are also the hardest money to collect. Paper statements get ignored, phone calls feel uncomfortable, and every month a balance sits, the chance of collecting it drops. The fix is to make paying easy, clear and early.</p>

<h2>Set expectations before the visit</h2>
<ul>
<li><b>Verify eligibility and benefits</b> before every visit so you know the copay, the remaining deductible and the coinsurance.</li>
<li><b>Give an estimate.</b> Patients are much more likely to pay a bill they expected. For uninsured and self-pay patients, the No Surprises Act requires a good faith estimate for scheduled services.</li>
<li><b>Share your financial policy</b> at booking and on intake forms, in plain language.</li>
</ul>

<h2>Collect at the visit</h2>
<p>The easiest balance to collect is the one paid at check-in or check-out. Collect copays and known balances while the patient is there, and ask whether they'd like to keep a card on file for what insurance doesn't cover. Train the front desk with a short script so it feels routine, not awkward: "Your copay today is $40, and there's a $65 balance from your last visit. Would you like to take care of both now?"</p>

<h2>Bill clearly and quickly after insurance pays</h2>
<ul>
<li>Send the patient's bill soon after the insurer's payment posts, while the visit is still fresh.</li>
<li>Show what was billed, what insurance paid and why the patient owes the rest.</li>
<li>Lead with a text that includes a secure payment link, and keep email and paper as backups.</li>
<li>Make the link work on a phone with no login, and accept cards and digital wallets.</li>
</ul>

<h2>Offer payment plans</h2>
<p>A patient who can't pay $600 today may happily pay $100 a month. Offer simple plans with automatic payments, written terms and no surprises. A plan that's actually paid beats a balance that's sent to collections.</p>

<h2>Follow up in a friendly sequence</h2>
<ol>
<li>First bill by text with a payment link.</li>
<li>A friendly reminder after a couple of weeks.</li>
<li>A personal message offering a payment plan.</li>
<li>A phone call from someone who can answer billing questions.</li>
<li>Only then, a final notice and your collections policy, applied consistently.</li>
</ol>
<p>Keep billing messages free of clinical detail, and honor any patient's opt-out from texts.</p>

<h2>Watch the numbers</h2>
<ul>
<li><b>Point-of-service collection rate:</b> how much is collected at the visit.</li>
<li><b>Patient balance collection rate:</b> how much of what patients owe is ever collected.</li>
<li><b>Patient A/R by age:</b> balances over 90 days need attention.</li>
</ul>

<h2>One balance, one place</h2>
<p>Collections get easier when the front desk, the biller and the patient all see the same balance. Arrow AI keeps claims, patient balances, payment links, cards on file and payment plans on one patient record, and balance reminders go out by text from the same inbox your team already uses. See the <a href="/platform/rcm">revenue cycle</a> and the <a href="/platform/crm">patient CRM</a>.</p>
<p class="small muted">This article is general information, not legal or financial advice. Check federal and state rules, and your payer contracts, before changing billing or collection policies.</p>
"""),

dict(
slug="practice-owner-monthly-dashboard-kpis",
title="The practice owner's monthly dashboard: 10 numbers to watch",
seo_title="Medical practice KPIs: 10 numbers owners should track",
desc="The ten numbers that tell a practice owner how the business is really doing, from visits and collections to denials, no-shows, A/R and overhead, and how to review them each month.",
date="2026-12-04", updated="2026-12-04", tag="Practice operations", image="manager", minutes=7,
related=["ops-finance", "rcm", "ai-assistant"],
body="""
<p>Most practice owners know how busy they feel. Fewer know, month to month, how the business is actually doing. That's usually not for lack of interest. The numbers live in the EHR, the billing system, the bank and a spreadsheet, and pulling them together takes hours nobody has. A short, consistent dashboard fixes that.</p>
<p>Here are ten numbers worth reviewing every month. You don't need all of them on day one. Start with five, and add the rest as the habit sticks.</p>

<h2>Volume and access</h2>
<h3>1. Visits per provider per day</h3>
<p>The simplest measure of capacity. Track it by provider and visit type, and watch for drift.</p>
<h3>2. New patients</h3>
<p>New patients per month, and where they came from. A practice that stops adding new patients slowly shrinks.</p>
<h3>3. No-show and late-cancellation rate</h3>
<p>Empty slots are revenue you can't recover. See our <a href="/blog/reduce-patient-no-shows-playbook">no-show playbook</a> for ways to bring this down.</p>
<h3>4. Time to next available appointment</h3>
<p>If patients wait weeks for a visit, some go elsewhere. It's also an early sign you're ready to add a provider.</p>

<h2>Revenue cycle</h2>
<h3>5. Net collection rate</h3>
<p>What you collected as a share of what you were contractually owed after adjustments. It shows how much of the money you earned actually arrives.</p>
<h3>6. Days in accounts receivable</h3>
<p>How long, on average, it takes to get paid. Rising days in A/R often signal a billing backlog or a payer problem.</p>
<h3>7. Denial rate and clean claim rate</h3>
<p>The share of claims denied, and the share accepted on first pass. Break denials down by reason so you know where to fix them. Our <a href="/blog/reduce-claim-denials-checklist">denials checklist</a> covers the usual culprits.</p>
<h3>8. Patient balances collected</h3>
<p>How much of what patients owe gets collected, and how much is collected at the visit. See our guide to <a href="/blog/collect-patient-balances-without-awkward-conversations">collecting patient balances</a>.</p>

<h2>The business</h2>
<h3>9. Overhead ratio</h3>
<p>Operating expenses as a share of collections, with the biggest lines broken out: staff, rent, supplies and software. Watch the trend more than any single month.</p>
<h3>10. Revenue per visit and per provider</h3>
<p>Collections divided by visits, and by provider. For cash-pay clinics, include memberships, packages and product sales so you see the full picture of what each patient relationship is worth.</p>

<h2>How to run the monthly review</h2>
<ol>
<li><b>Same day, same format.</b> Pick a day early in the month and look at the same numbers in the same order every time.</li>
<li><b>Compare to trend, not perfection.</b> Look at this month against the last six to twelve. Benchmarks vary widely by specialty and payer mix.</li>
<li><b>Pick one or two actions.</b> A dashboard is only useful if it changes something. Choose the number that worries you most and assign an owner to it.</li>
<li><b>Share it with the team.</b> Front desk, billing and clinicians each move different numbers. Showing them the results builds ownership.</li>
</ol>

<h2>Stop building it by hand</h2>
<p>When charting, billing, messaging and spending live in one system, the dashboard builds itself. Arrow AI shows a live P&L by provider and location, and its AI assistant answers plain-language questions across patients, schedule, claims, payments and spend, like "which visit types had the most denials last month?" See <a href="/platform/ops-finance">operations and finance</a> or <a href="/try">open the owner view in the demo</a>.</p>
"""),
]
