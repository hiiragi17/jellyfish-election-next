// @vitest-environment node
import { describe, expect, it } from "vitest";
import { SESSION_TTL_MS, checkPassword, createSessionToken, readAdminConfig, verifySessionToken } from "./session";

const config = { password: "correct horse battery", secret: "s".repeat(32) };
const NOW = 1_800_000_000_000;

describe("readAdminConfig", () => {
  it("パスワードと秘密鍵がそろっていて十分に長いときだけ設定を返す", () => {
    expect(readAdminConfig({ ADMIN_PASSWORD: config.password, SESSION_SECRET: config.secret })).toEqual(config);
    expect(readAdminConfig({})).toBeNull();
    expect(readAdminConfig({ ADMIN_PASSWORD: config.password })).toBeNull();
    expect(readAdminConfig({ ADMIN_PASSWORD: "short", SESSION_SECRET: config.secret })).toBeNull();
    expect(readAdminConfig({ ADMIN_PASSWORD: config.password, SESSION_SECRET: "too-short" })).toBeNull();
  });
});

describe("セッションの Cookie", () => {
  it("作った値は期限内なら通り、期限を過ぎると通らない", () => {
    const { token, expiresAt } = createSessionToken(config, NOW);
    expect(expiresAt).toBe(NOW + SESSION_TTL_MS);
    expect(verifySessionToken(config, token, NOW + 1000)).toBe(true);
    expect(verifySessionToken(config, token, expiresAt)).toBe(false);
  });

  it("書き換えた値・別の鍵・パスワードを変えたあとは通らない", () => {
    const { token } = createSessionToken(config, NOW);
    const [exp, sig] = token.split(".");
    expect(verifySessionToken(config, `${Number(exp) + 1}.${sig}`, NOW)).toBe(false);
    const flipped = `${sig.slice(0, -1)}${sig.endsWith("A") ? "B" : "A"}`;
    expect(verifySessionToken(config, `${exp}.${flipped}`, NOW)).toBe(false);
    expect(verifySessionToken({ ...config, secret: "t".repeat(32) }, token, NOW)).toBe(false);
    expect(verifySessionToken({ ...config, password: "another password" }, token, NOW)).toBe(false);
  });

  it("空・形の違う値・期限が長すぎる値・設定がないときは通らない", () => {
    expect(verifySessionToken(config, undefined, NOW)).toBe(false);
    expect(verifySessionToken(config, "", NOW)).toBe(false);
    expect(verifySessionToken(config, "abc", NOW)).toBe(false);
    const far = createSessionToken(config, NOW + SESSION_TTL_MS * 10).token;
    expect(verifySessionToken(config, far, NOW)).toBe(false);
    expect(verifySessionToken(null, createSessionToken(config, NOW).token, NOW)).toBe(false);
  });
});

describe("checkPassword", () => {
  it("同じ文字列だけを正しいとする", () => {
    expect(checkPassword(config, config.password)).toBe(true);
    expect(checkPassword(config, `${config.password} `)).toBe(false);
    expect(checkPassword(config, "")).toBe(false);
  });
});
