/**
 * The chat endpoint, written against web-standard Request/Response/fetch only,
 * so the same code serves Next.js (`app/api/chat/route.ts`) and Cloudflare
 * Pages Functions (`functions/api/chat.ts`).
 */
import { SYSTEM_PROMPT } from "./generated/system-prompt";
import { allow, buildMessages, llmConfig, stripFences, type Turn } from "./llm";
import { DEMO_FALLBACK, pickExample } from "./examples";

/** Cloudflare Workers AI binding (Pages Functions with `[ai] binding = "AI"`). */
interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}
type Env = Record<string, unknown> & { AI?: AiBinding };

export const WORKERS_AI_DEFAULT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

/** String settings only; bindings such as AI are objects. */
const strings = (env: Env) =>
  Object.fromEntries(Object.entries(env).filter(([, v]) => typeof v === "string")) as Record<string, string | undefined>;

/** A key in the environment wins; otherwise a Workers AI binding makes Sumwise live with no key at all. */
export function resolveConfig(env: Env) {
  const vars = strings(env);
  const cfg = llmConfig(vars);
  if (cfg.mode === "demo" && env.AI && typeof env.AI.run === "function") {
    return { mode: "live" as const, provider: "Workers AI", model: vars.WORKERS_AI_MODEL || WORKERS_AI_DEFAULT_MODEL, baseURL: undefined as string | undefined, apiKey: undefined as string | undefined, workersAi: env.AI };
  }
  return { ...cfg, workersAi: undefined };
}

interface Body {
  question?: string;
  history?: Turn[];
  profile?: string;
  context?: unknown;
}

const encoder = new TextEncoder();
const HEADERS = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" };
export const ERROR_MARK = "__SUMWISE_ERROR__";

export function handleConfig(env: Env): Response {
  const c = resolveConfig(env);
  return Response.json({ mode: c.mode, provider: c.provider, model: c.model ?? null }, { headers: { "Cache-Control": "no-store" } });
}

export async function handleChat(req: Request, env: Env): Promise<Response> {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const question = (body.question ?? "").toString();
  if (!question.trim()) return new Response("Ask a question", { status: 400 });
  const history = Array.isArray(body.history)
    ? body.history.filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.content === "string")
    : [];

  const cfg = resolveConfig(env);
  if (cfg.mode === "demo") return new Response(demoStream(question), { headers: { ...HEADERS, "X-Sumwise-Mode": "demo" } });

  const ip = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (!allow(ip, Number(strings(env).RATE_LIMIT_PER_10_MIN ?? 30))) {
    return new Response("You've asked a lot in a short time. Try again in a few minutes.", { status: 429 });
  }

  const messages = buildMessages(SYSTEM_PROMPT, history, question, {
    profile: typeof body.profile === "string" ? body.profile : undefined,
    context: body.context,
  });
  const base = (cfg.baseURL || "https://api.openai.com/v1").replace(/\/+$/, "");

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let sent = 0;
      let buf = "";
      const flush = (final: boolean) => {
        const clean = stripFences(buf);
        // Hold back a possible opening code fence until we know what it is.
        const ready = final ? clean : buf.trimStart().startsWith("```") && !buf.includes("\n") ? "" : clean.replace(/`+\s*$/, "");
        if (ready.length > sent) {
          controller.enqueue(encoder.encode(ready.slice(sent)));
          sent = ready.length;
        }
      };
      try {
        let source: ReadableStream<Uint8Array>;
        if (cfg.workersAi) {
          const out = await cfg.workersAi.run(cfg.model!, { messages, stream: true, max_tokens: 2500, temperature: 0.3 });
          if (!(out instanceof ReadableStream)) throw new Error("Workers AI did not return a stream");
          source = out as ReadableStream<Uint8Array>;
        } else {
          const res = await fetch(`${base}/chat/completions`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.apiKey}` },
            body: JSON.stringify({ model: cfg.model, messages, stream: true }),
            signal: req.signal,
          });
          if (!res.ok || !res.body) {
            const detail = (await res.text().catch(() => "")).slice(0, 200);
            throw new Error(`The model returned ${res.status}${detail ? `: ${detail}` : ""}`);
          }
          source = res.body;
        }
        for await (const delta of sseDeltas(source)) {
          buf += delta;
          flush(false);
        }
        flush(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "The model request failed";
        controller.enqueue(encoder.encode(`\n${ERROR_MARK}${msg.slice(0, 300)}`));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { ...HEADERS, "X-Sumwise-Mode": "live" } });
}

/** Reads a server-sent event stream (OpenAI `choices[].delta` or Workers AI `response`) and yields the text deltas. */
export async function* sseDeltas(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const dec = new TextDecoder();
  let pending = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    pending += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = pending.indexOf("\n")) >= 0) {
      const line = pending.slice(0, nl).trim();
      pending = pending.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      try {
        const json = JSON.parse(data);
        if (json.error) throw new Error(json.error.message ?? "The model reported an error");
        const delta = json.choices?.[0]?.delta?.content ?? json.response;
        if (typeof delta === "string" && delta) yield delta;
      } catch (e) {
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }
}

/** Replays a sample program a few characters at a time, like a model would. */
function demoStream(question: string): ReadableStream<Uint8Array> {
  const program = pickExample(question)?.program ?? DEMO_FALLBACK;
  return new ReadableStream({
    async start(controller) {
      for (let i = 0; i < program.length; i += 6) {
        controller.enqueue(encoder.encode(program.slice(i, i + 6)));
        await new Promise((r) => setTimeout(r, 12));
      }
      controller.close();
    },
  });
}
