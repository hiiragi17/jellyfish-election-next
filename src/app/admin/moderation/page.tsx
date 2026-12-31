import type { Metadata } from "next";
import { AdminHeader, DoneNotice } from "@/components/admin/AdminHeader";
import { NgWordForm } from "@/components/admin/NgWordForm";
import { VoteBlockForm } from "@/components/admin/VoteBlockForm";
import { addNgWord, addVoteBlock, removeNgWord, unblock, unblockVote } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/admin/auth";
import { formatCommentDate } from "@/lib/comments/comments";
import { listBlocks, listNgWords } from "@/lib/comments/moderation";
import { getDb } from "@/lib/db";
import { listVoteBlocks } from "@/lib/vote/blocks";

export const metadata: Metadata = { title: "荒らし対策" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ done?: string | string[] }> };

const KIND_LABEL = { voter: "人(Cookie)", ip: "回線(IP)" } as const;

/** 荒らし対策(#80): NG ワードと、コメントのブロックの一覧・解除。投票を断る回線もここで足し引きする。 */
export default async function AdminModerationPage({ searchParams }: Props) {
  await requireAdmin();
  const db = getDb();
  const [{ done }, words, blocks, voteBlocks] = await Promise.all([
    searchParams,
    listNgWords(db),
    listBlocks(db),
    listVoteBlocks(db),
  ]);
  return (
    <main className="vote-page admin-page">
      <AdminHeader title="荒らし対策" current="moderation" />
      <DoneNotice done={done} />

      <section aria-labelledby="ng-heading" className="admin-section">
        <h2 id="ng-heading" className="admin-section-title">
          NG ワード
        </h2>
        <p className="admin-hint">
          本文かニックネームにここの言葉が含まれるコメントは、書きこめません。すでにあるコメントには効かないので、必要ならコメント一覧から消してください。
        </p>
        <NgWordForm action={addNgWord} />
        {words.length === 0 ? (
          <p className="admin-empty">まだ登録していません。</p>
        ) : (
          <ul className="admin-chips" aria-label="登録している NG ワード">
            {words.map((w) => (
              <li key={w.id} className="admin-chip">
                <span>{w.word}</span>
                <form action={removeNgWord.bind(null, w.id)}>
                  <button type="submit" className="admin-op admin-op-danger">
                    削除<span className="sr-only">(「{w.word}」)</span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="block-heading" className="admin-section">
        <h2 id="block-heading" className="admin-section-title">
          コメントのブロック
        </h2>
        <p className="admin-hint">
          ブロック中の人・回線からは、コメントを書きこめません。ブロックはコメント一覧の「ブロック」から行います。回線のブロックは、同じ回線を使うほかの人(学校や家族など)も書けなくなるので注意してください。
        </p>
        {blocks.length === 0 ? (
          <p className="admin-empty">ブロックしている人・回線はありません。</p>
        ) : (
          <div className="admin-table-wrap card">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">日時</th>
                  <th scope="col">対象</th>
                  <th scope="col">きっかけのコメント</th>
                  <th scope="col">
                    <span className="sr-only">操作</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {blocks.map((b) => (
                  <tr key={b.id}>
                    <td className="admin-num">
                      <time dateTime={b.createdAt.toISOString()}>{formatCommentDate(b.createdAt)}</time>
                    </td>
                    <td>{KIND_LABEL[b.kind]}</td>
                    <th scope="row" className="admin-comment-body">
                      {b.note ?? "(控えなし)"}
                    </th>
                    <td>
                      <form action={unblock.bind(null, b.id)} className="admin-ops">
                        <button type="submit" className="admin-op">
                          解除<span className="sr-only">({formatCommentDate(b.createdAt)} のブロック)</span>
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="vote-block-heading" className="admin-section">
        <h2 id="vote-block-heading" className="admin-section-title">
          投票のブロック
        </h2>
        <p className="admin-hint">
          ここに登録した回線からは、投票できません。すでに入っている票は残ります。回線を替えられると効かず、同じ回線を使うほかの人(学校や家族など)も投票できなくなるので注意してください。
        </p>
        <VoteBlockForm action={addVoteBlock} />
        {voteBlocks.length === 0 ? (
          <p className="admin-empty">投票を断っている回線はありません。</p>
        ) : (
          <div className="admin-table-wrap card">
            <table className="admin-table" aria-label="投票を断っている回線">
              <thead>
                <tr>
                  <th scope="col">日時</th>
                  <th scope="col">回線(ハッシュの先頭)</th>
                  <th scope="col">控え</th>
                  <th scope="col">
                    <span className="sr-only">操作</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {voteBlocks.map((b) => (
                  <tr key={b.id}>
                    <td className="admin-num">
                      <time dateTime={b.createdAt.toISOString()}>{formatCommentDate(b.createdAt)}</time>
                    </td>
                    <th scope="row">
                      <code>{b.ipHash.slice(0, 12)}</code>
                    </th>
                    <td>{b.note ?? "—"}</td>
                    <td>
                      <form action={unblockVote.bind(null, b.id)} className="admin-ops">
                        <button type="submit" className="admin-op">
                          解除<span className="sr-only">(回線 {b.ipHash.slice(0, 12)})</span>
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
