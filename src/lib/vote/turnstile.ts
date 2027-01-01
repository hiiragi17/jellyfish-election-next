/**
 * Cloudflare Turnstile(ボット対策)。サイトキーと秘密鍵の両方があるときだけ有効になる。
 * IP は Cloudflare の検証 API に送らない(`remoteip` は任意の項目)。
 */
export const TURNSTILE_ACTION = "vote";
const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const VERIFY_TIMEOUT_MS = 5000;
/** Cloudflare が示しているトークンの長さの上限 */
const TOKEN_MAX = 2048;

export function turnstileConfig(): { siteKey: string; secret: string } | null {
  const siteKey = process.env.TURNSTILE_SITE_KEY;
  const secret = process.env.TURNSTILE_SECRET_KEY;
  return siteKey && secret ? { siteKey, secret } : null;
}

/** 画面に渡すサイトキー。無効なときは null */
export function turnstileSiteKey(): string | null {
  return turnstileConfig()?.siteKey ?? null;
}

/** 画面で取ったトークンを確かめる。Cloudflare に繋がらないときも通さない(通すと、対策が外れたことに気づけない) */
export async function verifyTurnstile(secret: string, token: unknown): Promise<boolean> {
  if (typeof token !== "string" || token.length === 0 || token.length > TOKEN_MAX) return false;
  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });
    const data = (await res.json()) as { success?: unknown; "error-codes"?: unknown };
    if (data.success === true) return true;
    // 秘密鍵の入れ間違いに気づけるように、理由だけ残す(トークンや鍵は出さない)
    console.warn("Turnstile の確認に通りませんでした", data["error-codes"]);
    return false;
  } catch (error) {
    console.error("Turnstile の確認ができませんでした", error);
    return false;
  }
}
