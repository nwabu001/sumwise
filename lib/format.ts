const SYMBOL_FALLBACK: Record<string, string> = { NGN: "₦", GHS: "GH₵", KES: "KSh" };

export function normCurrency(code?: string): string {
  const c = (code || "USD").toUpperCase().trim();
  return /^[A-Z]{3}$/.test(c) ? c : "USD";
}

export function money(n: number, currency = "USD", opts: { compact?: boolean; cents?: boolean } = {}): string {
  if (!Number.isFinite(n)) return "—";
  const cur = normCurrency(currency);
  const abs = Math.abs(n);
  const compact = opts.compact && abs >= 100_000;
  try {
    const s = new Intl.NumberFormat("en", {
      style: "currency",
      currency: cur,
      currencyDisplay: "narrowSymbol",
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : opts.cents || abs < 100 ? 2 : 0,
      minimumFractionDigits: 0,
    }).format(n);
    return s;
  } catch {
    const sym = SYMBOL_FALLBACK[cur] ?? cur + " ";
    return `${n < 0 ? "-" : ""}${sym}${Math.round(abs).toLocaleString("en")}`;
  }
}

export function pct(n: number, digits = 1): string {
  if (!Number.isFinite(n)) return "—";
  return `${n.toFixed(digits).replace(/\.0+$/, "")}%`;
}

export function months(n: number): string {
  if (!Number.isFinite(n)) return "never at this pace";
  const m = Math.ceil(n);
  if (m === 0) return "now";
  if (m < 12) return `${m} month${m === 1 ? "" : "s"}`;
  const y = Math.floor(m / 12);
  const r = m % 12;
  return `${y} yr${y === 1 ? "" : "s"}${r ? ` ${r} mo` : ""}`;
}

export function monthLabel(offsetMonths: number, from = new Date()): string {
  if (!Number.isFinite(offsetMonths)) return "—";
  const d = new Date(from.getFullYear(), from.getMonth() + Math.ceil(offsetMonths), 1);
  return d.toLocaleDateString("en", { month: "short", year: "numeric" });
}

export function num(n: number, digits = 0): string {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en", { maximumFractionDigits: digits });
}
