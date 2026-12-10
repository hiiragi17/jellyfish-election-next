import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { JELLYFISHES } from "../src/lib/db/seed/jellyfishes";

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
  { name: "参考サイト", path: "/references" },
  { name: "利用規約", path: "/terms" },
  { name: "プライバシー", path: "/privacy" },
  { name: "404", path: "/no-such-page" },
];
const THEMES = ["day", "dusk", "night"] as const;
type Theme = (typeof THEMES)[number];
const VIEWPORTS = [
  { name: "スマホ", width: 360, height: 740 },
  { name: "PC", width: 1280, height: 800 },
];

/**
 * 背景(海・空)はグラデーションで、axe は色を正しく拾えない(夜の地の色で計算してしまう)。
 * そこで背景を消し、各テーマで文字にいちばん厳しい色(実際の背景の画素から測った値)を敷いて調べる。
 * 昼・夕方は文字が濃いので背景のいちばん暗い所、夜は文字が淡いので背景のいちばん明るい所。
 */
const WORST_BG: Record<Theme, string> = { day: "#8fd8fe", dusk: "#f5a397", night: "#123971" };

async function open(page: Page, path: string, theme: Theme) {
  await page.addInitScript((mode) => {
    try {
      localStorage.setItem("jf-theme-mode", mode);
    } catch {
      // 保存できない環境では自動のまま
    }
  }, theme);
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

for (const theme of THEMES) {
  for (const vp of VIEWPORTS) {
    test.describe(`${theme} / ${vp.name}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      for (const p of PAGES) {
        test(`${p.name}: axe の違反がなく、横にはみ出さない`, async ({ page }) => {
          await open(page, p.path, theme);

          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow, "横スクロールが出ている").toBe(0);

          await page.addStyleTag({
            content: `.backdrop{display:none!important} html{background:${WORST_BG[theme]}!important}`,
          });
          const { violations } = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .analyze();
          const report = violations.flatMap((v) =>
            v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}\n  ${n.failureSummary?.replace(/\n/g, "\n  ")}`),
          );
          expect(report, report.join("\n")).toEqual([]);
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
