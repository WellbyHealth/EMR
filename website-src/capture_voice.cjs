// The four pictures on the AI receptionist page: single panels cut from the app (Maple Family Health), at 3x.
// node website-src/capture_voice.cjs, with the app on :3100. Writes website/img/app/voice-*.webp through Pillow.
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), path = require('path');
const B = 'http://localhost:3100', OUT = path.join(__dirname, '..', 'website', 'img', 'app');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 3 });
  const p = await c.newPage(); await p.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
  const open = async u => { await p.goto(B + u, { waitUntil: 'networkidle' }); await p.waitForTimeout(900); await p.addStyleTag({ content: '.top,.now,.now-line,.cal .now{visibility:hidden!important}html,body,body :where(*):not(code):not(.mono){font-family:"SF Pro","SF Pro Text",system-ui,sans-serif!important}' }); };
  const save = async (name, widths, clip) => {
    await p.screenshot({ path: `/tmp/${name}.png`, clip });
    execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\ni=Image.open('/tmp/${name}.png').convert('RGB')\nfor w in (${widths}): i.resize((w,round(i.height*w/i.width)),Image.LANCZOS).save('${OUT}/${name}-%d.webp'%w,quality=88,method=5)\nprint('${name}',i.size)`], { stdio: 'inherit' });
  };
  const box = async l => { await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(200); return l.boundingBox(); };
  await open('/schedule?specialty=primary-care&tab=agents');
  const tab = p.getByRole('button', { name: 'Booking agents' }).first(); if (await tab.count()) { await tab.click(); await p.waitForTimeout(500); }
  await save('voice-agent', '900,600', await box(p.locator('.card', { hasText: 'Calls answered this week' }).last()));
  const src = p.locator('.card', { hasText: 'Where bookings come from' }).last();
  if (!(await src.count())) await open('/crm?tab=campaigns&specialty=primary-care');
  await save('voice-sources', '900,600', await box(src));
  await open('/schedule?specialty=primary-care');
  const cal = await p.locator('.cal, .cal-wrap, .sched').first().boundingBox();
  const third = await p.evaluate(() => { const a = [...document.querySelectorAll('main *')].filter(e => /^Jess Moreno/.test(e.textContent.trim())).map(e => e.getBoundingClientRect().left); return Math.min(...a); });
  await save('voice-sched', '1200,700', { x: cal.x, y: cal.y, width: third - cal.x - 14, height: (third - cal.x - 14) * .7 });
  await open('/inbox?specialty=primary-care');
  await p.locator('.thr', { hasText: /chest tightness/ }).first().click(); await p.waitForTimeout(700);
  const cv = await p.locator('.conv').first().boundingBox();
  await save('voice-urgent', '1200,700', { x: cv.x, y: cv.y, width: cv.width, height: cv.width * .65 });
  await b.close();
})();
