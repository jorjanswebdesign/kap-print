import { valid } from "@/lib/auth";
import { countRange } from "@/lib/pricing";
import { db, fail } from "@/lib/server";
export async function GET(req: Request) {
  if (!(await valid("session"))) return fail("Login required.", 401);
  const period = new URL(req.url).searchParams.get("period") ?? "daily";
  const since = new Date(Date.now() - 366 * 864e5).toISOString();
  const rows = new Map<string, Record<string, number>>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from("print_jobs").select("*").neq("status", "rejected")
      .gte("created_at", since).order("created_at", { ascending: false }).order("id").range(from, from + 999);
    if (error) return fail("Could not load report.", 500);
    for (const j of data) {
      const d = new Date(Date.parse(j.created_at) + 288e5); // Manila time
      if (period === "weekly") d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
      const key = d.toISOString().slice(0, period === "monthly" ? 7 : 10);
      const r = rows.get(key) ?? { jobs: 0, pages: 0, total: 0, paid: 0, bw: 0, color: 0, gcash: 0, cash: 0 };
      const amount = Number(j.amount);
      r.jobs++; r.total += amount;
      if (j.printed_at) r.pages += countRange(j.page_range, j.page_count) * j.copies;
      if (j.payment_status === "paid") r.paid += amount;
      r[j.color_mode] += amount; r[j.payment_method] += amount;
      rows.set(key, r);
    }
    if (data.length < 1000) break;
  }
  return Response.json([...rows].map(([date, r]) => ({ date, ...r })));
}
