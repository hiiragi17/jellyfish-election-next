/**
 * E2E テストで使う DB とサーバーの設定。本物の値ではない(テスト専用のローカル DB と、使い捨ての秘密鍵)。
 * DB は `E2E_DATABASE_URL` で変えられる(既定はローカルの Postgres)。中身は毎回消して入れ直すので、本番や開発の DB を指さないこと。
 */
export const E2E_DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgres://e2e:e2e@localhost:5432/jellyfish_e2e";
export const E2E_PORT = 3100;
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`;

/** 管理画面(#13)のテスト用のパスワード。本物ではない */
export const E2E_ADMIN_PASSWORD = "e2e-admin-password";

/** テスト用サーバー(`next start`)に渡す環境変数。 */
export const E2E_SERVER_ENV = {
  DATABASE_DRIVER: "pg",
  DATABASE_URL: E2E_DATABASE_URL,
  VOTER_HASH_SECRET: "e2e-only-not-a-real-secret",
  ADMIN_PASSWORD: E2E_ADMIN_PASSWORD,
  SESSION_SECRET: "e2e-only-session-secret-not-a-real-one",
  NEXT_TELEMETRY_DISABLED: "1",
};
