import { cleanup } from "@/lib/cleanup";
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response(null, { status: 401 });
  await cleanup();
  return Response.json({ ok: true });
}
