import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** アクセシビリティの点検(#14)で使う道具。a11y.spec.ts と admin.spec.ts から使う。 */

export const THEMES = ["day", "dusk", "night"] as const;
export type Theme = (typeof THEMES)[number];
export const VIEWPORTS = [
  { name: "スマホ", width: 360, height: 740 },
  { name: "PC", width: 1280, height: 800 },
];

/**
 * 背景(海・空)はグラデーションで、axe は色を正しく拾えない(夜の地の色で計算してしまう)。
 * そこで背景を消し、各テーマで文字にいちばん厳しい色(実際の背景の画素から測った値)を敷いて調べる。
 * 昼・夕方は文字が濃いので背景のいちばん暗い所、夜は文字が淡いので背景のいちばん明るい所。
 */
const WORST_BG: Record<Theme, string> = { day: "#8fd8fe", dusk: "#f5a397", night: "#123971" };

/** テーマごとに、その時間帯に入る時刻(日本時間)。公開側は時刻でしかテーマが変わらないため、時計を合わせて開く(#73)。 */
const THEME_TIME: Record<Theme, string> = {
  day: "2026-01-01T12:00:00+09:00",
  dusk: "2026-01-01T17:00:00+09:00",
  night: "2026-01-01T22:00:00+09:00",
};

export async function openWithTheme(page: Page, path: string, theme: Theme) {
  await page.clock.setFixedTime(new Date(THEME_TIME[theme]));
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

/** 横にはみ出していないこと。 */
export async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "横スクロールが出ている").toBe(0);
}

/** axe(WCAG 2.1 A / AA)で違反がないこと。背景はテーマごとのいちばん厳しい色に置き換えて調べる。 */
export async function expectAxeClean(page: Page, theme: Theme) {
  await page.addStyleTag({
    content: `.backdrop{display:none!important} html{background:${WORST_BG[theme]}!important}`,
  });
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const report = violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}\n  ${n.failureSummary?.replace(/\n/g, "\n  ")}`),
  );
  expect(report, report.join("\n")).toEqual([]);
}
