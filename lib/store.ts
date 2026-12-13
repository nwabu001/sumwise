import type { Turn } from "./llm";

export interface Entry {
  id: string;
  question: string;
  response: string;
  status: "streaming" | "done" | "error";
  error?: string;
  state?: Record<string, unknown>;
  pinned?: boolean;
  createdAt: number;
}

export interface Profile {
  currency: string;
  income?: number;
  notes?: string;
}

const KEY = "sumwise:v1";

export function load(): { entries: Entry[]; profile: Profile } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      return {
        entries: (d.entries ?? []).map((e: Entry) => (e.status === "streaming" ? { ...e, status: "done" } : e)),
        profile: { currency: "USD", ...(d.profile ?? {}) },
      };
    }
  } catch {}
  return { entries: [], profile: { currency: guessCurrency() } };
}

export function save(entries: Entry[], profile: Profile) {
  try {
    // Keep every pinned screen and the 30 newest others.
    const pinned = entries.filter((e) => e.pinned);
    const rest = entries.filter((e) => !e.pinned).slice(0, 30);
    localStorage.setItem(KEY, JSON.stringify({ entries: [...pinned, ...rest].sort((a, b) => b.createdAt - a.createdAt), profile }));
  } catch {}
}

export function profileText(p: Profile): string {
  const parts = [`Preferred currency: ${p.currency}.`];
  if (p.income) parts.push(`Monthly take-home income: ${p.income} ${p.currency}.`);
  if (p.notes?.trim()) parts.push(`Notes from the user: ${p.notes.trim()}`);
  return parts.join(" ");
}

export function historyFor(entries: Entry[], uptoId?: string): Turn[] {
  const done = entries.filter((e) => e.status === "done" && e.id !== uptoId).slice(0, 3).reverse();
  return done.flatMap((e) => [
    { role: "user" as const, content: e.question },
    { role: "assistant" as const, content: e.response },
  ]);
}

function guessCurrency(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const map: Record<string, string> = { "Africa/Lagos": "NGN", "Africa/Accra": "GHS", "Africa/Nairobi": "KES", "Africa/Johannesburg": "ZAR", "Europe/London": "GBP", "Asia/Kolkata": "INR", "Asia/Calcutta": "INR" };
    if (map[tz]) return map[tz];
    if (tz.startsWith("Europe/")) return "EUR";
  } catch {}
  return "USD";
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
