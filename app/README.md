# ARIYA app (prototype)

The working ARIYA platform prototype: one app for the whole practice. Runs entirely on fictional sample data that is generated in the browser and saved to local storage. No real patient data.

## Modules
- **Today**: schedule, collections, tasks, and what the AI agents did
- **Patients / EMR**: unified timeline, chart, notes, and the **ambient AI scribe** (`/visit/[id]`), which drafts the note, codes it, and on sign creates the claim or charge, Rx, product recommendations, and the portal summary
- **Inbox**: text, email, calls, voicemail, portal, web chat, and internal notes per patient, with AI-drafted replies
- **Send records** (on the patient chart): emails a patient the copy of their records they asked for. The email holds a link and no health details; the patient enters a code texted to the phone on the chart, reads the records and saves a PDF. Links last 7 days, staff can turn one off, and every send and open is in the activity log. Private psychotherapy notes and unsigned notes are never included. An ordinary email with a PDF is there for patients who ask for it, once staff record that they accept the risk. The email, the text and the attachment are simulated (`src/lib/records.ts`)
- **Schedule**: provider calendar, booking, the **front desk** worklist (`?tab=desk`: insurance, auth, forms, what's due, card on file, balance and patient app for every visit that day, with the fix next to each; `src/lib/frontdesk.ts`), the AI chat booking agent, and a simulated partner booking API
- **Billing & RCM** (insurance practices): eligibility, prior auth, scrubbed claims, denials with AI fixes and appeal letters, ERA posting. **Payments** (cash and vet): card on file, memberships, balances, text-to-pay
- **Growth & CRM**: text and email campaigns (win-back, recall, new service, review request, seasonal) built on smart audiences from the chart, schedule and payments; AI-written copy; send now, schedule, or keep always on; consent, STOP and unsubscribe opt-outs, quiet hours and a 14-day frequency cap enforced; results down to the visits booked and revenue. Sending is simulated until a texting and email provider is connected (`src/lib/campaigns.ts`)
- **Rx & dispensary**: e-prescribing with safety checks, product recommendations, autoship
- **Finance**: bank accounts, payroll from the payroll provider, card spend from card programs, bills (AP) with PO matching, purchasing, and a P&L with payroll and cards broken out
- **Physician payouts** (surgical groups; sample: Spine and orthopedic surgery): per-physician contracts and 14 formulas, pooled primary/assistant and IDR splits, salary draw with carry-forward, expenses owed back, the surgery / anesthesia / ASC facility split, month close with sign-offs, statements with an audit trail, and CSV, Excel and 835 imports so it runs beside another EMR. Code: `src/lib/payouts.ts`, `src/app/payouts`
- **Ask ARIYA** (⌘J): chat over all practice data
- **Integrations**: what is simulated today and what each piece needs to go live

Switch practice type (primary care, dermatology, med spa, functional medicine, veterinary) from the sidebar.

## AI
`src/app/api/ai/route.ts` calls Claude with the Anthropic SDK. Credentials, in order:
1. `ANTHROPIC_API_KEY` (direct; model `claude-opus-5-5`)
2. `AI_GATEWAY_API_KEY`, or the Vercel OIDC token on Vercel deployments (Vercel AI Gateway; model `anthropic/claude-opus-5.5`)
3. Neither: canned responses (`src/lib/ai-fallback.ts`), so the demo always works.

Override the model with `ARIYA_MODEL`, or force demo mode with `ARIYA_AI=off`.

## Coding data (CMS)
Orthopedic and spine visits and cases get a code check on the visit page (Plan and billing) and in the scribe's prompt, built from CMS's public files:
- ICD-10-CM FY2027 (diagnosis codes M, S12-S99, T84, Z47, Z96.6, G56-G57 and related), HCPCS Level II January 2027 (orthotics, casts, ASC implants, injectable drugs).
- NCCI medically unlikely edits and procedure-to-procedure edits, Q1 2027 (practitioner), Medicare physician fee schedule RVU27A (January 2027) and ASC Addendum AA (October 2026).

The check flags header codes, missing 7th characters, unspecified side, side mismatch with the procedure, unit limits, NCCI bundling, modifier 50/RT/LT/25/57/80 rules, add-on codes without a primary and E/M visits inside a global period, and prices the lines on the Medicare fee schedule (national, multiple-procedure and bilateral rules) and the ASC rate. Code: `src/lib/coding.ts`, `src/lib/coding-data.ts`, `src/app/api/coding/check/route.ts`, `src/components/CodeCheckPanel.tsx`.

To refresh it each quarter, download the files from www.cms.gov (the NCCI edits and ASC addenda need the AMA license click-through), unzip them into one folder and run `node scripts/coding/build.mjs <folder>`. It writes `src/data/coding/ortho.json.gz`. CPT descriptions are AMA copyright, so the data keeps CPT numbers and CMS's payment fields only, and the plain-language labels in `CPT_LABEL` are our own wording. Selling CPT-based features needs an AMA CPT license.

## Voice (ElevenLabs)
- **Talk to Anna live** (Schedule, Booking agents tab): a real voice call with Anna from the browser, run by the ElevenLabs agent "Anna – Arrow demo" (voice DeeDee). Anna gets the practice, the sample patients (with procedures, medications and balances) and the open times as dynamic variables, and her client tools book visits, send post-op red flags to nursing and take messages on the same record. Code: `src/lib/live-anna.ts`, `src/components/LiveAnna.tsx`. The agent only accepts calls from demo.runonarrow.com, app.runonarrow.com, runonarrow.com and localhost (ElevenLabs agent settings, allowlist); add a preview host there to test a preview. Override the agent with `NEXT_PUBLIC_ELEVENLABS_AGENT_ID`.
- **Live scribe and dictation** (`/visit/[id]`, Live and Dictate): the microphone streams to ElevenLabs realtime Scribe when `ELEVENLABS_API_KEY` is set (the server hands the browser a single-use token from `/api/voice/scribe-token`; optional `ELEVENLABS_SCRIBE_MODEL`, default `scribe_v2_realtime`). Without the key it uses the browser's own speech recognition. The note is written by the scribe mode of `/api/ai`, which adds orthopedic and spine coding rules (laterality, 7th characters, spinal level, modifiers 25/57/24/RT/LT, global period, injection and J-codes) for surgical practices.

## Develop
```
cd app
npm install
npm run dev
```

## Subscription billing (Stripe)
`/billing` is how a practice pays Arrow: $249 per clinician per month with a 14-day free trial (RCM is billed separately as a share of collections). Code: `src/lib/billing-server.ts` and `src/app/api/billing/*`.

Env vars (set in Vercel, never in code):
- `STRIPE_TEST_SECRET_KEY`: `sk_test_…`, used while developing.
- `STRIPE_SECRET_KEY`: the live key (the old `STRIPE_API_KEY` is no longer read). Ignored unless `ARROW_BILLING_LIVE=true`; then it replaces the test key.
- `STRIPE_WEBHOOK_SECRET`: `whsec_…` from the webhook endpoint `https://<app>/api/billing/webhook`, listening to `checkout.session.completed`, `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`.
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: not needed by hosted Checkout today; reserved for embedded payment UI.
- Optional: `STRIPE_PRICE_ID` to pin a price, `ARROW_BILLING_SECRET` to sign account tokens.

The product, the $249 monthly price (lookup key `arrow_practitioner_monthly`) and the Billing portal settings are created in Stripe on first use. Subscription status is stored as a snapshot on the Stripe customer's metadata, kept current by the webhook, until the app has a database.

Local webhook testing: `stripe listen --forward-to localhost:3000/api/billing/webhook`.

## Accounts, sign-up and sign-in
`/signup` takes the practice name, work email, a password and the number of clinicians, then opens Stripe Checkout for the plan ($249 per clinician per month, 14-day free trial, card required). When Checkout returns, the practice is signed in and sent to setup. `/signin` checks the email and password on the server. Code: `src/lib/auth-server.ts`, `src/app/api/auth/*`, `src/proxy.ts`.

Until the app has a database, the account lives on the practice's Stripe customer: email, practice name and a scrypt hash of the password in metadata. Sign-in needs a subscription that is trialing, active or past due. The session is a signed, HttpOnly cookie that lasts 12 hours.

Env vars:
- `STRIPE_TEST_SECRET_KEY`: sign-up and sign-in run in Stripe test mode with this key. Without it, and without the next one, both are off.
- `ARROW_SIGNUP_LIVE=true`: sign-up and sign-in use the same Stripe key and mode as subscription billing (live when `ARROW_BILLING_LIVE=true`). Test and live accounts never mix.
- `ARROW_AUTH_SECRET`: signs session cookies. Set a long random value; it falls back to the billing secrets.
- `ARROW_OWNER_EMAIL` and `ARROW_OWNER_PW_HASH`: one owner login for Arrow's own team that needs no Stripe customer or subscription. The hash is a `hashPassword()` value (`s1$…`), never the password itself. Change the password by replacing the hash.
- `ARROW_REQUIRE_SIGNIN=true`: locks every staff page and API behind sign-in. Patient links (portal, booking, payment, intake, messages, video) stay open. Opened without a link's own details, `/portal`, `/book` and `/tracker` show a sample practice, so those need sign-in too.
- `ARROW_DEMO_HOSTS=demo.runonarrow.com`: hosts that serve the sample-data app for sales calls. Only the owner login (`ARROW_OWNER_EMAIL`) opens it; everyone else gets the sign-in page. Sign-up hands off to `ARROW_APP_URL` (default https://app.runonarrow.com), and every API except the AI assistant answers "not available in the demo", so the demo never touches a real account.

## Payroll and cards
Until Arrow runs payroll and issues cards itself, Finance reads them from the practice's providers. Payroll runs (wages, employer taxes, benefits) and card transactions feed the P&L, the owner view and the cash forecast. Each payroll run is also a Payroll bill, so it ties out to the transfer to the payroll account in the bank feed. Code: `src/lib/finconnect.ts`, `src/lib/finconnect-server.ts`, `src/app/api/finance/*`, `src/components/FinConnect.tsx`.

- **Gusto** (payroll): `GUSTO_ACCESS_TOKEN` and `GUSTO_COMPANY_UUID`. Uses Gusto's demo environment unless `GUSTO_ENV=production`. Optional `GUSTO_API_VERSION`. Access tokens are short-lived; production needs Gusto's OAuth flow with refresh tokens stored server side.
- **Ramp** (cards): `RAMP_CLIENT_ID` and `RAMP_CLIENT_SECRET` (client credentials, scope `transactions:read`). `RAMP_API_BASE` overrides `https://api.ramp.com`.
- **Brex** (cards): `BREX_API_TOKEN` with `transactions.card.readonly`. `BREX_API_BASE` overrides `https://api.brex.com`.
- **Amex and bank-issued business cards**: through Plaid with the bank accounts. Credit accounts in a Plaid connection land in Card spend instead of cash.
- **ADP RUN, Rippling, Paychex Flex**: sample payrolls until Arrow's partner listings are live.

Without keys, each provider connects with sample data shaped like its own, labeled Sample data. The live adapters follow each provider's published API and haven't yet run against a real account.

## Bank feeds (Plaid)
Finance connects the practice's bank accounts through Plaid: **Connect a bank** opens Plaid Link, the server swaps the public token for an access token, and **Sync** pulls balances (`/accounts/balance/get`) and transactions (`/transactions/sync`, cursor based). Every statement line is then reconciled in the browser against what Arrow already knows: Stripe payouts of patient payments (net of fees), insurance EFTs against posted ERAs, bills, the card statement and transfers between the practice's own accounts. Anything that doesn't tie out goes to **Needs review**. Code: `src/lib/plaid-server.ts`, `src/app/api/plaid/*`, `src/lib/bankfeed.ts`, `src/lib/bank-client.ts`, `src/components/Bank.tsx`.

Env vars (set in Vercel, never in code):
- `PLAID_CLIENT_ID` and `PLAID_SECRET`: from the Plaid dashboard (Developers, Keys). Use the **sandbox** secret first. In Link, pick any bank and sign in with `user_good` / `pass_good`.
- `PLAID_ENV`: `sandbox` (default) or `production`. Production is used only when `ARROW_PLAID_LIVE=true` is also set.
- Optional `PLAID_TOKEN_KEY`: seals access tokens. Defaults to a key derived from `PLAID_SECRET`.

Without keys, the page uses sample accounts and statement lines that tie out to the sample practice, and Connect a bank adds a sample bank. Until Arrow has a database, the Plaid access token is sealed (AES-256-GCM) on the server and kept in the browser only in that form; production should store it server side and add Plaid's `SYNC_UPDATES_AVAILABLE` webhook.
