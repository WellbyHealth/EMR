// Receives demo-booking, trial sign-up and chat demo requests from the marketing site.
// Every lead is written to the Vercel function log first, so it is never lost.
// When LIGHTFIELD_API_KEY is set (Vercel > Project > Settings > Environment Variables), the lead also goes
// into Lightfield CRM: the contact is found by email or created, the practice is found by name or created as an
// account, and a note with everything the visitor sent is attached to both.
// The key needs these scopes: contacts:read, contacts:create, accounts:read, accounts:create, notes:create.
// When SMTP_USER and SMTP_PASS are set, the person gets a confirmation email and team@runonarrow.com gets the lead (see _mail.js).

import { emailLead } from './_mail.js';

const LF = 'https://api.lightfield.app/v1';
const FORM_NAMES = { demo: 'Demo request', trial: 'Free trial sign-up', chat: 'Chat request' };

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

function leadRows(lead) {
  const kind = FORM_NAMES[lead.type] || 'Website request';
  const when = lead.callback ? 'Asked for a call back'
    : lead.schedule === 'google' ? 'Picking a time on the Google Calendar booking page'
    : [lead.day, lead.time].filter(Boolean).join(' at ');
  const rows = [
    ['Form', kind], ['Name', lead.name], ['Email', lead.email], ['Phone', lead.phone], ['Practice', lead.practice],
    ['Website', lead.practice_url], ['Specialty', lead.specialty], ['Providers', lead.providers], ['Current software', lead.current], ['Requested time', when],
    ['Heard about us', lead.source], ['Notes', lead.notes],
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

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  const pick = k => String(b[k] ?? '').slice(0, 200);
  const keys = ['type', 'first', 'last', 'email', 'practice_url', 'phone', 'practice', 'specialty', 'providers', 'current', 'day', 'time', 'callback',
    'source', 'tz', 'schedule', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'landing', 'referrer', 'page'];
  const lead = Object.fromEntries(keys.map(k => [k, pick(k)]));
  lead.notes = String(b.notes ?? '').slice(0, 600);
  lead.name = pick('name') || `${pick('first')} ${pick('last')}`.trim();
  lead.at = new Date().toISOString();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) return res.status(400).json({ ok: false, error: 'email' });
  if (pick('website')) return res.status(200).json({ ok: true }); // honeypot: bots fill hidden fields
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
  return res.status(200).json({ ok: true });
}
