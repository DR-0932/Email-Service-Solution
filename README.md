# Relay · Support inbox

Review a day of support email against a field-service export. The [client note](CLIENT_NOTE.md) explains the rollout. [All 24 results](output/results.json) are included.

## Run locally

Use Node 22.14+ and npm. From this directory run:

```sh
npm ci && npm run dev
```

Open http://localhost:3000. The supplied fictional sample loads automatically. No sign-in, model, API keys, database or mail provider required.

- Open **Draft ready**, edit a reply and approve it. Editing clears approval. Approval never sends mail.
- Search for SR-40112 to inspect three related emails. Open **Escalate** to review safety and conduct issues. Add internal notes to non-draft decisions.
- **Export results** downloads the entire batch including notes, current drafts, approvals and tickets, regardless of filters. **Service tickets → Export tickets** downloads just the ticket export.
- **Import JSON** replaces the session. Reloading clears edits. Export before leaving. Import runs the rules again and does not restore reviews.

## Batch mode

```sh
npm run --silent process -- client-inbox.json > output/results.json
npm test
npm run build
```

[Sample input](client-inbox.json) has inbox and open_tickets_export.tickets. A top-level tickets array also works. Supply exactly one format. Each message needs a unique id, ISO received timestamp with offset, subject and body. Tickets require a unique SR-##### reference, product and status. Use YYYY-MM-DD and HH:mm-HH:mm for visit_date and slot, or null. Browser imports are limited to 5 MB.

## How it works

The [shared TypeScript pipeline](lib/process.ts) validates with Zod, masks common Indian phone and Aadhaar formats in incoming text, and checks high-risk phrases before creating any status draft. Exact matches accept variations such as “sr 40133”. A shared ticket links messages without proving sender identity. Only the latest related message can receive a draft. An escalation in the group blocks all drafts for that ticket.

This is a historical replay. Visit windows use IST and are compared to receipt day. Never treat a snapshot as a live ETA. Eight drafts, seven escalations, five reviews and four routes cover the 24 messages. The [tests](tests/process.test.ts) check each decision and ticket preservation, including cases where guessing would be harmful.

Templates keep dates grounded and model cost at zero. Keyword rules can miss unfamiliar wording or mixed intents. Masking is partial and does not sanitize edits, notes or ticket fields. Use fictional data for the public demo. Uploaded data stays in browser memory.

## Deployment and next change

Import this repository into Vercel with the Next.js preset and default build settings. No environment variables are needed. Only the fictional sample belongs in source control.

At 1,800 messages a week, start with a read-only ticket lookup and verified sender mapping. Replace batch grouping with real thread IDs and a durable review queue, then measure missed urgent cases and agent edits on unseen mail before considering automatic delivery.
