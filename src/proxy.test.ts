// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "./proxy";
import { ADMIN_COOKIE, createSessionToken } from "@/lib/admin/session";

const config = { password: "correct horse battery", secret: "s".repeat(32) };

beforeEach(() => {
  vi.stubEnv("ADMIN_PASSWORD", config.password);
  vi.stubEnv("SESSION_SECRET", config.secret);
});
afterEach(() => vi.unstubAllEnvs());

function req(path: string, token?: string) {
  const r = new NextRequest(`http://localhost${path}`);
  if (token) r.cookies.set(ADMIN_COOKIE, token);
  return r;
}

describe("proxy(/admin の見張り)", () => {
  it("ログインしていなければ、ログイン画面へ送る", () => {
    for (const path of ["/admin", "/admin/jellyfish/1", "/admin/elections"]) {
      const res = proxy(req(path));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost/admin/login");
    }
    expect(proxy(req("/admin", "123.bad")).headers.get("location")).toBe("http://localhost/admin/login");
  });

  it("ログイン画面はそのまま見せ、ログイン済みなら管理画面へ送る", () => {
    expect(proxy(req("/admin/login")).headers.get("location")).toBeNull();
    const { token } = createSessionToken(config, Date.now());
    expect(proxy(req("/admin/login", token)).headers.get("location")).toBe("http://localhost/admin");
    expect(proxy(req("/admin/jellyfish/1", token)).headers.get("location")).toBeNull();
  });

  it("設定がないときは、Cookie があってもログイン扱いにしない", () => {
    const { token } = createSessionToken(config, Date.now());
    vi.stubEnv("SESSION_SECRET", "");
    expect(proxy(req("/admin", token)).headers.get("location")).toBe("http://localhost/admin/login");
  });

  it("検索に載せないよう X-Robots-Tag を付ける", () => {
    expect(proxy(req("/admin/login")).headers.get("x-robots-tag")).toContain("noindex");
  });
});
