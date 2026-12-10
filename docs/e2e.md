# E2E テスト(Playwright)

本番ビルドを `next start` で立てて、ブラウザ(Chromium)で画面を通して確かめるスモークテスト(#21)。

## 確かめていること
- トップが表示される(タイトル・開催中の回・投票への導線)
- 昼・夕方・夜を切り替えられて、開き直しても選んだテーマが残る
- 投票すると票数が増え、開き直しても残る
- 1日3票を使い切ると、ボタンが押せなくなり、API を直接たたいても4票目は入らない
- 管理画面(`e2e/admin.spec.ts`、#13): ログインしないと入れない・パスワード違いを断る、クラゲの追加・編集・削除(公開ページにも反映)、回の追加・編集と期間の重なりのお断り、管理画面の各ページのアクセシビリティ。足したクラゲは後片付けで必ず消す(ほかのテストは48種の前提)
- アクセシビリティ(`e2e/a11y.spec.ts`、#14): 全ページ × 昼・夕方・夜 × スマホ(360px)・PC で
  - axe(WCAG 2.1 A / AA)の違反がない
  - 横にはみ出さない
  - Tab で順に選んだとき、選んだ場所に枠が出る

### 文字のコントラストの調べ方
背景の海・空はグラデーションで、axe は色を正しく拾えない(夜の地の色で計算してしまう)。そこで点検のときだけ背景を消し、各テーマで文字にいちばん厳しい色を敷いて調べる。色は、実際に描いた背景の画素から測った値(昼 `#8fd8fe`・夕方 `#f5a397` はいちばん暗い所、夜 `#123971` はいちばん明るい所)。背景のグラデーションを変えたら、この色も測り直す。

## しくみ
- DB は Neon ではなく、**テスト専用の Postgres** に繋ぐ。アプリは `DATABASE_DRIVER=pg` のときだけ、Neon の HTTP ドライバの代わりにふつうの Postgres のドライバ(`pg`)を使う(`src/lib/db/index.ts`)。
- テストの最初(`e2e/global-setup.ts`)に、DB を**まっさらにして**、マイグレーション・クラゲ48種・「きのうから30日後まで」開催中の回を入れる。票は残らないので、何度流しても同じ状態から始まる。
- 票は IP でも数えるので、テストごとに別の IP(`x-forwarded-for` の例示用アドレス)として扱わせる。
- 秘密鍵や管理画面のパスワードはテスト用の使い捨ての値(`e2e/env.ts`)。本物の値は使わない。

## ローカルで流す
Postgres 16 を用意して、テスト用のユーザーと DB を作る(既定は `postgres://e2e:e2e@localhost:5432/jellyfish_e2e`)。

```bash
createuser e2e --pwprompt   # パスワードは e2e
createdb jellyfish_e2e --owner e2e
```

Docker を使うなら:

```bash
docker run --rm -d -p 5432:5432 -e POSTGRES_USER=e2e -e POSTGRES_PASSWORD=e2e -e POSTGRES_DB=jellyfish_e2e postgres:16
```

初回だけブラウザを入れて、流す(ビルドからするので1〜2分かかる):

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

別の DB を使うときは `E2E_DATABASE_URL` で指定する。**中身は毎回消えるので、開発や本番の DB を指さないこと。**

## CI
GitHub Actions の `e2e` ジョブで、Postgres のサービスコンテナを立てて流す(`.github/workflows/ci.yml`)。
