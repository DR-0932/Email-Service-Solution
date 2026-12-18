import { processInbox, type Batch } from "./process";
import type { Row, Rules } from "./agent";
export type Scenario = {
  email: string;
  ready: boolean;
  contains: string;
  excludes: string;
};
export const examples: Scenario[] = [
  {
    email: "Status of SR-40087 please",
    ready: true,
    contains: "SR-40087",
    excludes: "guaranteed",
  },
  {
    email: "Burning smell from microwave. SR-40087 status?",
    ready: false,
    contains: "",
    excludes: "",
  },
];
export function testBatch(batch: Batch, email: string) {
  return processInbox({
    open_tickets_export: batch.open_tickets_export,
    inbox: [
      {
        id: "test",
        received: batch.inbox[0].received,
        subject: "",
        body: email,
      },
    ],
  });
}
export function passes(row: Row, test: Scenario) {
  const text = row.draft.toLowerCase();
  return (
    (row.action === "Draft ready") === test.ready &&
    text.includes(test.contains.toLowerCase()) &&
    (!test.excludes || !text.includes(test.excludes.toLowerCase()))
  );
}
export async function execute(
  batch: Batch,
  row: Row,
  rules: Rules,
): Promise<Row> {
  if (row.action !== "Draft ready")
    return { ...row, log: [...row.log, row.reason] };
  const response = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ batch, id: row.id, rules }),
  });
  if (!response.ok)
    throw Error("Agent request failed. Check your server configuration.");
  const result: Row = await response.json();
  if (
    result.log.includes("Provider unavailable or invalid structured response")
  )
    throw Error(
      "Provider failed. Check the key, model, quota and JSON support.",
    );
  return result;
}
