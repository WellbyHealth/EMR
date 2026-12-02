// Receives demo-booking, trial sign-up and chat demo requests from the marketing site.
// For now it validates and logs the lead (visible in Vercel function logs), with attribution.
// Next step: forward to Google Calendar / CRM once credentials are configured.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  const pick = k => String(b[k] ?? '').slice(0, 200);
  const keys = ['type', 'email', 'phone', 'practice', 'specialty', 'providers', 'current', 'day', 'time', 'callback',
    'utm_source', 'utm_medium', 'utm_campaign', 'landing', 'referrer', 'page'];
  const lead = Object.fromEntries(keys.map(k => [k, pick(k)]));
  lead.name = pick('name') || `${pick('first')} ${pick('last')}`.trim();
  lead.at = new Date().toISOString();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) return res.status(400).json({ ok: false, error: 'email' });
  if (pick('website')) return res.status(200).json({ ok: true }); // honeypot: bots fill hidden fields
  console.log('LEAD', JSON.stringify(lead));
  return res.status(200).json({ ok: true });
}
