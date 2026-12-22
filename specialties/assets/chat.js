// On-site assistant: answers from the site's own content and books demos. No external AI service is called.
(() => {
  let KB = null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fab = document.createElement('button');
  fab.className = 'chat-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Ask Anna');
  fab.innerHTML = '<i>AI</i><span>Ask Anna</span>';
  const box = document.createElement('div');
  box.className = 'aichat'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Ask Anna');
  box.innerHTML = `<div class="chat-h"><i>AI</i><div><b>Ask Anna</b><small>Automated assistant · answers from our site</small></div><button class="chat-x" type="button" aria-label="Close chat">×</button></div>
<div class="chat-log" aria-live="polite"></div><div class="chat-q"></div>
<form class="chat-f"><input name="q" autocomplete="off" placeholder="Ask about features, pricing, switching…" aria-label="Your question"><button type="submit">Send</button></form>
<div class="chat-note">Please don't share patient information here.</div>`;
  document.body.append(fab, box);
  // Phones have no floating button: Ask Anna is a line at the end of the open menu instead (hidden bubble: mobile.css).
  const menuEnd = document.querySelector('.nav-end');
  if (menuEnd) {
    const ask = document.createElement('button'); ask.type = 'button'; ask.className = 'nav-ask'; ask.textContent = 'Ask Anna a question';
    ask.addEventListener('click', () => { const b = document.querySelector('.burger'); if (b && b.getAttribute('aria-expanded') === 'true') b.click(); fab.click(); });
    menuEnd.append(ask);
  }
  // On phones the round button would sit on top of the page's first call-to-action buttons, so it tucks away while they are on screen.
  const firstCta = document.querySelector('main .btn-row');
  if (firstCta && 'IntersectionObserver' in window) {
    const phone = matchMedia('(max-width: 600px)');
    new IntersectionObserver(([e]) => fab.classList.toggle('tuck', phone.matches && e.isIntersecting)).observe(firstCta);
  }
  const log = box.querySelector('.chat-log'), quick = box.querySelector('.chat-q'), form = box.querySelector('.chat-f'), input = form.q;
  const add = (who, html) => { const d = document.createElement('div'); d.className = 'cm ' + who; d.innerHTML = html; log.append(d); log.scrollTop = log.scrollHeight; return d; };
  const links = l => l && l.length ? `<div class="links">${l.map(([t, u]) => `<a href="${esc(u)}">${esc(t)}</a>`).join('')}</div>` : '';
  const setQuick = qs => { quick.innerHTML = qs.map(q => `<button type="button">${esc(q)}</button>`).join(''); };
  const load = async () => { if (!KB) { try { KB = await (await fetch('/assets/chat-kb.json')).json(); } catch { KB = { kb: [], spec: [] }; } } };
  let started = false;
  const open = async () => {
    box.hidden = false; fab.hidden = true; document.body.classList.add('chat-open');
    await load();
    if (!started) { started = true; add('bot', "Hi! I'm Anna, Arrow's AI assistant. I can answer questions about Arrow, from features and pricing to switching and security, or book you a live walkthrough. What would you like to know?"); setQuick(['How much does it cost?', 'Book a demo', 'How does switching work?', 'Is it HIPAA compliant?']); }
    setTimeout(() => input.focus(), 50);
  };
  const close = () => { box.hidden = true; fab.hidden = false; document.body.classList.remove('chat-open'); fab.focus(); };
  fab.addEventListener('click', open);
  box.querySelector('.chat-x').addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });
  quick.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.textContent); });
  form.addEventListener('submit', e => { e.preventDefault(); const q = input.value.trim(); if (q) { input.value = ''; ask(q); } });

  const leadForm = () => {
    const d = add('bot', `Great. Leave your details and pick a time on our calendar. Or <a href="/demo">use the booking page</a>.
<form class="chat-lead"><input name="name" placeholder="Your name" aria-label="Your name" autocomplete="name" required><input name="email" type="email" placeholder="Work email" aria-label="Work email" autocomplete="email" required><input name="practice" placeholder="Practice name" aria-label="Practice name"><button type="submit">Request a walkthrough</button></form>`);
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target, data = Object.fromEntries(new FormData(f));
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email || '')) { f.email.focus(); return; }
      f.querySelector('button').disabled = true;
      try { const r = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, type: 'chat-demo', ...(window.ARIYA_ATTR ? window.ARIYA_ATTR() : {}) }) }); if (!r.ok) throw 0;
        if (window.arrowLead) arrowLead('chat', { ...data, type: 'chat-demo' });
        f.outerHTML = `<p><b>Thanks, ${esc(data.name || 'there')}!</b> <a href="https://calendar.app.google/VtLWgHyG8BKoxRLBA" target="_blank" rel="noopener">Pick a time on our calendar</a>, and Google Calendar sends you the invite.</p>`;
      } catch { f.querySelector('button').disabled = false; add('bot', 'Something went wrong sending that. You can also book on the <a href="/demo">demo page</a>.'); }
    });
    setQuick(['What does it replace?', 'Book a demo']);
  };

  const score = (q, keys) => keys.reduce((s, k) => s + (q.includes(k) ? k.length : 0), 0);
  const ask = async q => {
    await load();
    add('me', esc(q)); quick.innerHTML = '';
    const t = add('bot typing', '…');
    await new Promise(r => setTimeout(r, 350));
    t.remove();
    const s = q.toLowerCase();
    if (/\b(book|schedule|demo|walkthrough|talk|sales|call me)\b/.test(s) && !/(schedul(ing|er) (feature|agent)|book(ing)? (api|agent))/.test(s)) { return leadForm(); }
    const sp = KB.spec.map(x => [score(s, x.k), x]).sort((a, b) => b[0] - a[0])[0];
    const best = KB.kb.map(x => [score(s, x.k), x]).sort((a, b) => b[0] - a[0])[0];
    if (sp && sp[0] >= 5 && (!best || sp[0] >= best[0])) { add('bot', `Yes, Arrow supports ${esc(sp[1].n.toLowerCase())}. ${esc(sp[1].h)}` + links([[sp[1].n, sp[1].u], ['Book a demo', '/demo']])); setQuick(['Book a demo', 'How much does it cost?']); return; }
    if (best && best[0] > 0) { add('bot', esc(best[1].a) + links(best[1].l)); setQuick(['Book a demo', 'What does it replace?']); return; }
    add('bot', "I'm not sure about that one, and I'd rather not guess. A product expert can answer it on a live walkthrough." + links([['Book a demo', '/demo'], ['Browse the platform', '/platform']]));
    setQuick(['Book a demo', 'How much does it cost?', 'What does it replace?']);
  };
})();
