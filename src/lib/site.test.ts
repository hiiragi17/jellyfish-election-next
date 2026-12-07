import { describe, expect, it } from "vitest";
import { siteUrl } from "./site";

describe("siteUrl", () => {
  it("NEXT_PUBLIC_SITE_URL を優先し、末尾の / は外す", () => {
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://kurage.example/", VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe(
      "https://kurage.example",
    );
  });

  it("なければ Vercel の本番ドメイン、どちらもなければ開発用", () => {
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "kurage.vercel.app" })).toBe("https://kurage.vercel.app");
    expect(siteUrl({})).toBe("http://localhost:3000");
  });
});
