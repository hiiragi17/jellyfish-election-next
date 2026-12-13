import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { removeJellyfish } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { countVotesForJellyfish, getJellyfishById } from "@/lib/admin/queries";
import { parseId } from "@/lib/admin/params";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "クラゲを削除" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function DeleteJellyfishPage({ params }: Props) {
  await requireAdmin();
  const id = parseId((await params).id);
  const db = getDb();
  const j = id === null ? null : await getJellyfishById(db, id);
  if (!j) notFound();
  const voteCount = await countVotesForJellyfish(db, j.id);
  return (
    <main className="vote-page admin-page">
      <AdminHeader title={`${j.name}を削除`} current="jellyfish" />
      <div className="admin-form card">
        <p>「{j.name}」を削除します。このクラゲへのコメントもいっしょに消えます。元には戻せません。</p>
        {voteCount > 0 ? (
          <p className="admin-alert">
            このクラゲには {voteCount.toLocaleString("ja-JP")} 票が入っています。削除すると、これまでの回の票もすべて消え、過去の結果も変わります。
          </p>
        ) : (
          <p className="admin-hint">このクラゲにはまだ票が入っていません。</p>
        )}
        <form action={removeJellyfish.bind(null, j.id)} className="admin-actions">
          <button type="submit" className="btn btn-danger">
            削除する
          </button>
          <Link href="/admin" className="btn btn-sub">
            やめる
          </Link>
        </form>
      </div>
    </main>
  );
}
