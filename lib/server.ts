import { createClient } from "@supabase/supabase-js";
import { createHash } from "crypto";
export const db = () => createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

export async function limited(req: Request, action: string, max: number) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const key = createHash("sha256").update(process.env.IP_SALT + action + ip).digest("hex");
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count, error } = await db().from("rate_hits").select("*", { count: "exact", head: true }).eq("ip_hash", key).gte("created_at", since);
  if (error || (count ?? 0) >= max) return true;
  await db().from("rate_hits").insert({ ip_hash: key });
  return false;
}
export const fail = (error: string, status = 400) => Response.json({ error }, { status });
