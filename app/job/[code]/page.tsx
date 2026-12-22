"use client";
import { use, useEffect, useState } from "react";
import { peso } from "@/lib/pricing";
const steps = ["pending", "approved", "printing", "ready", "claimed"];
const labels = ["Pending approval", "Approved", "Printing", "Ready to claim", "Claimed"];
type Job = { customer_name: string; status: string; reject_reason: string | null; amount: number; payment_method: string; payment_status: string };

export default function Status({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [job, setJob] = useState<Job>();
  const [error, setError] = useState("");
  useEffect(() => {
    const load = () => fetch(`/api/jobs/${code}`, { cache: "no-store" }).then(async r => {
      const d = await r.json();
      if (r.ok) { setJob(d); setError(""); } else setError(d.error);
    }).catch(() => setError("No connection. Retrying…"));
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [code]);
  return <div className="card text-center">
    <p>Your claim code. Screenshot this.</p>
    <p className="text-5xl font-black tracking-widest">{code}</p>
    {error && <p role="alert">{error}</p>}
    {job && <>
      <p>{job.customer_name}: {peso(Number(job.amount))}{job.payment_status === "paid" ? " (paid)" : job.payment_method === "cash" ? " (pay at counter)" : " (GCash, checking)"}</p>
      {job.status === "rejected" ? <p className="font-bold text-red-700">Rejected: {job.reject_reason}</p>
        : <ol className="space-y-2">{labels.map((l, i) =>
          <li key={l} className={`rounded-xl p-3 ${steps[i] === job.status ? "bg-teal-700 font-bold text-white" : "bg-slate-100"}`}>{l}</li>)}</ol>}
    </>}
  </div>;
}
