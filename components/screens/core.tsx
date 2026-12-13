"use client";
import { Icon } from "@/components/icons";
import { defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";
import { CurrencyContext, useAsk, useCurrency, useStreaming } from "../context";
import { Card, Metric } from "../ui";
import { money, months, pct, num } from "@/lib/format";
import { list, n, s } from "@/lib/nodes";
import { normCurrency } from "@/lib/format";

export const Stat = defineComponent({
  name: "Stat",
  description: "One headline figure. format: money | percent | months | number.",
  props: z.object({
    label: z.string(),
    value: z.number(),
    format: z.enum(["money", "percent", "months", "number"]).optional(),
    hint: z.string().optional().describe("Short context, e.g. 'per month'"),
  }),
  component: ({ props }) => <StatView {...props} />,
});

function StatView(props: { label?: string; value?: number; format?: string; hint?: string }) {
  const cur = useCurrency();
  const v = n(props.value);
  const f = props.format ?? "money";
  const text = f === "money" ? money(v, cur) : f === "percent" ? pct(v) : f === "months" ? months(v) : num(v, 2);
  return <Metric label={s(props.label)} value={text} hint={props.hint} />;
}

export const StatRow = defineComponent({
  name: "StatRow",
  description: "Two to four headline figures side by side. Only use figures the user gave you or simple sums of them.",
  props: z.object({ stats: z.array(Stat.ref) }),
  component: ({ props, renderNode }) => <div className="stat-row">{(props.stats ?? []).map((st, i) => <div key={i}>{renderNode(st)}</div>)}</div>,
});

export const Verdict = defineComponent({
  name: "Verdict",
  description:
    "A one-line direct answer at the top of a screen. tone: good (yes / on track), warn (possible with care), bad (no / risky), info (neutral). Use only when the answer does not depend on numbers a tool screen will compute; tool screens show their own live verdict.",
  props: z.object({
    tone: z.enum(["good", "warn", "bad", "info"]),
    headline: z.string(),
    detail: z.string().optional(),
  }),
  component: ({ props }) => (
    <div className={`verdict tone-${props.tone ?? "info"}`} role="status">
      <span className="verdict-dot" aria-hidden />
      <div>
        <strong>{props.headline}</strong>
        {props.detail && <p>{props.detail}</p>}
      </div>
    </div>
  ),
});

export const Note = defineComponent({
  name: "Note",
  description: "Two or three plain sentences of explanation or a caution. Keep it short; screens do the talking.",
  props: z.object({ text: z.string(), title: z.string().optional() }),
  component: ({ props }) => (
    <div className="note">
      {props.title && <strong>{props.title}</strong>}
      <p>{props.text}</p>
    </div>
  ),
});

export const Checklist = defineComponent({
  name: "Checklist",
  description: "Steps the user can tick off, e.g. what to check before signing a loan. 3 to 7 short items.",
  props: z.object({ title: z.string(), items: z.array(z.string()) }),
  component: ({ props, statementId }) => <ChecklistView title={props.title} items={props.items} id={statementId} />,
});

import { useOverride } from "../context";
function ChecklistView({ title, items, id }: { title?: string; items?: string[]; id?: string }) {
  const [done, setDone] = useOverride<number[]>(id, "done", []);
  const all = items ?? [];
  return (
    <Card title={s(title)} icon={<Icon name="check" />} aside={<span className="pill">{done.length}/{all.length}</span>}>
      <ul className="checklist">
        {all.map((it, i) => {
          const on = done.includes(i);
          return (
            <li key={i}>
              <label className={on ? "done" : ""}>
                <input type="checkbox" checked={on} onChange={() => setDone(on ? done.filter((d) => d !== i) : [...done, i])} />
                <span>{it}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export const Screen = defineComponent({
  name: "Screen",
  description:
    "The whole answer. currency is an ISO 4217 code (NGN, USD, GBP, EUR, KES, INR...). blocks are the components that answer the question. followUps are 2-3 short next questions the user may tap.",
  props: z.object({
    title: z.string().describe("4-8 words naming what the screen answers"),
    currency: z.string(),
    blocks: z.array(z.any()),
    followUps: z.array(z.string()).optional(),
  }),
  component: ({ props, renderNode }) => <ScreenView {...props} renderNode={renderNode} />,
});

function ScreenView(props: { title?: string; currency?: string; blocks?: unknown[]; followUps?: string[]; renderNode: (v: unknown) => React.ReactNode }) {
  const { ask, busy } = useAsk();
  const streaming = useStreaming();
  const cur = normCurrency(props.currency);
  return (
    <CurrencyContext.Provider value={cur}>
      <article className="screen">
        <header className="screen-head">
          <h2>{props.title || " "}</h2>
          <span className="pill mono">{cur}</span>
        </header>
        <div className="screen-blocks">{(props.blocks ?? []).map((b, i) => <div className="block" key={i}>{props.renderNode(b)}</div>)}</div>
        {!!props.followUps?.length && (
          <footer className="followups" aria-label="Next questions">
            {props.followUps.map((q) => (
              <button key={q} className="chip" disabled={busy || streaming} onClick={() => ask(q)}>
                {q} <span aria-hidden>→</span>
              </button>
            ))}
          </footer>
        )}
      </article>
    </CurrencyContext.Provider>
  );
}

export { list };
