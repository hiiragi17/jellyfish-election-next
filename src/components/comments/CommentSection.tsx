import { ANONYMOUS_NAME, formatCommentDate, type PublicComment } from "@/lib/comments/comments";
import { CommentForm } from "./CommentForm";

type Props = {
  jellyfishId: number;
  jellyfishName: string;
  /** 読み込めなかったときは null(フォームも出さない) */
  comments: { items: PublicComment[]; total: number } | null;
};

/** クラゲの詳細ページのコメント欄(#11)。書くフォームと、新しい順の一覧。 */
export function CommentSection({ jellyfishId, jellyfishName, comments }: Props) {
  return (
    <section aria-labelledby="detail-comments" className="detail-comments">
      <h2 id="detail-comments" className="detail-h2">
        みんなのコメント
        {comments && comments.total > 0 && <span className="detail-rank">{comments.total.toLocaleString("ja-JP")} 件</span>}
      </h2>
      {comments === null ? (
        <p className="vote-lead" role="status">
          コメントを読み込めませんでした。少し待ってから、もう一度開いてね。
        </p>
      ) : (
        <>
          <CommentForm jellyfishId={jellyfishId} jellyfishName={jellyfishName} />
          {comments.items.length === 0 ? (
            <p className="comment-empty">まだコメントはありません。最初のひとことを書いてみてね。</p>
          ) : (
            <ol className="comment-list">
              {comments.items.map((c) => (
                <li key={c.id} className="card comment-item">
                  <p className="comment-head">
                    <span className="comment-name">{c.nickname ?? ANONYMOUS_NAME}</span>
                    <time dateTime={c.createdAt.toISOString()} className="comment-date">
                      {formatCommentDate(c.createdAt)}
                    </time>
                  </p>
                  <p className="comment-body">{c.body}</p>
                </li>
              ))}
            </ol>
          )}
          {comments.total > comments.items.length && (
            <p className="comment-empty">新しい {comments.items.length} 件を表示しています。</p>
          )}
        </>
      )}
    </section>
  );
}
