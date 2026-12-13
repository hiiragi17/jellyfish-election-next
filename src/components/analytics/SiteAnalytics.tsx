"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * 管理画面(`/admin` 以下)の閲覧は数えない(訪問者の数ではないため)。
 * URL のクエリも送らない(共有リンクなどに付いた値を統計に残さない)。
 */
export function filterAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return null;
  url.search = "";
  return { ...event, url: url.toString() };
}

/**
 * Vercel Web Analytics(#74)。Cookie を使わず、ページの閲覧数を数える。
 * 計測のスクリプト(`/_vercel/insights/script.js`)は Vercel が配るので、Vercel 以外(ローカル・E2E)では読み込めず、何も送らない。
 */
export function SiteAnalytics() {
  return <Analytics beforeSend={filterAnalyticsEvent} />;
}
