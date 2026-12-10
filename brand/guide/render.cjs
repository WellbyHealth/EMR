// Print the brand guide to PDF (US Letter) and PNG (1700x2200). Run guide.py first.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const f = 'file://' + path.join(__dirname, 'arrow-brand-guide.html');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 1700 / 816 });
  await p.goto(f); await p.evaluate(() => document.fonts.ready);
  const over = await p.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  if (over > 0) console.warn('guide runs ' + over + 'px past one page');
  await p.screenshot({ path: path.join(__dirname, 'arrow-brand-guide.png') });
  await p.pdf({ path: path.join(__dirname, 'arrow-brand-guide.pdf'), width: '8.5in', height: '11in', printBackground: true });
  await b.close();
})();
