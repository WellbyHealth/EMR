import { NAMES, PET_NAMES, SPECIALTIES } from "./specialties";
import type {
  Appointment, BankAccount, Bill, BookingSource, Campaign, Claim, ClaimStatus, DispenseOrder, Message, Patient,
  Payment, PracticeData, Prescription, Product, SpecialtyId, SpendTxn, Task, Thread, VisitNote,
} from "./types";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86400000;

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function generate(specialty: SpecialtyId): PracticeData {
  const cfg = SPECIALTIES[specialty];
  const r = rng([...specialty].reduce((s, c) => s * 31 + c.charCodeAt(0), 7));
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const today = startOfDay();
  const daysAgo = (n: number, h = 10, m = 0) => new Date(today.getTime() - n * DAY + h * 3600000 + m * 60000).toISOString();
  let idc = 0;
  const id = (p: string) => `${p}${++idc}`;
  const isVet = cfg.kind === "vet";
  const insured = cfg.kind === "insurance";

  // ---------- products
  const products: Product[] = cfg.products.map((p, i) => ({
    id: `prod${i + 1}`, name: p.name, category: p.category, price: p.price,
    cost: Math.round(p.price * 0.48), stock: int(4, 60),
  }));

  // ---------- patients
  const patients: Patient[] = [];
  const usedNames = new Set<string>();
  for (let i = 0; i < 36; i++) {
    const sex: "F" | "M" = cfg.id === "med-spa" ? (r() < 0.85 ? "F" : "M") : r() < 0.55 ? "F" : "M";
    let first = "", last = "", full = "";
    do {
      first = pick(sex === "F" ? NAMES.FIRST_F : NAMES.FIRST_M);
      last = pick(NAMES.LAST);
      full = `${first} ${last}`;
    } while (usedNames.has(full));
    usedNames.add(full);
    const sp = cfg.species ? pick(cfg.species) : undefined;
    const petName = isVet ? PET_NAMES[i % PET_NAMES.length] : "";
    const name = isVet ? `${petName} ${last}` : full;
    const age = isVet ? int(1, 14) : cfg.id === "med-spa" ? int(26, 62) : int(19, 81);
    const nProb = int(1, 3);
    const problems = [...cfg.diagnoses].sort(() => r() - 0.5).slice(0, nProb);
    const status: Patient["status"] = i < 4 ? "new" : r() < 0.2 ? "lapsed" : "active";
    const lastVisitDays = status === "new" ? undefined : status === "lapsed" ? int(190, 420) : int(5, 160);
    const payer = pick(cfg.payers);
    const membership = cfg.memberships.length && r() < 0.45 ? pick(cfg.memberships) : undefined;
    const ltv = Math.round((status === "new" ? 0 : int(400, 9000)) / 10) * 10;
    patients.push({
      id: `pt${i + 1}`,
      name,
      firstName: isVet ? first : first,
      age,
      sex,
      phone: `(555) ${int(200, 899)}-${String(int(1000, 9999))}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
      pet: isVet && sp ? { species: sp.species, breed: pick(sp.breeds), owner: full, weightLb: sp.species === "Dog" ? int(14, 88) : int(7, 16) } : undefined,
      payer,
      memberId: insured ? `${payer.slice(0, 3).toUpperCase()}${int(100000000, 999999999)}` : "",
      membership,
      status,
      tags: [
        ...(membership ? ["Member"] : []),
        ...(ltv > 5000 ? ["VIP"] : []),
        ...(status === "new" ? ["New"] : []),
        ...(r() < 0.15 ? ["Prefers text"] : []),
      ],
      problems,
      meds: [...cfg.meds].sort(() => r() - 0.5).slice(0, int(0, 3)),
      allergies: r() < 0.25 ? [pick(["Penicillin", "Sulfa", "Latex", "Codeine", "Lidocaine"])] : [],
      vitals: isVet
        ? [{ label: "Weight", value: "" }, { label: "Temp", value: `${(100.5 + r() * 2).toFixed(1)} °F` }, { label: "HR", value: `${int(80, 140)} bpm` }]
        : [{ label: "BP", value: `${int(112, 148)}/${int(70, 92)}` }, { label: "HR", value: `${int(58, 92)}` }, { label: "BMI", value: (21 + r() * 11).toFixed(1) }],
      balance: r() < 0.3 ? int(25, 480) : 0,
      ltv,
      lastVisit: lastVisitDays !== undefined ? daysAgo(lastVisitDays) : undefined,
      notes: [],
      consentMarketing: r() < 0.8,
    });
  }
  for (const p of patients) {
    if (p.pet) p.vitals[0].value = `${p.pet.weightLb} lb`;
    if (p.lastVisit) {
      const vt = pick(cfg.visitTypes);
      const note: VisitNote = {
        id: id("note"),
        date: p.lastVisit,
        providerId: pick(cfg.providers).id,
        visitType: vt.name,
        sections: [
          { title: isVet ? "History" : "Subjective", body: `Seen for ${vt.name.toLowerCase()}. ${p.problems[0]?.label ?? "No new concerns"}, stable.` },
          { title: "Assessment", body: p.problems.map((d) => `${d.label} (${d.code})`).join("; ") },
          { title: "Plan", body: "Continue current plan. Follow up as scheduled." },
        ],
        codes: [...vt.codes, ...p.problems.slice(0, 1).map((d) => d.code)],
        signed: true,
        aiDrafted: r() < 0.7,
      };
      p.notes.push(note);
    }
  }

  // ---------- appointments: past 14 days + today + next 14 days
  const appointments: Appointment[] = [];
  const sources: BookingSource[] = ["Front desk", "Online booking", "ARIYA voice agent", "ARIYA chat agent", "Partner AI assistant", "Patient portal"];
  const rooms = isVet ? ["Exam 1", "Exam 2", "Treatment"] : cfg.kind === "cash" ? ["Suite A", "Suite B", "Suite C"] : ["Room 1", "Room 2", "Room 3"];
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  for (let d = -14; d <= 14; d++) {
    const date = new Date(today.getTime() + d * DAY);
    const dow = date.getDay();
    if (dow === 0 || (dow === 6 && cfg.kind === "insurance")) continue;
    for (const prov of cfg.providers) {
      let t = 8 * 60 + (prov.id === "p2" ? 30 : 0);
      const end = dow === 6 ? 13 * 60 : 17 * 60;
      while (t < end) {
        const vt = pick(cfg.visitTypes);
        const fill = d < 0 ? 0.62 : d === 0 ? 0.6 : Math.max(0.2, 0.55 - d * 0.03);
        if (r() < fill && t + vt.minutes <= end) {
          const pt = pick(patients);
          const startD = new Date(date.getTime() + t * 60000);
          let status: Appointment["status"] = "scheduled";
          if (d < 0) status = r() < 0.06 ? "no-show" : "done";
          if (d === 0) {
            if (t + vt.minutes <= nowMin) status = "done";
            else if (t <= nowMin) status = "in-room";
            else if (t - nowMin < 30) status = "checked-in";
          }
          appointments.push({
            id: id("ap"), patientId: pt.id, providerId: prov.id, start: startD.toISOString(), minutes: vt.minutes, type: vt.name,
            status, source: r() < 0.45 ? "Front desk" : pick(sources), room: pick(rooms),
          });
          t += vt.minutes;
        } else {
          t += 15;
        }
        if (t >= 12 * 60 && t < 13 * 60) t = 13 * 60;
      }
    }
  }
  // make sure first 4 patients ("new") appear today/tomorrow and hero patient (pt5) is up next
  const todays = appointments.filter((a) => startOfDay(new Date(a.start)).getTime() === today.getTime());
  const upcomingToday = todays.filter((a) => a.status === "scheduled" || a.status === "checked-in").sort((a, b) => a.start.localeCompare(b.start));
  if (upcomingToday[0]) { upcomingToday[0].patientId = "pt5"; upcomingToday[0].type = cfg.visitTypes[cfg.kind === "insurance" ? 1 : 0].name; }
  if (upcomingToday[1]) upcomingToday[1].patientId = "pt1";
  if (upcomingToday[2]) { upcomingToday[2].patientId = "pt6"; upcomingToday[2].source = "Partner AI assistant"; }

  // ---------- inbox threads
  const threads: Thread[] = [];
  const team = ["Front desk", "Billing", "Nursing", cfg.providers[0].name];
  cfg.inbound.forEach((m, i) => {
    const pt = patients[(i * 5 + 2) % patients.length];
    const at = new Date(Date.now() - (i * 47 + 12) * 60000).toISOString();
    const msgs: Message[] = [];
    if (i % 2 === 0) {
      msgs.push({ id: id("m"), dir: "out", channel: "sms", author: "ARIYA", body: `Reminder: your visit at ${cfg.practice} is confirmed. Reply C to confirm or R to reschedule.`, at: daysAgo(6, 9), ai: true });
      msgs.push({ id: id("m"), dir: "in", channel: "sms", author: pt.name, body: "C", at: daysAgo(6, 9, 4) });
    }
    if (i === 1) msgs.push({ id: id("m"), dir: "internal", channel: "note", author: team[0], body: "Checked the schedule, Tue 3:15 or Wed 10:00 are open.", at: daysAgo(0, 8, 2) });
    msgs.push({ id: id("m"), dir: "in", channel: m.channel, author: isVet ? pt.pet!.owner : pt.name, body: m.body, at });
    threads.push({
      id: id("th"), patientId: pt.id, subject: m.subject, messages: msgs, unread: i < 4, status: "open",
      assignee: m.subject.toLowerCase().includes("bill") || m.subject.toLowerCase().includes("superbill") || m.subject.toLowerCase().includes("claim") ? "Billing" : m.priority ? "Nursing" : "Front desk",
      priority: m.priority ?? "normal",
    });
  });
  // some resolved history
  for (let i = 0; i < 4; i++) {
    const pt = patients[(i * 7 + 3) % patients.length];
    threads.push({
      id: id("th"), patientId: pt.id, subject: pick(["Appointment confirmed", "Receipt request", "Directions", "Form received"]), unread: false, status: "done", assignee: "Front desk", priority: "normal",
      messages: [
        { id: id("m"), dir: "in", channel: pick(["sms", "email", "portal"] as const), author: pt.name, body: pick(["Thanks so much!", "Got it, see you then.", "Can you send my receipt?", "Where do I park?"]), at: daysAgo(i + 1, 14) },
        { id: id("m"), dir: "out", channel: "sms", author: "ARIYA", body: "Happy to help! Let us know if you need anything else.", at: daysAgo(i + 1, 14, 3), ai: true },
      ],
    });
  }

  // ---------- claims (insurance practices) and payments
  const claims: Claim[] = [];
  const payments: Payment[] = [];
  const pastDone = appointments.filter((a) => a.status === "done").sort((a, b) => b.start.localeCompare(a.start));
  pastDone.forEach((a, i) => {
    const pt = patients.find((p) => p.id === a.patientId)!;
    const vt = cfg.visitTypes.find((v) => v.name === a.type)!;
    if (insured && vt.codes[0] !== "Self-pay" && i % 4 === 0) {
      const ageDays = Math.round((today.getTime() - startOfDay(new Date(a.start)).getTime()) / DAY);
      let status: ClaimStatus;
      if (ageDays <= 0) status = i % 5 === 0 ? "prior-auth" : i % 3 === 0 ? "eligibility" : "ready";
      else if (ageDays < 4) status = r() < 0.94 ? "submitted" : "denied";
      else status = r() < 0.95 ? "paid" : "denied";
      const billed = vt.price;
      const allowed = Math.round(billed * (0.62 + r() * 0.2));
      const copay = pick([0, 20, 30, 40]);
      const denials = ["CO-16: Missing modifier 25", "CO-197: Prior authorization required", "CO-50: Not medically necessary", "CO-22: Coordination of benefits", "CO-29: Timely filing"];
      const c: Claim = {
        id: `CLM-${2400 + i}`, patientId: pt.id, payer: pt.payer, dos: a.start, codes: vt.codes, icd: pt.problems.slice(0, 2).map((d) => d.code),
        billed, allowed: status === "paid" ? allowed : 0, paid: status === "paid" ? allowed - copay : 0, patientResp: copay, status,
        history: [{ at: a.start, text: "Encounter signed, charges captured" }],
      };
      if (status !== "eligibility") c.history.push({ at: a.start, text: "Eligibility verified (270/271): active coverage" });
      if (status === "prior-auth") c.aiNote = "Procedure requires prior auth for this payer. ARIYA drafted the request with chart excerpts.";
      if (status === "ready") c.aiNote = "Codes validated. No scrubber errors.";
      if (["submitted", "paid", "denied"].includes(status)) c.history.push({ at: a.start, text: "Claim scrubbed and submitted (837P)" });
      if (status === "paid") c.history.push({ at: new Date(new Date(a.start).getTime() + int(6, 18) * DAY).toISOString(), text: `ERA received, $${c.paid} posted automatically` });
      if (status === "denied") {
        c.denialReason = pick(denials);
        c.aiNote = c.denialReason.startsWith("CO-16") ? "Fix: add modifier 25 to E/M line, documentation supports separate service. Ready to resubmit." :
          c.denialReason.startsWith("CO-197") ? "Fix: submit retro authorization with visit note; payer allows 14 days." :
          c.denialReason.startsWith("CO-50") ? "Fix: appeal with clinical notes and guideline citation. Draft appeal ready." :
          c.denialReason.startsWith("CO-22") ? "Fix: patient has secondary coverage; confirm primary payer and rebill." : "Fix: proof of timely filing found in clearinghouse logs; appeal drafted.";
        c.history.push({ at: new Date(new Date(a.start).getTime() + 5 * DAY).toISOString(), text: `Denied: ${c.denialReason}` });
      }
      claims.push(c);
      if (status === "paid") payments.push({ id: id("pay"), patientId: pt.id, amount: c.paid, at: c.history[c.history.length - 1].at, method: "Insurance (ERA)", kind: `Claim ${c.id}` });
      if (copay) payments.push({ id: id("pay"), patientId: pt.id, amount: copay, at: a.start, method: pick(["Card on file", "Tap to pay", "HSA card"]), kind: "Copay" });
    } else {
      const amt = pt.membership && r() < 0.5 ? 0 : vt.price;
      if (amt > 0) payments.push({ id: id("pay"), patientId: pt.id, amount: amt, at: a.start, method: pick(["Card on file", "Tap to pay", "Text-to-pay", "HSA card"]), kind: a.type });
    }
  });
  // Earlier history (days 15 to 30): the schedule only covers two weeks back, so add payments at a similar daily pace
  // so 30-day reports aren't half empty. Each is tied to a real sample patient.
  const recent = payments.filter((p) => p.method !== "Membership");
  const perDay = Math.max(1, Math.round(recent.length / 14));
  for (let dAgo = 15; dAgo <= 30; dAgo++) {
    const day = new Date(today.getTime() - dAgo * DAY);
    if (day.getDay() === 0) continue;
    for (let k = 0; k < perDay; k++) {
      const src = recent[int(0, recent.length - 1)];
      if (!src) break;
      payments.push({ ...src, id: id("pay"), patientId: patients[int(0, patients.length - 1)].id, at: daysAgo(dAgo, int(8, 17)), kind: src.method === "Insurance (ERA)" ? "ERA batch (earlier claims)" : src.kind });
    }
  }
  if (cfg.memberships.length) {
    patients.filter((p) => p.membership).forEach((p, i) => {
      const price = Number((p.membership!.match(/\$(\d+)/) || [0, 99])[1]);
      payments.push({ id: id("pay"), patientId: p.id, amount: price, at: daysAgo((i % 28) + 1, 6), method: "Membership", kind: p.membership!.split(" (")[0] });
    });
  }

  // ---------- prescriptions and dispensing
  const prescriptions: Prescription[] = [];
  const orders: DispenseOrder[] = [];
  for (let i = 0; i < 8; i++) {
    const pt = patients[(i * 3 + 1) % patients.length];
    const rx = pick(cfg.rx);
    prescriptions.push({ id: id("rx"), patientId: pt.id, drug: rx.drug, sig: rx.sig, qty: rx.qty, refills: int(0, 3), pharmacy: isVet ? "In-house pharmacy" : pick(["CVS #4410, Main St", "Walgreens #1182", "Costco Pharmacy", "Mail order (Amazon Pharmacy)"]), status: i < 1 ? "draft" : i < 5 ? "sent" : "filled", at: daysAgo(i, 11) });
  }
  for (let i = 0; i < 10; i++) {
    const pt = patients[(i * 4 + 2) % patients.length];
    const items = [...products].sort(() => r() - 0.5).slice(0, int(1, 3)).map((p) => ({ productId: p.id, qty: 1 }));
    const total = items.reduce((s, it) => s + products.find((p) => p.id === it.productId)!.price * it.qty, 0);
    const status: DispenseOrder["status"] = i < 2 ? "recommended" : i < 4 ? "paid" : i < 6 ? "shipped" : "delivered";
    orders.push({ id: `ORD-${3100 + i}`, patientId: pt.id, items, total, status, at: daysAgo(i * 2, 13), autoship: r() < 0.4 });
    if (status !== "recommended") payments.push({ id: id("pay"), patientId: pt.id, amount: total, at: daysAgo(i * 2, 13), method: "Card on file", kind: "Dispensary order" });
  }

  // ---------- CRM campaigns
  const campaigns: Campaign[] = cfg.segments.map((s, i) => {
    const audience = int(18, 140);
    const sent = i === 0;
    return {
      id: id("cmp"), name: s.name, goal: s.goal, segment: s.name, audience, channels: i === 2 ? ["email"] : ["sms", "email"],
      status: sent ? "sent" : i === 1 ? "scheduled" : "draft", message: s.message,
      stats: sent ? { delivered: audience - 2, opened: Math.round(audience * 0.71), booked: Math.round(audience * 0.19), revenue: Math.round(audience * 0.19 * cfg.visitTypes[0].price) } : undefined,
    };
  });

  // ---------- ops and finance
  const bills: Bill[] = cfg.vendors.map((v, i) => ({
    id: `BILL-${880 + i}`, vendor: v.vendor, category: v.category, amount: v.amount, due: new Date(today.getTime() + (i * 4 - 2) * DAY).toISOString(),
    status: i < 2 ? "needs approval" : i < 4 ? "scheduled" : "paid", memo: i === 0 ? "Invoice matched to PO-1142; 1 line short-shipped" : v.category === "Rent" ? "Monthly lease, autopay" : "Matched to receiving log", poMatch: i !== 0,
  }));
  // Payroll is the biggest cost for most practices; two runs in the last 30 days and one coming up.
  const payroll = Math.round((cfg.providers.length * 7200 + 3 * 2300) / 10) * 10;
  [-14, -1, 13].forEach((dd, i) => bills.push({ id: `PAY-${310 + i}`, vendor: "Payroll (Gusto)", category: "Payroll", amount: payroll, due: new Date(today.getTime() + dd * DAY).toISOString(), status: dd < 0 ? "paid" : "scheduled", memo: `Semi-monthly payroll, ${cfg.providers.length} providers and 3 staff`, poMatch: true }));
  const accounts: BankAccount[] = [
    { id: "acc1", name: "Operating", bank: "First Republic Business", balance: int(84000, 160000), last4: "4471" },
    { id: "acc2", name: "Payroll", bank: "First Republic Business", balance: int(38000, 72000), last4: "9902" },
    { id: "acc3", name: "Tax reserve", bank: "ARIYA Treasury (4.1% APY)", balance: int(22000, 51000), last4: "1180" },
  ];
  const merchants = [["Amazon Business", "Office supplies"], ["Staples", "Office supplies"], ["Uber", "Travel"], ["Google Workspace", "Software"], ["Zoom", "Software"], ["Costco", "Breakroom"], ["Shell", "Travel"], ["Canva", "Marketing"]];
  const spend: SpendTxn[] = Array.from({ length: 12 }, (_, i) => {
    const [m, c] = pick(merchants);
    return { id: id("tx"), at: daysAgo(i, int(9, 18)), merchant: m, category: c, amount: Math.round((15 + r() * 380) * 100) / 100, card: pick(["Front desk card ··2210", "Dr. card ··8841", "Ops card ··5530"]), receipt: r() < 0.75 };
  });

  // ---------- tasks and activity
  const denied = claims.filter((c) => c.status === "denied").length;
  const tasks: Task[] = [
    { id: id("t"), text: `Review ${threads.filter((t) => t.unread).length} unread messages`, module: "Inbox", href: "/inbox", done: false },
    ...(insured ? [{ id: id("t"), text: `${denied} denied claims have AI fixes ready`, module: "RCM", href: "/rcm", done: false }] : [{ id: id("t"), text: "3 memberships renew tomorrow, 1 card expiring", module: "Payments", href: "/rcm", done: false }]),
    { id: id("t"), text: `${bills.filter((b) => b.status === "needs approval").length} bills need approval`, module: "Finance", href: "/finance", done: false },
    { id: id("t"), text: `Sign ${prescriptions.filter((p) => p.status === "draft").length} draft prescription`, module: "Pharmacy", href: "/pharmacy", done: false },
    { id: id("t"), text: `Launch "${campaigns[2].name}" campaign`, module: "CRM", href: "/crm", done: false },
  ];
  const activity = [
    { at: new Date(Date.now() - 6 * 60000).toISOString(), text: `Partner AI assistant booked ${patients[5].name} for ${cfg.visitTypes[0].name.toLowerCase()}`, module: "Scheduling" },
    { at: new Date(Date.now() - 22 * 60000).toISOString(), text: insured ? "ERA from Aetna auto-posted to 6 claims" : "Membership renewals collected for 9 clients", module: "Payments" },
    { at: new Date(Date.now() - 41 * 60000).toISOString(), text: "Voice agent answered 4 calls, booked 2, routed 1 to nursing", module: "Inbox" },
    { at: new Date(Date.now() - 95 * 60000).toISOString(), text: `Win-back campaign booked ${campaigns[0].stats?.booked ?? 4} visits`, module: "CRM" },
  ];

  return {
    specialty, practice: cfg.practice, kind: cfg.kind, providers: cfg.providers, visitTypes: cfg.visitTypes, products, patients, appointments,
    threads, claims, payments, campaigns, prescriptions, orders, bills, accounts, spend, tasks, activity,
  };
}
