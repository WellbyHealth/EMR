# ARIYA app (prototype)

The working ARIYA platform prototype: one app for the whole practice. Runs entirely on fictional sample data that is generated in the browser and saved to local storage. No real patient data.

## Modules
- **Today**: schedule, collections, tasks, and what the AI agents did
- **Patients / EMR**: unified timeline, chart, notes, and the **ambient AI scribe** (`/visit/[id]`), which drafts the note, codes it, and on sign creates the claim or charge, Rx, product recommendations, and the portal summary
- **Inbox**: text, email, calls, voicemail, portal, web chat, and internal notes per patient, with AI-drafted replies
- **Schedule**: provider calendar, booking, the AI chat booking agent, and a simulated partner booking API
- **Billing & RCM** (insurance practices): eligibility, prior auth, scrubbed claims, denials with AI fixes and appeal letters, ERA posting. **Payments** (cash and vet): card on file, memberships, balances, text-to-pay
- **Growth & CRM**: smart segments, AI-written compliant campaigns, attribution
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
`/billing` is how a practice pays Arrow: $149 per practitioner per month with a 14-day free trial (RCM is billed separately as a share of collections). Code: `src/lib/billing-server.ts` and `src/app/api/billing/*`.

Env vars (set in Vercel, never in code):
- `STRIPE_TEST_SECRET_KEY`: `sk_test_…`, used while developing.
- `STRIPE_SECRET_KEY` (or `STRIPE_API_KEY`): the live key. Ignored unless `ARROW_BILLING_LIVE=true`; then it replaces the test key.
- `STRIPE_WEBHOOK_SECRET`: `whsec_…` from the webhook endpoint `https://<app>/api/billing/webhook`, listening to `checkout.session.completed`, `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`.
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: not needed by hosted Checkout today; reserved for embedded payment UI.
- Optional: `STRIPE_PRICE_ID` to pin a price, `ARROW_BILLING_SECRET` to sign account tokens.

The product, the $149 monthly price (lookup key `arrow_practitioner_monthly`) and the Billing portal settings are created in Stripe on first use. Subscription status is stored as a snapshot on the Stripe customer's metadata, kept current by the webhook, until the app has a database.

Local webhook testing: `stripe listen --forward-to localhost:3000/api/billing/webhook`.
