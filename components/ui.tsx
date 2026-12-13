"use client";
import { Icon } from "@/components/icons";
import { useId, useRef, useState, type ReactNode } from "react";
import { money } from "@/lib/format";
import { useCurrency } from "./context";

export function Card({ title, icon, children, aside, className = "" }: { title?: ReactNode; icon?: ReactNode; children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || aside) && (
        <header className="card-head">
          <h3>
            {icon && <span className="card-icon" aria-hidden>{icon}</span>}
            {title}
          </h3>
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

/** Number entry with a slider and a typed field that stay in step. */
export function MoneyField({
  label,
  value,
  onChange,
  min = 0,
  max,
  step,
  kind = "money",
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  kind?: "money" | "percent" | "months" | "years" | "number";
  suffix?: string;
}) {
  const cur = useCurrency();
  const id = useId();
  const v = Number.isFinite(value) ? value : 0;
  // The scale is fixed when the field first appears, so dragging never shrinks it under the
  // pointer. It only grows when a typed (or model-set) value goes past the end.
  const scale = useRef(max ?? niceMax(v, kind));
  if (max !== undefined) scale.current = max;
  else if (v > scale.current) scale.current = niceMax(v, kind);
  const hi = scale.current;
  const st = step ?? niceStep(hi, kind);
  const [text, setText] = useState<string | null>(null);
  const display = kind === "money" ? money(v, cur) : `${trim(v)}${suffix ?? unit(kind)}`;
  return (
    <div className="field">
      <div className="field-top">
        <label htmlFor={id}>{label}</label>
        <input
          className="field-input"
          inputMode="decimal"
          aria-label={`${label} value`}
          value={text ?? display}
          onFocus={() => setText(String(trim(v)))}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            const n = parseFloat((text ?? "").replace(/[^0-9.\-]/g, ""));
            if (Number.isFinite(n)) onChange(Math.max(min, n));
            setText(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={Math.max(hi, v)}
        step={st}
        value={v}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ ["--fill" as string]: `${(100 * (v - min)) / Math.max(1e-9, Math.max(hi, v) - min)}%` }}
      />
    </div>
  );
}

function unit(kind: string) {
  return kind === "percent" ? "%" : kind === "months" ? " mo" : kind === "years" ? " yrs" : "";
}
function trim(n: number) {
  return Math.round(n * 100) / 100;
}
function niceMax(v: number, kind: string) {
  if (kind === "percent") return Math.max(40, Math.ceil(v * 2));
  if (kind === "months") return Math.max(60, Math.ceil(v * 2));
  if (kind === "years") return Math.max(40, Math.ceil(v * 2));
  if (v <= 0) return 1000;
  const mag = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil((v * 2.5) / mag) * mag;
}
function niceStep(max: number, kind: string) {
  if (kind === "percent") return 0.25;
  if (kind === "months" || kind === "years") return 1;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(1, max))));
  return Math.max(1, mag / 100);
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={o.value === value} className={o.value === value ? "on" : ""} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Metric({ label, value, tone, hint, big }: { label: string; value: ReactNode; tone?: "good" | "warn" | "bad" | "accent"; hint?: ReactNode; big?: boolean }) {
  return (
    <div className={`metric ${tone ? `tone-${tone}` : ""} ${big ? "big" : ""}`}>
      <span className="metric-label">{label}</span>
      <span className="metric-value">{value}</span>
      {hint && <span className="metric-hint">{hint}</span>}
    </div>
  );
}

export function AskButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button className="ask-btn" onClick={onClick} disabled={disabled}>
      <Icon name="spark" size={16} /> {children}
    </button>
  );
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="skeleton" aria-hidden>
      {Array.from({ length: lines }).map((_, i) => (
        <span key={i} style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}

export const PALETTE = ["#2f7d5b", "#d98b2b", "#5b6cd9", "#c2477a", "#3aa3b8", "#8a6bd1", "#b3a033", "#7a8790"];
