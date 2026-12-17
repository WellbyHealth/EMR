"""Blog post added December 17, 2026: the payer-aware scribe.
Same shape as blog.POSTS. Opens with a short answer and ends with an FAQ block (picked up as FAQPage schema).
Yaniv, Dec 17: Arrow's scribe does what other AI scribes do and also uses live payer data. Keep product claims to what the
surgery site says is live (surgery-src/homepage.py SCRIBE_STEPS, surgery-src/tour.py): the scribe reads the patient's plan and
the auth, checks the note, texts the clinician a question, and the claim is built from the signed note. Claims are built and
checked in Arrow today, and the clearinghouse connection that submits them is coming soon. No competitor is named, and no
stats or customer quotes. CPT descriptors: 29880 is medial AND lateral meniscectomy, 29881 is medial OR lateral."""

POSTS = [
dict(
slug="payer-aware-ai-scribe",
title="An AI scribe that knows what each patient's insurance plan needs",
seo_title="Payer-aware AI scribe: notes that support the claim",
desc="Most AI scribes write a good note from the conversation. Arrow's scribe also checks the patient's plan and the payer's rules while it drafts, and asks the clinician about anything the claim will need.",
date="2026-12-17", updated="2026-12-17", tag="Clinical AI", minutes=6,
related=["ehr", "rcm"],
body="""
<p>Ambient AI scribes have become good at turning a visit into a note. A note can read well and still lose the claim, though, because the payer needed a detail that nobody said out loud. Arrow's scribe does what you would expect any good scribe to do, and while it drafts, it also reads the patient's own insurance plan and checks the note against it.</p>

<h2>The short answer</h2>
<p>A typical AI scribe writes down what was said in the visit. Arrow's scribe also knows what this patient's plan requires for this procedure: the prior authorization on file, the documentation the payer's medical policy asks for, and the codes the plan covers. When the draft leaves out something the claim depends on, Arrow asks the clinician one short question by text. The answer goes into the note, the clinician signs, and the claim is built from that signed note.</p>

<h2>What you should expect from any AI scribe</h2>
<p>These are the basics, and Arrow's scribe does all of them:</p>
<ul>
<li>It listens to the visit with the patient's consent, or works from a short dictation.</li>
<li>It drafts the note in your own template, with specialty formats for clinic visits, procedures and op notes.</li>
<li>It suggests diagnosis and procedure codes from what was documented.</li>
<li>It writes into the chart, so nobody copies text from one system to another.</li>
<li>The clinician reviews and signs every note, and nothing is filed before that.</li>
</ul>
<p>If you are still comparing tools on these points, our <a href="/blog/ambient-ai-scribe-buyers-guide">AI scribe buyer's guide</a> covers them in detail.</p>

<h2>Why a good note can still be denied</h2>
<p>A scribe that only listens can't know what the payer will look for, because most of it is never said in the room. Each plan has its own medical policy for a procedure, the auth on file covers specific codes, and payers change their policies during the year. Some common gaps:</p>
<ul>
<li><b>One word changes the code.</b> Neighboring procedure codes often differ by a single detail, such as which side, how many levels or which part of a joint was treated. If the note doesn't say, the coder has to guess or send it back.</li>
<li><b>The policy asks for something the note leaves out.</b> A plan's policy for a procedure may require a measurement, a failed course of conservative care or a specific finding to be written in the note itself.</li>
<li><b>The procedure changed in the room.</b> The surgeon found more than expected and did more, but the auth was approved for the original code. The claim goes out against an auth that no longer matches.</li>
</ul>
<p>None of these are about a badly written note. The clinician did the right work and described it clearly. The note just wasn't checked against what this payer needs before it was signed.</p>

<h2>How Arrow's payer-aware scribe works</h2>
<ol>
<li><b>Arrow reads the patient's plan before the visit or case.</b> It pulls what the plan requires for the scheduled procedure: the auth, the documentation the medical policy asks for, and the codes it covers.</li>
<li><b>It drafts the note as soon as the visit ends or the surgeon dictates.</b> The draft is in your template, with suggested codes.</li>
<li><b>It checks the draft against the policy and the auth.</b> Arrow looks for the gaps that cause denials, such as a missing detail that decides the code, or a step in the note that the auth doesn't cover.</li>
<li><b>The clinician answers a text.</b> Each gap becomes one short question sent to the clinician's phone. There is no app or login, and most questions take a word to answer.</li>
<li><b>The note is updated for signature, and so is the auth.</b> The answer is added to the note for the clinician to review and sign. If the procedure changed, Arrow asks the payer to update the auth before the claim goes out.</li>
</ol>

<h2>An example: a knee scope</h2>
<p>A surgeon dictates a few sentences after an arthroscopic partial meniscectomy on a right knee. The auth on file, from the patient's commercial plan, is for CPT 29881, which covers a meniscectomy of the medial <i>or</i> the lateral meniscus. CPT 29880 is the code when both the medial <i>and</i> lateral menisci are treated.</p>
<p>The dictation says the meniscus was trimmed but doesn't say which one. A scribe that only transcribes would draft a clean note with that gap still in it. Arrow sees that the code depends on it and texts the surgeon: "Was the partial meniscectomy medial, lateral or both?" The surgeon replies "Both." Arrow adds that to the note, moves the suggested code to 29880, notices that the auth is for 29881, and asks the payer to update the auth. The surgeon signs the note from the text, and the claim is built to match what was done and what was approved.</p>
<p>Without that question, the gap usually turns up weeks later, as a coder query, a denial or an underpaid claim.</p>

<h2>Why it helps that Arrow is also the biller</h2>
<p>Arrow does the billing for your practice or surgery center, in place of an outside billing company. That means the payer rules the scribe checks are the same rules the claim is checked against, and the note, the auth and the claim sit on one patient record instead of three systems. Arrow codes from the signed note, and nothing is billed that the note doesn't support. Claims are built and checked in Arrow today, and the clearinghouse connection that submits them is coming soon.</p>

<h2>What stays with the clinician</h2>
<ul>
<li>The clinician reviews and signs every note. Arrow never adds a detail the clinician didn't confirm.</li>
<li>When something is missing, Arrow asks. It doesn't fill the gap with a guess to make the claim pass.</li>
<li>Your coders and the clinician make the coding decisions. Arrow suggests the codes.</li>
</ul>

<h2>Questions to ask any scribe vendor about payer rules</h2>
<ol>
<li>Does the scribe know which plan this patient has, and what that plan requires for this procedure?</li>
<li>Does it check the note against the prior authorization on file?</li>
<li>When the note leaves out something the payer needs, does it ask the clinician, or leave it for the coder to find later?</li>
<li>Where does the clinician's answer go, and can they sign without logging in?</li>
<li>If the procedure changed, who updates the auth, and when?</li>
<li>Is the note passed straight to the claim, or re-keyed into a separate billing system?</li>
</ol>
<p>See the scribe on the <a href="/platform/ehr">EHR page</a>, how claims are built on the <a href="/platform/rcm">revenue cycle page</a>, or the full surgery workflow at <a href="https://surgery.runonarrow.com/" rel="noopener">Arrow for Surgery</a>.</p>

<h2>Frequently asked questions</h2>
<div class="faq">
<details><summary>What is a payer-aware AI scribe?</summary><p>It is an AI scribe that checks the draft note against the patient's insurance plan while it writes: the prior authorization on file, the documentation the payer's medical policy asks for, and the codes the plan covers. When the note leaves out something the claim depends on, it asks the clinician before the note is signed.</p></details>
<details><summary>Does the clinician have to use a new app to answer the scribe's questions?</summary><p>No. In Arrow, each question arrives as a text on the clinician's phone, and the answer goes into the note for them to review and sign.</p></details>
<details><summary>Is the payer-aware scribe available now?</summary><p>Yes, it is live in Arrow. Claims are built and checked in Arrow today, and the clearinghouse connection that submits them is coming soon.</p></details>
<details><summary>What is the difference between CPT 29880 and 29881?</summary><p>Both are knee arthroscopy codes for meniscectomy. 29881 is used when the medial or the lateral meniscus is treated, and 29880 when both are. The op note needs to say which, or the code can't be supported.</p></details>
</div>
"""),
]
