const fs = require("fs"), path = require("path"), { execFile } = require("child_process"), { promisify } = require("util");
const { PDFDocument } = require("pdf-lib");
const run = promisify(execFile), sleep = ms => new Promise(r => setTimeout(r, ms));
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8").replace(/^\uFEFF/, ""));
const dry = cfg.dryRun || process.argv.includes("--dry-run");
const work = path.join(__dirname, "work");
fs.rmSync(work, { recursive: true, force: true }); // leftover customer files from a crash
fs.mkdirSync(work);

function log(msg) {
  const line = `${new Date().toLocaleString()} ${msg}`;
  console.log(line);
  fs.appendFileSync(path.join(__dirname, "agent.log"), line + "\n");
}
const api = (url, body, method = body ? "POST" : "GET") => fetch(cfg.serverUrl.replace(/\/$/, "") + url, {
  method, body: body && JSON.stringify(body), headers: { authorization: `Bearer ${cfg.token}` }, signal: AbortSignal.timeout(20000) });

// Keep trying to report so a finished job is never printed twice.
async function report(job, status, message) {
  for (;;) {
    try {
      const r = await api(`/api/agent/jobs/${job.id}/status`, { status, message });
      if (r.ok) return true;
      if (r.status === 409) return false;
      log(`Server answered ${r.status}, retrying`);
    } catch (e) { log(`Cannot reach server: ${e.message}`); }
    await sleep(5000);
  }
}

async function toPdf(job, src) {
  if (job.file_type === "pdf") return src;
  if (job.file_type === "docx") {
    await run(cfg.libreOfficePath, ["--headless", "--convert-to", "pdf", "--outdir", work, src], { timeout: 120000 });
    const out = src.replace(/\.docx$/, ".pdf");
    const pages = (await PDFDocument.load(fs.readFileSync(out))).getPageCount();
    if (pages !== job.page_count) throw new Error(`Word file has ${pages} pages, customer entered ${job.page_count}. Fix the price.`);
    return out;
  }
  const pdf = await PDFDocument.create();
  const bytes = fs.readFileSync(src);
  const img = job.file_type === "png" ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
  let [w, h] = { A4: [595, 842], short: [612, 792], long: [612, 936] }[job.paper_size];
  if (img.width > img.height) [w, h] = [h, w];
  const size = img.scaleToFit(w - 36, h - 36);
  pdf.addPage([w, h]).drawImage(img, { x: (w - size.width) / 2, y: (h - size.height) / 2, ...size });
  const out = src + ".pdf";
  fs.writeFileSync(out, await pdf.save());
  return out;
}

async function print(job) {
  const src = path.join(work, `${job.claim_code}.${job.file_type}`);
  const res = await fetch(job.download, { signal: AbortSignal.timeout(120000) });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  fs.writeFileSync(src, Buffer.from(await res.arrayBuffer()));
  const file = await toPdf(job, src);
  const paper = { A4: "paper=A4", short: "paper=letter", long: cfg.longPaper }[job.paper_size];
  const settings = [job.page_range === "all" ? "" : job.page_range.replace(/\s/g, ""), `${job.copies}x`,
    job.color_mode === "bw" ? "monochrome" : "color", paper, "fit"].filter(Boolean).join(",");
  const args = ["-print-to", cfg.printerName, "-print-settings", settings, "-silent", file];
  if (dry) { log(`DRY RUN: SumatraPDF ${args.join(" ")}`); return sleep(5000); }
  await run(cfg.sumatraPath, args, { timeout: 600000 });
}

async function handle(job) {
  if (!(await report(job, "printing"))) return;
  for (let attempt = 1; ; attempt++) {
    try { await print(job); break; }
    catch (e) {
      log(`${job.claim_code} attempt ${attempt} failed: ${e.message}`);
      if (attempt === 3) return report(job, "error", e.message);
      await sleep(5000);
    }
  }
  await report(job, "done");
  log(`${job.claim_code} done`);
}

async function main() {
  log(`Agent started${dry ? " (DRY RUN)" : ""} for ${cfg.shopSlug}`);
  const beat = () => api("/api/agent/heartbeat", null, "POST").catch(e => log(`Heartbeat failed: ${e.message}`));
  beat(); setInterval(beat, 30000);
  for (;;) {
    try {
      const r = await api("/api/agent/jobs");
      if (!r.ok) throw new Error(`server answered ${r.status}`);
      for (const job of (await r.json()).jobs) {
        try { await handle(job); }
        finally { for (const f of fs.readdirSync(work)) fs.rmSync(path.join(work, f), { force: true }); }
      }
    } catch (e) { log(`Poll failed: ${e.message}`); }
    await sleep(5000);
  }
}
main();
