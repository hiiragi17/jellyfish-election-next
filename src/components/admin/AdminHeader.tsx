import Link from "next/link";
import { logout } from "@/lib/actions/admin";

/** 管理画面の見出しとメニュー(クラゲ・回・コメント・荒らし対策・ログアウト)。 */
export function AdminHeader({ title, current }: { title: string; current: "jellyfish" | "elections" | "comments" | "moderation" }) {
  return (
    <header className="admin-header">
      <p className="admin-kicker">管理画面</p>
      <h1 className="vote-title admin-title">{title}</h1>
      <nav aria-label="管理メニュー" className="admin-menu">
        <Link href="/admin" aria-current={current === "jellyfish" ? "page" : undefined} className="admin-menu-link">
          クラゲ
        </Link>
        <Link href="/admin/elections" aria-current={current === "elections" ? "page" : undefined} className="admin-menu-link">
          回(期間)
        </Link>
        <Link href="/admin/comments" aria-current={current === "comments" ? "page" : undefined} className="admin-menu-link">
          コメント
        </Link>
        <Link href="/admin/moderation" aria-current={current === "moderation" ? "page" : undefined} className="admin-menu-link">
          荒らし対策
        </Link>
        <form action={logout} className="admin-logout">
          <button type="submit" className="admin-menu-link">
            ログアウト
          </button>
        </form>
      </nav>
    </header>
  );
}

const DONE_MESSAGES: Record<string, string> = {
  created: "追加しました。",
  updated: "保存しました。",
  deleted: "削除しました。",
  blocked: "ブロックし、その人(回線)のコメントを削除しました。",
  unblocked: "ブロックを解除しました。",
  "vote-blocked": "その回線からの投票を断るようにしました。",
  missing: "対象のコメントが見つからなかったため、ブロックできませんでした(ほかの画面で消された可能性があります)。",
};

/** 保存のあとに一覧の上に出すお知らせ(`?done=`)。 */
export function DoneNotice({ done }: { done?: string | string[] }) {
  // `?done=__proto__` などで Object.prototype のものを拾わないよう、自分のキーだけを見る
  const message = typeof done === "string" && Object.hasOwn(DONE_MESSAGES, done) ? DONE_MESSAGES[done] : undefined;
  if (!message) return null;
  return (
    <p role="status" className="admin-done">
      {message}
    </p>
  );
}
