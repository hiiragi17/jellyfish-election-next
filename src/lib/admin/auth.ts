import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, createSessionToken, readAdminConfig, verifySessionToken } from "./session";

/**
 * サーバー側(ページ・Server Actions)でのログイン確認。
 * Proxy でも /admin を守っているが、Server Actions は誰でも直接呼べる API と同じなので、ここでも必ず確かめる。
 */

export function adminConfig() {
  return readAdminConfig(process.env);
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  return verifySessionToken(adminConfig(), token, Date.now());
}

/** ログインしていなければログイン画面へ送る。 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startSession(): Promise<void> {
  const config = adminConfig();
  if (!config) throw new Error("管理画面の設定(ADMIN_PASSWORD / SESSION_SECRET)がありません");
  const { token, expiresAt } = createSessionToken(config, Date.now());
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/admin",
    expires: new Date(expiresAt),
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).set(ADMIN_COOKIE, "", { httpOnly: true, secure: true, sameSite: "strict", path: "/admin", maxAge: 0 });
}
