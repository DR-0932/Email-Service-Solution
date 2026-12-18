import { useState } from "react";
import { Copy, Mail, Sparkles } from "lucide-react";
import { generated, type Row } from "../lib/agent";

export default function Replies({
  rows,
  provider,
}: {
  rows: Row[];
  provider: string;
}) {
  const [copied, setCopied] = useState("");
  const [showAll, setShowAll] = useState(false);
  const drafts = rows.filter(generated);
  if (!provider)
    return (
      <section className="settings empty">
        <div className="emptyIcon">
          <Sparkles />
        </div>
        <h2>No AI replies yet</h2>
        <p>
          Run the agent to test your rules and generate emails. Offline
          templates stay in Input Emails.
        </p>
      </section>
    );
  return (
    <section className="replyList">
      <div className="line">
        <strong>
          {drafts.length} generated · {rows.length - drafts.length} without a
          reply
        </strong>
        <button onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show replies only" : "Show all outcomes"}
        </button>
      </div>
      {(showAll || !drafts.length ? rows : drafts).map((row) => (
        <section key={row.id} className="comparison">
          <div>
            <small>
              <Mail />
              Input email · {row.id} · {row.ref || row.category}
            </small>
            <h3>{row.subject}</h3>
            <p>{row.body}</p>
          </div>
          <div>
            <small>
              <Sparkles />
              {generated(row)
                ? "AI reply · " + provider
                : "No AI reply · " + row.action}
            </small>
            {generated(row) ? (
              <>
                <h3>Re: {row.subject}</h3>
                <p>{row.draft}</p>
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(row.draft);
                    setCopied(row.id);
                  }}
                >
                  <Copy />
                  {copied === row.id ? "Copied" : "Copy reply"}
                </button>
              </>
            ) : (
              <p>{row.reason}</p>
            )}
            <details>
              <summary>
                Execution log · {row.attempts} generation attempts
              </summary>
              {row.log.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </details>
          </div>
        </section>
      ))}
    </section>
  );
}
