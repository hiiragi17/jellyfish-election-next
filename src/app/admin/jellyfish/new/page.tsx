import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { JellyfishForm } from "@/components/admin/JellyfishForm";
import { saveJellyfish } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "クラゲを追加" };
export const dynamic = "force-dynamic";

export default async function NewJellyfishPage() {
  await requireAdmin();
  return (
    <main className="vote-page admin-page">
      <AdminHeader title="クラゲを追加" current="jellyfish" />
      <JellyfishForm action={saveJellyfish.bind(null, null)} initial={{ color: "#ff9ecb", sortOrder: "0" }} submitLabel="追加する" />
    </main>
  );
}
