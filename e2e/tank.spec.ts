import { expect, test, type Page } from "@playwright/test";
import { THEMES, VIEWPORTS, expectAxeClean, expectNoOverflow, openWithTheme } from "./a11y-helpers";

/** 水槽づくり(#93〜#97)。クラゲを選ぶ → ととのえる → ながめる → 紹介カード → 再読み込みで残る。 */

const list = (page: Page) => page.getByRole("region", { name: "クラゲの一覧" });
/** 一覧のカード。名前の先頭で選ぶ(「ミズクラゲ」が「キタミズクラゲ」に当たらないように)。 */
const card = (page: Page, name: string) => list(page).getByRole("button", { name: new RegExp(`^${name}(\\s|$)`) });
const steps = (page: Page) => page.getByRole("navigation", { name: "水槽づくりの手順" });

async function openTank(page: Page) {
  await page.goto("/tank");
  await expect(page.getByRole("heading", { level: 1, name: "わたしのクラゲ水槽" })).toBeVisible();
  await expect(card(page, "ミズクラゲ")).toBeVisible();
}

test("2匹選んで、ととのえて、ながめる。紹介カードが開き、再読み込みしても残る", async ({ page }) => {
  await openTank(page);
  await expect(steps(page).getByRole("button", { name: /ながめる/ })).toBeDisabled();

  await card(page, "ミズクラゲ").click();
  await card(page, "アカクラゲ").click();
  await expect(card(page, "ミズクラゲ")).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("complementary", { name: "えらんだクラゲ" }).getByRole("button", { name: "水槽をととのえる" }).click();
  await page.getByRole("button", { name: "まるい水槽" }).click();
  await page.getByRole("button", { name: "夕やけ" }).click();
  await expect(page.locator(".tk-tank")).toHaveClass(/tk-round/);
  await page.getByLabel("水槽の名前").fill("ゆらゆら水槽");

  await page.getByRole("button", { name: "この水槽をながめる" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ゆらゆら水槽");

  await page.getByRole("button", { name: "ミズクラゲの紹介を見る" }).first().click();
  const dialog = page.getByRole("dialog", { name: "ミズクラゲ" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  await expect(dialog.getByRole("link", { name: "このクラゲに投票する" })).toHaveAttribute("href", "/vote/mizukurage");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "ミズクラゲの紹介を見る" }).first()).toBeFocused();

  // 保存は少し待ってから書かれる
  await page.waitForFunction(() => localStorage.getItem("jellyfish-election:tank") !== null);
  await page.waitForTimeout(500);
  await page.reload();
  await expect(card(page, "ミズクラゲ")).toHaveAttribute("aria-pressed", "true");
  await expect(card(page, "アカクラゲ")).toHaveAttribute("aria-pressed", "true");
  await steps(page).getByRole("button", { name: /ながめる/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ゆらゆら水槽");
  await expect(page.locator(".tk-tank")).toHaveClass(/tk-round/);
});

test("「ながめる」の音は最初は鳴らず、ボタンで出し入れできる。手順を離れると止まる", async ({ page }) => {
  await openTank(page);
  await card(page, "ミズクラゲ").click();
  await steps(page).getByRole("button", { name: /ながめる/ }).click();
  await expect(page.getByRole("button", { name: "音を出す" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("slider", { name: "音量" })).toHaveCount(0);
  await page.getByRole("button", { name: "音を出す" }).click();
  await expect(page.getByRole("button", { name: "音を止める" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("slider", { name: "音量" })).toHaveValue("60");
  await steps(page).getByRole("button", { name: /ととのえる/ }).click();
  await steps(page).getByRole("button", { name: /ながめる/ }).click();
  await expect(page.getByRole("button", { name: "音を出す" })).toBeVisible();
});

test("12匹・5匹の上限が、ボタンの無効で出る", async ({ page }) => {
  await openTank(page);
  await card(page, "ミズクラゲ").click();
  const plus = page.getByRole("button", { name: "ミズクラゲを1匹ふやす" });
  for (let i = 0; i < 4; i++) await plus.click();
  await expect(plus).toBeDisabled();
  for (const n of ["アカクラゲ", "カブトクラゲ"]) {
    await card(page, n).click();
    const p = page.getByRole("button", { name: `${n}を1匹ふやす` });
    for (let i = 0; i < 4 && (await p.isEnabled()); i++) await p.click();
  }
  await expect(page.getByText("水槽がいっぱいになりました。")).toBeVisible();
  await expect(card(page, "アンドンクラゲ")).toBeDisabled();
});

test("壊れた保存があっても、落ちずに空から始まる", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("jellyfish-election:tank", "{こわれた"));
  await openTank(page);
  await expect(card(page, "ミズクラゲ")).toHaveAttribute("aria-pressed", "false");
});

for (const theme of THEMES) {
  for (const vp of VIEWPORTS) {
    test.describe(`水槽づくり ${theme} / ${vp.name}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      for (const step of ["クラゲをえらぶ", "水槽をととのえる", "ながめる"] as const) {
        test(`${step}: axe の違反がなく、横にはみ出さない`, async ({ page }) => {
          await openWithTheme(page, "/tank", theme);
          await card(page, "ミズクラゲ").click();
          await card(page, "カブトクラゲ").click();
          if (step !== "クラゲをえらぶ") await steps(page).getByRole("button", { name: /ととのえる/ }).click();
          if (step === "ながめる") {
            await page.getByRole("button", { name: "この水槽をながめる" }).click();
            await page.getByRole("button", { name: "ミズクラゲの紹介を見る" }).first().click();
            await expect(page.getByRole("dialog")).toBeVisible();
          }
          await expectNoOverflow(page);
          await expectAxeClean(page, theme);
        });
      }

      test("まるい水槽 × 昼の海でも、紹介カードの文字が読める(axe)", async ({ page }) => {
        await openWithTheme(page, "/tank", theme);
        await card(page, "ミズクラゲ").click();
        await steps(page).getByRole("button", { name: /ととのえる/ }).click();
        await page.getByRole("button", { name: "まるい水槽" }).click();
        await page.getByRole("button", { name: "昼の海" }).click();
        await page.getByRole("button", { name: "この水槽をながめる" }).click();
        await page.getByRole("button", { name: "ミズクラゲの紹介を見る" }).first().click();
        await expectNoOverflow(page);
        await expectAxeClean(page, theme);
      });
    });
  }
}

test("水槽づくりでは、背景の泡と小さなクラゲを出さない。ほかのページには出る", async ({ page }) => {
  await openTank(page);
  await expect(page.locator(".drift")).toHaveCSS("display", "none");
  await page.goto("/vote");
  await expect(page.locator(".ambient-layer").first()).toBeAttached();
  // 画面に固定した層は、中身が子の絶対配置だけで「見える」とは数えられないので、display で確かめる。泡は動きを減らす設定だと元から出ないので、小さなクラゲで見る
  await expect(page.locator(".drift")).not.toHaveCSS("display", "none");
});

test("ながめるの一覧は、長い名前でもスマホの幅からはみ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/tank");
  await page.getByRole("region", { name: "クラゲの一覧" }).getByRole("button", { name: /^アカクラゲ/ }).click();
  const nav = page.getByRole("navigation", { name: "水槽づくりの手順" });
  await nav.getByRole("button", { name: /ととのえる/ }).click();
  await nav.getByRole("button", { name: /ながめる/ }).click();
  // 名前の長さは管理画面で決まる(40字まで)ので、幅の広い文字を並べて確かめる
  await page.locator(".tk-chip-name").first().evaluate((el) => {
    el.textContent = "W".repeat(40);
  });
  const chip = page.locator(".tk-watch-chips .tk-chip").first();
  const box = await chip.boundingBox();
  expect(box!.x + box!.width).toBeLessThanOrEqual(360);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
});

for (const width of [360, 390, 430]) {
  test(`スマホ幅(${width}px)でも、手順の3つが1行に並ぶ(#118)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openTank(page);
    await card(page, "ミズクラゲ").click(); // 2・3 を押せる状態にする
    const boxes = await steps(page).getByRole("button").evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
    expect(boxes).toHaveLength(3);
    await expect(steps(page).getByText("えらぶ", { exact: true })).toBeVisible(); // スマホ幅は短い文言
    await expect(steps(page).getByText("ととのえる", { exact: true })).toBeVisible();
    await expect(steps(page).getByText("クラゲをえらぶ")).toBeHidden();
    expect(new Set(boxes.map((b) => Math.round(b.top))).size).toBe(1); // 同じ高さ = 1行
    for (const b of boxes) {
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.height).toBeLessThanOrEqual(52); // 文字が折り返していない
      expect(b.right).toBeLessThanOrEqual(width);
    }
  });
}

/** 水槽のシェア(#101) */
async function shareHref(page: Page): Promise<string> {
  await openTank(page);
  await card(page, "ミズクラゲ").click();
  await card(page, "アカクラゲ").click();
  await steps(page).getByRole("button", { name: /ととのえる/ }).click();
  await page.getByRole("button", { name: "まるい水槽" }).click();
  await page.getByLabel("水槽の名前").fill("ゆらゆら水槽");
  await page.getByRole("button", { name: "この水槽をながめる" }).click();
  const link = page.getByRole("link", { name: /Xで共有/ });
  const x = new URL((await link.getAttribute("href")) ?? "");
  expect(x.searchParams.get("text")).toBe("わたしのクラゲ水槽「ゆらゆら水槽」をつくりました! #クラゲ総選挙");
  const shared = new URL(x.searchParams.get("url") ?? "");
  expect(shared.pathname).toBe("/tank");
  // 開発用の既定の URL(localhost:3000)ではなく、いま見ているサイトで開く
  return `${shared.pathname}${shared.search}`;
}

test("共有リンクを別のブラウザで開くと、同じ水槽が「ながめる」で見える。見た人の保存は消えない", async ({ page, browser }) => {
  const path = await shareHref(page);

  const other = await browser.newContext();
  const friend = await other.newPage();
  // 見た人は、自分の水槽を保存している
  await friend.goto("/tank");
  await friend.evaluate(() => localStorage.setItem("jellyfish-election:tank", JSON.stringify({ v: 1, picks: { kabutokurage: 3 }, config: {} })));

  await friend.goto(path);
  await expect(friend.getByRole("heading", { level: 1 })).toHaveText("ゆらゆら水槽");
  await expect(friend.locator(".tk-tank")).toHaveClass(/tk-round/);
  await expect(friend.getByRole("button", { name: "ミズクラゲの紹介を見る" }).first()).toBeVisible();
  await expect(friend.getByRole("navigation", { name: "水槽づくりの手順" })).toHaveCount(0);
  // ながめる側の切り替えはできるが、保存には書かない
  await friend.getByRole("button", { name: "ゆっくり" }).click();
  await friend.waitForTimeout(500);
  expect(await friend.evaluate(() => localStorage.getItem("jellyfish-election:tank"))).toBe(JSON.stringify({ v: 1, picks: { kabutokurage: 3 }, config: {} }));

  await friend.getByRole("link", { name: "自分もつくる" }).click();
  await expect(friend).toHaveURL(/\/tank$/);
  await expect(card(friend, "カブトクラゲ")).toHaveAttribute("aria-pressed", "true"); // 自分の水槽が残っている
  await other.close();
});

test("共有リンクの OGP 画像は、固定の1枚で、実際に取れる", async ({ page, request }) => {
  await page.goto(await shareHref(page));
  const og = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(new URL(og ?? "").pathname).toBe("/og/tank-shared.png");
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const res = await request.get("/og/tank-shared.png");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
});

test("つくった本人が自分の共有リンクを開いても、ながめるだけ。「自分もつくる」で、保存した水槽がそのまま出る", async ({ page }) => {
  const path = await shareHref(page);
  await page.waitForFunction(() => localStorage.getItem("jellyfish-election:tank") !== null);
  await page.waitForTimeout(500); // 保存は少し待ってから書かれる
  const before = await page.evaluate(() => localStorage.getItem("jellyfish-election:tank"));

  await page.goto(path); // 同じブラウザ・同じ保存のまま開く
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ゆらゆら水槽");
  await expect(page.getByRole("navigation", { name: "水槽づくりの手順" })).toHaveCount(0); // 本人でも、ながめるだけ
  expect(await page.evaluate(() => localStorage.getItem("jellyfish-election:tank"))).toBe(before);

  await page.getByRole("link", { name: "自分もつくる" }).click();
  await expect(page).toHaveURL(/\/tank$/);
  await expect(card(page, "ミズクラゲ")).toHaveAttribute("aria-pressed", "true"); // 空からではなく、保存した水槽から
  await expect(card(page, "アカクラゲ")).toHaveAttribute("aria-pressed", "true");
  await steps(page).getByRole("button", { name: /ながめる/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ゆらゆら水槽");
  await expect(page.locator(".tk-tank")).toHaveClass(/tk-round/);

  await page.goto("/tank"); // ふつうの /tank も、保存のまま
  await expect(card(page, "ミズクラゲ")).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => localStorage.getItem("jellyfish-election:tank"))).toBe(before);
});

test("壊れた共有リンク・知らないクラゲだけのリンクは、水槽づくりに戻る", async ({ page }) => {
  // 知らない id(DB にない種)だけのリンクも
  for (const t of ["broken", `2.0000.${(999999 * 16 + 2).toString(36)}.`]) {
    await page.goto(`/tank?t=${t}`);
    await expect(page.getByRole("navigation", { name: "水槽づくりの手順" })).toBeVisible();
    await expect(page.getByRole("link", { name: "自分もつくる" })).toHaveCount(0);
  }
});

test("コピーできないときは、リンクを入力欄に出して手でコピーできる", async ({ page }) => {
  const path = await shareHref(page);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("denied")) }, configurable: true }));
  await page.getByRole("button", { name: /リンクをコピー/ }).click();
  const field = page.getByRole("textbox", { name: /共有リンク/ });
  await expect(field).toBeVisible();
  expect((await field.inputValue()).endsWith(path)).toBe(true);
  await expectNoOverflow(page);
});

test("リンクをコピーすると、共有リンクがクリップボードに入る", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const path = await shareHref(page);
  await page.getByRole("button", { name: /リンクをコピー/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "コピーしました" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.endsWith(path)).toBe(true);
});

for (const theme of THEMES) {
  for (const vp of VIEWPORTS) {
    test(`共有された水槽・シェアのボタン: axe の違反がなく、横にはみ出さない(${theme} / ${vp.name})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const path = await shareHref(page);
      await openWithTheme(page, path, theme);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("ゆらゆら水槽");
      await expectAxeClean(page, theme);
      await expectNoOverflow(page);
      await openWithTheme(page, "/tank", theme);
      await card(page, "ミズクラゲ").click();
      await steps(page).getByRole("button", { name: /ながめる/ }).click();
      await expect(page.getByRole("button", { name: /リンクをコピー/ })).toBeVisible();
      await expectAxeClean(page, theme);
      await expectNoOverflow(page);
    });
  }
}

test("昼・夕方は、一覧のクラゲに濃い縁取りが付き、夜は付かない(#145)", async ({ page }) => {
  const filterOf = async () => card(page, "ミズクラゲ").locator(".tk-icon svg").evaluate((el) => getComputedStyle(el).filter);
  for (const theme of ["day", "dusk"] as const) {
    await openWithTheme(page, "/tank", theme);
    await expect(card(page, "ミズクラゲ")).toBeVisible();
    expect(await filterOf(), `${theme} は縁取りがある`).toContain("drop-shadow");
  }
  await openWithTheme(page, "/tank", "night");
  await expect(card(page, "ミズクラゲ")).toBeVisible();
  expect(await filterOf(), "night は縁取りがない").toBe("none");
});

for (const theme of THEMES) {
  test(`冬のおすすめで、オーロラと雪の水槽になる: ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openWithTheme(page, "/tank", theme);
    await card(page, "ミズクラゲ").click();
    await steps(page).getByRole("button", { name: /ととのえる/ }).click();
    await page.getByRole("button", { name: "冬のおすすめ" }).click();
    await expect(page.getByRole("button", { name: "雪", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "オーロラ" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".tk-aurora")).toBeVisible();
    await expect(page.locator(".tk-snowman")).toBeVisible();
    // 「動きを減らす」設定なので、雪は止まったまま、水槽の中に見える
    const flake = page.locator(".tk-flake").nth(1);
    await expect(flake).toBeVisible();
    expect(await flake.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await expectAxeClean(page, theme);
    await expectNoOverflow(page);
  });
}
