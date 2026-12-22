export type Color = "bw" | "color";
export type Paper = "A4" | "short" | "long";
export type Prices = Record<Color, Record<Paper, number>>;
export const peso = (n: number) => "₱" + n.toLocaleString("en-PH", { minimumFractionDigits: 2 });

/** Number of pages selected by "all" or "1-3,5". Returns 0 if invalid. */
export function countRange(range: string, total: number): number {
  if (range === "all") return total;
  const picked = new Set<number>();
  for (const part of range.split(",")) {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) return 0;
    const a = Number(m[1]), b = Number(m[2] ?? m[1]);
    if (a < 1 || b < a || b > total) return 0;
    for (let i = a; i <= b; i++) picked.add(i);
  }
  return picked.size;
}
