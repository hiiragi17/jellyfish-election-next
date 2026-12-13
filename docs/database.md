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
- 票数は `votes` を数えて出す(カウンタ列は持たない)。数え間違い・二重加算が起きない作りにしてある。

## 無料枠(1GB / 月100 CU時間)の見積もり
- `votes` の1行は 50〜60 バイト程度。インデックス2本を足しても 1 票 ≒ 150 バイトとして、**100万票で約150MB**。1GB には 600万票以上入る。
- 集計は `jellyfishes`(約48行)と `votes` の結合。`votes_jellyfish_id_idx` で数えるので、100万票でも軽い。
- 1日3票は、`votes_voter_slot_uq`(`election_id`, `voter_hash`, `voted_on`, `voter_slot`)のユニーク制約で守る。同時に届いても超えない(詳しくは vote-api.md)。コメントの1日10件・IP の1時間20件も同じ仕組み(`comments_voter_slot_uq` / `comments_ip_slot_uq`)。
- CU時間は、アクセスがない間は Neon が止まる(スケールゼロ)ので、小規模ならまず収まる。**実測は Neon に繋いでから確認する**(まだ未確認。手順は docs/deploy.md)。
- ランキングを何度も数え直す負荷が気になったら、`unstable_cache` / `revalidate` で数十秒キャッシュする。

## テスト
集計クエリのテストは PGlite(WASM の Postgres)に、生成したマイグレーション SQL をそのまま流して行う(`src/lib/db/queries.test.ts`)。Neon には繋がない。
