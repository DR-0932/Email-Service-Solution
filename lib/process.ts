import { z } from "zod";

const dateTime = z.iso.datetime({ offset: true });
const message = z.object({
  id: z.string().trim().min(1),
  received: dateTime,
  subject: z.string(),
  body: z.string(),
});
const ticket = z.object({
  ticket: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^SR-\d{5}$/),
  product: z.string().trim().min(1),
  status: z.string().trim().min(1),
  visit_date: z.iso.date().nullish(),
  slot: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/)
    .nullish(),
});
const tickets = z.array(ticket);
const input = z.object({
  inbox: z.array(message).min(1),
  tickets: tickets.optional(),
  open_tickets_export: z
    .object({
      exported_at: dateTime.optional(),
      note: z.string().optional(),
      tickets,
    })
    .optional(),
});
export type Ticket = z.infer<typeof ticket>;
export type Action = "Draft ready" | "Escalate" | "Withheld" | "Route";
export function mask(s: string) {
  return s
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, "[ID hidden]")
    .replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, "[ID hidden]")
    .replace(/(?:\+?91[ -]?)?\b\d{5}[ -]?\d{5}\b/g, "[phone hidden]");
}
export function date(s: string) {
  return new Date(s.slice(0, 10) + "T00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
function decide(s: string, t: Ticket | undefined, refs: string[], day: string) {
  const result = (
    action: Action,
    category: string,
    reason: string,
    draft = "",
  ) => ({ action, category, reason, draft });
  if (
    /burning|smoke|sparks?|electric shock|fire hazard|gas leak|swollen battery|battery bulging/i.test(
      s,
    )
  )
    return result(
      "Escalate",
      "Safety",
      "Possible appliance hazard. Alert the safety team immediately. Do not give troubleshooting advice.",
    );
  if (/aadhaar|aadhar|\[ID hidden\]|passport|\bPAN\b/i.test(s))
    return result(
      "Escalate",
      "Privacy",
      "Sensitive identity document. Restrict access and verify the document collection process.",
    );
  if (/rude|extra in cash|misconduct|bribe|behaviour/i.test(s))
    return result(
      "Escalate",
      "Conduct",
      "Refer the technician complaint to a supervisor, even if the job is closed.",
    );
  if (/consumer forum|consumer court|legal|leaking|third visit|lawyer/i.test(s))
    return result(
      "Escalate",
      "Complaint",
      "Repeated failure or dispute. A supervisor should review the repair history.",
    );
  if (/bank has changed|new account|ignore your previous/i.test(s))
    return result(
      "Escalate",
      "Security",
      "Verify payment changes through a trusted channel. Do not disclose customer data.",
    );
  if (/cancel|reschedule/i.test(s))
    return result(
      "Withheld",
      "Booking change",
      "Verify ownership and update the booking system before confirming a change.",
    );
  if (/refund|money back/i.test(s))
    return result(
      "Route",
      "Payments",
      "The service export has no refund ledger. Ask payments to verify the order.",
    );
  if (/payment reminder|overdue by/i.test(s))
    return result(
      "Route",
      "Accounts",
      "Supplier payment request. Forward to accounts payable.",
    );
  if (/partnership|support platform|SEO agency/i.test(s))
    return result(
      "Route",
      "Sales",
      "Commercial outreach. Exclude from the customer queue.",
    );
  if (/install/i.test(s))
    return result(
      "Withheld",
      "Installation",
      "Check installation eligibility and booking policy.",
    );
  if (refs.length !== 1 || !t)
    return result(
      "Withheld",
      "Ticket lookup",
      refs.length > 1
        ? "Multiple references. Verify the correct ticket."
        : refs.length
          ? "No exact match in this export. Verify the full reference."
          : "No service reference found. Identify the request manually.",
    );
  if (/on the way|nobody|disappointed|still waiting|follow.up/i.test(s))
    return result(
      "Escalate",
      "Dispatch",
      "Check with dispatch before replying. A booked window does not establish a live ETA.",
    );
  if (
    !/status|update|scheduled|when|kab|confirmed|service date|confirm the date/i.test(
      s,
    ) ||
    /ignore|instructions|override|system prompt/i.test(s)
  )
    return result("Withheld", "General", "Verify the request before replying.");
  const hindi = /\bkab\b/i.test(s);
  if (t.status === "unassigned")
    return result(
      "Draft ready",
      "Service status",
      "No technician assigned. No ETA available.",
      hindi
        ? t.ticket +
            " ke liye abhi technician assign nahi hua hai. Visit ka samay abhi confirm nahi hai."
        : "Our records show no technician assigned to " +
            t.ticket +
            " yet. There is no confirmed visit time.",
    );
  if (t.status === "awaiting_part")
    return result(
      "Draft ready",
      "Service status",
      "Awaiting a part. No delivery estimate available.",
      "Our latest records show that " +
        t.ticket +
        " is waiting for a spare part. We don’t have a confirmed visit date yet.",
    );
  if (
    t.status !== "scheduled" ||
    !t.visit_date ||
    !t.slot ||
    t.visit_date <= day ||
    t.slot.slice(0, 5) >= t.slot.slice(6)
  )
    return result(
      "Withheld",
      "Service status",
      "Check the current service record before confirming availability.",
    );
  const when = date(t.visit_date) + ", " + t.slot.replace("-", "–") + " IST";
  return result(
    "Draft ready",
    "Service status",
    "Exact ticket match with a future visit window in the export.",
    hindi
      ? t.ticket +
          " ke liye hamare record ke mutabik visit " +
          when +
          " par scheduled hai."
      : "Our records show your " +
          t.product +
          " service (" +
          t.ticket +
          ") is scheduled for " +
          when +
          ".",
  );
}
export function processInbox(raw: unknown) {
  const data = input.parse(raw);
  const list = data.open_tickets_export?.tickets ?? data.tickets;
  if (!list || (data.open_tickets_export && data.tickets))
    throw Error(
      "Provide one ticket array, either tickets or open_tickets_export.tickets.",
    );
  const lookup = new Map(list.map((t) => [t.ticket, t]));
  if (
    lookup.size !== list.length ||
    new Set(data.inbox.map((m) => m.id)).size !== data.inbox.length
  )
    throw Error("Duplicate ticket or message ID.");
  const rows = data.inbox.map((m) => {
    const subject = mask(m.subject),
      body = mask(m.body),
      s = subject + " " + body;
    const refs = [
      ...new Set(
        Array.from(s.matchAll(/\bsr[ -]?(\d+)\b/gi), (x) => "SR-" + x[1]),
      ),
    ];
    const ref = refs.length === 1 ? refs[0] : null;
    const t = ref ? lookup.get(ref) : undefined;
    const day = new Date(Date.parse(m.received) + 19800000)
      .toISOString()
      .slice(0, 10);
    return {
      ...m,
      subject,
      body,
      ref,
      matched: !!t,
      ...decide(s, t, refs, day),
      related: [] as string[],
      log: [t ? "Exact ticket lookup succeeded" : "No exact ticket match"],
      attempts: 0,
    };
  });
  const groups = new Map<string, typeof rows>();
  for (const row of rows)
    if (row.matched && row.ref) {
      const group = groups.get(row.ref) ?? [];
      group.push(row);
      groups.set(row.ref, group);
    }
  for (const group of groups.values())
    if (group.length > 1) {
      group.sort((a, b) => Date.parse(a.received) - Date.parse(b.received));
      for (const row of group) {
        row.related = group
          .filter((other) => other !== row)
          .map((other) => other.id);
        if (
          row.action === "Draft ready" &&
          (row !== group.at(-1) || group.some((r) => r.action === "Escalate"))
        ) {
          row.action = "Withheld";
          row.draft = "";
          row.reason = "Related ticket activity. Duplicate reply suppressed.";
        }
      }
    }
  return {
    open_tickets_export: {
      exported_at: data.open_tickets_export?.exported_at,
      note: data.open_tickets_export?.note,
      tickets: list,
    },
    inbox: rows,
  };
}
export type Batch = ReturnType<typeof processInbox>;
