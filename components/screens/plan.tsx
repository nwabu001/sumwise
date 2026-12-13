"use client";
import { Icon } from "@/components/icons";
import { defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";
import { useAsk, useCurrency, useOverride } from "../context";
import { AskButton, Card, Metric, MoneyField, Segmented } from "../ui";
import { AreaChart } from "../charts";
import { affordability, growthProjection, monthlyToReach, monthsToReach, runwayMonths, savingsPath } from "@/lib/finance";
import { money, monthLabel, months, pct } from "@/lib/format";
import { n, s } from "@/lib/nodes";

/* ---------------- Can I afford it? ---------------- */

export const AffordabilityCheck = defineComponent({
  name: "AffordabilityCheck",
  description:
    "Can I afford X? Live verdict from price, monthly take-home income, monthly costs and savings. payOverMonths > 0 tests paying in instalments instead of cash.",
  props: z.object({
    item: z.string(),
    price: z.number(),
    monthlyIncome: z.number(),
    monthlyCosts: z.number(),
    savings: z.number(),
    payOverMonths: z.number().optional(),
  }),
  component: ({ props, statementId }) => <Afford {...props} id={statementId} />,
});

function Afford(p: { item?: string; price?: number; monthlyIncome?: number; monthlyCosts?: number; savings?: number; payOverMonths?: number; id?: string }) {
  const cur = useCurrency();
  const { ask } = useAsk();
  const [price, setPrice] = useOverride(p.id, "price", n(p.price));
  const [income, setIncome] = useOverride(p.id, "income", n(p.monthlyIncome));
  const [costs, setCosts] = useOverride(p.id, "costs", n(p.monthlyCosts));
  const [savings, setSavings] = useOverride(p.id, "savings", n(p.savings));
  const [mode, setMode] = useOverride<"cash" | "instalments">(p.id, "mode", n(p.payOverMonths) > 0 ? "instalments" : "cash");
  const [over, setOver] = useOverride(p.id, "over", n(p.payOverMonths, 6) || 6);
  const r = affordability(price, income, costs, savings, mode === "instalments" ? over : 0);
  return (
    <Card title={`Affordability: ${s(p.item, "this purchase")}`} icon={<Icon name="afford" />} aside={<Segmented label="How you'd pay" value={mode} onChange={setMode} options={[{ value: "cash", label: "Pay cash" }, { value: "instalments", label: "Instalments" }]} />}>
      <div className={`verdict tone-${r.tone}`} role="status" aria-live="polite">
        <span className="verdict-dot" aria-hidden />
        <div>
          <strong>{r.headline}</strong>
          <p>
            {mode === "cash"
              ? r.cashLeft >= 0
                ? `After buying, ${money(r.cashLeft, cur)} stays in savings, about ${months(r.bufferMonths)} of costs.`
                : `You're ${money(-r.cashLeft, cur)} short today. At ${money(Math.max(0, r.surplus), cur)} a month spare, that's ${months(r.monthsToSave)} away (${monthLabel(r.monthsToSave)}).`
              : `${money(r.instalment, cur)} a month for ${over} months, out of ${money(r.surplus, cur)} spare each month.`}
          </p>
        </div>
      </div>
      <div className="grid-2">
        <MoneyField label="Price" value={price} onChange={setPrice} />
        <MoneyField label="Savings today" value={savings} onChange={setSavings} />
        <MoneyField label="Monthly take-home" value={income} onChange={setIncome} />
        <MoneyField label="Monthly costs" value={costs} onChange={setCosts} />
        {mode === "instalments" && <MoneyField label="Pay over" kind="months" value={over} min={1} max={36} onChange={setOver} />}
      </div>
      <div className="metrics">
        <Metric label="Spare each month" value={money(r.surplus, cur)} tone={r.surplus > 0 ? "good" : "bad"} />
        <Metric label="Price vs. a month's income" value={income > 0 ? `${(price / income).toFixed(1)}×` : "—"} />
        <Metric label="Safety buffer after" value={mode === "cash" && r.cashLeft >= 0 ? months(r.bufferMonths) : "—"} hint="months of costs covered" />
      </div>
      {r.tone !== "good" && <AskButton onClick={() => ask(`Make me a plan to afford the ${s(p.item, "item")} sooner`, { price, income, costs, savings, currency: cur })}>Plan a way to get there</AskButton>}
    </Card>
  );
}

/* ---------------- Savings goal ---------------- */

export const SavingsGoal = defineComponent({
  name: "SavingsGoal",
  description:
    "Saving toward a target by a deadline. Computes the monthly amount needed and the finish date; the user drags the monthly amount. annualRate is the yearly interest on savings (0 if unknown).",
  props: z.object({
    goal: z.string(),
    target: z.number(),
    saved: z.number(),
    months: z.number().describe("Months until the deadline"),
    annualRate: z.number().optional(),
  }),
  component: ({ props, statementId }) => <Goal {...props} id={statementId} />,
});

function Goal(p: { goal?: string; target?: number; saved?: number; months?: number; annualRate?: number; id?: string }) {
  const cur = useCurrency();
  const target = n(p.target);
  const [saved, setSaved] = useOverride(p.id, "saved", n(p.saved));
  const [deadline, setDeadline] = useOverride(p.id, "deadline", Math.max(1, n(p.months, 12)));
  const [rate, setRate] = useOverride(p.id, "rate", n(p.annualRate));
  const needed = monthlyToReach(target, saved, deadline, rate);
  const [monthly, setMonthly] = useOverride<number | null>(p.id, "monthly", null);
  const m = monthly ?? Math.ceil(needed);
  const eta = monthsToReach(target, saved, m, rate);
  const horizon = Math.min(240, Math.max(deadline, Number.isFinite(eta) ? eta : deadline) + 2);
  const path = [saved, ...savingsPath(saved, m, horizon, rate)];
  const onTrack = eta <= deadline;
  const progress = target > 0 ? Math.min(100, (100 * saved) / target) : 0;
  return (
    <Card title={s(p.goal, "Savings goal")} icon={<Icon name="target" />} aside={<span className="pill">{money(target, cur)}</span>}>
      <div className="progress" aria-label={`${Math.round(progress)}% saved`}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <div className="metrics">
        <Metric big label="Save each month" value={money(Math.ceil(needed), cur)} tone="accent" hint={`to finish by ${monthLabel(deadline)}`} />
        <Metric label="At your amount you finish" value={monthLabel(eta)} tone={onTrack ? "good" : "warn"} hint={Number.isFinite(eta) ? months(eta) : "add a monthly amount"} />
        <Metric label="Already saved" value={`${Math.round(progress)}%`} />
      </div>
      <AreaChart
        series={[{ label: "Projected savings", values: path, color: "var(--accent)", fill: true }]}
        marker={{ y: target, label: `Goal ${money(target, cur)}` }}
        xLabels={["Today", monthLabel(horizon)]}
      />
      <div className="grid-2">
        <MoneyField label="I can put away monthly" value={m} onChange={(v) => setMonthly(v)} max={Math.max(needed * 2.5, 10)} />
        <MoneyField label="Months to deadline" kind="months" value={deadline} min={1} max={120} onChange={setDeadline} />
        <MoneyField label="Saved so far" value={saved} onChange={setSaved} max={target} />
        <MoneyField label="Interest on savings" kind="percent" value={rate} onChange={setRate} max={30} />
      </div>
    </Card>
  );
}

/* ---------------- Growth projection ---------------- */

export const GrowthProjection = defineComponent({
  name: "GrowthProjection",
  description:
    "What regular saving or investing could grow to. Shows contributions vs. growth and the value after inflation. Use cautious rates and say they are assumptions.",
  props: z.object({
    initial: z.number(),
    monthly: z.number(),
    annualRate: z.number(),
    years: z.number(),
    inflation: z.number().optional(),
  }),
  component: ({ props, statementId }) => <Growth {...props} id={statementId} />,
});

function Growth(p: { initial?: number; monthly?: number; annualRate?: number; years?: number; inflation?: number; id?: string }) {
  const cur = useCurrency();
  const [initial, setInitial] = useOverride(p.id, "initial", n(p.initial));
  const [monthly, setMonthly] = useOverride(p.id, "monthly", n(p.monthly));
  const [rate, setRate] = useOverride(p.id, "rate", n(p.annualRate, 8));
  const [years, setYears] = useOverride(p.id, "years", Math.max(1, n(p.years, 10)));
  const [infl, setInfl] = useOverride(p.id, "infl", n(p.inflation));
  const pts = growthProjection(initial, monthly, rate, years, infl);
  const last = pts[pts.length - 1];
  return (
    <Card title="What it could grow to" icon={<Icon name="growth" />} aside={<span className="pill">{pct(rate)} a year, assumed</span>}>
      <div className="metrics">
        <Metric big label={`In ${years} years`} value={money(last.value, cur)} tone="accent" />
        <Metric label="You put in" value={money(last.contributed, cur)} />
        <Metric label="Growth" value={money(last.value - last.contributed, cur)} tone="good" />
        {infl > 0 && <Metric label="In today's money" value={money(last.realValue, cur)} hint={`after ${pct(infl)} inflation`} />}
      </div>
      <AreaChart
        series={[
          { label: "Value", values: pts.map((x) => x.value), color: "var(--accent)", fill: true },
          { label: "Contributions", values: pts.map((x) => x.contributed), color: "var(--muted)", dashed: true },
          ...(infl > 0 ? [{ label: "After inflation", values: pts.map((x) => x.realValue), color: "var(--warn)" }] : []),
        ]}
        xLabels={["Now", `Year ${years}`]}
      />
      <div className="legend">
        <span><i style={{ background: "var(--accent)" }} />Value</span>
        <span><i style={{ background: "var(--muted)" }} />What you put in</span>
        {infl > 0 && <span><i style={{ background: "var(--warn)" }} />After inflation</span>}
      </div>
      <div className="grid-2">
        <MoneyField label="Starting amount" value={initial} onChange={setInitial} />
        <MoneyField label="Monthly" value={monthly} onChange={setMonthly} />
        <MoneyField label="Yearly return" kind="percent" value={rate} onChange={setRate} max={40} />
        <MoneyField label="Years" kind="years" value={years} min={1} max={50} onChange={setYears} />
        <MoneyField label="Inflation" kind="percent" value={infl} onChange={setInfl} max={40} />
      </div>
    </Card>
  );
}

/* ---------------- Runway / emergency fund ---------------- */

export const Runway = defineComponent({
  name: "Runway",
  description:
    "How long savings last if income stops or drops (emergency fund, job loss, sabbatical). monthlyIncome is any income that continues (0 if none). targetMonths is the buffer to aim for (usually 3-6).",
  props: z.object({
    savings: z.number(),
    monthlySpend: z.number(),
    monthlyIncome: z.number().optional(),
    targetMonths: z.number().optional(),
  }),
  component: ({ props, statementId }) => <RunwayView {...props} id={statementId} />,
});

function RunwayView(p: { savings?: number; monthlySpend?: number; monthlyIncome?: number; targetMonths?: number; id?: string }) {
  const cur = useCurrency();
  const [savings, setSavings] = useOverride(p.id, "savings", n(p.savings));
  const [spend, setSpend] = useOverride(p.id, "spend", n(p.monthlySpend));
  const [income, setIncome] = useOverride(p.id, "income", n(p.monthlyIncome));
  const target = Math.max(1, n(p.targetMonths, 6));
  const mo = runwayMonths(savings, spend, income);
  const cap = Math.max(target * 1.5, Number.isFinite(mo) ? mo : target);
  const tone = !Number.isFinite(mo) || mo >= target ? "good" : mo >= target / 2 ? "warn" : "bad";
  const gap = Math.max(0, target * Math.max(0, spend - income) - savings);
  return (
    <Card title="How long your money lasts" icon={<Icon name="hourglass" />}>
      <div className="runway">
        <div className="runway-track">
          <span className={`runway-fill tone-bg-${tone}`} style={{ width: `${Math.min(100, (100 * (Number.isFinite(mo) ? mo : cap)) / cap)}%` }} />
          <span className="runway-target" style={{ left: `${(100 * target) / cap}%` }}>
            <em>{target}-month goal</em>
          </span>
        </div>
      </div>
      <div className="metrics">
        <Metric big label="Your savings last" value={Number.isFinite(mo) ? months(mo) : "indefinitely"} tone={tone} hint={Number.isFinite(mo) ? `until about ${monthLabel(mo)}` : "income covers spending"} />
        <Metric label={`To reach ${target} months`} value={gap > 0 ? money(gap, cur) : "Done"} tone={gap > 0 ? "warn" : "good"} hint={gap > 0 ? "more to set aside" : undefined} />
      </div>
      <div className="grid-2">
        <MoneyField label="Savings" value={savings} onChange={setSavings} />
        <MoneyField label="Monthly spending" value={spend} onChange={setSpend} />
        <MoneyField label="Income that continues" value={income} onChange={setIncome} max={Math.max(spend, 1)} />
      </div>
    </Card>
  );
}
