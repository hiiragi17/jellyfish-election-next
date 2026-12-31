import { expect, test, type Page } from "@playwright/test";
import { THEMES, VIEWPORTS, expectAxeClean, expectNoOverflow, openWithTheme } from "./a11y-helpers";
import { deleteJellyfishBySlug } from "./db";
import { E2E_ADMIN_PASSWORD } from "./env";

/**
 * 管理画面(#13)。ログイン、クラゲの追加・編集・削除、回の追加・編集を、本物の画面で通しで確かめる。
 * 後のテスト(48種そろっている前提)に響かないよう、足したクラゲは同じテストの中で消す(失敗したときも後片付けで消す)。
 */

const TEST_SLUG = "e2e-test-kurage";
test.afterEach(() => deleteJellyfishBySlug(TEST_SLUG));

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("パスワード").fill(E2E_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("ログインしていなければ、ログイン画面へ送られる。パスワードを間違えると入れない", async ({ page }) => {
  for (const path of ["/admin", "/admin/jellyfish/new", "/admin/elections", "/admin/comments"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
  await page.getByLabel("パスワード").fill("wrong-password");
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page.locator(".admin-alert")).toHaveText("パスワードが違います。");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("ログインするとクラゲの一覧が出て、ログアウトすると入れなくなる", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "クラゲ" })).toBeVisible();
  await expect(page.getByText("48 種")).toBeVisible();
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(48);
  // ログイン済みでログイン画面を開くと、管理画面へ戻される
  await page.goto("/admin/login");
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("管理画面では昼・夕方・夜を切り替えられて、開き直しても残る。公開側には効かない(#73)", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-01-01T12:00:00+09:00"));
  await signIn(page);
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

  // 公開側は時刻(昼の12時)のまま
  await page.goto("/");
  await expect(html).toHaveAttribute("data-theme", "day");
  await expect(toggle).toHaveCount(0);
});

test("クラゲを追加・編集・削除でき、公開ページにも反映される", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "クラゲを追加" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "クラゲを追加" })).toBeVisible();

  // 入力の誤りは、入れた内容を残したまま項目ごとに知らせる
  await page.getByLabel("名前").fill("テストクラゲ");
  await page.getByLabel("URL 名").fill("Test Kurage");
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page.locator(".admin-alert")).toContainText("入力を直してください");
  await expect(page.getByLabel("URL 名")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("名前")).toHaveValue("テストクラゲ");

  await page.getByLabel("URL 名").fill(TEST_SLUG);
  await page.getByLabel("ひとこと(カード用)").fill("E2E テストで足したクラゲ。");
  await page.getByLabel("綱", { exact: true }).fill("鉢虫綱");
  await page.getByLabel("並び順").fill("999");
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page).toHaveURL(/\/admin\?done=created$/);
  await expect(page.getByRole("status")).toHaveText("追加しました。");
  await expect(page.getByText("49 種")).toBeVisible();

  await page.goto(`/vote/${TEST_SLUG}`);
  await expect(page.getByRole("heading", { level: 1, name: "テストクラゲ" })).toBeVisible();

  // 編集
  await page.goto("/admin");
  const row = (name: string | RegExp) => page.getByRole("row").filter({ has: page.getByRole("rowheader", { name }) });
  await row(/テストクラゲ/).getByRole("link", { name: /^編集/ }).click();
  await expect(page.getByLabel("URL 名")).toHaveValue(TEST_SLUG);
  await page.getByLabel("名前").fill("テストクラゲ改");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByRole("status")).toHaveText("保存しました。");
  await expect(page.getByRole("rowheader", { name: /テストクラゲ改/ })).toBeVisible();

  // 削除(確認画面を挟む)
  await row(/テストクラゲ改/).getByRole("link", { name: /^削除/ }).click();
  await expect(page.getByText("まだ票が入っていません")).toBeVisible();
  await page.getByRole("button", { name: "削除する" }).click();
  await expect(page.getByRole("status")).toHaveText("削除しました。");
  await expect(page.getByText("48 種")).toBeVisible();
  const res = await page.goto(`/vote/${TEST_SLUG}`);
  expect(res?.status()).toBe(404);
});

test("回を追加・編集でき、期間の重なりは断られる", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "回(期間)" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "回(期間)" })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "開催中" })).toHaveCount(1);

  await page.getByRole("link", { name: "回を追加" }).click();
  await page.getByLabel("名前").fill("E2E の次の回");
  await page.getByLabel("URL 名").fill("e2e-next");
  // 開催中の e2e の回(昨日〜30日後)と重なる
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  await page.getByLabel("開始日").fill(today);
  await page.getByLabel("終了日").fill("2099-12-31");
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page.locator("#startsOn-error")).toContainText("期間が重なっています");

  await page.getByLabel("開始日").fill("2099-01-01");
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page.getByRole("status")).toHaveText("追加しました。");
  const row = page.getByRole("row").filter({ hasText: "E2E の次の回" });
  await expect(row).toContainText("これから");

  await row.getByRole("link", { name: /編集/ }).click();
  await page.getByLabel("終了日").fill("2099-06-30");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByRole("status")).toHaveText("保存しました。");
  await expect(page.getByRole("row").filter({ hasText: "E2E の次の回" })).toContainText("2099-01-01 〜 2099-06-30");
});

test.describe("管理画面のアクセシビリティ", () => {
  const ADMIN_PAGES = [
    { name: "クラゲ一覧", path: "/admin" },
    { name: "クラゲの追加", path: "/admin/jellyfish/new" },
    { name: "クラゲの削除の確認", path: "/admin/jellyfish/1/delete" },
    { name: "回の一覧", path: "/admin/elections" },
    { name: "回の追加", path: "/admin/elections/new" },
    { name: "コメントの一覧", path: "/admin/comments" },
    { name: "荒らし対策", path: "/admin/moderation" },
  ];
  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      test(`${theme} / ${vp.name}: axe の違反がなく、横にはみ出さない`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await signIn(page);
        for (const p of ADMIN_PAGES) {
          await test.step(p.name, async () => {
            await openWithTheme(page, p.path, theme);
            await expectNoOverflow(page);
            await expectAxeClean(page, theme);
          });
        }
        // エラーを出したフォーム
        await test.step("エラーのあるフォーム", async () => {
          await openWithTheme(page, "/admin/jellyfish/new", theme);
          await page.getByRole("button", { name: "追加する" }).click();
          await expect(page.locator(".admin-alert")).toBeVisible();
          await expectAxeClean(page, theme);
        });
      });
    }
  }
});

test("投票を断る回線を、ハッシュの貼り付けで足して解除できる", async ({ page }) => {
  // テストのサーバーの投票者の IP とは一致しないハッシュにする(ほかの投票のテストを止めないため)
  const hash = "f".repeat(64);
  await signIn(page);
  await page.goto("/admin/moderation");
  await page.getByLabel(/断る回線の ip_hash/).fill(hash);
  await page.getByLabel("控え").fill("E2E の控え");
  await page.getByRole("button", { name: "投票を断る" }).click();
  await expect(page).toHaveURL(/\/admin\/moderation\?done=vote-blocked$/);
  const row = page.getByRole("row").filter({ hasText: "E2E の控え" });
  await expect(row).toContainText(hash.slice(0, 12));

  // 一覧に行がある状態でも、スマホ幅ではみ出さず、axe の違反がないこと
  await page.setViewportSize({ width: 360, height: 800 });
  for (const theme of THEMES) {
    await openWithTheme(page, "/admin/moderation", theme);
    await expectNoOverflow(page);
    await expectAxeClean(page, theme);
  }

  await row.getByRole("button", { name: /解除/ }).click();
  await expect(page).toHaveURL(/\/admin\/moderation\?done=unblocked$/);
  await expect(row).toHaveCount(0);
});
