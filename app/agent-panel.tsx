import { useEffect, useState } from "react";
import { defaults, rulesSchema, type Row } from "../lib/agent";
import {
  examples,
  execute,
  passes,
  testBatch,
  type Scenario,
} from "../lib/playground";
import { processInbox, type Batch } from "../lib/process";

type Props = {
  batch: Batch;
  onRun: (result: Batch, policy: string) => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
};
export default function AgentPanel({ batch, onRun, busy, setBusy }: Props) {
  const [rules, setRules] = useState(defaults);
  const [tests, setTests] = useState(examples);
  const [results, setResults] = useState<string[]>([]);
  const [provider, setProvider] = useState("");
  const [message, setMessage] = useState("");
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    fetch("/api/agent")
      .then((r) => r.json())
      .then((c) =>
        setProvider(c.configured ? c.provider + " · " + c.model : ""),
      )
      .catch(() => setMessage("Agent configuration unavailable"));
  }, []);
  function reset() {
    setResults([]);
    setPassed(false);
    setMessage("");
  }
  function edit(index: number, patch: Partial<Scenario>) {
    reset();
    setTests(tests.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  }
  async function run(testOnly: boolean) {
    setBusy(true);
    try {
      if (testOnly) {
        reset();
        let ok = true;
        for (const [index, test] of tests.entries()) {
          setMessage("Testing case " + (index + 1) + " of " + tests.length);
          const fixture = testBatch(batch, test.email);
          const row = provider
            ? await execute(fixture, fixture.inbox[0], rules)
            : fixture.inbox[0];
          const pass = passes(row, test);
          ok = ok && pass;
          setResults((previous) => [
            ...previous,
            (pass ? "Pass · " : "Fail · ") + (row.draft || row.reason),
          ]);
        }
        setPassed(ok && !!provider);
        setMessage(
          !ok
            ? "Fix failed tests before running."
            : provider
              ? "All tests passed. Ready to run."
              : "Template checks passed. Natural-language policies require a provider.",
        );
      } else {
        const source = processInbox(batch);
        const inbox: Row[] = [];
        for (const row of source.inbox) {
          setMessage(
            "Processing " + (inbox.length + 1) + " of " + source.inbox.length,
          );
          inbox.push(await execute(source, row, rules));
        }
        setMessage("Run complete");
        onRun({ ...source, inbox }, JSON.stringify({ provider, rules, tests }));
      }
    } catch (e) {
      setPassed(false);
      setMessage(e instanceof Error ? e.message : "Run failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="settings">
      <p>
        {provider ||
          "Offline preview · Set a provider key in .env.local and restart to enable AI."}
      </p>
      <fieldset disabled={busy}>
        <div className="pair">
          {(["dos", "donts"] as const).map((key) => (
            <div key={key}>
              <h3>{key === "dos" ? "Do" : "Don’t"}</h3>
              <textarea
                aria-label={key}
                maxLength={2000}
                value={rules[key]}
                onChange={(e) => {
                  reset();
                  setRules({ ...rules, [key]: e.target.value });
                }}
              />
            </div>
          ))}
        </div>
        <h2>Test playground</h2>
        <p>
          Cases use the loaded tickets and first email’s timestamp. Text checks
          ignore case. Fixed safety rules always take precedence.
        </p>
        {tests.map((test, index) => (
          <section key={index}>
            <div className="line">
              <strong>Case {index + 1}</strong>
              <button
                disabled={tests.length === 1}
                onClick={() => {
                  reset();
                  setTests(tests.filter((_, i) => index !== i));
                }}
              >
                Remove
              </button>
            </div>
            <textarea
              aria-label={"Test email " + (index + 1)}
              placeholder="Customer email"
              value={test.email}
              onChange={(e) => edit(index, { email: e.target.value })}
            />
            <div className="checks">
              <select
                aria-label="Expected outcome"
                value={String(test.ready)}
                onChange={(e) =>
                  edit(index, { ready: e.target.value === "true" })
                }
              >
                <option value="true">Expect reply</option>
                <option value="false">Expect no reply</option>
              </select>
              <input
                placeholder="Must include"
                value={test.contains}
                onChange={(e) => edit(index, { contains: e.target.value })}
              />
              <input
                placeholder="Must exclude"
                value={test.excludes}
                onChange={(e) => edit(index, { excludes: e.target.value })}
              />
            </div>
            <p>{results[index]}</p>
          </section>
        ))}
        <button
          onClick={() => {
            reset();
            setTests([
              ...tests,
              { email: "", ready: true, contains: "", excludes: "" },
            ]);
          }}
        >
          + Add case
        </button>
      </fieldset>
      <div className="run">
        <span role="status">{message}</span>
        <button
          disabled={
            busy ||
            !rulesSchema.safeParse(rules).success ||
            tests.some((t) => !t.email.trim())
          }
          onClick={() => run(true)}
        >
          {provider ? "Run tests" : "Test templates"}
        </button>
        <button
          className="primary"
          disabled={busy || !passed}
          onClick={() => run(false)}
        >
          Run agent
        </button>
      </div>
    </section>
  );
}
