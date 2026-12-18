import { POST } from "../app/api/agent/route";
import { defaults } from "../lib/agent";
if (process.env.AI_PROVIDER !== "deepseek" || !process.env.DEEPSEEK_API_KEY)
  throw Error("DeepSeek configuration required");
const batch = {
  inbox: [
    {
      id: "demo",
      received: "2026-12-11T08:30:00+05:30",
      subject: "Service status",
      body: "When is my refrigerator visit SR-12345? I need to plan leave.",
    },
  ],
  tickets: [
    {
      ticket: "SR-12345",
      product: "Refrigerator",
      status: "scheduled",
      visit_date: "2026-12-14",
      slot: "10:00-13:00",
    },
  ],
};
const response = await POST(
  new Request("http://localhost/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ batch, id: "demo", rules: defaults }),
  }),
);
const result = await response.json();
console.log(
  response.status,
  result.action,
  result.attempts,
  result.log,
  result.draft,
);
if (!result.draft || !result.attempts) process.exitCode = 1;
