# クラゲ総選挙 🪼

![クラゲ総選挙のサイト画像(SNS で共有したときに表示される OGP 画像)](src/app/opengraph-image.jpg)

クラゲの選抜メンバー上位を、ファンの皆様の投票によって決定します！

**サイト: https://jellyfish-election.vercel.app/**

Next.js (App Router) + Vercel のリニューアル版です。旧 Rails 版は別リポジトリ [`hiiragi17/jellyfish-election`](https://github.com/hiiragi17/jellyfish-election) に残しています。

## できること

- **投票**(`/vote`): 開催中の回に、推しのクラゲへ投票する。1人1日3票まで(ログイン不要)
- **開票結果**(`/ranking`): 回が終わった翌日に開票。第10位から順にめくる発表の演出つき
- **クラゲ図鑑**(`/jellyfish`): 48種のクラゲを分類ごとに見られる。各クラゲの詳細ページ(`/vote/<URL 名>`)には説明・写真・コメント
- **コメント**: クラゲの詳細ページに、だれでもひとこと残せる(ログイン不要、ニックネームは任意)
- **共有**: 投票したクラゲや開票結果を X で共有できる。ページごとの OGP 画像つき
- **管理画面**(`/admin`): クラゲ・総選挙の回・コメントの管理(公開側からはリンクしていない)

## デザイン

- 昼 / 夕方 / 夜 を端末の時刻で自動切り替え(6:00–15:59 昼、16:00–18:59 夕方、それ以外 夜)。手で切り替えられるのは管理画面だけ(#73)
- クラゲがふわふわ漂うアニメーション(`prefers-reduced-motion` では停止)
- デザインモックは [`design/mock/`](./design/mock)(Claude Design の `.dc.html`。`theme.css` / `theme.js` が昼夜テーマの元)

## 技術構成

| 項目 | 使っているもの |
|---|---|
| フレームワーク | Next.js 16 (App Router) + React 19 + TypeScript |
| スタイル | Tailwind CSS 4 + CSS 変数(テーマ・アニメーション) |
| DB | Neon (Postgres) + Drizzle ORM |
| テスト | Vitest(ロジック)+ Playwright(E2E・アクセシビリティ) |
| ホスティング | Vercel(`main` が本番、PR ごとにプレビュー) |
| 実行環境 | Node.js 26 / pnpm |

詳しい決めごとは [`CLAUDE.md`](./CLAUDE.md) に書いています。

## 開発の始め方

1. 依存を入れる

   ```bash
   pnpm install
   ```

2. `.env.example` をコピーして `.env.local` を作り、値を入れる(値はコミットしない)。DB は Neon の開発用の接続文字列を `DATABASE_URL` に入れる([`docs/database.md`](./docs/database.md))

   ```bash
   cp .env.example .env.local
   ```

3. テーブルを作り、クラゲとサンプルの回を入れる

   ```bash
   pnpm db:migrate
   ```

   ```bash
   pnpm db:seed
   ```

4. 開発サーバーを起動する(http://localhost:3000)

   ```bash
   pnpm dev
   ```

## よく使うコマンド

| コマンド | 内容 |
|---|---|
| `pnpm dev` | 開発サーバー |
| `pnpm build` | 本番ビルド |
| `pnpm lint` | ESLint |
| `pnpm exec tsc --noEmit` | 型チェック |
| `pnpm test` | 単体テスト(Vitest) |
| `pnpm test:e2e` | E2E テスト(Playwright。テスト専用の Postgres を使う。[`docs/e2e.md`](./docs/e2e.md)) |
| `pnpm db:generate` | スキーマの変更からマイグレーションを作る |
| `pnpm db:migrate` | マイグレーションを流す |
| `pnpm db:seed` | クラゲ(とサンプルの回)を入れる。`--no-sample` で回を入れない |

## ドキュメント

| ファイル | 内容 |
|---|---|
| [`docs/deploy.md`](./docs/deploy.md) | デプロイ(Vercel + Neon)と運用 |
| [`docs/database.md`](./docs/database.md) | DB・キャッシュ・無料枠 |
| [`docs/admin.md`](./docs/admin.md) | 管理画面 |
| [`docs/vote-api.md`](./docs/vote-api.md) | 投票の API と不正対策 |
| [`docs/comments.md`](./docs/comments.md) | コメント |
| [`docs/reveal.md`](./docs/reveal.md) | 開票の演出 |
| [`docs/share.md`](./docs/share.md) | 共有・OGP 画像 |
| [`docs/e2e.md`](./docs/e2e.md) | E2E テスト・アクセシビリティの点検 |
| [`docs/credits.md`](./docs/credits.md) | 写真・素材のクレジット |

## 画像

クラゲの写真は `public/jellyfish/` に置き、DB にはファイル名と代替テキストだけを保存します。写真は再配布が許可されたものだけを使い、出典・作者・ライセンスを [`docs/credits.md`](./docs/credits.md) に記録します(サイトでは各写真の下と `/credits` に表示)。
