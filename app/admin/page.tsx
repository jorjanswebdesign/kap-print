"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { peso } from "@/lib/pricing";
import { useAdmin } from "./useAdmin";

export default function Admin() {
  const { data, locked, login, load } = useAdmin(5000);
  const [audio, setAudio] = useState<AudioContext>();
  const seen = useRef<Set<string>>(undefined);
  useEffect(() => {
    if (!data) return;
    const fresh = seen.current && data.jobs.some((j: any) => !seen.current!.has(j.id));
    seen.current = new Set(data.jobs.map((j: any) => j.id));
    if (!fresh) return;
    if (audio) { const o = audio.createOscillator(); o.connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.3); }
    try { if (Notification.permission === "granted") new Notification("New print job"); } catch {}
  }, [data, audio]);
  if (locked) return login;
  if (!data) return <p>Loading…</p>;

  async function act(id: string, action: string) {
    const reason = action === "reject" ? prompt("Reason for rejecting?") : undefined;
    if (reason === null) return;
    const r = await fetch("/api/admin/jobs", { method: "PATCH", body: JSON.stringify({ id, action, reason }) });
    if (!r.ok) alert((await r.json()).error);
    load();
  }
  const s = data.stats;
  return <div className="wide space-y-4">
    <header className="flex flex-wrap items-center gap-3">
      <h1 className="mr-auto text-2xl font-black">{data.shop.name}</h1>
      <span>{data.online ? "🟢 Printer online" : "🔴 Printer offline"}</span>
      <button className="underline" onClick={() => { setAudio(new AudioContext()); window.Notification?.requestPermission(); }}>{audio ? "Alerts on" : "Turn on alerts"}</button>
      <Link className="underline" href="/admin/reports">Reports</Link>
      <Link className="underline" href="/admin/sign">QR sign</Link>
      <Link className="underline" href="/admin/settings">Settings</Link>
    </header>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
      {[["Today's jobs", s.jobs], ["Pages printed today", s.pages], ["Estimated sales", peso(s.sales)], ["Marked paid", peso(s.paid)], ["Unpaid balance", peso(s.unpaid)]].map(([l, v]) =>
        <div key={l} className="card"><p className="text-sm">{l}</p><p className="text-2xl font-black">{v}</p></div>)}
    </div>
    <div className="card overflow-x-auto"><table className="jobs w-full text-left text-sm">
      <thead><tr>{["Code", "Customer", "File", "Print", "Amount", "Payment", "Status", "Actions"].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead>
      <tbody>{data.jobs.map((j: any) => {
        const buttons = [
          j.status === "pending" && ["approve", "Approve & Print"],
          ["pending", "approved"].includes(j.status) && ["reject", "Reject"],
          ["approved", "printing"].includes(j.status) && ["ready", "Mark Ready"],
          ["printing", "ready", "claimed"].includes(j.status) && ["reprint", "Reprint"],
          j.status !== "rejected" && j.payment_status !== "paid" && ["paid", "Mark Paid"],
          j.status === "ready" && ["claim", "Mark Claimed"],
        ].filter(Boolean) as string[][];
        return <tr key={j.id} className="border-t align-top">
          <td data-l="Code" className="p-2 font-bold">{j.claim_code}<br /><small>{new Date(j.created_at).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</small></td>
          <td data-l="Customer" className="p-2">{j.customer_name}</td>
          <td data-l="File" className="p-2 break-all">{j.file_name}<br />
            {!j.files_deleted_at && <a className="underline" target="_blank" href={`/api/admin/jobs?file=${j.id}`}>View file</a>}
            {!j.files_deleted_at && j.receipt_url && <a className="ml-2 underline" target="_blank" href={`/api/admin/jobs?file=${j.id}&kind=receipt`}>Receipt</a>}</td>
          <td data-l="Print" className="p-2">{j.page_count} pg ({j.page_range}), {j.paper_size}, {j.color_mode === "bw" ? "B&W" : "color"} × {j.copies}{j.file_type === "docx" && <b> Check DOCX pages</b>}</td>
          <td data-l="Amount" className="p-2">{peso(Number(j.amount))}</td>
          <td data-l="Payment" className="p-2">{j.payment_method}, {j.payment_status}<br />{j.gcash_reference}</td>
          <td data-l="Status" className="p-2">{j.status}<br /><small className="text-red-700">{j.print_error}</small></td>
          <td className="p-2">{buttons.map(([a, l]) => <button key={a} className="m-1 rounded-lg bg-teal-700 px-3 py-2 text-white" onClick={() => act(j.id, a)}>{l}</button>)}</td>
        </tr>;
      })}</tbody>
    </table></div>
  </div>;
}
