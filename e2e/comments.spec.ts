import { expect, test, type Page } from "@playwright/test";
import { THEMES, expectAxeClean, expectNoOverflow, openWithTheme } from "./a11y-helpers";
import { JELLYFISHES } from "../src/lib/db/seed/jellyfishes";
import { deleteCommentsFor } from "./db";
import { E2E_ADMIN_PASSWORD } from "./env";

/**
 * コメント(#11)。クラゲの詳細ページで書き、管理画面から消せることを、本物の画面で通しで確かめる。
 * ほかのテストに響かないよう、書いたコメントは後片付けで消す。
 */

const target = JELLYFISHES[2];

// 連投の制限は IP でも数えるので、テストごとに別の IP として扱わせる
let ipSeq = 0;
test.beforeEach(async ({ context }) => {
  ipSeq += 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${ipSeq}` });
});
test.afterEach(() => deleteCommentsFor(target.slug));

const bodyBox = (page: Page) => page.getByRole("textbox", { name: `${target.name}へのコメント` });

async function writeComment(page: Page, body: string, nickname?: string) {
  if (nickname !== undefined) await page.getByRole("textbox", { name: /ニックネーム/ }).fill(nickname);
  await bodyBox(page).fill(body);
  await page.getByRole("button", { name: "書きこむ" }).click();
}

test("詳細ページでコメントを書くと一覧に出て、続けて書くと待つように言われる。管理画面から消せる", async ({ page }) => {
  await page.goto(`/vote/${target.slug}`);
  await expect(page.getByText(/まだコメントはありません/)).toBeVisible();

  await writeComment(page, "ふわふわで\nかわいい", "E2Eのクラゲ好き");
  const form = page.locator(".comment-form");
  await expect(form.getByRole("status")).toHaveText("コメントを書きこみました!");
  const item = page.locator(".comment-item").first();
  await expect(item).toContainText("E2Eのクラゲ好き");
  await expect(item.locator(".comment-body")).toHaveText("ふわふわで\nかわいい");
  await expect(page.getByRole("heading", { name: /みんなのコメント\s*1 件/ })).toBeVisible();
  await expect(bodyBox(page)).toHaveValue("");

  // 続けて書くと断られ、本文は残る
  await writeComment(page, "もうひとこと");
  await expect(form.getByRole("status")).toHaveText("続けて書くときは、少し待ってからにしてね。");
  await expect(bodyBox(page)).toHaveValue("もうひとこと");
  await expect(page.locator(".comment-item")).toHaveCount(1);

  // 管理画面から消す
  await page.goto("/admin/login");
  await page.getByLabel("パスワード").fill(E2E_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "ログイン" }).click();
  await page.getByRole("link", { name: "コメント" }).click();
  await expect(page).toHaveURL(/\/admin\/comments$/);
  const row = page.locator(".admin-table tbody tr").filter({ hasText: "E2Eのクラゲ好き" });
  await expect(row).toContainText(target.name);
  await row.getByRole("button", { name: /削除/ }).click();
  await expect(page).toHaveURL(/\/admin\/comments\?done=deleted$/);
  await expect(page.getByRole("status")).toHaveText("削除しました。");
  await expect(page.locator(".admin-table tbody tr").filter({ hasText: "E2Eのクラゲ好き" })).toHaveCount(0);

  await page.goto(`/vote/${target.slug}`);
  await expect(page.getByText(/まだコメントはありません/)).toBeVisible();
});

test("URL を書くと断られる", async ({ page }) => {
  await page.goto(`/vote/${target.slug}`);
  await writeComment(page, "https://example.com を見て");
  await expect(page.locator(".comment-form").getByRole("status")).toHaveText("URL は書けません。");
  await expect(page.locator(".comment-item")).toHaveCount(0);
});

test("コメントのある詳細ページは、3テーマ・スマホ幅で axe の違反がなく、横にはみ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/vote/${target.slug}`);
  await writeComment(page, "とても長いニックネームのテストとコメントの折り返しのテストです。".repeat(3), "長い名前のクラゲ好きさん");
  await expect(page.locator(".comment-item")).toHaveCount(1);
  for (const theme of THEMES) {
    await test.step(theme, async () => {
      await openWithTheme(page, `/vote/${target.slug}`, theme);
      await expectNoOverflow(page);
      await expectAxeClean(page, theme);
    });
  }
});
