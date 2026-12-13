/**
 * 公開ページの読み取りキャッシュ(#68)のタグ。書きこんだら、関係するタグのキャッシュを捨てる。
 * - jellyfish: クラゲの追加・編集・削除(管理画面)
 * - elections: 回の追加・編集・削除(管理画面)
 * - votes: 票が入ったとき(`/api/vote`)
 * - comments: コメントが書かれた・消されたとき(`/api/comments`、管理画面)
 */
export const CACHE_TAGS = {
  jellyfish: "jellyfish",
  elections: "elections",
  votes: "votes",
  comments: "comments",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
