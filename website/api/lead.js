// Receives demo-booking and trial sign-up form posts from the marketing site.
// For now it validates and logs the lead (visible in Vercel function logs).
// Next step: forward to Google Calendar / CRM once credentials are configured.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  const pick = k => String(b[k] ?? '').slice(0, 200);
  const lead = { type: pick('type'), name: pick('name') || `${pick('first')} ${pick('last')}`.trim(), email: pick('email'), phone: pick('phone'), practice: pick('practice'), specialty: pick('specialty'), providers: pick('providers'), current: pick('current'), day: pick('day'), time: pick('time'), callback: pick('callback'), at: new Date().toISOString() };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) return res.status(400).json({ ok: false, error: 'email' });
  console.log('LEAD', JSON.stringify(lead));
  return res.status(200).json({ ok: true });
}
