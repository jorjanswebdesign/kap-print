import { createHash } from "crypto";
import { db } from "./server";
export const hash = (t: string) => createHash("sha256").update(t).digest("hex");
export async function agentShop(req: Request): Promise<string | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return null;
  const { data } = await db().from("agent_tokens").select("shop_id").eq("token_hash", hash(token)).maybeSingle();
  return data?.shop_id ?? null;
}
