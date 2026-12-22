import { agentShop } from "@/lib/agent";
import { cleanup } from "@/lib/cleanup";
import { db, fail } from "@/lib/server";
export async function POST(req: Request) {
  const shop = await agentShop(req);
  if (!shop) return fail("Bad token.", 401);
  await db().from("agent_tokens").update({ last_seen_at: new Date().toISOString() }).eq("shop_id", shop);
  await cleanup();
  return Response.json({ ok: true });
}
