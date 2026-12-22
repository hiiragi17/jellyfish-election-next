import { expect, test } from "@playwright/test";
import { JELLYFISHES } from "../src/lib/db/seed/jellyfishes";
import { expectAxeClean, expectNoOverflow, openWithTheme, THEMES } from "./a11y-helpers";
import { daysBetween, jstToday } from "../src/lib/election/period";
import { createFinishedRound, endsOnOf, removeRound } from "./db";

// 開票演出(#17)は終わった回だけ。過去の回を票つきで作って調べる
const ROUND = "e2e-finished";
// 12匹に 12 → 1 票(1位は1匹、第10位まで発表され、11・12位は発表しない)
const VOTES: [string, number][] = JELLYFISHES.slice(0, 12).map((j, i) => [j.slug, 12 - i]);
const nameOf = (i: number) => JELLYFISHES[i].name;

// 演出は「動きを減らす」設定では出さないので、このファイルでは動きを減らさない(設定は playwright.config.ts で reduce)
test.use({ contextOptions: { reducedMotion: "no-preference" } });

test.beforeAll(async () => {
  await removeRound(ROUND);
  await createFinishedRound(ROUND, "E2E の終わった回", VOTES);
});
test.afterAll(async () => {
  await removeRound(ROUND);
});

test("終わった回は『結果発表を見る』で、第10位から順にめくり、第1位で泡があふれる", async ({ page }) => {
  await page.goto(`/ranking/${ROUND}`);
  await page.getByRole("button", { name: /結果発表を見る/ }).click();
  const dialog = page.getByRole("dialog", { name: "E2E の終わった回 結果発表" });
  await expect(dialog).toBeVisible();

  // 第10位から出る。11位以下は出ない
  await expect(dialog.getByText(nameOf(9), { exact: true })).toBeVisible();
  await expect(dialog.getByText(nameOf(10), { exact: true })).toHaveCount(0);
  await expect(dialog.getByText(nameOf(0), { exact: true })).toHaveCount(0);

  // 第1位まで自動でめくる
  await expect(dialog.getByText(nameOf(0), { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(dialog.locator(".reveal-bubbles")).toBeAttached();
  // 泡のアニメーションが本当に効いている(CSS が無効だと泡は見えないまま)
  const bubble = dialog.locator(".reveal-bubbles i").last();
  await expect(bubble).toHaveCSS("animation-name", "revealBubble");
  expect(await bubble.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(0);
  await expect(dialog.locator(".reveal-rank").first()).toHaveText("第1位");
  await expect(dialog.locator(".reveal-row")).toHaveCount(10);

  await dialog.getByRole("button", { name: "とじる" }).click();
  await expect(dialog).toBeHidden();
});

test("『すべて表示』で飛ばせて、Esc でも閉じられる", async ({ page }) => {
  await page.goto(`/ranking/${ROUND}`);
  await page.getByRole("button", { name: /結果発表を見る/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "すべて表示" }).click();
  await expect(dialog.getByText(nameOf(0), { exact: true })).toBeVisible();
  // 開いている間は、フォーカスがダイアログの中にある
  await expect(dialog.getByRole("button", { name: "とじる" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: /結果発表を見る/ })).toBeFocused();
});

test("受付中の回には、結果発表のボタンを出さない", async ({ page }) => {
  await page.goto("/ranking/e2e");
  await expect(page.getByRole("heading", { level: 1, name: "開票結果" })).toBeVisible();
  await expect(page.getByRole("button", { name: /結果発表を見る/ })).toHaveCount(0);
});

test("開票までの日数は、受付中の回にだけ出し、終わった回には出さない(#143)", async ({ page }) => {
  // 期待する日数は、入れた回の終了日から数える。途中で JST 0:00 をまたいでもよいように、開く前と後の両方で数える
  const endsOn = await endsOnOf("e2e");
  const daysNow = () => daysBetween(jstToday(Date.now()), endsOn) + 1;
  const before = daysNow();
  await page.goto("/ranking/e2e");
  const note = page.locator(".result-deadline");
  await expect(note).toBeVisible();
  expect([`開票まで あと ${before} 日`, `開票まで あと ${daysNow()} 日`]).toContain(await note.textContent());
  await page.goto(`/ranking/${ROUND}`);
  // 読み込めなかった画面でも見出しは出るので、結果が出たことを先に確かめる
  await expect(page.getByText(/票の最終結果です/)).toBeVisible();
  await expect(page.getByText(/開票まで|最終日/)).toHaveCount(0);
});

test("動きを減らす設定では、結果発表のボタンを出さない", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(`/ranking/${ROUND}`);
  await expect(page.getByRole("heading", { level: 1, name: "開票結果" })).toBeVisible();
  await expect(page.getByRole("button", { name: /結果発表を見る/ })).toHaveCount(0);
  await context.close();
});

test("結果発表は、3テーマ・スマホ幅で axe の違反がなく、横にはみ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const theme of THEMES) {
    await openWithTheme(page, `/ranking/${ROUND}`, theme);
    await page.getByRole("button", { name: /結果発表を見る/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "すべて表示" }).click();
    await expect(page.getByRole("dialog").getByText(nameOf(0), { exact: true })).toBeVisible();
    // めくり(半透明から出る)と泡が終わってから測る(途中だと、文字が薄い途中の色で測ってしまう)
    await page.waitForFunction(() =>
      [...document.querySelectorAll(".reveal-row, .reveal-bubbles i")].every((el) =>
        el.getAnimations().every((a) => a.playState === "finished"),
      ),
    );
    await expectNoOverflow(page);
    await expectAxeClean(page, theme);
  }
});
