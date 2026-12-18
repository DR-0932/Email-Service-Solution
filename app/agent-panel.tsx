import type { SessionConfig } from "../lib/config";
import { useEffect, useState } from "react";
import { defaults, rulesSchema, type Row } from "../lib/agent";
import {
  starterTests,
  execute,
  passes,
  testBatch,
  type Scenario,
} from "../lib/playground";
import { processInbox, type Batch } from "../lib/process";

type Props = {
  tab: string;
  navigate: (tab: string) => void;
  session?: SessionConfig;
  batch: Batch;
  onRun: (result: Batch, policy: string) => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
};
export default function AgentPanel({
  tab,
  navigate,
  session,
  batch,
  onRun,
  busy,
  setBusy,
}: Props) {
  const [rules, setRules] = useState(defaults);
  const [tests, setTests] = useState(() => starterTests(batch));
  const [results, setResults] = useState<string[]>([]);
  const [server, setProvider] = useState("");
  const provider = session ? session.provider + " · " + session.model : server;
  useEffect(() => reset(), [session, provider]);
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
      if (testOnly || !passed) {
        reset();
        let ok = true;
        for (const [index, test] of tests.entries()) {
          setMessage("Testing case " + (index + 1) + " of " + tests.length);
          const fixture = testBatch(batch, test.email);
          const row = provider
            ? await execute(fixture, fixture.inbox[0], rules, session)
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
        if (!ok || !provider || testOnly) return;
      }
      {
        const source = processInbox(batch);
        const inbox: Row[] = [];
        for (const row of source.inbox) {
          setMessage(
            "Processing " + (inbox.length + 1) + " of " + source.inbox.length,
          );
          inbox.push(await execute(source, row, rules, session));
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
  const invalid =
    !rulesSchema.safeParse(rules).success || tests.some((t) => !t.email.trim());
  if (tab !== "rules")
    return tab === "inbox" || tab === "replies" ? (
      <section className="generator">
        <div>
          <strong>{provider || "Offline templates"}</strong>
          <p role="status">
            {message ||
              (provider
                ? "Run the agent to check your rules and write replies. Nothing is sent."
                : "Connect DeepSeek or OpenAI to write original replies.")}
          </p>
        </div>
        <div className="tools">
          <button onClick={() => navigate("rules")}>Agent rules</button>
          {provider ? (
            <button
              className="primary"
              disabled={busy || invalid}
              onClick={() => run(false)}
            >
              {busy ? "Running…" : "Run agent"}
            </button>
          ) : (
            <button className="primary" onClick={() => navigate("config")}>
              Connect AI
            </button>
          )}
        </div>
      </section>
    ) : null;
  return (
    <section className="settings">
      <p>
        {provider ||
          "Offline preview · Enter a key in Agent config to enable AI."}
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
