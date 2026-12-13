/** Sub-components such as LoanOffer(...) arrive as element nodes; read their props. */
export function propsOf<T = Record<string, unknown>>(x: unknown): T {
  if (x && typeof x === "object" && "props" in (x as object) && (x as { type?: string }).type === "element") {
    return ((x as { props: unknown }).props ?? {}) as T;
  }
  return (x ?? {}) as T;
}

export function list<T = Record<string, unknown>>(x: unknown): T[] {
  return Array.isArray(x) ? x.filter((v) => v != null).map((v) => propsOf<T>(v)) : [];
}

export const n = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
export const s = (v: unknown, d = "") => (typeof v === "string" ? v : d);
