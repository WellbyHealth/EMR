import type { Channel, PracticeKind, Provider, SpecialtyId, Trainee, VisitType } from "./types";

export interface SpecialtyConfig {
  id: SpecialtyId;
  name: string;
  practice: string;
  kind: PracticeKind;
  patientWord: string;
  providers: Provider[];
  /** Residents and students who document under a provider. Their notes need the provider's attestation and cosign. */
  trainees?: Trainee[];
  visitTypes: VisitType[];
  diagnoses: { code: string; label: string }[];
  meds: string[];
  payers: string[];
  memberships: string[];
  products: { name: string; category: string; price: number }[];
  rx: { drug: string; sig: string; qty: string }[];
  vendors: { vendor: string; category: string; amount: number }[];
  inbound: { channel: Exclude<Channel, "note">; subject: string; body: string; priority?: "high" }[];
  transcript: string[];
  segments: { name: string; goal: string; message: string }[];
  species?: { species: string; breeds: string[] }[];
  /** Procedures each provider does, when they don't all do everything (surgeons by subspecialty). */
  visitTypesFor?: Record<string, string[]>;
  /** Weekdays (0 = Sunday) each provider works, for surgeons with block days. */
  blockDays?: Record<string, number[]>;
}

const FIRST_F = ["Margaret", "Danielle", "Alicia", "Rosalind", "Ivy", "Nina", "Eleanor", "Grace", "Sofia", "Priya", "Hannah", "Josephine", "Leah", "Kathleen", "Aisha", "Mei-Ling", "Olivia", "Camila", "Noor", "Ruth", "Brianna", "Teresa", "Yolanda", "Deborah", "Farah", "Ingrid", "Lucia", "Tamara", "Ximena", "Gwen", "Shauna", "Adaeze", "Beatriz", "Colleen", "Renata", "Sunita", "Marisol", "Whitney", "Esther", "Heather"];
const FIRST_M = ["Daniel", "Benjamin", "Samuel", "Jonathan", "Rajesh", "Thomas", "Leonard", "Marcus", "Elias", "Omar", "Douglas", "Kenji", "Luis", "Isaac", "Terrence", "Caleb", "Andre", "Felix", "Hugo", "Victor", "Gregory", "Patrick", "Wesley", "Arjun", "Mateo", "Russell", "Desmond", "Graham", "Tobias", "Emeka", "Rafael", "Stuart", "Kwame", "Bradley", "Ignacio", "Curtis", "Nathaniel", "Malik", "Seth", "Howard"];
const LAST = ["Patel", "Ruiz", "Lau", "Owens", "Gutierrez", "Carter", "Chen", "Mehta", "Brooks", "Kowalski", "Diaz", "Grant", "Fairbanks", "Stone", "Park", "Alvarez", "Okafor", "Nguyen", "Rossi", "Fischer", "Cohen", "Haddad", "Silva", "Murphy", "Tanaka", "Novak", "Reyes", "Whitfield", "Bauer", "Shapiro", "Abernathy", "Lindqvist", "Marchetti", "Osei", "Pruitt", "Delgado", "Hargrove", "Iwasaki", "Jablonski", "Kaplan", "MacLeod", "Ferreira", "Nakamura", "Oyelaran", "Quintero", "Ramaswamy", "Sorensen", "Thibodeaux", "Underwood", "Vasquez", "Wojcik", "Yilmaz", "Zimmerman", "Ashworth", "Bellamy", "Castellanos", "Dunleavy", "Esposito", "Galloway", "Huang"];
export const NAMES = { FIRST_F, FIRST_M, LAST };

const INS = ["Blue Cross PPO", "Aetna Choice", "UnitedHealthcare", "Cigna Open Access", "Medicare Part B", "Humana Gold"];

export const SPECIALTIES: Record<SpecialtyId, SpecialtyConfig> = {
  "primary-care": {
    id: "primary-care",
    name: "Primary care",
    practice: "Maple Family Health",
    kind: "insurance",
    patientWord: "patient",
    providers: [
      { id: "p1", name: "Dr. Sarah Lee", role: "MD, Family medicine", color: "#3E5BD8" },
      { id: "p2", name: "Dr. Omar Haddad", role: "DO, Internal medicine", color: "#8B6FE0" },
      { id: "p3", name: "Jess Moreno", role: "NP-C", color: "#D0558F" },
    ],
    trainees: [
      { id: "t1", name: "Dr. Maya Chen", level: "PGY-2 resident", supervisorId: "p1" },
      { id: "t2", name: "Leo Park", level: "MS3 student", supervisorId: "p2" },
    ],
    visitTypes: [
      { name: "Annual wellness", minutes: 40, price: 245, codes: ["99396"] },
      { name: "Chronic care follow-up", minutes: 20, price: 168, codes: ["99214"] },
      { name: "Sick visit", minutes: 20, price: 132, codes: ["99213"] },
      { name: "New patient", minutes: 40, price: 289, codes: ["99204"] },
      { name: "Telehealth check-in", minutes: 15, price: 110, codes: ["99213-95"] },
    ],
    diagnoses: [
      { code: "E11.9", label: "Type 2 diabetes without complications" },
      { code: "I10", label: "Essential hypertension" },
      { code: "E78.5", label: "Hyperlipidemia" },
      { code: "J06.9", label: "Acute upper respiratory infection" },
      { code: "R53.83", label: "Fatigue" },
      { code: "F41.1", label: "Generalized anxiety disorder" },
      { code: "E03.9", label: "Hypothyroidism" },
      { code: "M54.50", label: "Low back pain" },
    ],
    meds: ["Metformin 500 mg BID", "Lisinopril 10 mg daily", "Atorvastatin 20 mg nightly", "Levothyroxine 50 mcg daily", "Sertraline 50 mg daily", "Amlodipine 5 mg daily"],
    payers: INS,
    memberships: [],
    products: [
      { name: "Vitamin D3 5,000 IU", category: "Supplements", price: 24 },
      { name: "Magnesium glycinate", category: "Supplements", price: 31 },
      { name: "Omega-3 fish oil", category: "Supplements", price: 36 },
      { name: "B-complex", category: "Supplements", price: 22 },
      { name: "Home BP cuff", category: "Devices", price: 59 },
      { name: "Glucose test strips (100)", category: "Devices", price: 42 },
    ],
    rx: [
      { drug: "Metformin ER 750 mg", sig: "1 tab PO daily with dinner", qty: "90" },
      { drug: "Lisinopril 20 mg", sig: "1 tab PO daily", qty: "90" },
      { drug: "Amoxicillin 875 mg", sig: "1 tab PO BID x 10 days", qty: "20" },
      { drug: "Atorvastatin 40 mg", sig: "1 tab PO nightly", qty: "90" },
    ],
    vendors: [
      { vendor: "Henry Schein Medical", category: "Clinical supplies", amount: 1284.1 },
      { vendor: "LabCorp", category: "Lab services", amount: 642 },
      { vendor: "Maple Ave Properties", category: "Rent", amount: 6500 },
      { vendor: "McKesson", category: "Vaccines", amount: 3920.5 },
      { vendor: "Stericycle", category: "Medical waste", amount: 189 },
    ],
    inbound: [
      { channel: "whatsapp", subject: "Travel visit", body: "Hola! I'm traveling in three weeks and need to book a travel visit before I go. Do you have anything next week?" },
      { channel: "chat", subject: "New patient question", body: "Are you accepting new patients? I just moved here and have Blue Cross PPO." },
      { channel: "portal", subject: "Lab results", body: "Hi, are my lab results back yet? I did the blood draw on Monday." },
      { channel: "voicemail", subject: "Reschedule", body: "Hi this is calling to move my Thursday appointment, something came up at work. Any afternoon next week works. Thanks." },
      { channel: "portal", subject: "Refill request", body: "I'm almost out of my lisinopril, can you send a refill to the CVS on Main?" },
      { channel: "email", subject: "Billing question", body: "I got a bill for $85 but I thought my visit was covered as preventive. Can someone check?" },
      { channel: "call", subject: "Chest tightness", body: "Patient called reporting mild chest tightness since this morning, no shortness of breath. Requested a callback from a nurse.", priority: "high" },
      { channel: "portal", subject: "Work note", body: "Could I get a note for work for the days I was out sick last week?" },
    ],
    transcript: [
      "Doctor: Good to see you again. How have you been feeling since we adjusted the metformin?",
      "Patient: Better overall. My morning sugars are mostly in the 120s now, but I've been really tired in the afternoons.",
      "Doctor: Any dizziness, chest pain, or shortness of breath?",
      "Patient: No, nothing like that. I'm sleeping okay, maybe six hours.",
      "Doctor: Your A1c came back at 7.1, down from 7.8. That's real progress. Blood pressure today is 134 over 84.",
      "Patient: Oh good. I've been walking after dinner most nights.",
      "Doctor: Keep that up. For the fatigue, let's check a CBC, TSH and B12 since metformin can lower B12.",
      "Patient: Okay. Do I need to come back for that?",
      "Doctor: The lab can draw today. Let's switch you to metformin extended release once daily, it's easier on the stomach. Follow up in three months.",
    ],
    segments: [
      { name: "Overdue annual wellness", goal: "Book preventive visits", message: "Hi {first}, it's been over a year since your last wellness visit at Maple Family Health. Most plans cover it at no cost. Tap to pick a time: {link}" },
      { name: "Diabetes patients without A1c in 6 months", goal: "Close care gaps", message: "Hi {first}, it's time to book your next check-in at Maple Family Health. Pick a time here: {link}" },
      { name: "Flu shot not yet received", goal: "Seasonal vaccines", message: "Flu season is here, {first}. Walk-in flu shots are available weekdays 8 to 11, or book a time: {link}" },
    ],
  },

  dermatology: {
    id: "dermatology",
    name: "Dermatology",
    practice: "Clearview Dermatology",
    kind: "insurance",
    patientWord: "patient",
    providers: [
      { id: "p1", name: "Dr. Elena Ortiz", role: "MD, FAAD", color: "#3E5BD8" },
      { id: "p2", name: "Dr. James Whitfield", role: "MD, Mohs surgeon", color: "#8B6FE0" },
      { id: "p3", name: "Kara Benson", role: "PA-C", color: "#D0558F" },
    ],
    visitTypes: [
      { name: "Full skin exam", minutes: 20, price: 185, codes: ["99213"] },
      { name: "Acne follow-up", minutes: 15, price: 132, codes: ["99213"] },
      { name: "Biopsy", minutes: 30, price: 260, codes: ["99213-25", "11102"] },
      { name: "Cosmetic consult", minutes: 30, price: 150, codes: ["Self-pay"] },
      { name: "New patient", minutes: 30, price: 245, codes: ["99203"] },
    ],
    diagnoses: [
      { code: "L70.0", label: "Acne vulgaris" },
      { code: "L40.0", label: "Psoriasis vulgaris" },
      { code: "L20.9", label: "Atopic dermatitis" },
      { code: "D22.5", label: "Melanocytic nevi of trunk" },
      { code: "L57.0", label: "Actinic keratosis" },
      { code: "L71.9", label: "Rosacea" },
      { code: "C44.311", label: "Basal cell carcinoma of face" },
    ],
    meds: ["Tretinoin 0.05% cream", "Doxycycline 100 mg daily", "Clobetasol 0.05% ointment", "Spironolactone 50 mg daily", "Dupilumab 300 mg q2w"],
    payers: INS,
    memberships: [],
    products: [
      { name: "Ceramide moisturizer", category: "Skincare", price: 28 },
      { name: "Gentle foaming cleanser", category: "Skincare", price: 18 },
      { name: "Mineral SPF 46", category: "Sun protection", price: 39 },
      { name: "Azelaic acid 10%", category: "Skincare", price: 34 },
      { name: "Vitamin C serum", category: "Skincare", price: 66 },
      { name: "Scar silicone gel", category: "Post-procedure", price: 45 },
    ],
    rx: [
      { drug: "Tretinoin 0.025% cream", sig: "Apply pea-sized amount every other night", qty: "45 g" },
      { drug: "Doxycycline 100 mg", sig: "1 cap PO daily with food", qty: "30" },
      { drug: "Clobetasol 0.05% ointment", sig: "Apply BID to plaques x 2 weeks", qty: "60 g" },
      { drug: "Isotretinoin 40 mg", sig: "1 cap PO daily (iPLEDGE)", qty: "30" },
    ],
    vendors: [
      { vendor: "Henry Schein Medical", category: "Clinical supplies", amount: 2140.75 },
      { vendor: "Dermpath Diagnostics", category: "Pathology", amount: 1880 },
      { vendor: "Allergan Aesthetics", category: "Injectables", amount: 5420 },
      { vendor: "Clearview Plaza LLC", category: "Rent", amount: 8200 },
      { vendor: "Cutera", category: "Laser lease", amount: 2950 },
    ],
    inbound: [
      { channel: "portal", subject: "Mole check photo", body: "Sending a photo of the mole on my back you looked at in May. It looks a little darker to me. Should I come in sooner?" },
      { channel: "chat", subject: "Acne consult", body: "Do you take new patients for acne? My son is 16 and nothing over the counter is working." },
      { channel: "portal", subject: "Biopsy results", body: "Hi, it's been a week since my biopsy. Are the results back?" },
      { channel: "portal", subject: "Photo of rash", body: "The rash on my arm is spreading after starting the new cream. Should I stop it? I can send a photo.", priority: "high" },
      { channel: "voicemail", subject: "Prior auth", body: "Calling about my Dupixent, the pharmacy says it needs a prior authorization from your office." },
      { channel: "email", subject: "Botox pricing", body: "What's the price for Botox for forehead lines? Do you have any openings this month?" },
      { channel: "sms", subject: "Running late", body: "Running 10 minutes late for my 2:30, sorry!" },
    ],
    transcript: [
      "Doctor: How is the skin responding to the tretinoin?",
      "Patient: Way fewer breakouts on my forehead, but my cheeks are really dry and a little flaky.",
      "Doctor: That's common in the first couple months. Are you using it every night?",
      "Patient: Yes, every night, plus the cleanser you recommended.",
      "Doctor: Let's drop to every other night and add a ceramide moisturizer before you apply it. I'm also seeing a few inflammatory papules along the jawline.",
      "Patient: Those come and go with my cycle.",
      "Doctor: That pattern suggests a hormonal component. We could add spironolactone 50 milligrams if things don't settle.",
      "Patient: Can I buy the moisturizer here?",
      "Doctor: Yes, I'll add it to your order. Follow up in eight weeks.",
    ],
    segments: [
      { name: "Annual skin check due", goal: "Book skin exams", message: "Hi {first}, it's time for your yearly skin check at Clearview. Early detection matters. Book here: {link}" },
      { name: "Acne patients, no visit in 4 months", goal: "Re-engage", message: "Hi {first}, it's time to book your follow-up at Clearview. Pick a time here: {link}" },
      { name: "Summer openings (opted in)", goal: "Fill summer slots", message: "Hi {first}, summer appointments at Clearview are open. Book a time that works for you: {link}" },
    ],
  },

  "med-spa": {
    id: "med-spa",
    name: "Med spa",
    practice: "Lumen Aesthetics",
    kind: "cash",
    patientWord: "client",
    providers: [
      { id: "p1", name: "Kayla Brooks", role: "RN, Aesthetic injector", color: "#D0558F" },
      { id: "p2", name: "Dr. Priya Nair", role: "MD, Medical director", color: "#3E5BD8" },
      { id: "p3", name: "Mia Torres", role: "Licensed esthetician", color: "#8B6FE0" },
    ],
    visitTypes: [
      { name: "Neurotoxin", minutes: 30, price: 420, codes: ["Service"] },
      { name: "Dermal filler", minutes: 45, price: 750, codes: ["Service"] },
      { name: "HydraFacial", minutes: 60, price: 225, codes: ["Service"] },
      { name: "Microneedling", minutes: 60, price: 375, codes: ["Service"] },
      { name: "Consultation", minutes: 30, price: 0, codes: ["Consult"] },
      { name: "GLP-1 weight check-in", minutes: 15, price: 99, codes: ["Service"] },
    ],
    diagnoses: [
      { code: "Glabellar lines", label: "Moderate to severe glabellar lines" },
      { code: "Volume loss", label: "Mid-face volume loss" },
      { code: "Photoaging", label: "Photodamage and uneven tone" },
      { code: "Acne scarring", label: "Atrophic acne scarring" },
      { code: "Weight management", label: "BMI 31, medical weight program" },
    ],
    meds: ["Semaglutide 0.5 mg weekly", "Tretinoin 0.025%", "None"],
    payers: ["Self-pay"],
    memberships: ["Glow Member ($149/mo)", "Lumen VIP ($299/mo)", "Package: Microneedling x3"],
    products: [
      { name: "Growth factor serum", category: "Skincare", price: 89 },
      { name: "Hydrating mask (5)", category: "Skincare", price: 45 },
      { name: "Tinted mineral SPF", category: "Sun protection", price: 52 },
      { name: "Retinol night cream", category: "Skincare", price: 78 },
      { name: "Lash serum", category: "Beauty", price: 110 },
      { name: "Arnica gel", category: "Post-treatment", price: 19 },
    ],
    rx: [
      { drug: "Semaglutide 1 mg/0.5 mL", sig: "Inject 0.5 mg SC weekly", qty: "1 pen" },
      { drug: "Tretinoin 0.025% cream", sig: "Apply nightly as tolerated", qty: "20 g" },
      { drug: "Valacyclovir 1 g", sig: "1 tab BID x 1 day pre-procedure", qty: "4" },
    ],
    vendors: [
      { vendor: "Allergan Aesthetics", category: "Injectables", amount: 8640 },
      { vendor: "Galderma", category: "Injectables", amount: 4210 },
      { vendor: "HydraFacial Co.", category: "Consumables", amount: 1180 },
      { vendor: "Rodeo Drive Suites", category: "Rent", amount: 11500 },
      { vendor: "Meta Ads", category: "Marketing", amount: 2400 },
    ],
    inbound: [
      { channel: "whatsapp", subject: "Bridal package", body: "Hi! My wedding is June 14. Can you put together a skin plan for me and my two bridesmaids?" },
      { channel: "instagram", subject: "Instagram DM: lip filler", body: "Saw your before and after post! How much is half a syringe of lip filler and do you have anything next week?" },
      { channel: "sms", subject: "Membership credit", body: "Can I use my membership credit for lip filler or only Botox?" },
      { channel: "chat", subject: "Booking via website chat", body: "Hi! Do you have anything Saturday for a HydraFacial? First time." },
      { channel: "portal", subject: "Bruising", body: "I have a small bruise near my lip from Tuesday's filler. Is that normal? It's not painful.", priority: "high" },
      { channel: "voicemail", subject: "Gift card", body: "Hi, I want to buy a $300 gift card for my sister's birthday. Can I do that over the phone?" },
      { channel: "sms", subject: "Package session", body: "When can I book my 2nd microneedling session?" },
    ],
    transcript: [
      "Injector: Same areas as last time, forehead and crow's feet?",
      "Client: Yes, and maybe a little between the brows. The eleven lines are back.",
      "Injector: I see some movement there. I'd recommend 20 units in the glabella, 10 in the forehead, and 12 on each side for the crow's feet.",
      "Client: That sounds right. Last time the forehead felt a little heavy.",
      "Injector: Then I'll keep the forehead lighter and higher. Any new medications, blood thinners, or recent illness?",
      "Client: No, nothing new.",
      "Injector: Great. Consent is signed and I've taken your before photos. Lot number is A4821.",
      "Client: Can I use my membership credit for this?",
      "Injector: Yes, it covers today in full. Come back in two weeks for a quick check.",
    ],
    segments: [
      { name: "Neurotoxin due (90+ days)", goal: "Rebook toxin", message: "Hi {first}, it's been about 3 months since your last visit at Lumen. Book your next appointment with member pricing: {link}" },
      { name: "Lapsed clients (6+ months)", goal: "Win back", message: "We miss you at Lumen, {first}! Enjoy a complimentary HydraFacial add-on with your next visit this month: {link}" },
      { name: "Unfinished packages", goal: "Complete packages", message: "Hi {first}, you have sessions left in your package. Grab a time that works for you: {link}" },
    ],
  },

  "functional-medicine": {
    id: "functional-medicine",
    name: "Functional medicine",
    practice: "Root Integrative Health",
    kind: "cash",
    patientWord: "patient",
    providers: [
      { id: "p1", name: "Dr. Anjali Shah", role: "MD, IFMCP", color: "#8B6FE0" },
      { id: "p2", name: "Dr. Ben Lindqvist", role: "ND", color: "#3E5BD8" },
      { id: "p3", name: "Coach Talia Green", role: "Health coach", color: "#D0558F" },
    ],
    visitTypes: [
      { name: "Initial consult", minutes: 75, price: 450, codes: ["Superbill 99205"] },
      { name: "Lab review", minutes: 45, price: 250, codes: ["Superbill 99214"] },
      { name: "Membership check-in", minutes: 30, price: 0, codes: ["Membership"] },
      { name: "Health coaching", minutes: 30, price: 95, codes: ["Service"] },
      { name: "IV nutrient therapy", minutes: 60, price: 225, codes: ["Service"] },
    ],
    diagnoses: [
      { code: "K58.9", label: "Irritable bowel syndrome" },
      { code: "D50.9", label: "Iron deficiency anemia" },
      { code: "E28.2", label: "Polycystic ovarian syndrome" },
      { code: "R53.83", label: "Fatigue" },
      { code: "E06.3", label: "Hashimoto's thyroiditis" },
      { code: "E55.9", label: "Vitamin D deficiency" },
    ],
    meds: ["Levothyroxine 75 mcg", "Iron bisglycinate 25 mg", "Vitamin D3 5,000 IU", "Inositol 2 g BID", "Spore probiotic"],
    payers: ["Self-pay (superbill)"],
    memberships: ["Root Membership ($199/mo)", "Root Premier ($399/mo)"],
    products: [
      { name: "Iron bisglycinate", category: "Supplements", price: 26 },
      { name: "Spore probiotic", category: "Supplements", price: 58 },
      { name: "L-glutamine powder", category: "Supplements", price: 42 },
      { name: "Methylated B-complex", category: "Supplements", price: 34 },
      { name: "Magnesium threonate", category: "Supplements", price: 48 },
      { name: "Omega-3 (high EPA)", category: "Supplements", price: 52 },
      { name: "GI-MAP stool test", category: "Lab kits", price: 395 },
    ],
    rx: [
      { drug: "Armour Thyroid 30 mg", sig: "1 tab PO every morning", qty: "30" },
      { drug: "Low dose naltrexone 3 mg", sig: "1 cap PO nightly", qty: "30" },
      { drug: "Metformin 500 mg", sig: "1 tab PO with dinner", qty: "30" },
    ],
    vendors: [
      { vendor: "Fullscript (wholesale)", category: "Supplements", amount: 3120 },
      { vendor: "Quest Diagnostics", category: "Lab services", amount: 1460 },
      { vendor: "Diagnostic Solutions Lab", category: "Specialty labs", amount: 2210 },
      { vendor: "Oak Park Wellness Bldg", category: "Rent", amount: 5400 },
      { vendor: "Empower Pharmacy", category: "IV supplies", amount: 1890 },
    ],
    inbound: [
      { channel: "whatsapp", subject: "Move my visit", body: "I'm in Lisbon for two weeks. Can we move my follow-up to a video visit on the 18th instead?" },
      { channel: "chat", subject: "Hormone testing", body: "Do you offer a DUTCH hormone test? Is it covered by membership?" },
      { channel: "portal", subject: "Supplement question", body: "Should I take the iron with or without food? It's upsetting my stomach a bit." },
      { channel: "email", subject: "Superbill for HSA", body: "Can you send me a superbill for my last two visits? I want to submit to my insurance for out-of-network reimbursement." },
      { channel: "portal", subject: "Lab kit", body: "My GI-MAP kit arrived. Do I need to stop the probiotic before collecting?" },
      { channel: "voicemail", subject: "Membership pause", body: "Hi, I'm traveling for two months this summer. Is it possible to pause my membership?" },
    ],
    transcript: [
      "Doctor: How has the elimination diet gone over the last four weeks?",
      "Patient: The bloating is much better, maybe 70 percent improved. But my energy is still really low, especially mid-afternoon.",
      "Doctor: Your labs explain some of that. Ferritin is 14, which is low, and vitamin D is 22.",
      "Patient: That would make sense. I've been cold all the time too.",
      "Doctor: TSH is normal at 2.1, so thyroid isn't the driver right now. Let's start iron bisglycinate 25 milligrams every other day and vitamin D 5,000 units daily.",
      "Patient: Can I order everything through you?",
      "Doctor: Yes, I'll send the protocol to your phone and it ships to your door. Let's also start reintroducing dairy next week, one food at a time.",
      "Patient: Okay. When do we recheck?",
      "Doctor: Recheck ferritin and vitamin D in eight weeks. I'll generate a superbill for today.",
    ],
    segments: [
      { name: "Labs due for recheck", goal: "Book lab reviews", message: "Hi {first}, it's time to book your follow-up visit at Root. Pick a time here: {link}" },
      { name: "Due for 3-month check-in", goal: "Book check-ins", message: "Hi {first}, it's time to book your 3-month check-in at Root. Pick a time here: {link}" },
      { name: "Ex-members (cancelled < 6 mo)", goal: "Win back", message: "Hi {first}, we'd love to have you back at Root. Rejoin this month and your first visit is on us: {link}" },
    ],
  },

  veterinary: {
    id: "veterinary",
    name: "Veterinary",
    practice: "Oak Street Animal Clinic",
    kind: "vet",
    patientWord: "pet",
    providers: [
      { id: "p1", name: "Dr. Carmen Reyes", role: "DVM", color: "#8B6FE0" },
      { id: "p2", name: "Dr. Will Archer", role: "DVM, Surgery", color: "#3E5BD8" },
      { id: "p3", name: "Jamie Lin", role: "RVT", color: "#D0558F" },
    ],
    visitTypes: [
      { name: "Wellness exam", minutes: 30, price: 78, codes: ["Exam"] },
      { name: "Vaccines", minutes: 15, price: 64, codes: ["Vaccine"] },
      { name: "Sick visit", minutes: 30, price: 92, codes: ["Exam"] },
      { name: "Dental cleaning", minutes: 90, price: 685, codes: ["Procedure"] },
      { name: "Surgery consult", minutes: 30, price: 110, codes: ["Exam"] },
    ],
    diagnoses: [
      { code: "Otitis externa", label: "Otitis externa, bilateral" },
      { code: "Dental disease", label: "Periodontal disease, grade 2" },
      { code: "Osteoarthritis", label: "Osteoarthritis, hips" },
      { code: "Atopy", label: "Atopic dermatitis" },
      { code: "Obesity", label: "Overweight (BCS 7/9)" },
      { code: "CKD", label: "Chronic kidney disease, IRIS stage 2" },
    ],
    meds: ["Apoquel 16 mg daily", "Carprofen 75 mg BID", "Heartgard Plus monthly", "Renal diet", "Gabapentin 100 mg PRN"],
    payers: ["Self-pay", "Trupanion", "Nationwide Pet", "Healthy Paws"],
    memberships: ["Wellness Plan: Puppy ($39/mo)", "Wellness Plan: Adult ($29/mo)", "Wellness Plan: Senior ($49/mo)"],
    products: [
      { name: "Flea and tick (3 mo)", category: "Preventives", price: 58 },
      { name: "Heartworm prevention (6 mo)", category: "Preventives", price: 72 },
      { name: "Joint chews (60)", category: "Supplements", price: 34 },
      { name: "Otic cleanser", category: "Home care", price: 19 },
      { name: "Dental chews (30)", category: "Home care", price: 26 },
      { name: "Renal diet (8 lb)", category: "Food", price: 49 },
    ],
    rx: [
      { drug: "Otomax otic", sig: "4 drops in each ear BID x 10 days", qty: "15 mL" },
      { drug: "Carprofen 75 mg", sig: "1 tab PO BID with food", qty: "60" },
      { drug: "Apoquel 16 mg", sig: "1 tab PO daily", qty: "30" },
      { drug: "Clavamox 250 mg", sig: "1 tab PO BID x 14 days", qty: "28" },
    ],
    vendors: [
      { vendor: "Covetrus", category: "Pharmacy and supplies", amount: 4380 },
      { vendor: "IDEXX Laboratories", category: "Diagnostics", amount: 2675 },
      { vendor: "Zoetis", category: "Vaccines", amount: 1940 },
      { vendor: "Oak Street Holdings", category: "Rent", amount: 7200 },
      { vendor: "MedVet Specialty", category: "Referrals", amount: 860 },
    ],
    inbound: [
      { channel: "call", subject: "Limping", body: "Owner called: limping on the back left leg since this morning, still eating. Asking whether she needs to come in today.", priority: "high" },
      { channel: "chat", subject: "Puppy vaccines", body: "Just adopted a 9 week old puppy! What vaccines does she need and do you have a puppy package?" },
      { channel: "portal", subject: "Post-op question", body: "Biscuit is licking his stitches a lot tonight. Should I put the cone back on?", priority: "high" },
      { channel: "voicemail", subject: "Boarding vaccines", body: "Hi, we're boarding Luna next month and the kennel needs proof of vaccines. Can you email the records?" },
      { channel: "portal", subject: "Food recommendation", body: "Max has gained some weight. Is there a food you recommend for weight loss?" },
      { channel: "email", subject: "Insurance claim form", body: "Can you fill out the Trupanion claim form for Pepper's visit last week?" },
      { channel: "portal", subject: "Refill", body: "Need a refill on Apoquel for Charlie please." },
    ],
    transcript: [
      "Vet: How has Biscuit been eating and drinking?",
      "Owner: Eating great, drinking normal. But he's been scratching his ears and shaking his head a lot this week.",
      "Vet: Let me take a look. Both ear canals are red with brown discharge, the left is worse. I'll take a swab for cytology.",
      "Owner: Is it an infection?",
      "Vet: Cytology shows yeast and some cocci bacteria, so yes, a mixed otitis externa. We'll start Otomax drops twice a day for ten days.",
      "Owner: He's also due for shots, right?",
      "Vet: Yes, rabies and DHPP are due today. His weight is 62 pounds, up 3 from last year, so let's cut his food by about ten percent.",
      "Owner: Okay. Do we need to come back?",
      "Vet: Recheck the ears in two weeks. I'll send you a reminder.",
    ],
    segments: [
      { name: "Vaccines due in 30 days", goal: "Book vaccine visits", message: "Hi {first}, {pet} is due for vaccines soon. Book a quick visit at Oak Street: {link}" },
      { name: "Dental grade 2+ not booked", goal: "Book dentals", message: "Hi {first}, it's time to book {pet}'s dental cleaning at Oak Street. February visits are 15% off. Book: {link}" },
      { name: "Wellness visit due", goal: "Book wellness visits", message: "Hi {first}, it's time to book {pet}'s yearly wellness visit at Oak Street: {link}" },
    ],
    species: [
      { species: "Dog", breeds: ["Labrador", "Golden retriever", "French bulldog", "Mixed breed", "German shepherd", "Beagle", "Poodle"] },
      { species: "Cat", breeds: ["Domestic shorthair", "Maine coon", "Siamese", "Ragdoll"] },
    ],
  },

  "surgery-center": {
    id: "surgery-center",
    name: "Surgery center (ASC)",
    practice: "Riverbend Eye Surgery Center",
    kind: "insurance",
    patientWord: "patient",
    providers: [
      { id: "p1", name: "Dr. Miriam Kessler", role: "MD, Cataract and refractive surgery", color: "#3E5BD8" },
      { id: "p2", name: "Dr. Paul Okonjo", role: "MD, Glaucoma and cataract surgery", color: "#8B6FE0" },
      { id: "p3", name: "Dr. Ines Albrecht", role: "MD, Oculoplastic surgery", color: "#D0558F" },
    ],
    visitTypes: [
      { name: "Cataract surgery", minutes: 20, price: 2850, codes: ["66984"] },
      { name: "Complex cataract surgery", minutes: 30, price: 3400, codes: ["66982"] },
      { name: "YAG capsulotomy", minutes: 15, price: 690, codes: ["66821"] },
      { name: "Laser trabeculoplasty (SLT)", minutes: 15, price: 780, codes: ["65855"] },
      { name: "Upper eyelid blepharoplasty", minutes: 60, price: 3100, codes: ["15823"] },
      { name: "Pterygium excision with graft", minutes: 45, price: 2600, codes: ["65426"] },
    ],
    blockDays: { p1: [1, 3, 4], p2: [2, 4, 5], p3: [1, 3, 5] },
    visitTypesFor: {
      p1: ["Cataract surgery", "Cataract surgery", "Cataract surgery", "Complex cataract surgery"],
      p2: ["Cataract surgery", "Cataract surgery", "Complex cataract surgery", "Laser trabeculoplasty (SLT)", "YAG capsulotomy"],
      p3: ["Upper eyelid blepharoplasty", "Pterygium excision with graft", "YAG capsulotomy"],
    },
    diagnoses: [
      { code: "H25.11", label: "Age-related nuclear cataract, right eye" },
      { code: "H25.12", label: "Age-related nuclear cataract, left eye" },
      { code: "H26.491", label: "Posterior capsule opacification, right eye" },
      { code: "H40.1131", label: "Primary open-angle glaucoma, both eyes, mild" },
      { code: "H02.834", label: "Dermatochalasis of left upper eyelid" },
      { code: "H11.001", label: "Pterygium of right eye" },
      { code: "E11.9", label: "Type 2 diabetes without complications" },
      { code: "I10", label: "Essential hypertension" },
    ],
    meds: ["Tamsulosin 0.4 mg nightly", "Latanoprost 0.005% drops nightly", "Apixaban 5 mg BID", "Metformin 500 mg BID", "Lisinopril 10 mg daily", "Timolol 0.5% drops BID"],
    payers: ["Medicare Part B", "Medicare Part B", "Medicare Part B", "Humana Gold", "Blue Cross PPO", "Aetna Choice", "UnitedHealthcare"],
    memberships: [],
    products: [
      { name: "Post-op drop kit (3 bottles)", category: "Post-op", price: 65 },
      { name: "Clear eye shield with tape", category: "Post-op", price: 12 },
      { name: "Wraparound sunglasses", category: "Post-op", price: 18 },
      { name: "Preservative-free tears (30 vials)", category: "Post-op", price: 16 },
    ],
    rx: [
      { drug: "Prednisolone acetate 1% drops", sig: "1 drop operative eye QID x 1 week, then taper", qty: "5 mL" },
      { drug: "Moxifloxacin 0.5% drops", sig: "1 drop operative eye TID x 1 week", qty: "3 mL" },
      { drug: "Ketorolac 0.5% drops", sig: "1 drop operative eye QID x 2 weeks", qty: "5 mL" },
      { drug: "Brimonidine 0.2% drops", sig: "1 drop operative eye once after SLT", qty: "5 mL" },
    ],
    vendors: [
      { vendor: "Alcon Vision", category: "Intraocular lenses", amount: 18450 },
      { vendor: "Cardinal Health", category: "Surgical supplies", amount: 4210.5 },
      { vendor: "Riverbend Medical Plaza LLC", category: "Rent", amount: 14800 },
      { vendor: "STERIS", category: "Instrument sterilization", amount: 2380 },
      { vendor: "Medline", category: "Drapes and custom packs", amount: 3120 },
    ],
    inbound: [
      { channel: "call", subject: "Pain after surgery", body: "Patient operated on yesterday called: the eye is more painful tonight and vision is blurrier than this morning. Asked for a call back from the surgeon.", priority: "high" },
      { channel: "sms", subject: "Arrival time", body: "What time should I get there Thursday? And can my daughter wait with me?" },
      { channel: "portal", subject: "Second eye date", body: "First eye went great! When can I book the other one?" },
      { channel: "voicemail", subject: "Ride home", body: "Hi, my ride for Tuesday cancelled. Can I take a cab home after or do I need someone with me?" },
      { channel: "chat", subject: "Blood thinner", body: "I take Eliquis. Do I need to stop it before my cataract surgery?" },
      { channel: "portal", subject: "Forms question", body: "I started the check-in forms but I don't know the exact doses of my pills. Can I bring the bottles instead?" },
      { channel: "email", subject: "Two bills", body: "I got a bill from the surgery center and another one from the surgeon. Is that right?" },
    ],
    transcript: [
      "Nurse: Good morning. Can you tell me your full name, date of birth, and which eye we're doing today?",
      "Patient: Right eye. The doctor already put the mark on it.",
      "Nurse: I see the mark. Any changes to your medications since your pre-op call?",
      "Patient: No changes. I still take the tamsulosin at night and my metformin in the morning.",
      "Nurse: Anything to eat or drink after midnight?",
      "Patient: Just a sip of water with my pills at six.",
      "Doctor: Morning. Because of the tamsulosin your pupil may not open as wide, so I'll have a pupil ring ready. We're still planning the toric lens for your astigmatism.",
      "Patient: Will I still need glasses?",
      "Doctor: Probably not for distance. You'll likely want readers. Blood pressure is 142 over 86, which is fine for today. Sugar this morning was 131. See you in the OR.",
    ],
    segments: [
      { name: "Second eye not yet booked", goal: "Book second-eye surgery", message: "Hi {first}, you can now pick a date for your next visit at Riverbend Eye Surgery Center. Choose a time here: {link}" },
      { name: "One-week check not booked", goal: "Book post-op checks", message: "Hi {first}, please book your one-week check at Riverbend. Pick a time here: {link}" },
      { name: "Referred, not yet scheduled", goal: "Convert referrals", message: "Hi {first}, your eye doctor asked us to set up a visit at Riverbend Eye Surgery Center. Pick a date here: {link}" },
    ],
  },
};

export const SPECIALTY_LIST = Object.values(SPECIALTIES);
export const PET_NAMES = ["Biscuit", "Luna", "Max", "Pepper", "Charlie", "Bella", "Milo", "Daisy", "Cooper", "Nala", "Rocky", "Willow", "Ziggy", "Olive", "Bear", "Mochi", "Juniper", "Tank", "Pumpkin", "Scout"];
