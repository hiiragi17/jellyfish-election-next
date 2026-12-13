import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader, DoneNotice } from "@/components/admin/AdminHeader";
import { blockAuthor, removeComment } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { ANONYMOUS_NAME, formatCommentDate, listCommentsForAdmin } from "@/lib/comments/comments";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "コメント" };
export const dynamic = "force-dynamic";

/** 一覧に出す件数(新しい順) */
const ADMIN_LIST_LIMIT = 200;

type Props = { searchParams: Promise<{ done?: string | string[] }> };

/** コメントの一覧(#11)。不適切なものをここから消す。書いた人・回線のブロックもここから(#80)。 */
export default async function AdminCommentsPage({ searchParams }: Props) {
  await requireAdmin();
  const [{ done }, rows] = await Promise.all([searchParams, listCommentsForAdmin(getDb(), ADMIN_LIST_LIMIT)]);
  return (
    <main className="vote-page admin-page">
      <AdminHeader title="コメント" current="comments" />
      <DoneNotice done={done} />
      <div className="admin-toolbar">
        <p className="admin-count">
          {rows.length >= ADMIN_LIST_LIMIT ? `新しい ${ADMIN_LIST_LIMIT} 件` : `${rows.length} 件`}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="admin-empty">まだコメントはありません。</p>
      ) : (
        <div className="admin-table-wrap card">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">日時</th>
                <th scope="col">クラゲ</th>
                <th scope="col">ニックネーム</th>
                <th scope="col">コメント</th>
                <th scope="col">
                  <span className="sr-only">操作</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="admin-num">
                    <time dateTime={c.createdAt.toISOString()}>{formatCommentDate(c.createdAt)}</time>
                  </td>
                  <td>
                    <Link href={`/vote/${c.jellyfishSlug}`}>{c.jellyfishName}</Link>
                  </td>
                  <td>{c.nickname ?? ANONYMOUS_NAME}</td>
                  <th scope="row" className="admin-comment-body">
                    {c.body}
                  </th>
                  <td>
                    <div className="admin-ops">
                      <form action={removeComment.bind(null, c.id)}>
                        <button type="submit" className="admin-op admin-op-danger">
                          削除<span className="sr-only">({formatCommentDate(c.createdAt)} のコメント)</span>
                        </button>
                      </form>
                      {/* 押し間違えないよう、開いてから選ぶ(#80) */}
                      <details className="admin-block">
                        <summary className="admin-op">
                          ブロック<span className="sr-only">({formatCommentDate(c.createdAt)} のコメントを書いた人)</span>
                        </summary>
                        <div className="admin-block-menu">
                          <p className="admin-hint">この人(回線)のコメントをすべて消し、これから書けないようにします。</p>
                          <form action={blockAuthor.bind(null, c.id, "voter")}>
                            <button type="submit" className="admin-op admin-op-danger">
                              この人(Cookie)をブロック
                            </button>
                          </form>
                          <form action={blockAuthor.bind(null, c.id, "ip")}>
                            <button type="submit" className="admin-op admin-op-danger">
                              この回線(IP)をブロック
                            </button>
                          </form>
                        </div>
                      </details>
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
