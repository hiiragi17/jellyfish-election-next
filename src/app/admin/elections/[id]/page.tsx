import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ElectionForm } from "@/components/admin/ElectionForm";
import { saveElection } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { parseId } from "@/lib/admin/params";
import { getElectionById } from "@/lib/admin/queries";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "回を編集" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function EditElectionPage({ params }: Props) {
  await requireAdmin();
  const id = parseId((await params).id);
  const e = id === null ? null : await getElectionById(getDb(), id);
  if (!e) notFound();
  return (
    <main className="vote-page admin-page">
      <AdminHeader title={`${e.title}を編集`} current="elections" />
      <ElectionForm
        action={saveElection.bind(null, e.id)}
        initial={{ title: e.title, slug: e.slug, startsOn: e.startsOn, endsOn: e.endsOn }}
        submitLabel="保存する"
      />
    </main>
  );
}
