/** Small line icons, drawn to one grid so every card reads as one set. */
const P: Record<string, string> = {
  afford: "M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 1.5 2.6 4.5 3.2 4.5 1.6 4.5 3.3-2 3-4.5 3-4.5-1.3-4.5-3",
  split: "M12 3v6M12 9l-6 6v6M12 9l6 6v6",
  scale: "M12 4v16M7 20h10M4 8h16M6 8l-3 6a3 3 0 006 0L6 8zM18 8l-3 6a3 3 0 006 0l-3-6z",
  mountain: "M3 19l6-10 4 6 3-4 5 8H3z",
  pie: "M12 3a9 9 0 109 9h-9V3zM15 3.5A8.5 8.5 0 0120.5 9H15V3.5z",
  transfer: "M4 8h14l-3-3M20 16H6l3 3",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  target: "M12 21a9 9 0 110-18 9 9 0 010 18zM12 16a4 4 0 110-8 4 4 0 010 8zM12 12h.01",
  growth: "M3 17l6-6 4 4 7-8M15 7h5v5",
  hourglass: "M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9",
  check: "M4 12l5 5L20 6",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={P[name]} />
    </svg>
  );
}
