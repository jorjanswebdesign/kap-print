import { valid } from "@/lib/auth";
import { db, fail } from "@/lib/server";
export async function POST(req: Request) {
  if (!(await valid("session"))) return fail("Login required.", 401);
  const f = await req.formData();
  const text = (k: string) => String(f.get(k) ?? "").trim();
  const prices: Record<string, Record<string, number>> = { bw: {}, color: {} };
  for (const c of ["bw", "color"]) for (const p of ["A4", "short", "long"]) {
    prices[c][p] = Number(f.get(`${c}_${p}`));
    if (!(prices[c][p] > 0)) return fail("Every price must be more than 0.");
  }
  if (!text("name") || !/^[a-z0-9-]{3,40}$/.test(text("slug"))) return fail("Check the shop name and slug (small letters, numbers, dashes).");
  const update: Record<string, unknown> = { name: text("name"), slug: text("slug"), gcash_number: text("gcash"), prices,
    settings: { maxMb: Math.min(25, Math.max(1, Number(f.get("maxMb")) || 25)), autoApprove: f.has("autoApprove"), printerName: text("printer") } };
  const qr = f.get("qr") as File | null;
  if (qr?.size) {
    if (!["image/png", "image/jpeg"].includes(qr.type) || qr.size > 2097152) return fail("QR must be a PNG or JPG under 2 MB.");
    const path = `gcash-${Date.now()}.${qr.type === "image/png" ? "png" : "jpg"}`;
    const store = db().storage.from("public");
    if ((await store.upload(path, qr, { contentType: qr.type })).error) return fail("QR upload failed.", 500);
    update.gcash_qr_url = store.getPublicUrl(path).data.publicUrl;
  }
  const { error } = await db().from("shops").update(update).eq("id", text("id"));
  return error ? fail("Could not save.", 500) : Response.json({ ok: true });
}
