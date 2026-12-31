# データベース(Neon / Drizzle)

## 使い方
1. Neon でプロジェクトを作り、Connection string(pooled)を `.env.local` の `DATABASE_URL` に書く(`.env.example` 参照。値はコミットしない)。本番・プレビューの作り方は docs/deploy.md。
2. `pnpm db:migrate` でテーブルを作る。
3. `pnpm db:seed` で、総選挙の回(サンプル)とクラゲの本データ(`src/lib/db/seed/jellyfishes.ts`。#27 で 48 種まで順に追加中)を入れる。
   - クラゲは slug で突き合わせて、名前・説明・分類・生息地・色・並び順を上書きする。何度流してもよい。
   - 行は作り直さないので、票は残る。写真(`image_file` / `image_alt`)は書き換えない。
4. スキーマを変えたら `pnpm db:generate` で `drizzle/` にマイグレーションを作ってコミットする。

## テーブル
- `jellyfishes`: クラゲ。カード用 `summary`、詳細用 `description`、学名・分類(門綱目科属)・生息地、画像ファイル名と alt、色、並び順。
- `elections`: 総選挙の「回」(第1回、第2回…)。`starts_on` / `ends_on` は JST の日付。票は回ごとに数えるので、終わった回の結果は過去ログとして残せる。2回目を開くときは、この表に行を足す。
- `votes`: 1票=1行。`election_id` でどの回の票かを持つ(票が残る回は消せない)。`voter_hash`(投票者 Cookie のハッシュ)、`ip_hash`(IP のハッシュ。どちらも生では持たない。詳しくは vote-api.md)、`voted_on`(JST の日付)。コメントは `comments` に分けて持つ。
- `comments`: コメント(#11)。1件=1行。`jellyfish_id`(クラゲを消すとコメントも消える)、`nickname`(任意。空なら null)、`body`(200文字まで)、連投を数えるための `voter_hash` / `ip_hash`(作り方は票と同じ。公開しない)、上限の枠 `voter_slot` / `ip_slot` とその区切り `posted_on`(JST の日付)/ `posted_hour`(毎時0分に切り捨てた時刻)、`created_at`。仕組みは comments.md。
- `vote_blocks`: 投票を断る回線(`ip_hash` は `votes.ip_hash` と同じ値)。管理画面で足し引きする。
- 票数は `votes` を数えて出す(カウンタ列は持たない)。数え間違い・二重加算が起きない作りにしてある。

## 無料枠(1GB / 月100 CU時間)の見積もり
- `votes` の1行は 50〜60 バイト程度。インデックス2本を足しても 1 票 ≒ 150 バイトとして、**100万票で約150MB**。1GB には 600万票以上入る。
- 集計は `jellyfishes`(約48行)と `votes` の結合。`votes_jellyfish_id_idx` で数えるので、100万票でも軽い。
- 1日3票は、`votes_voter_slot_uq`(`election_id`, `voter_hash`, `voted_on`, `voter_slot`)のユニーク制約で守る。同時に届いても超えない(詳しくは vote-api.md)。コメントの1日10件・IP の1時間20件も同じ仕組み(`comments_voter_slot_uq` / `comments_ip_slot_uq`)。
- CU時間は、アクセスがない間は Neon が止まる(スケールゼロ)ので、小規模ならまず収まる。**実測は Neon に繋いでから確認する**(まだ未確認。手順は docs/deploy.md)。
- 公開ページの読み取りはキャッシュしている(下の「スリープ対策」)。アクセスが続いても、毎回は数え直さない。

## スリープ対策(#68)
Neon は、しばらく問い合わせがないと止まる(scale to zero)。止まった後の最初の問い合わせは、起動を待つ分だけ遅い。起こし続けると無料枠を超えるので止めず、訪問者が待つ回数を減らす。

### 読み取りのキャッシュ
公開ページは、DB を毎回読まず `unstable_cache` のキャッシュから返す(`src/lib/cache/loaders.ts`)。期限が切れても、次の訪問者には古い結果をすぐ返し、裏で読み直す。なので、DB が止まっていても訪問者はほとんど待たない(待つのは、キャッシュが空のときと、書きこんだ直後だけ)。

| 読み取り | 使う場所 | タグ | 期限 |
| --- | --- | --- | --- |
| 投票一覧・クラゲ詳細・開票結果 | `/vote`、`/vote/[slug]`、`/ranking`、`/ranking/[slug]`、トップの TOP3、開票結果の OGP 画像 | jellyfish・elections・votes | 5分 |
| クラゲ図鑑 | `/jellyfish` | jellyfish | 1時間 |
| クラゲ1件 | クラゲ詳細の OGP 画像 | jellyfish | 1時間 |
| 回の状態・今日のクラゲ | トップ | elections / jellyfish | 1時間 |
| コメント一覧 | `/vote/[slug]` | comments | 1時間 |

- **書きこんだら捨てる**: 票が入ったら votes(`/api/vote`)、コメントが書けたら comments(`/api/comments`)を、その場で期限切れにする(`revalidateTag(tag, { expire: 0 })`)。投票した人のページは読み直すので、古い票数は出ない。管理画面の保存・削除は `updateTag` で、関係するタグを捨てる(クラゲを消したときは、票とコメントも)。
- **日付で変わるもの**: 開催中かどうか・今日のクラゲは、JST の日付をキーに入れている。0:00 をまたぐと別のキャッシュになるので、期限を待たずに切り替わる。
- **キャッシュしないもの**: 投票・コメントの書きこみ、残り票数(`GET /api/vote`)、管理画面の表示、DB に繋がらなかった結果(「読み込めませんでした」を期限まで出し続けないため)。
- **期限が必要な理由**: 書きこみはすべて上のどれかで捨てるので、期限は保険(DB を直接いじったとき・捨て忘れ)。長いほど DB を起こす回数が減る。
- DB を直接書き換えたとき(`pnpm db:seed` など)は、最大で期限の分だけ古い表示が残る。キャッシュは再デプロイしても残る。すぐ直したいときは、管理画面でクラゲを1件保存し直すと、投票・開票結果・図鑑のキャッシュが捨てられる(回の保存では、図鑑のキャッシュは捨てない)。
- テスト: `src/lib/cache/cached.test.ts`(キャッシュの包み方)、`src/lib/actions/admin.test.ts`(管理画面で捨てるタグ)。テストでは `next/cache` を `vitest.setup.ts` で差し替えている(キャッシュせず毎回読む)。

### 地域を合わせる
関数と DB が遠いと、起きているときも1回の問い合わせごとに往復の分だけ遅い。

- Neon のプロジェクトは **AWS Asia Pacific 1 (Singapore)**(`aws-ap-southeast-1`)で作る。Neon には東京の地域がなく、日本にいちばん近いのがシンガポール。地域は作った後で変えられない(変えるときは、新しいプロジェクトに移す)。
- Vercel の関数の地域も **Singapore (sin1)** にそろえる: Vercel のプロジェクト → Settings → Functions → Function Region。
- 関数と DB を同じ地域に置けば、DB との往復は数ミリ秒で済む。1回の表示で DB に何度も問い合わせるので、関数は利用者の近く(東京)より DB の近くに置く方が速い。利用者とシンガポールの往復(数十ミリ秒)は、1回の表示につき1回だけ。

### 実測(まだ)
Neon に繋いでデプロイした後で、次の手順で測って、下の表に書く。

1. Neon のコンソールで、コンピュートが止まっている(Idle)ことを確かめる(最後のアクセスから5分ほど待つ)。
2. キャッシュの効かない読み取りで測る: `curl -s -o /dev/null -w '%{time_total}\n' https://<サイト>/api/vote`(残り票数。毎回 DB を読む)。これが「止まった直後」。
3. 続けてもう一度測る。これが「起きているとき」。
4. キャッシュの効くページも測る: `curl -s -o /dev/null -w '%{time_total}\n' https://<サイト>/ranking` を、止まった直後と続けての2回。

| 測るもの | 止まった直後 | 起きているとき |
| --- | --- | --- |
| `/api/vote`(キャッシュなし) | 未測定 | 未測定 |
| `/ranking`(キャッシュあり) | 未測定 | 未測定 |

## テスト
集計クエリのテストは PGlite(WASM の Postgres)に、生成したマイグレーション SQL をそのまま流して行う(`src/lib/db/queries.test.ts`)。Neon には繋がない。
