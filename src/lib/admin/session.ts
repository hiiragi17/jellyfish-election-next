import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * 管理画面のログイン状態(#13)。サインアップはなく、管理者は1人(パスワードは環境変数 `ADMIN_PASSWORD`)。
 * Cookie には「有効期限」と、その期限への署名(HMAC-SHA256、鍵は `SESSION_SECRET`)だけを入れる。
 * 署名にはパスワードから作った値も混ぜるので、パスワードか秘密鍵を変えると、ログイン中の人はみな締め出される。
 * Proxy(Node.js で動く)とサーバーの両方から使うので、Next.js の API には触らない。
 */

export const ADMIN_COOKIE = "jf_admin";
/** ログインが続く長さ。管理作業のあいだだけ持てばよいので短め */
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
/** 秘密鍵の最低の長さ。短い鍵では署名を総当たりで破られる */
export const MIN_SECRET_LENGTH = 32;
/** パスワードの最低の長さ。総当たりへの備えは、長いパスワードに頼る(回数制限の置き場がないため) */
export const MIN_PASSWORD_LENGTH = 12;

export type AdminConfig = { password: string; secret: string };

/**
 * 環境変数から設定を読む。どちらかが無い・短すぎるときは null(ログインできない)。
 * 本番で設定を忘れても、弱い鍵のまま管理画面が開いてしまわないようにする。
 */
export function readAdminConfig(env: Record<string, string | undefined>): AdminConfig | null {
  const password = env.ADMIN_PASSWORD ?? "";
  const secret = env.SESSION_SECRET ?? "";
  if (password.length < MIN_PASSWORD_LENGTH || secret.length < MIN_SECRET_LENGTH) return null;
  return { password, secret };
}

function sign(config: AdminConfig, expiresAt: number): string {
  const passwordTag = createHash("sha256").update(config.password).digest("base64url");
  return createHmac("sha256", config.secret).update(`admin|${expiresAt}|${passwordTag}`).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** ログインした人に渡す Cookie の値(`<期限のミリ秒>.<署名>`)。 */
export function createSessionToken(config: AdminConfig, nowMs: number): { token: string; expiresAt: number } {
  const expiresAt = nowMs + SESSION_TTL_MS;
  return { token: `${expiresAt}.${sign(config, expiresAt)}`, expiresAt };
}

/** Cookie の値が、期限内で、正しく署名されているか。 */
export function verifySessionToken(config: AdminConfig | null, token: string | undefined, nowMs: number): boolean {
  if (!config || !token) return false;
  const match = /^(\d{1,15})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return false;
  const expiresAt = Number(match[1]);
  // 期限切れと、期限が長すぎるもの(作った覚えのない値)は通さない
  if (expiresAt <= nowMs || expiresAt > nowMs + SESSION_TTL_MS) return false;
  return safeEqual(match[2], sign(config, expiresAt));
}

/** 入力されたパスワードが正しいか。長さや中身で答えの速さが変わらないよう、ハッシュどうしを比べる。 */
export function checkPassword(config: AdminConfig, input: string): boolean {
  const digest = (s: string) => createHmac("sha256", config.secret).update(s).digest("base64url");
  return safeEqual(digest(input), digest(config.password));
}
