# クラゲ総選挙 🪼

![クラゲ総選挙のサイト画像(SNS で共有したときに表示される OGP 画像)](src/app/opengraph-image.jpg)

クラゲの選抜メンバー上位を、ファンの皆様の投票によって決定します！

**サイト: https://jellyfish-election.vercel.app/**

Next.js (App Router) + Vercel のリニューアル版です。旧 Rails 版は別リポジトリ [`hiiragi17/jellyfish-election`](https://github.com/hiiragi17/jellyfish-election) に残しています。

## 画面

### 昼・夕方・夜で色が変わる(トップ)

| 昼 | 夕方 | 夜 |
|---|---|---|
| <img src="docs/screenshots/readme/home-day.png" alt="昼のトップページ" width="260"> | <img src="docs/screenshots/readme/home-dusk.png" alt="夕方のトップページ" width="260"> | <img src="docs/screenshots/readme/home-night.png" alt="夜のトップページ" width="260"> |

### 投票する・順位を見る

| 投票 | 開票結果(途中経過) |
|---|---|
| <img src="docs/screenshots/readme/vote.png" alt="投票ページ。きょうの残り票と、名前でさがす欄、並べ替え" width="320"> | <img src="docs/screenshots/readme/ranking.png" alt="開票結果の第1位。きょう入れた票の印つき" width="320"> |

### 水槽をつくる・図鑑を見る

| 水槽 | クラゲ図鑑 |
|---|---|
| <img src="docs/screenshots/readme/tank.png" alt="クラゲが泳ぐ水槽を「ながめる」画面" width="320"> | <img src="docs/screenshots/readme/zukan.png" alt="クラゲ図鑑の分類ごとの一覧" width="320"> |

スクリーンショットは、スマホの幅で、テスト用のデータを入れて撮っています(票数や回の名前は実際のものではありません)。

## できること

### 投票と開票

- **投票**(`/vote`): 開催中の回に、推しのクラゲへ投票する。1人1日3票まで(ログイン不要)。きょうの残り票は画面で確かめられる
- **さがす・並べ替え**: クラゲを名前でさがせる(ひらがなでも)。「いまの順位順」と「50音順」を切り替えられる
- **自分の投票の印**: きょう投票したクラゲには、投票ページ・開票結果・トップの上位に「きょう N 票、入れたよ」と出る
- **開票結果**(`/ranking`): 受付中は暫定の順位と「開票まで あと N 日」(最終日は「きょうが投票の最終日」)を表示。回が終わった翌日に開票し、第10位から順にめくる発表の演出つき(「動きを減らす」設定の端末では出さない)

### クラゲを知る・楽しむ

- **クラゲ図鑑**(`/jellyfish`): 48種のクラゲを分類ごとに見られる。各クラゲの詳細ページ(`/vote/<URL 名>`)には説明・写真・コメント
- **水槽をつくる**(`/tank`): クラゲを選んで(合計12匹まで)、水槽の形・水の色・飾り・名前をととのえて、ながめる(冬は、オーロラと雪のおすすめ設定も)。水の音も出せる(雪をオンにすると冬の音)。作った水槽はリンクで共有できる
- **コメント**: クラゲの詳細ページに、だれでもひとこと残せる(ログイン不要、ニックネームは任意)
- **クラゲおみくじ**(`/omikuji`): 引くと、今年の相棒クラゲと運勢、相棒のひとこと、ラッキースポットが出て、そのクラゲのページへ進める(開催中なら投票できる)。何度でも引けて、クラゲが2種以上あれば直前とは違うクラゲが出る(結果は保存しない)。結果は X などで共有でき、共有した結果は画像(運勢ごとの色と相棒の絵)で表示される。大吉は、クラゲの群れの特別演出(「動きを減らす」設定では動かさない)
- **共有**: 投票したクラゲ・開票結果・水槽を X などで共有できる。クラゲと開票結果は、ページごとの OGP 画像つき

### 運営

- **管理画面**(`/admin`): クラゲ・総選挙の回・コメント・荒らし対策の管理(公開側からはリンクしていない)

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
| [`docs/tank.md`](./docs/tank.md) | 水槽づくり |
| [`docs/share.md`](./docs/share.md) | 共有・OGP 画像 |
| [`docs/e2e.md`](./docs/e2e.md) | E2E テスト・アクセシビリティの点検 |
| [`docs/credits.md`](./docs/credits.md) | 写真・素材のクレジット |

## 画像

クラゲの写真は `public/jellyfish/` に置き、DB にはファイル名と代替テキストだけを保存します。写真は再配布が許可されたものだけを使い、出典・作者・ライセンスを [`docs/credits.md`](./docs/credits.md) に記録します(サイトでは各写真の下と `/credits` に表示)。
