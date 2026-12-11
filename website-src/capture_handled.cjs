const { chromium } = require('playwright');
// "Admin work, handled end to end" (home page, Dec 11, Yaniv). One real Billing and claims screen with a claim open:
// the prior auth Arrow drafted is sent, approved and attached, and the claim is ready to submit. Captured at 2x from the
// running app, then cut by capture_handled.py into the calm, cropped product shot the section shows.
// Usage: run the app (cd app && ARIYA_AI=off npm run build && PORT=3100 npm start), then
//   node website-src/capture_handled.cjs   and   python3 website-src/capture_handled.py
const B = process.env.ARIYA_APP || 'http://localhost:3100';
const OUT = '/tmp/ariya-cap';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await p.goto(B + '/rcm?specialty=primary-care', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /^Prior auth$/ }).first().click(); await p.waitForTimeout(600);
  await p.locator('tbody tr', { hasText: process.env.WHO || 'Heather Ruiz' }).first().click(); await p.waitForTimeout(1200);
  await p.getByRole('button', { name: /Submit prior auth/ }).first().click(); await p.waitForTimeout(6000); // let the toast go
  await p.evaluate(() => document.querySelectorAll('[role=status], .toast').forEach(e => e.style.display = 'none'));
  await p.mouse.move(0, 899);
  await p.screenshot({ path: OUT + '/handled.png' });
  await b.close();
})();
