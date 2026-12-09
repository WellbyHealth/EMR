# ARIYA app (prototype)

The working ARIYA platform prototype: one app for the whole practice. Runs entirely on fictional sample data that is generated in the browser and saved to local storage. No real patient data.

## Modules
- **Today**: schedule, collections, tasks, and what the AI agents did
- **Patients / EMR**: unified timeline, chart, notes, and the **ambient AI scribe** (`/visit/[id]`), which drafts the note, codes it, and on sign creates the claim or charge, Rx, product recommendations, and the portal summary
- **Inbox**: text, email, calls, voicemail, portal, web chat, and internal notes per patient, with AI-drafted replies
- **Schedule**: provider calendar, booking, the AI chat booking agent, and a simulated partner booking API
- **Billing & RCM** (insurance practices): eligibility, prior auth, scrubbed claims, denials with AI fixes and appeal letters, ERA posting. **Payments** (cash and vet): card on file, memberships, balances, text-to-pay
- **Growth & CRM**: text and email campaigns (win-back, recall, new service, review request, seasonal) built on smart audiences from the chart, schedule and payments; AI-written copy; send now, schedule, or keep always on; consent, STOP and unsubscribe opt-outs, quiet hours and a 14-day frequency cap enforced; results down to the visits booked and revenue. Sending is simulated until a texting and email provider is connected (`src/lib/campaigns.ts`)
- **Rx & dispensary**: e-prescribing with safety checks, product recommendations, autoship
- **Ops & finance**: bank accounts, bills (AP) with PO matching, card spend, purchasing
- **Ask ARIYA** (⌘J): chat over all practice data
- **Integrations**: what is simulated today and what each piece needs to go live

Switch practice type (primary care, dermatology, med spa, functional medicine, veterinary) from the sidebar.

## AI
`src/app/api/ai/route.ts` calls Claude with the Anthropic SDK. Credentials, in order:
1. `ANTHROPIC_API_KEY` (direct; model `claude-opus-5-5`)
2. `AI_GATEWAY_API_KEY`, or the Vercel OIDC token on Vercel deployments (Vercel AI Gateway; model `anthropic/claude-opus-5.5`)
3. Neither: canned responses (`src/lib/ai-fallback.ts`), so the demo always works.

Override the model with `ARIYA_MODEL`, or force demo mode with `ARIYA_AI=off`.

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
- `STRIPE_SECRET_KEY` (or `STRIPE_API_KEY`): the live key. Ignored unless `ARROW_BILLING_LIVE=true`; then it replaces the test key.
- `STRIPE_WEBHOOK_SECRET`: `whsec_…` from the webhook endpoint `https://<app>/api/billing/webhook`, listening to `checkout.session.completed`, `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`.
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: not needed by hosted Checkout today; reserved for embedded payment UI.
- Optional: `STRIPE_PRICE_ID` to pin a price, `ARROW_BILLING_SECRET` to sign account tokens.

The product, the $249 monthly price (lookup key `arrow_practitioner_monthly`) and the Billing portal settings are created in Stripe on first use. Subscription status is stored as a snapshot on the Stripe customer's metadata, kept current by the webhook, until the app has a database.

Local webhook testing: `stripe listen --forward-to localhost:3000/api/billing/webhook`.

## Bank feeds (Plaid)
Ops & finance connects the practice's bank accounts through Plaid: **Connect a bank** opens Plaid Link, the server swaps the public token for an access token, and **Sync** pulls balances (`/accounts/balance/get`) and transactions (`/transactions/sync`, cursor based). Every statement line is then reconciled in the browser against what Arrow already knows: Stripe payouts of patient payments (net of fees), insurance EFTs against posted ERAs, bills, the card statement and transfers between the practice's own accounts. Anything that doesn't tie out goes to **Needs review**. Code: `src/lib/plaid-server.ts`, `src/app/api/plaid/*`, `src/lib/bankfeed.ts`, `src/lib/bank-client.ts`, `src/components/Bank.tsx`.

Env vars (set in Vercel, never in code):
- `PLAID_CLIENT_ID` and `PLAID_SECRET`: from the Plaid dashboard (Developers, Keys). Use the **sandbox** secret first. In Link, pick any bank and sign in with `user_good` / `pass_good`.
- `PLAID_ENV`: `sandbox` (default) or `production`. Production is used only when `ARROW_PLAID_LIVE=true` is also set.
- Optional `PLAID_TOKEN_KEY`: seals access tokens. Defaults to a key derived from `PLAID_SECRET`.

Without keys, the page uses sample accounts and statement lines that tie out to the sample practice, and Connect a bank adds a sample bank. Until Arrow has a database, the Plaid access token is sealed (AES-256-GCM) on the server and kept in the browser only in that form; production should store it server side and add Plaid's `SYNC_UPDATES_AVAILABLE` webhook.
