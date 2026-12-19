// Receives demo-booking, trial sign-up and chat demo requests from the marketing site.
// Every lead is written to the Vercel function log first, so it is never lost.
// When LIGHTFIELD_API_KEY is set (Vercel > Project > Settings > Environment Variables), the lead also goes
// into Lightfield CRM: the contact is found by email or created, the practice is found by name or created as an
// account, and a note with everything the visitor sent is attached to both.
// The key needs these scopes: contacts:read, contacts:create, accounts:read, accounts:create, notes:create.
// When SMTP_USER and SMTP_PASS are set, the person gets a confirmation email and team@runonarrow.com gets the lead (see _mail.js).
// AI agents may request a demo for someone too (see /llms.txt and /openapi.json): GET describes the API, a JSON post gets
// JSON back, and a plain HTML form post (/demo/request, which works without JavaScript) gets a confirmation page back.

import { emailLead, CAL_LINK } from './_mail.js';

const LF = 'https://api.lightfield.app/v1';
const FORM_NAMES = { demo: 'Demo request', trial: 'Free trial sign-up', chat: 'Chat request', integration: 'Integration request' };

async function lf(path, body, idem) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(LF + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${process.env.LIGHTFIELD_API_KEY}`,
        'Lightfield-Version': '2026-03-01',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(idem ? { 'Idempotency-Key': idem } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Lightfield ${r.status} on ${path}: ${JSON.stringify(j).slice(0, 300)}`);
    return j;
  } finally {
    clearTimeout(timer);
  }
}

// US numbers become +1XXXXXXXXXX; anything already in +country form is kept; anything else stays in the note only.
function e164(raw) {
  const d = raw.replace(/[^\d+]/g, '');
  if (/^\+\d{8,15}$/.test(d)) return d;
  const n = d.replace(/\D/g, '');
  if (n.length === 10) return '+1' + n;
  if (n.length === 11 && n[0] === '1') return '+' + n;
  return '';
}

export function leadRows(lead) {
  const kind = FORM_NAMES[lead.type] || 'Website request';
  const when = lead.callback ? 'Asked for a call back'
    : lead.schedule === 'google' ? 'Picking a time on the Google Calendar booking page'
    : [lead.day, lead.time].filter(Boolean).join(' at ');
  const rows = [
    ['Form', kind], ['Name', lead.name], ['Email', lead.email], ['Phone', lead.phone], ['Practice', lead.practice],
    ['Integration requested', lead.tool], ['Website', lead.practice_url], ['Specialty', lead.specialty], ['Providers', lead.providers], ['Current software', lead.current], ['Requested time', when],
    ['Times that work', lead.preferred_times], ['Time zone', lead.preferred_times && lead.tz],
    ['Heard about us', lead.source], ['Notes', lead.notes], ['Site', lead.site], ['Sent by', lead.via],
    ['Page', lead.page], ['Landing page', lead.landing], ['Referrer', lead.referrer],
    ['Campaign', [lead.utm_source, lead.utm_medium, lead.utm_campaign, lead.utm_content, lead.utm_term].filter(Boolean).join(' / ')], ['Ad click', lead.gclid ? 'Google (gclid)' : lead.fbclid ? 'Meta (fbclid)' : ''], ['Received', lead.at],
  ].filter(([, v]) => v);
  return { kind, rows };
}

export async function toLightfield(lead) {
  const idem = `arrow-site-${lead.email}-${lead.at}`;
  const q = (field, op, v) => `${encodeURIComponent(field)}%5B${op}%5D=${encodeURIComponent(v)}`;

  // contact: find by email, or create
  const found = await lf(`/contacts?${q('$email', 'contains', lead.email)}&limit=1`);
  let contactId = found.data && found.data[0] && found.data[0].id;
  const createdContact = !contactId;

  // account: find the practice by exact name, or create it
  let accountId = null;
  if (lead.practice) {
    const acc = await lf(`/accounts?${q('$name', 'equal', lead.practice)}&limit=1`);
    accountId = acc.data && acc.data[0] && acc.data[0].id;
    if (!accountId) {
      const a = await lf('/accounts', { fields: { $name: lead.practice, $industry: ['Medical Practices'] } }, idem + '-account');
      accountId = a.id;
    }
  }

  if (!contactId) {
    const [first, ...rest] = (lead.name || '').split(/\s+/).filter(Boolean);
    const firstName = lead.first || first, lastName = lead.first ? lead.last : rest.join(' ');
    const fields = { $email: [lead.email] };
    if (firstName) fields.$name = { firstName, lastName: lastName || undefined };
    const phone = lead.phone && e164(lead.phone);
    if (phone) fields.$phone = [phone];
    const c = await lf('/contacts', { fields, ...(accountId ? { relationships: { $account: accountId } } : {}) }, idem + '-contact');
    contactId = c.id;
  }

  const { kind, rows } = leadRows(lead);
  const content = rows.map(([k, v]) => `- **${k}:** ${String(v).replace(/[\r\n]+/g, ' ')}`).join('\n') +
    (createdContact ? '' : '\n\n_This person was already in Lightfield._');
  const rel = { $contact: contactId, ...(accountId ? { $account: accountId } : {}) };
  await lf('/notes', { fields: { $title: `${kind} from runonarrow.com`, $content: content }, relationships: rel }, idem + '-note');
  return { contactId, accountId };
}

const DESCRIBE = {
  what: 'Request a free 30-minute demo of Arrow AI (the AI operating system for medical practices) for a person, with their go-ahead.',
  how: 'POST JSON to this URL. Arrow emails the person a confirmation and confirms a time by email within one business day.',
  required: { type: '"demo"', first: 'first name', last: 'last name', email: "the person's work email", practice: 'practice name', specialty: 'a specialty slug from https://runonarrow.com/specialties, or "other"' },
  optional: { phone: 'phone', providers: 'number of clinicians', preferred_times: 'days and times that work, with a time zone', tz: 'IANA time zone', current: 'current software', practice_url: 'practice website', notes: 'anything else', via: "your agent's or app's name" },
  do_not_send: ['website'],
  example: { type: 'demo', first: 'Dana', last: 'Lee', email: 'dana@example-clinic.com', practice: 'Example Family Clinic', specialty: 'family-medicine', preferred_times: 'Tue or Wed afternoon, Eastern', tz: 'America/New_York', via: 'Example Assistant' },
  booking_calendar: CAL_LINK, form: 'https://runonarrow.com/demo/request', openapi: 'https://runonarrow.com/openapi.json',
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The page a plain HTML form post gets back: readable with or without scripts, by a person or an agent.
function resultPage(res, status, title, lines, back) {
  const body = lines.map(l => `<p>${l}</p>`).join('');
  res.status(status).setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | Arrow AI</title>
<style>body{margin:0;background:#F7FAFC;color:#1A2035;font:17px/1.55 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif}main{max-width:560px;margin:10vh auto;padding:36px 32px;background:#fff;border:1px solid #E6E9F0;border-radius:20px}h1{font-size:30px;line-height:1.2;letter-spacing:-.02em;margin:0 0 12px}p{color:#4A5068;margin:0 0 14px}a{color:#3E5BD8}.btn{display:inline-block;background:#1A2035;color:#fff;text-decoration:none;padding:13px 20px;border-radius:12px;font-weight:600;min-height:20px}@media (prefers-color-scheme:dark){body{background:#0F1322;color:#F2F3F7}main{background:#1A2035;border-color:#2E3654}p{color:#C9CDDA}a{color:#9DB0F7}.btn{background:#F2F3F7;color:#1A2035}}</style></head>
<body><main><h1>${esc(title)}</h1>${body}<p><a href="${esc(back)}">Back to runonarrow.com</a></p></main></body></html>`);
}

export default async function handler(req, res) {
  if (req.method === 'GET') return res.status(200).json(DESCRIBE);
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method', message: 'POST JSON to request a demo; GET for how.' });
  const form = /x-www-form-urlencoded|multipart\/form-data/.test(String(req.headers['content-type'] || ''));
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  const pick = k => String(b[k] ?? '').slice(0, 200);
  const keys = ['type', 'tool', 'first', 'last', 'email', 'practice_url', 'phone', 'practice', 'specialty', 'providers', 'current', 'day', 'time', 'callback',
    'source', 'tz', 'schedule', 'site', 'via', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'landing', 'referrer', 'page'];
  const lead = Object.fromEntries(keys.map(k => [k, pick(k)]));
  lead.notes = String(b.notes ?? '').slice(0, 600);
  lead.preferred_times = String(b.preferred_times ?? '').replace(/\s+/g, ' ').trim().slice(0, 600);
  lead.name = pick('name') || `${pick('first')} ${pick('last')}`.trim();
  lead.at = new Date().toISOString();
  if (!lead.page && form) lead.page = String(req.headers.referer || '').slice(0, 200);
  const back = lead.page && /^https:\/\/([a-z0-9-]+\.)?runonarrow\.com\//.test(lead.page) ? lead.page : 'https://runonarrow.com/demo/request';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) {
    if (form) return resultPage(res, 400, 'Check your email address', ['We need a valid work email to send the confirmation. Go back and check it, then send the form again.'], back);
    return res.status(400).json({ ok: false, error: 'email', message: 'A valid email is required.' });
  }
  // honeypot: bots fill hidden fields. Logged, so a real request caught by mistake can still be found.
  if (pick('website')) { console.log('LEAD_HONEYPOT', JSON.stringify(lead)); return form ? resultPage(res, 200, 'Thanks', ['We got your message.'], back) : res.status(200).json({ ok: true }); }
  console.log('LEAD', JSON.stringify(lead));
  const jobs = [];
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const { kind, rows } = leadRows(lead);
    jobs.push(emailLead(lead, kind, rows).then(
      r => (r.team === true && (r.booker === true || String(r.booker).startsWith('skipped')) ? console.log : console.error)('LEAD_EMAILS', JSON.stringify(r)),
      e => console.error('LEAD_NOT_EMAILED', String(e && e.message || e)),
    ));
  }
  if (process.env.LIGHTFIELD_API_KEY) jobs.push((async () => {
    try {
      const ids = await toLightfield(lead);
      console.log('LEAD_IN_LIGHTFIELD', JSON.stringify(ids));
    } catch (e) {
      // the visitor still gets a success screen; the lead above stays in the log to add by hand
      console.error('LEAD_NOT_IN_LIGHTFIELD', String(e && e.message || e), JSON.stringify(lead));
    }
  })());
  await Promise.all(jobs);
  const demoAsk = lead.type === 'demo' && lead.schedule !== 'google' && !lead.callback;
  const next = demoAsk ? [
    `A confirmation email is on its way to ${lead.email}.`,
    lead.preferred_times ? "Arrow's team confirms one of the suggested times by email within one business day." : "Arrow's team emails within one business day to find a time.",
    `To pick an open 30-minute slot right away, use the booking calendar: ${CAL_LINK}`,
  ] : [];
  if (form) {
    const t = demoAsk ? "You're on the list." : 'Thanks, we got it.';
    const lines = demoAsk ? [esc(next[0]), esc(next[1]), `Rather pick a slot now? <a class="btn" href="${CAL_LINK}">Pick a time</a>`] : ["We'll be in touch soon."];
    return resultPage(res, 200, t, lines, back);
  }
  return res.status(200).json(demoAsk ? { ok: true, message: 'Demo request received.', next_steps: next, booking_calendar: CAL_LINK } : { ok: true });
}
