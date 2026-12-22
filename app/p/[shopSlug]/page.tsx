import { notFound } from "next/navigation";
import { db } from "@/lib/server";
import OrderForm from "./OrderForm";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ shopSlug: string }> }) {
  const { shopSlug } = await params;
  const { data } = await db().from("shops").select("name,slug,gcash_number,gcash_qr_url,prices,settings").eq("slug", shopSlug).single();
  if (!data) notFound();
  return <OrderForm shop={data} />;
}
