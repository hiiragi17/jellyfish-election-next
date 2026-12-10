# 共有と OGP(#59)

## 共有ボタン
- 投票できたカード(投票一覧・クラゲ詳細)に「Xで共有」を出す。文面は「クラゲ総選挙で◯◯に投票しました! #クラゲ総選挙」+ 詳細ページの URL
- クラゲ詳細には、投票しなくても「このクラゲを共有」を出す。投票していないので、文面は「クラゲ総選挙で◯◯を応援しよう! #クラゲ総選挙」
- X の投稿画面(`https://x.com/intent/post`)を新しいタブで開くリンクだけ。X の SDK・外部スクリプトは読み込まない
- Web Share API(`navigator.share`)が使える端末では「ほかのアプリで共有」も出す(OS の共有メニュー)
- 文面・URL は `src/lib/share/share.ts`、ボタンは `src/components/share/ShareButtons.tsx`
- URL は `siteUrl()`(`src/lib/site.ts`)から作る。本番では `NEXT_PUBLIC_SITE_URL` か Vercel の本番ドメインになる

## クラゲごとの OGP
- `/vote/[slug]` の `description`・`og:description` はクラゲのひとこと(`summary`)
- 画像は `src/app/vote/[slug]/opengraph-image.tsx` と `twitter-image.tsx`。中身は `src/lib/og/jellyfish-card.tsx`(`next/og` で、名前・ひとこと・イラストとクラゲの色から作る)
- 名前は1行に収まるよう文字を小さくする。管理画面で登録できる40文字までの長い名前は、2行に折り返して収める(`nameSize`)
- 日本語フォント(Zen Maru Gothic)は、画像を作るときにサーバーから Google Fonts へ「使う文字だけ」取りに行く(`src/lib/og/font.ts`)。利用者の情報は送らない
- フォントが取れないときは、文字なし(イラストと色だけ)の画像にする。クラゲが見つからない・DB に繋がらないときは、サイト共通の中身にする
- 写真(#12)はまだ使っていない。写真が入ったら、OGP にも使うか検討する

## 開票結果の共有(#19)
- 開票結果(`/ranking`・`/ranking/<slug>`)に、票が入っていれば「途中経過を共有」(受付中)・「結果を共有」(終わった回)を出す
- 文面は「クラゲ総選挙「第1回」の途中経過、いまの1位は◯◯! #クラゲ総選挙」(終わった回は「の結果、1位は◯◯!」)。1位が同票なら「・」で並べる
- 共有する URL は回ごとのページ(`/ranking/<slug>`)。新しい回が始まっても、共有した回の結果を指したままにする
- OGP 画像は `src/app/ranking/opengraph-image.tsx`(いちばん新しい回)と `src/app/ranking/[slug]/opengraph-image.tsx`(twitter-image も同じ)。中身は `src/lib/og/ranking-card.tsx`
  - 回の名前・途中経過/最終結果・3位以内(同票は同順位)の名前と票数。同票で多いときは5行までにして「ほか◯匹」
  - 1位のクラゲの色とイラスト。票が入っていなければ順位は載せない
- 説明文(`description`・OGP)は `src/lib/vote/ranking-metadata.ts`
- 画像の共通部品(大きさ・色・クラゲの絵)は `src/lib/og/parts.tsx`
