import { randomInt } from "crypto";
import { PDFDocument } from "pdf-lib";
import { db, fail, limited } from "@/lib/server";
import { countRange, Color, Paper, Prices } from "@/lib/pricing";

async function load(path: string, folder: string, maxMb: number) {
  if (!new RegExp(`^${folder}/[0-9a-f-]{36}\\.(pdf|jpg|jpeg|png|docx)$`).test(path)) return null;
  const { data } = await db().storage.from("uploads").download(path);
  if (!data || data.size > maxMb * 1048576) return null;
  const buf = Buffer.from(await data.arrayBuffer());
  const ext = path.split(".").pop()!;
  const hex = buf.subarray(0, 4).toString("hex");
  const ok = ext === "pdf" ? hex === "25504446" : ext === "png" ? hex === "89504e47"
    : ext === "docx" ? hex === "504b0304" && buf.includes("word/") : hex.startsWith("ffd8ff");
  return ok ? { buf, ext } : null;
}

export async function POST(req: Request) {
  if (await limited(req, "job", 8)) return fail("Too many orders. Try again in a few minutes.", 429);
  const b = await req.json();
  const { data: shop } = await db().from("shops").select("*").eq("slug", String(b.slug)).single();
  if (!shop) return fail("Shop not found.", 404);
  const name = String(b.customerName ?? "").trim().slice(0, 40);
  const price = (shop.prices as Prices)[b.color as Color]?.[b.paper as Paper];
  const copies = Number(b.copies);
  if (!name || typeof price !== "number" || !Number.isInteger(copies) || copies < 1 || copies > 100) return fail("Please check your details.");
  if (!["gcash", "cash"].includes(b.payment)) return fail("Choose a payment method.");

  const maxMb = Math.min(shop.settings.maxMb ?? 25, 25);
  const file = await load(String(b.filePath), "files", maxMb);
  if (!file) return fail("We could not read that file. Please upload it again.");
  let pages = 1;
  if (file.ext === "pdf") {
    try {
      const pdf = await PDFDocument.load(file.buf);
      pages = pdf.getPageCount();
    } catch { return fail("This PDF is locked or damaged. Please upload an unlocked copy."); }
  }
  // DOCX pages can't be counted reliably here: customer enters it, staff verifies before approving.
  if (file.ext === "docx") pages = Number(b.docxPages);
  if (!Number.isInteger(pages) || pages < 1 || pages > 2000) return fail("Enter the number of pages.");
  const range = String(b.pageRange || "all");
  const selected = countRange(range, pages);
  if (!selected) return fail("Check your page range, for example 1-3,5.");

  const gcash = b.payment === "gcash";
  const reference = String(b.reference ?? "").trim().slice(0, 30);
  if (gcash && (!reference || !(await load(String(b.receiptPath), "receipts", maxMb)))) return fail("Add your GCash receipt and reference number.");

  const code = Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[randomInt(31)]).join("");
  const { error } = await db().from("print_jobs").insert({
    shop_id: shop.id, claim_code: code, customer_name: name, file_name: String(b.fileName).slice(0, 120),
    file_url: b.filePath, file_type: file.ext, page_count: pages, color_mode: b.color, paper_size: b.paper,
    copies, page_range: range, amount: selected * copies * price, payment_method: b.payment,
    payment_status: gcash ? "for_verification" : "unpaid",
    gcash_reference: gcash ? reference : null, receipt_url: gcash ? b.receiptPath : null,
  });
  if (error) return fail("Could not save your order. Please try again.", 500);
  return Response.json({ code });
}
