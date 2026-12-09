import { defineConfig, devices } from "@playwright/test";
import { E2E_BASE_URL, E2E_PORT, E2E_SERVER_ENV } from "./e2e/env";

/**
 * E2E のスモークテスト(#21)。本番ビルドを `next start` で立てて、ローカルの Postgres に繋いで確かめる。
 * 票の上限は DB の状態に左右されるので、並列にせず1つずつ流す。
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: E2E_BASE_URL,
    trace: "off",
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    // 票数のカウントアップやクラゲのアニメーションを止めて、表示を待たずに確かめられるようにする
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm build && pnpm start --port ${E2E_PORT}`,
    // 起動待ちは DB を使わないページで見る(トップだと、テスト用 DB を作る前に問い合わせてエラーを出す)
    url: `${E2E_BASE_URL}/terms`,
    env: E2E_SERVER_ENV,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
