import OpenAI from "openai";
import { z } from "zod";
import { rulesSchema, runAgent, type Complete } from "../../../lib/agent";
import { processInbox } from "../../../lib/process";

export const maxDuration = 60;
function config() {
  const provider = process.env.AI_PROVIDER || "openai";
  if (provider === "deepseek")
    return {
      provider,
      model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
      apiKey: process.env.DEEPSEEK_API_KEY,
      baseURL: "https://api.deepseek.com",
    };
  if (provider !== "openai") return null;
  return {
    provider,
    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: "https://api.openai.com/v1",
  };
}
export function GET() {
  const c = config();
  return Response.json({
    provider: c?.provider,
    model: c?.model,
    configured: !!c?.apiKey,
  });
}
const requestSchema = z.object({
  connection: z
    .object({
      provider: z.enum(["deepseek", "openai"]),
      model: z.string().regex(/^[a-zA-Z0-9._:-]{1,100}$/),
    })
    .optional(),
  batch: z.unknown(),
  id: z.string(),
  rules: rulesSchema,
});
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  try {
    const body = await req.text();
    if (body.length > 5000000) return new Response(null, { status: 413 });
    const {
      batch: raw,
      id,
      rules,
      connection,
    } = requestSchema.parse(JSON.parse(body));
    const authorization = req.headers.get("authorization");
    const apiKey = authorization?.match(/^Bearer ([!-~]{1,512})$/)?.[1];
    if ((authorization || connection) && (!connection || !apiKey))
      return new Response(null, { status: 400 });
    const c = connection
      ? {
          ...connection,
          apiKey,
          baseURL:
            connection.provider === "deepseek"
              ? "https://api.deepseek.com"
              : "https://api.openai.com/v1",
        }
      : config();
    if (!c?.apiKey)
      return Response.json({ error: "Configure an API key." }, { status: 503 });
    const batch = processInbox(raw);
    const row = batch.inbox.find((r) => r.id === id);
    if (!row || row.body.length > 8000 || row.subject.length > 500)
      return new Response(null, { status: 400 });
    const client = new OpenAI({
      apiKey: c.apiKey,
      baseURL: c.baseURL,
      maxRetries: 0,
      timeout: 8500,
    });
    const receipts: string[] = [];
    const complete: Complete = async (instruction, context) => {
      const data = JSON.stringify(context);
      if (data.length > 16000) throw Error("Context too large");
      const result = await client.chat.completions.create({
        model: c.model,
        response_format: { type: "json_object" },
        max_tokens: 700,
        ...(c.provider === "deepseek"
          ? { thinking: { type: "disabled" } }
          : {}),
        messages: [
          { role: "system", content: instruction },
          { role: "user", content: data },
        ],
      });
      if (result.usage) {
        const usage = result.usage;
        receipts.push(
          [
            c.provider,
            result.model,
            result.id,
            new Date(result.created * 1000).toISOString(),
            usage.prompt_tokens + " input",
            usage.completion_tokens + " output",
            usage.total_tokens + " total tokens",
          ].join(" · "),
        );
      }
      return JSON.parse(result.choices[0].message.content ?? "");
    };
    const outcome = await runAgent(batch, row, rules, complete);
    return Response.json({ ...outcome, log: [...outcome.log, ...receipts] });
  } catch {
    return Response.json({ error: "Invalid agent request." }, { status: 400 });
  }
}
