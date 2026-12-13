/** コメント(#11)の決まりごと。ブラウザ側(フォーム)でも使うので、DB に触るものはここに置かない。 */

/** 本文の最大の長さ(文字数) */
export const BODY_MAX = 200;
/** ニックネームの最大の長さ(文字数) */
export const NICKNAME_MAX = 20;
/** ニックネームが空のときに出す名前 */
export const ANONYMOUS_NAME = "名無しのクラゲ好き";
/** 詳細ページに出す件数(新しい順) */
export const LIST_LIMIT = 50;
/** 同じ人(Cookie)が続けて書けるまでの間隔(秒) */
export const VOTER_INTERVAL_SEC = 30;
/** 同じ人(Cookie)が1日(日本時間の0時区切り)に書ける件数 */
export const VOTER_DAILY_CAP = 10;
/** 同じ IP から1時間(毎時0分区切り)に書ける件数(学校など、1つの回線を大勢で使う場合を考えてゆるめ) */
export const IP_HOURLY_CAP = 20;

/** NG ワード(#80)1つの最大の長さ(文字数) */
export const NG_WORD_MAX = 30;

/** 文字数(コードポイント単位。絵文字などのサロゲートペアを2文字に数えない) */
export function charCount(s: string): number {
  return Array.from(s).length;
}
