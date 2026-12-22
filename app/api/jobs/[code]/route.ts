import { db, fail } from "@/lib/server";
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { data } = await db().from("print_jobs")
    .select("claim_code,customer_name,status,reject_reason,amount,payment_method,payment_status")
    .eq("claim_code", code.toUpperCase()).single();
  return data ? Response.json(data) : fail("Job not found.", 404);
}
