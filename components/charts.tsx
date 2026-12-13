"use client";
import { PALETTE } from "./ui";

export function Donut({ parts, size = 148, label, sub }: { parts: { label: string; value: number; color?: string }[]; size?: number; label?: string; sub?: string }) {
  const total = parts.reduce((s, p) => s + Math.max(0, p.value), 0) || 1;
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={parts.map((p) => `${p.label} ${Math.round((100 * p.value) / total)}%`).join(", ")}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={16} />
      {parts.map((p, i) => {
        const frac = Math.max(0, p.value) / total;
        const dash = `${Math.max(0, frac * c - 2)} ${c}`;
        const off = -acc * c;
        acc += frac;
        return (
          <circle key={p.label + i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color ?? PALETTE[i % PALETTE.length]} strokeWidth={16} strokeDasharray={dash} strokeDashoffset={off} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="donut-seg" />
        );
      })}
      {label && (
        <text x="50%" y={sub ? "47%" : "52%"} textAnchor="middle" className="donut-label">
          {label}
        </text>
      )}
      {sub && (
        <text x="50%" y="62%" textAnchor="middle" className="donut-sub">
          {sub}
        </text>
      )}
    </svg>
  );
}

/** Area/line chart for one or more series over an index. Labels are HTML so they never stretch. */
export function AreaChart({
  series,
  height = 170,
  xLabels,
  marker,
}: {
  series: { label: string; values: number[]; color: string; dashed?: boolean; fill?: boolean }[];
  height?: number;
  xLabels?: [string, string];
  marker?: { y: number; label: string };
}) {
  const w = 600;
  const h = height;
  const pad = { t: 10, b: 4 };
  const n = Math.max(2, ...series.map((s) => s.values.length));
  const max = Math.max(1, marker?.y ?? 0, ...series.flatMap((s) => s.values.filter(Number.isFinite))) * 1.1;
  const x = (i: number) => (i / (n - 1)) * w;
  const y = (v: number) => pad.t + (1 - Math.max(0, v) / max) * (h - pad.t - pad.b);
  return (
    <div className="chart-wrap" style={{ height: h + (xLabels ? 22 : 0) }}>
      <svg className="chart" style={{ height: h }} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={series.map((s) => s.label).join(" and ")}>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={0} x2={w} y1={pad.t + g * (h - pad.t - pad.b)} y2={pad.t + g * (h - pad.t - pad.b)} className="grid" />
        ))}
        {marker && <line x1={0} x2={w} y1={y(marker.y)} y2={y(marker.y)} className="marker" />}
        {series.map((s) => {
          const vals = s.values.filter(Number.isFinite);
          const pts = vals.map((v, i) => `${x(i)},${y(v)}`).join(" ");
          return (
            <g key={s.label}>
              {s.fill && vals.length > 1 && <polygon points={`${x(0)},${h} ${pts} ${x(vals.length - 1)},${h}`} fill={s.color} opacity={0.12} />}
              <polyline points={pts} fill="none" stroke={s.color} strokeWidth={2.5} strokeDasharray={s.dashed ? "6 5" : undefined} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </g>
          );
        })}
      </svg>
      {marker && (
        <span className="chart-marker" style={{ top: Math.max(0, y(marker.y) - 20) }}>
          {marker.label}
        </span>
      )}
      {xLabels && (
        <div className="chart-x">
          <span>{xLabels[0]}</span>
          <span>{xLabels[1]}</span>
        </div>
      )}
    </div>
  );
}

export function Bar({ value, max, color, label }: { value: number; max: number; color?: string; label?: string }) {
  const w = max > 0 ? Math.min(100, (100 * value) / max) : 0;
  return (
    <div className="bar" aria-label={label}>
      <span style={{ width: `${w}%`, background: color ?? "var(--accent)" }} />
    </div>
  );
}
