import Link from "next/link";
import { AdminHeader, DoneNotice } from "@/components/admin/AdminHeader";
import { requireAdmin } from "@/lib/admin/auth";
import { listJellyfishesForAdmin } from "@/lib/admin/queries";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ done?: string | string[] }> };

export default async function AdminJellyfishListPage({ searchParams }: Props) {
  await requireAdmin();
  const [{ done }, rows] = await Promise.all([searchParams, listJellyfishesForAdmin(getDb())]);
  return (
    <main className="vote-page admin-page">
      <AdminHeader title="クラゲ" current="jellyfish" />
      <DoneNotice done={done} />
      <div className="admin-toolbar">
        <p className="admin-count">{rows.length} 種</p>
        <Link href="/admin/jellyfish/new" className="btn btn-main">
          クラゲを追加
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="admin-empty">まだクラゲがいません。</p>
      ) : (
        <div className="admin-table-wrap card">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">並び順</th>
                <th scope="col">名前</th>
                <th scope="col">綱</th>
                <th scope="col">写真</th>
                <th scope="col">票(全回)</th>
                <th scope="col">
                  <span className="sr-only">操作</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="admin-num">{r.sortOrder}</td>
                  <th scope="row">
                    <span className="admin-swatch" style={{ background: r.color }} aria-hidden="true" />
                    {r.name}
                    <span className="admin-slug">{r.slug}</span>
                  </th>
                  <td>{r.taxClass ?? "—"}</td>
                  <td>{r.imageFile ? "あり" : "—"}</td>
                  <td className="admin-num">{r.votes.toLocaleString("ja-JP")}</td>
                  <td>
                    <div className="admin-ops">
                      <Link href={`/admin/jellyfish/${r.id}`} className="admin-op">
                        編集<span className="sr-only">({r.name})</span>
                      </Link>
                      <Link href={`/admin/jellyfish/${r.id}/delete`} className="admin-op admin-op-danger">
                        削除<span className="sr-only">({r.name})</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
