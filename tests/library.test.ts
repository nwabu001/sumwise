import { describe, expect, it } from "vitest";
import { createParser, createStreamingParser } from "@openuidev/react-lang";
import { library } from "@/lib/library";
import { EXAMPLES, DEMO_FALLBACK, pickExample } from "@/lib/examples";
import { SYSTEM_PROMPT } from "@/lib/generated/system-prompt";
import { buildPromptForTest } from "./helpers";

const schema = library.toJSONSchema();

describe("OpenUI library", () => {
  it("has a Screen root and every tool component", () => {
    expect(library.root).toBe("Screen");
    for (const name of ["AffordabilityCheck", "SavingsGoal", "LoanCompare", "DebtPayoff", "BillSplit", "BudgetPlanner", "SpendingBreakdown", "TransferCompare", "GrowthProjection", "Runway"]) {
      expect(Object.keys(library.components)).toContain(name);
    }
  });

  it.each([...EXAMPLES.map((e) => [e.id, e.program]), ["fallback", DEMO_FALLBACK]])("example %s parses with no errors and nothing orphaned", (_id, program) => {
    const r = createParser(schema, "Screen").parse(program);
    expect(r.meta.errors).toEqual([]);
    expect(r.meta.unresolved).toEqual([]);
    expect(r.meta.orphaned).toEqual([]);
    expect(r.root?.typeName).toBe("Screen");
  });

  it("renders progressively while streaming: the Screen shell appears from the first line", () => {
    const program = EXAMPLES[2].program;
    const sp = createStreamingParser(schema, "Screen");
    const firstLine = program.split("\n")[0] + "\n";
    const early = sp.set(firstLine);
    expect(early.root?.typeName).toBe("Screen");
    expect(early.meta.unresolved.length).toBeGreaterThan(0);
    const done = sp.set(program, true);
    expect(done.meta.unresolved).toEqual([]);
  });

  it("generated system prompt is up to date with the library", () => {
    expect(SYSTEM_PROMPT).toBe(buildPromptForTest());
    expect(SYSTEM_PROMPT).toContain("AffordabilityCheck(");
    expect(SYSTEM_PROMPT.length).toBeLessThan(20000);
  });
});

describe("demo mode routing", () => {
  it("picks the right sample for common questions", () => {
    expect(pickExample("can I afford a new phone?")?.id).toBe("afford-laptop");
    expect(pickExample("split the bill with friends")?.id).toBe("split-dinner");
    expect(pickExample("help me pay off my credit card debt")?.id).toBe("debts");
    expect(pickExample("send money to my mum abroad")?.id).toBe("transfer");
    expect(pickExample("tell me a joke")).toBeNull();
  });
});

import { allow, buildMessages, llmConfig, stripFences } from "@/lib/llm";

describe("server helpers", () => {
  it("strips code fences models sometimes add", () => {
    expect(stripFences("```openui\nroot = Screen()\n```")).toBe("root = Screen()");
    expect(stripFences("root = Screen()")).toBe("root = Screen()");
  });
  it("picks the provider from the environment", () => {
    expect(llmConfig({}).mode).toBe("demo");
    expect(llmConfig({ THESYS_API_KEY: "k" }).baseURL).toBe("https://api.thesys.dev/v1");
    expect(llmConfig({ OPENAI_API_KEY: "k" }).provider).toBe("OpenAI");
    expect(llmConfig({ LLM_BASE_URL: "https://x/v1", LLM_API_KEY: "k", LLM_MODEL: "m" }).model).toBe("m");
  });
  it("adds profile and screen context to the request", () => {
    const m = buildMessages("SYS", [{ role: "user", content: "a" }], "q", { profile: "NGN", context: { price: 5 } });
    expect(m[0].content).toContain("NGN");
    expect(m.at(-1)!.content).toContain('"price":5');
    expect(m.length).toBe(3);
  });
  it("rate-limits per caller", () => {
    for (let i = 0; i < 3; i++) expect(allow("t", 3)).toBe(true);
    expect(allow("t", 3)).toBe(false);
    expect(allow("other", 3)).toBe(true);
  });
});
