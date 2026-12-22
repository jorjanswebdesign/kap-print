"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Color, Paper, Prices, countRange, peso } from "@/lib/pricing";

type Shop = { name: string; slug: string; gcash_number: string | null; gcash_qr_url: string | null; prices: Prices; settings: { maxMb?: number } };

async function upload(file: File, kind: "files" | "receipts") {
  const res = await fetch("/api/uploads", { method: "POST", body: JSON.stringify({ name: file.name, kind }) });
  const d = await res.json();
  if (!res.ok) throw new Error(d.error);
  const put = await fetch(d.url, { method: "PUT", body: file, headers: { "content-type": file.type || "application/octet-stream" } });
  if (!put.ok) throw new Error("Upload failed. Check your signal and try again.");
  return d.path as string;
}

export default function OrderForm({ shop }: { shop: Shop }) {
  const router = useRouter();
  const [file, setFile] = useState<File>();
  const [pages, setPages] = useState(0);
  const [color, setColor] = useState<Color>("bw");
  const [paper, setPaper] = useState<Paper>("A4");
  const [copies, setCopies] = useState(1);
  const [custom, setCustom] = useState(false);
  const [range, setRange] = useState("");
  const [payment, setPayment] = useState<"cash" | "gcash">("cash");
  const [receipt, setReceipt] = useState<File>();
  const [reference, setReference] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const maxMb = Math.min(shop.settings.maxMb ?? 25, 25);
  const isDocx = !!file?.name.toLowerCase().endsWith(".docx");
  const selected = countRange(custom ? range : "all", pages);
  const total = selected * copies * shop.prices[color][paper];
  const ready = file && total > 0 && name.trim() && (payment === "cash" || (receipt && reference.trim()));

  async function choose(f?: File) {
    if (!f) return;
    setError(""); setFile(undefined); setPages(0);
    if (!/\.(pdf|jpe?g|png|docx)$/i.test(f.name)) return setError("Please choose a PDF, JPG, PNG or DOCX file.");
    if (f.size > maxMb * 1048576) return setError(`File is too big. The limit is ${maxMb} MB.`);
    try {
      if (/\.pdf$/i.test(f.name)) {
        const { PDFDocument } = await import("pdf-lib");
        setPages((await PDFDocument.load(await f.arrayBuffer())).getPageCount());
      } else if (!/\.docx$/i.test(f.name)) setPages(1);
      setFile(f);
    } catch { setError("This PDF is locked or damaged. Please choose an unlocked copy."); }
  }

  async function submit() {
    setBusy(true); setError("");
    try {
      const filePath = await upload(file!, "files");
      const receiptPath = payment === "gcash" ? await upload(receipt!, "receipts") : null;
      const res = await fetch("/api/jobs", { method: "POST", body: JSON.stringify({
        slug: shop.slug, filePath, fileName: file!.name, docxPages: pages, color, paper, copies,
        pageRange: custom ? range : "all", payment, receiptPath, reference, customerName: name }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      router.push(`/job/${d.code}`);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  const pick = <T extends string>(value: T, set: (v: T) => void, options: [T, string][]) => (
    <div className="flex gap-2">{options.map(([v, label]) =>
      <button key={v} type="button" className="pick" aria-pressed={value === v} onClick={() => set(v)}>{label}</button>)}</div>
  );

  return <>
    <header className="rounded-2xl bg-[#10264a] p-5 text-white">
      <h1 className="text-3xl font-black">{shop.name}</h1>
      <p className="text-teal-200">Upload, bayad, kuha. No USB needed.</p>
    </header>
    <section className="card">
      <h2 className="text-lg font-bold">1. Upload your file</h2>
      <label className="block rounded-xl border-2 border-dashed border-teal-700 p-6 text-center"
        onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); choose(e.dataTransfer.files[0]); }}>
        <span className="font-semibold break-all">{file?.name ?? "Tap to browse, or drop a file here"}</span>
        <span className="block text-sm text-slate-500">PDF, JPG, PNG, DOCX up to {maxMb} MB</span>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png,.docx" className="sr-only" onChange={e => choose(e.target.files?.[0])} />
      </label>
      {isDocx ? <label className="block">Ilang pages? Staff will check this.
        <input type="number" min={1} className="field" onChange={e => setPages(Math.floor(Number(e.target.value)))} /></label>
        : pages > 0 && <p>{pages} page{pages > 1 && "s"}</p>}
    </section>
    <section className="card">
      <h2 className="text-lg font-bold">2. Print options</h2>
      {pick(color, setColor, [["bw", "Black & White"], ["color", "Colored"]])}
      {pick(paper, setPaper, [["A4", "A4"], ["short", "Short"], ["long", "Long"]])}
      <label className="block">Copies
        <input type="number" min={1} max={100} value={copies || ""} className="field" onChange={e => setCopies(Math.min(100, Math.max(0, Math.floor(Number(e.target.value)))))} /></label>
      {pick(custom ? "custom" : "all", v => setCustom(v === "custom"), [["all", "All pages"], ["custom", "Choose pages"]])}
      {custom && <input className="field" placeholder="Example: 1-3,5" value={range} onChange={e => setRange(e.target.value)} />}
    </section>
    <section className="card">
      <h2 className="text-lg font-bold">3. Total</h2>
      <p className="text-4xl font-black">{peso(total)}</p>
      <p className="text-slate-500">{selected} page(s) × {copies} × {peso(shop.prices[color][paper])}</p>
    </section>
    <section className="card">
      <h2 className="text-lg font-bold">4. Payment</h2>
      {pick(payment, setPayment, [["cash", "Cash at counter"], ["gcash", "GCash"]])}
      {payment === "gcash" && <>
        {shop.gcash_qr_url && <img src={shop.gcash_qr_url} alt="Shop GCash QR" className="mx-auto max-h-72" />}
        <p>Send exactly <b>{peso(total)}</b> to <b>{shop.gcash_number}</b></p>
        <label className="block">Receipt screenshot
          <input type="file" accept="image/png,image/jpeg" className="field" onChange={e => setReceipt(e.target.files?.[0])} /></label>
        <input className="field" placeholder="GCash reference number" value={reference} onChange={e => setReference(e.target.value)} />
      </>}
    </section>
    <section className="card">
      <h2 className="text-lg font-bold">5. Your name or nickname</h2>
      <input className="field" maxLength={40} value={name} onChange={e => setName(e.target.value)} />
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="btn" disabled={!ready || busy} onClick={submit}>{busy ? "Sending, sandali lang…" : "Send to print"}</button>
      <p className="text-center text-sm text-slate-500">Your file is auto-deleted after printing.</p>
    </section>
  </>;
}
