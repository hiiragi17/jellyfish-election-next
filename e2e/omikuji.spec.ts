import { expect, test } from "@playwright/test";
import { THEMES, VIEWPORTS, expectAxeClean, expectNoOverflow, openWithTheme } from "./a11y-helpers";

test("トップからおみくじを引いて、相棒の投票ページへ進める", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "おみくじのページへ" }).click();
  await page.getByRole("button", { name: "おみくじを引く" }).click();
  const first = await page.locator(".omikuji-name").textContent();
  await page.getByRole("button", { name: "もう一度引く" }).click();
  await expect(page.locator(".omikuji-name")).not.toHaveText(first!);
  const name = await page.locator(".omikuji-name").textContent();
  await page.getByRole("link", { name: "相棒に投票する" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(name!);
});

// 引いた後の画面は a11y.spec.ts では開かないので、ここで点検する
for (const theme of THEMES) {
  for (const vp of VIEWPORTS) {
    test(`結果の画面: ${theme} / ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await openWithTheme(page, "/omikuji", theme);
      await page.getByRole("button", { name: "おみくじを引く" }).click();
      await expect(page.locator(".omikuji-name")).toBeVisible();
      await expectNoOverflow(page);
      await expectAxeClean(page, theme);
    });
  }
}
