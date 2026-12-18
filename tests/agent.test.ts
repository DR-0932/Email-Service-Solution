import assert from "node:assert/strict";
import test from "node:test";
import sample from "../output/results.json";
import { runAgent, defaults } from "../lib/agent";
import { processInbox } from "../lib/process";
import { passes, examples, testBatch } from "../lib/playground";
import { POST } from "../app/api/agent/route";

const batch = processInbox(sample);
const row = batch.inbox[4];
test("an invented ETA is rejected three times and never exported", async () => {
  let calls = 0;
  const result = await runAgent(batch, row, defaults, async () => {
    calls++;
    return { reply: row.draft + " ETA 12:00" };
  });
  assert.equal(calls, 3);
  assert.equal(result.action, "Withheld");
  assert.equal(result.draft, "");
});
test("policy feedback reaches the next generation", async () => {
  const responses = [
    { reply: row.draft },
    { violations: ["Greet customer"] },
    { reply: "Hello! " + row.draft },
    { violations: [] },
  ];
  const result = await runAgent(batch, row, defaults, async (_, context) => {
    if (responses.length === 2)
      assert.match(JSON.stringify(context), /Greet customer/);
    return responses.shift();
  });
  assert.equal(result.attempts, 2);
  assert.equal(result.draft, "Hello! " + row.draft);
});
test("safety blocks model access and malformed evaluator output fails closed", async () => {
  let count = 0;
  const model = async () => {
    count++;
    return { reply: row.draft };
  };
  await runAgent(batch, batch.inbox[10], defaults, model);
  assert.equal(count, 0);
  assert.equal((await runAgent(batch, row, defaults, model)).draft, "");
});
test("playground checks both outcomes and forbidden phrases", () => {
  for (const scenario of examples) {
    const result = testBatch(batch, scenario.email).inbox[0];
    assert.ok(passes(result, scenario));
  }
  assert.equal(passes(row, { ...examples[0], excludes: "split ac" }), false);
});
test("SDK targets selected provider and sends only relevant context", async () => {
  const previous = { ...process.env };
  const original = globalThis.fetch;
  try {
    for (const provider of ["openai", "deepseek"]) {
      process.env.AI_PROVIDER = provider;
      process.env[provider.toUpperCase() + "_API_KEY"] = "test-only";
      let calls = 0;
      globalThis.fetch = async (url, init) => {
        assert.match(
          String(url),
          new RegExp("https://api." + provider + ".com/"),
        );
        assert.doesNotMatch(String(init?.body), /SR-40141|Aadhaar no|SR-40112/);
        const content = JSON.stringify(
          ++calls === 1 ? { reply: row.draft } : { violations: [] },
        );
        return Response.json({ choices: [{ message: { content } }] });
      };
      const response = await POST(
        new Request("http://localhost/api/agent", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ batch, id: row.id, rules: defaults }),
        }),
      );
      assert.equal((await response.json()).draft, row.draft);
      assert.equal(calls, 2);
    }
  } finally {
    globalThis.fetch = original;
    process.env = previous;
  }
});
test("session key overrides server configuration and never enters prompts or outputs", async () => {
  const original = globalThis.fetch;
  const secret = "fake-session-credential";
  const connection = { provider: "deepseek", model: "deepseek-flash" };
  const request = (auth: boolean) =>
    new Request("http://localhost/api/agent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(auth ? { Authorization: "Bearer " + secret } : {}),
      },
      body: JSON.stringify({ batch, id: row.id, rules: defaults, connection }),
    });
  let count = 0;
  try {
    globalThis.fetch = async (url, init) => {
      assert.match(String(url), /^https:\/\/api\.deepseek\.com\//);
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        "Bearer " + secret,
      );
      assert.ok(!String(init?.body).includes(secret));
      const content = JSON.stringify(
        ++count === 1 ? { reply: row.draft } : { violations: [] },
      );
      return Response.json({ choices: [{ message: { content } }] });
    };
    assert.equal((await POST(request(false))).status, 400);
    const result = await (await POST(request(true))).json();
    assert.equal(result.draft, row.draft);
    assert.ok(!JSON.stringify(result).includes(secret));
    assert.equal(count, 2);
  } finally {
    globalThis.fetch = original;
  }
});

test("AI writes from ticket data without receiving the template", async () => {
  const { generated } = await import("../lib/agent");
  assert.equal(generated(row), false);
  const reply =
    "Hello! Your visit for SR-40087 is booked for 12 Dec 2026, 14:00–17:00 IST.";
  const result = await runAgent(batch, row, defaults, async (_, context) => {
    assert.ok(!JSON.stringify(context).includes(row.draft));
    return "reply" in (context as object) ? { violations: [] } : { reply };
  });
  assert.equal(result.draft, reply);
  assert.ok(generated(result));
});
test("unknown ticket allows clarification but no invented reference", async () => {
  const unknown = batch.inbox[20];
  const result = await runAgent(batch, unknown, defaults, async (_, context) =>
    "reply" in (context as object)
      ? { violations: [] }
      : { reply: "Could you please verify your full ticket number?" },
  );
  assert.equal(result.action, "Draft ready");
  assert.equal(result.matched, false);
});
