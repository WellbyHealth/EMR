// Arrow's own demo booker, with Google Calendar behind it.
//   GET  /api/booking        → { enabled, tz, slots: [{ start, end }] } open demo times for the next BOOK_DAYS days
//   POST /api/booking        → books one: { start, name, email, practice, current, phone?, source?, guests?, message?, specialty?, ... }
//                              → { ok, start, end, meet }. guests: up to 5 colleague emails (comma, space or newline separated), invited too.
// It switches on only when these are set in Vercel > Project > Settings > Environment Variables:
//   GOOGLE_SERVICE_ACCOUNT_JSON  the service account's JSON key (whole file contents)
//   GOOGLE_CALENDAR_ID           the demo calendar's ID, e.g. team@runonarrow.com
//   GOOGLE_IMPERSONATE           the Workspace user the account acts as (owner of that calendar). Google only lets a
//                                service account add guests and Meet links through domain-wide delegation, so the key
//                                needs it, with the scope https://www.googleapis.com/auth/calendar
//                                (add https://www.googleapis.com/auth/gmail.send for the "Demo booked" email below)
// Booking rules, all optional (defaults match the current Google appointment schedule):
//   BOOK_TZ America/New_York · BOOK_HOURS 9:00-17:45 (first start, last end) · BOOK_DAYS_OF_WEEK 1-5 (Mon-Fri)
//   BOOK_LENGTH 30 (minutes) · BOOK_STEP 45 (minutes between starts) · BOOK_NOTICE 120 (minutes) · BOOK_DAYS 14
//   During a closure (CLOSED below), BOOK_DAYS counts from the first day after it, so there are always times to offer.
// Without them, GET answers { enabled: false } and the site keeps showing Google's booking page.
// A booked demo also goes to Lightfield (lead.js). With SMTP_USER and SMTP_PASS set, team@ gets the lead and the visitor gets
// Arrow's confirmation (_mail.js). Without them, the same service account emails the booking to the team through the Gmail API,
// and the visitor just gets Google's invite. The team address is LEAD_EMAIL_TO, or team@runonarrow.com.

import crypto from 'node:crypto';
import { toLightfield, leadRows } from './lead.js';
import { emailLead, message, addr, clean, TEAM } from './_mail.js';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Days with no demos, first and last day included, in BOOK_TZ. Meetings already on the calendar are not touched.
const CLOSED = [
  ['2026-12-21', '2027-01-14'], // Christmas through Thursday, Jan 14: demos start again Friday, Jan 15
];
const num = (v, d) => (Number.isFinite(+v) && String(v).trim() !== '' ? +v : d);

export function rules(env = process.env) {
  const [h1, h2] = String(env.BOOK_HOURS || '9:00-17:45').split('-');
  const mins = s => { const [h, m] = String(s).split(':'); return (+h || 0) * 60 + (+m || 0); };
  const [d1, d2] = String(env.BOOK_DAYS_OF_WEEK || '1-5').split('-').map(Number);
  return {
    tz: env.BOOK_TZ || 'America/New_York', open: mins(h1), close: mins(h2 || '17:45'),
    dow: [d1, Number.isFinite(d2) ? d2 : d1], length: num(env.BOOK_LENGTH, 30), step: num(env.BOOK_STEP, 45),
    notice: num(env.BOOK_NOTICE, 120), days: Math.min(num(env.BOOK_DAYS, 14), 60),
  };
}
export const enabled = (env = process.env) => !!(env.GOOGLE_SERVICE_ACCOUNT_JSON && env.GOOGLE_CALENDAR_ID && env.GOOGLE_IMPERSONATE);

// minutes that tz is ahead of UTC at instant ms
function offset(ms, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000) / 60000;
}
// wall-clock time in tz → UTC ms
export function zoned(y, mo, d, minutes, tz) {
  const guess = Date.UTC(y, mo, d, 0, minutes);
  let t = guess - offset(guess, tz) * 60000;
  t = guess - offset(t, tz) * 60000; // second pass settles DST edges
  return t;
}
function wallDate(ms, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' })
    .formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { y: +p.year, m: +p.month - 1, d: +p.day, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
}

// every candidate start in the window, before checking the calendar
export function candidates(r, now = Date.now()) {
  const out = [];
  const first = wallDate(now, r.tz);
  const today = new Date(Date.UTC(first.y, first.m, first.d)).toISOString().slice(0, 10);
  const closure = CLOSED.find(([from, to]) => today >= from && today <= to);
  if (closure) { const [y, m, d] = closure[1].split('-').map(Number); Object.assign(first, { y, m: m - 1, d: d + 1 }); }
  for (let i = 0; i <= r.days; i++) {
    const day = new Date(Date.UTC(first.y, first.m, first.d + i));
    const dow = day.getUTCDay();
    if (dow < r.dow[0] || dow > r.dow[1]) continue;
    const date = day.toISOString().slice(0, 10);
    if (CLOSED.some(([from, to]) => date >= from && date <= to)) continue;
    for (let m = r.open; m + r.length <= r.close; m += r.step) {
      const start = zoned(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), m, r.tz);
      if (start < now + r.notice * 60000) continue;
      out.push({ start, end: start + r.length * 60000 });
    }
  }
  return out;
}
export const free = (slots, busy) => slots.filter(s => !busy.some(b => s.start < b.end && s.end > b.start));

// --- Google ---
const b64u = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const CAL_SCOPE = 'https://www.googleapis.com/auth/calendar', MAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
const cached = {}; // scope → { token, exp }; asked for separately, so a missing mail scope can never break booking
async function token(env = process.env, scope = CAL_SCOPE) {
  const have = cached[scope];
  if (have && have.exp > Date.now() + 60000) return have.token;
  const key = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({ iss: key.client_email, sub: env.GOOGLE_IMPERSONATE, scope,
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = b64u(crypto.createSign('RSA-SHA256').update(`${head}.${claim}`).sign(key.private_key));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`Google token ${r.status}: ${JSON.stringify(j).slice(0, 200)}`);
  cached[scope] = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return j.access_token;
}
async function g(path, body, env = process.env) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch('https://www.googleapis.com/calendar/v3' + path, { method: 'POST', signal: ctl.signal,
      headers: { authorization: `Bearer ${await token(env)}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Google ${r.status} on ${path.split('?')[0]}: ${JSON.stringify(j).slice(0, 300)}`);
    return j;
  } finally { clearTimeout(t); }
}
async function busy(from, to, env = process.env) {
  const cal = env.GOOGLE_CALENDAR_ID;
  const j = await g('/freeBusy', { timeMin: new Date(from).toISOString(), timeMax: new Date(to).toISOString(), items: [{ id: cal }] }, env);
  const c = j.calendars && j.calendars[cal];
  if (!c || (c.errors && c.errors.length)) throw new Error('Google freeBusy: ' + JSON.stringify(c && c.errors || j).slice(0, 200));
  return (c.busy || []).map(b => ({ start: Date.parse(b.start), end: Date.parse(b.end) }));
}
export async function openSlots(env = process.env, now = Date.now()) {
  const r = rules(env);
  const all = candidates(r, now);
  if (!all.length) return { r, slots: [] };
  return { r, slots: free(all, await busy(all[0].start, all[all.length - 1].end, env)) };
}

const fmt = (ms, tz, o) => new Intl.DateTimeFormat('en-US', { timeZone: tz, ...o }).format(new Date(ms));

// The "Demo booked" email to the team, sent as GOOGLE_IMPERSONATE. The time is in BOOK_TZ, with the visitor's own time after it.
export function bookedEmail(lead, slot, tz, env = process.env) {
  const day = fmt(slot.start, tz, { weekday: 'long', month: 'long', day: 'numeric' });
  const time = fmt(slot.start, tz, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  const theirs = `${lead.day} at ${lead.time} (${lead.tz})`;
  const rows = [['When', `${day} at ${time}`], ['Their time', lead.tz !== tz && theirs], ['Google Meet', lead.meet], ['Name', lead.name], ['Email', lead.email],
    ['Phone', lead.phone], ['Practice', lead.practice], ['Specialty', lead.specialty], ['Systems today', lead.current], ['Heard about us', lead.source],
    ['Guests', (lead.guests || []).join(', ')], ['Notes', lead.message], ['Came from', lead.utm_source || lead.referrer]].filter(([, v]) => v);
  const text = rows.map(([k, v]) => `${k}: ${String(v).replace(/[\r\n]+/g, ' ')}`).join('\n')
    + '\n\nGoogle Calendar has sent them the invite. Reply to this email to write to them directly.\n';
  return message({ from: addr('Arrow website', env.GOOGLE_IMPERSONATE), to: `<${TEAM()}>`, replyTo: addr(clean(lead.name), lead.email),
    subject: `Demo booked: ${clean(lead.name)}${lead.practice ? ' (' + clean(lead.practice) + ')' : ''}, ${day} at ${time}`, text });
}
async function emailBooked(raw, env = process.env) {
  const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { authorization: `Bearer ${await token(env, MAIL_SCOPE)}`, 'content-type': 'application/json' }, body: JSON.stringify({ raw: b64u(raw) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Gmail ${r.status}: ${JSON.stringify(j).slice(0, 300)}`);
  return j.id;
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method === 'GET') {
    // open times are shared by everyone: let Vercel's edge serve them for a minute (a taken slot still gets a 409 on POST)
    res.setHeader('cache-control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
    if (!enabled()) return res.status(200).json({ enabled: false });
    try {
      const { r, slots } = await openSlots();
      return res.status(200).json({ enabled: true, tz: r.tz, length: r.length,
        slots: slots.map(s => ({ start: new Date(s.start).toISOString(), end: new Date(s.end).toISOString() })) });
    } catch (e) {
      console.error('BOOKING_SLOTS_FAILED', String(e && e.message || e));
      res.setHeader('cache-control', 'no-store');
      return res.status(200).json({ enabled: false, error: 'unavailable' });
    }
  }
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!enabled()) return res.status(503).json({ ok: false, error: 'off' });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  const pick = k => String(b[k] ?? '').trim().slice(0, 200);
  if (pick('website')) return res.status(200).json({ ok: true }); // honeypot
  const name = pick('name'), email = pick('email'), start = Date.parse(pick('start'));
  if (!name) return res.status(400).json({ ok: false, error: 'name' });
  if (!EMAIL.test(email)) return res.status(400).json({ ok: false, error: 'email' });
  if (!Number.isFinite(start)) return res.status(400).json({ ok: false, error: 'start' });
  const guests = [...new Set(String(b.guests ?? '').slice(0, 600).split(/[\s,;]+/).map(x => x.trim().toLowerCase())
    .filter(x => EMAIL.test(x) && x !== email.toLowerCase()))].slice(0, 5);
  const phone = pick('phone'), current = pick('current'), source = pick('source'), message = String(b.message ?? '').trim().slice(0, 1000);

  const r = rules();
  // the time has to be one we offer, and still free right now
  const slot = candidates(r).find(s => s.start === start);
  if (!slot) return res.status(409).json({ ok: false, error: 'taken' });
  let ev;
  try {
    if (free([slot], await busy(slot.start, slot.end)).length === 0) return res.status(409).json({ ok: false, error: 'taken' });
    const practice = pick('practice');
    ev = await g(`/calendars/${encodeURIComponent(process.env.GOOGLE_CALENDAR_ID)}/events?conferenceDataVersion=1&sendUpdates=all`, {
      summary: `Arrow demo: ${name}${practice ? ' (' + practice + ')' : ''}`,
      description: [`Booked on runonarrow.com.`, `Name: ${name}`, `Email: ${email}`, phone && `Phone: ${phone}`, practice && `Practice: ${practice}`,
        pick('specialty') && `Specialty: ${pick('specialty')}`, current && `Systems today: ${current}`, source && `Heard about us: ${source}`, guests.length && `Guests: ${guests.join(', ')}`,
        message && `Notes: ${message}`].filter(Boolean).join('\n'),
      start: { dateTime: new Date(slot.start).toISOString() }, end: { dateTime: new Date(slot.end).toISOString() },
      attendees: [{ email, displayName: name }, ...guests.map(x => ({ email: x }))],
      conferenceData: { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
      reminders: { useDefault: true },
    });
  } catch (e) {
    console.error('BOOKING_FAILED', String(e && e.message || e));
    return res.status(502).json({ ok: false, error: 'google' });
  }
  const meet = ev.hangoutLink || '';

  // the lead: Lightfield, plus Arrow's confirmation to the visitor and the lead to team@
  const vtz = pick('tz') || r.tz;
  const keys = ['practice', 'specialty', 'practice_url', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'landing', 'referrer', 'page'];
  const lead = { type: 'demo', schedule: 'arrow', name, email, tz: vtz, ...Object.fromEntries(keys.map(k => [k, pick(k)])),
    day: fmt(slot.start, vtz, { weekday: 'long', month: 'long', day: 'numeric' }), time: fmt(slot.start, vtz, { hour: 'numeric', minute: '2-digit' }),
    phone, current, source, notes: [message, guests.length && `Guests invited: ${guests.join(', ')}`, meet && `Google Meet: ${meet}`].filter(Boolean).join('\n'), at: new Date().toISOString() };
  console.log('BOOKED', JSON.stringify({ ...lead, event: ev.id }));
  const jobs = [];
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const { kind, rows } = leadRows(lead);
    jobs.push(emailLead(lead, kind, rows).then(x => console.log('BOOKING_EMAILS', JSON.stringify(x)), e => console.error('BOOKING_NOT_EMAILED', String(e && e.message || e))));
  } else {
    jobs.push((async () => emailBooked(bookedEmail({ ...lead, meet, guests, message }, slot, r.tz)))()
      .then(id => console.log('BOOKING_EMAILED_TEAM', id), e => console.error('BOOKING_NOT_EMAILED', String(e && e.message || e))));
  }
  if (process.env.LIGHTFIELD_API_KEY) jobs.push(toLightfield(lead).then(x => console.log('BOOKING_IN_LIGHTFIELD', JSON.stringify(x)), e => console.error('BOOKING_NOT_IN_LIGHTFIELD', String(e && e.message || e))));
  await Promise.all(jobs);
  return res.status(200).json({ ok: true, start: new Date(slot.start).toISOString(), end: new Date(slot.end).toISOString(), meet, guests });
}
