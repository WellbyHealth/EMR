const { chromium } = require('playwright');
// Captures real ARIYA app screens for the website's device frames.
// Usage: run the app (cd app && ARIYA_AI=off npm run build && PORT=3100 npm start), then
//   node website-src/capture_app.cjs [screen] [d|t|m]   and   python3 website-src/capture_app.py
// PNGs go to /tmp/ariya-cap; capture_app.py writes the WebP sizes into website/img/app/.
const B = process.env.ARIYA_APP || 'http://localhost:3100';
const OUT = '/tmp/ariya-cap';
const SKIP = (process.env.SKIP || '').split(',');  // screens to leave out, e.g. SKIP=imaging,video
const SPEC = process.env.SPEC || '';
const DARK = !!process.env.DARK;  // dark mode captures are named <screen>--<type>~dark  // practice type to capture (e.g. dermatology); its files are named <screen>--<type>
require('fs').mkdirSync(OUT, { recursive: true });
const sizes = {d:[1512,956,3], t:[1376,1008,3], m:[402,812,3], i:[1600,874,2.8], s:[1600,874,3.2], h:[1272,804,3.8], l:[1100,820,3]};  // l: the three layers on the home page, near-square so the whole window fits its panel (saved as <screen>_l). h: the home module tour. Dec 11 (Yaniv: "super busy"): just under 1280px the app folds its sidebar to icons and drops the inbox's third panel, so each screen reads calmer and larger. Same 2400:1517 shape as before  // device screen minus the menu or status bar capture_app.py draws
const shots = {
  today:['/'], chart:[SPEC === 'eye-care' ? '/patients/pt5' : '/patients/pt11', async p => { await p.waitForTimeout(600); const r = p.getByRole('button',{name:'Review'}).first(); if (await r.count()) { await r.click(); await p.waitForTimeout(700); } if (p.viewportSize().width < 500) { await p.evaluate(() => { const n = document.querySelector('.pt-nav'); if (n) window.scrollTo(0, window.scrollY + n.getBoundingClientRect().top - 72); }); await p.waitForTimeout(400); } }], schedule:['/schedule'], inbox:['/inbox', async p => { const sp = p.locator('select.sort-pick').first(); if (await sp.count()) { await sp.selectOption('newest'); await p.waitForTimeout(400); } if (p.viewportSize().width < 500) return; await openThread(p, /You're (booked|all set) for/); await p.evaluate(()=>document.querySelectorAll('*').forEach(e=>{if(e.scrollTop)e.scrollTop=0})); }], rcm:['/rcm', async p => { if (p.viewportSize().width < 500) return; const b = p.getByRole('button',{name:'Board',exact:true}).first(); if (await b.count()) { await b.click(); await p.waitForTimeout(700); } }],  /* Dec 18: the claims board reads at a glance; the table wraps at this width */ crm:['/crm?tab=campaigns'], leads:['/crm', async p => { if (p.viewportSize().width >= 500) return; await p.evaluate(() => { const c = document.querySelector('.lead-ch'); const m = c && c.closest('main, .main, .content') ; c && c.scrollIntoView({block:'start'}); document.querySelectorAll('*').forEach(e => { if (e.scrollTop) e.scrollTop -= 27; }); window.scrollBy(0, -27); }); await p.waitForTimeout(500); }], campaign:['/crm?tab=campaigns', async p => { const r = p.locator('tr.click', { hasText: /Sent / }).first(); if (await r.count()) { await r.click(); await p.waitForTimeout(800); } }],
  pharmacy:['/pharmacy'], results:['/results'], reminders:['/schedule?tab=reminders'], book:['/portal?tab=book', async p => { const t = p.locator('.slots button').nth(1); if (await t.count()) { await t.click(); await p.waitForTimeout(500); } }], finance:['/finance', async p => { await p.evaluate(()=>document.querySelector('.cols-x')?.scrollIntoView({block:'center'})); await p.waitForTimeout(1800); await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(400); }], owner:['/owner', async p => { await p.mouse.wheel(0, 400); await p.waitForTimeout(3200); await p.evaluate(()=>window.scrollTo(0,0)); await p.waitForTimeout(300); }],
  visit:['/', async p => { await openVisit(p); await p.getByRole('button',{name:/^Start/}).first().click(); await p.waitForTimeout(11000); await p.getByRole('button',{name:/Finish/}).first().click(); await p.waitForTimeout(7000); await p.evaluate(()=>window.scrollTo(0,0)); }],
  ask:['/', async p => { await p.keyboard.press('Control+j'); await p.waitForTimeout(600); await p.getByRole('button',{name:'Which claims were denied and how do we fix them?'}).click(); await p.waitForTimeout(6000); }],
  // Dec 10 (Yaniv: "most likely to have phone in exam room"): the exam room on the iPhone for /features. The scribe
  // listening mid-visit, then what it drafted waiting to be confirmed. Captured on the phone layout only (kind m).
  scribe:['/', async p => { await openVisit(p); await p.getByRole('button',{name:/^Start/}).first().click(); await p.waitForTimeout(9500); await p.evaluate(() => { const seg = document.querySelector('.recbar + .seg'); if (seg) seg.style.display = 'none'; }); await p.getByText('Visit note', {exact:true}).first().evaluate(h => { const c = h.closest('.card, section, .pcard') || h; window.scrollTo(0, window.scrollY + c.getBoundingClientRect().top - 76); }); await p.waitForTimeout(500); }],
  confirm:['/', async p => { await openVisit(p); await p.getByRole('button',{name:/^Start/}).first().click(); await p.waitForTimeout(11000); await p.getByRole('button',{name:/Finish/}).first().click(); await p.waitForTimeout(7000); await p.getByText('From the visit, to confirm').first().evaluate(h => { const c = h.closest('.card, section, .pcard') || h; window.scrollTo(0, window.scrollY + c.getBoundingClientRect().top - 76); }); await p.waitForTimeout(500); }],
  // Dec 9: the hero walkthrough opens on the visit's patient (Rafael Nakamura): reach the chart from the same visit.
  patient:['/', async p => { await openVisit(p); await p.getByText(/'s chart/).first().click(); await p.waitForURL(/patients/); await p.waitForTimeout(1500); }],
  // Dec 20 (Yaniv: "this needs to be the simple overview of the patient, name as the header, below age, etc. and then vitals"):
  // the home page's EMR layer. The same patient's chart with the suggestion and summary cards set aside, so the header,
  // vitals, diagnoses and medications read first.
  overview:['/patients/pt5', async p => { await p.waitForTimeout(1500); await p.evaluate(() => { document.querySelectorAll('.ov-sugg, #ov-summary').forEach(e => e.style.display = 'none'); window.scrollTo(0, 0); }); await p.waitForTimeout(400); }],
  surgery:['/surgery', async p => { await p.waitForTimeout(1200); }],
  portal:['/portal', async p => { await p.waitForTimeout(600); }],
  intake:['/portal', async p => { const b = p.getByRole('button',{name:'Complete intake'}).first(); if (await b.count()) { await b.click(); await p.waitForTimeout(900); const t = p.locator('textarea').first(); if (await t.count()) await t.fill('My hand still goes numb at night. No new medicines and no new allergies.'); const c = p.getByRole('checkbox').last(); if (await c.count()) await c.check(); await p.waitForTimeout(300); } }],
  // the Inbox's Calls & voicemail tab with the urgent call open (the AI receptionist page)
  // Dec 20 (Yaniv: no symptom triage for the AI receptionist): the Calls tab with the new patient call Anna answered and booked.
  calls:['/inbox', async p => { await p.getByRole('tab', {name:/^Calls & voicemail/}).click(); await p.waitForTimeout(400); await calm(p); if (p.viewportSize().width < 500) return; await openThread(p, /booked a new patient visit/); }],
  // The CRM layer: every channel in one list, with the receptionist's booked call open.
  crm:[SPEC ? '/crm?tab=campaigns' : '/inbox', async p => { if (SPEC) return; await calm(p); await openThread(p, /booked a new patient visit/); }],
  // The One inbox tab: a patient's portal message about booking the other knee.
  // The call Anna answered and booked, opened: the versus pages show it beside "Anna answers the phone at 2 a.m."
  callconv:['/inbox', async p => { await p.getByRole('tab', {name:/^Calls & voicemail/}).click(); await p.waitForTimeout(400); await calm(p); await openThread(p, /booked a new pa/); }],
  elig:['/eligibility'],
  thread:['/inbox', async p => { await calm(p); await openThread(p, /booked for Thursday/); }],
  // Ambient scribe, recording: the visit a few seconds in, the scribe listening (red) and the note filling in.
  rec:['/', async p => { await openVisit(p); await p.getByRole('button',{name:/^Start/}).first().click(); await p.waitForFunction(() => document.querySelectorAll('.transcript .tline').length >= 7, null, {timeout:20000}); await liveClock(p); }],
  care:['/care'],
  imaging:['/results?tab=imaging', async p => { const r = p.locator('.res-row.abn'); await ((await r.count()) ? r.first() : p.getByText(/DEXA bone density/).first()).click(); await p.waitForTimeout(700); }],
  // The surgery center's video visit is the pre-op call, so it opens the first case booked for a later day. The name of
  // the patient on the call, the menu and the counts match the other screens.
  video:['/', async p => { const later = SPEC && SPEC !== 'surgery-center' ? null : await p.evaluate(() => { const k = Object.keys(localStorage).find(k => /:surgery-center$/.test(k)); if (!k) return null; const d = JSON.parse(localStorage.getItem(k)).data; const end = new Date(); end.setHours(23, 59, 59); const a = d.appointments.filter(a => new Date(a.start) > end && a.status === 'scheduled').sort((x, y) => x.start.localeCompare(y.start)).find(a => { const p = d.patients.find(p => p.id === a.patientId); return /arthroscopy/.test(a.type) && p.age < 70 && p.problems.some(x => /^S83\.2/.test(x.code)); }); return a && '/visit/' + a.id; }); const h = later || await openVisit(p); if (h) { await p.goto(B + h.replace('/visit/', '/video/') + '?specialty=' + (SPEC || 'surgery-center'), {waitUntil:'networkidle'}); await p.waitForTimeout(5200); const c = p.getByRole('button',{name:'Turn camera off'}); if (await c.count()) await c.click(); await p.waitForTimeout(300); } }],
  payments:['/payments'],
  team:['/team?tab=pay'],
  inventory:['/inventory'],
  referrals:['/referrals', async p => { await p.locator('.res-row').first().click(); await p.waitForTimeout(700); }],
  journal:['/portal', async p => { const b = p.getByRole('button',{name:'Add entry'}).first(); if (await b.count()) { await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(700); } }],
  careplan:['/portal', async p => { const c = p.getByText(/care plan$/).first(); if (await c.count()) { await c.scrollIntoViewIfNeeded(); await p.evaluate(() => { const e = [...document.querySelectorAll('.pcard .b')].find(x => /care plan$/.test(x.textContent)); const s = e && e.closest('.ph-body, main'); if (e) e.closest('.pcard').scrollIntoView({block:'start'}); }); await p.waitForTimeout(300); } }],
  // Patient links (Dec 9): what a texted link opens on the phone. No tab bar, no app to install.
  lpay:['/pay/pt10.pc'], lbook:['/book/pt10.pc', async p => { const t = p.locator('.slots button').nth(1); if (await t.count()) { await t.click(); await p.waitForTimeout(500); } }],
  // Physician payouts (Dec 10): the spine and ortho group's month close, a statement with one line's audit trail open, and how a case's money divides.
  payouts:['/payouts?specialty=spine-ortho', async p => { await p.waitForTimeout(600); }],
  paystmt:['/payouts?specialty=spine-ortho&tab=statements', async p => { await p.waitForTimeout(500); const r = p.locator('tr.sub').first(); if (await r.count()) { await r.click(); await p.waitForTimeout(700); } }],
  paysplit:['/payouts?specialty=spine-ortho&tab=contracts', async p => { await p.waitForTimeout(500); if (p.viewportSize().width < 500) await p.evaluate(() => { const t = document.querySelector('main table'); const c = t && (t.closest('.card') || t); if (c) scrollTo(0, scrollY + c.getBoundingClientRect().top - 76); }); await p.waitForTimeout(300); }],
  // IDR and coding review (Dec 16, from Krystal's out-of-network workflow): the dispute desk, one dispute in its filing window, and the op note review.
  idr:['/idr?specialty=spine-ortho', async p => { await p.waitForTimeout(700); }],
  idrcase:['/idr?specialty=spine-ortho', async p => { await p.waitForTimeout(600); const r = p.locator('tbody tr.click', { hasText: 'File now' }).first(); if (await r.count()) { await r.click(); await p.waitForTimeout(800); } }],
  optimize:['/optimize?specialty=spine-ortho', async p => { await p.waitForTimeout(600); }],
  // Specialty pages (Dec 11): each specialty's own screen from its sample practice. Run with SPEC=<practice type>, and DARK=1 for dark mode.
  tooth:['/patients', async p => { const h = await openPatient(p, 'teeth', '.dt-arches'); if (h) await p.evaluate(m => { const e = m && document.querySelector('.dt-tools, .dt-arches'); window.scrollTo(0, e ? window.scrollY + e.getBoundingClientRect().top - 120 : 0); }, p.viewportSize().width < 500); await p.waitForTimeout(400); }],  // iPhone: start at the chart, under the patient header
  procmap:['/patients', async p => { await openPatient(p, 'procedures', '.an-sheet'); await p.evaluate(() => { const e = document.querySelector('.an-sheet'); if (e) window.scrollTo(0, window.scrollY + e.getBoundingClientRect().top - (innerWidth < 500 ? 72 : 175)); }); await p.waitForTimeout(400); }],
  compare:['/patients', async p => { await openPatient(p, 'procedures', '.an-li'); const li = p.locator('.an-li', {hasText:/forehead/i}); if (await li.count()) { await li.first().click(); await p.waitForTimeout(700); } const s = p.getByRole('button', {name:'Slider'}); if (await s.count()) { await s.first().click(); await p.waitForTimeout(500); } await p.evaluate(() => { const e = [...document.querySelectorAll('.an-sh')].find(x => /Before and after/.test(x.textContent)); if (e) window.scrollTo(0, window.scrollY + e.getBoundingClientRect().top - 220); }); await p.waitForTimeout(400); }],
  procback:['/patients', async p => { await openPatient(p, 'procedures', '.an-sheet', /facet/i); await p.evaluate(() => { const e = document.querySelector('.an-sheet'); if (e) window.scrollTo(0, window.scrollY + e.getBoundingClientRect().top - (innerWidth < 500 ? 72 : 175)); }); await p.waitForTimeout(400); }],
  // Podiatry: the nail procedure on the top-of-foot map.
  procnail:['/patients', async p => { await openPatient(p, 'procedures', '.an-sheet', /nail avulsion/i); await p.evaluate(() => { const e = document.querySelector('.an-sheet'); if (e) window.scrollTo(0, window.scrollY + e.getBoundingClientRect().top - (innerWidth < 500 ? 72 : 175)); }); await p.waitForTimeout(400); }],
  procvax:['/patients', async p => { await openPatient(p, 'procedures', '.an-sheet', /Vaccines, cat/i); await p.evaluate(() => { const e = document.querySelector('.an-sheet'); if (e) window.scrollTo(0, window.scrollY + e.getBoundingClientRect().top - (innerWidth < 500 ? 72 : 175)); }); await p.waitForTimeout(400); }],
  labreview:['/results', async p => { const b = p.getByRole('button', {name:'Review'}).first(); if (await b.count()) { await b.click(); await p.waitForTimeout(900); } }],
  pets:['/patients'],
  auths:['/rcm', async p => { const b = p.getByRole('button', {name:/^Prior auth$/}).first(); if (await b.count()) { await b.click(); await p.waitForTimeout(600); if (p.viewportSize().width < 500) { await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'All'); if (e) window.scrollTo(0, window.scrollY + e.getBoundingClientRect().top - 190); }); await p.waitForTimeout(400); } } }],  // iPhone: start at the claim summary cards and filters
  members:['/rcm?specialty=med-spa', async p => { const b = p.getByRole('button',{name:/^Memberships/}).first(); if (await b.count()) { await b.click(); await p.waitForTimeout(700); } }],
};
// Opens the first visit on Today that hasn't started yet (the first link can be a finished note waiting to be signed;
// the ASC lists its cases as /surgery/case-<appointment>, whose visit is /visit/<appointment>).
async function openVisit(p) {
  const hrefs = await p.$$eval('a[href^="/visit/"], a[href^="/surgery/case-"]', as => [...new Set(as.map(a => a.getAttribute('href').split('?')[0].replace('/surgery/case-', '/visit/')))]);
  for (const h of hrefs) { await p.goto(B + h, {waitUntil:'networkidle'}); await p.waitForTimeout(1200); if (await p.getByRole('button',{name:/^Start/}).count()) return h; }
  return null;
}
// Opens the first patient record whose tab shows sel (a dental tooth chart, a procedure sheet). Returns its href.
async function openPatient(p, tab, sel, want) {
  const hrefs = await p.$$eval('a[href^="/patients/pt"]', as => [...new Set(as.map(a => a.getAttribute('href').split('?')[0]))]);
  if (!hrefs.length) return null;
  const go = async h => { await p.goto(`${B}${h}?specialty=${SPEC}&tab=${tab}`, {waitUntil:'networkidle'}); await p.waitForTimeout(700); return (await p.locator(sel).count()) && (!want || want.test(await p.locator(sel).first().innerText())) ? h : null; };
  hrefs.sort((x, y) => +x.replace(/\D/g, '') - +y.replace(/\D/g, ''));  // record order: the sample procedures sit on the first adults
  for (const h of hrefs.slice(0, 40)) if (await go(h)) return h;
  return null;
}
// Dec 20: sort the inbox newest first, so a calm thread leads rather than the urgent call.
// Dec 21: the inbox's channel and sort pickers now sit in a View menu, so set the selects directly.
async function pickOpt(p, label) { await p.evaluate(label => { for (const s of document.querySelectorAll('select')) { const o = [...s.options].find(o => o.text.trim() === label); if (o) { const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, o.value); s.dispatchEvent(new Event('change', { bubbles: true })); return; } } }, label); await p.waitForTimeout(600); }
async function calm(p) { await pickOpt(p, 'Newest'); }
async function openThread(p, re) { const t = p.locator('.thr', { hasText: re }).first(); if (await t.count()) { await t.click(); await p.waitForTimeout(800); } }
// Dec 20 (Yaniv: "for each feature the dashboard should be highlighting what that feature is ... just create a border"):
// with HL=1, each home tab's screen gets a ring around the part the tab is about, and is saved as <screen>_hl.
// Dec 22 (Yaniv: "add animation to the scribe red bars"): the site moves the red bars and runs the clock over the
// picture, so the capture leaves both out and live.json records where they go, as fractions of the screen.
async function liveClock(p) {
  // The practice tools under the recorder are for trying the scribe out, so the picture leaves them out. The page sits
  // with the patient's name (or, on a phone, the recorder) at the top, and the conversation ends on a whole line.
  await p.evaluate(() => {
    const seg = document.querySelector('.recbar + .seg'); if (seg) seg.style.display = 'none';
    const top = innerWidth < 500 ? document.querySelector('.note-panel') : document.querySelector('.pt-head, .ws-page .card');
    document.querySelectorAll('.ws-page > a, .ws-page > .row > a').forEach(e => { if (/chart$/.test(e.textContent.trim())) e.style.visibility = 'hidden'; });
    if (top) scrollTo(0, scrollY + top.getBoundingClientRect().top - 76);
    const tr = document.querySelector('.transcript'); tr.scrollTop = 0; tr.style.maxHeight = 'none';
    const end = innerHeight - (innerWidth < 500 ? 84 : 20); let past = false;
    tr.querySelectorAll('.tline').forEach(e => { if (e.getBoundingClientRect().bottom > end) past = true; if (past) e.style.display = 'none'; });
    new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (n.style) n.style.display = 'none'; }))).observe(tr, { childList: true });
  });
  await p.evaluate(() => {
    const box = document.querySelector('.recbar.on'), w = box.querySelector('.wave'), t = box.querySelector('.nowrap');
    const f = r => ({ x: r.left / innerWidth, y: r.top / innerHeight, w: r.width / innerWidth, h: r.height / innerHeight });
    t.textContent = '1:24';
    const cs = getComputedStyle(t), g = document.createRange(); g.selectNodeContents(t);
    const r = w.getBoundingClientRect(), a = [...w.children].map(e => { const c = getComputedStyle(e); return { l: e.offsetLeft - w.offsetLeft, w: e.offsetWidth, h: e.offsetHeight, c: c.backgroundColor }; });
    window.__live = { wave: f(r), n: a.length, bar: a[0].w / r.width, tall: a[0].h / r.height, color: a[0].c, time: f(g.getBoundingClientRect()), fs: parseFloat(cs.fontSize) / innerWidth, dot: f(box.querySelector('.rec').getBoundingClientRect()) };
    w.style.visibility = 'hidden'; t.style.color = 'transparent';
  });
}
const HL = {
  rec: '.note-panel', overview: '.pt-head', calls: '.col.conv', thread: '.col.conv',
  schedule: { text: /^\+ ?Open 10:45/ },
};
// Dec 21 (Yaniv: "if the feature is the entire screenshot like this it doesn't make sense"): only a screen where the
// feature is one part of it gets a highlight. Video visits, claims, prescriptions and memberships fill their whole
// screen, so they have no entry here.
const highlight = (p, h) => p.evaluate(h => {
  let e = null;
  if (typeof h === 'string') e = document.querySelector(h);
  else if (h.text) { const re = new RegExp(h.text[0], h.text[1]); e = [...document.querySelectorAll('main *')].filter(x => re.test(x.textContent.trim()) && x.children.length < 3).pop(); }
  else if (h.board) { e = [...document.querySelectorAll('main *')].find(x => x.children.length < 3 && x.textContent.trim().startsWith(h.board)); while (e && e.getBoundingClientRect().width < 900) e = e.parentElement; }
  else if (h.at) { e = document.elementFromPoint(h.at[0], h.at[1]); while (e && e.parentElement && e.parentElement.getBoundingClientRect().width < 420) e = e.parentElement; }
  if (!e) return false;
  // Dec 21 (Yaniv: "make it a fine blue line that has a light go around it"): nothing is drawn into the capture. The
  // highlighted box is written to hl.json as fractions of the screen, and the website draws the line and its moving
  // light over the picture (devices.hl_ring), so the light can travel and the line stays crisp at any size.
  // Dec 21 (Yaniv: "should feel embedded into the site / picture not put on top"): the element's own edge and corner
  // radius, so the site can draw the highlight exactly on the card's border.
  const r = e.getBoundingClientRect(), rad = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0;
  window.__hl = { x: r.left / innerWidth, y: r.top / innerHeight, w: r.width / innerWidth, h: r.height / innerHeight, r: rad / innerWidth };
  // The blue line is the card's own border, drawn by the app in the capture; the site adds only the light that runs along it.
  e.style.outline = '2px solid #3D6BD6'; e.style.outlineOffset = '-1px';
  return true;
}, typeof h === 'string' ? h : !h.text ? h : { text: [h.text.source, h.text.flags] });
// Capture mode: the site says Arrow is live, so hide the prototype's demo labels (the Demo pill, "Demo AI" tags, the sample-data footer).
const hideDemo = p => p.evaluate(() => {
  document.querySelectorAll('.pv-bar, .pv-note, .demo-pill, .side .foot > span[title^="Prototype"], .side .foot > a[href="/settings"]').forEach(e => e.style.display = 'none');
  document.querySelectorAll('.pill').forEach(e => { if (/^(Demo AI|Sample answer|Sample|Sample data)$/.test(e.textContent.trim())) e.style.display = 'none'; });
  document.querySelectorAll('.tiny.muted').forEach(e => { if (/^Sample accounts\./.test(e.textContent.trim())) e.style.visibility = 'hidden'; if (/^Sample results\./.test(e.textContent.trim())) e.style.display = 'none'; });
  document.querySelectorAll('.tiny, .small, .muted').forEach(e => { if (/^(Sample data|Preview only)\b/.test(e.textContent.trim())) e.style.display = 'none'; });
  document.querySelectorAll('button').forEach(e => { if (/^Simulate /.test(e.textContent.trim())) e.style.display = 'none'; });
  document.querySelectorAll('p, .tiny, .small').forEach(e => { if (/^Simulated checkout\./.test(e.textContent.trim())) e.style.display = 'none'; });
});
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : null, kinds = process.argv[3];  // one screen or a comma list
(async () => {
  const b = await chromium.launch();
  for (const [k,[w,h,s]] of Object.entries(sizes)) {
    if (kinds ? !kinds.includes(k) : k === 'l') continue;
    const ctx = await b.newContext({ viewport:{width:w,height:h}, deviceScaleFactor:s, hasTouch: k==='m', isMobile: k==='m', colorScheme: DARK ? 'dark' : 'light' });
    // Draw the app in SF Pro, as a Mac or iPhone shows it (needs SF Pro installed where this runs; SF=0 turns it off).
    if (process.env.SF !== '0') await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.textContent = 'html,body,body :where(*):not(code):not(pre):not(kbd):not(.mono):not([class*="mono"]){font-family:"SF Pro","SF Pro Text",system-ui,sans-serif!important}';
      document.head.appendChild(s);
    }));
    const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date('2026-12-03T10:00:00'));  // the demo day is Dec 3; capture it mid-morning
    for (const [name,[path,act]] of Object.entries(shots)) {
      if (only && !only.includes(name)) continue;
      if (SKIP.includes(name)) continue;
      // Every shot starts from the untouched sample practice, so the counts beside the menu match from screen to screen.
      if (p.url().startsWith('http')) await p.evaluate(() => localStorage.clear()).catch(() => {});
      if (name==='surgery') await p.clock.setFixedTime(new Date('2026-12-03T10:20:00'));
      // The app now opens on the surgery center, so name the practice type every time: site shots stay on primary care unless SPEC says otherwise.
      const spec = path.includes('specialty=') ? '' : (path.includes('?')?'&':'?')+'specialty='+(SPEC||'surgery-center');  // Dec 18 (Yaniv: retake every screenshot): unnamed site shots come from the Riverbend ortho ASC demo
      try { await p.goto(B+path+spec,{waitUntil:'networkidle'}); await p.waitForTimeout(800); if (act) await act(p); await hideDemo(p);
        const hl = process.env.HL && HL[name]; if (hl && !(await highlight(p, hl))) console.log('no highlight', name);
        if (hl) { const f = `${OUT}/hl.json`, all = require('fs').existsSync(f) ? JSON.parse(require('fs').readFileSync(f)) : {}; all[name + '_hl'] = await p.evaluate(() => window.__hl); require('fs').writeFileSync(f, JSON.stringify(all, null, 1)); }
        { const lv = await p.evaluate(() => window.__live); if (lv) { const f = `${OUT}/live.json`, all = require('fs').existsSync(f) ? JSON.parse(require('fs').readFileSync(f)) : {}; all[`${name}${hl?'_hl':''}-${k}`] = lv; require('fs').writeFileSync(f, JSON.stringify(all, null, 1)); await p.evaluate(() => { window.__live = null; }); } }
        await p.screenshot({path:`${OUT}/${name}${hl?'_hl':''}${SPEC?'--'+SPEC:''}${DARK?'~dark':''}${k==='l'?'_l-h':'-'+k}.png`}); } catch(e){ console.log('err',name,k,e.message.slice(0,120)); }
    }
    await ctx.close();
  }
  await b.close();
})();
