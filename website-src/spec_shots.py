"""Specialty page heroes (Dec 11, Yaniv: "improve all the specialty pages with screenshots specific to them").

Every specialty page opens like the dental page: a headline of two short sentences (two lines at most at every
size), one paragraph, two buttons, and one picture of that specialty on the right.

The picture is, in order of preference:
  1. a FLORA illustration (build.SPEC_ART, dental today),
  2. a real Arrow screen from the specialty's sample practice in the app, in a plain app window (devices.desk), light or dark to match
     the visitor (APP below; captured by capture_app.cjs with SPEC=<practice type> [DARK=1]),
  3. the specialty's own screen drawn for its workflow tabs (jobs.py), for specialties the app has no sample
     practice for yet.
All names and data are fictional sample data.
"""

# slug -> (app practice type, capture name, alt text for the screen)
APP = {
    "primary-care": ("primary-care", "patient", "a patient chart overview with a written summary, vitals trends and suggestions to confirm"),
    "family-medicine": ("primary-care", "today", "the clinician's day with the morning briefing and the schedule"),
    "internal-medicine": ("primary-care", "chart", "a patient chart with high lipid results and the diagnosis and follow-up labs Arrow suggests, each waiting to be confirmed"),
    "geriatrics": ("primary-care", "care", "chronic care management: enrolled patients and minutes this month toward each billing code"),
    "dermatology": ("dermatology", "procmap", "a procedure charted on the face map, with each injection point and its dose"),
    "med-spa": ("med-spa", "procmap", "a neurotoxin treatment charted on the face map, with units per point and the lots used"),
    "plastic-surgery": ("med-spa", "compare", "before and after photos on a slider, beside the charted treatment"),
    "functional-medicine": ("functional-medicine", "patient", "a member's chart with a written summary, membership, next steps and blood pressure trend"),
    "naturopathy": ("functional-medicine", "pharmacy", "supplement protocols and dispensary orders"),
    "veterinary": ("veterinary", "pets", "the patient list with each pet's portrait, species, owner and next visit"),
    "asc": ("surgery-center", "surgery", "the surgery case board with rooms, surgeons and each case's stage"),
    "ophthalmology": ("surgery-center", "schedule", "the eye surgery center's day by surgeon, with cataract cases"),
    "orthopedics": ("spine-ortho", "auths", "prior authorizations for scheduled spine and joint surgeries"),
    "pain-management": ("spine-ortho", "procback", "lumbar facet injections planned on the back map, with the dose at each level"),
    "dental": ("dental", "tooth", "the tooth chart with decay, fillings and crowns, and the treatment plan priced against the patient's dental plan"),
}

# slug -> (headline: one plain phrase, no clipped two-word sentences (Dec 12), paragraph)
HERO = {
    "primary-care": ("Full panels with shorter days", "Primary care software that drafts the note while you talk, finds the care gaps in the chart, files clean claims and answers patient calls like your own front desk."),
    "family-medicine": ("Every age on one chart", "Family medicine software with well-child visits and Medicare wellness on one record, vaccines tracked by lot, and every family's texts in one inbox."),
    "internal-medicine": ("Long problem lists, short notes", "Internal medicine software that trends every lab, drafts the note from the visit and counts chronic care minutes toward billing."),
    "pediatrics": ("Well visits that keep parents calm", "Pediatric practice software with the Bright Futures schedule built in, VFC and private stock by lot, and after-hours parent calls answered."),
    "concierge-dpc": ("Members billed, patients kept close", "Concierge and direct primary care software with monthly memberships, direct texting, and wholesale labs and medicines at cost."),
    "urgent-care": ("Shorter waits and cleaner claims", "Urgent care software with online check-in and a live wait, codes suggested on every visit, and employer accounts for occupational medicine."),
    "womens-health": ("Prenatal care, gynecology and screenings in one chart", "Women's health software with prenatal flowsheets, sensitive messages handled with consent, and Pap and mammogram recalls on time."),
    "geriatrics": ("Care plans kept and families informed", "Geriatrics software for care plans, CCM minutes and medication reviews, with caregivers kept up to date by text."),
    "cardiology": ("Echoes in and referrals out", "Cardiology software with echo, ECG and device data in the chart, referral status sent back to the PCP, and an anticoagulation clinic built in."),
    "dermatology": ("Lesions mapped and claims clean", "Dermatology software that charts lesions and injections on a body map, routes pathology, and codes medical and cosmetic visits correctly."),
    "endocrinology": ("CGM data and labs in one view", "Endocrinology software with CGM data next to the labs, prior auths for GLP-1s and devices drafted from the chart, and recalls driven by results."),
    "gastroenterology": ("Scopes booked with preps sent", "GI practice software that books procedures with the prep sent by text, routes pathology to the right doctor and recalls colonoscopies years out."),
    "neurology": ("Tests tracked and seizure diaries in", "Neurology software with a structured history before the first visit, every test tracked to its result, and headache and seizure diaries by link."),
    "oncology": ("Infusion chairs planned and drugs tracked", "Oncology software that schedules treatment plans with infusion chairs, tracks buy-and-bill drugs from vial to claim and checks in between cycles."),
    "pulmonology": ("PFTs charted and flares caught early", "Pulmonology software with PFT results charted as they arrive, DME orders with the paperwork attached, and COPD and asthma recalls."),
    "rheumatology": ("Auths drafted and labs monitored", "Rheumatology software that drafts biologic prior auths from the chart, monitors labs by drug and records disease activity in the note."),
    "nephrology": ("Kidney function tracked and dialysis synced", "Nephrology software that trends kidney labs over years, keeps dialysis center messages in one thread and bills ESRD capitation on time."),
    "allergy-immunology": ("Vials tracked and shots logged", "Allergy software for immunotherapy schedules down to the vial, skin tests charted as you read them, and shot clinic check-in."),
    "orthopedics": ("Auths done and surgeons paid", "Orthopedic software that drafts prior auths for surgery, books cases with the auth attached and pays each surgeon from what was collected."),
    "podiatry": ("Wounds tracked and care covered", "Podiatry software with coverage checks for routine foot care, wound photos and measurements visit by visit, and diabetic foot exam recalls."),
    "plastic-surgery": ("From consult photos to booked surgery", "Plastic surgery software with consult deposits, before and after photos side by side, financing, and surgery dates booked from one record."),
    "ophthalmology": ("Clear clinic days and clean claims", "Ophthalmology software for eye clinics and surgery centers, with cataract days by surgeon, imaging in the chart and claims coded from the note."),
    "ent": ("Hearing charted and aids fitted", "ENT and audiology software with audiograms in the chart, hearing aid sales and warranties, and in-office procedures coded from the note."),
    "urology": ("PSA trended and cases approved", "Urology software that schedules procedures with the auth, trends PSA with recalls, and runs men's health memberships and dispensing."),
    "pain-management": ("Injections charted and auths approved", "Pain management software that charts injection sites on a body map, drafts prior auths and keeps controlled prescriptions on the record."),
    "asc": ("Rooms on time and cases paid", "Surgery center software with the day's cases by room, check-in to recovery on one board, and every case billed and paid out."),
    "functional-medicine": ("Labs trended and protocols kept", "Functional medicine software with lab panels trended before every visit, supplement protocols, a dispensary and memberships in one checkout."),
    "med-spa": ("Units charted and clients coming back", "Med spa software that charts injections on a face map, takes product out of inventory by lot and sells memberships and packages."),
    "weight-loss": ("Programs billed and weights logged", "Weight loss clinic software with program billing, weekly weigh-ins from the patient's phone, and prescriptions with prior auth drafts."),
    "hormone-longevity": ("Labs first, then the dose", "Hormone and longevity software with lab panels trended before you dose, pellet and injection stock by lot, and dose changes by your protocol."),
    "iv-therapy": ("Drips booked and stock counted", "IV therapy software that books in clinic or at home, deducts every bag and vial from inventory, and sells memberships and packages."),
    "naturopathy": ("Protocols kept and shelves stocked", "Naturopathic software with intake, protocols and an herbal and supplement dispensary, billed together in one checkout."),
    "chiropractic": ("Quick notes and prepaid care plans", "Chiropractic software that drafts SOAP notes from the visit, sells care plans and packages, and checks visit limits before you treat."),
    "acupuncture": ("Points charted and herbs dispensed", "Acupuncture software with point charts and herbal formulas, an herbal dispensary, and ten-visit packages with rebooking reminders."),
    "behavioral-health": ("Sessions booked and scores tracked", "Behavioral health software with psychotherapy notes kept separate, recurring sessions booked in a series, and PHQ-9 and GAD-7 over time."),
    "physical-therapy": ("Plans of care with visit limits checked", "Physical therapy software with the plan of care and recert date in view, visit limits checked before the visit, and home exercises by link."),
    "speech-therapy": ("Notes by goal and homework sent", "Speech therapy software with notes written by goal, home practice sent to parents by link, and insurance and private pay on one schedule."),
    "nutrition": ("Food journals in and MNT billed", "Nutrition practice software with food journals and check-ins between visits, programs and packages, and MNT billed when insurance covers it."),
    "fertility": ("Cycles planned and meds on time", "Fertility clinic software with cycle calendars and monitoring visits, medication protocols sent to the specialty pharmacy, and financing up front."),
    "sleep-medicine": ("Sleep studies tracked and CPAP in view", "Sleep medicine software that schedules and tracks home and lab studies, shows CPAP usage in the chart and texts compliance reminders."),
    "veterinary": ("Healthy pets and quieter phones", "Veterinary software with every pet's chart and portrait, wellness plans and reminders, and an AI front desk that answers owners' calls."),
}

# Which drawn workflow screen (jobs.JOBS[slug]["jobs"][i]) leads the hero where the app has no sample practice yet.
DRAWN = {
    "cardiology": 0, "endocrinology": 0, "gastroenterology": 0, "neurology": 2, "oncology": 0, "pulmonology": 0,
    "rheumatology": 2, "nephrology": 0, "allergy-immunology": 1, "pediatrics": 0, "concierge-dpc": 0, "urgent-care": 0,
    "womens-health": 0, "podiatry": 1, "ent": 0, "urology": 1, "weight-loss": 1, "hormone-longevity": 0, "iv-therapy": 1,
    "chiropractic": 1, "acupuncture": 0, "behavioral-health": 2, "physical-therapy": 0, "speech-therapy": 0,
    "nutrition": 0, "fertility": 0, "sleep-medicine": 1,
}
