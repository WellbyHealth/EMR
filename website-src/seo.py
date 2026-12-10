"""Search and answer-engine (SEO/AEO) layer for the Arrow site.

Everything here is additive and kept out of build.py so it can change without touching page layouts:
- answer-first FAQs for pages and older guides that had none (also emitted as FAQPage JSON-LD by build.page)
- WebPage / CollectionPage JSON-LD with dateModified on every page, plus ItemLists and per-specialty SoftwareApplication
- /llms-full.txt: every page's summary and Q&A, and the full text of every guide, as plain Markdown for AI answer engines

FAQ answers lead with the answer in the first sentence and stand on their own, so an answer engine can quote one
without the rest of the page. Keep them accurate: say "not yet" for anything that is planned rather than live.
"""
import html, json, os, re

E = html.escape
EDITED = "2026-12-09"  # the day the FAQs below were added to the older guides

# ------------------------------------------------------------------ FAQs for the older guides
POST_FAQ = {
    "ehr-migration-checklist-group-practices": [
        ("How long does an EHR migration take for a group practice?",
         "Longer than for a solo practice: a small practice can often switch in four to eight weeks, and groups with several providers or locations usually need more time for payer enrollments, e-prescribing credentials and per-provider templates."),
        ("Who should own an EHR migration in a group practice?",
         "Three people: a migration owner, usually the practice manager, who runs the timeline; a clinical champion, a provider who reviews templates and imported charts; and a billing lead, who owns payer setup, open claims and patient balances during the switch."),
        ("Can our current EHR vendor refuse to export our data?",
         "Certified EHRs must offer an electronic health information (EHI) export for a single patient and for the whole patient population, and federal information blocking rules limit unreasonable barriers. Ask for the EHI export by name and get the process in writing."),
        ("What usually doesn't move cleanly between EHRs?",
         "Claims already in flight, active payment plans, prepaid packages and memberships, and cards on file. Keep working old claims in the old system until they close, and ask both payment processors early whether stored cards can be transferred."),
    ],
    "practice-ai-last-mile-not-the-model": [
        ("Why do AI tools fail to save time in medical practices?",
         "Usually because the tool isn't connected to the rest of the practice, not because the AI model is weak. When a note has to be copied into the EHR and the codes re-keyed into billing, the AI saves typing but adds copying."),
        ("What should a practice ask before buying an AI tool?",
         "Where the output goes, what data the AI can see, whether it can take the next step such as booking or submitting, who migrates the data and trains the team, and how the vendor upgrades models without changing your workflows."),
        ("Does a better AI model fix practice workflows?",
         "No. Better models help only when the AI can read the schedule, the chart and the balance, and can act within rules the practice has written down. Integration and rollout matter more than which model is underneath."),
    ],
    "how-many-software-tools-does-a-medical-practice-need": [
        ("How many software tools does a typical medical practice use?",
         "Often ten or more: an EHR, a scribe, a clearinghouse, a billing portal, texting, phones, online booking, intake forms, e-prescribing, payments, bill pay, cards, banking and spreadsheets to tie them together."),
        ("What does tool sprawl cost a medical practice?",
         "Mostly staff and clinician time. Re-keying the same patient into several systems causes errors and denials, clinicians lose time switching windows, simple questions need exports and merges, and subscriptions, integration fees and separate BAAs add up."),
        ("Which practice software tools should be consolidated?",
         "Any tool that keeps its own copy of the patient, or that staff feed by hand from another tool, is a strong candidate. Keep genuinely specialized tools, such as niche imaging or device software, and integrate them."),
        ("What is the difference between an all-in-one bundle and a single platform?",
         "A single platform has one patient record that every part of the product reads and writes, one login and one permission model. A bundle is separate products behind one invoice, so data still has to be re-keyed between them."),
    ],
    "ambient-ai-scribe-buyers-guide": [
        ("What is an ambient AI scribe?",
         "An ambient AI scribe listens to a patient visit, with consent, and drafts the clinical note in a structured format such as SOAP. The clinician reviews, edits and signs it, and better tools also suggest codes, orders and patient instructions."),
        ("What should I ask an AI scribe vendor?",
         "Where the note ends up, how well it handles your specialty, what clinician review looks like, how consent is captured, how long audio and transcripts are kept and whether they train models, whether codes flow to billing, and the total price."),
        ("Do patients have to consent to an AI scribe?",
         "Practices should get consent before recording, and some states require every person in the room to agree. Document consent each time and confirm your state's rules with counsel."),
        ("How should a practice trial an AI scribe?",
         "Run it with two or three clinicians with different visit types for at least two weeks, and measure time from visit end to signed note, after-hours charting, edits per note and whether consent was captured every time."),
    ],
    "reduce-claim-denials-checklist": [
        ("What causes most claim denials?",
         "Many denials trace back to registration and eligibility rather than coding: inactive coverage, mismatched subscriber details and missing prior authorizations. Documentation that doesn't support the billed service and payer-specific rule errors are the other common causes."),
        ("How can a small practice reduce claim denials?",
         "Verify eligibility before every visit, capture prior authorizations, document to support each billed code, scrub every claim for errors and payer rules before submission, and categorize every denial by reason so the root cause gets fixed."),
        ("What is a clean claim rate?",
         "The share of claims accepted or paid on first submission. A higher rate means less rework, and a falling rate is an early warning of front-desk, documentation or coding problems."),
    ],
    "switching-ehr-data-migration-plan": [
        ("How long does it take to switch EHRs?",
         "A small practice can often switch in four to eight weeks. Larger and multi-location groups usually take longer."),
        ("What data should be migrated when switching EHRs?",
         "Migrate structured data such as demographics, insurance, problems, medications, allergies, immunizations, lab results, future appointments and balances. Bring historical notes and scanned documents across as files, and rebuild templates, users and fee schedules."),
        ("How do you avoid losing revenue during an EHR switch?",
         "Keep working old claims in the old system until they're resolved, start new claims in the new system from go-live, lighten schedules for the first few days and watch claim acceptance closely for the first month."),
    ],
    "cash-pay-clinic-memberships-packages-dispensing": [
        ("What revenue models work for a cash-pay clinic?",
         "Memberships for predictable recurring revenue, prepaid packages and treatment series, deposits for long or high-value visits, in-office or virtual product dispensing, and superbills so insured patients can seek out-of-network reimbursement."),
        ("How should a clinic design a membership?",
         "Keep it to two or three tiers with concrete benefits, such as a monthly treatment, a visit or a product credit, and set up automatic retries and a text with a payment link for failed card payments."),
        ("What is a superbill?",
         "An itemized receipt with diagnosis and procedure codes that a cash-pay patient can submit to their insurer for out-of-network reimbursement."),
    ],
    "agentic-scheduling-ai-agents-book-appointments": [
        ("What is agentic scheduling?",
         "Agentic scheduling uses AI agents that can hold a conversation by phone, text or chat and book, move or cancel appointments on their own, within scheduling rules the practice sets."),
        ("Can an AI agent book medical appointments safely?",
         "Yes, with guardrails: it should recognize urgent symptoms and route them to a person, verify the patient's identity, say that it is an AI, log every booking on the patient record and be covered by a BAA."),
        ("What rules does an AI scheduling agent need?",
         "Visit types and durations by provider, new versus established patient rules, insurance or deposit requirements, which visits need clinical triage first, and buffers, double-booking limits and provider preferences."),
    ],
    "hipaa-compliant-patient-texting-reactivation": [
        ("Can a medical practice text patients under HIPAA?",
         "Yes. Use a platform that signs a BAA, record each patient's consent, honor opt-outs immediately, and keep texts to the minimum necessary information, such as \"your results are ready in the portal.\""),
        ("Do marketing texts to patients need different consent?",
         "Generally yes. Marketing messages need clearer documented consent than appointment or care messages, and often written authorization if they use health information. Confirm how HIPAA, the TCPA and state laws apply with counsel."),
        ("Which patient reactivation campaigns work best?",
         "Overdue annual visit reminders, follow-ups on lapsed treatment plans, same-day texts after cancellations and no-shows, automatic waitlist fills and balance reminders with a payment link."),
    ],
    "ai-scribe-rollout-plan-for-clinicians": [
        ("How long does it take to roll out an AI scribe?",
         "About 30 days for a first group: set consent rules and a baseline, pilot with two or three clinicians in week one, tune templates in week two, connect the note to coding and orders in week three, and measure before expanding in week four."),
        ("Why do AI scribe rollouts stall?",
         "Clinicians have no time to learn, notes come out too long, trust drops after one bad draft, or the scribe lives outside the EHR so notes still have to be pasted. Each has a fix: lighter schedules, tuned templates, mandatory review and an integrated scribe."),
        ("How do you measure whether an AI scribe is working?",
         "Compare against a baseline: time from end of visit to signed note, after-hours charting time, edits per note and whether clinicians would keep using it."),
    ],
    "how-to-write-a-claim-denial-appeal": [
        ("How do you write a claim denial appeal letter?",
         "Keep it short and specific: identify the patient, claim, date of service and denial reason code, ask the payer to overturn the denial, answer that specific reason with the payer's own policy criteria, and list the attached evidence."),
        ("What is the deadline to appeal a Medicare claim denial?",
         "A Medicare redetermination, the first level of appeal, generally must be filed within 120 days of receiving the initial determination. Commercial payers set their own deadlines in their provider manuals and contracts."),
        ("Should I file a corrected claim or an appeal?",
         "File a corrected claim when the denial came from your own error, such as a wrong modifier or member ID. File a formal appeal when the claim was correct and the payer got it wrong, especially for medical necessity or authorization disputes."),
    ],
    "prior-authorization-workflow-small-practice": [
        ("How can a small practice manage prior authorizations?",
         "Keep a list of what each top payer requires authorization for, catch requests when the order is placed, build each request from the chart, track every request in one queue with expiration dates, and give the queue one owner."),
        ("What does the CMS prior authorization rule require?",
         "The CMS Interoperability and Prior Authorization Final Rule (CMS-0057-F) requires Medicare Advantage, Medicaid, CHIP and federal exchange plans to generally decide urgent requests within 72 hours and standard requests within seven calendar days starting in 2026, and to give a specific denial reason."),
        ("What should I do when a prior authorization is denied?",
         "Read the reason, request a peer-to-peer review for clinical decisions, resubmit with missing documentation or appeal within the payer's deadline, and tell the patient their options."),
    ],
    "reduce-patient-no-shows-playbook": [
        ("How can a medical practice reduce no-shows?",
         "Send two-way text reminders a few days before and the day before, let patients reschedule from the reminder, keep a waitlist to fill open slots, use deposits for long or high-value visits, and follow up kindly after every missed visit."),
        ("When should appointment reminders be sent?",
         "A reminder a few days ahead gives the patient time to reschedule, and a second one the day before catches those who forgot. Asking for a reply to confirm or reschedule shows who is at risk."),
        ("Can a practice charge a no-show fee?",
         "Often, for long or high-value appointments, if the policy is explained at booking, agreed to in writing and applied consistently. Check payer contracts and state rules before charging fees to insured patients."),
    ],
    "questions-to-ask-before-signing-an-ehr-contract": [
        ("What should I check before signing an EHR contract?",
         "Data export rights and format, the term, auto-renewal and cancellation notice, price increases at renewal, the full cost including add-ons, usage and interface fees, the BAA and security terms, uptime and support commitments, and who handles migration."),
        ("Can I get my data back if I leave my EHR?",
         "You should be able to. Certified EHRs must support exporting electronic health information, and federal information blocking rules limit unreasonable barriers, but get the full-practice export process, format and any fees in the contract."),
        ("What hidden costs do EHR contracts include?",
         "Common extras are implementation, training and migration fees, add-ons such as e-prescribing, messaging and AI, usage charges for texts, calls, claims or payments, lab and imaging interface fees, and percentage-of-collections billing fees."),
    ],
    "collect-patient-balances-without-awkward-conversations": [
        ("How can a medical practice collect more patient balances?",
         "Set expectations with an estimate before the visit, collect copays and known balances at check-in, bill soon after insurance pays with a text payment link, offer payment plans and follow up in a friendly, consistent sequence."),
        ("What is a good way to ask patients for payment at check-in?",
         "Use a short, routine script that states the amounts and asks once, for example: \"Your copay today is $40, and there's a $65 balance from your last visit. Would you like to take care of both now?\""),
        ("Do practices have to give patients a cost estimate?",
         "For uninsured and self-pay patients, the No Surprises Act requires a good faith estimate for scheduled services. For insured patients, an estimate from verified benefits is good practice and makes bills easier to collect."),
    ],
    "practice-owner-monthly-dashboard-kpis": [
        ("What KPIs should a medical practice owner track?",
         "Ten numbers cover most of it: visits per provider per day, new patients, no-show rate, time to next available appointment, net collection rate, days in A/R, denial and clean claim rates, patient balances collected, overhead ratio, and revenue per visit and per provider."),
        ("What is net collection rate?",
         "What a practice collected as a share of what it was contractually owed after adjustments. It shows how much of the money the practice earned actually arrives."),
        ("How often should a practice review its KPIs?",
         "Monthly, on the same day and in the same format, comparing each number against the last six to twelve months and choosing one or two actions with an owner for each."),
    ],
}

# ------------------------------------------------------------------ FAQs for pages that had none
def page_faq(brand, price):
    p = f"${price} per clinician per month"
    return {
        "/platform": [
            (f"What is included in the {brand} platform?",
             f"{brand} includes six hubs on one patient record: a clinical hub with the ambient scribe and e-prescribing, a front desk hub with the AI receptionist, booking and texts, a marketing hub, a billing hub, a CFO hub for payments and cash, and an owner hub with the owner view and Ask Anna."),
            (f"Is {brand} one system or a bundle of products?",
             f"One system. Every hub reads and writes the same patient record with one login, so codes flow from the signed note to the claim and texts, calls and payments land on the same patient timeline."),
            (f"Does the AI in {brand} make clinical decisions?",
             f"No. {brand}'s AI drafts notes, orders, codes and messages, and handles admin such as booking. Clinicians confirm each item and nothing is filed until they sign."),
            (f"How much does {brand} cost?",
             f"{p} for the platform, with free data migration and a 14-day free trial. Billing and revenue cycle management is an optional add-on and voice AI is billed by usage."),
        ],
        "/features": [
            (f"What features does {brand} have?",
             f"{brand} has 51 features across five stages of the practice day: before the visit, in the exam room, between visits, getting paid and running the practice, all on one patient record."),
            (f"Which note formats does {brand} support?",
             "SOAP, APSO, annual physical, procedure, phone, telehealth, BIRP, DAP and SBAR. Clinicians can switch formats on a draft and the content follows."),
            (f"Are the screens on the features page the real {brand} app?",
             f"Yes. Every screen on the features page is the {brand} app, showing sample data."),
        ],
        "/specialties": [
            (f"Which specialties does {brand} support?",
             f"{brand} supports {{n}} specialties in five groups: primary care, specialty medicine, surgical and procedural, cash-pay and wellness, and allied health, including dental, ambulatory surgery centers and veterinary clinics."),
            (f"Does {brand} work for cash-pay and hybrid practices?",
             f"Yes. Licensed and cash-pay practices run on the same platform, with memberships, packages, deposits and product dispensing alongside insurance billing."),
            (f"Does {brand} have templates for my specialty?",
             f"Yes. {brand} includes templates and workflows for each specialty, and you can edit them or build your own."),
        ],
        "/versus": [
            (f"How is {brand} different from other EHRs?",
             f"{brand} keeps the chart, the phone, patient payments and the back office on one patient record, includes the AI scribe and publishes its price: {p}."),
            (f"Where are other EHRs ahead of {brand}?",
             f"{brand} isn't connected to a clearinghouse, lab interfaces or the Surescripts network yet, and established vendors have longer track records. Each comparison page lists where that competitor is ahead today."),
            (f"Where do the competitor details on these pages come from?",
             "From each vendor's own public pages, linked on each comparison with the date they were checked. They may have changed since."),
        ],
        "/security": [
            (f"Is {brand} HIPAA compliant?",
             f"Yes. {brand} is HIPAA compliant and signs a Business Associate Agreement with every practice when its workspace is created, before any patient data is added."),
            (f"How does {brand} protect patient data?",
             "Data is encrypted in transit with TLS and at rest on HIPAA-eligible hosting, with role-based permissions, two-step sign-in for every user, audit logs of every view and change, and automated backups with tested restores."),
            (f"Does {brand} use patient data to train AI models?",
             f"No. Patient data is used to provide the service to your practice and isn't used to train models for anyone else. AI drafts are always reviewed by a clinician."),
            (f"Is {brand} SOC 2 or HITRUST certified?",
             f"Not yet. {brand} is HIPAA compliant but doesn't hold third-party certifications such as SOC 2 or HITRUST today. HIPAA itself has no official certification."),
        ],
        "/integrations": [
            (f"What does {brand} integrate with today?",
             f"Stripe is connected for card payments. The scribe, patient links, online and AI booking, Zocdoc bookings, supplement dispensary, payment links, reviews and bill pay are built into {brand} rather than integrated."),
            (f"Does {brand} connect to Quest, Labcorp or a clearinghouse?",
             "Not yet. Lab orders and results with Quest and Labcorp, and clearinghouse connectivity for claims, eligibility and remittances, are planned and not available today."),
            (f"Does {brand} support Surescripts and EPCS?",
             f"Not yet. The Surescripts network and electronic prescribing of controlled substances (EPCS) are on the roadmap and not available today."),
            (f"Does {brand} sync with QuickBooks or Xero?",
             "Not yet. Journal entries and sync with QuickBooks and Xero are planned."),
            (f"Does {brand} connect to payroll and business cards?",
             f"{brand} doesn't run payroll yet. Its Finance module reads payroll runs from Gusto and card transactions from Ramp, Brex, American Express and bank-issued business cards (through Plaid), so the P&L includes payroll and card spend. These connections are in testing. ADP, Rippling and Paychex are planned."),
        ],
        "/documentation-standards": [
            (f"Which documentation guidelines does {brand} follow?",
             f"{brand}'s chart is built to follow the Guidelines for Effective Use of the EMR hosted by the AAMC, and the CMS guide to medical record documentation (MLN909160). The page lists each guideline as built, partly built or not yet."),
            (f"Can a signed note be edited in {brand}?",
             "No. Signed notes are locked. Corrections are added as a dated addendum with its author, and the original note stays exactly as signed."),
            (f"Does {brand} copy forward the last note?",
             f"No. {brand} has no button that copies the last note forward. Each note is drafted from the current visit."),
            (f"Has the AAMC or CMS endorsed {brand}?",
             f"No. The AAMC, UC Davis Health and CMS have not reviewed, certified or endorsed {brand}. The page maps {brand} to their published guidelines."),
        ],
        "/replace-your-stack": [
            (f"What tools can {brand} replace?",
             "Up to 17 common tools: the EHR, AI scribe, practice management, clearinghouse, billing portal, patient payments, texting, phones, online booking, intake forms, reviews and email marketing, e-prescribing, a supplement dispensary, bill pay, cards, inventory spreadsheets and reporting."),
            (f"Why does one patient record matter more than one invoice?",
             "Because separate products sold as a bundle still need data re-keyed between them. With one record, codes flow from the note to the claim and every text, call and payment lands on one patient timeline."),
        ],
        "/roi": [
            (f"How does the {brand} ROI calculator work?",
             "It adds up the monthly cost of the tools you'd replace, the provider time recovered from after-hours charting and the staff time recovered from re-keying, then subtracts the subscription. Every input and assumption can be edited."),
            ("Is the ROI estimate a guarantee?",
             "No. It's an estimate based on the numbers and assumptions you enter. Payment processing fees and one-time costs aren't included."),
        ],
    }

FAQ_HEAD = {"/platform": "Platform questions", "/features": "Feature questions", "/specialties": "Specialty questions", "/versus": "Comparison questions",
            "/security": "Security questions", "/integrations": "Integration questions", "/documentation-standards": "Documentation questions",
            "/replace-your-stack": "Questions about switching to one platform", "/roi": "ROI questions"}

def faq_html(items):
    return "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in items)

def add_post_faqs(posts):
    """Append the FAQ above to each guide that doesn't have one yet. Mutates POSTS in place, before any page is built."""
    for p in posts:
        qa = POST_FAQ.get(p["slug"])
        if qa and "<details>" not in p["body"]:
            p["body"] += f'\n<h2>Frequently asked questions</h2>\n<div class="faq">\n{faq_html(qa)}\n</div>\n'
            p["updated"] = max(p["updated"], EDITED)

def add_page_faq(path, body, brand, price, n_specialties):
    """Insert a FAQ section before the closing band on pages that have none."""
    qa = page_faq(brand, price).get(path)
    if not qa or "<details><summary>" in body: return body
    qa = [(q, a.replace("{n}", str(n_specialties))) for q, a in qa]
    sec = f'<section class="sx-sec sx-faq"><h2>{E(FAQ_HEAD[path])}</h2><div class="faq">{faq_html(qa)}</div></section>'
    i = body.rfind('<section class="lp lp-close"')
    return body[:i] + sec + body[i:] if i >= 0 else body + sec

# ------------------------------------------------------------------ JSON-LD
COLLECTIONS = {"/blog", "/specialties", "/versus", "/features", "/platform"}
PAGE_TYPE = {"/demo": "ContactPage", "/trial": "WebPage", "/company": None}  # /company already has AboutPage

def webpage_ld(site, path, title, desc, image, modified, has_crumbs, brand="Arrow AI", site_name="Arrow"):
    kind = "CollectionPage" if path in COLLECTIONS else PAGE_TYPE.get(path, "WebPage")
    if not kind: return None
    url = site + (path if path != "/" else "/")
    d = {"@context": "https://schema.org", "@type": kind, "@id": url + "#webpage", "url": url, "name": title, "description": desc,
         "inLanguage": "en-US", "isPartOf": {"@type": "WebSite", "@id": site + "/#website", "name": site_name, "url": site + "/"},
         "publisher": {"@type": "Organization", "@id": site + "/#org", "name": brand, "url": site + "/", "logo": site + "/assets/logo.png"},
         "primaryImageOfPage": {"@type": "ImageObject", "url": image, "width": 1200, "height": 630}}
    if modified: d["dateModified"] = modified
    return d

def specialty_ld(app_ld, brand, s, site):
    """Each specialty page describes the product for that specialty, with the same list price as the platform."""
    d = app_ld(f"{brand} for {s['name']}", s.get("desc") or s.get("lead") or f"{brand} for {s['name']} practices.", f"/specialties/{s['slug']}",
               sub=f"{s['name']} EHR and practice management software")
    d["audience"] = {"@type": "BusinessAudience", "audienceType": f"{s['name']} practices"}
    return d

def itemlist_ld(site, name, items):
    return {"@context": "https://schema.org", "@type": "ItemList", "name": name, "numberOfItems": len(items),
            "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "url": site + u} for i, (n, u) in enumerate(items)]}

# ------------------------------------------------------------------ llms-full.txt
RECORD = {}  # path -> (title, description, [(q, a)])

def record(path, title, desc, faq_block):
    qa = [(x["name"], x["acceptedAnswer"]["text"]) for x in (faq_block or {}).get("mainEntity", [])]
    RECORD[path] = (title, desc, qa)

def md(body):
    """Guide HTML to plain Markdown: headings, list items, links kept as text."""
    t = re.sub(r"<h2[^>]*>(.*?)</h2>", r"\n\n## \1\n\n", body, flags=re.S)
    t = re.sub(r"<h3[^>]*>(.*?)</h3>", r"\n\n### \1\n\n", t, flags=re.S)
    t = re.sub(r"<details><summary>(.*?)</summary><p>(.*?)</p></details>", r"\n\n**\1** \2\n", t, flags=re.S)
    t = re.sub(r"<li[^>]*>", "\n- ", t); t = re.sub(r"</p>|</ul>|</ol>", "\n\n", t)
    t = html.unescape(re.sub(r"<[^>]+>", "", t))
    return re.sub(r"\n{3,}", "\n\n", re.sub(r"[ \t]+", " ", t)).strip()

def llms_full(out, site, brand, intro, pages, posts):
    """/llms-full.txt: the whole site as Markdown in one file, so an answer engine can read it in a single fetch."""
    by_slug = {p["slug"]: p for p in posts}
    parts = [f"# {brand}: full site content\n\n{intro}\n\nThis file collects every page's summary and questions, and the full text of every guide. "
             f"The short index is at {site}/llms.txt. Product screens on the site show sample data.\n"]
    for path, _, _ in pages:
        if path not in RECORD: continue
        title, desc, qa = RECORD[path]
        s = f"\n---\n\n## {title}\n\nURL: {site}{path if path != '/' else '/'}\n\n{desc}\n"
        slug = path[len("/blog/"):] if path.startswith("/blog/") else None
        if slug in by_slug:
            p = by_slug[slug]
            s += f"\nPublished {p['date']}, updated {p['updated']}. By the {brand} team.\n\n{md(p['body'])}\n"
        elif qa:
            s += "\n" + "".join(f"\n**{q}** {a}\n" for q, a in qa)
        parts.append(s)
    open(os.path.join(out, "llms-full.txt"), "w").write("".join(parts))
    # point the short index at the full file
    fp = os.path.join(out, "llms.txt"); txt = open(fp).read()
    if "llms-full.txt" not in txt:
        txt = txt.replace("## Optional\n\n", f"## Optional\n\n- [Full site content]({site}/llms-full.txt): every page's summary and Q&A, and the full text of every guide, in one Markdown file\n", 1)
        open(fp, "w").write(txt)
