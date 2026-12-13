import { expect, test, type Page } from "@playwright/test";
import { THEMES, expectAxeClean, expectNoOverflow, openWithTheme } from "./a11y-helpers";
import { JELLYFISHES } from "../src/lib/db/seed/jellyfishes";
import { clearModeration, deleteCommentsFor } from "./db";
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
test.afterEach(async () => {
  await deleteCommentsFor(target.slug);
  await clearModeration();
});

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

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("パスワード").fill(E2E_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("管理画面で NG ワードを足すと、その言葉を含むコメントは断られる(#80)", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "荒らし対策" }).click();
  await page.getByRole("textbox", { name: /追加する言葉/ }).fill("トゲトゲ");
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page).toHaveURL(/\/admin\/moderation\?done=created$/);
  await expect(page.getByRole("list", { name: "登録している NG ワード" })).toContainText("トゲトゲ");

  await page.goto(`/vote/${target.slug}`);
  await writeComment(page, "とげ とげ してる");
  await expect(page.locator(".comment-form").getByRole("status")).toHaveText("使えない言葉が含まれているため、書きこめません。");
  await expect(page.locator(".comment-item")).toHaveCount(0);
});

test("管理画面で書いた人をブロックすると、コメントが消えて書けなくなり、解除すると書ける(#80)", async ({ page }) => {
  await page.goto(`/vote/${target.slug}`);
  await writeComment(page, "荒らしのコメント", "E2Eの荒らし");
  await expect(page.locator(".comment-item")).toHaveCount(1);

  await signIn(page);
  await page.goto("/admin/comments");
  const row = page.locator(".admin-table tbody tr").filter({ hasText: "E2Eの荒らし" });
  await row.getByText(/^ブロック/).click();
  await row.getByRole("button", { name: "この人(Cookie)をブロック" }).click();
  await expect(page).toHaveURL(/\/admin\/comments\?done=blocked$/);
  await expect(page.getByRole("status")).toHaveText("ブロックし、その人(回線)のコメントを削除しました。");
  await expect(page.locator(".admin-table tbody tr").filter({ hasText: "E2Eの荒らし" })).toHaveCount(0);

  await page.goto(`/vote/${target.slug}`);
  await expect(page.getByText(/まだコメントはありません/)).toBeVisible();
  await writeComment(page, "もう一度");
  await expect(page.locator(".comment-form").getByRole("status")).toHaveText("このコメント欄には書きこめません。");

  await page.goto("/admin/moderation");
  const block = page.locator(".admin-table tbody tr").filter({ hasText: "荒らしのコメント" });
  await expect(block).toContainText("人(Cookie)");
  await block.getByRole("button", { name: /解除/ }).click();
  await expect(page).toHaveURL(/\/admin\/moderation\?done=unblocked$/);

  await page.goto(`/vote/${target.slug}`);
  await writeComment(page, "反省しました", "E2Eの元荒らし");
  await expect(page.locator(".comment-form").getByRole("status")).toHaveText("コメントを書きこみました!");

  // 後片付けは管理画面から(DB を直接消すと、詳細ページのキャッシュに残って次のテストに響く)
  await page.goto("/admin/comments");
  await page.locator(".admin-table tbody tr").filter({ hasText: "E2Eの元荒らし" }).getByRole("button", { name: /削除/ }).click();
  await expect(page).toHaveURL(/\/admin\/comments\?done=deleted$/);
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
