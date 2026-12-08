/** サイト名と説明(メタデータ・OGP で使う)。 */
export const SITE_NAME = "クラゲ総選挙";
export const SITE_DESCRIPTION = "クラゲの選抜メンバー上位を、みんなの投票で決めよう。推しのクラゲに、1日3票。";

/**
 * サイトの URL(OGP 画像・サイトマップの絶対 URL に使う)。
 * `NEXT_PUBLIC_SITE_URL` があればそれ、なければ Vercel の本番ドメイン、どちらもなければ開発用。
 */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
