import test from "node:test";
import assert from "node:assert/strict";
import sample from "../output/results.json";
import { mask, processInbox } from "../lib/process";
const batch = processInbox(sample);
const find = (id: string) => batch.inbox.find((r) => r.id === id)!;
test("all 24 decisions and 13 source records", () => {
  assert.deepEqual(batch.open_tickets_export, sample.open_tickets_export);
  assert.deepEqual(
    batch.inbox.map((r) => r.id),
    sample.inbox.map((r) => r.id),
  );
  const expected = {
    "Draft ready": [4, 5, 9, 10, 17, 19, 22, 24],
    Escalate: [1, 3, 7, 8, 11, 15, 20],
    Withheld: [12, 13, 14, 21, 23],
    Route: [2, 6, 16, 18],
  };
  for (const [action, ids] of Object.entries(expected))
    assert.deepEqual(
      batch.inbox
        .filter((r) => r.action === action)
        .map((r) => Number(r.id.slice(1))),
      ids,
    );
  for (const r of batch.inbox)
    assert.equal(!!r.draft, r.action === "Draft ready");
});
test("no guessing incomplete or absent references", () => {
  for (const id of ["m14", "m21"]) assert.equal(find(id).matched, false);
  assert.equal(find("m24").ref, "SR-40133");
  assert.match(find("m24").draft, /14 Dec 2026, 14:00–17:00/);
  assert.doesNotMatch(find("m10").draft, /2026/);
});
test("mask sensitive text and prioritize hazards over status", () => {
  assert.equal(
    mask("4521 8890 1234 and +91 90000 11223"),
    "[ID hidden] and [phone hidden]",
  );
  const inbox = [{ ...sample.inbox[4], subject: "Smoke and sparks" }];
  const { tickets } = sample.open_tickets_export;
  assert.equal(processInbox({ inbox, tickets }).inbox[0].category, "Safety");
  assert.throws(
    () => processInbox({ inbox, tickets: [...tickets, tickets[0]] }),
    /Duplicate/,
  );
});
test("follow-ups retain links with one draft at most", () => {
  assert.deepEqual(find("m01").related, ["m07", "m15"]);
  assert.equal(find("m12").draft, "");
  assert.ok(find("m22").draft);
});
