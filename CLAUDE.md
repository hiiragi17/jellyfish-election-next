# クラゲ総選挙 (jellyfish-election-next)

クラゲの選抜メンバーを、みんなの投票で決める総選挙サイト。旧 Rails 版 (`hiiragi17/jellyfish-election`) のリニューアル。個人開発(オーナー: `hiiragi17`)。
決めごとはこのファイルが正。覆したいときは、実装の前に提案・確認する。

## 現在地
リポジトリ作成・デザインモック・イシュー作成まで完了。実装はこれから(#1 から順に)。進め方は GitHub のイシューが正。

## 最重要ルール
- **見た目の正解は `design/mock/`**(Claude Design の `.dc.html`)。迷ったらモックに合わせる。`design/` はビルド・import の対象にしない(tsconfig で exclude)。
- 画面の文言・コミット・イシュー・PR・コメントはすべて**日本語**。識別子は英語。
- タスクは**1イシュー=1ブランチ**で進め、**1タスク=1コミット単位**を目安にする。完了時は、イシューの完了条件を自分で確認してからコミットする。
- 秘密情報(`.env`、鍵、トークン)は絶対にコミットしない。値は Vercel の環境変数に置き、名前だけ `.env.example` に書く。
- 個人情報(名前、メール、IP)を、外部サービスへのリクエスト・ログ・イシュー・PR に書かない。

## 技術スタック
| 項目 | 決定 |
|---|---|
| フレームワーク | Next.js 16 (App Router) + React 19 + TypeScript |
| スタイル | Tailwind CSS 4。**テーマ(昼/夕方/夜)・クラゲのアニメーションは CSS 変数 + `globals.css` の素の CSS** で持つ(`design/mock/theme.css` が元) |
| フォント | `next/font` で Zen Maru Gothic |
| DB | Neon (Postgres) 無料枠。`@neondatabase/serverless` + Drizzle ORM(`drizzle-kit` でマイグレーション) |
| 画像 | `public/jellyfish/` に置き、DB にはファイル名と `alt` を保存。管理画面アップロードが必要になったら Vercel Blob |
| 管理画面の認証 | 環境変数のパスワード + 署名付き Cookie。サインアップは作らない。`/admin/*` は `src/proxy.ts`(Next.js 16 で middleware から改名)で認証ガードし、各ページと Server Actions でも確かめる。公開 UI にログインへのリンクは出さない。詳細は `docs/admin.md` |
| テスト | Vitest(ロジック) + Playwright(E2E スモーク: トップ表示・投票) |
| Lint | ESLint 9(flat config)+ `tsc --noEmit` |
| パッケージ管理 | **pnpm**(`packageManager` で版固定、`pnpm-lock.yaml` をコミット)。Node 24 |
| ホスティング | Vercel (Hobby)。`main` が本番、PR はプレビュー |
| CI | GitHub Actions(lint / tsc / test / build)。Dependabot は毎週月曜 9:00 JST |

> Next.js 16 は学習データと API が違うことがある。実装前に `node_modules/next/dist/docs/` の該当ガイドを読む(`AGENTS.md` 参照)。

## コマンド
```bash
pnpm install        # 依存インストール
pnpm dev            # 開発サーバー
pnpm build          # 本番ビルド(PR前に必ず通す)
pnpm lint           # ESLint
pnpm exec tsc --noEmit  # 型チェック
pnpm test           # Vitest
pnpm test:e2e       # Playwright(テスト用の Postgres が要る。docs/e2e.md)
```

## ディレクトリ構成(計画)
```
src/
  app/
    (public)/            # 公開側(Route Group)
      page.tsx           # トップ
      vote/              # 投票一覧 + [id]/ 詳細
      ranking/           # 開票結果
      references/        # 参考サイト(旧「参考文献」)
      terms/, privacy/   # 利用規約・プライバシー(静的)
    admin/               # 管理画面(認証必須)
    layout.tsx, globals.css, not-found.tsx
  components/
    ui/                  # 汎用UI(button, card, toast)
    layout/              # header, footer, nav
    jellyfish/           # Jellyfish SVG, Bubbles, Sky, DriftingJellyfish
    theme/               # テーマ切り替え
  lib/
    db/                  # client.ts, schema.ts(Drizzle)
    queries/             # データ取得(SELECT。Server Components から呼ぶ)
    actions/             # Server Actions(投票・管理画面の INSERT/UPDATE/DELETE)
    theme/               # 時刻判定(theme.js の移植)
    utils/
  proxy.ts               # /admin/* 認証ガード(旧 middleware.ts)
design/mock/             # デザインモック(見た目の正。ビルド対象外)
docs/                    # 詳細ドキュメント、credits.md
public/jellyfish/        # クラゲ写真
```
エイリアス: `@/*` → `./src/*`。

## デザインの決めごと
- 昼 / 夕方 / 夜 を時刻で自動切り替え(6:00–15:59 昼、16:00–18:59 夕方、それ以外 夜)。端末の時刻で判定。手動は 自動 → 昼 → 夕方 → 夜。切り替えは約1.4秒のクロスフェード。
- クラゲは**ふわふわ漂う**のが核。傘の伸縮、触手の揺れ、上下左右のゆれ、泡、遠くを横切る小さなクラゲ。
- `prefers-reduced-motion` では必ずアニメーションを止める。
- 文字は各テーマでコントラスト 4.5:1 以上(大きい文字は 3:1)。月・太陽はメニューと重ねない。
- 装飾の SVG は `aria-hidden="true"`。操作は `<button>` / `<a>`(div にクリックを付けない)。絵文字はアイコンに使わない。写真には `alt` を付ける。
- スマホ幅(360px〜)で崩れないこと。

## データと投票のルール
- 1日3票まで(同じクラゲにも入れられる)。日付は **JST 0:00** で切り替え。
- 重複判定は Cookie + IP。**IP は生で保存せず、ハッシュにして保存**する。
- 順位は、0票も一覧に出し、同票は同順位にする。投票中も「暫定」として順位を見せる(最終発表は開票演出 #17)。
- 総選挙は**回(`elections`)ごと**に開ける(第1回、第2回…)。回は開始日・終了日を持ち、票は回に紐づく。終了後は投票を止めて、結果だけ見られるようにする。過去の回の結果は後から見られる(ページは別イシュー)。
- クラゲに**カテゴリは持たせない**(最初のリリース。モックのチップは外す)。
- **コメントは最初のリリースに入れない**(`later`、#11)。旧版のコメントも未完成だった。

## クラゲのデータ
- 掲載するクラゲの元ネタは `docs/jellyfish-candidates.md`(23種)。
- **カード(トップ・投票一覧)は短い文言 `summary`、詳細ページは長い説明 `description` + 分類(学名・門綱目科属・生息地)** を使う。
- 旧版の詳細説明は、参考サイト由来の文章を含むため、リポジトリには入れない。自分の言葉で書き直してからシードに入れる。分類は一次情報で確かめてから入れる。

## コーディング規約
- **Server Components 優先**。データ取得は `lib/queries/`。フォームやインタラクティブな部品だけ Client Components。
- 書き込みは Server Actions(`lib/actions/`、`"use server"`)。
- 型は `strict: true`。`any` を避ける。
- **import**: 同階層は `./x`、親1階層は `../x` まで。**親2階層以上は `@/*` エイリアス必須**(ESLint の `no-restricted-imports` で検査)。
- コメントは「なぜ」が非自明なときだけ。
- DB マイグレーションは、Drizzle が生成した SQL をそのままコミットする。手で編集しない。

## ブランチ・コミット
- `main` は常にデプロイ可能に保つ。**`main` へ直接プッシュしない**(リポジトリの初期整備を除く)。
- ブランチ名は、Claude のクラウドセッションでは指定される `claude/<名前>`。手作業のときは `feat/<番号>-<名前>`、`fix/…`、`chore/…`。
- コミットは日本語で、種別を付ける: `feat:` `fix:` `style:` `refactor:` `docs:` `chore:` `test:`(依存更新は `chore(deps):`)。
- 関連イシューは末尾に付ける: `feat: 昼夜夕方のテーマを追加 (Refs #2)`。

## GitHub PR ルール
- **PR は、オーナーが頼んだときだけ作る。**
- PR 本文は**日本語**。`.github/pull_request_template.md` の見出しを埋める(認証情報や関係ない項目は書かない)。
- **assignee に `hiiragi17` を設定する**。レビュアーは指定しない。
- 関連イシューは本文に `Closes #<番号>` で紐づける。ラベルもイシューに合わせる。
- 見た目が変わるときは、**昼・夕方・夜**のスクリーンショットを貼る。
- マージは **Create a merge commit**(通常のマージ)。マージ後のブランチは自動削除(リポジトリ設定 `Automatically delete head branches` を有効にする)。
- PR を作ったら、CI とレビューコメントを見守る。ビルドが落ちたら直す。テストを無効にして通さない。

## レビューコメント対応ルール
PR には CodeRabbit などの bot レビューが付く。基本方針:
- **小さく明確な指摘**(typo / lint / 表記揺れ / docs の整合性)→ すぐ修正コミット。
- **セキュリティ・データ整合性の指摘**(二重投票、競合、SQL インジェクション、秘密情報)→ 妥当性を確認して修正。
- **設計に影響する指摘**(責務分離、依存の変更)→ 自己判断せず、オーナーに確認してから対応。
- 複数の bot から同じ指摘が来たら、1コミットにまとめて反映する。
- 指摘が誤っていることもある。**指摘も自分の記録も、無条件には信頼しない。**
- bot / 人を問わず、全てのレビューコメントにスレッド返信する。返信には「対応コミットの hash」と「何をどう変えたか」を書く。対応しないときは理由を書く。
- スキップしてよいもの: 「Review in progress」の進捗通知、すでに直した指摘との重複、bot の「お礼・確認」の自動返信(返すと無限ループになる)。

## 著作権・素材
- 写真は、再配布が許可されたフリー素材だけ。出典・作者・ライセンス・クレジット要否を `docs/credits.md` に必ず記録する。
- クラゲの説明文は、参考サイトの文章をコピーせず、自分の言葉で書く。参考にしたサイトは `references` ページに載せる。
- 公開リポジトリなので、秘密情報・個人情報・利用条件が不明な素材は入れない。

## 詳細ドキュメント
詳細は `docs/` に置く(必要になったら作る): `docs/design.md`(DB 設計・画面一覧)、`docs/setup.md`(環境構築)、`docs/credits.md`(素材のクレジット)。
