# Relay · Support inbox
Customer Support Email service integrated with AI. It includes easy to edit 'do nots' which the AI checks on every run along with deterministic checks. The AI is limited at max 3 retries so it the cost of running the service stays reasonable. 
 
Generate exportable replies against a service ticket snapshot. [Client note](CLIENT_NOTE.md) · [24 offline results](output/results.json)

## Start

From this directory with Node 22.14+ and npm, run `npm run dev`. The first run installs missing dependencies automatically and requires internet access. Open http://localhost:3000. No account or mail provider is needed. Nothing is sent to customers.

Relay starts empty. Use **Import JSON** to choose any JSON file matching the schema. The **How to use** tab includes a JSON example and the full workflow.

Without a key, you can import files, inspect template drafts, run literal template checks and export results. The historical sample produces 8 template drafts, 7 escalations, 5 withheld messages and 4 routes. These results have not undergone AI evaluation.

## Enable the agent

Copy [.env.example](.env.example) to .env.local, choose AI_PROVIDER=openai or AI_PROVIDER=deepseek, set only the corresponding key, and restart. Both providers use the official OpenAI JavaScript SDK. Choose a model supporting Chat Completions JSON output. Never prefix a key with NEXT_PUBLIC_.

1. Open **Agent rules**. Set the do’s and don’ts. Add representative messages, expected reply or no reply, and optional required or forbidden phrases. The starter tests use your imported tickets.
2. **Run tests** uses the same agent on isolated cases using the first message’s timestamp. Editing rules or cases invalidates the pass. A provider error stops the run. Offline checks cannot activate AI.
3. **Input Emails → Run agent** checks the tests and processes the inbox. **AI Replies** opens automatically with side-by-side messages, replies and logs. **Export replies** saves only generated drafts. The dashboard replaces the previous batch only after completion. Individual messages have execution logs. No per-email approval is needed.
4. **Export results** saves the last completed batch, including all outcomes, logs and the applied policy and cases for AI runs. **Service tickets → Export tickets** saves just the ticket export. Rules and results live in tab memory. Reload resets them. Importing a file starts a fresh session.

## Data and safeguards

Use one JSON object containing inbox and open_tickets_export.tickets or top-level tickets. Messages require unique id, ISO received timestamp with offset, subject and body. Each ticket needs a unique SR-##### reference, product and status. Use YYYY-MM-DD and HH:mm-HH:mm for visit_date and slot, or null. Browser import limit is 5 MB. Keep AI batches small because requests include the processed batch.

[Fixed rules](lib/process.ts) take priority over editable instructions. They mask common phone and Aadhaar formats, link identical references and suppress duplicate drafts. Only exact matches qualify for service details. Visit dates use receipt day in IST for historical replay. Matching a ticket does not verify identity.

[The server](app/api/agent/route.ts) recomputes eligibility and selects the ticket and related emails in code. The [agent](lib/agent.ts) writes original replies from ticket fields or requests clarification for an unmatched status reference. Code checks ticket numbers, dates and visit slots and rejects selected unsupported claims. A second call to the same model checks policy compliance. Violations feed back for up to three attempts. Exhaustion withholds the reply. This is a bounded generation and evaluation loop with deterministic retrieval. The model cannot invoke external actions.

Only relevant context and rules go to the provider. Redaction is partial. Use fictional data including in tests. Keyword detection can miss risk and the evaluator can make mistakes.

## Verification and deployment

- `npm test` runs nine checks including mocked SDK requests to both providers.
- `npm run --silent process -- path/to/input.json > results.json` processes your selected file.
- `npm run build` checks the production Next.js build.

Use the Next.js preset on Vercel. Keep a public demo keyless until usage controls are in place. Anyone who can reach a keyed endpoint can consume its quota. Set provider spending limits and add rate limiting before exposing it publicly.

For 1,800 emails/week I would move processing into a durable queue with deduplication and live ticket lookup. Each eligible email uses up to six model calls plus separate test runs. Measure eligibility and token consumption on a representative week before budgeting.
