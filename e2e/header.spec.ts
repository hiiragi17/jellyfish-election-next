import { expect, test } from "@playwright/test";
import { expectAxeClean, openWithTheme } from "./a11y-helpers";

/** ヘッダー(#117)。スマホ幅ではメニューボタンで開閉し、PC 幅ではナビが常に出る。 */

const menu = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "メインメニュー" });
const toggle = (page: import("@playwright/test").Page) => page.getByRole("button", { name: /^メニューを(開く|閉じる)$/ });

test("スマホ幅(360px): ヘッダーが1行で、メニューボタンで開くと全項目に行ける", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/terms");
  await expect(toggle(page)).toBeVisible();
  await expect(menu(page)).toBeHidden();
  const header = await page.locator(".site-header").boundingBox();
  expect(header!.height).toBeLessThan(80); // 1行(折り返すと 2 行ぶんの高さになる)

  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-expanded", "true");
  for (const name of ["投票する", "開票結果", "クラゲ図鑑", "水槽をつくる"]) {
    await expect(menu(page).getByRole("link", { name })).toBeVisible();
  }
  const btn = await toggle(page).boundingBox();
  expect(btn!.width).toBeGreaterThanOrEqual(48);
  await page.keyboard.press("Escape");
  await expect(menu(page)).toBeHidden();
  await expect(toggle(page)).toBeFocused();

  // 外側(暗くした部分)をタップしても閉じる
  await toggle(page).click();
  await page.mouse.click(180, 700);
  await expect(menu(page)).toBeHidden();

  await toggle(page).click();
  await menu(page).getByRole("link", { name: "水槽をつくる" }).click();
  await expect(page).toHaveURL(/\/tank$/);
  await expect(menu(page)).toBeHidden(); // 遷移したら閉じる
});

test("PC 幅: メニューボタンは出ず、ナビが常に出る", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/terms");
  await expect(toggle(page)).toBeHidden();
  await expect(menu(page).getByRole("link", { name: "投票する" })).toBeVisible();
});

for (const theme of ["day", "dusk", "night"] as const) {
  test(`スマホ幅でメニューを開いたまま、axe の違反がない(${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openWithTheme(page, "/terms", theme);
    await toggle(page).click();
    await expect(menu(page)).toBeVisible();
    await expectAxeClean(page, theme);
  });
}
