import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, readAdminConfig, verifySessionToken } from "@/lib/admin/session";

/**
 * /admin の入口の見張り(#13)。ログインしていなければログイン画面へ、ログイン済みでログイン画面に来たら管理画面へ送る。
 * Cookie の署名を見るだけ(DB は見ない)。各ページと Server Actions でも同じ確認をしている。
 */
export function proxy(request: NextRequest) {
  const loggedIn = verifySessionToken(readAdminConfig(process.env), request.cookies.get(ADMIN_COOKIE)?.value, Date.now());
  const isLogin = request.nextUrl.pathname === "/admin/login";
  let response: NextResponse;
  if (!loggedIn && !isLogin) response = NextResponse.redirect(new URL("/admin/login", request.url));
  else if (loggedIn && isLogin) response = NextResponse.redirect(new URL("/admin", request.url));
  else response = NextResponse.next();
  // 管理画面は検索に載せない
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
