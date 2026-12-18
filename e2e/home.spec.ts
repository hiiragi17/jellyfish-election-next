import { expect, test } from "@playwright/test";

test("トップが表示される", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/クラゲ\s*総選挙/);
  await expect(page.getByText("E2E総選挙 開催中")).toBeVisible();
  await expect(page.getByRole("link", { name: "推しに投票する" })).toBeVisible();
});

test("公開側には昼・夕方・夜の切り替えボタンがなく、時刻でテーマが決まる(#73)", async ({ page }) => {
  // 管理画面で「夜」を選んだ後でも、公開側は時刻(昼の12時)のテーマになる
  await page.clock.setFixedTime(new Date("2026-01-01T12:00:00+09:00"));
  await page.addInitScript(() => localStorage.setItem("jf-theme-mode", "night"));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "day");
  await expect(page.getByRole("button", { name: /^表示の時間帯/ })).toHaveCount(0);
});

test("ナビの「クラゲ図鑑」から図鑑を開き、詳細ページへ進める", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation").getByRole("link", { name: "クラゲ図鑑" }).first().click();
  await expect(page).toHaveURL(/\/jellyfish$/);
  await expect(page.getByRole("heading", { level: 1, name: "クラゲ図鑑" })).toBeVisible();
  // 48種すべてが、どこかの綱の下に載っている
  await expect(page.locator(".zukan-link")).toHaveCount(48);
  await page.locator(".zukan-link").first().click();
  await expect(page).toHaveURL(/\/vote\/[a-z]+$/);
});

test("トップの水槽の紹介から、水槽づくりへ進める(#133)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "自分だけの水槽をつくろう" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "水槽をつくる" }).click();
  await expect(page).toHaveURL(/\/tank$/);
  await expect(page.getByRole("heading", { level: 1, name: "わたしのクラゲ水槽" })).toBeVisible();
});
