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

// 大吉は枠と札が増えるので、運勢を固定して点検する
for (const theme of THEMES) {
  test(`大吉の画面: ${theme}`, async ({ page }) => {
    await page.addInitScript(() => {
      Math.random = () => 0;
    });
    await page.setViewportSize({ width: 360, height: 740 });
    await openWithTheme(page, "/omikuji", theme);
    await page.getByRole("button", { name: "おみくじを引く" }).click();
    await expect(page.getByText("クラゲの群れがお祝い中")).toBeVisible();
    // 設定が「動きを減らす」なので、群れと泡は出ない
    await expect(page.locator(".omikuji-fx")).toBeHidden();
    await expectNoOverflow(page);
    await expectAxeClean(page, theme);
  });
}
