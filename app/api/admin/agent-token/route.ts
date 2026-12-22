import { randomBytes } from "crypto";
import { hash } from "@/lib/agent";
import { valid } from "@/lib/auth";
import { db, fail } from "@/lib/server";
export async function POST() {
  if (!(await valid("session"))) return fail("Login required.", 401);
  const { data: shop } = await db().from("shops").select("id").limit(1).single();
  const token = randomBytes(32).toString("hex");
  const { error } = await db().from("agent_tokens").upsert({ shop_id: shop!.id, token_hash: hash(token), last_seen_at: null });
  return error ? fail("Could not create token.", 500) : Response.json({ token });
}
