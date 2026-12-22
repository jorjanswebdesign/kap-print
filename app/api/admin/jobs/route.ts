import { valid } from "@/lib/auth";
import { cleanup } from "@/lib/cleanup";
import { countRange } from "@/lib/pricing";
import { db, fail } from "@/lib/server";

const shopRow = async () => (await db().from("shops").select("*").limit(1).single()).data!;

export async function GET(req: Request) {
  if (!(await valid("session"))) return fail("Login required.", 401);
  const q = new URL(req.url).searchParams;
  if (q.get("file")) {
    const { data: j } = await db().from("print_jobs").select("*").eq("id", q.get("file")).single();
    const path = q.get("kind") === "receipt" ? j?.receipt_url : j?.file_url;
    if (!path || j.files_deleted_at) return fail("File already deleted.", 404);
    const { data } = await db().storage.from("uploads").createSignedUrl(path, 60);
    return data ? Response.redirect(data.signedUrl) : fail("File not found.", 404);
  }
  await cleanup();
  const shop = await shopRow();
  const day = new Date(Date.now() + 288e5).toISOString().slice(0, 10);
  const start = new Date(`${day}T00:00:00+08:00`).getTime();
  const isToday = (t: string | null) => !!t && new Date(t).getTime() >= start;
  const [list, open, agent] = await Promise.all([
    db().from("print_jobs").select("*").eq("shop_id", shop.id).order("created_at", { ascending: false }).limit(200),
    db().from("print_jobs").select("amount").eq("shop_id", shop.id).neq("status", "rejected").neq("payment_status", "paid"),
    db().from("agent_tokens").select("last_seen_at").eq("shop_id", shop.id).maybeSingle(),
  ]);
  if (list.error || open.error) return fail("Could not load jobs.", 500);
  const jobs = list.data;
  const today = jobs.filter(j => isToday(j.created_at) && j.status !== "rejected");
  const sum = (a: { amount: number }[]) => a.reduce((s, j) => s + Number(j.amount), 0);
  return Response.json({ shop, jobs,
    online: Date.now() - new Date(agent.data?.last_seen_at ?? 0).getTime() < 90000,
    stats: { jobs: today.length,
      pages: jobs.filter(j => isToday(j.printed_at)).reduce((s, j) => s + countRange(j.page_range, j.page_count) * j.copies, 0),
      sales: sum(today), paid: sum(today.filter(j => j.payment_status === "paid")), unpaid: sum(open.data) } });
}

export async function PATCH(req: Request) {
  if (!(await valid("session"))) return fail("Login required.", 401);
  const { id, action, reason } = await req.json();
  const now = new Date().toISOString();
  const moves: Record<string, [string[], object]> = {
    approve: [["pending"], { status: "approved", print_error: null }],
    reject: [["pending", "approved"], { status: "rejected", done_at: now, reject_reason: String(reason || "Please ask at the counter.").slice(0, 200) }],
    ready: [["approved", "printing"], { status: "ready", printed_at: now, done_at: now }],
    reprint: [["printing", "ready", "claimed"], { status: "approved", done_at: null }],
    claim: [["ready"], { status: "claimed", claimed_at: now }],
    paid: [["pending", "approved", "printing", "ready", "claimed"], { payment_status: "paid" }],
  };
  if (!moves[action]) return fail("Unknown action.");
  const [from, change] = moves[action];
  let query = db().from("print_jobs").update(change).eq("id", id).in("status", from);
  if (action === "approve" || action === "reprint") query = query.is("files_deleted_at", null);
  const { data, error } = await query.select();
  if (error || !data.length) return fail("Not allowed for this job now (or its file was deleted).", 409);
  // Auto-approve runs only after you confirm the GCash money arrived.
  if (action === "paid" && data[0].payment_method === "gcash" && (await shopRow()).settings.autoApprove)
    await db().from("print_jobs").update({ status: "approved" }).eq("id", id).eq("status", "pending");
  return Response.json({ ok: true });
}
