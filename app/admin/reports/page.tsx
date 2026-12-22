"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { peso } from "@/lib/pricing";
import { useAdmin } from "../useAdmin";
const cols = [["date", "Date"], ["jobs", "Jobs"], ["pages", "Pages"], ["total", "Sales"], ["paid", "Paid"], ["bw", "B&W"], ["color", "Colored"], ["gcash", "GCash"], ["cash", "Cash"]];

export default function Reports() {
  const { data, locked, login } = useAdmin();
  const [period, setPeriod] = useState("daily");
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => {
    setRows([]);
    if (data) fetch(`/api/admin/reports?period=${period}`).then(r => r.ok ? r.json() : []).then(setRows);
  }, [data, period]);
  if (locked) return login;
  function csv() {
    const text = [cols.map(c => c[1]), ...rows.map(r => cols.map(c => r[c[0]]))].map(l => l.join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = `kapten-${period}.csv`;
    a.click();
  }
  return <div className="wide card">
    <Link className="underline" href="/admin">Back to jobs</Link>
    <h1 className="text-2xl font-black">Sales reports</h1>
    <div className="flex gap-2">{["daily", "weekly", "monthly"].map(p =>
      <button key={p} className="pick capitalize" aria-pressed={p === period} onClick={() => setPeriod(p)}>{p}</button>)}</div>
    <p className="text-sm">Last 12 months, rejected jobs excluded. Weekly dates are the Monday.</p>
    <div className="overflow-x-auto"><table className="w-full text-right text-sm">
      <thead><tr>{cols.map(c => <th key={c[0]} className="p-2">{c[1]}</th>)}</tr></thead>
      <tbody>{rows.map(r => <tr key={r.date} className="border-t">{cols.map(([k], i) =>
        <td key={k} className="whitespace-nowrap p-2">{i < 3 ? r[k] : peso(r[k])}</td>)}</tr>)}</tbody>
    </table></div>
    <button className="btn" disabled={!rows.length} onClick={csv}>Export CSV</button>
  </div>;
}
