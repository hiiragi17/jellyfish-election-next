import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ElectionForm } from "@/components/admin/ElectionForm";
import { saveElection } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "回を追加" };
export const dynamic = "force-dynamic";

export default async function NewElectionPage() {
  await requireAdmin();
  return (
    <main className="vote-page admin-page">
      <AdminHeader title="回を追加" current="elections" />
      <ElectionForm action={saveElection.bind(null, null)} initial={{}} submitLabel="追加する" />
    </main>
  );
}
