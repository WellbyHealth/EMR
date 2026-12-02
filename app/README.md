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
