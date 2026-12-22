import { randomUUID } from "crypto";
import { db, fail, limited } from "@/lib/server";

// Files go straight to Supabase: Vercel rejects request bodies over 4.5 MB.
export async function POST(req: Request) {
  if (await limited(req, "upload", 20)) return fail("Too many uploads. Try again in a few minutes.", 429);
  const { name, kind } = await req.json();
  const ext = String(name).split(".").pop()!.toLowerCase();
  const allowed = kind === "receipts" ? ["jpg", "jpeg", "png"] : ["pdf", "jpg", "jpeg", "png", "docx"];
  if (!allowed.includes(ext)) return fail("That file type is not supported.");
  const path = `${kind === "receipts" ? "receipts" : "files"}/${randomUUID()}.${ext}`;
  const { data, error } = await db().storage.from("uploads").createSignedUploadUrl(path);
  if (error) return fail("Upload is unavailable right now.", 500);
  return Response.json({ path, url: data.signedUrl });
}
