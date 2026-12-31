// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { turnstileConfig, verifyTurnstile } from "./turnstile";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("turnstileConfig", () => {
  it("サイトキーと秘密鍵の両方があるときだけ有効", () => {
    vi.stubEnv("TURNSTILE_SITE_KEY", "site");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect(turnstileConfig()).toBeNull();
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    expect(turnstileConfig()).toEqual({ siteKey: "site", secret: "secret" });
  });
});

describe("verifyTurnstile", () => {
  const respond = (body: unknown) => {
    const mock = vi.fn(async () => new Response(JSON.stringify(body)));
    vi.stubGlobal("fetch", mock);
    return mock;
  };

  it("秘密鍵とトークンだけを送る(IP は送らない)", async () => {
    const mock = respond({ success: true });
    expect(await verifyTurnstile("secret", "token")).toBe(true);
    const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect([...(init.body as URLSearchParams).entries()]).toEqual([
      ["secret", "secret"],
      ["response", "token"],
    ]);
  });

  it("トークンがない・長すぎるときは、問い合わせずに断る", async () => {
    const mock = respond({ success: true });
    for (const token of [undefined, "", 1, "a".repeat(2049)]) expect(await verifyTurnstile("secret", token)).toBe(false);
    expect(mock).not.toHaveBeenCalled();
  });

  it("失敗の返事と、繋がらないときは通さない", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    respond({ success: false, "error-codes": ["invalid-input-response"] });
    expect(await verifyTurnstile("secret", "token")).toBe(false);
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    expect(await verifyTurnstile("secret", "token")).toBe(false);
  });
});
