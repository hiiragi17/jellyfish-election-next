# デプロイ(Vercel + Neon)(#15)

本番は Vercel、データベースは Neon です。プレビュー(PR ごとのデプロイ)は、Neon の **preview ブランチ**を使い、本番のデータには触れません。ドメインは当面 Vercel の `*.vercel.app` を使います。

画面での操作(Vercel・Neon)は、名前や場所が変わることがあります。見つからないときは各サービスのドキュメントを見てください。

## 1. Neon: 本番のデータベースを作る

1. Neon でプロジェクトを作る(リージョンは AWS Asia Pacific 1 (Singapore)。Neon には東京がない。Vercel の関数の地域も Singapore (sin1) に合わせる。理由は docs/database.md の「地域を合わせる」)。最初からあるブランチが本番になる。新しいプロジェクトでは、このブランチの名前は `production`(古いプロジェクトでは `main`)。この手順書では `main` と呼ぶので、Neon のコンソールで名前を `main` に変えておく(変えなくても動く。そのときは以下の `main` を読み替える)。
2. 接続文字列を2つ控える(どちらも秘密。チャットやコミットに貼らない)。
   - **pooled**(ホスト名に `-pooler` がつく): アプリと `db:seed` で使う
   - **direct**(`-pooler` なし): `db:migrate` で使う。Neon は、マイグレーションを pooled(PgBouncer のトランザクションモード)ではなく direct で流すよう案内している
3. 手元からテーブルを作り、クラゲを入れる。本番には**サンプルの回を入れない**(`--no-sample`)。

```bash
 DATABASE_URL='<main の direct の接続文字列>' pnpm db:migrate
```

```bash
 DATABASE_URL='<main の pooled の接続文字列>' pnpm db:seed --no-sample
```

- 行頭の空白は、シェルの履歴に接続文字列を残さないため(bash は `HISTCONTROL=ignorespace` のとき)。
- シェルで渡した `DATABASE_URL` は `.env.local` より優先される。

## 2. Neon: プレビュー用のブランチを作る

1. 手順1が終わったあとに、`main` から `preview` ブランチを作る(テーブルとクラゲが入った状態から始まる)。
2. `preview` の **pooled** の接続文字列を控える。
3. プレビューで投票を試せるように、開催中の回を1つ作っておく。プレビューのデプロイができてから、その管理画面(`/admin/elections`)で作るのが簡単。

## 3. Vercel: プロジェクトを作る

1. Vercel で「New Project」から GitHub の `hiiragi17/jellyfish-election-next` を取り込む。
   - フレームワークは Next.js(自動で選ばれる)。ビルド・インストールのコマンドは既定のまま(pnpm は `package.json` の `packageManager` から選ばれる)。
   - Node.js は `package.json` の `engines`(`26.x`)が使われる。CI と同じ 26 系。
2. 環境変数(Settings → Environment Variables)を入れる。**Production と Preview で別の値**にする。Development は使わない(ローカルは `.env.local`)。

| 変数 | Production | Preview | メモ |
|---|---|---|---|
| `DATABASE_URL` | `main` の pooled | `preview` ブランチの pooled | |
| `VOTER_HASH_SECRET` | 長いランダムな文字列 | 別のランダムな文字列 | 本番では**あとから変えない**(変えると、同じ人でも別人扱いになり、その日の票数がリセットされる) |
| `ADMIN_PASSWORD` | 12文字以上 | 別のもの | docs/admin.md |
| `SESSION_SECRET` | 32文字以上のランダムな文字列 | 別のもの | docs/admin.md |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile のキー(任意) | 入れない(ウィジェットに登録したホスト名以外では動かない) | 両方あるときだけボット対策が有効。変えたら再デプロイ。docs/vote-api.md |
| `NEXT_PUBLIC_SITE_URL` | 入れない | 入れない | 独自ドメインにするときだけ入れる。空なら Vercel の本番ドメインを使う。プレビューでも本番のドメインになるので、プレビューの共有リンク・OGP 画像・サイトマップは本番のサイトを指す(プレビューは自分で試すだけなので、このままにしている) |
| `DATABASE_DRIVER` | 入れない | 入れない | E2E テスト専用 |

ランダムな文字列は、たとえば次で作れます。

```bash
openssl rand -base64 48
```

3. デプロイする。以後は `main` に入ると本番、PR を開くとプレビューが自動でデプロイされる。

## 4. 公開したら確かめること

- [ ] トップ・投票一覧・クラゲ詳細・開票結果・利用規約・プライバシーポリシーが開ける
- [ ] `/admin` にログインし、第1回の回を作る(名前・URL 名・期間)。トップに「開催中」か「まもなく開催」が出る
- [ ] 開催中なら1票入れて、開票結果に反映される。1日3票を超えて入らない
- [ ] OGP 画像(`/opengraph-image`、`/vote/<URL 名>/opengraph-image`、`/ranking/opengraph-image`)が出る
- [ ] `/sitemap.xml` と `/robots.txt` の URL が本番ドメインになっている
- [ ] プレビューのデプロイで投票しても、本番の票が増えない

## 5. 運用

- **スキーマを変えたとき**: `main` にマージする前に、`preview` → `main` の順に `pnpm db:migrate`(direct の接続文字列)を流す。マージすると本番のデプロイが始まるので、新しい列を読むコードより先にテーブルを変えておく。列の削除・名前の変更は、コードから使わなくなってから別の PR で行う。
  - **マイグレーションを含む PR は1本ずつ**マージする。`db:migrate` は、DB に最後に入ったマイグレーションより**古い時刻**のマイグレーションを、まだ入っていなくても飛ばす(エラーにならない)。2本を並べて作ると、後からマージした方が飛ばされ、列が足りないまま本番が動く。
  - 別の PR のマイグレーションが先に入ったら、自分の PR のマイグレーションは消して `pnpm db:generate` で作り直す(新しい時刻になる)。流したあとは、`preview` で新しい列が使えることを確かめる。
- **投票の対策(回線のブロック・Turnstile・票数の上限)は、デプロイごとのコードで守っている**。古いデプロイが固有の URL で開けて本番の DB に書けると、対策を通らずに投票できる。Vercel の Settings → Deployment Protection で、古いデプロイの URL がログインなしで開けないこと(Vercel Authentication の Standard Protection など)を確かめる。ロールバックで対策前のデプロイに戻している間も、対策は効かない。
- **クラゲの説明文を直したとき**: `main` と `preview` に `pnpm db:seed --no-sample`(pooled)を流す。票は消えない。
- **秘密の値が漏れたかもしれないとき**: Vercel の環境変数を変えても、すでに動いているデプロイには効かない。**値をすべて入れ直してから再デプロイ**する。
  1. `ADMIN_PASSWORD` と `SESSION_SECRET` を新しい値にする
  2. DB の接続文字列も漏れたかもしれないなら、Neon でパスワードをリセットし、新しい接続文字列で `DATABASE_URL` を入れ直す
     - ロール(ユーザー)とパスワードはブランチごとにある。`main` と `preview` の**両方で**リセットし、それぞれの新しい接続文字列を Production・Preview に入れる
     - パスワードを変えても、すでに繋がっている接続は切れないことがある。それぞれのブランチのコンピュートを再起動して、古い接続を切る
  3. `VOTER_HASH_SECRET` も漏れたかもしれないなら、新しい値にする。**投票のブロック(`vote_blocks`)とコメントのブロックは、ハッシュが変わるのですべて効かなくなる**(管理画面の一覧には残る)。古いハッシュから新しいハッシュは作れないので、不正が続いていれば、変えたあとに入った票から `ip_hash` を調べ直して登録し直す。変えると、その日の「1日3票」の数え直しになる(同じ人でも別人扱いになる)。すでに DB に入っているハッシュは守れないので、DB も漏れたかもしれないときは、それを前提に考える
  4. 変えた環境を再デプロイし、トップと開票結果が開けること(DB に繋がること)と、新しいパスワードで `/admin` に入れることを確かめる
  5. **古いデプロイを使えなくする**。Vercel は過去のデプロイを固有の URL で残していて、そこには古い値が入ったまま(古いパスワードで `/admin` に入れてしまう)。Vercel の Deployments から古いデプロイを削除するか、Deployment Protection で保護する。DB の接続文字列を変えた場合は、古いデプロイからは DB に繋がらなくなる
- **Vercel の Hobby プラン**は個人・非商用向け。広告や販売など商用の使い方をするときは、Vercel の利用条件を確かめる。

## 6. 無料枠の実測(#9 から引き継ぎ)

公開して1週間ほどたったら、Neon のコンソールでストレージと CU時間の使用量を見て、`docs/database.md` の「無料枠の見積もり」に実測値を書く。
