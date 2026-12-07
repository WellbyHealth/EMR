"""Comparison pages: /compare and /compare/<competitor>.

Rules for this file (the site must stay honest):
- Competitor facts come only from the competitor's own public pages, listed in `sources` with the date they were checked.
- Arrow is in preview on sample data. The Arrow column says so wherever a feature is simulated or missing.
- Each page says where the competitor is ahead today. No ratings, quotes or logos.
Called from more.build() with build.py's globals.
"""

CHECKED = "December 3, 2026"

# What Arrow does today, in one place so every page says the same thing. Keep in step with the app's
# Settings > Integrations table (app/src/app/settings/page.tsx) and the "What doesn't Arrow do yet?" FAQ.
A = {
    "price": "$149 per practitioner a month for the platform, AI scribe included. Revenue cycle management is billed as a percentage of collections, and voice AI by usage. Staff who don't sign notes aren't charged. Free data migration and a 14-day free trial.",
    "scribe": "Ambient AI scribe drafts the note in your template, suggests codes and queues orders. The clinician reviews and signs. Included in the price.",
    "claims": "Eligibility, claim scrubbing, denials and draft appeals, built from the signed note. In the preview these run on simulated data: no clearinghouse is connected yet.",
    "erx": "E-prescribing with safety checks in the demo. Not yet connected to Surescripts, and no EPCS for controlled substances yet.",
    "inbox": "One inbox for texts, calls, voicemail and portal messages, threaded per patient. Simulated in the preview: nothing goes to real phones yet.",
    "booking": "Online booking, plus voice and chat agents that book visits and fill cancellations from the waitlist. Not yet connected to real phone lines.",
    "cash": "Memberships, packages, deposits, retail and superbills in one checkout.",
    "dispense": "Supplement protocols sent from the chart, with checkout and autoship. Orders are simulated until a fulfillment partner is live.",
    "finance": "Vendor bills and approvals, card spend and inventory reorders next to revenue. Sample data today; no bank feeds or accounting sync yet.",
    "ask": "Ask Arrow answers questions across the chart and the money, such as who owes over $200 and has a visit next week.",
    "labs": "No lab interfaces yet. Quest and Labcorp are planned.",
    "telehealth": "A telehealth visit note template. Video visits aren't in the preview.",
    "apis": "No FHIR API yet. A booking API for patients' own AI assistants is in the preview, simulated.",
    "status": "In preview on sample data. No logins or roles yet, and no third-party audit such as SOC 2.",
    "groups": "No group visits, classes or programs.",
}

C = [
dict(slug="athenahealth", name="athenahealth", group="medical",
  lead="athenaOne is a long-established cloud EHR, billing and patient engagement platform for ambulatory practices, priced as a percentage of collections. Arrow is a newer, AI-first platform in preview that adds dispensing and the business side of the practice, at a flat price per practitioner.",
  card="An established EHR and billing network, priced on collections.",
  them_if=["You bill insurance today and need a live claims network and lab and pharmacy connections from day one.",
           "You want certified coders and authorization specialists as part of the service.",
           "You'd rather pay a percentage of collections than a fixed monthly fee."],
  us_if=["You want a flat, predictable price instead of a share of your collections.",
         "You sell memberships, packages, supplements or retail alongside insurance visits.",
         "You want vendor bills, card spend and inventory on the same system as the chart, and you're willing to start with a product in preview."],
  ahead=["It's live and widely used. Arrow is in preview on sample data.",
         "athenahealth says athenaOne has 277K+ direct clinical integrations, including labs and pharmacies. Arrow has no lab interfaces yet.",
         "Its billing includes a claims rules engine, certified medical coders and an authorization determination engine with specialists behind it.",
         "Patient portal and app, payments, reminders and embedded telehealth are live. Arrow's messaging is simulated and it has no video visits yet.",
         "Onboarding teams, a customer success manager and 24/7 technical support."],
  rows=[("Price", A["price"], "A percentage of collections, quoted per practice. athenahealth says there are no long-term contracts and you can take your data with you."),
        ("Charting", A["scribe"], "EHR with web, mobile and voice-driven documentation, and network-informed diagnosis and care-gap insights during the visit."),
        ("Billing and claims", A["claims"], "Live billing and practice management with a claims rules engine, certified coders and authorization support."),
        ("Patient engagement", A["inbox"], "Patient portal and mobile app with messaging, results, appointment management, payments and automated reminders."),
        ("Telehealth", A["telehealth"], "Embedded telehealth visits."),
        ("Labs and integrations", A["labs"], "277K+ direct clinical integrations, according to athenahealth, including labs and pharmacies."),
        ("Cash-pay and dispensing", A["cash"] + " " + A["dispense"], "athenaOne's public pages don't describe memberships, packages or supplement dispensing."),
        ("Practice finances", A["finance"], "Not described on athenaOne's public pages."),
        ("Status", A["status"], "Live, with dedicated onboarding, coaching and 24/7 support.")],
  sources=[("athenaOne product page", "https://www.athenahealth.com/solutions/athenaOne"), ("athenahealth pricing page", "https://www.athenahealth.com/landing/pricing")],
  price_q="athenahealth doesn't publish prices. It describes athenaOne as priced on a percentage of your collections, with a custom quote. Arrow is $149 per practitioner a month for the platform, with revenue cycle management billed as a percentage of collections and voice AI billed by usage."),

dict(slug="tebra", name="Tebra", group="medical",
  lead="Tebra, formed from Kareo and PatientPop, sells EHR, billing, patient engagement and practice marketing to independent practices in bundles quoted per practice. Arrow is a newer, AI-first platform in preview with one plan and a published price.",
  card="EHR, billing and practice marketing for independent practices.",
  them_if=["You want practice websites, SEO, online listings and review management from the same vendor as your EHR.",
           "You need live claims, e-prescribing with EPCS and electronic labs now.",
           "You only want part of the stack, such as billing alone or marketing alone."],
  us_if=["You want one published price per practitioner, rather than choosing between bundles.",
         "You run cash-pay services, memberships or supplement sales next to insurance visits.",
         "You want bills, card spend and inventory beside your revenue, and can start with a product in preview."],
  ahead=["It's live, and Tebra says it's trusted by 150,000 providers. Arrow is in preview on sample data.",
         "E-prescribing, electronic labs and MIPS reporting are live. Arrow has no lab interfaces and isn't connected to Surescripts yet.",
         "Practice websites, SEO, listings and AI review replies. Arrow doesn't build websites or manage reviews.",
         "Live online booking, digital intake, reminders, two-way texting and telehealth.",
         "You can buy smaller bundles, such as Billing Starter or EHR Starter, if you only need part of it."],
  rows=[("Price", A["price"], "Quoted per practice. Bundles include All in One, EHR+, Patient Experience + Marketing, EHR Starter and Billing Starter. EPCS setup is about $75 per provider."),
        ("Charting", A["scribe"], "Cloud EHR with AI-generated clinical notes (AI Note Assist), e-prescribing, electronic labs and MIPS support."),
        ("Billing and claims", A["claims"], "Live practice management, real-time eligibility, claims and denial handling, plus an AI billing assistant."),
        ("Patient engagement", A["inbox"], "Online booking, digital intake, reminders, HIPAA-compliant two-way messaging and a patient portal."),
        ("Marketing", "Recall and reactivation campaigns with consent tracked. No websites, SEO or review management.", "Practice websites, SEO, online listings and reputation management with AI review replies."),
        ("Telehealth", A["telehealth"], "Included in the EHR+ and All in One bundles."),
        ("Cash-pay and dispensing", A["cash"] + " " + A["dispense"], "Online payments, card on file and automated statements. Supplement dispensing isn't described on Tebra's public pages."),
        ("Practice finances", A["finance"], "Not described on Tebra's public pages."),
        ("Status", A["status"], "Live.")],
  sources=[("Tebra home page", "https://www.tebra.com"), ("Tebra pricing page", "https://www.tebra.com/pricing")],
  price_q="Tebra doesn't publish monthly prices. Its pricing page says the price depends on the number of providers, the features and implementation, and offers a custom quote for each bundle. Arrow is $149 per practitioner a month for the platform, with revenue cycle management billed as a percentage of collections and voice AI billed by usage."),

dict(slug="modmed", name="ModMed", group="medical",
  lead="ModMed builds specialty-specific EHR, practice management and revenue cycle software for specialties such as dermatology, ophthalmology and orthopedics, with RCM services on top. Arrow is a newer, AI-first platform in preview that covers many specialties with one product and one price.",
  card="Specialty-specific EHR and RCM for surgical and medical specialties.",
  them_if=["You're a dermatology, ophthalmology, orthopedics, GI, ENT, plastics, podiatry or urology practice that wants deep specialty content today.",
           "You want to outsource billing to an RCM services team.",
           "You run an ambulatory surgery center alongside the practice and want procurement services."],
  us_if=["You want a published, flat price per practitioner.",
         "You sell skincare, supplements, memberships or packages and want them on the same record as the visit.",
         "You want vendor bills, card spend and inventory in the same system, and can start with a product in preview."],
  ahead=["It's live and built specialty by specialty. Arrow is in preview on sample data, with lighter templates per specialty.",
         "ModMed's EHR is designed to be \"virtually keyboardless\" on an iPad, with built-in knowledge of thousands of diagnoses.",
         "It offers an RCM services team for practices that outsource billing. Arrow has no billing service.",
         "Labs, interoperability, an app marketplace, analytics and MIPS tools.",
         "ASC procurement services for practices with a surgery center."],
  rows=[("Price", A["price"], "Not published. ModMed offers a demo and a quote."),
        ("Charting", A["scribe"], "Specialty-specific EHR with ModMed Scribe, which turns the visit conversation into suggested notes, prescriptions and care plans for review."),
        ("Specialties", "Templates and workflows for 40+ specialties on one product, lighter than a specialty-built EHR.", "Allergy, dermatology, ENT, gastroenterology, general surgery, OB/GYN, ophthalmology, orthopedics, pain management, plastic surgery, podiatry and urology."),
        ("Billing and claims", A["claims"], "Practice management with eligibility checks and quoting, an RCM platform with AI agents, and an optional RCM services team."),
        ("Patient engagement", A["inbox"], "Online scheduling, reminders and messaging, AI scheduling by text, and ModMed Pay for patient payments."),
        ("Cash-pay and retail", A["cash"], "Payment processing and quoting. Memberships and retail aren't described on ModMed's public pages."),
        ("Practice finances", A["finance"], "Analytics for leadership. Bill pay and spend aren't described on ModMed's public pages."),
        ("Status", A["status"], "Live.")],
  sources=[("ModMed home page", "https://modmed.com/"), ("ModMed FAQs", "https://www.modmed.com/faqs/")],
  price_q="ModMed doesn't publish prices; you get a quote after a demo. Arrow is $149 per practitioner a month for the platform, with revenue cycle management billed as a percentage of collections and voice AI billed by usage."),

dict(slug="simplepractice", name="SimplePractice", group="wellness",
  lead="SimplePractice is practice software for therapists, speech-language pathologists, occupational therapists and psychiatrists, with published plans from $49 a month. Arrow is a newer, AI-first platform in preview built for medical and hybrid practices, at $149 per practitioner.",
  card="Practice software for therapists and allied health, from $49 a month.",
  them_if=["You're a therapist or a small behavioral health practice and want the lowest monthly cost.",
           "You need live telehealth, including group telehealth, and live insurance claims today.",
           "Your work is sessions, notes and superbills rather than labs, orders or dispensing."],
  us_if=["You're a medical or hybrid practice that needs orders, prescribing and coding from the note.",
         "You sell memberships, packages or supplements as well as visits.",
         "You want vendor bills, card spend and inventory in the same system, and can start with a product in preview."],
  ahead=["It's live and much cheaper for a solo clinician: $49 to $99 a month against Arrow's $149.",
         "SimplePractice says 275,000+ practitioners use it. Arrow is in preview on sample data.",
         "Integrated telehealth, with group telehealth on the Plus plan. Arrow has no video visits yet.",
         "Live insurance claims through Insurance Navigator, at $1.79 per claim filed.",
         "Credentialing help, at $149 per application."],
  rows=[("Price", A["price"], "Starter $49, Essential $79 and Plus $99 a month. On Plus, each additional practitioner is $74 a month. Introductory discounts apply for the first months."),
        ("AI notes", A["scribe"], "Note Taker is $35 a month, or part of Care Aide at $59 a month for the account owner and $49 for each additional clinician."),
        ("Insurance billing", A["claims"], "Insurance Navigator, $1.79 per claim filed."),
        ("E-prescribing", A["erx"], "ePrescribe add-on, $49 a month plus a one-time $89 setup fee."),
        ("Telehealth", A["telehealth"], "Integrated telehealth. Group telehealth on Plus."),
        ("Messaging and booking", A["inbox"], "Client portal, calendar, reminders and documentation templates."),
        ("Cash-pay and dispensing", A["cash"] + " " + A["dispense"], "Not described on SimplePractice's public pages."),
        ("Practice finances", A["finance"], "Advanced analytics on Plus. Bill pay and spend aren't described."),
        ("Status", A["status"], "Live.")],
  sources=[("SimplePractice home page", "https://www.simplepractice.com"), ("SimplePractice pricing page", "https://simplepractice.com/pricing/")],
  price_q="SimplePractice's plans are $49, $79 and $99 a month, with additional practitioners at $74 a month on Plus. AI notes, e-prescribing and insurance claims cost extra. Arrow is $149 per practitioner a month with the AI scribe included, so a solo therapist will usually pay less with SimplePractice."),

dict(slug="jane", name="Jane", group="wellness",
  lead="Jane is practice software for health and wellness clinics, with online booking, charting, payments and published plans from $59 a month. Arrow is a newer, AI-first platform in preview built for medical and hybrid practices, at $149 per practitioner.",
  card="Booking-first practice software for wellness and allied health clinics.",
  them_if=["You run a physio, chiropractic, massage, counselling or similar clinic where online booking is the center of the day.",
           "You want classes, group appointments, rooms and equipment scheduling.",
           "You want a low published price with add-ons only for what you use."],
  us_if=["You're a medical or hybrid practice that needs orders, prescribing and coding from the note.",
         "You sell supplements or products from the chart.",
         "You want vendor bills, card spend and inventory in the same system, and can start with a product in preview."],
  ahead=["It's live and cheaper for most small clinics, from $59 a month. Jane says it's trusted by more than 250K private health practitioners.",
         "Mature online booking, with group appointments and classes, and on Thrive, rooms and equipment and an automated waitlist.",
         "1:1 telehealth in every plan and group telehealth as an add-on. Arrow has no video visits yet.",
         "Live insurance billing, with claims integrations such as Claim.MD.",
         "Jane Websites, ratings and reviews."],
  rows=[("Price", A["price"], "Balance $59 a month (one practitioner, 20 appointments). Practice $79 and Thrive $99 include one full-time practitioner, with additional practitioners priced per profile."),
        ("AI notes", A["scribe"], "AI Scribe with 5 free notes, then $15 a month per practitioner for unlimited notes."),
        ("Insurance billing", A["claims"], "Insurance Billing add-on on Practice and Thrive: $20 a month plus $5 per additional full-time practitioner."),
        ("Booking", A["booking"], "Branded online booking, unlimited free SMS reminders on Practice and Thrive, and an automated waitlist on Thrive."),
        ("Telehealth", A["telehealth"], "1:1 telehealth included; group telehealth $15 a month per practitioner."),
        ("Cash-pay", A["cash"], "Invoices, superbills, payment requests and gift cards. Packages and memberships on Thrive."),
        ("Dispensing", A["dispense"], "Not described on Jane's public pages."),
        ("Practice finances", A["finance"], "Reporting, payroll and timesheets. Bill pay and spend aren't described."),
        ("Status", A["status"], "Live.")],
  sources=[("Jane home page", "https://jane.app"), ("Jane pricing page", "https://jane.app/pricing")],
  price_q="Jane's plans are $59, $79 and $99 a month, with add-ons such as AI Scribe at $15 per practitioner and Insurance Billing from $20 a month. Arrow is $149 per practitioner a month with the AI scribe included and revenue cycle billed as a percentage of collections, so a small wellness clinic will usually pay less with Jane."),

dict(slug="drchrono", name="DrChrono", group="medical",
  lead="DrChrono, by EverHealth, is an EHR, practice management and billing platform sold in Foundation, Growth and Premium plans quoted per practice. Arrow is a newer, AI-first platform in preview with one plan and a published price.",
  card="EHR, practice management and billing in three quoted plans.",
  them_if=["You need live claims, labs and patient payments today.",
           "You want mobile EHR apps and set monthly allowances for texts, calls and faxes.",
           "You'd like to choose a plan by how much revenue cycle automation you need."],
  us_if=["You want one published price with the AI scribe included, rather than an add-on.",
         "You run cash-pay services, memberships or supplement sales next to insurance visits.",
         "You want vendor bills, card spend and inventory in the same system, and can start with a product in preview."],
  ahead=["It's live. Arrow is in preview on sample data.",
         "Extended lab integration, available as a $30 per provider a month add-on. Arrow has no lab interfaces yet.",
         "Revenue cycle software on the Growth and Premium plans, running against real payers.",
         "Fax, text and phone reminders included in each plan.",
         "Mobile EHR apps."],
  rows=[("Price", A["price"], "Quoted per practice. Published fees include card processing at 3.25% + $0.30, a $5 payments program fee and per-item fees for paper claims and statements."),
        ("Charting", A["scribe"], "EHR in every plan. EverHealth Scribe is an add-on on Foundation and Growth, and part of Premium."),
        ("Billing and claims", A["claims"], "Billing tools on Foundation; revenue cycle software on Growth and Premium."),
        ("Patient engagement", A["inbox"], "Patient portal and app and patient check-in, with 250 to 1,000 text reminders a month depending on plan."),
        ("Labs", A["labs"], "Extended lab integration, $30 per provider a month as an add-on."),
        ("Cash-pay and dispensing", A["cash"] + " " + A["dispense"], "Integrated payments. Memberships and dispensing aren't described on DrChrono's plans page."),
        ("Practice finances", A["finance"], "Not described on DrChrono's plans page."),
        ("Status", A["status"], "Live.")],
  sources=[("DrChrono plans and pricing", "https://www.drchrono.com/pricing")],
  price_q="DrChrono doesn't publish plan prices; Foundation, Growth and Premium are quoted. Its published fees include card processing at 3.25% + $0.30 and $30 per provider a month for extended lab integration. Arrow is $149 per practitioner a month for the platform, with revenue cycle management billed as a percentage of collections, voice AI billed by usage and card processing billed separately."),

dict(slug="elation", name="Elation Health", group="medical",
  lead="Elation Health is an EHR and billing platform for independent primary care, with an AI scribe, patient portal, telehealth and tools for direct primary care and value-based care. Arrow is a newer, AI-first platform in preview that covers primary care and other specialties at a published price.",
  card="EHR and billing for independent primary care and DPC.",
  them_if=["You're an independent primary care practice and want an EHR built around primary care.",
           "You're in value-based contracts and need population health and care collaboration tools.",
           "You need live referrals, integrations and open APIs today."],
  us_if=["You want a published, flat price per practitioner.",
         "You sell supplements, retail or packages as well as memberships.",
         "You want vendor bills, card spend and inventory in the same system, and can start with a product in preview."],
  ahead=["It's live and built for primary care. Arrow is in preview on sample data.",
         "Value-based care tools: population health, care collaboration and referral management through the Elation Provider Network.",
         "Open APIs, webhooks and 300+ integrations. Arrow has no FHIR API or lab interfaces yet.",
         "Telehealth, including group visits. Arrow has no video visits yet.",
         "Elation says its native AI tools are now included in its pricing."],
  rows=[("Price", A["price"], "Personalized pricing from a practice specialist."),
        ("Charting", A["scribe"], "Three-panel EHR with Note Assist, an AI scribe that drafts documentation inside the EHR."),
        ("Billing and claims", A["claims"], "Elation Billing: pre-visit checks, coding support, claims and patient payments."),
        ("Memberships and DPC", A["cash"], "Membership management for direct primary care practices."),
        ("Patient engagement", A["inbox"], "Patient Passport portal for records and messages, scheduling and intake tools."),
        ("Telehealth", A["telehealth"], "Integrated video visits, including group visits."),
        ("Integrations", A["apis"], "Open APIs and webhooks, and 300+ integrations."),
        ("Practice finances", A["finance"], "Practice analytics. Bill pay and spend aren't described on Elation's public pages."),
        ("Status", A["status"], "Live.")],
  sources=[("Elation solutions page", "https://elationhealth.com/solutions"), ("Elation pricing page", "https://elationhealth.com/contact-us/pricing")],
  price_q="Elation doesn't publish prices; a practice specialist sends personalized pricing, and Elation says its native AI tools are included. Arrow is $149 per practitioner a month for the platform, with revenue cycle management billed as a percentage of collections and voice AI billed by usage."),

dict(slug="practice-better", name="Practice Better", group="wellness",
  lead="Practice Better is a platform for nutrition, functional medicine, coaching and other wellness practitioners, built around programs, a client app and published plans from $35 a month. Arrow is a newer, AI-first platform in preview built for medical and hybrid practices, at $149 per practitioner.",
  card="Programs, client app and charting for wellness practitioners.",
  them_if=["You run a nutrition, coaching or wellness practice built around programs, courses and group sessions.",
           "You want a branded client app and are happy to dispense supplements through Fullscript.",
           "You want a low published price and pay only for the add-ons you use."],
  us_if=["You're a licensed or hybrid practice that needs full insurance billing and coding from the note.",
         "You want supplements dispensed from the chart rather than through a separate partner's store.",
         "You want vendor bills, card spend and inventory in the same system, and can start with a product in preview."],
  ahead=["It's live and cheaper for a solo practitioner: plans start at $35 a month.",
         "Programs and courses: fixed-date, self-paced and evergreen. Arrow has none.",
         "A client portal and mobile app on iPhone, iPad and Android.",
         "Live supplement dispensing through the Fullscript integration. Arrow's dispensing is simulated.",
         "Telehealth video chat in every plan."],
  rows=[("Price", A["price"], "Starter, Professional, Plus and Team plans from $35 a month; Team adds practitioners at $50 a month each. The pricing page shows two sets of prices, so check the current one."),
        ("AI notes", A["scribe"], "AI Charting Assistant from $10 a month per practitioner."),
        ("Insurance billing", A["claims"], "Superbills and a Claim.MD integration."),
        ("E-prescribing", A["erx"], "ePrescribe add-on, $49 a month plus $99 onboarding per prescriber."),
        ("Programs", A["groups"], "Fixed-date, self-paced and evergreen programs, packages and group sessions."),
        ("Supplements", A["dispense"], "Through the Fullscript integration."),
        ("Telehealth", A["telehealth"], "Telehealth video chat in every plan."),
        ("Practice finances", A["finance"], "Team reporting and managed billing on Team. Bill pay and spend aren't described."),
        ("Status", A["status"], "Live.")],
  sources=[("Practice Better pricing", "https://practicebetter.io/pricing"), ("Practice Better comparison page", "https://practicebetter.io/compare")],
  price_q="Practice Better's plans start at $35 a month, with add-ons such as the AI Charting Assistant from $10 and ePrescribe at $49. Its pricing page shows two different sets of plan prices, so confirm before you buy. Arrow is $149 per practitioner a month with the AI scribe and e-prescribing included, and voice AI billed by usage."),

dict(slug="ona", name="Ona", group="ai",
  lead="Ona is an AI-first practice platform that, like Arrow, puts the front desk, chart, billing and patient engagement on one patient record. It's live, publishes its prices and lists what it doesn't do. Arrow is in preview and adds the business side of the practice.",
  card="An AI-first practice platform on one record, live today.",
  them_if=["You want an AI-first, one-record platform you can run your practice on today.",
           "You want an AI receptionist, phone system and live e-prescribing with EPCS now.",
           "Your specialty is one Ona lists, such as primary care, behavioral health, functional medicine or med spa."],
  us_if=["You want vendor bills, card spend and inventory next to revenue in the same system.",
         "You want an assistant that answers questions across the chart and the money.",
         "You want patients' own AI assistants to book through an API, and you're willing to start with a product in preview."],
  ahead=["It's live. Arrow is in preview on sample data.",
         "An AI receptionist and phone system that answer real calls. Arrow's voice agent isn't connected to phone lines yet.",
         "Live e-prescribing with EPCS through DoseSpot, labs and imaging. Arrow has neither yet.",
         "Video visits, care plans and chronic care management.",
         "A clinician app on iPhone, and claims through its clearinghouse or a Claim.MD account."],
  rows=[("Price", A["price"], "$130 a month per practitioner seat and $45 per staff seat, 10% off annually. E-prescribing $45 per prescriber, AI receptionist from $100 a month for 400 minutes. 14-day free trial."),
        ("One patient record", "EHR, billing, CRM, dispensing and finances on one record.", "34 tools on one record across the front desk, clinical, engagement, revenue and operations."),
        ("Charting", A["scribe"], "Ambient AI scribe, AI charting, labs, imaging and procedures."),
        ("Front desk", A["booking"], "AI receptionist, phone system and an inbox for calls, texts, email and chat, with online booking and intake."),
        ("Billing and claims", A["claims"], "Eligibility checks at booking and before the visit; professional claims (CMS-1500) through its clearinghouse or Claim.MD."),
        ("E-prescribing", A["erx"], "E-prescribing with EPCS through DoseSpot."),
        ("Cash-pay and supplements", A["cash"] + " " + A["dispense"], "Billing and payments, memberships and packages, supplements and inventory."),
        ("Practice finances", A["finance"] + " " + A["ask"], "Commissions and timesheets, and reports. Bill pay and card spend aren't described."),
        ("What it doesn't do", "No lab interfaces, no FHIR API, no video visits and no logins yet. See the FAQ below.", "Ona lists its own limits: outpatient only, professional claims only, one-on-one video only, no FHIR API, no single sign-on and no outsourced billing.")],
  sources=[("Ona home page", "https://www.ona.health")],
  price_q="Ona publishes its prices: $130 a month per practitioner and $45 per staff seat, with e-prescribing and the AI receptionist as add-ons. Arrow is $149 per practitioner a month, with staff who don't sign notes not charged, and voice AI billed by usage. Which costs less depends on your mix of clinicians, staff and add-ons."),

dict(slug="sis", name="SIS", group="asc",
  lead="SIS has built software for ambulatory surgery centers for over 25 years: case scheduling, an ASC EHR, inventory, preference cards, reporting and revenue cycle services. Arrow is a newer, AI-first platform in preview that now has its own surgery center workflows, running on a sample eye surgery center.",
  card="Long-standing software for ambulatory surgery centers.",
  them_if=["You run an ambulatory surgery center and need a live system with real claims, supplier orders and interfaces today.",
           "You want billing, coding and transcription handled by the vendor's revenue cycle team.",
           "You need interfaces to a large set of third-party systems."],
  us_if=["You want the clinic and the surgery center on one record: the visit, the case, the op note and the claim.",
         "You want the op note drafted from the preference card and the facility claim built when the surgeon signs.",
         "You want a flat, published price per practitioner, and can start with a product in preview."],
  ahead=["It's live, with over 25 years in the ASC market. Arrow's surgery center workflows run on sample data.",
         "SIS Complete interfaces with 150+ third-party solutions, according to SIS. Arrow has no lab, hospital or device interfaces yet.",
         "Inventory management that creates and sends purchase orders to real suppliers. Arrow's purchase orders are simulated.",
         "Revenue Cycle Services with billing, coding and transcription experts. Arrow has no billing service, and its claims are simulated.",
         "Arrow can't print a UB-04 yet, and credentialing and accreditation tasks are still planned."],
  rows=[("Price", A["price"], "Not published. SIS offers a demo and an ROI calculator."),
        ("Case scheduling", "Case board and block time by room and surgeon, with chart prep that finds missing documents and drafts the requests.", "Electronic case requests and scheduling in SIS Office."),
        ("Clinical record", "Case record with time-out, anesthesia record and discharge. The op note is drafted from the preference card for the surgeon to sign.", "SIS Charts, an ASC EHR, with preference cards and SIS Scribe."),
        ("Preference cards and supplies", "Preference cards with case costing, and implant stock with a lot and serial log. Supplier orders are simulated.", "Preference cards in the EHR, and inventory management that creates and sends purchase orders to suppliers."),
        ("Billing", "Facility claim (837I or 837P) built when the note is signed. Simulated in the preview; no clearinghouse yet, and no printable UB-04.", "Revenue Cycle Services: tech-enabled billing, coding and transcription."),
        ("Patients and families", "Pre-op forms in the patient app and a lobby family board. Texts are simulated; questionnaire editing is planned.", "SIS Exchange patient portal for pre- and post-op questionnaires, instructions and reminders."),
        ("Reporting", A["ask"], "SIS Insights self-service reporting with templates and visualizations."),
        ("Status", A["status"], "Live, with 150+ third-party interfaces.")],
  sources=[("SIS ASC software page", "https://www.sisfirst.com/sis-asc")],
  price_q="SIS doesn't publish prices; it offers a demo and an ROI calculator. Arrow is $149 per practitioner a month for the platform, including the surgery center workflows, with revenue cycle management billed as a percentage of collections, which are in preview on sample data."),
]

GROUPS = [("medical", "Medical EHR and billing platforms", "For insurance-based and hybrid medical practices."),
          ("wellness", "Therapy, wellness and allied health", "Booking-first tools with low published prices."),
          ("ai", "AI-first practice platforms", "Newer platforms built around AI and one patient record."),
          ("asc", "Surgery centers", "Software built for ambulatory surgery centers.")]


def build(g):
    E, page, ctaband, BRAND, lp = g["E"], g["page"], g["ctaband"], g["BRAND"], g["lp"]
    chk = lp.si("check", "ok")
    ext = ' rel="noopener" target="_blank"'

    def hero(eye, h1, sub):
        return (f'<section class="sx-hero"><div class="sx-hc"><p class="sx-eye">{eye}</p><h1 class="sx-h1">{h1}</h1><p class="sx-sub">{sub}</p>'
                f'<p class="sx-btns"><a class="lbtn" href="/demo">Book a demo{lp.ARROW}</a><a class="sx-ghost" href="/trial">Start 14-day free trial</a></p></div></section>')

    def ul(items, icon):
        return '<ul class="sx-list">' + "".join(f'<li>{icon}<span>{E(x)}</span></li>' for x in items) + "</ul>"

    honesty = (f'<p class="sx-note">Competitor details come from each vendor\'s own public pages, checked on {CHECKED}, and may have changed since. '
               f'Check with the vendor before you decide. Trademarks belong to their owners, and {BRAND} isn\'t affiliated with them.</p>')

    # ---------------- index
    secs = ""
    for key, h, p in GROUPS:
        cards = "".join(f'<a class="catcard" href="/compare/{c["slug"]}"><span class="ptag">Comparison</span><h3>{BRAND} vs {E(c["name"])}</h3><p>{E(c["card"])}</p><span class="arrow">Compare</span></a>'
                        for c in C if c["group"] == key)
        if key == "medical":
            cards += f'<a class="catcard" href="/replace-your-stack"><span class="ptag">Comparison</span><h3>{BRAND} vs separate tools</h3><p>The 15+ tools most practices run today, and what changes on one platform.</p><span class="arrow">See the stack</span></a>'
        secs += f'<section class="sx-sec"><div class="sx-head"><h2>{E(h)}</h2><p>{E(p)}</p></div><div class="grid g2">{cards}</div></section>'
    body = hero("Compare", f"{BRAND} compared with other practice software",
                f"Side-by-side comparisons with {len(C)} platforms practices often look at. Each page says where the other product is ahead today, because {BRAND} is in preview and runs on sample data.")
    body += secs + f'''<section class="sx-sec sx-row"><div><h2>How we write these</h2></div><div><ul class="sx-list">
<li>{chk}<span>Competitor facts and prices come only from their own public pages, linked on each comparison, and the date we checked them.</span></li>
<li>{chk}<span>Where {BRAND} is in preview, simulated or missing a feature, the table says so.</span></li>
<li>{chk}<span>Every page lists where the other product is ahead, and who should pick it.</span></li>
<li>{chk}<span>If something here is wrong or out of date, tell us at <a href="/demo">the demo page</a> and we'll fix it.</span></li></ul>{honesty}</div></section>{ctaband()}'''
    page("/compare", f"Compare practice platforms | {BRAND}", body,
         f"Honest comparisons of {BRAND} with athenahealth, Tebra, ModMed, DrChrono, Elation, SimplePractice, Jane, Practice Better, Ona and SIS, with prices from their own pages.",
         crumbs=[("Compare", "/compare")], priority=0.7)

    # ---------------- one page per competitor
    for c in C:
        n = E(c["name"])
        rows = "".join(f'<div class="rw"><div class="cap">{E(a)}</div><div>{E(b)}</div><div>{E(x)}</div></div>' for a, b, x in c["rows"])
        src = ", ".join(f'<a href="{E(u)}"{ext}>{E(t)}</a>' for t, u in c["sources"])
        others = "".join(f'<a class="chip" href="/compare/{o["slug"]}">{BRAND} vs {E(o["name"])}</a>' for o in C if o is not c)
        faq = [
            (f"Is {BRAND} a good {c['name']} alternative?", f"It depends on what you need now. {BRAND} is in preview on sample data, so it isn't yet a drop-in replacement for a live system. If " + c["them_if"][0][0].lower() + c["them_if"][0][1:].rstrip(".") + f", {c['name']} is the safer choice today. If you want one record and one price for the chart, billing, messaging, dispensing and practice finances, {BRAND} is worth a look."),
            (f"How much does {c['name']} cost compared with {BRAND}?", c["price_q"]),
            (f"Can {BRAND} move my data from {c['name']}?", f"Yes. Data migration is free: our team exports your patients, charts, documents, balances and appointments, maps them and imports them, then trains each role before go-live. We agree the date with you on a walkthrough."),
            (f"What doesn't {BRAND} do yet?", g["HOME_FAQ"][-1][1]),
        ]
        faqh = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in faq)
        body = hero(f'<a href="/compare">Compare</a><span>/</span>{BRAND} vs {n}', f"{BRAND} vs {n}", E(c["lead"]))
        body += f'''
<section class="sx-sec"><div class="sx-head"><h2>Which one fits your practice</h2><p>Looking for {"an" if c["name"][0] in "AEIOUaeiou" or c["name"] == "SIS" else "a"} {n} alternative? Start here.</p></div>
<div class="grid g2"><div class="wcard"><h3 class="h4">Pick {n} if</h3>{ul(c["them_if"], chk)}</div><div class="wcard" style="background:var(--ariya-tint)"><h3 class="h4">Consider {BRAND} if</h3>{ul(c["us_if"], chk)}</div></div></section>
<section class="sx-sec sx-row"><div><h2>Where {n} is ahead today</h2><p style="margin-top:12px">{BRAND} is in preview. These are the things {n} does now that {BRAND} doesn't, or doesn't yet.</p></div><div>{ul(c["ahead"], lp.si("alert", "warn"))}</div></section>
<section class="sx-sec"><div class="sx-head"><h2>Side by side</h2><p>{BRAND} as it is in the preview today, next to {n} as its own pages describe it.</p></div>
<div class="ctable c3"><div class="hd"><div>&nbsp;</div><div>{BRAND}</div><div>{n}</div></div>{rows}</div>
<p class="sx-note">Sources for {n}: {src}, checked on {CHECKED}.{' See the <a href="/specialties/asc">surgery center page</a> for what Arrow covers today and what is planned.' if c['slug'] == 'sis' else ''} {BRAND}: the <a href="/integrations">integrations</a> and <a href="/security">security</a> pages list what's built and what's planned.</p>{honesty}</section>
<section class="sx-sec sx-faq"><h2>{BRAND} vs {n} questions</h2><div class="faq">{faqh}</div></section>
<section class="sx-sec sx-row"><div><h3>More comparisons</h3></div><div class="chips">{others}<a class="chip" href="/replace-your-stack">{BRAND} vs separate tools</a><a class="chip more" href="/compare">All comparisons</a></div></section>
{ctaband(f"See {BRAND} next to {c['name']} on your own workflows.")}'''
        title = f"{BRAND} vs {c['name']}: {c['name']} alternative | {BRAND}"
        if len(title) > 60: title = f"{BRAND} vs {c['name']} comparison | {BRAND}"
        page(f"/compare/{c['slug']}", title, body,
             f"{BRAND} vs {c['name']}, side by side: price, charting, billing, patient messaging and more, from {c['name']}'s own pages. Plus where {c['name']} is ahead today.",
             crumbs=[("Compare", "/compare"), (f"vs {c['name']}", f"/compare/{c['slug']}")], priority=0.7)
