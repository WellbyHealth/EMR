import tls from 'node:tls';

// Email each lead to the team inbox through Google Workspace's SMTP server (no extra dependencies).
// Needs, in Vercel > Project > Settings > Environment Variables:
//   SMTP_USER  the Workspace account that sends it, e.g. yaniv@runonarrow.com
//   SMTP_PASS  an app password for that account (myaccount.google.com/apppasswords, needs 2-Step Verification)
//   LEAD_EMAIL_TO  optional, defaults to team@runonarrow.com
// Mail goes out through Google, so the domain's SPF (include:_spf.google.com) already covers it.
const LEAD_TO = () => process.env.LEAD_EMAIL_TO || 'team@runonarrow.com';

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
const clean = s => String(s || '').replace(/[\r\n<>"]+/g, ' ').trim();

export async function emailLead(lead, kind, rows) {
  const user = process.env.SMTP_USER, pass = process.env.SMTP_PASS;
  const to = LEAD_TO();
  const who = clean(lead.name) || clean(lead.email);
  const subject = `${kind}: ${who}${lead.practice ? ' (' + clean(lead.practice) + ')' : ''}`;
  const body = rows.map(([k, v]) => `${k}: ${String(v).replace(/[\r\n]+/g, ' ')}`).join('\n') + '\n\nReply to this email to answer them directly.\n';
  const raw = [
    `From: ${enc('Arrow website')} <${user}>`,
    `To: <${to}>`,
    `Reply-To: ${lead.name ? enc(clean(lead.name)) + ' ' : ''}<${clean(lead.email)}>`,
    `Subject: ${enc(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@runonarrow.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(body).toString('base64').replace(/.{76}/g, '$&\n'),
  ].join('\n');
  await smtpSend({ user, pass, from: user, to, raw });
}
