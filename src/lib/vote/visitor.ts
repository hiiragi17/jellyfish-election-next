import { randomUUID } from "node:crypto";
import { hashValue } from "./hash";

/** 投票者・コメント投稿者を見分ける Cookie。中身はランダムな ID で、保存するときはハッシュにする。 */
export const VOTER_COOKIE = "jf-voter";
const ONE_YEAR = 60 * 60 * 24 * 365;

export type VisitorDeps = { secret: string; secureCookie?: boolean };

/** JSON の応答。`Set-Cookie` を付けたいときは `extraHeaders` に渡す。キャッシュはさせない。 */
export function json(body: unknown, status: number, extraHeaders?: string[]) {
  const headers = new Headers({
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  for (const h of extraHeaders ?? []) headers.append("set-cookie", h);
  return new Response(JSON.stringify(body), { status, headers });
}

/**
 * 本文が JSON として送られたか。パラメータ(`; charset=utf-8`)を除いた MIME タイプが
 * `application/json` と一致するときだけ通す。`text/plain; application/json` のような、
 * ブラウザがプリフライトなしで送れる偽装は弾く(他サイトから閲覧者の回線で投稿させないため)。
 */
export function isJsonRequest(req: Request): boolean {
  const mime = (req.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  return mime === "application/json";
}

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=") || null;
  }
  return null;
}

/** プロキシ越しの先頭の IP。取れなければ "unknown"(全員が同じ IP 扱いになるだけで、落ちはしない)。 */
function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip") || "unknown";
}

/** Cookie の ID(なければ新しく作る)と IP を、ハッシュにして返す。 */
export function identify(req: Request, { secret, secureCookie }: VisitorDeps) {
  const existing = readCookie(req, VOTER_COOKIE);
  const id =
    existing && /^[0-9a-f-]{36}$/.test(existing) ? existing : randomUUID();
  const cookie =
    `${VOTER_COOKIE}=${id}; Path=/; Max-Age=${ONE_YEAR}; HttpOnly; SameSite=Lax` +
    (secureCookie ? "; Secure" : "");
  return {
    voterHash: hashValue(secret, "voter", id),
    ipHash: hashValue(secret, "ip", clientIp(req)),
    setCookie: cookie,
  };
}
