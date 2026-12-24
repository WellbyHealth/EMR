const { chromium } = require('playwright');
// Feature shots (Dec 24, Yaniv: "each of the graphics should be related to the feature. Same as across the entire
// site"). One picture per feature on the platform pages: the app opened on that exact feature and cut to it, so the
// feature fills the frame. Desktop shots are a 900px-wide cut of the 1512px app window (same shape as the full
// screens, so devices.screen() serves them); phone shots are the app's own phone layout scrolled to the feature.
// Usage: run the app (cd app && ARIYA_AI=off npm run build && PORT=3100 npm start), then
//   node website-src/capture_feat.cjs [name,name]   and   python3 website-src/capture_feat.py
const B = process.env.ARIYA_APP || 'http://localhost:3100', OUT = '/tmp/ariya-cap/feat';
require('fs').mkdirSync(OUT, { recursive: true });
const btn = (p, n) => p.getByRole('button', { name: n }).first();
const tab = n => async p => { await btn(p, n).click(); await p.waitForTimeout(600); };
const row = async (p, t) => { await p.locator('tbody tr', { hasText: t }).first().click(); await p.waitForTimeout(900); };
const visit = async p => { const hs = await p.$$eval('a[href^="/visit/"], a[href^="/surgery/case-"]', as => [...new Set(as.map(a => a.getAttribute('href').split('?')[0].replace('/surgery/case-', '/visit/')))]); for (const h of hs) { await p.goto(B + h, { waitUntil: 'networkidle' }); await p.waitForTimeout(1000); if (await p.getByRole('button', { name: /^Start/ }).count()) return; } };
const scribed = async p => { await visit(p); await btn(p, /^Start/).click(); await p.waitForTimeout(11000); await btn(p, /Finish/).click(); await p.waitForTimeout(6500); };
// name: [path, steps, frame, options]. frame: a selector or {text} that is brought to the top of the picture, or
// 'drawer' for a side panel (to: the line inside the panel to start at). gap: pixels left above the framed part.
const exact = n => async p => { await p.getByRole('button', { name: n, exact: true }).first().click(); await p.waitForTimeout(600); };
const more = v => async p => { await p.locator('select.more-pick').selectOption(v); await p.waitForTimeout(500); };
const ask = q => async p => { await p.keyboard.press('Control+j'); await p.waitForTimeout(600); await btn(p, q).click(); await p.waitForTimeout(6000); };
const DRAW = 'drawer';
const S = {
  // Revenue cycle
  elig: ['/eligibility', exact('Clear'), { text: /^Eligibility and benefits/ }, { gap: 20 }],
  eligplan: ['/eligibility', async p => { await exact('All')(p); await row(p, /Medicare Advantage plan replaced/); }, DRAW],
  estimate: ['/eligibility', async p => { await exact('All')(p); await row(p, /owes about/); await btn(p, 'Text estimate and pay link').click(); await p.waitForTimeout(500); }, DRAW, { to: /^(Patient's share|Copay):/ }],
  coding: ['/', async p => { await scribed(p); await p.getByRole('tab', { name: /Plan & billing/ }).click(); await p.waitForTimeout(2500); }, '.cc', { gap: 250, vw: 1512, w: 900, at: '.cc', card: 1 }],
  dxcheck: ['/rcm', async p => { await more('dx')(p); await p.locator('tbody tr').first().click(); await p.waitForTimeout(800); }, DRAW, { to: /^Diagnosis specificity/ }],
  opcase: ['/optimize?specialty=spine-ortho', null, '.cr-gap', { gap: 16 }],
  claims: ['/rcm', exact('All'), 'main table', { gap: 74 }],
  clean: ['/rcm', exact('Summary'), 'main .g3', { gap: 20 }],
  denial: ['/rcm', async p => { await more('denied')(p); await p.locator('tbody tr').first().click(); await p.waitForTimeout(800); await btn(p, 'Draft appeal letter').click(); await p.waitForTimeout(2500); }, DRAW, { to: /^Appeal letter/ }],
  underpaid: ['/finance', tab(/^Summary/), '#fin-chg-h', { gap: 40 }],
  idrcase: ['/idr?specialty=spine-ortho', async p => { await row(p, /File now/); }, DRAW],
  oon: ['/eligibility?specialty=spine-ortho', async p => { await exact('All')(p); await row(p, /No out-of-network benefits/); }, DRAW],
  pay: ['/payments', null, 'main table', { gap: 74 }],
  payout: ['/payouts?specialty=spine-ortho', null, 'main .phead', { gap: 20, w: 1240 }],
  billcall: ['/schedule?tab=agents&specialty=primary-care', async p => { await btn(p, 'Patient pays a balance').click(); await p.waitForTimeout(22000); }, { text: /^Anna texts a link/ }, { gap: 16 }],
  balances: ['/payments', tab(/^Balances/), 'main table', { gap: 74 }],
  // EHR
  noteform: ['/', visit, 'main .pt-head', { gap: 20, w: 1180 }],
  scribe: ['/', scribed, '.ws-tabs', { gap: 16, w: 1240 }],
  labs: ['/results', async p => { await p.locator('.res-row, .list > *').first().click(); await p.waitForTimeout(900); }, DRAW],
  sched: ['/schedule', null, 'main .phead', { gap: 20, w: 1240 }],
  links: ['/portal', null, null, { w: 1000 }],
  intake: ['/portal', async p => { await btn(p, 'Complete intake').click(); await p.waitForTimeout(900); const t = p.locator('textarea').first(); if (await t.count()) await t.fill('My hand still goes numb at night. No new medicines and no new allergies.'); const c = p.getByRole('checkbox').last(); if (await c.count()) await c.check(); await p.evaluate(() => document.querySelectorAll('*').forEach(e => { if (e.scrollTop) e.scrollTop = 0; })); }, null, { vw: 1512, vh: 956, w: 860, at: '.sheet' }],
  // CRM
  camp: ['/crm?tab=campaigns', async p => { await p.locator('tbody tr', { hasText: /Second side not yet booked/ }).first().click(); await p.waitForTimeout(900); }, DRAW],
  calls: ['/inbox', async p => { await p.getByRole('tab', { name: /^Calls & voicemail/ }).click(); await p.waitForTimeout(500); if (p.viewportSize().width > 500) { await p.locator('.thr', { hasText: /booked a new pa/ }).first().click(); await p.waitForTimeout(800); } }, '.col.conv', { gap: 60, w: 1300, vh: 880 }],
  leadone: ['/crm?tab=leads', async p => { await p.getByText('Diego Santos').first().click(); await p.waitForTimeout(900); }, DRAW, { to: /^Timeline|^Activity|^History/ }],
  leadcamp: ['/crm?tab=leads', null, { text: /^Lead campaigns/ }, { gap: 16, vw: 1400, w: 820, right: 1 }],
  leadlist: ['/crm?tab=leads', null, { text: /^Leads$/ }, { gap: 24, w: 1300 }],
  newcamp: ['/crm?tab=campaigns', async p => { await btn(p, /New campaign|Create campaign/).click(); await p.waitForTimeout(900); }, DRAW, { to: /^Channels/ }],
  // Prescriptions and dispensary
  rxsafe: ['/pharmacy?specialty=primary-care', async p => { await btn(p, /New prescription/).click(); await p.waitForTimeout(1000); }, DRAW, { to: /^Pharmacy$/ }],
  recommend: ['/pharmacy?tab=store&specialty=functional-medicine', async p => { await btn(p, 'Recommend products').click(); await p.waitForTimeout(800); }, DRAW],
  protocol: ['/?specialty=functional-medicine', async p => { await scribed(p); await p.getByRole('tab', { name: /Orders & Rx/ }).click(); await p.waitForTimeout(800); await p.getByText('Iron bisglycinate').last().click(); }, '.ws-tabs', { gap: 16, vw: 1400, w: 925, mob: { text: /^Labs and visit orders/ } }],
  store: ['/pharmacy?tab=store&specialty=functional-medicine', null, 'main .g4', { gap: 16, w: 1300 }],
  rx: ['/pharmacy', null, 'main .g4', { gap: 16, w: 1240 }],
  refill: ['/inbox?specialty=primary-care', async p => { await p.locator('.thr', { hasText: /refill/i }).first().click(); await p.waitForTimeout(900); }, '.col.conv', { gap: 40, vw: 1512, vh: 900, w: 860, at: '.col.conv', up: 1 }],
  inbox: ['/inbox', async p => { await p.evaluate(() => { for (const s of document.querySelectorAll('select')) { const o = [...s.options].find(o => o.text.trim() === 'Newest'); if (o) { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, o.value); s.dispatchEvent(new Event('change', { bubbles: true })); } } }); await p.waitForTimeout(500); if (p.viewportSize().width > 500) { await p.locator('.thr', { hasText: /booked for Thursday/ }).first().click(); await p.waitForTimeout(800); } }, '.col.conv', { gap: 60, w: 1300, vh: 880 }],
  // Finance
  bills: ['/finance', tab(/^Bills/), '#bank-feed', { gap: 12 }],
  bank: ['/finance', tab(/^Bank feed/), '#bank-feed', { gap: 12 }],
  payroll: ['/finance', tab(/^Payroll/), '#bank-feed', { gap: 200 }],
  spend: ['/finance', tab(/^Card spend/), '#bank-feed', { gap: 12 }],
  purchasing: ['/finance', tab(/^Purchasing/), '#bank-feed', { gap: 12 }],
  pnl: ['/finance', tab(/^Summary/), { text: /^Profit and loss/ }, { gap: 16 }],
  // Ask Anna
  agents: ['/schedule?tab=agents', async p => { await btn(p, 'New patient books a visit').click(); await p.waitForTimeout(20000); }, { text: /^Anna texts a link/ }, { gap: -84, w: 1240 }],
  askact: ['/crm?tab=campaigns', async p => { await p.getByText('Win back lapsed').first().click(); await p.waitForTimeout(900); }, DRAW],
  askq: ['/', ask('Which claims were denied and how do we fix them?'), DRAW],
  briefing: ['/', async p => { await btn(p, 'Owner').click(); await p.waitForTimeout(700); }, null, {}],
  autom: ['/schedule?tab=reminders', null, 'main .phead', { gap: 20, w: 1240 }],
  roles: ['/team?tab=roles', null, { text: /^What each role can do/ }, { gap: 16 }],
  log: ['/team?tab=log', null, { text: /^Activity log/ }, { gap: 16 }],
};
const hide = p => p.evaluate(() => {
  // the real app's address, and no notes about the sample practice
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
  while ((t = w.nextNode())) { if (/localhost:3100/.test(t.data)) t.data = t.data.replace(/https?:\/\/localhost:3100/g, 'app.runonarrow.com'); if (/ \(sample data\)/.test(t.data)) t.data = t.data.replace(' (sample data)', ''); if (/^Sample call with fictional data/.test(t.data.trim())) t.data = ''; }
  document.querySelectorAll('.pv-bar, .pv-note, .demo-pill, .side .foot > span[title^="Prototype"], .side .foot > a[href="/settings"]').forEach(e => e.style.display = 'none');
  document.querySelectorAll('.pill').forEach(e => { if (/^(Demo AI|Sample answer|Sample|Sample data)$/.test(e.textContent.trim())) e.style.display = 'none'; });
  document.querySelectorAll('p, .tiny, .small, .muted').forEach(e => { if (/^(Sample (data|accounts|results)|Preview only|Simulated)\b/.test(e.textContent.trim())) e.style.display = 'none'; });
  document.querySelectorAll('button').forEach(e => { if (/^Simulate /.test(e.textContent.trim())) e.style.display = 'none'; });
  document.querySelectorAll('.toast, .toasts, [role="status"]').forEach(e => { if (/simulated/i.test(e.textContent)) e.style.display = 'none'; });
});
const only = process.argv[2] ? process.argv[2].split(',') : null, kinds = (process.argv[3] || 'web,mob').split(',');
(async () => {
  const b = await chromium.launch();
  for (const kind of kinds) {
    const m = kind === 'mob';
    const ctx = await b.newContext({ viewport: { width: 402, height: 812 }, deviceScaleFactor: 3, hasTouch: m, isMobile: m });
    // SF Pro, as a Mac or iPhone shows it; no side rail, so the feature gets the whole width.
    await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html,body,body :where(*):not(code):not(pre):not(kbd):not(.mono):not([class*="mono"]){font-family:"SF Pro","SF Pro Text",system-ui,sans-serif!important}*{animation-duration:.01ms!important}.row.top{position:static!important}.toast,.toasts,.toast-wrap{display:none!important}@media(min-width:600px){.side{display:none!important}.shell{grid-template-columns:minmax(0,1fr)!important}}'; document.head.appendChild(s); }));
    const p = await ctx.newPage(); p.setDefaultTimeout(6000);
    await p.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
    for (const [n, [path, act, frame, o = {}]] of Object.entries(S)) {
      if (only && !only.includes(n)) continue;
      const fr = m && o.mob || frame, dr = frame === 'drawer', W = dr ? 820 : o.w || 1040, H = Math.round(W * 1912 / 3024);
      await p.setViewportSize(m ? { width: 402, height: 812 } : { width: dr ? 1512 : o.vw || W, height: o.vh || H });
      try {
        if (p.url().startsWith('http')) await p.evaluate(() => localStorage.clear()).catch(() => {});
        await p.goto(B + path + (path.includes('specialty=') ? '' : (path.includes('?') ? '&' : '?') + 'specialty=surgery-center'), { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
        if (act) await act(p);
        await hide(p); await p.waitForTimeout(200);
        const ok = await p.evaluate(([f, to, gap, m]) => {
          const D = '.drawer', find = (root, re) => [...document.querySelectorAll(root + ' *')].filter(x => re.test(x.textContent.trim()) && !/^(OPTION|SCRIPT)$/.test(x.tagName)).pop();
          let e;
          if (f === 'drawer') {
            if (!to) return !!document.querySelector(D);
            e = find(D, new RegExp(to)); if (!e) return false;
            let s = e.parentElement; while (s && !(s.scrollHeight > s.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
            if (s) s.scrollTop += e.getBoundingClientRect().top - s.getBoundingClientRect().top - 18; return true;
          }
          if (!f) return true;
          e = f.text ? find('main', new RegExp(f.text)) : document.querySelector(f); if (!e) return false;
          const bar = [...document.querySelectorAll('header, .top')].map(x => x.getBoundingClientRect()).filter(r => r.top <= 1 && r.height < 120 && r.height > 20)[0];
          if (!m) document.querySelectorAll('.main > .top, header.top').forEach(x => x.style.display = 'none');
          if (gap !== 0 || m) scrollTo(0, scrollY + e.getBoundingClientRect().top - (m ? 76 : gap ?? 16)); return true;
        }, [dr ? 'drawer' : fr && fr.text ? { text: fr.text.source } : fr, o.to && o.to.source, o.gap, m]);
        if (!ok) console.log('no frame', n, kind);
        await p.waitForTimeout(300);
        const cx = dr || o.right ? (dr ? 1512 : o.vw) - W : o.at ? await p.evaluate(([a, W, c]) => { let e = document.querySelector(a); if (c) e = e.closest('.card, section'); const q = e.getBoundingClientRect(); return Math.max(0, Math.min(innerWidth - W, c ? q.left - 16 : q.left + q.width / 2 - W / 2)); }, [o.at, W, o.card]) : 0;
        const cy = o.vh && o.at && !m ? await p.evaluate(a => Math.max(0, document.querySelector(a).getBoundingClientRect().top - 12), o.at).then(y => Math.min(y, o.vh - H)) : 0;
        if (o.up) await p.evaluate(a => document.querySelectorAll(a + ', ' + a + ' *').forEach(x => { if (x.scrollHeight > x.clientHeight + 4) x.scrollTop = 0; }), o.at || 'main');
        await p.screenshot({ path: `${OUT}/${n}-${kind}.png`, ...(!m && (dr || o.vw || o.vh) ? { clip: { x: cx, y: cy, width: W, height: H } } : {}) });
      } catch (e) { console.log('err', n, kind, e.message.split('\n').slice(0, 3).join(' ').slice(0, 200)); }
    }
    await ctx.close();
  }
  await b.close();
})();
