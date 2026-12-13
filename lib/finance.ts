/**
 * Deterministic money math. The model chooses the screen and its starting
 * numbers; every figure a person sees is computed here, never by the model.
 */

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const safe = (n: unknown, fallback = 0): number =>
  typeof n === "number" && Number.isFinite(n) ? n : fallback;
export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Monthly payment for an amortising loan. */
export function monthlyPayment(principal: number, annualRatePct: number, months: number): number {
  if (months <= 0) return principal;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

export interface LoanSummary {
  monthly: number;
  totalInterest: number;
  totalCost: number;
  fees: number;
  /** Remaining balance at the end of each month. */
  balances: number[];
}

export function loanSummary(principal: number, annualRatePct: number, months: number, fees = 0): LoanSummary {
  const m = Math.max(1, Math.round(months));
  const monthly = monthlyPayment(principal, annualRatePct, m);
  const r = annualRatePct / 100 / 12;
  const balances: number[] = [];
  let bal = principal;
  for (let i = 0; i < m; i++) {
    bal = bal * (1 + r) - monthly;
    balances.push(Math.max(0, bal));
  }
  const totalPaid = monthly * m;
  return {
    monthly,
    totalInterest: totalPaid - principal,
    totalCost: totalPaid + fees,
    fees,
    balances,
  };
}

/** Monthly contribution needed to reach `target` in `months`, growing at `annualRatePct`. */
export function monthlyToReach(target: number, saved: number, months: number, annualRatePct = 0): number {
  const m = Math.max(1, Math.round(months));
  const r = annualRatePct / 100 / 12;
  const fvSaved = saved * Math.pow(1 + r, m);
  const gap = target - fvSaved;
  if (gap <= 0) return 0;
  if (r === 0) return gap / m;
  return (gap * r) / (Math.pow(1 + r, m) - 1);
}

/** Months needed to reach target with a fixed monthly contribution. Infinity if never. */
export function monthsToReach(target: number, saved: number, monthly: number, annualRatePct = 0, cap = 1200): number {
  if (saved >= target) return 0;
  const r = annualRatePct / 100 / 12;
  let bal = saved;
  for (let i = 1; i <= cap; i++) {
    bal = bal * (1 + r) + monthly;
    if (bal >= target - 1e-6) return i;
  }
  return Infinity;
}

/** Balance path for savings: value at the end of each month. */
export function savingsPath(saved: number, monthly: number, months: number, annualRatePct = 0): number[] {
  const r = annualRatePct / 100 / 12;
  const out: number[] = [];
  let bal = saved;
  for (let i = 0; i < months; i++) {
    bal = bal * (1 + r) + monthly;
    out.push(bal);
  }
  return out;
}

export interface GrowthPoint {
  year: number;
  contributed: number;
  value: number;
  realValue: number;
}

export function growthProjection(
  initial: number,
  monthly: number,
  annualRatePct: number,
  years: number,
  inflationPct = 0,
): GrowthPoint[] {
  const r = annualRatePct / 100 / 12;
  const out: GrowthPoint[] = [{ year: 0, contributed: initial, value: initial, realValue: initial }];
  let bal = initial;
  let contributed = initial;
  const y = Math.max(1, Math.round(years));
  for (let m = 1; m <= y * 12; m++) {
    bal = bal * (1 + r) + monthly;
    contributed += monthly;
    if (m % 12 === 0) {
      const yr = m / 12;
      out.push({
        year: yr,
        contributed,
        value: bal,
        realValue: bal / Math.pow(1 + inflationPct / 100, yr),
      });
    }
  }
  return out;
}

export type Tone = "good" | "warn" | "bad";

export interface AffordResult {
  surplus: number;
  monthsToSave: number;
  /** Savings left if bought today with cash. */
  cashLeft: number;
  /** Months of costs still covered after buying with cash. */
  bufferMonths: number;
  /** Instalment share of monthly surplus (when paying over months). */
  instalment: number;
  tone: Tone;
  headline: string;
}

/**
 * A purchase is "comfortable" when it can be paid without dropping below
 * three months of costs, or when the instalment fits in half the surplus.
 */
export function affordability(
  price: number,
  monthlyIncome: number,
  monthlyCosts: number,
  savings: number,
  payOverMonths = 0,
): AffordResult {
  const surplus = monthlyIncome - monthlyCosts;
  const cashLeft = savings - price;
  const bufferMonths = monthlyCosts > 0 ? cashLeft / monthlyCosts : cashLeft > 0 ? Infinity : 0;
  const instalment = payOverMonths > 0 ? price / payOverMonths : 0;
  const monthsToSave = price <= savings ? 0 : surplus > 0 ? Math.ceil((price - savings) / surplus) : Infinity;

  let tone: Tone;
  let headline: string;
  if (payOverMonths > 0) {
    if (surplus <= 0) {
      tone = "bad";
      headline = "Your costs already use all your income";
    } else if (instalment <= surplus * 0.5) {
      tone = "good";
      headline = "The instalments fit comfortably";
    } else if (instalment <= surplus) {
      tone = "warn";
      headline = "It fits, but it leaves little room";
    } else {
      tone = "bad";
      headline = "The instalments are more than you have left each month";
    }
  } else if (cashLeft >= 0 && bufferMonths >= 3) {
    tone = "good";
    headline = "Yes, you can buy it and keep a safety buffer";
  } else if (cashLeft >= 0) {
    tone = "warn";
    headline = "You can pay, but your safety buffer gets thin";
  } else if (Number.isFinite(monthsToSave)) {
    tone = "bad";
    headline = "Not yet, but you can save for it";
  } else {
    tone = "bad";
    headline = "Not yet: you have no monthly surplus to save from";
  }
  return { surplus, monthsToSave, cashLeft, bufferMonths, instalment, tone, headline };
}

export interface SplitItem {
  label: string;
  amount: number;
  /** People sharing this item; empty means everyone. */
  sharedBy: string[];
}

/** Per-person totals. Service and tax are spread in proportion to each share. */
export function splitBill(
  items: SplitItem[],
  people: string[],
  servicePct = 0,
  taxPct = 0,
): { perPerson: Record<string, number>; subtotal: number; total: number } {
  const base: Record<string, number> = Object.fromEntries(people.map((p) => [p, 0]));
  let subtotal = 0;
  for (const it of items) {
    const who = it.sharedBy.filter((p) => p in base);
    const group = who.length ? who : people;
    if (!group.length) continue;
    subtotal += it.amount;
    for (const p of group) base[p] += it.amount / group.length;
  }
  const mult = 1 + servicePct / 100 + taxPct / 100;
  const perPerson = Object.fromEntries(Object.entries(base).map(([p, v]) => [p, v * mult]));
  return { perPerson, subtotal, total: subtotal * mult };
}

export interface DebtInput {
  name: string;
  balance: number;
  annualRate: number;
  minPayment: number;
}

export interface PayoffResult {
  months: number;
  totalInterest: number;
  /** Month in which each debt is cleared, in input order. */
  clearedAt: Record<string, number>;
  order: string[];
  feasible: boolean;
}

/** Simulate paying debts with a fixed monthly budget (avalanche or snowball). */
export function debtPayoff(
  debts: DebtInput[],
  monthlyBudget: number,
  strategy: "avalanche" | "snowball",
  cap = 600,
): PayoffResult {
  const ds = debts.map((d) => ({ ...d, bal: d.balance }));
  const minTotal = ds.reduce((s, d) => s + d.minPayment, 0);
  const order = [...ds]
    .sort((a, b) => (strategy === "avalanche" ? b.annualRate - a.annualRate : a.balance - b.balance))
    .map((d) => d.name);
  const clearedAt: Record<string, number> = {};
  let totalInterest = 0;
  if (monthlyBudget < minTotal || monthlyBudget <= 0) {
    return { months: Infinity, totalInterest: Infinity, clearedAt, order, feasible: false };
  }
  let month = 0;
  while (ds.some((d) => d.bal > 0.005) && month < cap) {
    month++;
    for (const d of ds) {
      if (d.bal <= 0) continue;
      const interest = (d.bal * d.annualRate) / 100 / 12;
      d.bal += interest;
      totalInterest += interest;
    }
    let pot = monthlyBudget;
    for (const d of ds) {
      if (d.bal <= 0) continue;
      const pay = Math.min(d.minPayment, d.bal, pot);
      d.bal -= pay;
      pot -= pay;
    }
    for (const name of order) {
      if (pot <= 0) break;
      const d = ds.find((x) => x.name === name)!;
      if (d.bal <= 0) continue;
      const pay = Math.min(d.bal, pot);
      d.bal -= pay;
      pot -= pay;
    }
    for (const d of ds) if (d.bal <= 0.005 && clearedAt[d.name] === undefined) clearedAt[d.name] = month;
  }
  const feasible = ds.every((d) => d.bal <= 0.005);
  return { months: feasible ? month : Infinity, totalInterest, clearedAt, order, feasible };
}

/** Amount received for a transfer quote. Fee is charged in the send currency. */
export function received(sendAmount: number, rate: number, fee: number): number {
  return Math.max(0, (sendAmount - fee) * rate);
}

export function runwayMonths(savings: number, monthlySpend: number, monthlyIncome = 0): number {
  const burn = monthlySpend - monthlyIncome;
  if (burn <= 0) return Infinity;
  return savings / burn;
}

export interface CategoryTotal {
  category: string;
  total: number;
  count: number;
}

export function byCategory(txns: { category: string; amount: number }[]): CategoryTotal[] {
  const map = new Map<string, CategoryTotal>();
  for (const t of txns) {
    const key = t.category?.trim() || "Other";
    const cur = map.get(key) ?? { category: key, total: 0, count: 0 };
    cur.total += Math.abs(t.amount);
    cur.count += 1;
    map.set(key, cur);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}
