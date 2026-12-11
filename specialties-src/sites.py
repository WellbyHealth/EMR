"""The words and screens for each "Arrow for <specialty>" site (build.py is the template).

Rules (Dec 11, Yaniv and the surgery site's review):
- Every screen is a real capture from the specialty's own sample practice in the app ("app" below). A screen name like
  "visit" means visit--<app>. build.py refuses a screen from any other practice, so no primary care fax ever shows in
  a spine site.
- Every line in the module tour is something the screen beside it shows.
- No pricing and no traction claims. Nothing that isn't built is described as live.
- One call to action: Book a demo.

Fields: slug (folder), sub (subdomain), label ("Arrow for <label>"), app (sample practice), call (main site sample call,
or None), photo (img/spec/<photo>), and the copy for each section. All names and data are fictional sample data.
"""

DOMAIN = "runonarrow.com"

SITES = [
# ================================================================== primary care
dict(
    slug="primary-care", sub="primarycare", label="Primary Care", app="primary-care", call="primary-care", demo_spec="primary-care",
    photo="primary-care", photo_x="30%", photo_alt="A family doctor listening to a patient's lungs in a bright exam room",
    tagline="The AI-native operating system for primary care practices.",
    desc=("The AI-native operating system for primary care: EHR and ambient scribe, scheduling, claims and collections, "
          "chronic care management and an AI front desk on one platform. Stay independent and replace five or more vendors with Arrow."),
    own="patients",
    h1='The AI-native operating system<br class="hq-br"> for primary care',
    trio=("Family medicine", "Internal medicine"),
    lead="Full panels, shorter days, and every visit billed.",
    para=("One platform for the whole practice: the EHR and ambient scribe, scheduling, billing and collections, "
         "chronic care management and the front desk, built AI-first. You stay independent, with no network to join."),
    modules=[
        ("Before the visit", [
            ("Scheduling", "Staff, Anna and online booking fill one calendar for every clinician.", "schedule", "the day by clinician, with visits booked by staff, the voice agent and online"),
            ("Inbox", "Calls, texts, WhatsApp and portal messages in one inbox, with symptoms sent to a nurse.", "inbox", "the unified inbox with every channel, a travel visit request and a drafted reply"),
            ("Faxes", "Discharge summaries and consult notes matched to the right chart for staff to file.", "referrals", "the fax inbox with a hospital discharge summary matched to a patient"),
        ]),
        ("The visit", [
            ("Patient chart", "A written summary, A1c and blood pressure trends and next steps on one record.", "patient", "a diabetes patient's chart with a summary, A1c and blood pressure trends"),
            ("AI scribe", "The note drafts while you talk, with care gaps flagged. You confirm each item and sign.", "visit", "a chronic care visit with the drafted note and flagged care gaps to confirm"),
            ("Results", "Abnormal labs listed first, each read and acted on.", "results", "lab results to review, with an abnormal A1c and lipid panel first"),
        ]),
        ("Getting paid", [
            ("Care management", "Chronic care minutes counted toward each billing code, with claims ready to build.", "care", "chronic care management with each patient's minutes toward the billing code"),
            ("Claims", "Claims checked before they go out, with a fix drafted for every denial.", "rcm", "the claims board with a coordination of benefits denial and its fix"),
            ("Owner view", "Revenue, expenses and margin, one question at a time.", "owner", "the owner view with revenue, expenses, margin and cash"),
        ]),
    ],
    buyers_h=("Every age, every payer, one record.", "From the annual physical to the chronic care call between visits."),
    buyers=[
        ("For family medicine", "Independent family practices, from a solo doctor to several locations.", [
            "Annual wellness and sick visits on one schedule, booked by staff, Anna or online",
            "Notes drafted while you talk, with care gaps flagged in the room",
            "Abnormal labs first, with the follow-up drafted",
            "Recalls for overdue wellness visits and A1c checks, sent by text",
            "Copays and balances collected by text-to-pay",
            "Replaces athenahealth or eClinicalWorks plus the tools around them",
        ]),
        ("For internal medicine", "Practices that carry long problem lists and many chronic patients.", [
            "Every lab trended over years on the chart",
            "Chronic care minutes counted toward each billing code",
            "Residents' and students' notes routed for the attending's cosign",
            "Faxes and referrals matched to the right patient",
            "Claims scrubbed before they go out, with denials fixed",
            "Medicare, commercial and self-pay on one ledger",
        ]),
    ],
    leaks_h=("Primary care runs on thin margins.", "Small leaks add up across thousands of visits."),
    leaks=[
        ("Care gaps nobody bills for.", "Arrow flags the overdue A1c, eye exam or screening while the patient is in the room, and adds the order when you confirm.", "visit", "the scribe flagging an A1c above goal and an overdue diabetic eye exam"),
        ("Chronic care minutes never counted.", "Time spent between visits is logged by patient, so each month's CCM claims are ready to build, not lost.", "care", "chronic care minutes by patient toward each billing code"),
        ("Denials worked months later.", "Each denied claim comes back with the reason and a drafted fix, the same week.", "", ""),
        ("Phones that ring out.", "Anna answers every call, books on the live schedule and sends symptoms to a nurse.", "", ""),
        ("Lapsed patients nobody calls.", "Recall campaigns find who is overdue and text them a link to book.", "", ""),
    ],
    layers_h=("The visit, the claim and the follow-up.", "Three jobs that usually live in three systems and a billing company. In Arrow they share one record, so nothing is typed twice."),
    layers=[
        ("Note", "Drafted while you talk", "The scribe listens to the visit and drafts the note, the orders and the codes. Vitals, care gaps and prescriptions wait for you to confirm. Nothing is filed until you sign.", "visit", "a drafted visit note with vitals and care gaps waiting to be confirmed"),
        ("Billing", "Coded and billed from the note", "Billing is built in, not bolted on. The signed note becomes a claim, checked against payer rules, and each denial comes back with its fix drafted.", "rcm", "the claims board, from coverage check to paid"),
        ("Follow-up", "Between visits, counted", "Results, care plans and chronic care minutes stay on the chart, so the follow-up happens and the time is billed.", "care", "chronic care management with minutes toward each code"),
    ],
    case_h=("A diabetes follow-up, from the first call to the paid claim.", "Your clinicians make every clinical call. Arrow does the paperwork around it."),
    case=[
        ("Call", "Anna answers at 6:40 am and books the visit on the live schedule."),
        ("Intake", "A text link collects medicines, insurance and the reason for the visit."),
        ("Visit", "The doctor talks; the note drafts, with the A1c trend and the overdue eye exam flagged."),
        ("Orders", "Labs and the referral go out when the doctor confirms them."),
        ("Claim", "The signed note becomes a checked claim. The copay was collected at check-in."),
        ("Results", "The labs come back and the abnormal ones are listed first."),
        ("Between visits", "Care management minutes are logged toward the month's CCM claim."),
        ("Recall", "Three months later, a text asks the patient to book the next check-in."),
    ],
    spot=("Chronic care management", "Bill for the care you already give between visits.", "Most practices do the work and never claim it.",
          ["Enrolled patients, consent and care plans on one list", "Minutes logged by patient, with a timer", "Each code's threshold tracked through the month",
           "Claims built when the minutes are reached", "Medicare rates shown before you build the claim"], "care", "chronic care management with minutes and claims ready to build"),
    stack_h=("Most practices run on five or more systems.", "None of them share the patient, and time leaks at every handoff."),
    stack=[("EHR", "athenahealth, eClinicalWorks"), ("AI scribe", "A separate subscription"), ("Phones", "Another login"), ("Texting and reminders", "Another vendor"),
           ("Billing company", "A share of collections"), ("Clearinghouse", "Another contract"), ("CCM tracking", "A spreadsheet")],
    one=["One login for the whole practice", "One record from the first call to the paid claim", "Billing built in, not a separate company", "One vendor to call",
         "Free data migration, and live in under a week", "Independent: no network to join, no ownership to give up"],
    why=("Primary care doctors carry more patients and more paperwork than anyone in medicine, and the systems around them were built for billing, not for care. "
         "We're building Arrow so the note, the claim and the follow-up live in one place, and so your day goes back to patients."),
    faq=[
        ("Does Arrow do our billing?", "Yes. Billing is built in. The signed note becomes a claim, checked against payer rules, and each denial comes back with its fix drafted. Your team reviews the work instead of keying it in."),
        ("Can Arrow track chronic care management?", "Yes. Arrow logs CCM minutes by patient, tracks each code's threshold through the month and builds the claim when the minutes are reached."),
        ("Do residents and students work in Arrow?", "Yes. Trainees write notes under a supervising clinician, and those notes wait for the attending's attestation and cosign."),
    ],
    incumbent="athenahealth or eClinicalWorks",
    close="Book a demo and see your own day in Arrow.",
),

# ================================================================== dental
dict(
    slug="dental", sub="dental", label="Dental", app="dental", call="dental", demo_spec="dental",
    photo="dental", photo_x="62%", photo_alt="A dentist and an assistant treating a patient in a calm, bright operatory",
    tagline="The AI-native operating system for dental and orthodontic practices.",
    desc=("The AI-native operating system for dental and orthodontic practices: the tooth chart, scheduling by operatory, "
          "treatment plans priced against the patient's plan, insurance claims, recalls and an AI front desk on one platform."),
    own="schedule",
    h1='The AI-native operating system<br class="hq-br"> for dental practices',
    trio=("General", "Ortho"),
    lead="Full chairs, no missed calls, and every plan priced before the patient says yes.",
    para=("One platform for the whole office: the tooth chart and notes, scheduling by provider, insurance and patient balances, "
         "recalls and the front desk, built AI-first. You stay independent, with no DSO to join."),
    modules=[
        ("Front desk", [
            ("Scheduling", "Dentists and hygienists side by side, booked by staff, Anna or the patient.", "schedule", "the day by dentist, orthodontist and hygienist, with cleanings, fillings and ortho adjustments"),
            ("Inbox", "Calls, texts and portal messages in one inbox, with emergencies first.", "inbox", "the inbox with an urgent cracked tooth and the patient's plan beside the thread"),
            ("Today", "The morning briefing: the emergency, notes to sign, denials with fixes ready.", "today", "the dentist's morning briefing with an urgent broken tooth and the day's schedule"),
        ]),
        ("The chair", [
            ("Tooth chart", "Decay, fillings and crowns charted, with the plan priced against the patient's dental plan.", "tooth", "the tooth chart with decay and existing fillings, and the treatment plan with the plan's remaining benefit"),
            ("Clinical notes", "The exam note drafts from the visit. The dentist confirms each item and signs.", "visit", "a new patient exam with the drafted note and charges waiting to be confirmed"),
            ("Patient chart", "Problems, medicines, allergies and the treatment history on one record.", "chart", "a patient's chart with a summary and an antibiotic to confirm"),
        ]),
        ("Getting paid", [
            ("Claims", "Claims with the right CDT codes, with a fix drafted for every denial.", "rcm", "dental claims with Delta, MetLife and Guardian, and a denial with its fix"),
            ("Recalls", "Hygiene recalls and unscheduled treatment worked by text until they book.", "crm", "recall and win-back campaigns for the dental office"),
            ("Owner view", "Production, collections and margin, one question at a time.", "owner", "the owner view with revenue, expenses and margin"),
        ]),
    ],
    buyers_h=("General dentistry and orthodontics, one schedule.", "Hygiene, restorative and ortho adjustments, all on the same record."),
    buyers=[
        ("For general dentistry", "Independent offices with dentists and hygienists, one location or several.", [
            "Operatory schedule with hygiene and restorative side by side",
            "Tooth chart with the plan priced against the patient's dental plan",
            "Six-month recalls texted until the patient books",
            "Emergencies triaged from the inbox, with same-day times offered",
            "Claims with CDT codes and denial fixes drafted",
            "Replaces Dentrix or Eaglesoft plus the add-ons around them",
        ]),
        ("For orthodontics", "Ortho practices and general offices with an orthodontist on staff.", [
            "Adjustments booked in short blocks on the same calendar",
            "Loose bracket and wire calls answered after hours",
            "Retainer and appliance sales at checkout",
            "Contracts and payment plans with balances by text",
            "Parents and patients texted from one thread",
            "Starts and stalled cases visible to the doctor",
        ]),
    ],
    leaks_h=("Dentistry is a full schedule business.", "Every empty chair and unscheduled plan is money left behind."),
    leaks=[
        ("Treatment planned, never scheduled.", "The plan is priced against the patient's plan in the chair, so they see their share before they leave, and the unscheduled ones get a text.", "tooth", "the treatment plan priced against the patient's remaining benefit"),
        ("Recalls that slip a season.", "Hygiene recalls are worked by text until the patient books, and the campaign shows what it brought in.", "crm", "recall campaigns with the visits they booked"),
        ("Benefits that expire in December.", "Patients with benefits left this year get a reminder before they reset.", "", ""),
        ("Calls that go to voicemail at 8 pm.", "Anna answers after hours, moves cleanings and books emergencies on the live schedule.", "", ""),
        ("Denials nobody works.", "Each denied claim comes back with the reason and a drafted fix the same week.", "", ""),
    ],
    layers_h=("The chart, the claim and the recall.", "Three jobs that usually live in practice management software, a billing service and a texting tool. In Arrow they share one record."),
    layers=[
        ("Chart", "Charted in the chair", "Decay, existing work and the plan go on the tooth chart. The exam note drafts from the visit, and the dentist confirms each item and signs.", "tooth", "the tooth chart and the treatment plan"),
        ("Billing", "Coded and billed from the note", "Billing is built in. The signed note becomes a claim with its CDT codes, and each denial comes back with the fix drafted.", "rcm", "dental claims, from coverage check to paid"),
        ("Recall", "Back in the chair in six months", "Recall and unscheduled treatment campaigns text the patient until they book, and show the visits they booked.", "crm", "recall campaigns and where bookings came from"),
    ],
    case_h=("A cracked molar, from the evening call to the crown seat.", "Your dentists make every clinical call. Arrow does the paperwork around it."),
    case=[
        ("Call", "A patient bites down on something and calls at 8 pm. Anna books the first opening."),
        ("Inbox", "The message is marked urgent, with the patient's plan beside it."),
        ("Exam", "Bitewings show decay into the dentin. The note drafts while the dentist talks."),
        ("Plan", "The crown and filling are charted and priced against the plan's remaining benefit."),
        ("Accepted", "The patient sees their share, signs, and pays the deposit by text."),
        ("Claim", "The crown prep claim goes out with its codes. Any denial comes back with a fix."),
        ("Seat", "The lab case returns and the seat visit is booked."),
        ("Recall", "Six months later, a text asks them to book their cleaning."),
    ],
    spot=("The tooth chart", "Chart the mouth, price the plan, book the work.", "In one screen, in the chair.",
          ["Decay, fillings, crowns, root canals and missing teeth by tooth", "Probing depths on the same chart", "Treatment plan phased by priority",
           "Each line priced against the patient's dental plan", "The plan's remaining benefit for the year in view"], "tooth", "the tooth chart with the treatment plan priced"),
    stack_h=("Most dental offices run on five or more systems.", "None of them share the patient, and production leaks at every handoff."),
    stack=[("Practice software", "Dentrix, Eaglesoft, Open Dental"), ("Phones", "Another login"), ("Reminders and texting", "Another vendor"),
           ("Insurance verification", "Payer portals and phone calls"), ("Billing service", "A share of collections"), ("Reviews and marketing", "Another subscription")],
    one=["One login for the whole office", "One record from the first call to the crown seat", "Insurance and patient balances built in", "One vendor to call",
         "Free data migration, and live in under a week", "Independent: no DSO to join, no ownership to give up"],
    why=("Independent dental offices compete with groups that have whole departments for the phones, insurance and recalls. "
         "We're building Arrow so a single office has the same reach: every call answered, every plan priced and every recall worked, from one place."),
    faq=[
        ("Does Arrow price treatment plans against insurance?", "Yes. Each line of the plan shows the fee, the plan's share and the patient's share, with the plan's remaining benefit for the year in view."),
        ("Does Arrow work for orthodontics?", "Yes. Ortho adjustments, appliances and payment plans run on the same schedule and record as general dentistry."),
        ("We have several locations. Does that work?", "Yes. Every location is in one account, with each one's schedule and numbers side by side. Larger groups can see runonarrow.com/dental-groups."),
    ],
    incumbent="Dentrix or Eaglesoft",
    close="Book a demo and see your own schedule in Arrow.",
),

# ================================================================== orthopedics
dict(
    slug="orthopedics", sub="ortho", label="Orthopedics", app="spine-ortho", call="orthopedics", demo_spec="orthopedics",
    photo="orthopedics", photo_x="40%", photo_alt="An orthopedic surgeon examining a patient's knee in a bright exam room",
    tagline="The AI-native operating system for orthopedic and spine practices.",
    desc=("The AI-native operating system for orthopedic and spine practices: the EHR and scribe, referrals and faxes, prior auths, "
          "injections, claims and surgeon payouts on one platform. Stay independent and replace five or more vendors with Arrow."),
    own="cases",
    h1='The AI-native operating system<br class="hq-br"> for orthopedic practices',
    trio=("Joints", "Spine"),
    lead="From the referral fax to the surgeon's payout, on one record.",
    para=("One platform for the clinic and the cases: the EHR and scribe, referrals, prior auths, billing and collections, "
         "the front desk and physician payouts, built AI-first. You stay independent, with no network to join."),
    modules=[
        ("Before the visit", [
            ("Faxes and referrals", "MRI reports and referral letters matched to the right patient for staff to file.", "referrals", "the fax inbox with a lumbar MRI report matched to a patient"),
            ("Scheduling", "Each surgeon's clinic and block days on one calendar.", "schedule", "the day by surgeon, with consults, follow-ups and injections"),
            ("Inbox", "Post-op calls and texts, with fevers and wound concerns sent to the nurse first.", "inbox", "the inbox with an urgent fever after fusion routed to nursing"),
        ]),
        ("The visit", [
            ("AI scribe", "The note drafts while you talk. You confirm each item and sign.", "visit", "a spinal stenosis follow-up with the drafted note and charges to confirm"),
            ("Injections", "Facet and epidural injections planned on the back map, with the dose and lot at each level.", "procback", "lumbar facet injections charted on the back map with the dose at each level"),
            ("Patient chart", "History, imaging, medicines and the plan on one record.", "chart", "a patient's chart with a meniscus tear and an antibiotic to confirm"),
        ]),
        ("Getting paid", [
            ("Prior auths", "Cases that need a prior auth are caught, with the request drafted from the chart.", "auths", "claims filtered to prior auths, each with the request drafted"),
            ("Claims", "Claims checked before they go out, with a fix drafted for every denial.", "rcm", "the claims board with workers' comp and out-of-network claims"),
            ("Physician payouts", "Each surgeon's pay worked out from what was collected.", "payouts", "physician payouts split across surgery, anesthesia and the facility"),
        ]),
    ],
    buyers_h=("Joints, spine and sports, one record.", "The clinic, the injection suite and the OR see the same patient."),
    buyers=[
        ("For orthopedic groups", "Joint replacement, sports medicine and general orthopedics.", [
            "Consults, follow-ups and post-op checks on one calendar",
            "Notes drafted from the visit, signed in two clicks",
            "Prior auths caught at booking, with the request drafted",
            "Workers' comp and out-of-network claims on one board",
            "DME like braces and cold therapy sold at checkout",
            "Replaces ModMed or athena plus the tools around them",
        ]),
        ("For spine practices", "Spine surgeons, physiatrists and interventional pain.", [
            "MRI reports and referral faxes matched to the patient",
            "Facet and epidural injections charted by level and dose",
            "Fever and wound calls after fusion routed to the nurse",
            "Out-of-network benefits checked before the case",
            "Primary and assistant surgeon splits in payouts",
            "Physical therapy referrals sent from the chart",
        ]),
    ],
    leaks_h=("Orthopedics pays well.", "Getting all of it is the hard part."),
    leaks=[
        ("The auth is missing when the claim goes out.", "Arrow catches each case that needs a prior auth and drafts the request from the chart, before the denial, not after.", "auths", "prior auths drafted from the chart"),
        ("Referrals sitting in the fax tray.", "Faxes are read and matched to the patient, so a new referral becomes a booked consult instead of a stack.", "referrals", "a referral fax matched to a patient"),
        ("Injections without the lot on the record.", "Each injection point carries its drug, dose and lot, taken from inventory by the lot that expires first.", "", ""),
        ("Out-of-network money that arrives months later.", "Out-of-network benefits are checked before the case, and IDR cases are tracked to the award.", "", ""),
        ("Surgeon pay in a spreadsheet.", "Payouts split collections by contract, so month end isn't one person's weekend.", "", ""),
    ],
    layers_h=("The visit, the billing and the payout.", "Three jobs that usually live in three systems, a billing company and a spreadsheet. In Arrow they share one record."),
    layers=[
        ("Note", "Drafted from the visit", "The scribe drafts the note, the exam and the codes while you talk. Orders, injections and prescriptions wait for you to confirm, and nothing is filed until you sign.", "visit", "a spine follow-up with the drafted note"),
        ("Billing", "Coded and billed from the note", "Billing is built in, not bolted on. The signed note becomes a claim checked against payer rules, prior auths are tracked, and each denial comes back with its fix drafted.", "rcm", "the claims board with prior auths, denials and fixes"),
        ("Payout", "Split from what was collected", "Collections split per patient and CPT across surgeon, assistant, anesthesia and the facility, with draws and overhead on each line.", "payouts", "physician payouts from collections"),
    ],
    case_h=("A lumbar stenosis patient, from the MRI fax to the surgeon's payout.", "Your surgeons make every clinical call. Arrow does the paperwork around it."),
    case=[
        ("Referral", "The MRI report arrives by fax and is matched to the patient."),
        ("Consult", "The surgeon talks; the note drafts, with the exam and the plan."),
        ("Injection", "An epidural is charted by level and dose, with the lot taken from inventory."),
        ("Prior auth", "When surgery is next, the auth request is drafted from the note and tracked."),
        ("Booked", "The case goes on the surgeon's block day. The estimate goes to the patient first."),
        ("After", "A fever call on day 6 goes to the nurse line within minutes."),
        ("Claim", "Claims go out from the signed notes, with denials fixed the same week."),
        ("Payout", "When the money lands, the surgeon's share is split by contract."),
    ],
    spot=("Physician payouts", "Every surgeon's pay, worked out from what came in.", "No more month-end spreadsheet only one person understands.",
          ["14 contract formulas, from flat percentages to tiered splits", "Primary and assistant surgeon splits", "IDR awards split from the day the dispute opens",
           "Salary draws carried forward, expenses owed back", "A statement every surgeon can follow line by line"], "payouts", "physician payouts with each surgeon's share"),
    stack_h=("Most orthopedic groups run on five or more systems.", "None of them share the patient, and money leaks at every handoff."),
    stack=[("EHR", "ModMed, athena"), ("AI scribe", "A separate subscription"), ("Prior auths", "Payer portals and phone calls"), ("Faxes", "A fax server and a tray"),
           ("Billing company", "A share of collections"), ("Payouts", "Excel, every month"), ("Phones and texting", "Another login")],
    one=["One login for the clinic and the cases", "One record from referral to payout", "Billing built in, not a separate company", "One vendor to call",
         "Free data migration, and live in under a week", "Independent: no network to join, no ownership to give up"],
    why=("Orthopedic surgeons do some of the most valuable work in medicine, then lose hours and real money to faxes, portals and spreadsheets. "
         "We're building Arrow so the referral, the auth, the note, the claim and the payout live in one place."),
    faq=[
        ("Does Arrow track prior auths?", "Yes. Cases that need a prior auth are flagged, the request is drafted from the chart, and its status is tracked on the claims board."),
        ("Can Arrow handle workers' comp and out-of-network claims?", "Yes. Workers' comp, in-network and out-of-network claims sit on the same board, and out-of-network benefits are checked before the case. Arrow tracks IDR cases but doesn't file disputes for you."),
        ("Do we need Arrow's EHR to use physician payouts?", "No. Payouts can run beside your current EHR from CSV, Excel or 835 files."),
    ],
    incumbent="ModMed or athena",
    close="Book a demo and we'll show you your own leakage.",
),

# ================================================================== dermatology
dict(
    slug="dermatology", sub="derm", label="Dermatology", app="dermatology", call="dermatology", demo_spec="dermatology",
    photo="dermatology", photo_x="62%", photo_alt="A dermatologist examining a spot on a patient's forearm",
    tagline="The AI-native operating system for dermatology practices.",
    desc=("The AI-native operating system for dermatology: medical and cosmetic visits on one schedule, the body and face map, "
          "pathology tracked to the lesion, claims and cash-pay on one bill, and an AI front desk."),
    own="clinic",
    h1='The AI-native operating system<br class="hq-br"> for dermatology',
    trio=("Medical", "Cosmetic"),
    lead="Medical and cosmetic dermatology on one schedule and one bill.",
    para=("One platform for the whole practice: charting on the face and body map, pathology, scheduling, insurance and cash-pay billing, "
         "and the front desk, built AI-first. You stay independent, with no private equity roll-up to join."),
    modules=[
        ("Before the visit", [
            ("Scheduling", "Skin checks, biopsies and cosmetic consults on one calendar.", "schedule", "the day by dermatologist, Mohs surgeon and PA, with acne follow-ups, biopsies and cosmetic consults"),
            ("Inbox", "Photos of rashes and moles arrive with the message, and urgent ones go to a nurse.", "inbox", "the inbox with a spreading rash marked urgent and the patient's problems beside it"),
            ("Patient chart", "Problems, isotretinoin labs and prescriptions on one record.", "chart", "a patient's chart with isotretinoin and lipid results to confirm"),
        ]),
        ("The visit", [
            ("AI scribe", "The note drafts while you talk, with labs to order flagged. You confirm and sign.", "visit", "an acne follow-up with the drafted note and a flagged potassium check"),
            ("Face and body map", "Each injection point and dose charted, with the lot taken from inventory.", "procmap", "a neurotoxin treatment charted on the face map, with units per point and the lot"),
            ("Pathology", "Biopsy results listed first when abnormal, each tracked back to the lesion.", "results", "results with an abnormal shave biopsy waiting for review"),
        ]),
        ("Getting paid", [
            ("Claims", "Biopsies and office visits coded from the note, with a fix drafted for every denial.", "rcm", "dermatology claims with biopsy codes and a denial with its fix"),
            ("Growth", "Skin check recalls and cosmetic campaigns that show the visits they booked.", "crm", "recall and cosmetic campaigns with the visits they booked"),
            ("Owner view", "Medical and cosmetic revenue, expenses and margin in one view.", "owner", "the owner view with revenue, expenses and margin"),
        ]),
    ],
    buyers_h=("Medical and cosmetic, one record.", "The skin check, the biopsy and the Botox touch-up share the same chart."),
    buyers=[
        ("For medical dermatology", "General and surgical dermatology, Mohs and PAs.", [
            "Biopsies charted on the body map, with pathology tracked to the lesion",
            "Notes drafted from the visit, signed in two clicks",
            "Isotretinoin labs and iPLEDGE steps on the chart",
            "Skin check recalls by text",
            "Claims coded from the note, with denials fixed",
            "Replaces ModMed EMA plus the tools around it",
        ]),
        ("For cosmetic dermatology", "Injectables, lasers and skincare beside the medical practice.", [
            "Units and syringes charted on the face map by point",
            "Product taken from inventory by lot",
            "Before and after photos side by side",
            "Insurance and cash-pay on one invoice",
            "Skincare retail at checkout",
            "Campaigns for cosmetic launches and touch-ups",
        ]),
    ],
    leaks_h=("Dermatology runs on volume and follow-through.", "A missed path result or recall costs more than the visit."),
    leaks=[
        ("Path results nobody closes out.", "Each biopsy result is listed for review, abnormal first, and tied back to the lesion on the map.", "results", "an abnormal shave biopsy waiting for review"),
        ("Cosmetic product that walks out the door.", "Each injection point is charted with its units and lot, so inventory and the invoice match the chart.", "procmap", "units per point charted with the lot"),
        ("Two systems for medical and cosmetic.", "Insurance claims and cash-pay services are billed on one invoice from one checkout.", "", ""),
        ("Skin checks that never get booked.", "Recall campaigns text patients due for a full skin exam until they book.", "", ""),
        ("Denials worked months later.", "Each denied claim comes back with the reason and a drafted fix the same week.", "", ""),
    ],
    layers_h=("The map, the bill and the recall.", "Three jobs that usually live in an EMR, a cosmetic booking tool and a billing company. In Arrow they share one record."),
    layers=[
        ("Chart", "On the map, as you work", "Biopsy sites and injection points go on the face and body map, with the dose and lot. The note drafts from the visit, and you confirm each item and sign.", "procmap", "the face map with injection points"),
        ("Billing", "Insurance and cash-pay, one invoice", "Billing is built in. Medical visits become checked claims, cosmetic services are charged at checkout, and each denial comes back with its fix drafted.", "rcm", "dermatology claims from coverage check to paid"),
        ("Recall", "Back for the next check", "Skin check recalls and cosmetic touch-up campaigns text patients until they book, and show what each one brought in.", "crm", "recall and cosmetic campaigns"),
    ],
    case_h=("A changing mole, from the photo in the inbox to the clear margin.", "Your clinicians make every clinical call. Arrow does the paperwork around it."),
    case=[
        ("Message", "A patient sends a photo of a mole that's changing. It's marked for a nurse."),
        ("Booked", "Anna offers the first skin check opening, and the patient taps to confirm."),
        ("Visit", "The dermatologist talks; the note drafts and the lesion goes on the body map."),
        ("Biopsy", "The shave biopsy is charted at its site and coded from the note."),
        ("Claim", "The visit and biopsy go out as one checked claim."),
        ("Pathology", "The result comes back flagged and is tied to the lesion."),
        ("Follow-up", "The excision is booked, and the patient is texted the details."),
        ("Recall", "A year later, a text asks them to book their full skin exam."),
    ],
    spot=("The face and body map", "Chart where you treat, not in a text box.", "Every point, dose and lot, on the patient.",
          ["Injection points with units or mL at each", "Biopsy and treatment sites on the body map", "Lots taken from inventory, first to expire first",
           "Totals by product for the invoice", "Before and after photos on a slider"], "procmap", "the face map with points, doses and lots"),
    stack_h=("Most dermatology practices run on five or more systems.", "Medical and cosmetic rarely share the patient."),
    stack=[("EMR", "ModMed EMA, Nextech"), ("Cosmetic booking", "A separate tool"), ("AI scribe", "A separate subscription"), ("Retail and inventory", "Another system"),
           ("Billing company", "A share of collections"), ("Phones and texting", "Another login")],
    one=["One login for medical and cosmetic", "One record from the first photo to the path result", "Insurance and cash-pay on one invoice", "One vendor to call",
         "Free data migration, and live in under a week", "Independent: no roll-up to join, no ownership to give up"],
    why=("Dermatologists see more patients a day than almost anyone, across medical and cosmetic work that usually lives in two systems. "
         "We're building Arrow so the map, the path result and the bill live on one record, and your team spends the day on patients."),
    faq=[
        ("Can we bill insurance and cosmetic services together?", "Yes. Medical visits become insurance claims and cosmetic services are charged at checkout, on one invoice for the patient."),
        ("Does Arrow track pathology?", "Yes. Biopsy results come into Results, abnormal ones first, and each is tied back to the lesion on the body map."),
        ("Does Arrow track injectables by lot?", "Yes. Each point on the face map records the product and dose, and the lot is taken from inventory, first to expire first."),
    ],
    incumbent="ModMed EMA",
    close="Book a demo and see your own clinic in Arrow.",
),

# ================================================================== med spa
dict(
    slug="med-spa", sub="medspa", label="Med Spas", app="med-spa", call="med-spa", demo_spec="med-spa", insurance=False,
    photo="med-spa", photo_x="35%", photo_alt="An aesthetic nurse preparing a treatment for a client resting on a treatment chair",
    tagline="The AI-native operating system for med spas and aesthetic practices.",
    desc=("The AI-native operating system for med spas: injections charted on the face map, product by lot, before and after photos, "
          "memberships and packages, deposits and an AI front desk that books around the clock."),
    own="books",
    h1='The AI-native operating system<br class="hq-br"> for med spas',
    trio=("Injectables", "Aesthetics"),
    lead="Booked chairs, charted units and members who come back.",
    para=("One platform for the whole spa: booking, the face map, inventory by lot, memberships, payments and the front desk, "
         "built AI-first, with a medical director's sign-off built in."),
    modules=[
        ("Booking", [
            ("Scheduling", "Injectors and estheticians side by side, booked by staff, Anna or online.", "schedule", "the day by injector, medical director and esthetician"),
            ("Inbox", "Texts, Instagram and calls in one inbox, with bruising concerns sent to a nurse.", "inbox", "the inbox with a membership credit question and Instagram messages"),
            ("Growth", "Touch-up and launch campaigns that show the visits they booked.", "crm", "campaigns with the visits they booked and where bookings came from"),
        ]),
        ("The treatment", [
            ("Face map", "Units and syringes at each point, with the lot taken from inventory.", "procmap", "filler charted on the face map with mL per point and the lots used"),
            ("Before and after", "Photos side by side or on a slider, beside the charted treatment.", "compare", "before and after photos on a slider"),
            ("Treatment notes", "The note drafts from the visit, with consent and lot recorded. You confirm and sign.", "visit", "a neurotoxin visit with the drafted note, dose and lot"),
        ]),
        ("The business", [
            ("Memberships", "Members, packages and each one's next charge.", "members", "memberships and packages with each member's next charge"),
            ("Inventory", "Stock by lot, with the lot that expires first used first.", "inventory", "inventory by lot with the lot to use next"),
            ("Owner view", "Revenue, expenses and margin, one question at a time.", "owner", "the owner view with revenue, expenses and margin"),
        ]),
    ],
    buyers_h=("Injectables and aesthetics, one book.", "The injector, the esthetician and the medical director work from the same client record."),
    buyers=[
        ("For injectors", "Nurse injectors, PAs and physicians doing neurotoxin and filler.", [
            "Units and mL charted on the face map by point",
            "Lots taken from inventory automatically",
            "Consent and photos captured before the treatment",
            "Notes drafted from the visit, ready to sign",
            "Medical director review built in",
            "Touch-up reminders timed to the product",
        ]),
        ("For the spa", "Owners and front desks running one location or several.", [
            "Booking by staff, Anna, Instagram or online",
            "Deposits taken when the visit is booked",
            "Memberships, packages and credits on one ledger",
            "Retail and skincare at checkout",
            "Campaigns for launches, touch-ups and win-backs",
            "Replaces Boulevard, Zenoti or AestheticsPro",
        ]),
    ],
    leaks_h=("Aesthetics is a repeat business.", "The money is in the second visit, and the fifth."),
    leaks=[
        ("Units nobody reconciles.", "Each point is charted with its units and lot, so inventory, the chart and the invoice match.", "procmap", "units per point with the lot"),
        ("Touch-ups that never get booked.", "Campaigns text clients when their next touch-up is due, and show the visits they booked.", "crm", "touch-up campaigns with bookings"),
        ("No-shows on a booked chair.", "A deposit link goes out with the booking, and reminders go before the visit.", "", ""),
        ("Members who quietly cancel.", "Membership charges and credits are tracked per client, so a lapsed member is visible before they leave.", "", ""),
        ("Expired product on the shelf.", "Inventory by lot puts the first-to-expire lot up front.", "", ""),
    ],
    layers_h=("The treatment, the payment and the return visit.", "Three jobs that usually live in a booking app, a charting tool and a spreadsheet. In Arrow they share one record."),
    layers=[
        ("Chart", "On the face map", "Units and mL go on the face map by point, with the lot from inventory. Photos and consent are on the visit, and the note drafts for you to sign.", "procmap", "the face map with filler points"),
        ("Payment", "Memberships, packages and deposits", "Payments are built in: card on file, deposits, memberships, packages and credits, all reconciled to the chart.", "members", "memberships and their next charges"),
        ("Return", "Back on schedule", "Touch-up and win-back campaigns text clients when they're due, and show the visits each one booked.", "crm", "campaigns with bookings"),
    ],
    case_h=("A first-time filler client, from the Instagram message to the membership.", "Your injectors make every clinical call. Arrow does the paperwork around it."),
    case=[
        ("Message", "A client asks about lip filler on Instagram. The reply is drafted for the front desk."),
        ("Booked", "Anna books the consult and texts a deposit link."),
        ("Consult", "Consent is signed and before photos are taken on the visit."),
        ("Treatment", "Each point goes on the face map, with the syringe's lot from inventory."),
        ("Checkout", "The treatment and skincare go on one invoice, paid by card on file."),
        ("After", "A text checks in the next day. A bruising question goes to the nurse."),
        ("Photos", "After photos sit beside the before on a slider."),
        ("Member", "The client joins the monthly membership, and the touch-up is booked."),
    ],
    spot=("Memberships and packages", "Recurring revenue, tracked per client.", "Every member, every credit, every next charge.",
          ["Monthly memberships with the next charge in view", "Packages with sessions used and left", "Credits applied at checkout",
           "Card on file and text-to-pay", "Lapsed members ready for a win-back"], "members", "memberships and packages with next charges"),
    stack_h=("Most med spas run on five or more apps.", "None of them share the client."),
    stack=[("Booking", "Boulevard, Zenoti, Vagaro"), ("Charting", "Paper or a separate app"), ("Inventory", "A spreadsheet"), ("Memberships", "Another app"),
           ("Texting and marketing", "Another subscription"), ("Phones", "Another login")],
    one=["One login for the whole spa", "One client record from the first message to the membership", "Payments and memberships built in", "One vendor to call",
         "Free data migration, and live in under a week", "Independent: your brand, your clients"],
    why=("Med spas are run by clinicians and owners who are also the front desk, the marketer and the bookkeeper. "
         "We're building Arrow so the booking, the chart, the inventory and the membership live in one place, and the day goes to clients."),
    faq=[
        ("Does Arrow work for cash-pay only?", "Yes. Arrow runs on card on file, deposits, memberships, packages and credits. Insurance billing is there if you ever need it."),
        ("Does Arrow chart injectables?", "Yes. Units or mL go on the face map by point, with the product and the lot taken from inventory."),
        ("Can our medical director review charts?", "Yes. Treatments carry consent and the note, and the medical director can review and sign from the same record."),
    ],
    incumbent="Boulevard or Zenoti",
    close="Book a demo and see your own spa in Arrow.",
),

# ================================================================== functional medicine
dict(
    slug="functional-medicine", sub="functional", label="Functional Medicine", app="functional-medicine", call="functional-medicine", demo_spec="functional-medicine", insurance=False,
    photo="functional-medicine", photo_x="35%", photo_alt="A functional medicine doctor talking through a plan with a patient at a wooden table",
    tagline="The AI-native operating system for functional and integrative medicine.",
    desc=("The AI-native operating system for functional and integrative medicine: lab panels trended before every visit, protocols, "
          "a supplement dispensary, memberships and superbills on one platform."),
    own="members",
    h1='The AI-native operating system<br class="hq-br"> for functional medicine',
    trio=("Memberships", "Labs"),
    lead="Labs trended, protocols kept and members who stay.",
    para=("One platform for the whole practice: the chart and scribe, lab panels, protocols and the dispensary, memberships, "
         "superbills and the front desk, built AI-first."),
    modules=[
        ("Before the visit", [
            ("Scheduling", "Doctors, NDs and health coaches on one calendar.", "schedule", "the day with an MD, an ND and a health coach, with consults and membership check-ins"),
            ("Labs", "Ferritin, vitamin D and thyroid panels read and acted on, abnormal first.", "labreview", "lab results to review with an abnormal iron panel and vitamin D"),
            ("Inbox", "Texts, portal and email in one inbox, with a drafted reply.", "inbox", "the inbox with member messages"),
        ]),
        ("The visit", [
            ("Patient chart", "A written summary, membership and next steps on one record.", "patient", "a member's chart with a written summary and next steps"),
            ("Results", "Every panel tracked from order to review.", "results", "results with labs to review and stool panels waiting on the lab"),
            ("Dispensary", "Prescriptions and practitioner-grade supplements shipped to the patient's door.", "pharmacy", "prescriptions and dispensary orders"),
        ]),
        ("The business", [
            ("Payments", "Memberships, visits and IV therapy, with superbills for out-of-network patients.", "rcm", "payments with memberships and superbills"),
            ("Owner view", "Revenue, expenses and margin, one question at a time.", "owner", "the owner view with revenue, expenses and margin"),
            ("Today", "The morning briefing: results to read, notes to sign, messages waiting.", "today", "the morning briefing and the day's schedule"),
        ]),
    ],
    buyers_h=("Long visits, deep labs, one record.", "The doctor, the ND and the health coach see the same member."),
    buyers=[
        ("For the clinicians", "MDs, DOs, NDs and nurse practitioners.", [
            "Lab panels trended before every visit",
            "Notes drafted from long conversations, ready to sign",
            "Protocols and supplements prescribed from the chart",
            "Abnormal results listed first, with the follow-up drafted",
            "Health coaches working from the same record",
            "Replaces Practice Better or Cerbo plus the tools around them",
        ]),
        ("For the practice", "Membership and cash-pay practices, one location or several.", [
            "Memberships with each member's next charge",
            "A dispensary with orders shipped to the door",
            "Superbills for patients who file out of network",
            "IV therapy and injections tracked by lot",
            "Card on file and text-to-pay",
            "Campaigns for check-ins and new services",
        ]),
    ],
    leaks_h=("Functional medicine runs on memberships.", "Every member who drifts is a year of revenue."),
    leaks=[
        ("Labs read late, or not at all.", "Panels come back into one list, abnormal first, and each is read and acted on before the next visit.", "labreview", "an abnormal iron panel to review"),
        ("Supplements bought elsewhere.", "Protocols are prescribed from the chart and dispensed to the patient's door, so the revenue stays with the practice.", "pharmacy", "dispensary orders from the chart"),
        ("Superbills done by hand.", "Superbills are generated from the visit for patients who file with their insurer.", "", ""),
        ("Members who drift away.", "Check-in reminders go out on schedule, and lapsed members are visible before they cancel.", "", ""),
        ("Hours of notes after long visits.", "The scribe drafts the note from the conversation, so it's done when the visit is.", "", ""),
    ],
    layers_h=("The labs, the protocol and the membership.", "Three jobs that usually live in an EMR, a supplement store and a billing app. In Arrow they share one record."),
    layers=[
        ("Labs", "Read before the visit", "Panels come in, trend on the chart and wait for review. The summary is written before you walk in.", "labreview", "labs to review"),
        ("Protocol", "Prescribed and dispensed", "Medicines and supplements are prescribed from the chart and shipped to the patient's door from the dispensary.", "pharmacy", "prescriptions and the dispensary"),
        ("Payment", "Memberships and superbills", "Payments are built in: memberships, visits, IV therapy and superbills, reconciled to the chart.", "rcm", "payments with memberships"),
    ],
    case_h=("A tired new member, from the first consult to the three-month check-in.", "Your clinicians make every clinical call. Arrow does the paperwork around it."),
    case=[
        ("Inquiry", "A web chat asks about memberships. Anna books the initial consult."),
        ("Intake", "A text link collects history, medicines and goals before the visit."),
        ("Consult", "The doctor talks for an hour; the note drafts from the conversation."),
        ("Labs", "Iron, vitamin D and thyroid panels are ordered from the chart."),
        ("Results", "Low ferritin is flagged first, with the follow-up drafted."),
        ("Protocol", "Iron and vitamin D are dispensed and shipped to the door."),
        ("Member", "The membership is charged monthly, and a superbill is ready if they need one."),
        ("Check-in", "At three months, a text asks them to book the recheck."),
    ],
    spot=("Lab review", "Every panel read, every abnormal acted on.", "Before the patient walks in.",
          ["Results in one list, abnormal first", "Each panel trended on the chart", "Waiting-on-the-lab list, so nothing is lost",
           "Follow-up orders drafted from the result", "Reviewed results signed and filed"], "labreview", "lab results to review"),
    stack_h=("Most functional medicine practices run on five or more apps.", "None of them share the member."),
    stack=[("EMR", "Practice Better, Cerbo"), ("Labs", "Portals for each lab"), ("Supplements", "Fullscript or a separate store"), ("Memberships", "Another app"),
           ("Superbills", "By hand"), ("Phones and texting", "Another login")],
    one=["One login for the whole practice", "One record from the first consult to the next check-in", "Payments, memberships and superbills built in",
         "One vendor to call", "Free data migration, and live in under a week", "Independent: your practice, your members"],
    why=("Functional medicine asks for longer visits, deeper labs and more follow-through than any other kind of practice, on tools that were never built for it. "
         "We're building Arrow so the labs, the protocol and the membership live in one place, and the time goes to the patient."),
    faq=[
        ("Can Arrow generate superbills?", "Yes. Superbills are generated from the visit for patients who file with their insurer themselves."),
        ("Does Arrow have a supplement dispensary?", "Yes. Supplements and medicines are prescribed from the chart and dispensed from the practice's dispensary."),
        ("Does Arrow run memberships?", "Yes. Memberships are charged on card on file, with each member's next charge and history on their record."),
    ],
    incumbent="Practice Better or Cerbo",
    close="Book a demo and see your own practice in Arrow.",
),

# ================================================================== veterinary
dict(
    slug="veterinary", sub="vet", label="Veterinary", app="veterinary", call=None, demo_spec="veterinary", insurance=False, lower=False,
    photo="veterinary", photo_x="45%", photo_alt="A veterinarian listening to a golden retriever's heart while its owner kneels beside it",
    tagline="The AI-native operating system for veterinary clinics.",
    desc=("The AI-native operating system for veterinary clinics: every pet's chart, exam notes drafted from the visit, wellness plans, "
          "reminders, payments and an AI front desk that answers owners' calls."),
    own="clinic",
    h1='The AI-native operating system<br class="hq-br"> for veterinary clinics',
    trio=("Dogs", "Cats"),
    lead="Happy pets, quieter phones and every visit paid.",
    para=("One platform for the whole clinic: every pet's chart, the exam note, scheduling, wellness plans, payments, reminders "
         "and the front desk, built AI-first. You stay independent, with no corporate group to join."),
    modules=[
        ("Before the visit", [
            ("Scheduling", "Vets, surgery and techs on one calendar, booked by staff, Anna or online.", "schedule", "the day by veterinarian and technician, with wellness exams, vaccines and surgery consults"),
            ("Pets and owners", "Every pet with its portrait, owner, plan and next visit.", "pets", "the patient list with each pet's species, owner, plan and next visit"),
            ("Inbox", "Owners' texts, calls and portal messages, with urgent ones sent to a tech.", "inbox", "the inbox with an urgent post-op question about a pet licking its stitches"),
        ]),
        ("The visit", [
            ("Exam notes", "The note drafts from the exam, with vaccines and charges to confirm.", "visit", "an otitis exam with the drafted note, vaccines and charges to confirm"),
            ("Pet chart", "History, cytology, medicines and the plan on one record.", "chart", "a cat's chart with ear cytology results to confirm"),
            ("Reminders", "Booking, intake and day-before reminders sent by text and email.", "reminders", "the reminder sequence with a preview of each text"),
        ]),
        ("Getting paid", [
            ("Payments", "Card on file, text-to-pay, wellness plans and balances.", "rcm", "payments with wellness plans and balances"),
            ("Growth", "Vaccine and wellness recalls that show the visits they booked.", "crm", "recall campaigns with the visits they booked"),
            ("Owner view", "Revenue, expenses and margin, one question at a time.", "owner", "the owner view with revenue, expenses and margin"),
        ]),
    ],
    buyers_h=("Every pet, every owner, one record.", "The front desk, the techs and the vets see the same visit."),
    buyers=[
        ("For veterinarians", "General practice vets, surgery and techs.", [
            "Exam notes drafted from the visit, ready to sign",
            "Vaccines and charges captured from what was said",
            "Cytology and lab results on the chart",
            "Prescriptions filled in-house or sent out",
            "Post-op questions routed to a tech",
            "Replaces Cornerstone or ezyVet plus the tools around them",
        ]),
        ("For the clinic", "Independent clinics, one location or several.", [
            "Owners' calls answered around the clock",
            "Wellness plans with each pet's next charge",
            "Vaccine and dental reminders by text",
            "Card on file, text-to-pay and pet insurance claims",
            "Pharmacy and retail at checkout",
            "Every location's numbers side by side",
        ]),
    ],
    leaks_h=("Veterinary clinics run full and short-staffed.", "The phone and the paperwork take the time the pets need."),
    leaks=[
        ("Charges missed in the exam room.", "The scribe catches vaccines, cytology and meds from what was said, so they're on the invoice when the owner checks out.", "visit", "charges captured from the exam"),
        ("Vaccines that lapse.", "Reminders go out on schedule by text and email until the owner books.", "reminders", "the reminder sequence"),
        ("Phones nobody can answer.", "Anna answers owners' calls, books on the live schedule and sends urgent ones to a tech.", "", ""),
        ("Balances that sit for months.", "Text-to-pay and card on file collect balances without a phone call.", "", ""),
        ("Wellness plans nobody tracks.", "Each plan's members and next charge are on one list.", "", ""),
    ],
    layers_h=("The exam, the invoice and the reminder.", "Three jobs that usually live in practice software, a reminder service and a payment terminal. In Arrow they share one record."),
    layers=[
        ("Exam", "Drafted from the visit", "The scribe drafts the history, exam and plan while you talk to the owner. Vaccines, meds and charges wait for you to confirm.", "visit", "an exam with the drafted note"),
        ("Payment", "Paid at checkout or by text", "Payments are built in: card on file, text-to-pay, wellness plans and balances, reconciled to the chart.", "rcm", "payments and wellness plans"),
        ("Reminder", "Back for the next vaccine", "Booking, intake and day-before reminders go out by text and email, and recalls bring pets back when they're due.", "reminders", "reminders by text"),
    ],
    case_h=("A dog with itchy ears, from the owner's call to the recheck.", "Your vets make every clinical call. Arrow does the paperwork around it."),
    case=[
        ("Call", "The owner calls at lunch. Anna books the first opening that afternoon."),
        ("Intake", "A text link collects the history and the pet's current meds."),
        ("Exam", "The vet talks to the owner; the note drafts with the ear findings."),
        ("Cytology", "Yeast and bacteria are recorded on the chart."),
        ("Charges", "The exam, cytology and ear medication are on the invoice from what was said."),
        ("Checkout", "Paid by card on file before they leave."),
        ("Recheck", "A reminder goes out to book the two-week recheck."),
        ("Recall", "Vaccines due next spring are already on the reminder schedule."),
    ],
    spot=("Exam notes", "The note is done when the exam is.", "And nothing said in the room is left off the invoice.",
          ["History, exam, assessment and plan drafted from the visit", "Vaccines and meds captured from what was said", "Charges listed with what triggered them",
           "Weight and vitals trended on the chart", "Nothing filed until the vet signs"], "visit", "an exam with the drafted note and charges"),
    stack_h=("Most clinics run on five or more systems.", "None of them share the pet."),
    stack=[("Practice software", "Cornerstone, ezyVet, AVImark"), ("Reminders", "Another service"), ("Phones", "Another login"), ("Payments", "A separate terminal"),
           ("Online booking", "Another app"), ("Reviews", "Another subscription")],
    one=["One login for the whole clinic", "One record from the first call to the recheck", "Payments and wellness plans built in", "One vendor to call",
         "Free data migration, and live in under a week", "Independent: no corporate group to join"],
    why=("Independent vets are short-staffed and buried in phones and paperwork, while corporate groups buy up the clinics around them. "
         "We're building Arrow so an independent clinic runs on one system, with every call answered and the day spent on the pets."),
    faq=[
        ("Does Arrow draft exam notes for vets?", "Yes. The scribe drafts the history, exam, assessment and plan from the visit, and captures vaccines, meds and charges for you to confirm."),
        ("Does Arrow run wellness plans?", "Yes. Wellness plans are charged on card on file, with each pet's plan and next charge on its record."),
        ("Can Anna answer our phones?", "Yes. Anna answers owners' calls, books and moves visits on the live schedule, and sends urgent calls to your team."),
    ],
    incumbent="Cornerstone or ezyVet",
    close="Book a demo and see your own clinic in Arrow.",
),

# ================================================================== eye care
dict(
    slug="ophthalmology", sub="eye", label="Eye Care", app="surgery-center", call=None, demo_spec="ophthalmology",
    photo="ophthalmology", photo_x="60%", photo_alt="An ophthalmologist examining a patient at the slit lamp",
    tagline="The AI-native operating system for ophthalmology practices and eye surgery centers.",
    desc=("The AI-native operating system for ophthalmology and eye surgery centers: cataract days by surgeon, the case board, "
          "post-op calls, claims and an AI front desk on one platform."),
    own="surgery days",
    h1='The AI-native operating system<br class="hq-br"> for eye care',
    trio=("Clinic", "Surgery center"),
    lead="Full cataract days, calm post-op nights and clean claims.",
    para=("One platform for the eye clinic and the surgery center: the chart, cataract and glaucoma days, the case board, billing and collections, "
         "and the front desk, built AI-first. You stay independent, with no network to join."),
    modules=[
        ("Before surgery", [
            ("Scheduling", "Cataract, glaucoma and laser days by surgeon, on one calendar.", "schedule", "the day by surgeon with cataract surgery, YAG and SLT"),
            ("Case board", "Every room and block, with each case's stage and what's missing.", "surgery", "the surgery case board by room and surgeon, with lens and second-eye tags"),
            ("Today", "The morning briefing: the post-op call, notes to sign, denials with fixes.", "today", "the surgeon's morning briefing with a post-op pain call and the surgery day"),
        ]),
        ("The patient", [
            ("Patient chart", "Cataract history, drops and the plan on one record.", "chart", "a cataract patient's chart with post-op drops to confirm"),
            ("Post-op inbox", "Calls and texts after surgery, with pain and blurred vision sent to a nurse first.", "inbox", "the inbox with an urgent post-op pain call routed to nursing"),
            ("Results", "Biometry and imaging read and acted on, abnormal first.", "results", "results with optical biometry to review"),
        ]),
        ("Getting paid", [
            ("Claims", "Medicare and commercial claims checked before they go out, with a fix for every denial.", "rcm", "eye surgery claims with Medicare Part B and a denial with its fix"),
            ("Growth", "Follow-up and second-eye campaigns that show the visits they booked.", "crm", "campaigns with the visits they booked"),
            ("Inventory", "Phaco packs, viscoelastic and intracameral drugs by lot.", "inventory", "surgery center inventory by lot"),
        ]),
    ],
    buyers_h=("The eye clinic and the surgery center, one record.", "The exam, the case and the post-op call share the same patient."),
    buyers=[
        ("For ophthalmology practices", "Cataract, glaucoma, retina and oculoplastics.", [
            "Exams and post-op visits on one calendar",
            "Notes drafted from the visit, signed in two clicks",
            "Post-op calls about pain or vision routed to a nurse",
            "Medicare and commercial claims checked before they go out",
            "Second-eye and follow-up reminders by text",
            "Replaces NextGen or ModMed plus the tools around them",
        ]),
        ("For eye surgery centers", "Single and multi-specialty ASCs doing cataract and laser.", [
            "Case board by room, surgeon and block",
            "Charts checked for missing paperwork days ahead",
            "Toric and premium lens tags on each case",
            "OR supplies tracked by lot, first to expire first",
            "Facility claims built when the note is signed",
            "Open blocks offered to the waitlist",
        ]),
    ],
    leaks_h=("Cataract days are tight.", "One missing form or empty slot costs a case."),
    leaks=[
        ("Cases that stall on paperwork.", "The case board shows which charts are missing paperwork days ahead, so the case isn't cancelled on the morning.", "surgery", "the case board with charts ready and missing"),
        ("Denials on routine cases.", "Each claim is checked before it goes out, and each denial comes back with its fix drafted.", "rcm", "claims with a denial and its fix"),
        ("Open blocks that stay open.", "A released block is offered to the waitlist instead of going empty.", "", ""),
        ("Second eyes never booked.", "Patients due for their second eye get a text to book.", "", ""),
        ("Supplies counted by hand.", "Phaco packs, viscoelastic and trypan blue are tracked by lot, first to expire first.", "", ""),
    ],
    layers_h=("The case, the claim and the follow-up.", "Three jobs that usually live in an EHR, ASC software and a billing company. In Arrow they share one record."),
    layers=[
        ("Case", "On the board", "Every case sits on the board by room and surgeon, with its stage, its lens and anything missing.", "surgery", "the surgery case board"),
        ("Billing", "Claims checked before they go out", "Billing is built in. Claims are checked against payer rules, and each denial comes back with its fix drafted.", "rcm", "the claims board"),
        ("Follow-up", "After surgery", "Post-op calls reach a nurse first, and the follow-up and second-eye visits are booked by text.", "inbox", "the post-op inbox"),
    ],
    case_h=("A cataract patient, from the referral to the second eye.", "Your surgeons make every clinical call. Arrow does the paperwork around it."),
    case=[
        ("Referral", "The optometrist's referral is matched to the patient."),
        ("Exam", "The surgeon talks; the note drafts, with the cataract and the plan."),
        ("Biometry", "Measurements are read and the lens is chosen."),
        ("Booked", "The case goes on the surgeon's block day with the lens tagged."),
        ("Chart prep", "Missing paperwork shows on the board days ahead."),
        ("Surgery", "The case moves across the board from pre-op to recovery."),
        ("Post-op", "A pain call that night reaches a nurse in minutes."),
        ("Second eye", "The second eye is booked by text when the first has healed."),
    ],
    spot=("The case board", "Every room, every surgeon, every case's stage.", "Missing paperwork caught days ahead, not the morning of.",
          ["Cases by room and block, with each surgeon's day", "Lens tags like toric and second eye", "Charts ready for the next three days",
           "Released blocks offered to the waitlist", "Op notes waiting to be signed"], "surgery", "the surgery case board"),
    stack_h=("Most eye practices run on five or more systems.", "None of them share the patient."),
    stack=[("EHR", "NextGen, ModMed, Nextech"), ("ASC software", "SIS, HST"), ("Phones", "Another login"), ("Texting", "Another vendor"),
           ("Billing company", "A share of collections"), ("Inventory", "A spreadsheet")],
    one=["One login for the clinic and the surgery center", "One record from referral to the second eye", "Billing built in, not a separate company", "One vendor to call",
         "Free data migration, and live in under a week", "Independent: no network to join, no ownership to give up"],
    why=("Eye surgeons run some of the tightest days in medicine, across a clinic and a surgery center that rarely share a system. "
         "We're building Arrow so the exam, the case, the claim and the post-op call live in one place."),
    faq=[
        ("Can Arrow run our surgery center and our clinic?", "Yes. The case board, chart prep, inventory and facility claims run on the same record as the clinic."),
        ("Does Arrow handle Medicare claims?", "Yes. Medicare and commercial claims are checked against payer rules before they go out, and each denial comes back with its fix drafted."),
    ],
    incumbent="NextGen or ModMed",
    close="Book a demo and see your own surgery day in Arrow.",
),
]
