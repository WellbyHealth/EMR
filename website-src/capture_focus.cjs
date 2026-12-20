const { chromium } = require('playwright');
// Focus shots for the home page's "The chart, the claim and the conversation" section (Dec 10, Yaniv: the full
// screens there were "a bit too busy"). Each one is a single real Arrow panel, cut out of the running app and
// trimmed to one idea, captured at 3x so its text stays sharp when shown large.
//   EHR: what the scribe drafted, waiting to be confirmed.  RCM: the one claim that needs a fix, among clean ones.
//   CRM: one new lead, answered by Arrow, turned into a patient in one step.
// Usage: run the app (cd app && ARIYA_AI=off npm run build && PORT=3100 npm start), then
//   node website-src/capture_focus.cjs   and   python3 website-src/capture_app.py /tmp/ariya-cap/focus-*-f.png
const B = process.env.ARIYA_APP || 'http://localhost:3100';
const OUT = '/tmp/ariya-cap';
// every panel is cut to the same width, so the three tabs show text at the same size; phones get a narrower cut
// (f: 560px for Mac and iPad, fm: 360px for iPhone) so the text stays readable there too
const CUTS = { f: 560, fm: 360 };
require('fs').mkdirSync(OUT, { recursive: true });
const hide = (root, sels) => sels.forEach(s => root.querySelectorAll(s).forEach(e => e.style.display = 'none'));
// Dec 11 (Yaniv: "outcome not just dashboard"): each panel now shows where the work ends up, not the work
// left to do. Every flow is run to the end in the real app; names, times and dollars are read off the pages it
// leaves behind, then set in one calm card: who, the result, and the three or four steps that got there.
const card = (o) => {
  document.getElementById('outcome')?.remove();
  const el = document.createElement('div'); el.id = 'outcome';
  Object.assign(el.style, { position: 'fixed', left: '0', top: '0', zIndex: 99999, width: o.W + 'px', background: '#fff', borderRadius: '18px',
    fontFamily: getComputedStyle(document.body).fontFamily, color: '#141A33', textWrap: 'pretty' });
  const pad = o.W < 400 ? 20 : 28;
  const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  el.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;padding:${pad}px ${pad}px 0">
      <img src="${o.avatar}" alt="" style="width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none">
      <div style="min-width:0"><div style="font-size:16px;font-weight:600">${esc(o.name)}</div>
        <div style="font-size:13px;color:#5B6378">${esc(o.sub)}</div></div>
    </div>
    <div style="margin:${pad - 6}px ${pad}px 0;padding:16px 18px;border-radius:14px;background:#EEF7F1">
      <div style="display:flex;align-items:center;gap:8px;font-size:${o.W < 400 ? 19 : 22}px;font-weight:650;letter-spacing:-.01em;color:#14532D">
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" style="flex:none"><circle cx="10" cy="10" r="10" fill="#1F7A4D"/><path d="M6 10.2l2.6 2.6L14 7.4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span>${esc(o.result)}</span></div>
      <div style="font-size:14px;color:#2F6B47;margin-top:4px;padding-left:28px">${esc(o.resultSub)}</div>
    </div>
    <ol style="list-style:none;margin:0;padding:${pad - 8}px ${pad}px ${pad}px">
      ${o.rows.map(([t, txt], i) => `<li style="display:grid;grid-template-columns:${o.W < 400 ? 64 : 76}px 14px 1fr;gap:0 10px;align-items:start;padding:8px 0">
        <span style="font-size:13px;color:#5B6378;font-variant-numeric:tabular-nums;padding-top:1px;white-space:nowrap">${esc(t)}</span>
        <span style="position:relative;height:100%"><span style="position:absolute;left:4px;top:6px;width:7px;height:7px;border-radius:50%;background:${i === o.rows.length - 1 ? '#1F7A4D' : '#B8BFD3'}"></span>
          ${i < o.rows.length - 1 ? '<span style="position:absolute;left:7px;top:15px;bottom:-14px;width:1px;background:#E3E6EF"></span>' : ''}</span>
        <span style="font-size:15px;line-height:1.4">${esc(txt)}</span></li>`).join('')}
    </ol>`;
  document.body.append(el);
};
const clock = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const shots = {
  ehr: async (p, W) => {
    // Rafael's diabetes follow-up: the scribe drafts, the clinician confirms and signs, the claim goes to billing
    await p.goto(B + '/?specialty=primary-care', { waitUntil: 'networkidle' });
    await p.locator('a[href^="/visit/"]').first().click(); await p.waitForURL(/visit/); await p.waitForTimeout(1500);
    // the visit runs to its scheduled end; the clinician confirms two minutes later and signs two after that
    const endAt = await p.evaluate(() => document.body.innerText.match(/Dec (\d+), \d{1,2}:\d{2} [AP]M to (\d{1,2}:\d{2} [AP]M)/).slice(1));
    const end = new Date(`Dec ${endAt[0]}, 2026 ${endAt[1]}`); const plus = m => new Date(+end + m * 6e4);
    await p.clock.setFixedTime(end);
    await p.getByRole('button', { name: /^Start/ }).first().click(); await p.waitForTimeout(11000);
    await p.getByRole('button', { name: /Finish/ }).first().click(); await p.waitForTimeout(7000);
    await p.clock.setFixedTime(plus(2));
    await p.getByRole('button', { name: /Accept all/ }).first().click(); await p.waitForTimeout(400);
    await p.clock.setFixedTime(plus(4));
    await p.getByRole('button', { name: /Review and sign/ }).click(); await p.waitForTimeout(1200);
    await p.getByLabel(/I reviewed the draft note/).check();
    await p.getByRole('button', { name: /Sign and send orders/ }).click(); await p.waitForTimeout(2500);
    const v = await p.evaluate(() => {
      const t = document.body.innerText;
      const head = document.querySelector('h1')?.innerText.split(':')[0].trim();
      const when = t.match(/Dec \d+, (\d{1,2}:\d{2} [AP]M) to (\d{1,2}:\d{2} [AP]M)/);
      const signed = t.match(/Electronically signed by (.+?) on .+? at (\d{1,2}:\d{2} [AP]M)/);
      const total = (t.match(/\n\$(\d+)\n/) || t.match(/\$(\d+)/))[1];
      const out = [...document.querySelectorAll('li')].map(l => l.innerText.trim()).filter(x => /^(CBC|TSH|Vitamin B12|Metformin.*)$/.test(x));
      const name = (t.match(/\n([A-Z][a-z]+ [A-Z][a-z]+)\s+\d+[MF]/) || [])[1];
      // the patient's photo sits beside their name in the visit header
      const img = [...document.querySelectorAll('main img')].find(i => i.closest('*:has(> img)')?.parentElement?.innerText.includes(name));
      return { head, end: when?.[2], start: when?.[1], by: signed?.[1], at: signed?.[2], total, out, avatar: img?.src, name };
    });
    const mins = (a, b) => { const m = s => { const [, h, mm, ap] = s.match(/(\d+):(\d+) ([AP])/); return (h % 12 + (ap === 'P' ? 12 : 0)) * 60 + +mm; }; return m(b) - m(a); };
    const labs = v.out.filter(x => !/Metformin/.test(x));
    await p.evaluate(card, { W, avatar: v.avatar, name: v.name, sub: `${v.head} · ${v.by}`,
      result: `Signed ${mins(v.end, v.at)} min after the visit`, resultSub: `$${v.total} claim sent to billing, labs ordered`,
      rows: [[v.end, 'Visit ends. Arrow drafts the note, codes and orders from the conversation'],
             [clock(plus(2)), 'Vitals, A1c and the fatigue workup confirmed'],
             [v.at, `Signed. ${labs.join(', ').replace('Vitamin', 'vitamin').replace(/, ([^,]+)$/, ' and $1')} ordered`],
             [v.at, `Claim for $${v.total} ready in Billing`]] });
    return p.locator('#outcome');
  },
  rcm: async (p, W) => {
    // Ingrid's denied claim: Arrow finds the plan that pays first, resubmits, and the payment posts
    await p.goto(B + '/rcm?specialty=primary-care', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    // Dec 20: the claims list opens on Needs work, so show the denied claims first
    const den = async () => { const d = p.getByRole('button', { name: 'Denied', exact: true }).first(); if (await d.count()) { await d.click(); await p.waitForTimeout(500); } };
    await den(); await p.getByText('Ingrid Sokol').first().click(); await p.waitForTimeout(800);
    const note = await p.locator('.drawer .card .small').first().innerText();
    await p.getByRole('button', { name: 'Apply fix and resubmit' }).click(); await p.waitForTimeout(800);
    await p.clock.setFixedTime(new Date('2026-12-10T09:20:00'));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); if (!(await p.getByText('Ingrid Sokol').first().isVisible())) { const a = p.getByRole('button', { name: 'All', exact: true }).first(); if (await a.count()) { await a.click(); await p.waitForTimeout(500); } }
    await p.getByText('Ingrid Sokol').first().click(); await p.waitForTimeout(800);
    await p.getByRole('button', { name: 'Simulate payment' }).click(); await p.waitForTimeout(800);
    const v = await p.locator('.drawer').evaluate(d => {
      const t = d.innerText; const img = d.querySelector('img');
      const money = t.match(/Billed \/ allowed \/ paid\s+\$(\d+) \/ \$(\d+) \/ \$(\d+)/);
      const hist = [...d.querySelectorAll('.list.small')].pop(); const rows = [...hist.children].map(r => [r.children[0].innerText, r.children[1].innerText]);
      const sub = d.querySelector('.db .muted, .db .small.muted')?.innerText;
      return { avatar: img?.src, name: (t.match(/\n([A-Z][a-z]+ [A-Z][a-z]+)\n/) || [])[1], payer: (t.match(/(Medicare[^·\n]*|[A-Z][\w ]+?) · ID/) || [])[1]?.trim(),
        claim: (t.match(/Claim (CLM-\d+)/) || [])[1], billed: money[1], allowed: money[2], paid: money[3], rows, resp: (t.match(/Patient responsibility\s+\$(\d+)/) || [])[1] };
    });
    const denied = v.rows.find(r => /^Denied/.test(r[0])); const paid = v.rows.find(r => /ERA received/.test(r[0]));
    const days = Math.round((new Date(paid[1] + ', 2026') - new Date(denied[1] + ', 2026')) / 864e5);
    await p.evaluate(card, { W, avatar: v.avatar, name: v.name, sub: `Claim ${v.claim} · ${v.payer}`,
      result: `Claim paid ${days} days after the denial`, resultSub: `$${v.allowed} allowed: $${v.paid} from the payer, $${v.resp} billed to ${v.name.split(' ')[0]}`,
      rows: [[denied[1], denied[0].replace(/^Denied: /, 'Denied, ')],
             [denied[1], /employer plan/i.test(note) ? 'Arrow bills the employer plan first, then resubmits to Medicare. No appeal needed' : `Arrow fixes it and resubmits: ${note}`],
             [paid[1], 'Payment posted automatically from the remittance']] });
    return p.locator('#outcome');
  },
  crm: async (p, W) => {
    // Diego asks on Instagram, Arrow answers with open times, the front desk books him in one step
    await p.goto(B + '/crm?specialty=primary-care', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    await p.getByText('Diego Santos').first().click(); await p.waitForTimeout(800);
    await p.locator('.lead-slots > button').first().click();
    await p.getByRole('button', { name: /Make .* and book/ }).click(); await p.waitForTimeout(1200);
    const toastT = await p.locator('text=/is now a patient, booked/').first().innerText();
    const v = await p.locator('.drawer').evaluate(d => {
      const ev = [...d.querySelectorAll('.lead-tl > li')].map(li => ({ by: li.children[0].innerText, text: li.children[1].innerText, ago: li.querySelector('time')?.innerText }));
      return { avatar: d.querySelector('img')?.src, name: d.querySelector('.dh h2')?.innerText.trim(), interest: (d.innerText.match(/Interested in\s+(.+)/) || [])[1], ev };
    });
    const now = new Date('2026-12-03T10:00:00');
    const at = ago => { const m = ago.match(/(\d+)m ago/); return clock(new Date(now - (m ? +m[1] : 0) * 6e4)); };
    const asked = v.ev.find(e => e.by === 'Diego'), reply = v.ev.find(e => e.by === 'Arrow');
    const askedMin = +(asked.ago.match(/(\d+)m/) || [0, 0])[1];
    const booked = toastT.match(/booked (.+?) with (.+)$/);
    await p.evaluate(card, { W, avatar: v.avatar, name: v.name, sub: `New patient · ${v.interest}`,
      result: `Booked ${askedMin} min after asking`, resultSub: `${booked[1].replace(/ (\d{1,2}:\d{2})/, ' at $1')} with ${booked[2]}`,
      rows: [[at(asked.ago), asked.text],
             [at(reply.ago), 'Arrow texts back with the next open times'],
             [clock(now), `Booked with ${booked[2]}, chart created, intake forms texted`]] });
    return p.locator('#outcome');
  },
};
const hideDemo = p => p.evaluate(() => {
  document.querySelectorAll('.pv-bar, .pv-note, .demo-pill').forEach(e => e.style.display = 'none');
  document.querySelectorAll('.pill').forEach(e => { if (/^(Demo AI|Sample answer|Sample|Sample data)$/.test(e.textContent.trim())) e.style.display = 'none'; });
});
const only = process.argv[2];
(async () => {
  const b = await chromium.launch();
  for (const [name, go] of Object.entries(shots)) for (const [suf, W] of Object.entries(CUTS)) {
    if (only && only !== name) continue;
    const ctx = await b.newContext({ viewport: { width: 1512, height: 1400 }, deviceScaleFactor: 3 });
    const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
    try {
      const el = await go(p, W); await hideDemo(p);
      await p.addStyleTag({ content: '.scrim{display:none!important} *{transition:none!important;animation:none!important}' });
      await p.waitForTimeout(400);
      await el.screenshot({ path: `${OUT}/focus-${name}-${suf}.png` });
    } catch (e) { console.log('err', name, e.message.slice(0, 200)); }
    await ctx.close();
  }
  await b.close();
})();
