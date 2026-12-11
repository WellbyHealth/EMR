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
const shots = {
  ehr: async (p, W) => {
    await p.goto(B + '/?specialty=primary-care', { waitUntil: 'networkidle' });
    await p.locator('a[href^="/visit/"]').first().click(); await p.waitForURL(/visit/); await p.waitForTimeout(1500);
    await p.getByRole('button', { name: /^Start/ }).first().click(); await p.waitForTimeout(11000);
    await p.getByRole('button', { name: /Finish/ }).first().click(); await p.waitForTimeout(7000);
    const card = p.locator('#to-confirm');
    await card.evaluate((c, W) => {
      // keep the observations and the first flag; charges, paperwork and the second flag live on the EHR page
      const cf = [...c.querySelectorAll('.cfm')]; cf.slice(2).forEach(e => e.style.display = 'none');
      [...c.querySelectorAll('.risk')].slice(1).forEach(e => e.style.display = 'none');
      c.querySelector('.confirm-grid').style.gridTemplateColumns = '1fr';
      // with one flag shown, its count says one; and no single word left alone on a line
      [...c.querySelectorAll('h4')].filter(h => /Flagged/.test(h.textContent)).forEach(h => { const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) n.textContent = n.textContent.replace(/\d+ to confirm/, '1 to confirm'); });
      c.style.textWrap = 'pretty';
      if (W < 400) {
        // the phone cut has room for the title and one action: the counts, the "Drafted" tag and Accept all go; each chip carries its own accept
        c.querySelectorAll('.ai-tag').forEach(e => e.style.display = 'none');
        c.querySelectorAll('.ch > .btn').forEach(e => e.style.display = 'none');
        c.querySelectorAll('h4.th').forEach(h => [...h.children].slice(1).forEach(e => { if (/to confirm/.test(e.textContent)) e.style.display = 'none'; }));
      }
      Object.assign(c.style, { width: W + 'px', maxWidth: 'none', margin: 0, boxShadow: 'none' });
    }, W);
    return card;
  },
  rcm: async (p, W) => {
    await p.goto(B + '/rcm?specialty=primary-care', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    // Dec 10 (Yaniv: "why do they all have to be denials"): frame the denial as one fix among clean claims, with the
    // practice's real clean-claim rate and paid count read off the page.
    const kpi = await p.evaluate(() => { const own = re => ([...document.querySelectorAll('main *')].find(e => !e.children.length && re.test(e.textContent.trim())) || {}).textContent || ''; return { clean: (own(/^\d+%$/).match(/\d+/) || [])[0], paid: (own(/^\d+ claims paid$/).match(/\d+/) || [])[0] }; });
    await p.getByText('Ingrid Wojcik').first().click(); await p.waitForTimeout(1000);
    const d = p.locator('.drawer');
    await d.evaluate((d, [W, kpi]) => {
      // the practice's real numbers sit quietly beside the claim title, so the one denial reads as the exception
      const h2 = d.querySelector('.dh h2');
      const sub = document.createElement('span');
      sub.textContent = `${kpi.clean}% go out clean · 1 needs a fix`;
      Object.assign(sub.style, { fontSize: '13px', fontWeight: 500, color: '#166534', background: '#eef7f1', borderRadius: '999px', padding: '4px 10px', whiteSpace: 'nowrap' });
      Object.assign(d.querySelector('.dh').style, { flexWrap: 'wrap', gap: '8px 12px' }); h2.style.whiteSpace = 'nowrap';
      d.querySelector('.dh').append(sub);
      const db = d.querySelector('.db > .stack');
      const kids = [...db.children];
      kids[kids.length - 1].style.display = 'none';  // history
      // keep date of service, the code and the money; the ICD-10 and patient share are detail for the claim page
      const rows = [...db.querySelectorAll('.list.small > .row')];
      rows.forEach(r => { if (/ICD-10|Patient responsibility/.test(r.textContent)) r.style.display = 'none'; });
      d.querySelector('.dh .btn')?.remove();
      d.style.textWrap = 'pretty';
      Object.assign(d.style, { position: 'relative', width: W + 'px', height: 'auto', inset: 'auto', boxShadow: 'none', transform: 'none', animation: 'none' });
    }, [W, kpi]);
    return d;
  },
  crm: async (p, W) => {
    await p.goto(B + '/crm?specialty=primary-care', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    await p.getByText('Diego Santos').first().click(); await p.waitForTimeout(1000);
    const d = p.locator('.drawer');
    await d.evaluate((d, W) => {
      const db = d.querySelector('.db > .stack');
      Object.assign(db.style, { display: 'flex', flexDirection: 'column' });
      [...db.children].forEach(k => {
        const t = k.textContent;
        if (/^Lead campaign|^Follow-up|^Message /.test(t.trim())) k.style.display = 'none';
        // read top to bottom as it happened: the inquiry and Arrow's reply first, then one step to make a patient
        if (/^Activity/.test(t.trim())) k.style.order = 1;
        if (k.classList.contains('lead-box')) k.style.order = 2;
      });
      // the lead at a glance: what they want and where they came from
      [...d.querySelectorAll('.lead-meta > div')].forEach(r => { if (/^(Source|Contact|Value|Consent)/.test(r.textContent)) r.style.display = 'none'; });
      // the timeline reads as it happened: Diego asks, then Arrow answers
      const tl = d.querySelector('.lead-tl'); [...tl.children].reverse().forEach(li => tl.append(li));
      // the two footer buttons share the row equally
      d.querySelectorAll('.df > .btn').forEach(b => b.style.flex = W < 400 ? '1 1 auto' : '1 1 0');
      [...d.querySelectorAll('.lead-slots > button')].slice(2).forEach(e => e.style.display = 'none');  // two open times say it
      d.querySelector('.dh .btn')?.remove();
      d.style.textWrap = 'pretty';
      Object.assign(d.style, { position: 'relative', width: W + 'px', height: 'auto', inset: 'auto', boxShadow: 'none', transform: 'none', animation: 'none' });
    }, W);
    return d;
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
