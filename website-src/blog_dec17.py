"""Blog posts added December 17, 2026: what an EHR includes versus what it bills on top, and how AI-native EHR pricing works.
Same shape as blog.POSTS. Each post opens with a short answer and ends with an FAQ block (picked up as FAQPage schema).
Arrow's prices and limits here must match the pricing page (build.py pricing section and its FAQ): $249 per clinician per month,
billing (RCM) add-on priced on request, voice AI billed by usage in credits, card processing per transaction through Stripe,
and the honest list of what isn't connected yet. Update these posts whenever pricing changes. No competitor is named."""

POSTS = [
dict(
slug="ehr-included-features-vs-paid-add-ons",
title="What's included in an EHR, and what's a paid add-on",
seo_title="EHR add-on fees: what's included vs. what costs extra",
desc="The headline price of an EHR rarely covers e-prescribing, texting, the AI scribe, claims or setup. Here's where the extra charges hide, and exactly what Arrow's $249 includes.",
date="2026-12-17", updated="2026-12-17", tag="Switching", minutes=8,
related=["ehr", "rcm", "finance"],
body="""
<p>Most EHR price pages show one number per provider per month. The invoice a few months later usually shows several. E-prescribing is billed per prescriber, text reminders are metered, the AI scribe is its own subscription, and the clearinghouse sends a separate bill. None of it is hidden, exactly. It just isn't on the page you compared.</p>
<p>This guide lists the charges that most often sit outside the seat price, explains how each one is usually billed, and then shows exactly what Arrow includes and what it charges for separately, so you can compare a quote line by line.</p>

<h2>The short answer</h2>
<ul>
<li><b>The seat price is a starting point.</b> The usual extras are e-prescribing and controlled substances, the AI scribe, text messages and reminders, claims and clearinghouse fees, phone and voice AI, setup and migration, and card processing.</li>
<li><b>Most extras scale with something you don't control,</b> such as the number of prescribers, messages, claims or call minutes. That makes them easy to miss in a demo and hard to forecast.</li>
<li><b>Arrow is $249 per clinician, per month.</b> The EHR, ambient scribe, patient CRM and texting, online booking, prescribing, finance and the text and chat AI agents are all in that price, with free data migration and onboarding.</li>
<li><b>Arrow charges separately for three things:</b> the billing (revenue cycle) add-on, priced on request; voice AI that answers and places phone calls, billed by usage; and card processing, billed per transaction through Stripe.</li>
</ul>

<h2>The add-ons that show up after the demo</h2>
<h3>E-prescribing and controlled substances</h3>
<p>Sending prescriptions electronically is often priced per prescribing clinician, per month, and prescribing controlled substances (EPCS) can be a second charge on top, sometimes with a setup fee and an identity-proofing step for each prescriber. A practice with several prescribers can pay more for e-prescribing than it expected to pay for the whole EHR.</p>
<h3>The AI scribe</h3>
<p>Ambient AI scribes became a standard expectation in 2026, but many systems still sell them as a separate subscription per clinician, or include a capped number of notes and charge beyond it. Ask whether the scribe price covers every visit type, every clinician and every note, or only some of them.</p>
<h3>Text messages and reminders</h3>
<p>Appointment reminders and two-way texting are frequently metered: a monthly allowance by plan tier, then a charge per message or per batch. Reminders, recalls and reactivation campaigns can add up quickly in a busy practice, which is exactly when the meter matters.</p>
<h3>Claims and the clearinghouse</h3>
<p>Claims can carry two charges that look like one: the billing module inside the EHR, and the clearinghouse that actually moves claims, remittances (ERAs) and eligibility checks. The clearinghouse may bill per claim, per remittance, per eligibility check, or as its own account. Outsourced billing is usually a percentage of collections on top of that.</p>
<h3>Phones and the AI receptionist</h3>
<p>Phone lines, call recording and AI voice agents are usually priced by line, by minute or by credits. Voice AI genuinely costs more to run than text, so usage pricing is fair, but you should know the rate and what happens at the end of the allowance.</p>
<h3>Setup, migration, training and support</h3>
<p>One-time fees for implementation, data migration and training are common, and some vendors sell faster or dedicated support as a higher tier. Ask for the total first-year cost, not just the monthly price.</p>
<h3>Card processing</h3>
<p>Collecting copays and balances by card always carries a processing fee, a percentage plus a fixed amount per transaction. That's normal. What to check is whether the rate is disclosed, and whether you can see each fee next to the payment it came from.</p>

<h2>What Arrow's $249 includes</h2>
<p>Arrow is one plan: $249 per clinician, per month, from a solo clinician to every location of a multi-site group. A clinician is anyone who sees patients and signs notes. Every part of the system works on the same patient record, and the price is the same whether you have one location or ten.</p>
<div class="ptable"><table>
<thead><tr><th scope="col">What you need</th><th scope="col">In Arrow</th></tr></thead>
<tbody>
<tr><td>EHR and charting, templates for each specialty</td><td>Included</td></tr>
<tr><td>Ambient AI scribe, on every visit</td><td>Included</td></tr>
<tr><td>AI coding suggestions on the note</td><td>Included</td></tr>
<tr><td>Ask Anna, the AI assistant across the practice</td><td>Included</td></tr>
<tr><td>Text and chat AI agents that answer and book</td><td>Included</td></tr>
<tr><td>Patient CRM, shared inbox and two-way texting</td><td>Included</td></tr>
<tr><td>Reminders, recalls and campaigns</td><td>Included</td></tr>
<tr><td>Online booking, intake and patient links</td><td>Included</td></tr>
<tr><td>Video visits</td><td>Included</td></tr>
<tr><td>Prescribing and in-office dispensing</td><td>Included</td></tr>
<tr><td>Finance: bills, spend, payroll view and reports</td><td>Included</td></tr>
<tr><td>Multi-location schedules and reporting</td><td>Included, no cap on sites</td></tr>
<tr><td>Data migration</td><td>Free</td></tr>
<tr><td>Onboarding and training for every role</td><td>Free</td></tr>
<tr><td>Signed BAA</td><td>Included with every workspace</td></tr>
<tr><td>Setup fee</td><td>None</td></tr>
</tbody></table></div>
<p>The full list is on the <a href="/pricing">pricing page</a> and the <a href="/features">features page</a>.</p>

<h2>What Arrow charges for separately</h2>
<p>There are three, and they're on the pricing page rather than in the fine print:</p>
<ol>
<li><b>Billing and revenue cycle management,</b> an optional add-on priced on request. It covers claims, denials and remittances. Practices that are cash-pay, or that keep their own billing service, don't need it. See <a href="/platform/rcm">Arrow's revenue cycle</a>.</li>
<li><b>Voice AI,</b> billed by usage in credits. This is Anna, the agent that answers and places phone calls. The text and chat agents are not metered. See <a href="/platform/ai-receptionist">the AI receptionist</a>.</li>
<li><b>Card processing,</b> billed per transaction through Stripe, the same way any card payment is. See <a href="/platform/payments">patient payments</a>.</li>
</ol>

<h2>What isn't connected yet</h2>
<p>A price is only useful if you know what it buys today. Arrow's calls, texts and voice agent run on real phone lines. Claims, eligibility, e-prescribing and bank feeds are built into Arrow, but aren't yet connected to a real clearinghouse, the Surescripts network or banks. Prescriptions are written in the chart with allergy and interaction checks, and sending them to pharmacies over Surescripts, including controlled substances, is coming soon. There are no lab interfaces such as Quest or Labcorp, no accounting sync and no FHIR API yet. The <a href="/integrations">integrations page</a> lists what's built and what's planned, and we'll keep this post current as each one connects.</p>

<h2>How to read any EHR quote</h2>
<ol>
<li><b>Price your real practice, not a sample one.</b> Count clinicians, prescribers, locations, monthly texts, claims and call minutes, and ask for the total.</li>
<li><b>Ask for every line item in writing,</b> including anything billed per prescriber, per message, per claim, per minute or per location.</li>
<li><b>Ask what's capped.</b> Scribe notes, texts, storage and users are the common ones. Find out what happens at the cap.</li>
<li><b>Add the one-time costs,</b> such as setup, migration, training and any early-termination terms.</li>
<li><b>Ask what's live today</b> versus on the roadmap, for each feature you're paying for.</li>
<li><b>Compare the first-year total,</b> then the second year, since some discounts end. Our <a href="/blog/questions-to-ask-before-signing-an-ehr-contract">contract questions guide</a> covers the rest, and the <a href="/roi">ROI calculator</a> adds up what your current stack costs.</li>
</ol>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What does an EHR usually charge extra for?</summary><p>The most common extras are e-prescribing and controlled-substance prescribing, the AI scribe, text messages and reminders, claims and clearinghouse fees, phone lines and voice AI, setup and migration, premium support and card processing. Many of them are billed per prescriber, per message, per claim or per minute.</p></details>
<details><summary>Is the AI scribe included in Arrow's price?</summary><p>Yes. The ambient scribe, AI coding suggestions, the Ask Anna assistant and the text and chat agents are part of the $249 per clinician, per month. Only voice AI, which answers and places phone calls, is billed by usage.</p></details>
<details><summary>Does Arrow charge for text messages?</summary><p>No. Two-way texting, reminders, recalls and campaigns are part of the patient CRM in the $249 plan. Beyond the plan, the only charges are the optional billing add-on, voice AI credits and card processing.</p></details>
<details><summary>Are there setup or migration fees with Arrow?</summary><p>No. There are no setup, migration or onboarding fees. Arrow's team exports your patients, charts, documents, balances and appointments from your current systems and imports them before go-live at no charge.</p></details>
<details><summary>Does adding a location cost more?</summary><p>No. Arrow is $249 per clinician, per month whether you have one site or many, with no cap. Every location shares one patient record, inbox and set of numbers.</p></details>
</div>
"""),

dict(
slug="ai-native-ehr-pricing-models-explained",
title="AI-native EHR pricing, explained: seats, usage and what decides your bill",
seo_title="AI-native EHR pricing models explained (2026)",
desc="AI-native EHRs are priced per seat, per patient, by usage or as a share of collections. How each model works, which line items move the total, and how Arrow prices.",
date="2026-12-17", updated="2026-12-17", tag="Switching", minutes=8,
related=["ehr", "ai-assistant", "finance"],
body="""
<p>A new group of EHRs was built with AI at the center: the note drafts itself during the visit, an agent answers the phone, and an assistant can tell you which claims are stuck. The software is different, and so is the pricing. Some of it is familiar per-seat pricing. Some of it is metered, because AI that talks on the phone or reads every chart costs real money to run.</p>
<p>This guide explains the pricing models you'll meet, the line items that actually decide the total, and how to compare two quotes fairly. It ends with how Arrow prices, with worked examples.</p>

<h2>The short answer</h2>
<p>AI-native EHRs are priced in four main ways: per seat (per clinician or user), per patient, as a percentage of collections, or as tiered plans with usage meters on top. The seat or base price rarely decides the bill on its own. Voice AI minutes, per-prescriber e-prescribing, message allowances, the clearinghouse and one-time setup move the total more. Arrow is $249 per clinician, per month, with the scribe and text and chat AI included, voice AI billed by usage, and billing as an optional add-on.</p>

<h2>Four ways AI-native EHRs are priced</h2>
<h3>Per seat</h3>
<p>A fixed price per clinician or per user, per month. It's the easiest model to forecast and to compare. The questions are who counts as a seat (every staff member, or only clinicians who sign notes) and whether different roles have different seat prices.</p>
<h3>Per patient</h3>
<p>A price per active patient, or per patient per month. It can suit a low-volume or membership practice, and it gets expensive as the panel grows. Ask how an active patient is defined: anyone seen this year, anyone with a message, or anyone in the database.</p>
<h3>Percentage of collections</h3>
<p>A share of what the practice collects, common when billing services are bundled with the software. It aligns the vendor with getting claims paid, but it grows with your revenue whether or not the work does. Run the math: at $600,000 a year in collections per clinician, each 1 percent is $6,000 a year, about $500 a month per clinician.</p>
<h3>Tiers plus meters</h3>
<p>Good, better and best plans with features unlocked at each tier, plus usage charges for things like voice minutes or messages. These look cheap at the bottom tier. Check which tier has the features you actually need, and what the meters cost at your volume.</p>

<h2>Where the AI shows up on the bill</h2>
<ul>
<li><b>The AI scribe.</b> Some vendors include it in the seat, some sell it per clinician, and some cap the number of notes. Check this line first, because it's the AI feature clinicians use every day.</li>
<li><b>Voice AI.</b> An agent that answers and places calls is usually billed by the minute or in credits. It's fair to meter it, since every call costs the vendor to run. Ask for the rate and what happens past the allowance.</li>
<li><b>Text and chat agents.</b> These are sometimes included and sometimes metered per conversation.</li>
<li><b>Coding and billing AI.</b> This is often part of a billing add-on, or bundled into a percentage of collections.</li>
<li><b>The assistant.</b> Asking questions across your schedule, charts, claims and spend is sometimes sold as a premium tier.</li>
</ul>

<h2>The line items that decide the total</h2>
<ol>
<li><b>Voice minutes or credits</b> matter if you plan to let AI answer the phone. Estimate calls per day times the average call length.</li>
<li><b>E-prescribing and controlled substances</b> are often billed per prescriber, per month, sometimes with setup fees.</li>
<li><b>Message allowances</b> cap how many reminders, recalls and campaign texts you can send before a per-message charge starts.</li>
<li><b>The clearinghouse</b> may bill per claim, per remittance or per eligibility check, or as a separate account.</li>
<li><b>Setup, migration and training fees</b> can add up to several months of subscription.</li>
<li><b>Contract terms</b> decide the rest: the length, auto-renewal, price increases at renewal and what it costs to leave. See <a href="/blog/questions-to-ask-before-signing-an-ehr-contract">questions to ask before you sign</a>.</li>
</ol>

<h2>How Arrow prices</h2>
<p>Arrow uses per-seat pricing with three published extras, so the base price and the total stay close together.</p>
<ul>
<li><b>The price is $249 per clinician, per month.</b> A clinician is anyone who sees patients and signs notes. Front desk, billing and admin staff don't need a seat.</li>
<li><b>That price includes</b> the EHR and ambient scribe, AI coding suggestions, the Ask Anna assistant, the text and chat agents, the patient CRM and texting, online booking and patient links, video visits, prescribing and dispensing, and finance.</li>
<li><b>Data migration, onboarding and training are free,</b> every workspace gets a signed BAA, and there is no setup fee.</li>
<li><b>Three things are billed separately:</b> the billing and revenue cycle add-on (priced on request), voice AI that answers and places calls (billed by usage in credits), and card processing (per transaction through Stripe).</li>
<li><b>The price stays the same as you grow.</b> Multi-site groups pay the same $249 per clinician with no cap, and Enterprise plans are priced to fit.</li>
<li><b>There's a 14-day free trial,</b> and nothing is charged until day 15.</li>
</ul>
<p>In claims, eligibility and e-prescribing, Arrow does the work inside the product but isn't yet connected to a real clearinghouse or the Surescripts network. The <a href="/pricing">pricing page</a> and <a href="/integrations">integrations page</a> keep that list current.</p>

<h2>Worked examples</h2>
<div class="ptable"><table>
<thead><tr><th scope="col">Practice</th><th scope="col">Clinicians</th><th scope="col">Per month</th><th scope="col">Per year</th></tr></thead>
<tbody>
<tr><td>Solo practice</td><td>1</td><td>$249</td><td>$2,988</td></tr>
<tr><td>Small group</td><td>3</td><td>$747</td><td>$8,964</td></tr>
<tr><td>Two-site group</td><td>8</td><td>$1,992</td><td>$23,904</td></tr>
<tr><td>Larger group</td><td>20</td><td>$4,980</td><td>$59,760</td></tr>
</tbody></table></div>
<p>These are the seat totals before the optional billing add-on, voice AI usage and card processing. Front desk and billing staff don't add to them. To compare against what you pay today for an EHR, scribe, texting, phones, booking and bill pay, use the <a href="/roi">ROI calculator</a>.</p>

<h2>How to compare two quotes</h2>
<ol>
<li><b>Write down your volumes,</b> including clinicians, prescribers, locations, active patients, collections, texts per month, claims per month and calls per day.</li>
<li><b>Price each quote at those volumes,</b> including every meter, for twelve months.</li>
<li><b>Add the one-time costs</b> and any price change at renewal.</li>
<li><b>Mark what's live today</b> and what's on the roadmap, and don't pay for the roadmap.</li>
<li><b>Compare the total,</b> not the seat price. The cheapest seat is often not the cheapest year.</li>
</ol>
<p>For the full list of charges that tend to sit outside the seat price, see <a href="/blog/ehr-included-features-vs-paid-add-ons">what's included in an EHR, and what's a paid add-on</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>How much does an AI-native EHR cost?</summary><p>It depends on the pricing model and your volumes. Per-seat pricing is the easiest to forecast. Arrow is $249 per clinician, per month, with the AI scribe, assistant and text and chat agents included, and voice AI billed by usage.</p></details>
<details><summary>Do AI features cost extra?</summary><p>Often some of them do. The AI scribe may be its own subscription, and voice AI is usually billed by the minute or in credits. In Arrow, only voice AI is billed separately. The scribe, coding suggestions, assistant and text and chat agents are part of the seat.</p></details>
<details><summary>Is per-seat or per-patient pricing better?</summary><p>Per seat is more predictable for most practices, because cost tracks headcount rather than panel size. Per-patient pricing can suit a small panel or a membership practice, but rises as you grow.</p></details>
<details><summary>What decides the total cost more than the seat price?</summary><p>Usage and add-ons: voice AI minutes, per-prescriber e-prescribing, message allowances, clearinghouse fees and one-time setup and migration. Price a full year at your real volumes to compare.</p></details>
<details><summary>Does Arrow offer a free trial?</summary><p>Yes. Arrow has a 14-day free trial. You add a card to start, nothing is charged until day 15, and you can cancel any time before then.</p></details>
</div>
"""),
]
