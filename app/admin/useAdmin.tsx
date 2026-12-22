"use client";
import { useCallback, useEffect, useState } from "react";
export function useAdmin(every?: number) {
  const [data, setData] = useState<any>();
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const r = await fetch("/api/admin/jobs", { cache: "no-store" }).catch(() => null);
    setLocked(r?.status === 401);
    if (r?.ok) setData(await r.json());
  }, []);
  useEffect(() => { load(); if (!every) return; const t = setInterval(load, every); return () => clearInterval(t); }, [load, every]);
  const login = <div className="card mx-auto max-w-sm">
    <h1 className="text-xl font-bold">Admin login</h1>
    <input type="password" className="field" placeholder="Password or MPIN, then Enter" onKeyDown={async e => {
      if (e.key !== "Enter") return;
      const r = await fetch("/api/admin/login", { method: "POST", body: JSON.stringify({ secret: e.currentTarget.value }) });
      if (r.ok) { setError(""); load(); } else setError((await r.json()).error);
    }} />
    <p role="alert">{error}</p>
  </div>;
  return { data, locked, login, load };
}
