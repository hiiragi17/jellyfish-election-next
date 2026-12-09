# E2E テスト(Playwright)

本番ビルドを `next start` で立てて、ブラウザ(Chromium)で画面を通して確かめるスモークテスト(#21)。

## 確かめていること
- トップが表示される(タイトル・開催中の回・投票への導線)
- 昼・夕方・夜を切り替えられて、開き直しても選んだテーマが残る
- 投票すると票数が増え、開き直しても残る
- 1日3票を使い切ると、ボタンが押せなくなり、API を直接たたいても4票目は入らない

## しくみ
- DB は Neon ではなく、**テスト専用の Postgres** に繋ぐ。アプリは `DATABASE_DRIVER=pg` のときだけ、Neon の HTTP ドライバの代わりにふつうの Postgres のドライバ(`pg`)を使う(`src/lib/db/index.ts`)。
- テストの最初(`e2e/global-setup.ts`)に、DB を**まっさらにして**、マイグレーション・クラゲ48種・「きのうから30日後まで」開催中の回を入れる。票は残らないので、何度流しても同じ状態から始まる。
- 票は IP でも数えるので、テストごとに別の IP(`x-forwarded-for` の例示用アドレス)として扱わせる。
- 秘密鍵などはテスト用の使い捨ての値(`e2e/env.ts`)。本物の値は使わない。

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
