"use client";
import { useState, useRef } from "react";
import {
  Inbox,
  Ticket,
  Upload,
  Download,
  Search,
  Mail,
  CheckCheck,
  ArrowUpRight,
  CornerUpRight,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Layers,
  Copy,
  Check,
  FileJson,
  X,
  Link2,
  Send,
  PenLine,
} from "lucide-react";
import sample from "../client-inbox.json";
import { processInbox, date, type Batch } from "../lib/process";
const filters = [
  "All messages",
  "Draft ready",
  "Review",
  "Escalate",
  "Route",
  "Approved",
];
const icons = [Inbox, PenLine, Clock3, ArrowUpRight, CornerUpRight, CheckCheck];
const initial = processInbox(sample);
type Row = Batch["inbox"][number];
const status = (r: Row) => (r.approved ? "Approved" : r.action);
function badge(r: Row) {
  return (
    <span className={"badge c" + filters.indexOf(status(r))}>
      <i />
      {status(r)}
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
  const [batch, setBatch] = useState(initial),
    [filter, setFilter] = useState(0),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState("m05"),
    [tickets, setTickets] = useState(false),
    [file, setFile] = useState("client-inbox.json"),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    panel = useRef<HTMLElement>(null);
  const rows = batch.inbox,
    source = batch.open_tickets_export;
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
  function update(p: Partial<Row>) {
    setBatch({
      ...batch,
      inbox: rows.map((r) => (r === row ? { ...r, ...p } : r)),
    });
    setCopied(false);
  }
  function load(b: Batch, name: string) {
    setBatch(b);
    setFile(name);
    setFilter(0);
    setQuery("");
    setTickets(false);
    setSelected(b.inbox[0].id);
    setCopied(false);
    dialog.current?.close();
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
            className={!tickets ? "active" : ""}
            onClick={() => setTickets(false)}
          >
            <Inbox />
            Inbox
          </button>
          <button
            className={tickets ? "active" : ""}
            onClick={() => setTickets(true)}
          >
            <Ticket />
            Service tickets
          </button>
        </nav>
        <div className="tools">
          <button
            onClick={() => {
              setError("");
              dialog.current?.showModal();
            }}
          >
            <Upload />
            Import JSON
          </button>
          <button
            className="primary"
            onClick={() =>
              save(
                tickets ? { open_tickets_export: source } : batch,
                tickets ? "service-tickets" : "reviewed-inbox",
              )
            }
          >
            <Download />
            Export {tickets ? "tickets" : "results"}
          </button>
        </div>
      </header>
      <main>
        <div className="heading">
          <h1>{tickets ? "Service tickets" : "Support inbox"}</h1>
          <small>
            <FileJson />
            {file} <span>·</span> {source.tickets.length} tickets
          </small>
        </div>
        {tickets ? (
          <section className="table">
            <p>
              Service export · {source.exported_at ?? "Timestamp unavailable"}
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
                          setTickets(false);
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
                              ["Status", ticket.status.replaceAll("_", " ")],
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
                          ? "Suggested reply"
                          : "Recommended action"}
                      </h3>
                      <p className="reason">{row.reason}</p>
                      {row.action === "Draft ready" ? (
                        <div className="draft">
                          <textarea
                            aria-label="Reply draft"
                            value={row.draft}
                            onChange={(e) =>
                              update({ draft: e.target.value, approved: false })
                            }
                          />
                          <div className="line">
                            <button
                              onClick={async () => {
                                await navigator.clipboard.writeText(row.draft);
                                setCopied(true);
                              }}
                            >
                              <Copy />
                              {copied ? "Copied" : "Copy"}
                            </button>
                            <button
                              className="primary"
                              disabled={!row.draft.trim()}
                              onClick={() =>
                                update({ approved: !row.approved })
                              }
                            >
                              <Check />
                              {row.approved ? "Undo approval" : "Approve draft"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <textarea
                          aria-label="Review note"
                          placeholder="Add an internal review note…"
                          value={row.note ?? ""}
                          onChange={(e) => update({ note: e.target.value })}
                        />
                      )}
                      <small className="foot">
                        Review only · No email will be sent
                      </small>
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
          or tickets. Importing replaces unsaved reviews. Files stay in this
          browser.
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
        <button onClick={() => load(initial, "client-inbox.json")}>
          Reset to sample
        </button>
      </dialog>
    </>
  );
}
