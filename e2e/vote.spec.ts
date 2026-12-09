import { expect, test, type Page } from "@playwright/test";
import { JELLYFISHES } from "../src/lib/db/seed/jellyfishes";
import { jellyfishIdOf } from "./db";

const [first, second] = JELLYFISHES;

// 票の上限は IP でも数えるので、テストごとに別の IP として扱わせる(同じ IP だと、前のテストの票が連打の制限に効く)
let ipSeq = 0;
test.beforeEach(async ({ context }) => {
  ipSeq += 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `192.0.2.${ipSeq}` });
});

function card(page: Page, name: string) {
  return page.getByRole("listitem").filter({ has: page.getByRole("button", { name: `${name}を応援する` }) });
}

/** 読み上げ用の、カウントアップし終わった票数。 */
function votesOf(page: Page, name: string) {
  return card(page, name).locator(".vote-count .sr-only");
}

async function openVotePage(page: Page) {
  await page.goto("/vote");
  await expect(page.getByRole("heading", { level: 1, name: "推しに投票" })).toBeVisible();
  // 残り票を読み込み終えるまでは、ボタンが押せない
  await expect(page.locator(".vote-remaining-num")).toHaveText("3");
}

test("投票すると票数が増え、開き直しても残る", async ({ page }) => {
  await openVotePage(page);
  await expect(votesOf(page, first.name)).toHaveText("0");

  await page.getByRole("button", { name: `${first.name}を応援する` }).click();

  await expect(page.getByRole("status")).toHaveText(`${first.name}に1票入れました!`);
  await expect(votesOf(page, first.name)).toHaveText("1");
  await expect(page.locator(".vote-remaining-num")).toHaveText("2");

  await page.reload();
  await expect(votesOf(page, first.name)).toHaveText("1");
  await expect(page.locator(".vote-remaining-num")).toHaveText("2");
});

test("1日3票を使い切ると、それ以上は入らない", async ({ page }) => {
  await openVotePage(page);
  const button = page.getByRole("button", { name: `${second.name}を応援する` });

  for (const left of [2, 1, 0]) {
    await button.click();
    await expect(page.locator(".vote-remaining-num")).toHaveText(String(left));
  }

  await expect(votesOf(page, second.name)).toHaveText("3");
  await expect(page.getByRole("status")).toContainText("きょうの3票は使い切りました。");
  // 画面のボタンはすべて押せなくなる
  await expect(button).toBeDisabled();
  await expect(page.getByRole("button", { name: `${first.name}を応援する` })).toBeDisabled();

  // 画面を通さずに API を直接たたいても、4票目は入らない(同じ Cookie を使う)
  const res = await page.request.post("/api/vote", { data: { jellyfishId: await jellyfishIdOf(second.slug) } });
  expect(res.status()).toBe(403);
  expect(await res.json()).toMatchObject({ error: "daily_limit", remaining: 0 });

  await page.reload();
  await expect(votesOf(page, second.name)).toHaveText("3");
  await expect(page.locator(".vote-remaining-num")).toHaveText("0");
});
