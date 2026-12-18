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
  batch: z.unknown(),
  id: z.string(),
  rules: rulesSchema,
});
export async function POST(req: Request) {
  const c = config();
  if (!c?.apiKey)
    return Response.json(
      { error: "Configure AI_PROVIDER and its server key." },
      { status: 503 },
    );
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  try {
    const body = await req.text();
    if (body.length > 5000000) return new Response(null, { status: 413 });
    const { batch: raw, id, rules } = requestSchema.parse(JSON.parse(body));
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
      return JSON.parse(result.choices[0].message.content ?? "");
    };
    return Response.json(await runAgent(batch, row, rules, complete));
  } catch {
    return Response.json({ error: "Invalid agent request." }, { status: 400 });
  }
}
