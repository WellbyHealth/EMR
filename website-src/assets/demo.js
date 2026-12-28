(() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PRESETS = {
    'primary-care': { name: 'Primary care', practice: 'Maple Family Health', logo: 'maple-family-health', dr: 'Dr. Lee',
      patients: [['Maya Patel', '42 · Annual wellness'], ['Dan Ruiz', '67 · Diabetes follow-up'], ['Kim Lau', '29 · Sick visit'], ['Tom Owens', '55 · Hypertension']],
      transcript: ['How have you been feeling since the last visit?', 'Mostly good, a bit tired in the afternoons.', 'Any chest pain or shortness of breath?', 'No, none.', "Let's check a CBC and thyroid panel today."],
      note: [['Subjective', 'Afternoon fatigue x 3 weeks. Denies chest pain, SOB.'], ['Assessment', 'Fatigue, unspecified (R53.83). Annual exam.'], ['Plan', 'CBC, TSH today. Follow up by secure message in 2 weeks.']], codes: ['99396', '99214-25', 'R53.83'],
      protocol: ['Energy reset', [['Vitamin D3 5,000 IU', 24], ['Magnesium glycinate', 31], ['B-complex', 22]]] },
    'functional-medicine': { name: 'Functional medicine', practice: 'Root Integrative Health', logo: 'root-integrative-health', dr: 'Dr. Shah',
      patients: [['Ana Gomez', '38 · Gut health program'], ['Ben Carter', '51 · Hormone panel review'], ['Ivy Chen', '33 · Fatigue workup'], ['Raj Mehta', '46 · Membership check-in']],
      transcript: ['How has the elimination diet gone?', 'Bloating is better, energy still low.', "Your ferritin came back low. Let's add iron and recheck in 8 weeks.", 'Can I order everything through you?', 'Yes, I will send the protocol to your phone.'],
      note: [['Subjective', 'Bloating improved on elimination diet; persistent low energy.'], ['Assessment', 'Low ferritin. IBS-like symptoms improving.'], ['Plan', 'Iron bisglycinate, probiotic. Recheck ferritin 8 weeks. Superbill issued.']], codes: ['Superbill', 'D50.9', 'K58.9'],
      protocol: ['Gut and iron reset', [['Iron bisglycinate', 26], ['Spore probiotic', 58], ['L-glutamine powder', 42]]] },
    'dermatology': { name: 'Dermatology', practice: 'Clearview Dermatology', logo: 'clearview-dermatology', dr: 'Dr. Ortiz',
      patients: [['Lena Brooks', '34 · Acne follow-up'], ['Sam Kim', '61 · Skin check'], ['Rosa Diaz', '45 · Botox consult'], ['Jon Grant', '28 · Eczema']],
      transcript: ['How is the skin responding to the tretinoin?', 'Less breakouts, but my cheeks are dry.', "Let's lower to every other night and add a ceramide moisturizer.", 'Can I buy that here?', "Yes, I'll add it to your order."],
      note: [['Subjective', 'Acne improved on tretinoin 0.05%; cheek dryness.'], ['Assessment', 'Acne vulgaris, improving (L70.0). Irritant dermatitis.'], ['Plan', 'Tretinoin every other night. Ceramide moisturizer. Follow up 8 weeks.']], codes: ['99213', 'L70.0'],
      protocol: ['Acne maintenance', [['Ceramide moisturizer', 28], ['Gentle cleanser', 18], ['Mineral SPF 46', 39]]] },
    'med-spa': { name: 'Med spa', practice: 'Lumen Aesthetics', logo: 'lumen-aesthetics', dr: 'Nurse Kayla',
      patients: [['Rosa Diaz', 'Member · Neurotoxin'], ['Mia Ford', 'Package · Microneedling 2/3'], ['Ella Stone', 'New · Filler consult'], ['Nina Park', 'Member · HydraFacial']],
      transcript: ['Same areas as last time?', 'Yes, forehead and crow\'s feet.', "We'll do 20 units forehead, 12 each side.", 'Can I use my membership credit?', 'Yes, it covers today in full.'],
      note: [['Treatment', 'Neurotoxin: forehead 20u, lateral canthal 12u each side. Lot #A4821.'], ['Consent', 'Signed. Before photos captured.'], ['Plan', 'Follow up 2 weeks. Membership credit applied.']], codes: ['44 units', 'Lot A4821'],
      protocol: ['Post-treatment kit', [['Growth factor serum', 89], ['Hydrating mask (5)', 45], ['Tinted SPF', 52]]] },
    'veterinary': { name: 'Veterinary', practice: 'Oak Street Animal Clinic', logo: 'oak-street-animal-clinic', dr: 'Dr. Reyes',
      patients: [['Biscuit (dog)', 'Owner: J. Alvarez · Wellness'], ['Luna (cat)', 'Owner: M. Chen · Dental'], ['Max (dog)', 'Owner: R. Okafor · Limping'], ['Pepper (cat)', 'Owner: S. Kim · Vaccines']],
      transcript: ['How has Biscuit been eating?', 'Great, but he scratches his ears a lot.', "Ears look inflamed. I'll prescribe drops and run a cytology.", 'Is he due for vaccines?', 'Yes, rabies and DHPP today.'],
      note: [['Subjective', 'Ear scratching x 1 week. Eating well.'], ['Assessment', 'Otitis externa, bilateral. Wellness exam normal.'], ['Plan', 'Otic drops BID x 10 days. Cytology. Rabies, DHPP given.']], codes: ['Wellness exam', 'Cytology', 'Vaccines x2'],
      protocol: ['Home care', [['Otic cleanser', 19], ['Joint chews (60)', 34], ['Flea and tick (3 mo)', 58]]] }
  };
  const app = document.getElementById('app'), sel = document.getElementById('dspec');
  if (!app) return;
  sel.innerHTML = Object.entries(PRESETS).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join('');
  const NAV = [['today', 'Today'], ['patients', 'Patient timeline'], ['scribe', 'AI scribe'], ['claims', 'Claims and payments'], ['inbox', 'Inbox', 3], ['dispense', 'Dispensary'], ['spend', 'Bills and spend', 1], ['ask', 'Ask Anna']];
  let P, view = 'today', st;
  const fresh = () => ({
    pat: 0,
    claims: [['J. Alvarez', 'BCBS', 212, 'g', 'Paid'], ['M. Chen', 'Aetna', 148, 'b', 'Submitted'], ['R. Okafor', 'UHC', 96, 'y', 'Needs info'], ['L. Brooks', 'Cigna', 310, 'r', 'Denied']],
    threads: [[P.patients[0][0], 'SMS', [['in', 'When are my results back?']]], [P.patients[1][0], 'Voicemail', [['in', 'Calling to move my Thursday visit.']]], [P.patients[2][0], 'Link', [['in', 'Can I get a receipt for my last visit?']]]],
    th: 0, bills: [['Henry Schein', 'Supplies', 1284.10, 'Approve'], ['LabCorp', 'Lab services', 642, 'Scheduled'], ['Office lease', 'Rent', 6500, 'Autopay']],
    ordered: false, scribed: false, collected: 14820,
    timeline: [['i-ai', 'AI', 'Visit note signed', 'Drafted by scribe', '9:42'], ['i-msg', 'SMS', '"Thanks! When are my labs back?"', 'Answered by front desk', '10:05'], ['i-claim', 'CL', 'Claim submitted', 'Scrubbed, no errors', '10:06'], ['i-pay', '$', 'Copay paid · $40.00', 'Text-to-pay', '10:11']]
  });
  const toast = m => { let t = app.querySelector('.toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); };
  const money = n => '$' + n.toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const shell = () => {
    app.innerHTML = `<nav class="side" aria-label="Demo app"><div class="logo" style="display:flex;align-items:center;gap:8px"><svg class="mk" viewBox="0 0 64 64" width="24" height="24" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="15" fill="#5B7BF0"/><path fill="#fff" d="M32 13.5L46.2 49.5L32 43.1L17.8 49.5Z"/></svg>Arrow</div>${NAV.map(([k, l, c]) => `<button type="button" data-v="${k}" aria-current="${k === view}">${esc(l)}${c ? `<span class="ct">${c}</span>` : ''}</button>`).join('')}<div class="pr">${esc(P.practice)}<br>Sample data</div></nav><div class="main" id="main"></div><div class="toast" role="status"></div>`;
    app.querySelector('.side').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); });
    render();
  };
  const go = v => { view = v; app.querySelectorAll('.side [data-v]').forEach(b => b.setAttribute('aria-current', b.dataset.v === v)); render(); if (matchMedia('(max-width:900px)').matches) { const b = app.querySelector(`.side [data-v="${v}"]`); if (b) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); const top = app.getBoundingClientRect().top; if (top < 0) window.scrollBy({ top: top - 80, behavior: 'smooth' }); } };
  const ini = n => n.split(' ').map(w => w[0]).join('').slice(0, 2);
  const V = {
    today: () => `<h2>Good morning, ${esc(P.dr)}</h2><p class="sub sub-pr"><img class="pmk" src="/img/practices/${P.logo}.svg" alt="" width="20" height="20">${esc(P.practice)} · everything under one roof</p>
<div class="kpis"><div class="kpi"><span>Visits today</span><b>18</b></div><div class="kpi"><span>Booked by AI agents</span><b>6</b></div><div class="kpi"><span>Collected today</span><b>${money(st.collected)}</b></div><div class="kpi"><span>Claims at risk</span><b>${st.claims.filter(c => c[3] === 'r' || c[3] === 'y').length}</b></div></div>
<div class="cols"><div class="card"><h3>Schedule<span class="pill g">Fully booked</span></h3>${P.patients.map((p, i) => `<button class="rowi" data-pat="${i}"><div class="av">${esc(ini(p[0]))}</div><div><b>${['9:00', '9:30', '10:00', '10:30'][i]} · ${esc(p[0])}</b><small>${esc(p[1])}${i === 2 ? ' · booked by patient\'s AI assistant' : i === 1 ? ' · moved by Arrow voice agent' : ''}</small></div></button>`).join('')}</div>
<div class="card"><h3>Daily briefing<span class="pill t">AI</span></h3><div class="ui-b" style="display:grid;gap:10px"><p>1. <b>2 claims</b> need attention before end of day.</p><p>2. <b>4 patients</b> owe over $200 and visit this week.</p><p>3. <b>1 bill</b> waiting for your approval.</p><p>4. A <b>2:30 pm</b> cancellation was filled from the waitlist.</p><button class="sbtn p" data-go="ask">Ask Anna about it</button></div></div></div>`,
    patients: () => { const p = P.patients[st.pat]; return `<h2>${esc(p[0])}</h2><p class="sub">${esc(p[1])} · one timeline for notes, messages, claims, orders and payments</p>
<div class="cols"><div class="card"><h3>Timeline<span class="pill t">Balance $0</span></h3><ul class="tl">${st.timeline.map(t => `<li><span class="ic ${t[0]}">${t[1]}</span><div><b>${esc(t[2])}</b><small>${esc(t[3])}</small></div><time>${t[4]}</time></li>`).join('')}</ul></div>
<div class="card"><h3>Patients</h3>${P.patients.map((x, i) => `<button class="rowi" data-pat="${i}" aria-current="${i === st.pat}"><div class="av">${esc(ini(x[0]))}</div><div><b>${esc(x[0])}</b><small>${esc(x[1])}</small></div></button>`).join('')}<div class="ui-b" style="display:flex;gap:8px;flex-wrap:wrap"><button class="sbtn p" data-go="scribe">Start visit</button><button class="sbtn" data-go="dispense">Send protocol</button></div></div></div>`; },
    scribe: () => `<h2>AI scribe</h2><p class="sub">${esc(P.patients[st.pat][0])} · press record and watch the note write itself</p>
<div class="cols"><div class="card"><h3>Conversation<span id="rec" class="pill ${st.scribed ? 'g' : 'y'}">${st.scribed ? 'Done' : 'Ready'}</span></h3><div class="tx" id="tx">${st.scribed ? P.transcript.map((l, i) => `<div class="bub ${i % 2 ? 'me' : 'ai'}">${esc(l)}</div>`).join('') : '<p class="muted">Recording starts with patient consent.</p>'}</div><div class="compose"><button class="sbtn c" id="recbtn" ${st.scribed ? 'disabled' : ''}>● Record visit</button></div></div>
<div class="card"><h3>Draft note</h3><div class="ui-b soap" id="note">${st.scribed ? noteHtml() : '<p class="muted">The note appears here as you talk.</p>'}</div></div></div>`,
    claims: () => `<h2>Claims and payments</h2><p class="sub">Built from the visit note. Fix and resubmit in one click.</p>
<div class="kpis"><div class="kpi"><span>Collected today</span><b>${money(st.collected)}</b></div><div class="kpi"><span>Clean claim rate</span><b>97.8%</b></div><div class="kpi"><span>Days in A/R</span><b>18</b></div><div class="kpi"><span>Patient balances</span><b>${money(1382)}</b></div></div>
<div class="card"><table class="tbl" role="presentation"><thead><tr><th>Patient</th><th>Payer</th><th style="text-align:right">Amount</th><th>Status</th><th></th></tr></thead><tbody>${st.claims.map((c, i) => `<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td><td class="n">${money(c[2])}</td><td><span class="pill ${c[3]}">${esc(c[4])}</span></td><td>${c[3] === 'r' ? `<button class="sbtn" data-appeal="${i}">Send AI appeal</button>` : c[3] === 'y' ? `<button class="sbtn" data-fix="${i}">Auto-fix</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
<div class="ui-b"><button class="sbtn p" id="textpay">Text payment links to 4 patients</button></div>`,
    inbox: () => { const t = st.threads[st.th]; return `<h2>Unified inbox</h2><p class="sub">Text, email, calls, voicemail, secure messages and notes in one place</p>
<div class="cols"><div class="card"><h3>Conversations</h3>${st.threads.map((x, i) => `<button class="rowi" data-th="${i}" aria-current="${i === st.th}"><div class="av p">${esc(ini(x[0]))}</div><div><b>${esc(x[0])}</b> <span class="pill t">${x[1]}</span><small>${esc(x[2][x[2].length - 1][1])}</small></div></button>`).join('')}</div>
<div class="card"><h3>${esc(t[0])}<span class="pill t">${t[1]}</span></h3><div class="tx">${t[2].map(m => `<div class="bub ${m[0] === 'in' ? 'ai' : 'me'}">${esc(m[1])}</div>`).join('')}</div><div class="compose"><input id="msg" aria-label="Reply" placeholder="Reply…"><button class="sbtn p" id="send">Send</button><button class="sbtn" id="draft">AI draft</button></div></div></div>`; },
    dispense: () => { const [nm, items] = P.protocol, tot = items.reduce((a, b) => a + b[1], 0); return `<h2>Dispensary</h2><p class="sub">Prescribe, recommend and sell from the chart. Ships direct to the patient.</p>
<div class="cols"><div class="card"><h3>Protocol · ${esc(nm)}<span class="pill ${st.ordered ? 'g' : 'b'}">${st.ordered ? 'Ordered' : 'Draft'}</span></h3><table class="tbl" role="presentation"><tbody>${items.map(i => `<tr><td>${esc(i[0])}</td><td class="n">${money(i[1])}</td></tr>`).join('')}<tr><td><b>Total</b></td><td class="n"><b>${money(tot)}</b></td></tr></tbody></table><div class="ui-b" style="display:flex;gap:8px;flex-wrap:wrap"><button class="sbtn p" id="sendproto" ${st.ordered ? 'disabled' : ''}>Send to ${esc(P.patients[st.pat][0].split(' ')[0])}</button><label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" checked> Auto-ship every 60 days</label></div></div>
<div class="card"><h3>E-prescribing</h3><div class="ui-b" style="display:grid;gap:10px"><p>Write prescriptions with interaction checks. Sending to pharmacies over Surescripts, and EPCS, are coming soon.</p><p class="muted" style="display:flex;align-items:center;gap:7px">Pharmacy on file: <img src="/img/integrations/cvs.png" alt="" width="18" height="18" style="border-radius:4px;box-shadow:0 0 0 .5px rgba(0,0,0,.14)">CVS #4821</p><button class="sbtn" id="erx">Send sample prescription</button></div></div></div>`; },
    spend: () => `<h2>Bills and spend</h2><p class="sub">Pay vendors from the same place you get paid</p>
<div class="kpis"><div class="kpi"><span>Cash on hand</span><b>$84,210</b></div><div class="kpi"><span>Bills due this week</span><b>${money(st.bills.reduce((a, b) => a + (b[3] === 'Approve' ? b[2] : 0), 0))}</b></div><div class="kpi"><span>Card spend MTD</span><b>$6,412</b></div><div class="kpi"><span>Margin MTD</span><b>31%</b></div></div>
<div class="card"><table class="tbl" role="presentation"><tbody>${st.bills.map((b, i) => `<tr><td>${esc(b[0])}<div class="muted" style="font-size:11px">${esc(b[1])}</div></td><td class="n">${money(b[2])}</td><td>${b[3] === 'Approve' ? `<button class="sbtn p" data-bill="${i}">Approve and pay</button>` : `<span class="pill g">${esc(b[3])}</span>`}</td></tr>`).join('')}</tbody></table></div>`,
    ask: () => `<h2>Ask Anna</h2><p class="sub">One AI across the chart, the schedule and the money</p><div class="qs">${QS.map((q, i) => `<button class="chip" data-q="${i}">${esc(q[0])}</button>`).join('')}</div><div class="card"><div class="chat" id="chat"><div class="bub ai">Hi ${esc(P.dr)}. Ask me anything about ${esc(P.practice)}.</div></div><div class="compose"><input id="askin" aria-label="Question" placeholder="Ask a question…"><button class="sbtn p" id="askgo">Ask</button></div></div>`
  };
  const QS = [
    ['Who owes over $200 and visits this week?', '<b>4 patients, $1,382 total.</b> L. Brooks $480 (Tue), R. Okafor $356 (Wed), J. Diaz $312 (Thu), A. Grant $234 (Fri). Want me to text each a payment link?'],
    ['How did revenue compare to last month?', '<b>Up 12%.</b> $186,400 this month vs. $166,300. Patient payments grew fastest (+21%) after text-to-pay was turned on.'],
    ['Which patients are overdue for a follow-up?', '<b>37 patients</b> have no visit booked past their recall date. I can send a re-engagement text with a booking link. Want me to?'],
    ['Where can we cut spend?', 'Supplies are at <b>72% of budget</b> with 9 days left. Two vendors charge 14% more for the same gloves; switching saves about <b>$310/month</b>.']
  ];
  const noteHtml = () => P.note.map(n => `<div class="soap-h">${esc(n[0])}</div><p>${esc(n[1])}</p>`).join('') + `<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">${P.codes.map(c => `<span class="pill b">${esc(c)}</span>`).join('')}<span class="pill g">Orders queued</span></div><div style="margin-top:12px"><button class="sbtn p" id="sign">Sign and send claim</button></div>`;
  const render = () => { const m = document.getElementById('main'); m.innerHTML = V[view](); m.scrollTop = 0; };
  app.addEventListener('click', e => {
    const t = e.target;
    const g = t.closest('[data-go]'); if (g) return go(g.dataset.go);
    const pp = t.closest('[data-pat]'); if (pp) { st.pat = +pp.dataset.pat; return go('patients'); }
    if (t.id === 'recbtn') return record();
    if (t.id === 'sign') { st.claims.unshift([P.patients[st.pat][0], 'Aetna', 186, 'b', 'Submitted']); st.timeline.push(['i-claim', 'CL', 'Claim built from note', P.codes.join(', '), 'now']); toast('Note signed. Claim submitted from the note.'); return go('claims'); }
    const ap = t.closest('[data-appeal]'); if (ap) { st.claims[+ap.dataset.appeal].splice(3, 2, 'b', 'Appeal sent'); toast('Appeal drafted from the chart and sent.'); return render(); }
    const fx = t.closest('[data-fix]'); if (fx) { st.claims[+fx.dataset.fix].splice(3, 2, 'b', 'Resubmitted'); toast('Missing modifier added. Claim resubmitted.'); return render(); }
    if (t.id === 'textpay') { st.collected += 480; toast('4 payment links sent. L. Brooks already paid $480.'); return render(); }
    const th = t.closest('[data-th]'); if (th) { st.th = +th.dataset.th; return render(); }
    if (t.id === 'draft') { const i = document.getElementById('msg'); i.value = ['Your results are in and look normal. Dr. ' + P.dr.split(' ').pop() + ' left you a note. Tap the secure link to read it.', "No problem. I've moved you to Friday at 10:30. Reply YES to confirm.", "Here's your receipt: it's in your portal under Billing."][st.th] || 'Thanks for reaching out!'; return; }
    if (t.id === 'send') { const i = document.getElementById('msg'); if (!i.value.trim()) return; st.threads[st.th][2].push(['out', i.value.trim()]); toast('Sent by ' + st.threads[st.th][1] + '. Logged on the patient timeline.'); return render(); }
    if (t.id === 'sendproto') { st.ordered = true; st.timeline.push(['i-rx', 'RX', P.protocol[0] + ' protocol sent', 'Patient ordered by text', 'now']); toast('Protocol sent. Patient checked out by text.'); return render(); }
    if (t.id === 'erx') return toast('Prescription sent to CVS #4821. Interaction check passed.');
    const bl = t.closest('[data-bill]'); if (bl) { st.bills[+bl.dataset.bill][3] = 'Paid'; toast('Bill approved and paid from your operating account.'); return render(); }
    const q = t.closest('[data-q]'); if (q) return ask(QS[+q.dataset.q][0], QS[+q.dataset.q][1]);
    if (t.id === 'askgo') { const i = document.getElementById('askin'); if (i.value.trim()) ask(i.value.trim(), 'In the full product I answer from your live data. In this demo, try one of the suggested questions above.'); }
  });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'askin') document.getElementById('askgo').click(); if (e.key === 'Enter' && e.target.id === 'msg') document.getElementById('send').click(); });
  const ask = (q, a) => { const c = document.getElementById('chat'); c.insertAdjacentHTML('beforeend', `<div class="bub me">${esc(q)}</div><div class="bub ai typing">Thinking</div>`); setTimeout(() => { const l = c.querySelector('.typing'); if (l) { l.classList.remove('typing'); l.innerHTML = a; } }, 700); };
  const record = () => {
    const tx = document.getElementById('tx'), note = document.getElementById('note'), btn = document.getElementById('recbtn'), rec = document.getElementById('rec');
    btn.disabled = true; rec.className = 'pill r'; rec.innerHTML = 'Recording'; tx.innerHTML = ''; note.innerHTML = '';
    let i = 0;
    const step = () => {
      if (view !== 'scribe') return;
      if (i < P.transcript.length) {
        tx.insertAdjacentHTML('beforeend', `<div class="bub ${i % 2 ? 'me' : 'ai'}">${esc(P.transcript[i])}</div>`);
        if (i >= 1 && P.note[i - 1]) note.insertAdjacentHTML('beforeend', `<div class="soap-h">${esc(P.note[i - 1][0])}</div><p>${esc(P.note[i - 1][1])}</p>`);
        i++; setTimeout(step, 900);
      } else { st.scribed = true; note.innerHTML = noteHtml(); rec.className = 'pill g'; rec.textContent = 'Done'; toast('Note drafted, codes suggested, orders queued.'); }
    };
    step();
  };
  // tour
  const TOUR = [['today', 'Your day, under one roof', 'Schedule, collections and an AI briefing. Some visits were booked overnight by AI agents.'], ['scribe', 'The scribe writes the note', 'Press Record visit and watch the note and codes appear.'], ['claims', 'Claims from the note', 'Fix a claim or send an AI appeal in one click.'], ['inbox', 'One inbox', 'Every text, call and portal message, threaded per patient. Try AI draft.'], ['dispense', 'E-prescribing and supplements', 'Send a supplement protocol. The patient checks out by text.'], ['spend', 'Run the business', 'Approve vendor bills from the same platform.'], ['ask', 'Ask Anna anything', 'One AI that sees the chart and the money.']];
  let tk = -1, tip = null;
  const tour = k => {
    tk = k; if (tip) tip.remove(); app.querySelectorAll('.glow').forEach(x => x.classList.remove('glow'));
    if (k < 0 || k >= TOUR.length) { tk = -1; return; }
    const [v, h, b] = TOUR[k]; go(v);
    const btn = app.querySelector(`.side [data-v="${v}"]`); btn.classList.add('glow');
    tip = document.createElement('div'); tip.className = 'tour'; tip.setAttribute('role', 'dialog');
    tip.innerHTML = `<b>${esc(h)}</b>${esc(b)}<div class="tb"><button class="sk" type="button">End tour</button><span class="small">${k + 1}/${TOUR.length}</span><button class="nx" type="button">${k === TOUR.length - 1 ? 'Book a demo' : 'Next'}</button></div>`;
    app.appendChild(tip);
    const r = btn.getBoundingClientRect(), a = app.getBoundingClientRect(), narrow = innerWidth < 900;
    tip.style.left = (narrow ? 12 : r.right - a.left + 12) + 'px';
    tip.style.top = (narrow ? r.bottom - a.top + 10 : Math.min(r.top - a.top, a.height - 190)) + 'px';
    tip.querySelector('.sk').onclick = () => tour(-1);
    tip.querySelector('.nx').onclick = () => { if (k === TOUR.length - 1) location.href = '/demo'; else tour(k + 1); };
  };
  document.getElementById('tourbtn').addEventListener('click', () => tour(0));
  const load = k => { P = PRESETS[k]; st = fresh(); view = 'today'; shell(); };
  sel.addEventListener('change', () => { load(sel.value); toast('Switched to a ' + P.name.toLowerCase() + ' practice.'); });
  load('primary-care');
})();
