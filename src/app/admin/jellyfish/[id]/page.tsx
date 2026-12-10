import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { JellyfishForm } from "@/components/admin/JellyfishForm";
import { saveJellyfish } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { getJellyfishById } from "@/lib/admin/queries";
import { parseId } from "@/lib/admin/params";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "クラゲを編集" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function EditJellyfishPage({ params }: Props) {
  await requireAdmin();
  const id = parseId((await params).id);
  const j = id === null ? null : await getJellyfishById(getDb(), id);
  if (!j) notFound();
  const initial = {
    slug: j.slug,
    name: j.name,
    summary: j.summary,
    description: j.description,
    scientificName: j.scientificName ?? "",
    phylum: j.phylum ?? "",
    taxClass: j.taxClass ?? "",
    taxOrder: j.taxOrder ?? "",
    family: j.family ?? "",
    genus: j.genus ?? "",
    habitat: j.habitat ?? "",
    imageFile: j.imageFile ?? "",
    imageAlt: j.imageAlt ?? "",
    color: j.color,
    sortOrder: String(j.sortOrder),
  };
  return (
    <main className="vote-page admin-page">
      <AdminHeader title={`${j.name}を編集`} current="jellyfish" />
      <JellyfishForm action={saveJellyfish.bind(null, j.id)} initial={initial} submitLabel="保存する" />
    </main>
  );
}
