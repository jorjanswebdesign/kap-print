import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
export const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
export function sign(kind: "session" | "device", days: number) {
  const body = `${kind}.${Date.now() + days * 864e5}`;
  return `${body}.${createHmac("sha256", process.env.ADMIN_PASSWORD!).update(body).digest("hex")}`;
}
export async function valid(kind: "session" | "device") {
  const [k, exp, mac] = (await cookies()).get(kind)?.value.split(".") ?? [];
  if (k !== kind || !mac || Number(exp) < Date.now() || !process.env.ADMIN_PASSWORD) return false;
  return same(mac, createHmac("sha256", process.env.ADMIN_PASSWORD).update(`${k}.${exp}`).digest("hex"));
}
