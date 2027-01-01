import tls from 'node:tls';

// Two emails go out for every request from the site, both through Google Workspace's SMTP server (no extra dependencies):
//   1. a confirmation to the person who filled in the form, in Arrow's style, with their day and time
//   2. the full lead to the team inbox, with Reply-To set to the person, so a reply goes straight to them
// Needs, in Vercel > Project > Settings > Environment Variables:
//   SMTP_USER      the Workspace account that sends, team@runonarrow.com
//   SMTP_PASS      an app password for that account (myaccount.google.com/apppasswords, needs 2-Step Verification)
//   LEAD_EMAIL_TO  optional, defaults to team@runonarrow.com
// Mail goes out through Google, so the domain's SPF (include:_spf.google.com) already covers it.
const SITE = 'https://runonarrow.com';
// Arrow's own booking page (same as CAL_LINK in website-src/request_form.py). It follows the closed dates in booking.js.
export const CAL_LINK = 'https://runonarrow.com/demo';
export const TEAM = () => process.env.LEAD_EMAIL_TO || 'team@runonarrow.com';

function smtpSend({ user, pass, from, to, raw }) {
  return new Promise((resolve, reject) => {
    const sock = tls.connect(465, 'smtp.gmail.com', { servername: 'smtp.gmail.com' });
    const timer = setTimeout(() => { sock.destroy(); reject(new Error('SMTP timeout')); }, 10000);
    const steps = [
      [null, 220],
      ['EHLO runonarrow.com', 250],
      ['AUTH PLAIN ' + Buffer.from(`\0${user}\0${pass}`).toString('base64'), 235],
      [`MAIL FROM:<${from}>`, 250],
      [`RCPT TO:<${to}>`, 250],
      ['DATA', 354],
      [raw.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..') + '\r\n.', 250],
      ['QUIT', 221],
    ];
    let i = 0, buf = '';
    const next = () => { const cmd = steps[i] && steps[i][0]; if (cmd) sock.write(cmd + '\r\n'); };
    sock.on('data', d => {
      buf += d.toString();
      const lines = buf.split('\r\n'); buf = lines.pop();
      for (const line of lines) {
        if (/^\d{3}-/.test(line)) continue; // multi-line reply, wait for the last line
        const code = +line.slice(0, 3);
        if (code !== steps[i][1]) { clearTimeout(timer); sock.destroy(); return reject(new Error(`SMTP ${steps[i][0] ? steps[i][0].split(' ')[0] : 'greeting'}: ${line}`)); }
        i++;
        if (i === steps.length) { clearTimeout(timer); sock.end(); return resolve(); }
        next();
      }
    });
    sock.on('error', e => { clearTimeout(timer); reject(e); });
  });
}

const enc = s => `=?UTF-8?B?${Buffer.from(s).toString('base64')}?=`;
export const clean = s => String(s || '').replace(/[\r\n<>"]+/g, ' ').trim();
const b64 = s => Buffer.from(s).toString('base64').replace(/.{76}/g, '$&\n');
const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const addr = (name, email) => `${name ? enc(name) + ' ' : ''}<${clean(email)}>`;

// a text and an HTML version in one message
export function message({ from, to, replyTo, subject, text, html }) {
  const boundary = 'arrow-' + Math.random().toString(36).slice(2);
  return [
    `From: ${from}`, `To: ${to}`, ...(replyTo ? [`Reply-To: ${replyTo}`] : []),
    `Subject: ${enc(subject)}`, `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@runonarrow.com>`,
    'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${boundary}"`, '',
    `--${boundary}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(text),
    ...(html ? [`--${boundary}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', b64(html)] : []),
    `--${boundary}--`, '',
  ].join('\n');
}

// "Wednesday, December 16" + "10:30 AM" + "America/New_York" -> "New York time (EST)"
function tzLabel(tz) {
  if (!tz) return '';
  try {
    const abbr = new Date().toLocaleTimeString('en-US', { timeZone: tz, timeZoneName: 'short' }).split(' ').pop();
    const city = (tz.split('/').pop() || '').replace(/_/g, ' ');
    return city ? `${city} time (${abbr})` : abbr;
  } catch { return ''; }
}

// Demo requests that go on to Google Calendar's booking page get Google's own confirmation and invite, so Arrow sends none.
export const googleBooks = lead => lead.type === 'demo' && lead.schedule === 'google' && !lead.callback;

// What the booker reads, per form.
export function confirmationCopy(lead) {
  const first = (clean(lead.name).split(/\s+/)[0]) || 'there';
  const tz = tzLabel(lead.tz);
  // Only the site's own time picker sends day and time; an agent or the request form never gets a "you're booked" it didn't earn.
  const booked = lead.type === 'demo' && lead.day && lead.time && !lead.via && !lead.preferred_times;
  if (booked) return {
    subject: `You're booked: Arrow walkthrough, ${lead.day} at ${lead.time}`,
    eyebrow: 'Walkthrough confirmed', title: "You're booked.",
    lead: `Hi ${first}, thanks for making time for Arrow. Here's your walkthrough:`,
    when: { day: lead.day, time: lead.time, tz },
    steps: [
      'We send the video link before the call.',
      'In 30 minutes, we show your day in Arrow: the chart, the phones, claims and payments.',
      'Bring your questions. Nothing to install or prepare.',
    ],
    after: "Need a different time? Reply to this email and we'll move it.",
  };
  // A request with times that suit them (the /demo/request form, or an AI agent booking for them): nothing is on the
  // calendar yet, so say so, show their times, and offer the booking page.
  if (lead.type === 'demo' && lead.preferred_times) return {
    subject: 'We got your request for an Arrow walkthrough',
    eyebrow: 'Request received', title: "We'll confirm a time.",
    lead: `Hi ${first}, thanks for asking about Arrow. We'll confirm one of the times you suggested by email within one business day.`,
    steps: [`Times you suggested: ${clean(lead.preferred_times)}`, 'A 30-minute walkthrough of Arrow on Google Meet, built around your practice.', 'Nothing to install or prepare.'],
    after: 'Rather pick a slot now? Choose any open time on our calendar, or reply to this email.', cta: { label: 'Pick a time', href: CAL_LINK },
  };
  if (lead.type === 'demo' && lead.callback) return {
    subject: 'We got your request. We will call you.',
    eyebrow: 'Request received', title: "We'll call you.",
    lead: `Hi ${first}, thanks for reaching out. Someone from our team will call you${lead.phone ? ' at ' + clean(lead.phone) : ''} to find a time for your walkthrough.`,
    steps: ['A short call to find a time that works.', 'Then a 30-minute walkthrough of Arrow, built around your practice.'],
    after: 'Rather pick a time by email? Just reply with a few that work.',
  };
  // Dec 19: the "Request an integration" form on /integrations
  if (lead.type === 'integration') return {
    subject: 'We got your integration request',
    eyebrow: 'Request received', title: "We'll let you know where it stands.",
    lead: `Hi ${first}, thanks for telling us what you use. We'll email you about where ${clean(lead.tool) || 'that integration'} stands with Arrow.`,
    steps: [`Integration requested: ${clean(lead.tool)}`, 'Someone from our team will reply within one business day.'],
    after: 'Anything else we should know? Just reply to this email.',
  };
  if (lead.type === 'trial') return {
    subject: 'Your Arrow trial is on its way',
    eyebrow: 'Free trial', title: "You're on the list.",
    lead: `Hi ${first}, thanks for signing up. We're setting up your 14-day trial workspace and will email you the sign-in link shortly.`,
    steps: ['Your workspace comes with sample patients, so you can try everything on day one.', "Want a guided tour too? Reply and we'll set one up."],
    after: 'Questions in the meantime? Just reply to this email.',
  };
  return {
    subject: 'We got your request for an Arrow walkthrough',
    eyebrow: 'Request received', title: "Let's find a time.",
    lead: `Hi ${first}, thanks for asking about Arrow. Pick a time on our calendar and we'll email you the invite with the video link.`,
    steps: ['A 30-minute walkthrough of Arrow, built around your practice.', 'Nothing to install or prepare.'],
    after: "Questions first? Just reply to this email.", cta: { label: 'Pick a time', href: CAL_LINK },
  };
}

// The booker's confirmation: Arrow's palette, SF Pro on Apple devices, light and dark.
export function confirmationHtml(c) {
  const font = "-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display','Helvetica Neue',Helvetica,Arial,sans-serif";
  const when = c.when ? `
<tr><td class="pad" style="padding:8px 40px 4px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="when" style="background:#EEF2FE;border-radius:16px">
    <tr><td style="padding:22px 24px">
      <div class="when-label" style="font:600 12px/16px ${font};letter-spacing:.06em;text-transform:uppercase;color:#3E5BD8">Your walkthrough</div>
      <div class="ink" style="font:700 22px/28px ${font};letter-spacing:-.01em;color:#1A2035;padding-top:8px">${esc(c.when.day)}</div>
      <div class="ink" style="font:500 17px/24px ${font};color:#1A2035;padding-top:2px">${esc(c.when.time)}${c.when.tz ? ` <span class="mute" style="color:#666B7E">· ${esc(c.when.tz)}</span>` : ''}</div>
      <div class="mute" style="font:400 15px/22px ${font};color:#666B7E;padding-top:6px">30 minutes · Video call</div>
    </td></tr>
  </table>
</td></tr>` : '';
  const steps = c.steps.map(s => `
    <tr><td valign="top" style="padding:7px 12px 7px 0;width:8px"><div style="width:6px;height:6px;border-radius:3px;background:#5B7BF0;margin-top:8px"></div></td>
    <td class="ink2" style="padding:7px 0;font:400 16px/24px ${font};color:#4A5068">${esc(s)}</td></tr>`).join('');
  const cta = c.cta ? `
<tr><td class="pad" style="padding:4px 40px 8px"><a href="${c.cta.href}" class="btn" style="display:inline-block;background:#1A2035;color:#FFFFFF;font:600 16px/20px ${font};text-decoration:none;padding:14px 22px;border-radius:12px;min-height:20px">${esc(c.cta.label)}</a></td></tr>` : '';
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${esc(c.subject)}</title>
<style>
  body{margin:0;padding:0;-webkit-text-size-adjust:100%}
  .logo-dark{display:none}
  @media (max-width:600px){ .card{border-radius:0!important} .pad{padding-left:24px!important;padding-right:24px!important} }
  @media (prefers-color-scheme:dark){
    .bg{background:#0F1322!important} .card{background:#1A2035!important;border-color:#2E3654!important}
    .ink{color:#F2F3F7!important} .ink2{color:#C9CDDA!important} .mute{color:#A5AABB!important}
    .when{background:#232B4D!important} .when-label{color:#9DB0F7!important}
    .btn{background:#F2F3F7!important;color:#1A2035!important} .rule{border-color:#2E3654!important}
    .logo-light{display:none!important} .logo-dark{display:inline-block!important}
  }
</style></head>
<body class="bg" style="margin:0;padding:0;background:#F7FAFC">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.lead)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="bg" style="background:#F7FAFC">
<tr><td align="center" style="padding:40px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="card" style="max-width:560px;background:#FFFFFF;border:1px solid #E6E9F0;border-radius:20px">
  <tr><td class="pad" style="padding:36px 40px 8px">
    <img src="${SITE}/assets/email-logo.png" width="96" height="20" alt="Arrow" class="logo-light" style="display:inline-block;border:0;width:96px;height:auto">
    <img src="${SITE}/assets/email-logo-white.png" width="96" height="20" alt="Arrow" class="logo-dark" style="border:0;width:96px;height:auto">
  </td></tr>
  <tr><td class="pad" style="padding:28px 40px 0">
    <div class="when-label" style="font:600 13px/18px ${font};color:#3E5BD8">${esc(c.eyebrow)}</div>
    <h1 class="ink" style="margin:6px 0 0;font:700 32px/38px ${font};letter-spacing:-.02em;color:#1A2035">${esc(c.title)}</h1>
    <p class="ink2" style="margin:14px 0 18px;font:400 17px/26px ${font};color:#4A5068">${esc(c.lead)}</p>
  </td></tr>
  ${when}
  <tr><td class="pad" style="padding:20px 40px 8px">
    <div class="ink" style="font:600 15px/22px ${font};color:#1A2035;padding-bottom:4px">What happens next</div>
    <table role="presentation" cellpadding="0" cellspacing="0">${steps}</table>
  </td></tr>
  <tr><td class="pad" style="padding:12px 40px 8px"><p class="ink2" style="margin:0;font:400 16px/24px ${font};color:#4A5068">${esc(c.after)}</p></td></tr>
  ${cta}
  <tr><td class="pad" style="padding:28px 40px 36px">
    <div class="rule" style="border-top:1px solid #E6E9F0;padding-top:20px;font:400 13px/20px ${font};color:#666B7E" >
      <span class="mute">Arrow · The AI operating system for medical practices<br>
      <a href="${SITE}" style="color:#3E5BD8;text-decoration:none">runonarrow.com</a> · <a href="mailto:team@runonarrow.com" style="color:#3E5BD8;text-decoration:none">team@runonarrow.com</a></span>
    </div>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function confirmationText(c) {
  return [
    c.title, '', c.lead, '',
    ...(c.when ? [`${c.when.day}`, `${c.when.time}${c.when.tz ? ' · ' + c.when.tz : ''}`, '30 minutes · Video call', ''] : []),
    'What happens next', ...c.steps.map(s => '• ' + s), '', c.after, ...(c.cta ? [c.cta.href] : []), '',
    'Arrow · runonarrow.com · team@runonarrow.com', '',
  ].join('\n');
}

// Sends both emails. Resolves to { team, booker }, each true or an error message, so one failing never stops the other.
export async function emailLead(lead, kind, rows) {
  const user = process.env.SMTP_USER, pass = process.env.SMTP_PASS;
  const send = (to, raw) => smtpSend({ user, pass, from: user, to, raw });

  const who = clean(lead.name) || clean(lead.email);
  const tz = tzLabel(lead.tz);
  const teamRows = rows.map(([k, v]) => [k, k === 'Requested time' && tz ? `${v} (${tz})` : v]);
  const teamText = teamRows.map(([k, v]) => `${k}: ${String(v).replace(/[\r\n]+/g, ' ')}`).join('\n') +
    (googleBooks(lead)
      ? `\n\nThey went on to the Google Calendar booking page; the invite arrives on the calendar once they pick a time. Reply to this email to answer them directly.\n`
      : `\n\nThey were sent a confirmation email. Reply to this email to answer them directly.\n`);
  const team = message({
    from: addr('Arrow website', user), to: `<${TEAM()}>`, replyTo: addr(clean(lead.name), lead.email),
    subject: `${kind}: ${who}${lead.practice ? ' (' + clean(lead.practice) + ')' : ''}`, text: teamText,
  });

  if (googleBooks(lead)) {
    const t = await send(TEAM(), team).then(() => true, e => String(e && e.message || e));
    return { team: t, booker: 'skipped: Google Calendar confirms' };
  }
  const c = confirmationCopy(lead);
  const booker = message({
    from: addr('Arrow', user), to: addr(clean(lead.name), lead.email), replyTo: `<${TEAM()}>`,
    subject: c.subject, text: confirmationText(c), html: confirmationHtml(c),
  });

  const [t, b] = await Promise.allSettled([send(TEAM(), team), send(clean(lead.email), booker)]);
  const out = s => s.status === 'fulfilled' ? true : String(s.reason && s.reason.message || s.reason);
  return { team: out(t), booker: out(b) };
}
