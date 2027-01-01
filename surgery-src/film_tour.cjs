// Films /tour?film into the frames of the surgery center video (tour.py). Build with ARROW_FILM=1 python3 surgery-src/build.py, serve surgery/ on :8811, then run four workers:
//   for i in 0 1 2 3; do node surgery-src/film_tour.cjs $i 4 & done
// and encode frames/%05d.jpg at 30 fps with the voice mix (see tour.py for the voice timings).
const { chromium } = require('playwright');
const [w, n] = process.argv.slice(2).map(Number);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2 });
  await p.route(/googletagmanager|google-analytics|\/api\/ph/, r => r.abort());
  await p.goto('http://localhost:8811/tour/?film', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const dur = await p.evaluate(() => window.__dur);
  const N = Math.ceil(dur * 30);
  for (let i = w; i < N; i += n) {
    await p.evaluate(t => window.__seek(t), i / 30);
    await p.screenshot({ path: `frames/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  await b.close();
})();
