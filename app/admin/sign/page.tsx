"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { peso } from "@/lib/pricing";
import { useAdmin } from "../useAdmin";

export default function Sign() {
  const { data, locked, login } = useAdmin();
  const sign = useRef<HTMLCanvasElement>(null);
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!data) return;
    (async () => {
      const s = data.shop, link = `${location.origin}/p/${s.slug}`;
      const png = await QRCode.toDataURL(link, { width: 1200, margin: 4, errorCorrectionLevel: "M" });
      const img = new Image();
      img.src = png;
      await img.decode();
      const g = sign.current!.getContext("2d")!; // A4 at 150 dpi
      const write = (t: string, y: number, size: number, color = "#10264a", weight = "bold") => {
        g.fillStyle = color; g.font = `${weight} ${size}px Arial`; g.textAlign = "center"; g.fillText(t, 620, y, 1120);
      };
      g.fillStyle = "#fff"; g.fillRect(0, 0, 1240, 1754);
      g.fillStyle = "#10264a"; g.fillRect(0, 0, 1240, 320);
      write(s.name, 140, 90, "#fff");
      write("SCAN TO PRINT", 265, 100, "#5eead4");
      g.drawImage(img, 270, 350, 700, 700);
      write(link, 1085, 28, "#475569", "normal");
      ["1. Scan and upload your file", "2. Choose options, then pay by GCash or cash", "3. Claim your prints with your code"]
        .forEach((t, i) => write(t, 1180 + i * 70, 44));
      g.fillStyle = "#0f766e"; g.fillRect(80, 1380, 1080, 6);
      write("Price per page", 1450, 40);
      (["A4", "short", "long"] as const).forEach((p, i) =>
        write(`${p === "A4" ? "A4" : p === "short" ? "Short" : "Long"}:  B&W ${peso(s.prices.bw[p])}   Colored ${peso(s.prices.color[p])}`, 1530 + i * 65, 40, "#10264a", "normal"));
      setQr(png); setUrl(link);
    })();
  }, [data]);
  if (locked) return login;
  return <div className="card">
    <Link className="underline" href="/admin">Back to jobs</Link>
    <p>Check this is your permanent address before printing:<br /><b className="break-all">{url}</b></p>
    <canvas ref={sign} width={1240} height={1754} className="w-full border" />
    {url && <>
      <button className="btn" onClick={() => {
        const a = document.createElement("a");
        a.href = sign.current!.toDataURL("image/png"); a.download = "kapten-print-sign.png"; a.click();
      }}>Download A4 sign PNG</button>
      <a className="block text-center underline" href={qr} download="kapten-print-qr.png">Download QR only</a>
    </>}
  </div>;
}
