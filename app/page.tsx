"use client";
import { useState, useRef } from "react";
import {
  Sparkles,
  Settings,
  BookOpen,
  Inbox,
  Ticket,
  Upload,
  Download,
  Search,
  Mail,
  ArrowUpRight,
  CornerUpRight,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Layers,
  Copy,
  FileJson,
  X,
  Link2,
  Send,
  PenLine,
} from "lucide-react";
import HowToUse from "./how-to-use";
import { processInbox, date, type Batch } from "../lib/process";
import AgentConfig from "./agent-config";
import type { SessionConfig } from "../lib/config";
import Replies from "./replies";
import { generated } from "../lib/agent";
import AgentPanel from "./agent-panel";
const filters = [
  "All messages",
  "Draft ready",
  "Withheld",
  "Escalate",
  "Route",
];
const icons = [Inbox, PenLine, Clock3, ArrowUpRight, CornerUpRight];
const initial: Batch = {
  inbox: [],
  open_tickets_export: { tickets: [], exported_at: undefined, note: undefined },
};
type Row = Batch["inbox"][number];
const status = (r: Row) => r.action;
function badge(r: Row) {
  return (
    <span className={"badge c" + filters.indexOf(status(r))}>
      <i />
      {generated(r)
        ? "AI reply"
        : r.action === "Draft ready"
          ? "Template"
          : status(r)}
    </span>
  );
}
function save(data: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const el = document.createElement("a");
  el.href = url;
  el.download = name + ".json";
  el.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function Desk() {
  const [tab, setTab] = useState("inbox");
  const [session, setSession] = useState<SessionConfig>();
  const settings = tab === "rules",
    tickets = tab === "tickets";
  const [busy, setBusy] = useState(false),
    [policy, setPolicy] = useState(""),
    [revision, setRevision] = useState(0);
  const [batch, setBatch] = useState(initial),
    [filter, setFilter] = useState(0),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(""),
    [file, setFile] = useState(""),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    panel = useRef<HTMLElement>(null);
  const rows = batch.inbox,
    source = batch.open_tickets_export;
  const replies = rows.filter(generated);
  const visible = rows.filter(
    (r) =>
      (!filter || status(r) === filters[filter]) &&
      [r.subject, r.body, r.ref, r.id, r.category]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const row = visible.find((r) => r.id === selected) ?? visible[0],
    index = visible.indexOf(row);
  const ticket = source.tickets.find((t) => t.ticket === row?.ref);
  function choose(id: string) {
    setSelected(id);
    setCopied(false);
    panel.current?.scrollTo(0, 0);
    if (innerWidth < 800)
      setTimeout(
        () => panel.current?.scrollIntoView({ behavior: "smooth" }),
        50,
      );
  }
  function load(b: Batch, name: string) {
    setBatch(b);
    setPolicy("");
    setRevision((v) => v + 1);

    setFile(name);
    setFilter(0);
    setQuery("");
    setTab("inbox");
    setSelected(b.inbox[0].id);
    setCopied(false);
    dialog.current?.close();
  }
  function openImport() {
    setError("");
    dialog.current?.showModal();
  }
  async function upload(f: File) {
    try {
      if (f.size > 5000000) throw Error("Maximum file size is 5 MB.");
      load(processInbox(JSON.parse(await f.text())), f.name);
    } catch (e) {
      setError(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Invalid JSON or fields. Check message IDs, timestamps and ticket details.",
      );
    }
  }
  return (
    <>
      <header>
        <strong>
          <b>
            <Send size={19} />
          </b>
          Relay
        </strong>
        <nav>
          <button
            className={tab === "inbox" ? "active" : ""}
            onClick={() => {
              setTab("inbox");
            }}
          >
            <Inbox />
            Input Emails
          </button>
          <button
            className={tab === "replies" ? "active" : ""}
            onClick={() => setTab("replies")}
          >
            <Sparkles />
            AI Replies ({replies.length})
          </button>
          <button
            className={!settings && tickets ? "active" : ""}
            onClick={() => {
              setTab("tickets");
            }}
          >
            <Ticket />
            Service tickets
          </button>
          <button
            className={settings ? "active" : ""}
            onClick={() => setTab("rules")}
          >
            <Layers />
            Agent rules
          </button>
          <button
            className={tab === "config" ? "active" : ""}
            onClick={() => setTab("config")}
          >
            <Settings />
            Agent config
          </button>
          <button
            className={tab === "help" ? "active" : ""}
            onClick={() => setTab("help")}
          >
            <BookOpen />
            How to use
          </button>
        </nav>
        <div className="tools">
          <button disabled={busy} onClick={openImport}>
            <Download />
            Import JSON
          </button>
          <button
            className="primary"
            disabled={
              !rows.length || busy || (tab === "replies" && !replies.length)
            }
            onClick={() =>
              save(
                tab === "replies"
                  ? { run: JSON.parse(policy), replies }
                  : tickets
                    ? { open_tickets_export: source }
                    : {
                        ...batch,
                        run: policy
                          ? JSON.parse(policy)
                          : { mode: "templates" },
                      },
                tab === "replies"
                  ? "ai-replies"
                  : tickets
                    ? "service-tickets"
                    : "relay-inbox",
              )
            }
          >
            <Upload />
            Export{" "}
            {tab === "replies" ? "replies" : tickets ? "tickets" : "results"}
          </button>
        </div>
      </header>
      <main>
        <div className="heading">
          <h1>
            {tab === "help"
              ? "How to use"
              : tab === "config"
                ? "Agent config"
                : settings
                  ? "Agent rules"
                  : tickets
                    ? "Service tickets"
                    : tab === "replies"
                      ? "AI Replies"
                      : "Input Emails"}
          </h1>
          {file && (
            <small>
              <FileJson />
              {file} <span>·</span> {source.tickets.length} tickets
            </small>
          )}
        </div>
        {tab === "config" && (
          <AgentConfig
            active={session}
            busy={busy}
            apply={setSession}
            openRules={() => setTab("rules")}
          />
        )}
        {tab === "help" && <HowToUse openImport={openImport} busy={busy} />}
        {!rows.length && tab !== "help" && tab !== "config" && (
          <section className="settings empty">
            <div className="emptyIcon">
              <Inbox size={30} />
            </div>
            <h2>
              {tickets
                ? "No service tickets loaded"
                : settings
                  ? "Import an inbox to test your rules"
                  : tab === "replies"
                    ? "Import emails to generate AI replies"
                    : "Your inbox is empty"}
            </h2>
            <p>
              Import emails and service tickets in one JSON file to get started.
            </p>
            <div className="tools">
              <button className="primary" onClick={openImport}>
                <Download />
                Import JSON
              </button>
              <button onClick={() => setTab("help")}>
                <BookOpen />
                How to use
              </button>
            </div>
          </section>
        )}
        {rows.length > 0 && (
          <div>
            <AgentPanel
              tab={tab}
              navigate={setTab}
              session={session}
              key={revision}
              batch={batch}
              busy={busy}
              setBusy={setBusy}
              onRun={(result, config) => {
                setBatch(result);
                setPolicy(config);
                setTab("replies");
                setFilter(0);
                setQuery("");
                setCopied(false);
              }}
            />
          </div>
        )}
        {rows.length > 0 && tab === "replies" && (
          <Replies
            rows={rows}
            provider={policy ? JSON.parse(policy).provider : ""}
          />
        )}
        {rows.length > 0 && (tab === "inbox" || tickets) && (
          <div>
            {tickets ? (
              <section className="table">
                <p>
                  Service export ·{" "}
                  {source.exported_at ?? "Timestamp unavailable"}
                </p>
                <table>
                  <thead>
                    <tr>
                      {[
                        "Ticket",
                        "Product",
                        "Status",
                        "Visit date",
                        "Slot (IST)",
                        "Messages",
                      ].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {source.tickets.map((t) => (
                      <tr key={t.ticket}>
                        <td>{t.ticket}</td>
                        <td>{t.product}</td>
                        <td>{t.status.replaceAll("_", " ")}</td>
                        <td>{t.visit_date ?? "—"}</td>
                        <td>{t.slot ?? "—"}</td>
                        <td>
                          <button
                            onClick={() => {
                              setTab("inbox");
                              setFilter(0);
                              setQuery(t.ticket);
                            }}
                          >
                            {rows.filter((r) => r.ref === t.ticket).length}{" "}
                            <ChevronRight />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ) : (
              <>
                <div className="filters">
                  {filters.map((f, i) => {
                    const Icon = icons[i];
                    return (
                      <button
                        key={f}
                        className={(filter === i ? "on " : "") + "c" + i}
                        onClick={() => {
                          setFilter(i);
                          setCopied(false);
                        }}
                      >
                        <Icon />
                        {f}
                        <em>
                          {i
                            ? rows.filter((r) => status(r) === f).length
                            : rows.length}
                        </em>
                      </button>
                    );
                  })}
                </div>
                <section className="desk">
                  <aside>
                    <label>
                      <Search />
                      <input
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setCopied(false);
                        }}
                        placeholder="Search messages or ticket ID"
                      />
                    </label>
                    <div className="list">
                      {visible.map((r) => (
                        <button
                          key={r.id}
                          className={row === r ? "chosen" : ""}
                          onClick={() => choose(r.id)}
                        >
                          <div>
                            <strong>{r.subject || "(No subject)"}</strong>
                            <time>{r.received.slice(11, 16)}</time>
                          </div>
                          <p>{r.body}</p>
                          <div>
                            {badge(r)}
                            <small>{r.ref ?? r.category}</small>
                          </div>
                        </button>
                      ))}
                      {!visible.length && <p>No matching messages</p>}
                    </div>
                  </aside>
                  <article ref={panel}>
                    {row ? (
                      <>
                        <div className="bar">
                          <small>
                            <Mail />
                            {row.id.toUpperCase()} · {row.category}
                          </small>
                          <div>
                            {index + 1} of {visible.length}
                            <button
                              aria-label="Previous"
                              disabled={!index}
                              onClick={() => choose(visible[index - 1].id)}
                            >
                              <ChevronLeft />
                            </button>
                            <button
                              aria-label="Next"
                              disabled={index === visible.length - 1}
                              onClick={() => choose(visible[index + 1].id)}
                            >
                              <ChevronRight />
                            </button>
                          </div>
                        </div>
                        <div className="detail">
                          <div className="line">
                            <h2>{row.subject}</h2>
                            {badge(row)}
                          </div>
                          <small>
                            {date(row.received)} · {row.received.slice(11, 16)}{" "}
                            {row.received.slice(19)}
                          </small>
                          <p className="body">{row.body}</p>
                          {row.related.length > 0 && (
                            <div className="related">
                              <Link2 />
                              Same ticket{" "}
                              {row.related.map((id) => (
                                <button
                                  key={id}
                                  onClick={() => {
                                    setFilter(0);
                                    setQuery("");
                                    choose(id);
                                  }}
                                >
                                  {id}
                                </button>
                              ))}
                            </div>
                          )}
                          {ticket && (
                            <div className="ticket">
                              <div>
                                <Ticket />
                                {ticket.ticket}
                                <span>·</span>
                                {ticket.product}
                              </div>
                              <section>
                                {[
                                  [
                                    "Status",
                                    ticket.status.replaceAll("_", " "),
                                  ],
                                  [
                                    "Visit date",
                                    ticket.visit_date
                                      ? date(ticket.visit_date)
                                      : "—",
                                  ],
                                  [
                                    "Time slot",
                                    ticket.slot
                                      ? ticket.slot.replace("-", " – ") + " IST"
                                      : "—",
                                  ],
                                ].map(([k, v]) => (
                                  <div key={k}>
                                    <small>{k}</small>
                                    {v}
                                  </div>
                                ))}
                              </section>
                            </div>
                          )}
                          <h3>
                            <Layers />
                            {row.draft || row.action === "Draft ready"
                              ? generated(row)
                                ? "AI-generated reply"
                                : "Offline template · AI has not run"
                              : "Recommended action"}
                          </h3>
                          <p className="reason">{row.reason}</p>
                          {row.action === "Draft ready" ? (
                            <div className="draft">
                              <textarea
                                aria-label="Reply draft"
                                value={row.draft}
                                readOnly
                              />
                              <div className="line">
                                <button
                                  onClick={async () => {
                                    await navigator.clipboard.writeText(
                                      row.draft,
                                    );
                                    setCopied(true);
                                  }}
                                >
                                  <Copy />
                                  {copied ? "Copied" : "Copy"}
                                </button>
                              </div>
                            </div>
                          ) : null}
                          <h3>Execution log</h3>
                          {row.log.map((line, i) => (
                            <p className="reason" key={i}>
                              {line}
                            </p>
                          ))}
                          <small>Export only · No email will be sent</small>
                        </div>
                      </>
                    ) : (
                      <p className="detail">
                        Select another queue or clear your search.
                      </p>
                    )}
                  </article>
                </section>
              </>
            )}
          </div>
        )}
      </main>
      <dialog ref={dialog}>
        <div className="line">
          <h2>Import inbox</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <p>
          Choose one JSON file containing inbox and open_tickets_export.tickets
          or tickets. Importing replaces the current batch, rules and tests.
          Export results first to keep them.
        </p>
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
        <p role="alert">{error}</p>
      </dialog>
    </>
  );
}
