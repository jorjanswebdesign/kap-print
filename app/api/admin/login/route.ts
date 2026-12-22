import { cookies } from "next/headers";
import { same, sign, valid } from "@/lib/auth";
import { fail, limited } from "@/lib/server";
export async function POST(req: Request) {
  if (await limited(req, "login", 5)) return fail("Too many tries. Wait 10 minutes.", 429);
  const secret = String((await req.json()).secret ?? "");
  const password = !!process.env.ADMIN_PASSWORD && same(secret, process.env.ADMIN_PASSWORD);
  // MPIN only works on a device that has already used the full password.
  const mpin = !!process.env.ADMIN_MPIN && same(secret, process.env.ADMIN_MPIN) && (await valid("device"));
  if (!password && !mpin) return fail("Wrong password or MPIN.", 401);
  const jar = await cookies();
  const opts = { httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", path: "/" };
  jar.set("session", sign("session", 0.5), { ...opts, maxAge: 43200 });
  if (password) jar.set("device", sign("device", 90), { ...opts, maxAge: 7776000 });
  return Response.json({ ok: true });
}
export async function DELETE() { (await cookies()).delete("session"); return Response.json({ ok: true }); }
