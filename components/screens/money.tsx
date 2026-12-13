"use client";
import { Icon } from "@/components/icons";
import { defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";
import { useState } from "react";
import { useAsk, useCurrency, useOverride } from "../context";
import { AskButton, Card, Metric, MoneyField, PALETTE, Segmented } from "../ui";
import { AreaChart, Bar, Donut } from "../charts";
import { byCategory, debtPayoff, loanSummary, received, splitBill, type DebtInput } from "@/lib/finance";
import { money, monthLabel, months, normCurrency, num, pct } from "@/lib/format";
import { list, n, s } from "@/lib/nodes";

/* ---------------- Loans ---------------- */

export const LoanOffer = defineComponent({
  name: "LoanOffer",
  description: "One loan or financing offer. annualRate in percent per year; fees are one-off upfront costs.",
  props: z.object({ name: z.string(), amount: z.number(), annualRate: z.number(), months: z.number(), fees: z.number().optional() }),
  component: () => null,
});

export const LoanCompare = defineComponent({
  name: "LoanCompare",
  description: "Compare 1 to 3 loan, car-finance, mortgage or buy-now-pay-later offers side by side: monthly payment, total interest, true total cost. Highlights the cheapest.",
  props: z.object({ offers: z.array(LoanOffer.ref) }),
  component: ({ props, statementId }) => <Loans offers={props.offers} id={statementId} />,
});

type Offer = { name: string; amount: number; annualRate: number; months: number; fees?: number };

function Loans({ offers, id }: { offers: unknown; id?: string }) {
  const cur = useCurrency();
  const { ask } = useAsk();
  const base = list<Offer>(offers);
  const [edits, setEdits] = useOverride<Record<number, Partial<Offer>>>(id, "edits", {});
  const [open, setOpen] = useState<number | null>(null);
  const rows = base.map((o, i) => ({ ...o, ...(edits[i] ?? {}) }));
  const sums = rows.map((o) => loanSummary(n(o.amount), n(o.annualRate), Math.max(1, n(o.months, 12)), n(o.fees)));
  const best = sums.length ? sums.reduce((b, x, i) => (x.totalCost < sums[b].totalCost ? i : b), 0) : -1;
  const maxCost = Math.max(1, ...sums.map((x) => x.totalCost));
  const edit = (i: number, k: keyof Offer, v: number) => setEdits({ ...edits, [i]: { ...(edits[i] ?? {}), [k]: v } });
  return (
    <Card title="Loan comparison" icon={<Icon name="scale" />}>
      <div className="offers" style={{ gridTemplateColumns: `repeat(${Math.max(1, rows.length)}, minmax(0, 1fr))` }}>
        {rows.map((o, i) => (
          <div key={i} className={`offer ${i === best && rows.length > 1 ? "best" : ""}`}>
            {i === best && rows.length > 1 && <span className="ribbon">Cheapest overall</span>}
            <h4>{s(o.name, `Offer ${i + 1}`)}</h4>
            <p className="muted small">
              {money(n(o.amount), cur)} · {pct(n(o.annualRate))} · {n(o.months)} mo{n(o.fees) ? ` · ${money(n(o.fees), cur)} fees` : ""}
            </p>
            <Metric big label="Monthly" value={money(sums[i].monthly, cur)} />
            <Metric label="Total interest" value={money(sums[i].totalInterest, cur)} tone="warn" />
            <Metric label="You repay in total" value={money(sums[i].totalCost, cur)} />
            <Bar value={sums[i].totalCost} max={maxCost} color={i === best ? "var(--good)" : "var(--muted)"} label="Total cost" />
            <button className="link-btn" onClick={() => setOpen(open === i ? null : i)}>{open === i ? "Done" : "Adjust"}</button>
            {open === i && (
              <div className="stack">
                <MoneyField label="Amount" value={n(o.amount)} onChange={(v) => edit(i, "amount", v)} />
                <MoneyField label="Rate a year" kind="percent" value={n(o.annualRate)} onChange={(v) => edit(i, "annualRate", v)} max={80} />
                <MoneyField label="Length" kind="months" value={n(o.months)} min={1} max={360} onChange={(v) => edit(i, "months", v)} />
                <MoneyField label="Fees" value={n(o.fees)} onChange={(v) => edit(i, "fees", v)} />
              </div>
            )}
          </div>
        ))}
      </div>
      {rows.length > 1 && best >= 0 && (
        <p className="muted small">
          {s(rows[best].name)} saves {money(Math.max(...sums.map((x) => x.totalCost)) - sums[best].totalCost, cur)} over the most expensive offer.
        </p>
      )}
      <AskButton onClick={() => ask("What should I check before I sign this loan?", { offers: rows, currency: cur })}>What to check before signing</AskButton>
    </Card>
  );
}

/* ---------------- Debt payoff ---------------- */

export const Debt = defineComponent({
  name: "Debt",
  description: "One debt: current balance, annual interest rate in percent, minimum monthly payment.",
  props: z.object({ name: z.string(), balance: z.number(), annualRate: z.number(), minPayment: z.number() }),
  component: () => null,
});

export const DebtPayoff = defineComponent({
  name: "DebtPayoff",
  description: "Plan to clear several debts with one monthly budget. Compares avalanche (highest rate first) with snowball (smallest balance first): debt-free date and total interest.",
  props: z.object({ debts: z.array(Debt.ref), monthlyBudget: z.number(), strategy: z.enum(["avalanche", "snowball"]).optional() }),
  component: ({ props, statementId }) => <Debts {...props} id={statementId} />,
});

function Debts(p: { debts?: unknown; monthlyBudget?: number; strategy?: "avalanche" | "snowball"; id?: string }) {
  const cur = useCurrency();
  const debts = list<DebtInput>(p.debts).map((d, i) => ({ name: s(d.name, `Debt ${i + 1}`), balance: n(d.balance), annualRate: n(d.annualRate), minPayment: n(d.minPayment) }));
  const minTotal = debts.reduce((x, d) => x + d.minPayment, 0);
  const [budget, setBudget] = useOverride(p.id, "budget", n(p.monthlyBudget, minTotal));
  const [strategy, setStrategy] = useOverride<"avalanche" | "snowball">(p.id, "strategy", p.strategy ?? "avalanche");
  const a = debtPayoff(debts, budget, "avalanche");
  const sn = debtPayoff(debts, budget, "snowball");
  const cur_ = strategy === "avalanche" ? a : sn;
  const other = strategy === "avalanche" ? sn : a;
  const saved = other.totalInterest - cur_.totalInterest;
  const total = debts.reduce((x, d) => x + d.balance, 0);
  return (
    <Card title="Your way out of debt" icon={<Icon name="mountain" />} aside={<Segmented label="Strategy" value={strategy} onChange={setStrategy} options={[{ value: "avalanche", label: "Highest rate first" }, { value: "snowball", label: "Smallest first" }]} />}>
      {!cur_.feasible ? (
        <div className="verdict tone-bad" role="status">
          <span className="verdict-dot" aria-hidden />
          <div>
            <strong>This budget doesn't cover the minimum payments</strong>
            <p>The minimums add up to {money(minTotal, cur)} a month. Raise the budget below to see a plan.</p>
          </div>
        </div>
      ) : (
        <div className="metrics">
          <Metric big label="Debt-free in" value={months(cur_.months)} tone="good" hint={`around ${monthLabel(cur_.months)}`} />
          <Metric label="Interest you'll pay" value={money(cur_.totalInterest, cur)} tone="warn" />
          <Metric label="Versus the other way" value={Math.abs(saved) < 1 ? "Same result" : saved >= 0 ? `${money(saved, cur)} less` : `${money(-saved, cur)} more`} tone={saved >= 0 ? "good" : "warn"} hint={strategy === "snowball" && saved < 0 ? "small wins first can keep you going" : undefined} />
        </div>
      )}
      <ol className="debt-list">
        {cur_.order.map((name, idx) => {
          const d = debts.find((x) => x.name === name)!;
          return (
            <li key={name}>
              <span className="debt-rank">{idx + 1}</span>
              <div className="debt-main">
                <strong>{name}</strong>
                <span className="muted small">{money(d.balance, cur)} at {pct(d.annualRate)} · min {money(d.minPayment, cur)}</span>
                <Bar value={d.balance} max={Math.max(1, total)} color={PALETTE[idx % PALETTE.length]} />
              </div>
              <span className="debt-when">{cur_.clearedAt[name] ? `Cleared ${monthLabel(cur_.clearedAt[name])}` : "—"}</span>
            </li>
          );
        })}
      </ol>
      <MoneyField label="Monthly amount for debts" value={budget} onChange={setBudget} min={0} max={Math.max(minTotal * 3, budget * 1.5, 10)} />
    </Card>
  );
}

/* ---------------- Bill split ---------------- */

export const BillItem = defineComponent({
  name: "BillItem",
  description: "A line on a bill. sharedBy lists who had it; leave it out when everyone shares.",
  props: z.object({ label: z.string(), amount: z.number(), sharedBy: z.array(z.string()).optional() }),
  component: () => null,
});

export const BillSplit = defineComponent({
  name: "BillSplit",
  description: "Split a bill or shared costs between people. Tap names on each line to change who shares it. servicePercent and taxPercent are added in proportion.",
  props: z.object({ people: z.array(z.string()), items: z.array(BillItem.ref), servicePercent: z.number().optional(), taxPercent: z.number().optional() }),
  component: ({ props, statementId }) => <Split {...props} id={statementId} />,
});

function Split(p: { people?: string[]; items?: unknown; servicePercent?: number; taxPercent?: number; id?: string }) {
  const cur = useCurrency();
  const people = (p.people ?? []).filter(Boolean);
  const items = list<{ label: string; amount: number; sharedBy?: string[] }>(p.items).map((it) => ({ label: s(it.label), amount: n(it.amount), sharedBy: it.sharedBy ?? [] }));
  const [who, setWho] = useOverride<Record<number, string[]>>(p.id, "who", {});
  const [service, setService] = useOverride(p.id, "service", n(p.servicePercent));
  const [tax, setTax] = useOverride(p.id, "tax", n(p.taxPercent));
  const [copied, setCopied] = useState(false);
  const eff = items.map((it, i) => ({ ...it, sharedBy: who[i] ?? (it.sharedBy.length ? it.sharedBy : people) }));
  const r = splitBill(eff, people, service, tax);
  const toggle = (i: number, person: string) => {
    const curr = eff[i].sharedBy;
    const next = curr.includes(person) ? curr.filter((x) => x !== person) : [...curr, person];
    setWho({ ...who, [i]: next.length ? next : curr });
  };
  const summary = people.map((x) => `${x}: ${money(r.perPerson[x] ?? 0, cur, { cents: true })}`).join("\n");
  return (
    <Card title="Who owes what" icon={<Icon name="split" />} aside={<span className="pill">{money(r.total, cur, { cents: true })} total</span>}>
      <div className="people-totals">
        {people.map((x, i) => (
          <div key={x} className="person">
            <span className="avatar" style={{ background: PALETTE[i % PALETTE.length] }}>{x.slice(0, 1).toUpperCase()}</span>
            <span className="person-name">{x}</span>
            <strong>{money(r.perPerson[x] ?? 0, cur, { cents: true })}</strong>
          </div>
        ))}
      </div>
      <ul className="bill-lines">
        {eff.map((it, i) => (
          <li key={i}>
            <div className="bill-line-top">
              <span>{it.label}</span>
              <span className="mono">{money(it.amount, cur, { cents: true })}</span>
            </div>
            <div className="tags" role="group" aria-label={`Who shares ${it.label}`}>
              {people.map((x, j) => (
                <button key={x} className={`tag ${it.sharedBy.includes(x) ? "on" : ""}`} style={{ ["--c" as string]: PALETTE[j % PALETTE.length] }} aria-pressed={it.sharedBy.includes(x)} onClick={() => toggle(i, x)}>
                  {x}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="grid-2">
        <MoneyField label="Service charge" kind="percent" value={service} onChange={setService} max={25} />
        <MoneyField label="Tax / VAT" kind="percent" value={tax} onChange={setTax} max={25} />
      </div>
      <button
        className="ghost-btn"
        onClick={() => {
          navigator.clipboard?.writeText(summary).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          });
        }}
      >
        {copied ? "Copied ✓" : "Copy summary for the group chat"}
      </button>
    </Card>
  );
}

/* ---------------- Budget ---------------- */

export const Bucket = defineComponent({
  name: "Bucket",
  description: "A budget line. kind: needs | wants | savings | debt.",
  props: z.object({ name: z.string(), amount: z.number(), kind: z.enum(["needs", "wants", "savings", "debt"]) }),
  component: () => null,
});

export const BudgetPlanner = defineComponent({
  name: "BudgetPlanner",
  description: "A monthly budget from take-home income: buckets the user can resize, with what's left unassigned and the needs/wants/savings split.",
  props: z.object({ monthlyIncome: z.number(), buckets: z.array(Bucket.ref) }),
  component: ({ props, statementId }) => <Budget {...props} id={statementId} />,
});

const KIND_COLOR: Record<string, string> = { needs: "#2f7d5b", wants: "#d98b2b", savings: "#5b6cd9", debt: "#c2477a" };

function Budget(p: { monthlyIncome?: number; buckets?: unknown; id?: string }) {
  const cur = useCurrency();
  const base = list<{ name: string; amount: number; kind: string }>(p.buckets);
  const [income, setIncome] = useOverride(p.id, "income", n(p.monthlyIncome));
  const [amounts, setAmounts] = useOverride<Record<number, number>>(p.id, "amounts", {});
  const rows = base.map((b, i) => ({ name: s(b.name), kind: s(b.kind, "needs"), amount: amounts[i] ?? n(b.amount) }));
  const assigned = rows.reduce((x, r) => x + r.amount, 0);
  const left = income - assigned;
  const kinds = ["needs", "wants", "savings", "debt"].map((k) => ({ label: k, value: rows.filter((r) => r.kind === k).reduce((x, r) => x + r.amount, 0), color: KIND_COLOR[k] })).filter((k) => k.value > 0);
  return (
    <Card title="Monthly budget" icon={<Icon name="grid" />} aside={<span className={`pill ${left < 0 ? "tone-bad" : ""}`}>{left >= 0 ? `${money(left, cur)} unassigned` : `${money(-left, cur)} over`}</span>}>
      <div className="budget-top">
        <Donut parts={kinds} label={money(assigned, cur, { compact: true })} sub={`of ${money(income, cur, { compact: true })}`} />
        <div className="legend col">
          {kinds.map((k) => (
            <span key={k.label}>
              <i style={{ background: k.color }} />
              <b className="cap">{k.label}</b> {income > 0 ? pct((100 * k.value) / income, 0) : "—"}
            </span>
          ))}
        </div>
        <div className="budget-income">
          <MoneyField label="Take-home a month" value={income} onChange={setIncome} />
        </div>
      </div>
      <div className="bucket-list">
        {rows.map((r, i) => (
          <div key={i} className="bucket">
            <span className="bucket-dot" style={{ background: KIND_COLOR[r.kind] ?? "var(--muted)" }} />
            <MoneyField label={r.name} value={r.amount} onChange={(v) => setAmounts({ ...amounts, [i]: v })} max={Math.max(income * 0.6, r.amount * 2, 10)} />
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ---------------- Spending ---------------- */

export const Txn = defineComponent({
  name: "Txn",
  description: "One transaction the user pasted or described. amount is positive for money spent. date as written by the user.",
  props: z.object({ date: z.string(), merchant: z.string(), amount: z.number(), category: z.string() }),
  component: () => null,
});

export const SpendingBreakdown = defineComponent({
  name: "SpendingBreakdown",
  description: "Where the money went, from transactions the user pasted. Groups by category (Food, Transport, Bills, Shopping, Fun, Transfers, Other...). Tap a category to see its lines.",
  props: z.object({ transactions: z.array(Txn.ref), period: z.string().optional() }),
  component: ({ props }) => <Spending {...props} />,
});

function Spending(p: { transactions?: unknown; period?: string }) {
  const cur = useCurrency();
  const { ask } = useAsk();
  const txns = list<{ date: string; merchant: string; amount: number; category: string }>(p.transactions).map((t) => ({ date: s(t.date), merchant: s(t.merchant), amount: Math.abs(n(t.amount)), category: s(t.category, "Other") }));
  const cats = byCategory(txns);
  const total = cats.reduce((x, c) => x + c.total, 0);
  const [sel, setSel] = useState<string | null>(null);
  const shown = sel ? txns.filter((t) => t.category === sel) : txns;
  const top = [...txns].sort((a, b) => b.amount - a.amount)[0];
  return (
    <Card title={`Where your money went${p.period ? `, ${p.period}` : ""}`} icon={<Icon name="pie" />}>
      <div className="spend-top">
        <Donut parts={cats.map((c, i) => ({ label: c.category, value: c.total, color: PALETTE[i % PALETTE.length] }))} label={money(total, cur, { compact: true })} sub={`${txns.length} payments`} />
        <div className="cat-list">
          {cats.map((c, i) => (
            <button key={c.category} className={`cat ${sel === c.category ? "on" : ""}`} onClick={() => setSel(sel === c.category ? null : c.category)} aria-pressed={sel === c.category}>
              <i style={{ background: PALETTE[i % PALETTE.length] }} />
              <span>{c.category}</span>
              <span className="muted small">{total ? pct((100 * c.total) / total, 0) : ""}</span>
              <b>{money(c.total, cur)}</b>
            </button>
          ))}
        </div>
      </div>
      {top && !sel && <p className="muted small">Biggest single payment: {top.merchant}, {money(top.amount, cur)}.</p>}
      <table className="txns">
        <thead>
          <tr><th>Date</th><th>Where</th><th>Category</th><th className="r">Amount</th></tr>
        </thead>
        <tbody>
          {shown.map((t, i) => (
            <tr key={i}><td className="muted">{t.date}</td><td>{t.merchant}</td><td><span className="pill subtle">{t.category}</span></td><td className="r mono">{money(t.amount, cur, { cents: true })}</td></tr>
          ))}
        </tbody>
      </table>
      {cats[0] && <AskButton onClick={() => ask(`How can I spend less on ${cats[0].category}?`, { category: cats[0].category, total: cats[0].total, currency: cur })}>Ways to cut {cats[0].category}</AskButton>}
    </Card>
  );
}

/* ---------------- Sending money ---------------- */

export const Quote = defineComponent({
  name: "Quote",
  description: "A transfer quote: rate is units of receive currency per 1 send currency; fee is in the send currency.",
  props: z.object({ provider: z.string(), rate: z.number(), fee: z.number(), speed: z.string().optional() }),
  component: () => null,
});

export const TransferCompare = defineComponent({
  name: "TransferCompare",
  description:
    "Compare ways to send money abroad by what actually arrives. Use ONLY quotes the user gave you; if they gave none, include 2-3 rows with provider names they mentioned and rate 0 so they can type real quotes in.",
  props: z.object({ sendAmount: z.number(), sendCurrency: z.string(), receiveCurrency: z.string(), quotes: z.array(Quote.ref) }),
  component: ({ props, statementId }) => <Transfer {...props} id={statementId} />,
});

function Transfer(p: { sendAmount?: number; sendCurrency?: string; receiveCurrency?: string; quotes?: unknown; id?: string }) {
  const from = normCurrency(p.sendCurrency);
  const to = normCurrency(p.receiveCurrency);
  const base = list<{ provider: string; rate: number; fee: number; speed?: string }>(p.quotes);
  const [amount, setAmount] = useOverride(p.id, "amount", n(p.sendAmount));
  const [edits, setEdits] = useOverride<Record<number, { rate?: number; fee?: number }>>(p.id, "edits", {});
  const rows = base.map((q, i) => ({ provider: s(q.provider, `Option ${i + 1}`), speed: q.speed, rate: edits[i]?.rate ?? n(q.rate), fee: edits[i]?.fee ?? n(q.fee) }));
  const got = rows.map((q) => received(amount, q.rate, q.fee));
  const best = got.reduce((b, x, i) => (x > got[b] ? i : b), 0);
  const maxGot = Math.max(1, ...got);
  const set = (i: number, k: "rate" | "fee", v: number) => setEdits({ ...edits, [i]: { ...(edits[i] ?? {}), [k]: v } });
  return (
    <Card title={`Sending ${from} → ${to}`} icon={<Icon name="transfer" />} aside={<span className="pill">quotes you entered</span>}>
      <MoneyField label={`You send (${from})`} value={amount} onChange={setAmount} />
      <ul className="quotes">
        {rows.map((q, i) => (
          <li key={i} className={i === best && got[i] > 0 && rows.length > 1 ? "best" : ""}>
            <div className="quote-head">
              <strong>{q.provider}</strong>
              {q.speed && <span className="muted small">{q.speed}</span>}
              {i === best && got[i] > 0 && rows.length > 1 && <span className="ribbon inline">Most arrives</span>}
            </div>
            <div className="quote-body">
              <label className="mini">
                Rate
                <input inputMode="decimal" value={q.rate || ""} placeholder="type rate" onChange={(e) => set(i, "rate", parseFloat(e.target.value) || 0)} />
              </label>
              <label className="mini">
                Fee ({from})
                <input inputMode="decimal" value={q.fee || ""} placeholder="0" onChange={(e) => set(i, "fee", parseFloat(e.target.value) || 0)} />
              </label>
              <div className="quote-got">
                <span className="muted small">Arrives</span>
                <b>{q.rate > 0 ? money(got[i], to) : "—"}</b>
              </div>
            </div>
            <Bar value={got[i]} max={maxGot} color={i === best ? "var(--good)" : "var(--muted)"} />
            {i !== best && got[best] > 0 && q.rate > 0 && <p className="muted small">{money(got[best] - got[i], to)} less than the best option</p>}
          </li>
        ))}
      </ul>
      <p className="muted small">Rates move all day. Check each provider's live quote before you send; Sumwise only does the maths on the numbers here.</p>
    </Card>
  );
}

export { num };
