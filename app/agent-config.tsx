import { useState } from "react";
import { models, type Provider, type SessionConfig } from "../lib/config";

type Props = {
  active?: SessionConfig;
  busy: boolean;
  apply: (value?: SessionConfig) => void;
  openRules: () => void;
};
export default function AgentConfig({ active, busy, apply, openRules }: Props) {
  const [provider, setProvider] = useState<Provider>(
    active?.provider ?? "deepseek",
  );
  const [model, setModel] = useState(active?.model ?? models[provider]);
  const [key, setKey] = useState("");
  return (
    <form
      className="settings config"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        if (!key.trim() || busy) return;
        apply({ provider, model: model.trim(), apiKey: key.trim() });
        setKey("");
      }}
    >
      <h2>Model connection</h2>
      <p role="status">
        {active
          ? "Session key set for " +
            active.provider +
            " · " +
            active.model +
            ". Run tests to verify the connection."
          : "Using server settings if configured, otherwise offline templates."}
      </p>
      <fieldset disabled={busy}>
        <label>
          Provider
          <select
            value={provider}
            onChange={(event) => {
              const next = event.target.value as Provider;
              setProvider(next);
              setModel(models[next]);
              setKey("");
            }}
          >
            <option value="deepseek">DeepSeek</option>
            <option value="openai">OpenAI</option>
          </select>
        </label>
        <label>
          Model
          <input
            required
            pattern="[a-zA-Z0-9._:\-]+"
            maxLength={100}
            value={model}
            onChange={(event) => setModel(event.target.value)}
          />
        </label>
        <label>
          API key
          <input
            type="password"
            required
            autoComplete="off"
            maxLength={512}
            placeholder={
              active ? "Enter a replacement key" : "Paste your API key"
            }
            value={key}
            onChange={(event) => setKey(event.target.value)}
          />
        </label>
        <p>
          Keys stay in this tab until cleared or refreshed. On each AI request
          the app server forwards your key to the selected provider. Provider
          charges may apply.
        </p>
        <div className="tools">
          <button
            className="primary"
            disabled={!key.trim() || !model.trim() || /\s/.test(key.trim())}
          >
            Use session key
          </button>
          {active && (
            <button
              type="button"
              onClick={() => {
                setKey("");
                apply();
              }}
            >
              Clear key
            </button>
          )}
          <button type="button" onClick={openRules}>
            Go to agent rules →
          </button>
        </div>
      </fieldset>
    </form>
  );
}
