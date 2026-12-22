"use client";
import { useState } from "react";
import Link from "next/link";
import { useAdmin } from "../useAdmin";

export default function Settings() {
  const { data, locked, login } = useAdmin();
  const [msg, setMsg] = useState("");
  if (locked) return login;
  if (!data) return <p>Loading…</p>;
  const s = data.shop;
  const input = (label: string, name: string, value: unknown, type = "text") =>
    <label className="block">{label}<input className="field" name={name} type={type} step="any" defaultValue={String(value ?? "")} /></label>;
  return <form className="card" onSubmit={async e => {
    e.preventDefault();
    const r = await fetch("/api/admin/settings", { method: "POST", body: new FormData(e.currentTarget) });
    setMsg(r.ok ? "Saved" : (await r.json()).error);
  }}>
    <Link className="underline" href="/admin">Back to jobs</Link>
    <input type="hidden" name="id" value={s.id} />
    {input("Shop name", "name", s.name)}
    {input("Shop slug (changing this breaks printed QR signs)", "slug", s.slug)}
    {input("GCash number", "gcash", s.gcash_number)}
    <label className="block">GCash QR image<input type="file" name="qr" accept="image/png,image/jpeg" className="field" /></label>
    {["bw", "color"].flatMap(c => ["A4", "short", "long"].map(p =>
      <div key={c + p}>{input(`${c === "bw" ? "B&W" : "Colored"} ${p} price per page (₱)`, `${c}_${p}`, s.prices[c][p], "number")}</div>))}
    {input("Max file size (MB, up to 25)", "maxMb", s.settings.maxMb ?? 25, "number")}
    {input("Printer name", "printer", s.settings.printerName ?? "EPSON L120 Series")}
    <label className="block"><input type="checkbox" name="autoApprove" defaultChecked={s.settings.autoApprove} /> Auto-approve a GCash job when I mark it paid</label>
    <button className="btn">Save settings</button>
    <button type="button" className="underline" onClick={async () => {
      if (!confirm("Create a new agent token? The old one stops working.")) return;
      const r = await fetch("/api/admin/agent-token", { method: "POST" });
      const d = await r.json();
      if (r.ok) prompt("Copy into agent/config.json. Shown only once.", d.token); else setMsg(d.error);
    }}>Create agent token</button>
    <p role="status">{msg}</p>
  </form>;
}
