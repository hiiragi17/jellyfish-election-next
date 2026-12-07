import { createHmac } from "node:crypto";

/**
 * 投票者の Cookie ID や IP を、そのまま保存せずにハッシュにする。
 * 秘密鍵付きの HMAC なので、DB が漏れても IP を総当たりで割り出せない。
 * 種類(`voter` / `ip`)を混ぜるので、同じ文字列でも別のハッシュになる。
 */
export function hashValue(secret: string, kind: "voter" | "ip", value: string): string {
  return createHmac("sha256", secret).update(`${kind}:${value}`).digest("hex");
}
