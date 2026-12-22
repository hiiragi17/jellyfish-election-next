import { expect, test, type Page } from "@playwright/test";
import { expectAxeClean, expectNoOverflow, openWithTheme, THEMES } from "./a11y-helpers";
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

test("一覧の下のほうで投票しても、きょうの残り票が画面の中に見える(#138)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openVotePage(page);
  const last = JELLYFISHES[JELLYFISHES.length - 1];
  const button = page.getByRole("button", { name: `${last.name}を応援する` });
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(page.locator(".vote-remaining-num")).toHaveText("2");

  // 先頭のカードが、スクロールで画面の外に出ていても、残り票は見えている
  const box = await page.locator(".vote-remaining").boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport && box.y >= 0 && box.y + box.height <= viewport.height).toBe(true);
});

for (const rootPx of [16, 32]) {
  test(`Shift+Tab で上へ戻っても、フォーカスしたボタンが、固定した残り票のカードに隠れない(文字サイズ ${rootPx}px)(#138)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openVotePage(page);
    // ブラウザの文字サイズを大きくした状態(固定カードの高さは rem で伸びる)
    await page.addStyleTag({ content: `html { font-size: ${rootPx}px !important; }` });
    await page.locator(".vote-card").nth(30).getByRole("button").focus();

    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Shift+Tab");
      const overlaps = await page.evaluate(() => {
        const el = document.activeElement;
        const bar = document.querySelector(".vote-remaining");
        if (!el || !bar || !el.closest(".vote-card")) return false;
        const f = el.getBoundingClientRect();
        const c = bar.getBoundingClientRect();
        return !(f.right <= c.left || f.left >= c.right || f.bottom <= c.top || f.top >= c.bottom);
      });
      expect(overlaps, "フォーカスが、固定したカードの下に隠れている").toBe(false);
    }
  });
}

test("きょう入れたクラゲには、再読み込みしても『きょう N 票、入れたよ』が出る(#139)", async ({ page }) => {
  await openVotePage(page);
  await expect(card(page, first.name).getByText(/票、入れたよ/)).toHaveCount(0);

  await page.getByRole("button", { name: `${first.name}を応援する` }).click();
  await expect(card(page, first.name).getByText(/票、入れたよ/)).toHaveText("きょう 1 票、入れたよ");

  await page.reload();
  await expect(page.locator(".vote-remaining-num")).toHaveText("2");
  await expect(card(page, first.name).getByText(/票、入れたよ/)).toHaveText("きょう 1 票、入れたよ");
  // 入れていないクラゲには出ない
  await expect(card(page, second.name).getByText(/票、入れたよ/)).toHaveCount(0);

  await page.getByRole("button", { name: `${first.name}を応援する` }).click();
  await expect(card(page, first.name).getByText(/票、入れたよ/)).toHaveText("きょう 2 票、入れたよ");
});

test("名前でさがして(ひらがなでも見つかる)、50音順に並べ替えられ、さがした結果の中でも投票できる(#140)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openVotePage(page);
  const search = page.getByLabel("クラゲの名前でさがす");
  const total = await page.locator(".vote-card").count();
  expect(total).toBeGreaterThan(10);

  // ひらがなで、カタカナの名前が見つかる
  await search.fill("あかくらげ");
  await expect(page.locator(".vote-card")).toHaveCount(1);
  await expect(page.locator(".vote-found")).toHaveText(`${total}匹のうち、1匹が見つかりました。`);
  await expect(card(page, first.name)).toBeVisible();

  // さがした結果の中で、投票できる(ほかのテストの票が入っていても良いよう、増えた分で確かめる)
  const before = Number(await votesOf(page, first.name).innerText());
  await page.getByRole("button", { name: `${first.name}を応援する` }).click();
  await expect(votesOf(page, first.name)).toHaveText(String(before + 1));
  await expect(page.locator(".vote-remaining-num")).toHaveText("2");

  // 合うクラゲがいないとき
  await search.fill("ぞうさん");
  await expect(page.locator(".vote-card")).toHaveCount(0);
  await expect(page.locator(".vote-found")).toContainText("に合うクラゲは、いません");

  // 空白のない長い検索語でも、案内が横にあふれない
  await search.fill("a".repeat(100));
  await expect(page.locator(".vote-found")).toContainText("に合うクラゲは、いません");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), "横スクロールが出ている").toBe(0);

  // クリアすると、全部戻る。フォーカスは検索入力に戻る。50音順に並べ替えられる
  await page.getByRole("button", { name: "クリア" }).click();
  await expect(search).toBeFocused();
  await expect(page.locator(".vote-card")).toHaveCount(total);
  await page.getByRole("button", { name: "50音順" }).click();
  await expect(page.getByRole("button", { name: "50音順" })).toHaveAttribute("aria-pressed", "true");
  // 画面の外のカードは innerText が空になることがあるので、textContent で読む
  const names = await page.locator(".vote-card .vote-name-link").allTextContents();
  const sorted = [...names].sort((a, b) => a.localeCompare(b, "ja"));
  expect(names).toEqual(sorted);
});

test("きょう入れたクラゲは、ランキング(開票結果・トップ)にも印が出る。3つのテーマで axe の違反がない(#141)", async ({ page }) => {
  for (const theme of THEMES) {
    // 時計をテーマの時刻に合わせる(ブラウザに覚える日付と、読む日付が、同じになる)
    await openWithTheme(page, "/vote", theme);
    await expect(page.locator(".vote-remaining-num")).not.toHaveText("–");
    await page.getByRole("button", { name: `${first.name}を応援する` }).click();
    await expect(card(page, first.name).getByText(/票、入れたよ/)).toBeVisible();

    await openWithTheme(page, "/ranking", theme);
    const badge = page.locator(".voted-badge").filter({ hasText: /票、入れたよ/ });
    await expect(badge).toHaveCount(1);
    await expect(page.getByRole("listitem").filter({ has: badge }).or(page.locator("section").filter({ has: badge }))).toContainText(first.name);
    await expectAxeClean(page, theme);

    await openWithTheme(page, "/", theme);
    await expect(page.locator(".voted-badge")).toHaveCount(1);
  }
});

test("投票していなければ、ランキングに印は出ない(#141)", async ({ page }) => {
  await page.goto("/ranking");
  await expect(page.getByRole("heading", { level: 1, name: "開票結果" })).toBeVisible();
  await expect(page.locator(".voted-badge")).toHaveCount(0);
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

test("投票できたカードに X の共有リンクが出る(文面はハッシュタグ付き、URL は詳細ページ)", async ({ page }) => {
  await openVotePage(page);
  const shareOf = (name: string) => card(page, name).getByRole("link", { name: /Xで共有/ });
  await expect(shareOf(first.name)).toHaveCount(0);

  await page.getByRole("button", { name: `${first.name}を応援する` }).click();

  const link = shareOf(first.name);
  await expect(link).toBeVisible();
  // ほかのカードには出ない
  await expect(page.getByRole("link", { name: /Xで共有/ })).toHaveCount(1);
  await expect(link).toHaveAttribute("target", "_blank");
  const href = new URL((await link.getAttribute("href")) ?? "");
  expect(href.origin + href.pathname).toBe("https://x.com/intent/post");
  expect(href.searchParams.get("text")).toBe(`クラゲ総選挙で${first.name}に投票しました! #クラゲ総選挙`);
  expect(new URL(href.searchParams.get("url") ?? "").pathname).toBe(`/vote/${first.slug}`);
  // キーボードで押せる
  await link.focus();
  await expect(link).toBeFocused();
});

test("クラゲ詳細には、投票しなくても『このクラゲを共有』がある", async ({ page }) => {
  await page.goto(`/vote/${second.slug}`);
  const section = page.getByRole("region", { name: "このクラゲを共有" });
  const link = section.getByRole("link", { name: /Xで共有/ });
  await expect(link).toBeVisible();
  const href = new URL((await link.getAttribute("href")) ?? "");
  expect(href.searchParams.get("text")).toBe(`クラゲ総選挙で${second.name}を応援しよう! #クラゲ総選挙`);
  expect(new URL(href.searchParams.get("url") ?? "").pathname).toBe(`/vote/${second.slug}`);
});

test("クラゲ詳細の OGP は、クラゲごとの説明文と画像になる", async ({ page, request }) => {
  await page.goto(`/vote/${second.slug}`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", second.summary);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", `${second.name} | クラゲ総選挙`);
  for (const [selector, kind] of [
    ['meta[property="og:image"]', "opengraph-image"],
    ['meta[name="twitter:image"]', "twitter-image"],
  ] as const) {
    const content = (await page.locator(selector).getAttribute("content")) ?? "";
    const path = new URL(content).pathname;
    expect(path).toBe(`/vote/${second.slug}/${kind}`);
    // 画像の URL はサイトの URL(本番の値)で書かれるので、パスだけテスト用サーバーに投げる
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
  }
});

test("票が入った開票結果には『途中経過を共有』があり、OGP 画像は上位の結果になる", async ({ page, request }) => {
  await openVotePage(page);
  await page.getByRole("button", { name: `${first.name}を応援する` }).click();
  await expect(page.locator(".vote-remaining-num")).toHaveText("2");

  await page.goto("/ranking");
  const section = page.getByRole("region", { name: "途中経過を共有" });
  const link = section.getByRole("link", { name: /Xで共有/ });
  await expect(link).toBeVisible();
  const href = new URL((await link.getAttribute("href")) ?? "");
  expect(href.searchParams.get("text")).toMatch(/^クラゲ総選挙「E2E総選挙」の途中経過、いまの1位は.+! #クラゲ総選挙$/);
  expect(new URL(href.searchParams.get("url") ?? "").pathname).toBe("/ranking/e2e");

  // 共有ボタンは票が入ってから出るので、a11y.spec.ts(票がない状態)とは別に、3テーマ・スマホ幅で点検する
  await page.setViewportSize({ width: 360, height: 740 });
  for (const theme of THEMES) {
    await openWithTheme(page, "/ranking", theme);
    await expectNoOverflow(page);
    await expectAxeClean(page, theme);
  }

  for (const [selector, kind] of [
    ['meta[property="og:image"]', "opengraph-image"],
    ['meta[name="twitter:image"]', "twitter-image"],
  ] as const) {
    const path = new URL((await page.locator(selector).getAttribute("content")) ?? "").pathname;
    expect(path).toBe(`/ranking/${kind}`);
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
  }
  const round = await request.get("/ranking/e2e/opengraph-image");
  expect(round.headers()["content-type"]).toBe("image/png");
});
