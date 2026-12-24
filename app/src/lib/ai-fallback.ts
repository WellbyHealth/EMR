// Canned responses used when no AI credentials are configured, or a live call fails.
import type { AiRequest } from "./ai-types";

export function fallback(req: AiRequest): { text?: string; json?: unknown } {
  switch (req.mode) {
    case "scribe": {
      const t = req.transcript.join(" ").toLowerCase();
      const canned = CANNED.find((c) => t.includes(c.key));
      if (canned) {
        const note = JSON.parse(JSON.stringify(canned.note).replaceAll("Biscuit", req.patient.split(" ")[0]));
        return { json: { ...note, codes: note.codes.length ? note.codes : req.suggestedCodes } };
      }
      const has = (w: string) => new RegExp(`\\b${w}`).test(t);  // word start, so "year" or "clear" don't count as "ear"
      const isVet = req.kind === "vet";
      const isCash = req.kind === "cash";
      const subjective = req.transcript.filter((l) => /^(patient|client|owner):/i.test(l)).map((l) => l.replace(/^[^:]+:\s*/, "")).join(" ");
      const plan = req.transcript.filter((l) => /^(doctor|injector|vet):/i.test(l)).map((l) => l.replace(/^[^:]+:\s*/, "")).filter((l) => !/\?\s*$/.test(l)).slice(-3).join(" ") || "Continue the current plan. Recheck at the next visit.";
      const sections = [
        { title: isVet ? "History (owner reported)" : isCash && req.specialty === "med-spa" ? "Client goals" : "Subjective", body: subjective.slice(0, 420) },
        { title: isVet ? "Exam" : "Objective", body: req.specialty === "podiatry" ? "Right plantar hallux ulcer 1.2 x 0.9 x 0.3 cm, fat layer exposed, granular base, no probe to bone, no cellulitis. Monofilament absent at 6 of 10 sites, both feet. DP pulses faint, PT palpable. Nails 1 to 5 both feet thickened, yellow and dystrophic." : has("a1c") ? "A1c 7.1% (prior 7.8%). BP 134/84." : has("ferritin") ? "Ferritin 14 ng/mL (low). Vitamin D 22 ng/mL. TSH 2.1." : has("ear") ? "Bilateral erythematous ear canals with brown discharge, L > R. Cytology: yeast and cocci. Weight 62 lb (+3)." : has("units") ? "Dynamic glabellar and lateral canthal lines. Before photos captured. Consent signed." : req.specialty === "surgery-center" || req.specialty === "spine-ortho" ? "Operative site marked and verified with the patient. Medial joint line tenderness, small effusion, positive McMurray on the right. Neurovascularly intact distally. Vitals stable, NPO since midnight." : req.specialty === "dermatology" ? "Inflammatory papules along jawline; mild xerosis of cheeks." : isVet ? "Bright, alert, responsive. Vitals from intake reviewed. Exam otherwise within normal limits." : "Vitals from rooming reviewed. Well appearing, no acute distress. Exam otherwise unremarkable." },
        { title: "Assessment", body: req.diagnoses.slice(0, 2).map((d) => `${d.label} (${d.code})`).join("; ") },
        { title: "Plan", body: plan.slice(0, 420) },
      ];
      return {
        json: {
          sections,
          codes: req.specialty === "podiatry" ? ["99213-25", "11042", "11721-Q8"] : req.suggestedCodes,
          orders: req.specialty === "podiatry" ? ["Wound culture, right hallux", "X-ray, right foot, 3 views"] : has("cbc") ? ["CBC", "TSH", "Vitamin B12"] : has("ferritin") ? ["Ferritin (8 wk)", "25-OH Vitamin D (8 wk)"] : has("cytology") ? ["Ear cytology", "Rabies vaccine", "DHPP vaccine"] : [],
          followUp: req.specialty === "podiatry" ? "1 week" : req.specialty === "eye-care" ? "1 day" : has("three months") ? "3 months" : has("eight weeks") ? "8 weeks" : "2 weeks",
          patientSummary: "Thanks for coming in today. Your visit summary and next steps are in your portal, and we'll send a reminder before your follow-up.",
        },
      };
    }
    case "brief": {
      const top = [...req.facts].sort((a, b) => b.weight - a.weight).slice(0, 5);
      return { json: { headline: `Here's what needs you today at ${req.practice}.`, items: top.map(({ title, detail, href, module }) => ({ title, detail, href, module })) } };
    }
    case "reply":
      return {
        text: req.channel !== "Portal" && /result|biopsy|refill|rash|bruis|stitch|limp|mole|pain|chest|symptom|medic|dose|supplement|probiotic|lab/i.test(req.lastMessage)
          ? `Hi ${req.firstName}, thanks for reaching out to ${req.practice}. To keep your health information private we don't discuss it by ${req.channel.toLowerCase()}. Your care team will reply in your patient portal today, or call you if that's easier.`
          : `Hi ${req.firstName}, thanks for reaching out to ${req.practice}. ${
          /result/i.test(req.lastMessage) ? "Your results are in and your provider is reviewing them now. You'll get a portal message with their notes by end of day." :
          /move|reschedule|book|opening|saturday|session/i.test(req.lastMessage) ? "I can help with that. We have openings Tuesday at 3:15 PM or Wednesday at 10:00 AM. Which works better?" :
          /refill/i.test(req.lastMessage) ? "I've sent the refill request to your provider for approval. You'll get a text when it's at the pharmacy." :
          /bill|superbill|claim|price|gift/i.test(req.lastMessage) ? "I've looped in our billing team and they'll follow up today with the details." :
          "I've shared this with your care team and someone will get back to you shortly. If this is urgent, please call us."
        }`,
      };
    case "ask":
      return { text: answerFromSnapshot(req.question, req.snapshot) };
    case "book": {
      const want = req.messages[req.messages.length - 1]?.content.toLowerCase() ?? "";
      const slot = req.slots.find((s) => /morning|am\b/.test(want) ? s.label.includes("AM") : /afternoon|pm\b/.test(want) ? s.label.includes("PM") : true) ?? req.slots[0];
      if (req.messages.length < 2 || !/yes|book|works|perfect|sure|ok/i.test(want)) {
        return { json: { reply: `I can help with that. The next opening is ${slot?.label ?? "later this week"}. Want me to book it?`, bookSlotId: null } };
      }
      return { json: { reply: `You're booked for ${slot.label}. You'll get a text confirmation with check-in details.`, bookSlotId: slot.id } };
    }
    case "campaign":
      return { text: `Hi {first}, it's been a while since we've seen you at ${req.practice}. ${req.goal}: book a time that works for you here: {link}. Reply STOP to opt out.` };
    case "appeal":
      return { text: `To: ${req.payer} Appeals\nRe: Claim ${req.claimId}, date of service ${req.dos}\n\nWe are requesting reconsideration of the denial "${req.reason}". The enclosed visit documentation supports the services billed (${req.codes.join(", ")}) for diagnoses ${req.icd.join(", ")}. The service was medically necessary and documented as a separately identifiable evaluation. Please reprocess the claim for payment.\n\nSincerely,\nBilling Department, ${req.practice}` };
  }
}

// Dec 9 (Yaniv: "so much text"): denials read as a one-line total and the three that matter most, each with its fix in a
// few words, instead of every claim in full. Billing has the whole list.
const SHORT_FIX: Record<string, [string, string]> = {
  "CO-50": ["not medically necessary", "Appeal drafted."],
  "CO-22": ["other insurance is primary", "Rebill."],
  "CO-29": ["filed late", "Proof found, appeal drafted."],
  "CO-197": ["no prior auth", "Send retro auth with the note."],
  "CO-16": ["missing modifier 25", "Fixed, ready to resubmit."],
  "CO-16 (M76)": ["diagnosis not specific enough", "Recoded, ready to resubmit."],
  "CO-27": ["coverage ended", "New plan found, rebill."],
  "CO-11": ["diagnosis not linked", "Linked, ready to resubmit."],
};
function claimsAnswer(claims: string): string {
  if (!claims) return "";
  const denied = claims.split("\n").map((l) => l.match(/^- Denied \S+ (.+?) \$([\d,.]+): (CO-\d+(?: \(M76\))?)/)).filter((m): m is RegExpMatchArray => !!m)
    .map((m) => ({ name: m[1].split(" ").slice(0, 2).join(" "), amt: Number(m[2].replace(/,/g, "")), code: m[3] }));
  if (!denied.length) return "No denied claims right now.";
  const total = denied.reduce((a, d) => a + d.amt, 0);
  const seen = new Set<string>(), top: typeof denied = [];
  for (const d of [...denied].sort((a, b) => b.amt - a.amt)) if (!seen.has(d.code) && top.length < 3) { seen.add(d.code); top.push(d); }
  const usd = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 });
  const rows = top.map((d) => { const [why, fix] = SHORT_FIX[d.code] ?? ["denied", "Fix drafted."]; return `- ${d.name}, ${usd(d.amt)}: ${why}. ${fix}`; });
  const more = denied.length - top.length;
  return [`${denied.length} denied, ${usd(total)} at stake. Arrow has a fix ready for each.`, ...rows, ...(more > 0 ? [`${more} more in Billing.`] : [])].join("\n");
}

function answerFromSnapshot(q: string, snap: string): string {
  const lines = snap.split("\n");
  const block = (head: string) => {
    const i = lines.findIndex((l) => l.startsWith(head));
    if (i < 0) return "";
    const out = [lines[i]];
    for (let j = i + 1; j < lines.length && lines[j].startsWith("- "); j++) out.push(lines[j]);
    return out.join("\n");
  };
  // Asked from a patient's chart: answer about that patient from the chart details the panel sends.
  const pm = q.match(/^About the patient (.+?) \((.+?)\)\. ([\s\S]*)$/);
  if (pm) {
    const [, name, facts, ask] = pm;
    const parts = facts.split("; ");
    const f: Record<string, string> = {};
    for (const x of parts.slice(1)) { const i = x.indexOf(":"); if (i > 0) f[x.slice(0, i).trim()] = x.slice(i + 1).trim(); else { const [k, ...v] = x.split(" "); f[k] = v.join(" "); } }
    if (/message|draft/i.test(ask)) return `Hi ${name.split(" ")[0]}, this is the care team checking in. How have you been feeling since your last visit? Reply here or book a time in the app if anything has changed.`;
    const out = [`${name}, ${parts[0]}.`, `Problems: ${f.problems ?? "none recorded"}.`, `Medications: ${f.meds ?? "none"}.`, `Allergies: ${f.allergies ?? "none"}.`, Number(f.balance) > 0 ? `Open balance of $${f.balance}; text-to-pay is one click from the chart.` : "No open balance."];
    if (/gap/i.test(ask)) out.push("Care gaps to check: annual wellness, labs for each chronic condition, and age-based screenings. Live AI checks these against the full record.");
    return out.join("\n");
  }
  const ql = q.toLowerCase();
  if (/schedule|today|appointment|who.*(coming|seeing)/.test(ql)) return block("TODAY'S SCHEDULE");
  if (/denied|denial|claim|a\/r|ar\b|insurance/.test(ql)) return claimsAnswer(block("CLAIMS")) || "This practice is cash-pay, so there are no insurance claims. Patient payments and memberships are on the Payments page.";
  if (/collect|revenue|money|made|earn|sales/.test(ql)) return lines.filter((l) => l.startsWith("REVENUE") || l.startsWith("By method")).join("\n");
  if (/lapsed|overdue|haven.t|re-?engage|win/.test(ql)) return lines.find((l) => l.startsWith("PATIENTS")) ?? "";
  if (/inbox|message|unread|urgent/.test(ql)) return block("INBOX");
  if (/bill|cash|bank|spend|vendor/.test(ql)) return lines.filter((l) => l.startsWith("FINANCE") || l.startsWith("Bills") || l.startsWith("Card spend")).join("\n");
  if (/balance|owe/.test(ql)) return lines.find((l) => l.startsWith("Patient balances")) ?? "";
  if (/member/.test(ql)) return lines.find((l) => l.startsWith("\nMEMBERSHIPS") || l.startsWith("MEMBERSHIPS")) ?? "No memberships at this practice.";
  if (/stock|supplement|dispens|product/.test(ql)) return lines.find((l) => l.startsWith("DISPENSARY")) ?? "";
  return "Live AI is off in this preview, so I can answer common questions only. Try: \"Who's on today's schedule?\", \"What did we collect this week?\", \"Which claims were denied?\", or \"Which patients are lapsed?\"";
}

// Pre-written notes for the built-in sample visits, so demo mode reads like a real scribe output.
const CANNED: { key: string; note: { sections: { title: string; body: string }[]; codes: string[]; orders: string[]; followUp: string; patientSummary: string } }[] = [
  {
    key: "a1c came back at 7.1",
    note: {
      sections: [
        { title: "Subjective", body: "Follow-up for type 2 diabetes after metformin adjustment. Reports improved control with fasting glucose mostly in the 120s. New afternoon fatigue. Denies dizziness, chest pain, or shortness of breath. Sleeping about 6 hours. Walking after dinner most nights." },
        { title: "Objective", body: "A1c 7.1% (previously 7.8%). BP 134/84. HR 72. Weight 196 lb, down 4 lb. Temp 98.2." },
        { title: "Assessment", body: "1. Type 2 diabetes mellitus without complications (E11.9), improving.\n2. Fatigue (R53.83); consider B12 deficiency on metformin, anemia, thyroid." },
        { title: "Plan", body: "CBC, TSH, vitamin B12 drawn today. Switch metformin to extended release once daily for GI tolerance. Continue evening walks. Follow up in 3 months with repeat A1c." },
      ],
      codes: ["99214", "E11.9", "R53.83"],
      orders: ["CBC", "TSH", "Vitamin B12", "Metformin ER 750 mg daily"],
      followUp: "3 months, with A1c",
      patientSummary: "Great progress: your A1c dropped from 7.8 to 7.1. We drew labs today to check why you're tired, and switched you to once-daily extended-release metformin. Keep up the evening walks, and we'll see you in 3 months.",
    },
  },
  {
    key: "tretinoin",
    note: {
      sections: [
        { title: "Subjective", body: "Acne follow-up on nightly tretinoin and gentle cleanser. Forehead breakouts much improved. Reports dry, flaky cheeks. Jawline papules flare with stress." },
        { title: "Objective", body: "Few inflammatory papules along the jawline. Mild xerosis and fine scale on bilateral cheeks. No nodules or scarring." },
        { title: "Assessment", body: "1. Acne vulgaris (L70.0), improving; residual jawline papules, worse with stress.\n2. Irritant dermatitis from retinoid." },
        { title: "Plan", body: "Reduce tretinoin to every other night; apply ceramide moisturizer beforehand. Consider a short course of oral doxycycline if jawline acne persists at two months. Moisturizer added to order. Follow up in 8 weeks." },
      ],
      codes: ["99213", "L70.0", "L24.9"],
      orders: ["Ceramide moisturizer"],
      followUp: "8 weeks",
      patientSummary: "Your skin is responding well. Use tretinoin every other night and put the ceramide moisturizer on first to calm the dryness. If the jawline breakouts continue, we can add a short course of an oral antibiotic. See you in 8 weeks.",
    },
  },
  {
    key: "lot number",
    note: {
      sections: [
        { title: "Client goals", body: "Returning client requesting neurotoxin refresh for forehead lines, crow's feet, and recurrent glabellar lines. Previous treatment left the forehead feeling heavy." },
        { title: "Treatment", body: "Neurotoxin: glabella 20 units, forehead 10 units (placed lighter and higher than prior), lateral canthal lines 12 units each side. Total 54 units. Lot A4821." },
        { title: "Consent and safety", body: "Consent signed. Before photos captured. No new medications, anticoagulants, or recent illness." },
        { title: "Plan", body: "Membership credit applied, no charge today. Two-week check for touch-up." },
      ],
      codes: ["Neurotoxin 54 units"],
      orders: [],
      followUp: "2 weeks",
      patientSummary: "Today we treated your forehead, frown lines, and crow's feet with 54 units, keeping the forehead lighter this time. Avoid lying down or rubbing the area for 4 hours. Your membership covered today. See you in 2 weeks for a quick check.",
    },
  },
  {
    key: "ferritin is 14",
    note: {
      sections: [
        { title: "Subjective", body: "Four weeks into elimination diet. Bloating about 70% improved. Persistent low energy, worst mid-afternoon. Feels cold often." },
        { title: "Objective", body: "Ferritin 14 ng/mL (low). 25-OH vitamin D 22 ng/mL (insufficient). TSH 2.1 (normal)." },
        { title: "Assessment", body: "1. Iron deficiency without anemia (E61.1).\n2. Vitamin D insufficiency (E55.9).\n3. IBS symptoms (K58.9), improving on elimination diet." },
        { title: "Plan", body: "Iron bisglycinate 25 mg every other day. Vitamin D3 5,000 IU daily. Begin dairy reintroduction next week, one food at a time. Protocol sent to phone with home delivery. Recheck ferritin and vitamin D in 8 weeks. Superbill issued." },
      ],
      codes: ["99214", "E61.1", "E55.9", "K58.9"],
      orders: ["Ferritin (8 weeks)", "25-OH Vitamin D (8 weeks)", "Iron bisglycinate", "Vitamin D3 5,000 IU"],
      followUp: "8 weeks, with labs",
      patientSummary: "Your low energy is likely from low iron and vitamin D. Your supplement protocol is on its way to your door. Start reintroducing dairy next week, one food at a time, and we'll recheck labs in 8 weeks. Your superbill is in your portal.",
    },
  },
  {
    key: "otomax",
    note: {
      sections: [
        { title: "History", body: "Owner reports a week of ear scratching and head shaking. Eating and drinking normally." },
        { title: "Exam", body: "Weight 62 lb (+3 lb from last year). Both ear canals erythematous with brown discharge, left worse than right. Ear cytology: yeast and cocci." },
        { title: "Assessment", body: "1. Otitis externa, bilateral, mixed yeast and bacterial.\n2. Overweight, mild.\n3. Wellness: rabies and DHPP due." },
        { title: "Plan", body: "Otomax 4 drops each ear twice daily for 10 days. Rabies and DHPP administered. Reduce daily food by about 10%. Ear recheck in 2 weeks." },
      ],
      codes: ["Exam", "Ear cytology", "Rabies vaccine", "DHPP vaccine"],
      orders: ["Ear cytology", "Otomax otic", "Rabies", "DHPP"],
      followUp: "2 weeks, ear recheck",
      patientSummary: "Your dog has an ear infection in both ears. Use the ear drops twice a day for 10 days. He also got his rabies and DHPP shots today. Try cutting his food by about 10% to help with weight. We'll recheck his ears in 2 weeks.",
    },
  },
  {
    // The surgery center's pre-op visit. No codes of its own: they come from the procedure that's booked.
    key: "back of the inner meniscus",
    note: {
      sections: [
        { title: "Subjective", body: "Here for right knee arthroscopy. The knee catches with twisting. Stopped meloxicam 7 days ago and held metformin this morning as instructed. Last meal was dinner yesterday, with a small amount of water at 6 AM." },
        { title: "Objective", body: "Name and date of birth match the wristband. Right knee marked with the surgeon's initials. BP 138/84. Glucose 131. MRI shows a tear of the posterior horn of the medial meniscus." },
        { title: "Assessment", body: "1. Tear of medial meniscus, right knee (S83.241A).\n2. Type 2 diabetes (E11.9), glucose acceptable for surgery." },
        { title: "Plan", body: "Right knee arthroscopy with partial medial meniscectomy today. Inspect the cartilage during the procedure. Full weight bearing the same day. Physical therapy starts next week." },
      ],
      codes: [],
      orders: [],
      followUp: "2 weeks",
      patientSummary: "Today Dr. Kessler will trim the torn part of the cartilage cushion in your right knee. You can put your full weight on the leg the same day, and physical therapy starts next week. We'll see you in 2 weeks to check how you're healing.",
    },
  },
  {
    key: "toric lens we chose together",
    note: {
      sections: [
        { title: "Subjective", body: "Here for cataract surgery on the right eye. Glare from headlights makes night driving hard. No medication changes. Started antibiotic drops three days ago and held metformin this morning. Last ate at dinner; sips of water at 6 AM." },
        { title: "Objective", body: "Name and date of birth match the wristband. Mark placed above the right eye by the surgeon. Dilating drops given. BP 138/84. Glucose 131." },
        { title: "Assessment", body: "1. Age-related nuclear cataract, right eye (H25.11).\n2. Type 2 diabetes (E11.9), glucose acceptable for surgery." },
        { title: "Plan", body: "Cataract surgery with a toric lens, right eye, today. Discussed that most patients see well at a distance without glasses and may want readers for small print. Post-op check tomorrow." },
      ],
      codes: ["66984-RT", "H25.11", "E11.9"],
      orders: [],
      followUp: "Tomorrow, post-op check",
      patientSummary: "Your cataract surgery on the right eye is today, with the toric lens you and Dr. Rahman chose. You may want readers for small print afterward. We'll check your eye tomorrow, and you can text us with any questions before then.",
    },
  },
  {
    key: "stenosis we saw on your mri",
    note: {
      sections: [
        { title: "Subjective", body: "Leg pain improved for about 3 weeks after the injection, then returned. Legs go numb after about one block of walking. Denies weakness and bladder changes. Six months of physical therapy and two injections without lasting relief." },
        { title: "Objective", body: "BP 138/84. Full strength in both legs. Reflexes symmetric. Straight leg raise negative. MRI shows stenosis at L4-5 without instability." },
        { title: "Assessment", body: "1. Lumbar spinal stenosis with neurogenic claudication (M48.062), not improved with conservative care.\n2. Essential hypertension (I10)." },
        { title: "Plan", body: "Discussed lumbar decompression at L4-5. Fusion is not needed because there is no slip. Same-day discharge expected. Benefits check and a written estimate before scheduling." },
      ],
      codes: [],
      orders: [],
      followUp: "2 weeks",
      patientSummary: "Your leg symptoms come from narrowing in your lower back at L4-5. Since therapy and injections haven't lasted, we talked about a surgery that opens up the space around the nerves. Most people go home the same day. We'll check your insurance and send you a written estimate before anything is booked.",
    },
  },
  {
    key: "decay between 30 and 31",
    note: {
      sections: [
        { title: "Subjective", body: "Cold sensitivity on the lower right. No other sore spots since the last cleaning." },
        { title: "Objective", body: "Probing depths mostly 2 to 3 mm, 4 mm on the distal of #30 with light bleeding. Bitewings show decay between #30 and #31, into the dentin on #30. Existing filling on #19 is cracked." },
        { title: "Assessment", body: "1. Dental caries into dentin, #30 (K02.52).\n2. Cracked restoration, #19." },
        { title: "Plan", body: "Two-surface filling on #30 first, since it is the symptomatic tooth. Crown on #19, because the filling is too large to replace. Price both against the Delta plan and review the patient's share before booking." },
      ],
      codes: [],
      orders: [],
      followUp: "2 weeks",
      patientSummary: "You have a cavity on a lower right tooth, which is why cold drinks bother it, and a cracked filling on the lower left. We'll fix the cavity first with a filling, then place a crown on the other tooth. The front desk will show you your share of the cost before we book.",
    },
  },
  {
    key: "monofilament at 6 of 10",
    note: {
      sections: [
        { title: "Subjective", body: "Follow-up for right plantar hallux ulcer. Less drainage since last week. Wears the boot except around the house. Reports little feeling in the foot. Toenails thick again." },
        { title: "Objective", body: "Right plantar hallux ulcer 1.2 x 0.9 x 0.3 cm, fat layer exposed, does not probe to bone, no spreading redness. Monofilament absent at 6 of 10 sites on both feet. Dorsalis pedis pulses faint. Toenails thickened." },
        { title: "Assessment", body: "1. Type 2 diabetes with polyneuropathy (E11.42) and foot ulcer.\n2. Chronic ulcer of right foot with fat layer exposed (L97.512).\n3. Thickened toenails, both feet." },
        { title: "Plan", body: "Debrided callus and nonviable tissue today. Nails trimmed. Boot for every step, including at home. Letter to Dr. Hale about blood sugar, last A1c 8.1%. Recheck in 1 week." },
      ],
      codes: ["99213-25", "11042", "11721-Q8"],
      orders: [],
      followUp: "1 week",
      patientSummary: "The spot under your right big toe is draining less. We cleaned it and trimmed your nails today. Please wear the boot for every step, even at home. Call us right away if you see redness, more drainage or a fever. We'll see you in 1 week.",
    },
  },
];
