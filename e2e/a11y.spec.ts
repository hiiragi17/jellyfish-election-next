import { expect, test } from "@playwright/test";
import { JELLYFISHES } from "../src/lib/db/seed/jellyfishes";
import { THEMES, VIEWPORTS, expectAxeClean, expectNoOverflow, openWithTheme as open } from "./a11y-helpers";

/**
 * アクセシビリティとスマホ幅の点検(#14)。全ページ × 昼・夕方・夜 × スマホ・PC。
 * - axe(WCAG 2.1 A / AA)で違反がないこと
 * - 横にはみ出さないこと
 * - キーボードで順に選んだとき、選んだ場所が見えること
 */

const PAGES = [
  { name: "トップ", path: "/" },
  { name: "投票一覧", path: "/vote" },
  { name: "クラゲ詳細", path: `/vote/${JELLYFISHES[0].slug}` },
  { name: "開票結果", path: "/ranking" },
  { name: "クラゲ図鑑", path: "/jellyfish" },
  { name: "水槽づくり", path: "/tank" },
  { name: "クラゲおみくじ", path: "/omikuji" },
  { name: "参考サイト", path: "/references" },
  { name: "利用規約", path: "/terms" },
  { name: "プライバシー", path: "/privacy" },
  { name: "404", path: "/no-such-page" },
  { name: "管理画面のログイン", path: "/admin/login" },
];

for (const theme of THEMES) {
  for (const vp of VIEWPORTS) {
    test.describe(`${theme} / ${vp.name}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      for (const p of PAGES) {
        test(`${p.name}: axe の違反がなく、横にはみ出さない`, async ({ page }) => {
          await open(page, p.path, theme);

          await expectNoOverflow(page);
          await expectAxeClean(page, theme);
        });
      }
    });
  }
}

test.describe("キーボード操作", () => {
  for (const p of PAGES) {
    test(`${p.name}: Tab で選んだ場所に枠が出る`, async ({ page }) => {
      await open(page, p.path, "day");
      // 投票一覧は残り票の読み込みが終わるまでボタンが押せない(選べない)ので待つ
      if (p.path.startsWith("/vote")) await expect(page.locator(".vote-remaining-num")).not.toHaveText("–");

      // Tab で選べるはずの要素の数。最後まで辿れたかを、この数と比べて確かめる(投票一覧はカードが48枚あり、100を超える)
      const focusable = await page.evaluate(
        () =>
          [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, [tabindex]")].filter(
            (el) => !el.matches(":disabled") && el.tabIndex >= 0 && el.getClientRects().length > 0,
          ).length,
      );
      expect(focusable).toBeGreaterThan(0);

      let visited = 0;
      // 上限は要素数から決める(最後の要素の次はページの外に出るので、そこで止まる)
      for (let i = 0; i < focusable + 5; i++) {
        await page.keyboard.press("Tab");
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          const again = el.dataset.e2eVisited === "1";
          el.dataset.e2eVisited = "1";
          return {
            key: `${el.tagName} ${el.getAttribute("href") ?? ""} ${el.textContent?.trim().slice(0, 20) ?? ""}`,
            tag: el.tagName,
            again,
            outline: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2,
            visible: r.width > 0 && r.height > 0,
          };
        });
        // 最後の要素を過ぎた(ページの外に出た)か、先頭に戻った
        if (!info || info.again) break;
        expect(["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA", "SUMMARY"], info.key).toContain(info.tag);
        expect(info.visible, `見えない要素に移った: ${info.key}`).toBe(true);
        expect(info.outline, `枠が出ない: ${info.key}`).toBe(true);
        visited += 1;
      }
      expect(visited, "Tab で最後の要素まで辿れていない").toBe(focusable);
    });
  }
});
