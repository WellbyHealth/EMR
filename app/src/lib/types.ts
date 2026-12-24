export type SpecialtyId = "primary-care" | "dermatology" | "med-spa" | "functional-medicine" | "veterinary" | "surgery-center" | "eye-care" | "spine-ortho" | "dental" | "podiatry";
export type PracticeKind = "insurance" | "cash" | "vet";

export type Channel = "sms" | "whatsapp" | "email" | "call" | "voicemail" | "portal" | "chat" | "instagram" | "note";

export interface Provider {
  id: string;
  name: string;
  role: string;
  color: string;
  /** The location this clinician works from (multi-site practices). */
  locationId?: string;
}

/** One site of a practice. Patients, the inbox and billing are shared across sites; schedules and clinicians belong to one. */
export interface Location {
  id: string;
  name: string;
  city: string;
}

export interface VisitType {
  name: string;
  minutes: number;
  price: number;
  codes: string[];
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
}

export interface NoteSection {
  title: string;
  body: string;
}

export interface VisitNote {
  id: string;
  date: string;
  providerId: string;
  visitType: string;
  sections: NoteSection[];
  codes: string[];
  signed: boolean;
  aiDrafted: boolean;
  /** The visit this note documents, so a draft can be reopened and signed later. */
  apptId?: string;
  signedAt?: string;
  signedBy?: string;
  /** Corrections after signing. A signed note is never edited in place. */
  addenda?: { at: string; by: string; text: string }[];
  /** Note format, such as SOAP, APSO, BIRP, DAP or SBAR. */
  format?: string;
  /** Psychotherapy note: kept apart from the chart and never shown in the patient app. */
  private?: boolean;
  /** Who drafted, edited, signed and addended the note, in order. */
  history?: { at: string; by: string; what: string }[];
  /** A note written by a resident or student: it waits for the supervising clinician's attestation and cosign before it is final or billed. */
  cosign?: Cosign;
}

/** A resident, fellow or student who documents under a supervising clinician. */
export interface Trainee {
  id: string;
  name: string;
  /** Shown after the name, e.g. "PGY-2 resident" or "MS3 student". */
  level: string;
  supervisorId: string;
}

export interface Cosign {
  status: "pending" | "done";
  /** The trainee's printed name and level, e.g. "Maya Chen, PGY-2 resident". */
  by: string;
  at: string;
  supervisorId: string;
  /** CPT codes the trainee kept for billing; the claim is built only after the cosign. */
  billCodes?: string[];
  attestation?: string;
  cosignedAt?: string;
  cosignedBy?: string;
}

export interface Rooming {
  at: string;
  by: string;
  chiefComplaint: string;
  vitals: { label: string; value: string }[];
  medsReviewed: boolean;
  allergiesReviewed: boolean;
}

export interface Pet {
  species: string;
  breed: string;
  owner: string;
  weightLb: number;
}

export interface Patient {
  id: string;
  name: string;
  firstName: string;
  age: number;
  sex: "F" | "M";
  phone: string;
  email: string;
  pet?: Pet;
  payer: string;
  memberId: string;
  membership?: string;
  status: "active" | "new" | "lapsed";
  tags: string[];
  problems: { code: string; label: string }[];
  meds: string[];
  allergies: string[];
  vitals: { label: string; value: string }[];
  balance: number;
  ltv: number;
  lastVisit?: string;
  notes: VisitNote[];
  consentMarketing: boolean;
  /** Channels this person opted out of (replied STOP, clicked unsubscribe). Marketing never goes to them there. */
  optOuts?: Channel[];
  /** The card saved for copays and balances, if there is one. */
  card?: { brand: string; last4: string };
  /** When the patient was last asked to add a card. */
  cardAskedAt?: string;
  /** Whether they use the patient app. Missing means they were never invited. */
  app?: "active" | "invited";
  /** Structured chart: problem status, allergy reactions, med rec, immunizations, directives, consents. See chart.ts. */
  chart?: import("./chart").ChartRecord;
}

export type ApptStatus = "scheduled" | "checked-in" | "in-room" | "done" | "no-show" | "cancelled";
export type BookingSource = "Front desk" | "Online booking" | "Arrow voice agent" | "Arrow chat agent" | "Partner AI assistant" | "Patient portal";

export interface Appointment {
  id: string;
  patientId: string;
  providerId: string;
  start: string;
  minutes: number;
  type: string;
  status: ApptStatus;
  source: BookingSource;
  room?: string;
  intake?: { at: string; reason: string; medsConfirmed: boolean; consent: boolean; insuranceCard: boolean };
  /** Filled by the MA when the patient is roomed. */
  rooming?: Rooming;
  /** Copay taken for this visit (insurance practices). */
  copay?: number;
  /** The patient confirmed they are coming. */
  confirmedAt?: string;
  checkedInAt?: string;
  /** When the forms link last went to the patient. */
  formsSentAt?: string;
  /** A front desk note about this visit, such as "needs a wheelchair". */
  memo?: string;
  /** A video visit: the clinician starts it from the schedule and the patient joins from a link. */
  video?: boolean;
}

export interface Message {
  id: string;
  dir: "in" | "out" | "internal";
  channel: Channel;
  author: string;
  body: string;
  at: string;
  ai?: boolean;
}

export interface Thread {
  id: string;
  patientId: string;
  subject: string;
  messages: Message[];
  unread: boolean;
  status: "open" | "done";
  assignee: string;
  priority: "normal" | "high";
}

export type ClaimStatus = "eligibility" | "prior-auth" | "ready" | "submitted" | "denied" | "paid";

export interface ClaimEvent {
  at: string;
  text: string;
}

export interface Claim {
  id: string;
  patientId: string;
  payer: string;
  dos: string;
  codes: string[];
  icd: string[];
  billed: number;
  allowed: number;
  paid: number;
  patientResp: number;
  status: ClaimStatus;
  denialReason?: string;
  aiNote?: string;
  history: ClaimEvent[];
  /** Diagnosis specificity scrub (see specificity.ts). Open issues hold the claim before it goes out. */
  dxCheck?: { at: string; issues: import("./specificity").DxIssue[] };
}

export interface Payment {
  id: string;
  patientId: string;
  amount: number;
  at: string;
  method: "Card on file" | "Tap to pay" | "Text-to-pay" | "Insurance (ERA)" | "HSA card" | "Membership" | "Online (Stripe test)" | "Online (simulated)" | "Apple Pay (simulated)";
  ref?: string;
  kind: string;
}

export type CampaignType = "winback" | "recall" | "launch" | "review" | "seasonal" | "custom";

/** A visit booked by someone who got the campaign, within the attribution window. */
export interface CampaignBooking { patientId: string; type: string; at: string; amount: number; bookedAt: string }

export interface Campaign {
  id: string;
  name: string;
  goal: string;
  segment: string;
  audience: number;
  channels: Channel[];
  /** "active" campaigns are always on: people who join the audience get it automatically. */
  status: "draft" | "scheduled" | "sent" | "active";
  /** The text message. */
  message: string;
  type?: CampaignType;
  /** The email version. */
  subject?: string;
  emailBody?: string;
  /** For a new-service launch: what is new. */
  service?: string;
  sendAt?: string;
  sentAt?: string;
  recipients?: string[];
  /** One follow-up to people who didn't book, on another channel. */
  followUp?: { afterDays: number; channel: Channel; sent?: number };
  stats?: { delivered: number; opened: number; booked: number; revenue: number; clicked?: number; optOuts?: number; reviews?: number };
  bookings?: CampaignBooking[];
  /** Sent in the prototype: nothing left the app. */
  simulated?: boolean;
}

export interface Prescription {
  id: string;
  patientId: string;
  drug: string;
  sig: string;
  qty: string;
  refills: number;
  pharmacy: string;
  status: "draft" | "sent" | "filled";
  at: string;
}

export interface DispenseOrder {
  id: string;
  patientId: string;
  items: { productId: string; qty: number }[];
  total: number;
  status: "recommended" | "paid" | "shipped" | "delivered";
  at: string;
  autoship: boolean;
}

export interface Bill {
  id: string;
  vendor: string;
  category: string;
  amount: number;
  due: string;
  status: "needs approval" | "scheduled" | "paid";
  memo: string;
  poMatch: boolean;
}

export interface BankAccount {
  id: string;
  name: string;
  bank: string;
  balance: number;
  last4: string;
  /** Where the balance comes from: sample data, or a bank connected through Plaid. */
  source?: "sample" | "plaid" | "simulated";
  /** The bank connection (BankLink id) this account belongs to. */
  linkId?: string;
  /** Plaid's account_id, for matching synced transactions. */
  plaidId?: string;
  available?: number | null;
}

/** A bank connected through Plaid Link (or the built-in simulation when Plaid isn't configured). */
export interface BankLink {
  id: string;
  institution: string;
  mode: "sandbox" | "production" | "simulated";
  /** Sealed Plaid access token from /api/plaid/exchange. Never the raw token. */
  token: string;
  cursor?: string;
  syncedAt: string;
  error?: string;
}

/** One line on a bank statement. Amount is signed the way a practice reads it: positive is money in. */
export interface BankTxn {
  id: string;
  accountId: string;
  date: string;
  amount: number;
  name: string;
  description?: string;
  /** Plaid personal finance category, primary/detailed, when it came from Plaid. */
  pfc?: string;
  pending?: boolean;
  source: "sample" | "plaid" | "simulated";
  /** Set when someone in the practice reviewed it: the category they chose. */
  reviewed?: string;
}

export interface SpendTxn {
  id: string;
  at: string;
  merchant: string;
  category: string;
  amount: number;
  card: string;
  receipt: boolean;
  /** The card program or feed it came from (see finconnect.ts). Missing on older sample data. */
  source?: FinProviderId;
  /** Who used the card, when the card program says. */
  cardholder?: string;
}

/** Payroll providers and card programs Finance can connect to (see finconnect.ts). */
export type FinProviderId = "gusto" | "adp" | "rippling" | "paychex" | "ramp" | "brex" | "amex" | "bank-card";

/** A connected payroll provider or card program. */
export interface FinConnection {
  id: string;
  provider: FinProviderId;
  kind: "payroll" | "cards";
  /** live: synced from the provider's API with keys set on the server. sample: sample data shaped like the provider's. */
  mode: "live" | "sample";
  connectedAt: string;
  syncedAt: string;
  /** For card feeds through Plaid: the bank and card shown in the list. */
  detail?: string;
  error?: string;
}

/** One payroll run as the payroll provider reports it. Employer cost is what hits the P&L. */
export interface PayrollRun {
  id: string;
  provider: FinProviderId;
  checkDate: string;
  periodStart: string;
  periodEnd: string;
  /** Gross wages, before employee withholding. */
  gross: number;
  employerTaxes: number;
  /** Employer-paid benefits (health, retirement match). */
  benefits: number;
  net: number;
  headcount: number;
  status: "processed" | "scheduled";
  /** Gross wages by role, when the provider reports departments or job titles. */
  byRole?: { role: string; amount: number }[];
  source: "sample" | "live";
}

export interface LabResultLine {
  name: string;
  value: string;
  range: string;
  flag?: "H" | "L";
}

export interface LabOrder {
  id: string;
  patientId: string;
  providerId: string;
  test: string;
  orderedAt: string;
  status: "ordered" | "resulted" | "reviewed";
  resultAt?: string;
  lines?: LabResultLine[];
  abnormal?: boolean;
  reviewedAt?: string;
  reviewedBy?: string;
  /** What the provider decided after reading the result. */
  disposition?: string;
}

export interface ReminderStep {
  id: string;
  name: string;
  /** "booked" fires right after booking; otherwise hours before the visit. */
  when: "booked" | number;
  channel: "sms" | "whatsapp" | "email" | "portal";
  body: string;
  on: boolean;
}

export interface Task {
  id: string;
  text: string;
  module: string;
  href: string;
  done: boolean;
}

export interface PracticeData {
  specialty: SpecialtyId;
  practice: string;
  kind: PracticeKind;
  providers: Provider[];
  /** Sites of a multi-location practice. Every practice has at least one. */
  locations?: Location[];
  visitTypes: VisitType[];
  products: Product[];
  patients: Patient[];
  appointments: Appointment[];
  threads: Thread[];
  claims: Claim[];
  payments: Payment[];
  campaigns: Campaign[];
  /** Set once campaign types, recipients and attribution have been filled in (see campaigns.ts). */
  campaignsV2?: boolean;
  /** The practice's review page, used by review request campaigns. */
  reviewUrl?: string;
  prescriptions: Prescription[];
  labs: LabOrder[];
  orders: DispenseOrder[];
  bills: Bill[];
  accounts: BankAccount[];
  /** Bank statement lines, reconciled against payments, claims, payouts and bills (see bankfeed.ts). */
  bankTxns?: BankTxn[];
  bankLinks?: BankLink[];
  spend: SpendTxn[];
  /** Payroll providers and card programs connected in Finance. */
  finConnections?: FinConnection[];
  /** Payroll runs from the connected payroll provider. Each also exists as a Payroll bill so cash and the bank feed tie out. */
  payrollRuns?: PayrollRun[];
  tasks: Task[];
  activity: { at: string; text: string; module: string }[];
  /** Set by the onboarding wizard. */
  setup?: { source: string; imported: number; payments: "stripe-test" | "simulated"; phone: string; team: string[]; agents: string[]; at: string };
  /** Appointment reminder sequence. */
  reminders?: ReminderStep[];
  /** Cached AI morning briefing, one per day. */
  briefing?: Briefing;
  /** Surgery center (ASC) workflows: cases, preference cards and implants. */
  asc?: AscData;
  /** Physician payouts for surgical practices (see payouts.ts). */
  payouts?: import("./payouts").PayoutBook;
  /** Out-of-network disputes (No Surprises Act IDR), coding gaps and charge benchmarks for surgical groups (see idr.ts). */
  idr?: import("./idr").IdrBook;
  /** In-call links: pages Anna (the voice agent) texts to a caller mid-call, kept in step with the call. */
  calls?: CallLink[];
  imaging?: ImagingOrder[];
  carePlans?: CarePlan[];
  ccm?: CcmEnrollment[];
  careTime?: CareTimeEntry[];
  journals?: JournalEntry[];
  stock?: StockLot[];
  stockUse?: StockUse[];
  /** Injection and treatment procedures charted on an anatomy map (see procedures.ts). */
  procedures?: Procedure[];
  /** Dental tooth charts and treatment plans by patient id (dental.ts). Absent until someone charts. */
  dental?: Record<string, import("./dental").DentalChart>;
  faxes?: Fax[];
  referrals?: Referral[];
  /** Copies of records sent to patients who asked for them (see records.ts). */
  recordShares?: import("./records").RecordShare[];
  team?: StaffMember[];
  timesheets?: TimeEntry[];
  audit?: AuditEvent[];
  security?: { requireTwoStep: boolean; sessionMinutes: number };
  /** People who asked about the practice and are not patients yet (see leads.ts). */
  leads?: Lead[];
  /** Always-on campaigns that work leads from first reply to first visit. */
  leadSequences?: LeadSequence[];
  /** Pre-visit eligibility and benefits checks (270/271) for upcoming visits and cases (see eligibility.ts). */
  eligibility?: import("./eligibility").EligCheck[];
  /** Set once cards, confirmations and forms have been filled in for the front desk (see frontdesk.ts). */
  deskReady?: boolean;
  /** Set once sample claims have been through the diagnosis specificity scrub (see specificity.ts). */
  dxScrubbed?: boolean;
}

// ---------- Added Dec 10: leads, worked by campaigns until they become patients.
export type LeadStatus = "new" | "contacted" | "booked" | "patient" | "lost";
export type LeadSource = "Website form" | "Google" | "Instagram" | "Anna, after hours" | "Referral" | "Web chat" | "Walk-in";
export interface LeadEvent { at: string; by: "Arrow" | "Staff" | "Lead"; text: string; channel?: Channel }
export interface LeadTask { id: string; text: string; due: string; done: boolean }
export interface Lead {
  id: string;
  name: string;
  firstName: string;
  age: number;
  sex: "F" | "M";
  phone: string;
  email: string;
  source: LeadSource;
  /** The visit type they asked about. */
  interest: string;
  status: LeadStatus;
  createdAt: string;
  owner: string;
  followUpAt?: string;
  /** The lead sequence working this lead, if any. */
  sequenceId?: string;
  /** How many of the sequence's steps have gone out. */
  sequenceStep?: number;
  consentMarketing: boolean;
  tasks: LeadTask[];
  events: LeadEvent[];
  /** Set once they become a patient. */
  patientId?: string;
  appointmentId?: string;
  /** Visit value, used for revenue from leads. */
  value: number;
  lostReason?: string;
}
export interface LeadSequenceStep { afterHours: number; channel: "sms" | "email"; body: string }
export interface LeadSequence {
  id: string;
  name: string;
  /** Which leads enter it on their own. */
  trigger: "new" | "after-hours" | "no-booking" | "lost";
  on: boolean;
  steps: LeadSequenceStep[];
  entered: number;
  booked: number;
  revenue: number;
}

export type CallLinkKind = "book" | "pay" | "intake";
export type CallStep = "sent" | "connected" | "insurance" | "provider" | "time" | "review" | "pay" | "intake" | "done";

export interface CallLine { at: string; who: "anna" | "caller" | "screen"; text: string }

/** One link Anna texted during a call, and everything the caller did on it. Booking and payment land in Schedule and Billing. */
export interface CallLink {
  id: string;
  kind: CallLinkKind;
  patientId: string;
  /** A first-time caller: the record was opened on this call. */
  newPatient?: boolean;
  at: string;
  step: CallStep;
  ended?: boolean;
  plan?: string;
  memberId?: string;
  coverage?: { inNetwork: boolean; copay: number; at: string };
  visitType?: string;
  providerId?: string;
  start?: string;
  apptId?: string;
  /** Appointment for an intake link. */
  forAppt?: string;
  amount?: number;
  paid?: { amount: number; method: string; ref?: string };
  log: CallLine[];
}

/* ---------- Surgery center ---------- */

/** Where a surgical patient is in the day, from booking to going home. */
export type CaseStage = "booked" | "pre-op" | "in-or" | "pacu" | "discharged" | "transferred";

export interface CaseDoc {
  key: "hp" | "consent" | "anes" | "imaging" | "meds" | "questionnaire";
  label: string;
  status: "done" | "missing" | "requested";
  note?: string;
  at?: string;
}

export interface LoggedImplant { model: string; size: string; lot: string; serial: string; expires: string; at: string }

export interface SurgCase {
  id: string;
  apptId: string;
  patientId: string;
  surgeonId: string;
  procedure: string;
  cpt: string;
  /** Operative side. */
  side: "Right" | "Left" | "Both";
  room: string;
  start: string;
  minutes: number;
  stage: CaseStage;
  times: Partial<Record<CaseStage, string>>;
  anesthesia: "General" | "General with nerve block" | "Spinal with nerve block" | "Local with MAC" | "MAC" | "Topical";
  anesthetist: string;
  docs: CaseDoc[];
  /** Four digits shown on the family board instead of a name. */
  code: string;
  /** Second-side cases (the other knee, hand or eye) reuse the first side's questionnaire and paperwork. */
  firstSideOn?: string;
  /** Implant planned from imaging and templating, for joint replacement and repair cases. */
  plannedImplant?: { model: string; size: string };
  implant?: LoggedImplant;
  timeOutAt?: string;
  medsVerifiedAt?: string;
  opNote?: { sections: NoteSection[]; signedAt?: string; signedBy?: string };
  claim?: "waiting" | "ready" | "submitted" | "paid";
  claimId?: string;
  transfer?: { to: string; at: string; reason: string };
}

export interface PrefCard {
  id: string;
  surgeonId: string;
  procedure: string;
  cpt: string;
  minutes: number;
  anesthesia: SurgCase["anesthesia"];
  supplies: { item: string; qty: number; unit: number }[];
  implant?: { item: string; unit: number };
  drugs: string[];
  /** Op note template; {side}, {implant}, {size}, {lot}, {anes} and {minutes} are filled from the case. */
  note: NoteSection[];
  /** Sample facility payment used for case costing. */
  pays: number;
  updatedAt: string;
}

export interface ImplantStock { id: string; item: string; onHand: number; par: number; unit: number; nextExpiry: string }

export interface AscData {
  rooms: { name: string; surgeonId?: string; note: string }[];
  cases: SurgCase[];
  cards: PrefCard[];
  implants: ImplantStock[];
}

export interface Briefing {
  day: string;
  headline: string;
  items: { title: string; detail: string; href: string; module: string }[];
  live: boolean;
}

// ---------- Added Dec 9: imaging, care plans, care time (CCM), journals, inventory, faxes and referrals, team, time and pay, activity log.

export interface ImagingOrder {
  id: string;
  patientId: string;
  providerId: string;
  study: string;
  reason: string;
  facility: string;
  orderedAt: string;
  status: "ordered" | "scheduled" | "resulted" | "reviewed";
  scheduledFor?: string;
  resultAt?: string;
  report?: string;
  impression?: string;
  abnormal?: boolean;
  reviewedAt?: string;
  reviewedBy?: string;
  /** What the clinician decided to do next, written when the report is reviewed. */
  followUp?: string;
}

export interface CareGoal { id: string; text: string; target: string; status: "on track" | "needs attention" | "met" }
export interface CareAction { id: string; text: string; owner: "Patient" | "Care team" | "Provider"; done: boolean }

export interface CarePlan {
  id: string;
  patientId: string;
  title: string;
  conditions: string[];
  goals: CareGoal[];
  actions: CareAction[];
  reviewBy: string;
  updatedAt: string;
  updatedBy: string;
  /** Shared with the patient in the patient app. */
  shared: boolean;
}

/** A patient enrolled in chronic care management, with the consent the program needs. */
export interface CcmEnrollment { patientId: string; consentAt: string; consentBy: string; program: "CCM" | "PCM" }
export interface CareTimeEntry { id: string; patientId: string; at: string; minutes: number; by: string; activity: string }

export interface JournalEntry {
  id: string;
  patientId: string;
  at: string;
  kind: "food" | "sleep" | "symptom" | "mood" | "activity";
  text: string;
  /** Hours for sleep, 0-10 severity for symptoms, 1-5 for mood, minutes for activity. */
  value?: number;
}

export interface StockLot {
  id: string;
  item: string;
  category: string;
  unit: string;
  lot: string;
  expires: string;
  qty: number;
  location: string;
  costPerUnit: number;
  /** Reorder when on-hand for the item falls to this many units. */
  reorderAt: number;
  vendor: string;
}

export interface StockUse { id: string; at: string; item: string; lot: string; qty: number; unit: string; patientId?: string; by: string; note: string }

export interface Fax {
  id: string;
  from: string;
  fromNumber: string;
  pages: number;
  receivedAt: string;
  /** Arrow's suggestion of what the document is and whose chart it belongs to; staff confirm before it is filed. */
  docType: string;
  patientId?: string;
  summary: string;
  status: "new" | "filed";
  filedAt?: string;
  filedBy?: string;
  dir?: "in" | "out";
}

export interface Referral {
  id: string;
  patientId: string;
  dir: "out" | "in";
  party: string;
  specialty: string;
  reason: string;
  status: "draft" | "sent" | "scheduled" | "seen" | "closed" | "received" | "booked";
  at: string;
  via: "fax" | "direct";
  urgency: "routine" | "urgent";
  history: { at: string; text: string }[];
}

export type Role = "Owner" | "Clinician" | "Medical assistant" | "Front desk" | "Billing";

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  providerId?: string;
  /** Sites this person can work in. Missing means every location. */
  locations?: string[];
  twoStep: boolean;
  status: "active" | "invited" | "removed";
  lastActive?: string;
  pay: { type: "hourly"; rate: number } | { type: "production"; percent: number; base?: number } | { type: "salary"; annual: number };
}

export interface TimeEntry { id: string; staffId: string; in: string; out?: string; breakMin: number; note?: string }

export interface AuditEvent { id: string; at: string; who: string; action: string; target: string; device: string }

// ---------- Added Dec 11: procedure charting on anatomy maps.
export type ProcMapKind = "face" | "body-front" | "body-back" | "feet-dorsal" | "feet-plantar" | "eyes" | "dog-left" | "dog-right" | "cat-left" | "cat-right" | "photo";
export interface ProcMap { id: string; kind: ProcMapKind; /** The patient's own photo (a data URL), for kind "photo". */ photo?: string }
export interface ProcPoint {
  id: string;
  mapId: string;
  /** Position as a fraction of the map's width and height. */
  x: number;
  y: number;
  productId: string;
  dose: number;
  /** Named anatomic region, with the patient's side ("Left corrugator, medial"). */
  region: string;
  /** The mirrored point on the other side, when placed with Mirror on. */
  pair?: string;
}
/** A photo in the procedure. src is a data URL, or "sample:<name>" for the illustrated sample photos. */
export interface ProcPhoto { id: string; kind: "before" | "after"; src: string; caption: string; at: string }
export interface ProcLot { productId: string; item: string; lot: string; expires: string; qty: number; unit: string }
export interface Procedure {
  id: string;
  patientId: string;
  providerId: string;
  title: string;
  code?: string;
  status: "planned" | "in-progress" | "completed";
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  completedBy?: string;
  maps: ProcMap[];
  points: ProcPoint[];
  photos: ProcPhoto[];
  notes: string;
  /** Lots taken out of inventory when the procedure was completed. */
  lots?: ProcLot[];
}
