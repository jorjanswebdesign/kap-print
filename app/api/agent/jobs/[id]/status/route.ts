import { agentShop } from "@/lib/agent";
import { db, fail } from "@/lib/server";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const shop = await agentShop(req);
  if (!shop) return fail("Bad token.", 401);
  const { status, message } = await req.json();
  const now = new Date().toISOString();
  const moves: Record<string, [string[], object]> = {
    printing: [["approved"], { status: "printing", print_error: null }],
    done: [["printing"], { status: "ready", printed_at: now, done_at: now }],
    // Back to pending so staff must look before it prints again.
    error: [["approved", "printing"], { status: "pending", print_error: String(message).slice(0, 200) }],
  };
  if (!moves[status]) return fail("Unknown status.");
  const { data, error } = await db().from("print_jobs").update(moves[status][1]).eq("id", (await params).id)
    .eq("shop_id", shop).in("status", moves[status][0]).select("id");
  if (error) return fail("Could not save.", 500);
  return data.length ? Response.json({ ok: true }) : fail("Job changed.", 409);
}
