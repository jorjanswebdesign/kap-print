import { agentShop } from "@/lib/agent";
import { db, fail } from "@/lib/server";
export async function GET(req: Request) {
  const shop = await agentShop(req);
  if (!shop) return fail("Bad token.", 401);
  const { data, error } = await db().from("print_jobs").select("id,claim_code,file_url,file_type,page_count,color_mode,paper_size,copies,page_range")
    .eq("shop_id", shop).eq("status", "approved").order("created_at").limit(5);
  if (error) return fail("Could not load jobs.", 500);
  const jobs = await Promise.all(data.map(async j => ({ ...j,
    download: (await db().storage.from("uploads").createSignedUrl(j.file_url, 300)).data?.signedUrl })));
  return Response.json({ jobs });
}
