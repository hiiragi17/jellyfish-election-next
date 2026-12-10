import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, DoneNotice } from "@/components/admin/AdminHeader";
import { requireAdmin } from "@/lib/admin/auth";
import { listElectionsForAdmin } from "@/lib/admin/queries";
import { getDb } from "@/lib/db";
import { jstToday } from "@/lib/election/period";

export const metadata: Metadata = { title: "回(期間)" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ done?: string | string[] }> };

function stateOf(startsOn: string, endsOn: string, today: string): string {
  if (today < startsOn) return "これから";
  if (today > endsOn) return "終了";
  return "開催中";
}

/** 回の一覧と、状態の判定に使う JST の今日 */
async function loadElections() {
  const rows = await listElectionsForAdmin(getDb());
  return { rows, today: jstToday(Date.now()) };
}

export default async function AdminElectionListPage({ searchParams }: Props) {
  await requireAdmin();
  const [{ done }, { rows, today }] = await Promise.all([searchParams, loadElections()]);
  return (
    <main className="vote-page admin-page">
      <AdminHeader title="回(期間)" current="elections" />
      <DoneNotice done={done} />
      <div className="admin-toolbar">
        <p className="admin-count">{rows.length} 回</p>
        <Link href="/admin/elections/new" className="btn btn-main">
          回を追加
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="admin-empty">まだ回がありません。回を追加すると、その期間に投票できるようになります。</p>
      ) : (
        <div className="admin-table-wrap card">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">名前</th>
                <th scope="col">期間</th>
                <th scope="col">状態</th>
                <th scope="col">票</th>
                <th scope="col">
                  <span className="sr-only">操作</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row">
                    {r.title}
                    <span className="admin-slug">{r.slug}</span>
                  </th>
                  <td>
                    {r.startsOn} 〜 {r.endsOn}
                  </td>
                  <td>{stateOf(r.startsOn, r.endsOn, today)}</td>
                  <td className="admin-num">{r.votes.toLocaleString("ja-JP")}</td>
                  <td>
                    <div className="admin-ops">
                      <Link href={`/admin/elections/${r.id}`} className="admin-op">
                        編集<span className="sr-only">({r.title})</span>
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
