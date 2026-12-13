import { describe, expect, it } from "vitest";
import { filterAnalyticsEvent } from "./SiteAnalytics";

describe("filterAnalyticsEvent", () => {
  it("管理画面の閲覧は送らない", () => {
    for (const path of ["/admin", "/admin/", "/admin/elections", "/admin/login"]) {
      expect(filterAnalyticsEvent({ type: "pageview", url: `https://example.com${path}` })).toBeNull();
    }
  });

  it("公開側の閲覧は、クエリを外して送る", () => {
    expect(filterAnalyticsEvent({ type: "pageview", url: "https://example.com/vote/mizukurage?utm_source=x&a=1" })).toEqual({
      type: "pageview",
      url: "https://example.com/vote/mizukurage",
    });
    expect(filterAnalyticsEvent({ type: "pageview", url: "https://example.com/administrator" })).toEqual({
      type: "pageview",
      url: "https://example.com/administrator",
    });
  });
});
