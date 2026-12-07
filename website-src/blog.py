"""Blog posts for the Arrow marketing site.
Each post: slug, title, seo_title, desc, date (ISO), updated, tag, image (slug from images.txt), minutes, related (category slugs), body (HTML).
Bodies are plain HTML with h2/h3/p/ul/ol so the generator can build a table of contents from the h2s.
"""

POSTS = [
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
]
