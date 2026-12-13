import { describe, expect, it } from "vitest";
import { handleChat, handleConfig, sseDeltas } from "@/lib/chat-core";
import { EXAMPLES } from "@/lib/examples";

const sse = (chunks: string[]) =>
  new ReadableStream<Uint8Array>({
    start(c) {
      const enc = new TextEncoder();
      for (const ch of chunks) c.enqueue(enc.encode(ch));
      c.close();
    },
  });

const post = (body: unknown) => new Request("http://x/api/chat", { method: "POST", body: JSON.stringify(body) });

describe("chat core", () => {
  it("reads deltas from a server-sent event stream split across chunks", async () => {
    const stream = sse([
      'data: {"choices":[{"delta":{"content":"root = "}}]}\n\nda',
      'ta: {"choices":[{"delta":{"content":"Screen("}}]}\n\n: keep-alive\n',
      "data: [DONE]\n\n",
      'data: {"choices":[{"delta":{"content":"ignored"}}]}\n\n',
    ]);
    const out: string[] = [];
    for await (const d of sseDeltas(stream)) out.push(d);
    expect(out.join("")).toBe("root = Screen(");
  });

  it("surfaces an error event from the provider", async () => {
    const stream = sse(['data: {"error":{"message":"quota exceeded"}}\n\n']);
    await expect(async () => {
      for await (const _ of sseDeltas(stream)) void _;
    }).rejects.toThrow("quota exceeded");
  });

  it("reports demo mode with no key and live mode with one", async () => {
    expect(await handleConfig({}).json()).toMatchObject({ mode: "demo" });
    expect(await handleConfig({ OPENAI_API_KEY: "k" }).json()).toMatchObject({ mode: "live", provider: "OpenAI" });
  });

  it("rejects empty or malformed questions", async () => {
    expect((await handleChat(post({ question: "  " }), {})).status).toBe(400);
    expect((await handleChat(new Request("http://x", { method: "POST", body: "{" }), {})).status).toBe(400);
  });

  it("streams the matching sample program in demo mode", async () => {
    const res = await handleChat(post({ question: "split the dinner bill" }), {});
    expect(res.headers.get("X-Sumwise-Mode")).toBe("demo");
    expect(await res.text()).toBe(EXAMPLES.find((e) => e.id === "split-dinner")!.program);
  });
});

describe("Workers AI", () => {
  const fakeAi = (chunks: string[]) => ({ run: async () => sse(chunks) });

  it("goes live through the AI binding when no key is set", async () => {
    expect(await handleConfig({ AI: fakeAi([]) }).json()).toMatchObject({ mode: "live", provider: "Workers AI" });
    expect(await handleConfig({ AI: fakeAi([]), OPENAI_API_KEY: "k" }).json()).toMatchObject({ provider: "OpenAI" });
  });

  it("streams Workers AI deltas with code fences removed", async () => {
    const ai = fakeAi(['data: {"response":"```openui\\nroot = Screen(\\"Hi\\""}\n\n', 'data: {"response":", \\"USD\\", [])\\n```"}\n\n', "data: [DONE]\n\n"]);
    const res = await handleChat(post({ question: "hello" }), { AI: ai });
    expect(res.headers.get("X-Sumwise-Mode")).toBe("live");
    expect(await res.text()).toBe('root = Screen("Hi", "USD", [])');
  });
});
