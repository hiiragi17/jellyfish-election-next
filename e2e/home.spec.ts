import { expect, test } from "@playwright/test";

test("トップが表示される", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/クラゲ\s*総選挙/);
  await expect(page.getByText("E2E総選挙 開催中")).toBeVisible();
  await expect(page.getByRole("link", { name: "推しに投票する" })).toBeVisible();
});

test("昼・夕方・夜を切り替えられて、開き直しても残る", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  const toggle = page.getByRole("button", { name: /^表示の時間帯/ });

  // 自動 → 昼 → 夕方 → 夜
  await expect(toggle).toHaveAccessibleName(/自動/);
  for (const [label, theme] of [
    ["昼", "day"],
    ["夕方", "dusk"],
    ["夜", "night"],
  ] as const) {
    await toggle.click();
    await expect(toggle).toHaveAccessibleName(new RegExp(`^表示の時間帯: ${label}。`));
    await expect(html).toHaveAttribute("data-theme", theme);
  }

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "night");
  await expect(toggle).toHaveAccessibleName(/^表示の時間帯: 夜。/);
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
