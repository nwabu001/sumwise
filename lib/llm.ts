/**
 * Which model Sumwise talks to. Any OpenAI-compatible endpoint works:
 * OpenUI Gateway (THESYS_API_KEY), OpenAI (OPENAI_API_KEY), or any other
 * (LLM_BASE_URL + LLM_API_KEY, e.g. Nebius Token Factory, OpenRouter, Groq).
 * With no key, Sumwise runs in demo mode and replays sample screens.
 */
export interface LlmConfig {
  mode: "live" | "demo";
  provider: string;
  baseURL?: string;
  apiKey?: string;
  model?: string;
}

export function llmConfig(env: Record<string, string | undefined> = process.env): LlmConfig {
  if (env.LLM_API_KEY && env.LLM_BASE_URL) {
    return { mode: "live", provider: "your model", baseURL: env.LLM_BASE_URL, apiKey: env.LLM_API_KEY, model: env.LLM_MODEL || "gpt-5-mini" };
  }
  if (env.THESYS_API_KEY) {
    return { mode: "live", provider: "OpenUI Gateway", baseURL: "https://api.thesys.dev/v1", apiKey: env.THESYS_API_KEY, model: env.LLM_MODEL || "openai/gpt-5" };
  }
  if (env.OPENAI_API_KEY) {
    return { mode: "live", provider: "OpenAI", baseURL: env.OPENAI_BASE_URL, apiKey: env.OPENAI_API_KEY, model: env.LLM_MODEL || "gpt-5-mini" };
  }
  return { mode: "demo", provider: "demo" };
}

/** Models sometimes wrap output in a code fence; the renderer wants bare OpenUI Lang. */
export function stripFences(text: string): string {
  return text.replace(/^\s*```[a-zA-Z-]*\s*\n?/, "").replace(/\n?```\s*$/, "");
}

export interface Turn {
  role: "user" | "assistant";
  content: string;
}

/** Keep the request small: last few turns, assistant programs trimmed. */
export function buildMessages(system: string, history: Turn[], question: string, extra: { profile?: string; context?: unknown }) {
  const recent = history.slice(-6).map((t) => ({ role: t.role, content: t.content.slice(0, 4000) }));
  let user = question.trim().slice(0, 4000);
  if (extra.context !== undefined) user += `\n\nScreen context (numbers the user set on the previous screen): ${JSON.stringify(extra.context).slice(0, 2000)}`;
  const sys = extra.profile ? `${system}\n\n## About this user\n${extra.profile.slice(0, 800)}` : system;
  return [{ role: "system" as const, content: sys }, ...recent, { role: "user" as const, content: user }];
}

/** Tiny in-memory limiter so a public try-it link can't run up a model bill. */
const hits = new Map<string, number[]>();
export function allow(key: string, limit = Number(process.env.RATE_LIMIT_PER_10_MIN ?? 30), windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}
