import { db } from "./server";
export async function cleanup() {
  const { data } = await db().from("print_jobs").select("id,file_url,receipt_url")
    .lt("done_at", new Date(Date.now() - 864e5).toISOString()).is("files_deleted_at", null).limit(50);
  for (const j of data ?? []) {
    const { error } = await db().storage.from("uploads").remove([j.file_url, j.receipt_url].filter(Boolean));
    if (!error) await db().from("print_jobs").update({ files_deleted_at: new Date().toISOString() }).eq("id", j.id);
  }
}
