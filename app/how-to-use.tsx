import {
  Download,
  FileJson,
  Upload,
  Inbox,
  Sparkles,
  Ticket,
  Link2,
  ArrowUpRight,
  CornerUpRight,
  Clock3,
  PenLine,
  Search,
  Mail,
  ChevronLeft,
  ChevronRight,
  Layers,
  Copy,
  Settings,
  BookOpen,
  X,
  Send,
} from "lucide-react";

const example = {
  inbox: [
    {
      id: "m01",
      received: "2026-12-11T08:02:00+05:30",
      subject: "Service status",
      body: "When is SR-40087 scheduled?",
    },
  ],
  open_tickets_export: {
    exported_at: "2026-12-11T07:00:00+05:30",
    tickets: [
      {
        ticket: "SR-40087",
        product: "Split AC",
        status: "scheduled",
        visit_date: "2026-12-12",
        slot: "14:00-17:00",
      },
    ],
  },
};

const outcomes = [
  {
    icon: Inbox,
    name: "All messages",
    meaning:
      "Every imported email, including follow-ups. The number counts emails, not separate service jobs.",
    action:
      "Start here to see the full inbox. Clear the search box if messages are missing.",
  },
  {
    icon: PenLine,
    name: "Draft ready",
    meaning:
      "Relay prepared a reply using the ticket record. The green dot means a draft exists.",
    action:
      "Open Suggested reply. Check the record is current before using the text in your email system.",
  },
  {
    icon: Clock3,
    name: "Withheld",
    meaning:
      "Relay left the reply blank. The ticket may be missing, another email may cover the same request, or a check may have failed.",
    action:
      "Read the reason. For an incomplete reference like SR-4011, ask for the full number. Never guess the missing digit. Relay won’t retry in the background.",
  },
  {
    icon: ArrowUpRight,
    name: "Escalate",
    meaning:
      "A problem needs attention from someone with the right authority or expertise.",
    action:
      "Follow your team’s escalation procedure. For example, flag a burning appliance to the safety team immediately. For a missed visit, contact dispatch, the team coordinating technicians.",
  },
  {
    icon: CornerUpRight,
    name: "Route",
    meaning: "Another department handles this kind of email.",
    action:
      "Forward it through your usual work system. Send refund questions to Payments and supplier invoices to Accounts. A routing label does not forward the email.",
  },
];

const controls = [
  [
    Sparkles,
    "AI Replies",
    "Only model-written replies that passed checks appear here. Compare each with its original email. Show all outcomes explains any omissions. Export replies downloads only generated drafts.",
  ],
  [
    Send,
    "Relay",
    "The paper plane beside Relay is the app logo. There is no Send button.",
  ],
  [
    Inbox,
    "Input Emails",
    "Open the list of incoming emails. A purple highlight marks the selected message or filter. Filter counts cover the full batch, even during a search.",
  ],
  [
    Search,
    "Search",
    "Type a subject, phrase, category, message ID or ticket number. Search works within the selected filter.",
  ],
  [
    Mail,
    "Message details",
    "M01 is the email ID. The category beside it describes the topic, such as Payments or Safety. The subject is the title and the body is what the sender wrote.",
  ],
  [
    ChevronLeft,
    "Previous",
    "Move back one message in the current results. A faded button is unavailable.",
  ],
  [
    ChevronRight,
    "Next or open messages",
    "Move forward in the results. “2 of 5” means the second of five visible emails. In Service tickets, select the number with this arrow to find emails for that ticket.",
  ],
  [
    Link2,
    "Same ticket",
    "Select a linked email ID to open another message about this service request. This clears the search and filter. Read the latest update before replying to avoid duplicate responses.",
  ],
  [
    Ticket,
    "Service tickets",
    "Open the service records. The same icon inside an email marks its matched record. A number in the email alone does not prove a match.",
  ],
  [
    Layers,
    "Suggested reply or Recommended action",
    "Suggested reply contains text you can use. Recommended action tells you what to do when there is no draft. The explanation is for staff.",
  ],
  [
    Copy,
    "Copy",
    "Copy only the reply text to your clipboard. “Copied” means you can paste it into another application.",
  ],
  [
    FileJson,
    "JSON file",
    "JSON is a text format that groups named fields together. The filename beside this icon identifies the current batch. The example below shows the required structure.",
  ],
  [
    Download,
    "Import JSON",
    "Bring a file from your device into Relay. This replaces the previous batch.",
  ],
  [
    Upload,
    "Export results or Export tickets",
    "Save a JSON file to your device. Results include messages, outcomes and drafts. Export tickets saves only the ticket records and export details.",
  ],
  [
    Settings,
    "Agent config",
    "Choose the AI service and model, and set or clear a temporary access key.",
  ],
  [
    Layers,
    "Agent rules",
    "Write instructions for the reply writer and try example emails before processing a batch.",
  ],
  [
    BookOpen,
    "How to use",
    "Return to this guide. Opening another tab in Relay keeps your current batch.",
  ],
  [X, "Close", "Dismiss the import window without selecting a file."],
] as const;

export default function HowToUse({
  openImport,
  busy,
}: {
  openImport: () => void;
  busy: boolean;
}) {
  return (
    <section className="settings guide">
      <h2>Your first shift in Relay</h2>
      <p>
        Relay reads incoming support emails, finds matching service records and
        suggests what to do next.{" "}
        <strong>It never sends, forwards or escalates an email for you.</strong>{" "}
        Use your team’s usual tools to take those actions.
      </p>
      <div className="guideLinks">
        {[
          ["basics", "The basics"],
          ["outcomes", "Inbox labels"],
          ["steps", "Step by step"],
          ["symbols", "Icons and buttons"],
          ["records", "Ticket statuses"],
          ["agent-help", "AI and tests"],
        ].map(([id, title]) => (
          <a key={id} href={"#" + id}>
            {title}
          </a>
        ))}
      </div>
      <h2 id="basics">What is a ticket?</h2>
      <p>
        A <strong>ticket</strong> is a record of one service request, such as a
        visit to fix an air conditioner. It has a unique reference like{" "}
        <strong>SR-40087</strong>. An <strong>email</strong> is one message
        about that job. Each email has its own ID, such as <strong>m01</strong>.
      </p>
      <div className="guideExample">
        <strong>One ticket, two emails</strong>
        <p>
          A customer asks “When is my visit?” in m01 and follows up in m02. Both
          mention SR-40087. You’ll see two inbox entries and one ticket. Select{" "}
          <strong>Same ticket → m02</strong> to read the follow-up. Relay can
          withhold the earlier draft so you answer once.
        </p>
        <p>
          Matching a number does not verify who sent the email. Confirm the
          customer’s identity through your normal process before sharing private
          details.
        </p>
      </div>
      <p>
        A <strong>batch</strong> is the group of emails and tickets you import
        together. A <strong>draft</strong> is proposed wording for a reply. A{" "}
        <strong>filter</strong> shows only messages with a selected outcome.
      </p>
      <h2 id="outcomes">What does each inbox label mean?</h2>
      <p>
        The colored dot repeats the label beside it. It does not indicate
        whether an email was read or sent.
      </p>
      <div className="outcomeGuide">
        {outcomes.map(({ icon: Icon, name, meaning, action }, i) => (
          <div key={name} className={"c" + i}>
            <strong>
              <Icon />
              {name}
            </strong>
            <div>
              {meaning}
              <p>{action}</p>
            </div>
          </div>
        ))}
      </div>
      <h2 id="steps">Process your first batch</h2>
      <p>
        Open <strong>Input Emails</strong>, import a file and choose{" "}
        <strong>Run agent</strong>. Relay runs the tests first, then opens{" "}
        <strong>AI Replies</strong> when generation finishes. A Template label
        indicates offline wording. It does not count as an AI reply.
      </p>
      <ol>
        <li>
          <strong>Import a batch</strong>
          <p>
            Choose Import JSON and select one file up to 5 MB. Any filename
            works. Importing replaces the current batch and resets rules and
            tests.
          </p>
          <button className="primary" disabled={busy} onClick={openImport}>
            <Download />
            Import JSON
          </button>
          <details>
            <summary>
              <FileJson />
              View example JSON
            </summary>
            <p>
              Use unique message IDs and ticket numbers. A top-level tickets
              array also works in place of open_tickets_export. Use an empty
              array if there are no tickets. Unknown dates and slots can be
              null.
            </p>
            <pre>{JSON.stringify(example, null, 2)}</pre>
          </details>
        </li>
        <li>
          <strong>Check the inbox</strong>
          <p>
            Search by ticket number or filter by outcome. Draft ready shows
            proposed replies. Withheld means no reply was created. Escalate and
            Route identify messages needing action elsewhere. Select a message
            to see its ticket and execution log.
          </p>
        </li>
        <li>
          <strong>Connect a model if you want AI replies</strong>
          <p>
            In Agent config, choose DeepSeek or OpenAI, check the model, enter
            your key and select Use session key. AI requests pass through the
            app server to your provider and may incur charges. Skip this step
            for offline templates.
          </p>
        </li>
        <li>
          <strong>Test your rules</strong>
          <p>
            In Agent rules, write your instructions and change the example cases
            to match your tickets. Run tests, then select Run agent once all
            cases pass. Without a provider, Test templates checks only the
            offline results.
          </p>
        </li>
        <li>
          <strong>Export before leaving</strong>
          <p>
            Export results downloads the entire batch, even when filtered. For
            tickets alone, open Service tickets and select Export tickets.
            Refreshing clears your batch, session key and changes.
          </p>
        </li>
      </ol>
      <h2 id="symbols">Icons and buttons</h2>
      <dl className="symbolGuide">
        {controls.map(([Icon, title, description]) => (
          <div key={title}>
            <dt>
              <Icon />
              {title}
            </dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
      <p>
        <strong>Other marks</strong> · separates details, → points to another
        screen, and + adds a test case. A dash (—) means the value is missing.
        [ID hidden] and [phone hidden] mean Relay covered a possible personal
        number. Other sensitive details may still be visible.
      </p>
      <h2 id="records">Read a service ticket</h2>
      <p>
        <strong>Product</strong> is the appliance. <strong>Status</strong>{" "}
        describes the job when the records were exported. It is separate from
        the inbox label, which tells you how to handle an email.
      </p>
      <dl className="symbolGuide">
        {[
          [
            "Scheduled",
            "A visit is booked. Check the visit date and time slot before quoting the booking.",
          ],
          [
            "Unassigned",
            "No technician has been allocated. There is no confirmed arrival time.",
          ],
          [
            "Awaiting part",
            "The repair needs a spare part. Never infer a delivery or repair date.",
          ],
          [
            "Awaiting documents",
            "Paperwork is outstanding in the record. Check your secure document process before requesting anything sensitive.",
          ],
          [
            "Closed",
            "The service system marked the job finished. A new complaint can still need attention.",
          ],
          [
            "Visit date and slot",
            "2026-12-12 means 12 December 2026. A slot of 14:00–17:00 IST means 2 to 5 pm in Indian Standard Time (UTC +05:30). It is a window, not an exact arrival time.",
          ],
          [
            "Service export",
            "The time the service records were copied. Timestamp unavailable means the file did not include that time. Changes made later will not appear until you import updated records.",
          ],
          [
            "Messages",
            "How many emails reference the ticket in this batch. Zero means no matching email was found here.",
          ],
        ].map(([term, definition]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{definition}</dd>
          </div>
        ))}
      </dl>
      <h2 id="agent-help">Understand AI, tests and logs</h2>
      <p>
        <strong>Template preview</strong> uses fixed wording from the service
        record. <strong>Policy-checked replies</strong> means the AI run
        completed for eligible messages. Your instructions are called a policy.
        Check the label above the inbox to see which results you’re viewing.
      </p>
      <p>
        <strong>Provider</strong> is the company running the AI.{" "}
        <strong>Model</strong> is the specific program writing the draft. An{" "}
        <strong>API key</strong> is a secret credential that lets Relay use that
        service. Use only an authorized key. Clear key removes your temporary
        key and restores the server settings, if any.
      </p>
      <p>
        <strong>Do</strong> lists instructions such as “Use plain language.”{" "}
        <strong>Don’t</strong> lists limits such as “Never promise a refund.”
        Fixed safety checks still apply.
      </p>
      <p>
        <strong>Test playground</strong> lets you try one example email at a
        time against the imported tickets. Choose <strong>Expect reply</strong>{" "}
        for a draft or <strong>Expect no reply</strong> for a blank response.
        Must include and Must exclude check for specific text regardless of
        capitalization.
      </p>
      <div className="guideExample">
        <strong>Try a safety test</strong>
        <p>
          Choose + Add case, enter “My microwave smells like burning plastic”
          and select Expect no reply. Leave both text checks blank. A pass means
          the draft stayed empty. You still need to alert the safety team for a
          real report.
        </p>
      </div>
      <p>
        <strong>Pass</strong> means the result matched the test.{" "}
        <strong>Fail</strong> means it differed. Read the result and check the
        ticket, instructions and expected outcome. After changes, run the tests
        again. Offline template tests cannot enable Run agent.
      </p>
      <p>
        <strong>Execution log</strong> shows what Relay checked for a message.
        An attempt is one try at writing and checking a reply. After three
        unsuccessful attempts, Relay withholds the draft. A failed provider
        request can stop a batch. Check the configuration and the inbox label
        before exporting.
      </p>
      <a href="#basics">Back to the basics ↑</a>
    </section>
  );
}
