# 投票 API(`/api/vote`)

## 使い方
- `POST /api/vote` — 本文 `{ "jellyfishId": 1 }`(`Content-Type: application/json` 必須)
  - 201 `{ "remaining": 2 }` 投票できた。今日(JST)あと2票
  - 403 `{ "error": "daily_limit", "remaining": 0 }` 今日の3票を使い切った
  - 429 `{ "error": "too_fast" | "ip_limit", ... }` 同じ IP からの連打 / 1日の上限
  - 400 / 404 / 415 入力が不正 / クラゲがない / JSON 以外
  - 503 `{ "error": "no_active_election" }` 今日が期間内の回がない
- `GET /api/vote` — `{ "remaining": 3 }`(今日あと何票か。投票ボタンの表示用)

## 重複対策の考え方
- **1人3票/日は Cookie で数える**(`jf-voter`、HttpOnly、1年)。ID は推測できないランダムな UUID で、DB にはハッシュだけ保存する。
- **IP は歯止めだけに使う**。同じ IP から 1分に 5票、1日に 10票まで(`src/lib/vote/cast.ts` の定数)。
  学校や会場など、1つの IP を大勢で使う場合を考えて、IP だけで3票には絞っていない。
  代わりに、Cookie を消して繰り返す不正は、IP の上限で止まる。
- **IP も Cookie ID も、生では保存しない**。秘密鍵付きの HMAC-SHA256(`VOTER_HASH_SECRET`)にして `votes.voter_hash` / `votes.ip_hash` に入れる。
  秘密鍵を変えると、全員が別人扱いになる(その日の票数がリセットされる)ので、本番では変えない。
- **不正が見つかった回線は断れる**。管理画面で `ip_hash` を登録すると(`vote_blocks`)、その回線の投票は `ip_limit`(429)になる(docs/admin.md)。
- **同時に届いても上限を超えない**。1日の票は 1〜3 番の「枠」のどれかを使い、同じ枠は二度使えない(`votes_voter_slot_uq` のユニーク制約)。同時に同じ空き枠を選んでも、先にコミットしたほうだけが入り、負けたほうは次の空き枠で入れ直す。IP の1日の上限も同じ仕組み(`votes_ip_slot_uq`)。入れ直しは、空き枠があるうちは必ず続ける(負けるたびに誰かが枠を1つ埋めるので、上限に当たるまでに決着する。日付をまたいだ場合も見込んである)。各上限(1日3票・IP の1日の上限・直近1分の連打の制限)に当たっていなければ、共有回線から大勢が同時に投票しても、枠の取り合いだけを理由に断ることはない。直近1分の連打の制限に当たったときは、枠が空いていても `too_fast`(429)で断る。
  直近1分の連打の制限だけは目安で、同時に届くと数票超えることがある。
- 日付は JST 0:00 で切り替わる(`votes.voted_on` の既定値と、集計の「今日」が同じ計算)。

## 環境変数
- `VOTER_HASH_SECRET` — 長いランダムな文字列。Vercel とローカルの `.env.local` に入れる(値はコミットしない)。

## 未対応
- 開始日・終了日の編集や、終了後の画面は #25。ここでは「今日が期間内の回」があれば受け付ける。
- コメントには、ボット対策(Turnstile)を入れていない。

## ボット対策(Cloudflare Turnstile)
- `TURNSTILE_SITE_KEY` と `TURNSTILE_SECRET_KEY` の両方があるときだけ有効。片方でも空なら使わない(ローカル・E2E は空)。
- 投票のたびにブラウザがトークンを取り、`turnstileToken` として送る。サーバーが Cloudflare で確かめ、通らなければ 403 `{ "error": "bot_check" }`(`src/lib/vote/turnstile.ts`)。IP は Cloudflare の API に送らない。
- Cloudflare に繋がらないときも断る。投票が全部 `bot_check` になるときは、キーの入れ間違いか Cloudflare の障害を疑う。急ぎで止めるときは、環境変数を消して再デプロイする。
- 本物のブラウザを操る自動化は通ることがある。
