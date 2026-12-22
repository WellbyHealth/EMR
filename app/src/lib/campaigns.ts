// Campaigns in Growth & CRM: who to reach (smart audiences), what to say (templates per campaign type),
// who is allowed to get it (consent, opt-outs, quiet hours, frequency cap), and what it earned (attributed bookings).
// Sending is simulated in the prototype: nothing leaves the app until a texting and email provider is connected.
import type { Campaign, CampaignBooking, CampaignType, Channel, Patient, PracticeData, SpecialtyId } from "./types";

const DAY = 86400000;
export const CAP_DAYS = 14;
export const ATTRIBUTION_DAYS = 30;
export const QUIET = { start: 8, end: 21 };

const people = (d: PracticeData) => (d.kind === "vet" ? "pets" : d.specialty === "med-spa" ? "clients" : "patients");
const future = (d: PracticeData, p: Patient) => d.appointments.some((a) => a.patientId === p.id && a.status === "scheduled" && new Date(a.start).getTime() > Date.now());
const since = (iso?: string) => (iso ? (Date.now() - new Date(iso).getTime()) / DAY : Infinity);

/** What a recall, a launch and a seasonal campaign mean in each kind of practice. */
const PLAYBOOK: Record<SpecialtyId, { recall: { service: string; days: number; visit: number }; launch: { service: string; visit: number }; seasonal: { name: string; line: string; visit: number } }> = {
  "primary-care": { recall: { service: "annual wellness visit", days: 330, visit: 0 }, launch: { service: "same-day telehealth visits", visit: 4 }, seasonal: { name: "Flu shots", line: "Flu shots are in. Book a quick visit", visit: 2 } },
  dermatology: { recall: { service: "yearly skin check", days: 330, visit: 0 }, launch: { service: "cosmetic consults", visit: 3 }, seasonal: { name: "Summer skin checks", line: "Before summer, it's a good time for a skin check. Book a time", visit: 0 } },
  "med-spa": { recall: { service: "next neurotoxin touch-up", days: 90, visit: 0 }, launch: { service: "microneedling", visit: 3 }, seasonal: { name: "Holiday glow", line: "Holiday appointments are filling up. Book your HydraFacial", visit: 2 } },
  "functional-medicine": { recall: { service: "3-month check-in", days: 90, visit: 1 }, launch: { service: "IV nutrient therapy", visit: 4 }, seasonal: { name: "New year reset", line: "Start the year with a lab review. Book a time", visit: 1 } },
  veterinary: { recall: { service: "yearly wellness exam and vaccines", days: 330, visit: 0 }, launch: { service: "dental cleanings with digital X-rays", visit: 3 }, seasonal: { name: "Flea and tick season", line: "Flea and tick season is here. Book a quick visit for {pet}", visit: 1 } },
  "surgery-center": { recall: { service: "follow-up visit", days: 180, visit: 2 }, launch: { service: "outpatient joint replacement", visit: 3 }, seasonal: { name: "Use your benefits before year end", line: "If you've met your deductible, now is a good time to schedule. Pick a date", visit: 2 } },
  "eye-care": { recall: { service: "yearly eye exam", days: 330, visit: 6 }, launch: { service: "laser trabeculoplasty (SLT)", visit: 3 }, seasonal: { name: "Use your benefits before year end", line: "If you've met your deductible, now is a good time to schedule. Pick a date", visit: 6 } },
  "spine-ortho": { recall: { service: "6-month spine check", days: 180, visit: 1 }, launch: { service: "same-week injection visits", visit: 3 }, seasonal: { name: "Use your benefits before year end", line: "If you've met your deductible, now is a good time to schedule. Pick a date", visit: 0 } },
  podiatry: { recall: { service: "routine foot care visit", days: 61, visit: 2 }, launch: { service: "same-day ingrown nail visits", visit: 5 }, seasonal: { name: "Sandal season", line: "Sandal season is almost here. Book a nail and heel check", visit: 2 } },
  dental: { recall: { service: "six-month cleaning and exam", days: 180, visit: 0 }, launch: { service: "clear aligner consults", visit: 6 }, seasonal: { name: "Use your dental benefits before they reset", line: "Your dental benefits reset January 1. Book your visit", visit: 2 } },
};
export const playbook = (d: PracticeData) => PLAYBOOK[d.specialty];

export interface Segment { key: string; name: string; goal: string; members: (d: PracticeData) => Patient[] }

export function segments(d: PracticeData): Segment[] {
  const pb = playbook(d);
  const list: Segment[] = [
    { key: "lapsed", name: "Lapsed: no visit in 6+ months", goal: "Win back", members: (x) => x.patients.filter((p) => p.status === "lapsed") },
    { key: "due", name: `Due for ${pb.recall.service}`, goal: "Book recalls", members: (x) => x.patients.filter((p) => p.status !== "new" && since(p.lastVisit) >= pb.recall.days) },
    { key: "no-next", name: "Active, nothing booked", goal: "Book next visit", members: (x) => x.patients.filter((p) => p.status === "active" && !future(x, p)) },
    { key: "recent", name: "Seen in the last 7 days", goal: "Ask for a review", members: (x) => x.patients.filter((p) => x.appointments.some((a) => a.patientId === p.id && a.status === "done" && since(a.start) <= 7)) },
    { key: "all", name: `All ${people(d)}`, goal: "Announce", members: (x) => x.patients.filter((p) => p.status !== "new" || x.appointments.some((a) => a.patientId === p.id)) },
    { key: "new", name: "New, first visit not yet done", goal: "Welcome and prepare", members: (x) => x.patients.filter((p) => p.status === "new") },
    { key: "vip", name: "Top lifetime value", goal: "Thank and retain", members: (x) => [...x.patients].sort((a, b) => b.ltv - a.ltv).slice(0, 8) },
    { key: "members", name: "Members", goal: "Use member benefits", members: (x) => x.patients.filter((p) => p.membership) },
  ];
  return list.filter((s) => s.key !== "members" || d.patients.some((p) => p.membership));
}

export interface TypeDef { key: CampaignType; name: string; blurb: string; segment: string; goal: string; books: boolean }

export const TYPES: TypeDef[] = [
  { key: "winback", name: "Win back lapsed", blurb: "No visit in 6+ months and nothing booked.", segment: "lapsed", goal: "Win back", books: true },
  { key: "recall", name: "Recall", blurb: "Due for their next routine visit.", segment: "due", goal: "Book recalls", books: true },
  { key: "launch", name: "New service", blurb: "Tell people about something new you offer.", segment: "all", goal: "Fill the new service", books: true },
  { key: "review", name: "Review request", blurb: "Ask people seen this week for a review.", segment: "recent", goal: "More reviews", books: false },
  { key: "seasonal", name: "Seasonal", blurb: "A timely reminder for the season.", segment: "all", goal: "Fill seasonal slots", books: true },
  { key: "custom", name: "Custom", blurb: "Start from scratch.", segment: "all", goal: "Book next visit", books: true },
];
export const typeDef = (t?: CampaignType) => TYPES.find((x) => x.key === t) ?? TYPES[5];

/** Guess the type of a campaign saved before types existed, from its name and goal. */
export function inferType(c: Pick<Campaign, "name" | "goal" | "segment">): CampaignType {
  const s = `${c.name} ${c.goal} ${c.segment}`.toLowerCase();
  if (/review/.test(s)) return "review";
  if (/lapsed|win back|ex-member|re-engage|miss/.test(s)) return "winback";
  if (/flu|summer|season|holiday|winter|year end/.test(s)) return "seasonal";
  if (/new service|launch|announce/.test(s)) return "launch";
  if (/care gap|without|due|annual|recall|recheck|check-in|vaccine|wellness|overdue|one-week|two-week|second eye|second side/.test(s)) return "recall";
  return "custom";
}

/** Starting text for each type. {first}, {pet}, {link} and {review} are filled per recipient. */
export function template(d: PracticeData, t: CampaignType, service?: string) {
  const pb = playbook(d);
  const p = d.practice;
  const who = d.kind === "vet" ? "{pet}" : "you";
  const svc = service || pb.launch.service;
  switch (t) {
    case "winback": return {
      sms: `Hi {first}, it's ${p}. It's been a while and we'd love to see ${who} again. Pick a time that works: {link}`,
      subject: `We'd love to see ${who === "you" ? "you" : "{pet}"} again`,
      email: `Hi {first},\n\nIt's been a while since ${who === "you" ? "your last visit" : "{pet}'s last visit"} at ${p}, and we wanted to check in. Booking takes about a minute, and you can pick any open time that suits you.\n\nBook a visit: {link}\n\nWarmly,\nThe team at ${p}`,
    };
    case "recall": return {
      sms: `Hi {first}, it's ${p}. ${d.kind === "vet" ? "{pet} is" : "You're"} due for ${d.kind === "vet" ? "a" : "your"} ${pb.recall.service}. Book in a few taps: {link}`,
      subject: `Time for ${d.kind === "vet" ? "{pet}'s" : "your"} ${pb.recall.service}`,
      email: `Hi {first},\n\nOur records show ${d.kind === "vet" ? "{pet} is" : "you're"} due for ${d.kind === "vet" ? "a" : "your"} ${pb.recall.service}. Staying on schedule is the easiest way to stay ahead of things.\n\nPick a time: {link}\n\nSee you soon,\nThe team at ${p}`,
    };
    case "launch": return {
      sms: `Hi {first}, it's ${p}. We now offer ${svc}. Want to try it? Book a time: {link}`,
      subject: `New at ${p}: ${svc}`,
      email: `Hi {first},\n\nWe're excited to share that ${p} now offers ${svc}. Reply to this email with any questions, or book a time that works for you.\n\nBook now: {link}\n\nThe team at ${p}`,
    };
    case "review": return {
      sms: `Thanks for visiting ${p}, {first}. If we took good care of ${who}, would you leave us a quick review? {review}`,
      subject: `How did we do, {first}?`,
      email: `Hi {first},\n\nThank you for choosing ${p}. If we took good care of ${who}, a quick review helps other ${d.kind === "vet" ? "pet owners" : "people"} find us. It takes about a minute.\n\nLeave a review: {review}\n\nThank you,\nThe team at ${p}`,
    };
    case "seasonal": return {
      sms: `Hi {first}, it's ${p}. ${pb.seasonal.line}: {link}`,
      subject: `${pb.seasonal.name} at ${p}`,
      email: `Hi {first},\n\n${pb.seasonal.line} at ${p}. Open times are listed online and booking takes about a minute.\n\nBook now: {link}\n\nThe team at ${p}`,
    };
    default: return {
      sms: `Hi {first}, it's ${p}. It's time to book ${d.kind === "vet" ? "{pet}'s" : "your"} next visit. Pick a time: {link}`,
      subject: `Book your next visit at ${p}`,
      email: `Hi {first},\n\nIt's time to book ${d.kind === "vet" ? "{pet}'s" : "your"} next visit at ${p}.\n\nPick a time: {link}\n\nThe team at ${p}`,
    };
  }
}

/** Opt-out text added to every marketing text and email if the writer left it out. */
export const SMS_STOP = "Reply STOP to opt out.";
export const smsFinal = (m: string) => (/\bstop\b/i.test(m) ? m : `${m.trim()} ${SMS_STOP}`);
export const emailFooter = (d: PracticeData) => `You're getting this because you opted in to updates from ${d.practice}. Unsubscribe: one click, honored right away. ${d.locations?.[0] ? `${d.practice}, ${d.locations[0].city}` : d.practice}.`;

/** Words that would reveal a diagnosis or sensitive condition in a message others might see on a lock screen. */
export const SENSITIVE = /diabet|a1c|cancer|melanoma|hiv|pregnan|fertility|depress|anxiety|std|sti\b|psych|weight loss|glp-1|semaglutide|opioid|addiction|hepatitis/i;

export interface Reach {
  members: Patient[];
  recipients: Patient[];
  byChannel: Partial<Record<Channel, number>>;
  excluded: { noConsent: number; optedOut: number; recent: number; noContact: number };
}

/** Channels a patient can get marketing on: needs consent, contact details, and no opt-out on that channel. */
export function channelsFor(p: Patient, chs: Channel[]): Channel[] {
  if (!p.consentMarketing) return [];
  return chs.filter((c) => !(p.optOuts ?? []).includes(c) && (c === "email" ? !!p.email : c === "portal" ? true : !!p.phone));
}

/** Who a campaign would reach, and why the rest are left out. */
export function reach(d: PracticeData, members: Patient[], chs: Channel[], selfId?: string): Reach {
  const recentIds = new Set<string>();
  d.campaigns.forEach((c) => {
    if (c.id === selfId || !c.sentAt || since(c.sentAt) > CAP_DAYS || c.type === "review") return;
    (c.recipients ?? []).forEach((id) => recentIds.add(id));
  });
  const excluded = { noConsent: 0, optedOut: 0, recent: 0, noContact: 0 };
  const byChannel: Partial<Record<Channel, number>> = {};
  const recipients: Patient[] = [];
  for (const p of members) {
    if (!p.consentMarketing) { excluded.noConsent++; continue; }
    const ok = channelsFor(p, chs);
    if (!ok.length) { if (chs.every((c) => (p.optOuts ?? []).includes(c))) excluded.optedOut++; else excluded.noContact++; continue; }
    if (recentIds.has(p.id)) { excluded.recent++; continue; }
    recipients.push(p);
    ok.forEach((c) => (byChannel[c] = (byChannel[c] ?? 0) + 1));
  }
  return { members, recipients, byChannel, excluded };
}

/** Texts only go out 8 AM to 9 PM. A send outside that waits until 9 AM. */
export function quietAdjust(at: Date): { at: Date; moved: boolean } {
  const h = at.getHours();
  if (h >= QUIET.start && h < QUIET.end) return { at, moved: false };
  const n = new Date(at);
  if (h >= QUIET.end) n.setDate(n.getDate() + 1);
  n.setHours(9, 0, 0, 0);
  return { at: n, moved: true };
}

/** Deterministic 0..1 from a string, so simulated results don't jump around between renders. */
function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

const RATES: Record<CampaignType, { open: number; click: number; book: number; review?: number }> = {
  winback: { open: 0.7, click: 0.3, book: 0.16 }, recall: { open: 0.78, click: 0.38, book: 0.24 }, launch: { open: 0.6, click: 0.2, book: 0.07 },
  review: { open: 0.74, click: 0.4, book: 0, review: 0.22 }, seasonal: { open: 0.66, click: 0.26, book: 0.12 }, custom: { open: 0.68, click: 0.28, book: 0.14 },
};

/** Which visit a booking from this campaign is for, and what it's worth. */
export function bookingVisit(d: PracticeData, c: Campaign) {
  const pb = playbook(d);
  const t = c.type ?? "custom";
  const i = t === "recall" ? pb.recall.visit : t === "launch" ? pb.launch.visit : t === "seasonal" ? pb.seasonal.visit : 0;
  // The second-eye list books the surgery itself, not another yearly exam.
  const v = /second eye/i.test(c.name) ? d.visitTypes[0] : d.visitTypes[Math.min(i, d.visitTypes.length - 1)];
  const price = v.price || Math.round(d.visitTypes.reduce((s, x) => s + x.price, 0) / d.visitTypes.length);
  return { name: v.name, price };
}

/**
 * Simulate sending: who it was delivered to, who opened, who booked and who opted out.
 * Opt-outs are written back to the patient so every later campaign respects them.
 */
export function simulateSend(d: PracticeData, c: Campaign, recipients: Patient[], sentAt: Date) {
  const t = c.type ?? "custom";
  const r = RATES[t];
  const seed = `${c.id}:${c.name}`;
  const delivered = recipients.filter((p) => hash(`${seed}:d:${p.id}`) > 0.02);
  const opened = delivered.filter((p) => hash(`${seed}:o:${p.id}`) < r.open);
  const clicked = opened.filter((p) => hash(`${seed}:c:${p.id}`) < r.click / r.open);
  const optOut = delivered.filter((p) => hash(`${seed}:x:${p.id}`) < 0.015);
  let booked = clicked.filter((p) => hash(`${seed}:b:${p.id}`) < r.book / Math.max(r.click, 0.01) && !optOut.includes(p));
  if (r.book > 0 && !booked.length && clicked.length) booked = [clicked[0]];
  const visit = bookingVisit(d, c);
  const bookings: CampaignBooking[] = booked.map((p, i) => {
    const when = new Date(sentAt.getTime() + (1 + Math.floor(hash(`${seed}:w:${p.id}`) * 12)) * DAY);
    when.setHours(9 + (i % 8), i % 2 ? 30 : 0, 0, 0);
    return { patientId: p.id, type: visit.name, at: when.toISOString(), amount: visit.price, bookedAt: new Date(sentAt.getTime() + (2 + i * 3) * 3600000).toISOString() };
  });
  optOut.forEach((p) => {
    const pt = d.patients.find((x) => x.id === p.id);
    if (pt) pt.optOuts = Array.from(new Set([...(pt.optOuts ?? []), ...(c.channels.includes("sms") ? ["sms" as Channel] : ["email" as Channel])]));
  });
  const reviews = r.review ? clicked.filter((p) => hash(`${seed}:r:${p.id}`) < r.review! / r.click).length : undefined;
  return {
    sentAt: sentAt.toISOString(),
    recipients: recipients.map((p) => p.id),
    bookings,
    stats: { delivered: delivered.length, opened: opened.length, clicked: clicked.length, booked: bookings.length, revenue: bookings.reduce((s, b) => s + b.amount, 0), optOuts: optOut.length, reviews },
  };
}

/** Fill a message for one recipient. */
export function fill(m: string, p: Patient | undefined, link: string, review: string) {
  const first = p ? (p.pet ? p.pet.owner.split(" ")[0] : p.firstName) : "Alex";
  const pet = p?.pet ? p.name.split(" ")[0] : "your pet";
  return m.replace(/\{first\}/g, first).replace(/\{pet\}/g, pet).replace(/\{link\}/g, link).replace(/\{review\}/g, review);
}

export const reviewLink = (d: PracticeData) => d.reviewUrl || `g.page/r/${d.practice.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "")}/review`;

/**
 * Give campaigns saved before Dec 9 a type, recipients, a send date and attributed bookings, and add an
 * always-on review request and a scheduled seasonal campaign to every practice. Runs once per practice.
 */
export function addCampaignData(d: PracticeData) {
  if (d.campaignsV2) return;
  d.campaignsV2 = true;
  const segs = segments(d);
  const pts = d.patients;
  // A few people who replied STOP or unsubscribed earlier, so exclusions are visible.
  pts.filter((p, i) => p.consentMarketing && i % 17 === 5).forEach((p, i) => (p.optOuts = i % 2 ? ["email"] : ["sms"]));

  d.campaigns.forEach((c, i) => {
    c.type = c.type ?? inferType(c);
    if (!segs.some((s) => s.key === c.segment)) c.segment = typeDef(c.type).segment;
    if (!c.subject) { const tp = template(d, c.type); c.subject = tp.subject; c.emailBody = tp.email; }
    if (c.status === "sent" && !c.recipients) {
      const pool = (segs.find((s) => s.key === (c.type === "recall" ? "due" : "lapsed"))?.members(d) ?? pts).filter((p) => p.consentMarketing);
      const consented = pts.filter((p) => p.consentMarketing);
      const list = /second eye/i.test(c.name) ? consented.filter((_, k) => k % 5 === 0) : pool.length >= 6 ? pool : consented.filter((_, k) => k % 2 === 0);
      const res = simulateSend(d, { ...c, id: `seed${i}` }, list, new Date(Date.now() - 16 * DAY - 3 * 3600000));
      Object.assign(c, res, { audience: list.length, sendAt: res.sentAt, simulated: true });
    }
    if (c.status === "scheduled" && !c.sendAt) {
      const at = new Date(Date.now() + 2 * DAY); at.setHours(10, 0, 0, 0);
      c.sendAt = at.toISOString();
    }
  });

  const tpR = template(d, "review");
  const recent = pts.filter((p) => p.consentMarketing).slice(0, 26);
  const review: Campaign = { id: "cmp-review", type: "review", name: "Review request after each visit", goal: "More reviews", segment: "recent", audience: recent.length, channels: ["sms"], status: "active", message: tpR.sms, subject: tpR.subject, emailBody: tpR.email };
  Object.assign(review, simulateSend(d, review, recent, new Date(Date.now() - 21 * DAY)), { simulated: true });

  const pb = playbook(d);
  const tpS = template(d, "seasonal");
  const at = new Date(Date.now() + 4 * DAY); at.setHours(10, 0, 0, 0);
  const allSeg = segs.find((s) => s.key === "all")!;
  const seasonal: Campaign = { id: "cmp-seasonal", type: "seasonal", name: pb.seasonal.name, goal: "Fill seasonal slots", segment: "all", audience: reach(d, allSeg.members(d), ["sms", "email"]).recipients.length, channels: ["sms", "email"], status: "scheduled", sendAt: at.toISOString(), message: tpS.sms, subject: tpS.subject, emailBody: tpS.email, followUp: { afterDays: 5, channel: "email" } };
  d.campaigns.push(review, seasonal);
}
